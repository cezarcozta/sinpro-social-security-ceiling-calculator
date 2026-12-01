import { existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { normalizarItens } from '../src/lib/cnis/text-layer';
import { montarExtrato } from '../src/lib/cnis/parse-cnis';
import type { TextItem } from '../src/lib/cnis/types';

const ENTRADA = process.argv[2] ?? 'extrato-remune-exemplo.pdf';
const CODIGO_AUTENTICACAO_FICTICIO = '081118AAAAAAAAAAAAAAAA';
const DATA_NASCIMENTO_FICTICIA = '01/01/1970';
const SAIDA = process.argv[3] ?? 'src/lib/cnis/__fixtures__/extrato-exemplo.textlayer.json';

const ARQUIVO_MAPA = 'anonimizacao.local.json';

/**
 * Anonimização em quatro etapas, nesta ordem:
 *  1. substituições de texto fixo, lidas de `anonimizacao.local.json` (raiz do repo);
 *  2. código de autenticação (padrão genérico) -> valor fictício;
 *  3. deslocamento de datas (-10 anos), casando o item inteiro;
 *  4. verificação final: falha se sobrar documento, corrida longa de dígitos ou data não
 *     deslocada fora da lista de valores fictícios permitidos.
 *
 * O QUE ESTA VERIFICAÇÃO NÃO FAZ: reconhecer um nome. Documentos saem por padrão; nomes saem
 * só de onde o PARSER disse que há nome, e um vínculo que o parser não leu não tem a razão
 * social trocada — por isso o script se recusa a gravar quando há LAYOUT_DESCONHECIDO. A
 * espécie do benefício também é preservada: aqui é "aposentadoria por tempo de contribuição",
 * mas em outro extrato pode ser auxílio-doença ou LOAS, que é dado de saúde. Quem gerar uma
 * fixture nova confere a espécie antes de versionar.
 *
 * A conferência humana continua sendo o portão: nada aqui substitui ler o arquivo.
 *
 * O repositório é público: nada que identifique o filiado ou seus empregadores pode entrar.
 * O mapa "original -> fictício" é, por si só, a chave que reverte a anonimização; por isso
 * ele vive SÓ no arquivo local, que está no .gitignore e NUNCA deve ser versionado.
 *
 * Formato do `anonimizacao.local.json`: lista de pares aplicada NA ORDEM do arquivo
 * (texto literal, comparação sem distinção de maiúsculas/minúsculas):
 *   [ { "de": "<valor real>", "para": "<valor fictício>" }, ... ]
 * A ordem importa: a variante longa de um CNPJ tem que vir antes da curta, senão a curta
 * a corromperia. Os valores fictícios de documentos devem constar em PERMITIDOS abaixo.
 */
interface Substituicao {
  de: string;
  para: string;
}

function carregarMapa(): Array<[RegExp, string]> {
  if (!existsSync(ARQUIVO_MAPA)) {
    console.error(
      `[make-fixture] Arquivo "${ARQUIVO_MAPA}" não encontrado na raiz do repositório.\n` +
        'Ele deve conter a lista de pares { "de": "<valor real>", "para": "<valor fictício>" } ' +
        'que anonimiza o extrato (nomes, documentos, empregadores), aplicada na ordem do arquivo.\n' +
        'Ele não é versionado de propósito: o mapa original -> fictício reverteria a anonimização.',
    );
    process.exit(1);
  }
  const bruto: unknown = JSON.parse(readFileSync(ARQUIVO_MAPA, 'utf8'));
  if (!Array.isArray(bruto)) {
    console.error(`[make-fixture] "${ARQUIVO_MAPA}" deve ser uma lista de pares { de, para }.`);
    process.exit(1);
  }
  return (bruto as Substituicao[]).map(({ de, para }) => {
    if (typeof de !== 'string' || typeof para !== 'string' || de === '') {
      console.error(`[make-fixture] "${ARQUIVO_MAPA}" tem um par inválido.`);
      process.exit(1);
    }
    return [new RegExp(de.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&'), 'gi'), para];
  });
}

/**
 * Deslocamento de anos, por rodada. O padrão de 10 protege ao máximo, mas joga as
 * competências para fora da janela de teto que o motor cobre — uma fixture deslocada não
 * exercita mapa, filtro nem dinheiro. Para a fixture grande o Cesar escolheu 0 em
 * 01/12/2026: sem nome, CPF, NIT, CNPJ, matrícula nem código, o mês e o valor sozinhos não
 * identificam, e a data de nascimento vira fictícia de qualquer forma (ver abaixo).
 */
const ANOS_DESLOCADOS = Number(process.argv[4] ?? 10);
if (!Number.isInteger(ANOS_DESLOCADOS) || ANOS_DESLOCADOS < 0) {
  // Sem isto, um argumento com erro de digitação vira NaN e `deslocarData` escreve "NaN"
  // em toda data da fixture — corrupção silenciosa num script cujo contrato é falhar fechado.
  console.error(`[make-fixture] deslocamento de anos inválido: "${process.argv[4]}".`);
  process.exit(1);
}

/** Desloca o ano de itens que são datas inteiras. Nunca toca valores monetários ou outros números. */
function deslocarData(str: string): string {
  const recuar = (ano: string) => String(Number(ano) - ANOS_DESLOCADOS);
  let m = /^(\d{2}\/\d{2}\/)(\d{4}) \d{2}:\d{2}:\d{2}$/.exec(str);
  if (m) return `${m[1]}${recuar(m[2])} 00:00:00`;
  m = /^(\d{2}\/\d{2}\/)(\d{4})$/.exec(str);
  if (m) return `${m[1]}${recuar(m[2])}`;
  m = /^(\d{2}\/)(\d{4})$/.exec(str);
  if (m) return `${m[1]}${recuar(m[2])}`;
  if (/^20\d{2}$/.test(str)) return recuar(str);
  return str;
}

const PADRAO_CODIGO_AUTENTICACAO = /\b\d{6}[A-Z0-9]{16}\b/g;

const aplicarPares = (str: string, pares: Array<[RegExp, string]>): string =>
  pares.reduce((texto, [de, para]) => texto.replace(de, para), str);

/** Código de autenticação e deslocamento de data: aplicados UMA vez, no fim. */
const finalizar = (str: string): string =>
  deslocarData(str.replace(PADRAO_CODIGO_AUTENTICACAO, CODIGO_AUTENTICACAO_FICTICIO));

/** Valores fictícios que podem aparecer na fixture. Qualquer outro documento genérico reprova. */
const PERMITIDOS: Set<string> = new Set([
  '123.45678.90-1',
  '987.65432.10-9',
  '111.222.333-44',
  '12.345.678/0001-95',
  '98.765.432',
  '11.222.333/0001-81',
  '11.222.333',
  CODIGO_AUTENTICACAO_FICTICIO,
]);

/**
 * Padrões que o GERADOR NÃO consome, e por isso são os únicos capazes de reprovar o que ele
 * deixou passar. Os quatro padrões de documento formatado abaixo são os mesmos que `modelos`
 * usa para substituir, e todo valor que ele gera entra em `PERMITIDOS` — para aqueles, esta
 * verificação só reprova o que o mapa manual tiver corrompido pela metade.
 */
const PADROES_NAO_COBERTOS: RegExp[] = [
  /\b\d{11}\b/g, // CPF sem formatação
  /\b\d{14}\b/g, // CNPJ sem formatação
  /\d{8,}/g, // qualquer corrida longa de dígitos, inclusive dentro de um item maior
];

const PADROES_GENERICOS: RegExp[] = [
  /\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}/g, // CNPJ
  /\b\d{2}\.\d{3}\.\d{3}\b(?!\/)/g, // código CEI/CNO
  /\d{3}\.\d{3}\.\d{3}-\d{2}/g, // CPF
  /\d{3}\.\d{5}\.\d{2}-\d/g, // NIT/PIS
  /\b\d{6}[A-Z0-9]{16}\b/g, // código de autenticação
];

const DATA_COMPLETA = /\b\d{2}\/\d{2}\/(19|20)\d{2}\b/g;

/**
 * Data não deslocada, quando se pediu deslocamento. Não dá para julgar pelo formato — uma
 * data deslocada tem a mesma cara. O teste é de identidade: nenhuma data da saída pode ser
 * igual a uma data da entrada.
 */
function datasNaoDeslocadas(originais: TextItem[], anonimizados: TextItem[]): string[] {
  if (ANOS_DESLOCADOS === 0) return [];
  const antes = new Set(originais.flatMap(({ str }) => str.match(DATA_COMPLETA) ?? []));
  const depois = new Set(anonimizados.flatMap(({ str }) => str.match(DATA_COMPLETA) ?? []));
  return [...depois].filter((d) => antes.has(d) && !PERMITIDOS.has(d));
}

function violacoesDePii(itens: TextItem[]): string[] {
  const achados: string[] = [];
  const padroes = [...PADROES_GENERICOS, ...PADROES_NAO_COBERTOS];
  for (const { str } of itens) {
    for (const padrao of padroes) {
      for (const ocorrencia of str.matchAll(padrao)) {
        if (!PERMITIDOS.has(ocorrencia[0])) achados.push(ocorrencia[0]);
      }
    }
  }
  return achados;
}

/**
 * Valores que a coluna "Origem do Vínculo" usa como RÓTULO, não como razão social. Trocá-los
 * por um nome fictício não protegeria ninguém e corromperia a fixture: são eles que dizem ao
 * parser que tipo de vínculo é aquele.
 */
const ORIGENS_ESTRUTURAIS: ReadonlySet<string> = new Set([
  'RECOLHIMENTO',
  'AGRUPAMENTO DE CONTRATANTES/COOPERATIVAS',
  'Benefício',
]);

/**
 * Anonimização ESTRUTURAL, para extratos que não têm mapa escrito à mão.
 *
 * Documentos saem por padrão; os nomes saem de onde o PRÓPRIO PARSER diz que são nomes
 * (`filiado.nome`, `filiado.nomeMae` e a `origem` de cada vínculo). Isso evita que alguém
 * precise ler os nomes reais para escrever o mapa, e evita caçar nome por heurística de
 * maiúsculas — que confundiria a espécie do benefício com uma razão social.
 *
 * Os valores fictícios são determinísticos dentro da rodada: o mesmo valor real sempre vira
 * o mesmo fictício, preservando a estrutura de repetição do documento.
 */
function anonimizacaoEstrutural(itens: TextItem[]): {
  pares: Array<[RegExp, string]>;
  exatas: Map<string, string>;
  avisos: ReturnType<typeof montarExtrato>['warnings'];
} {
  const pares: Array<[RegExp, string]> = [];
  const exatas = new Map<string, string>();
  const escapar = (v: string) => v.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

  // 1. Documentos formatados, por padrão, na ordem em que aparecem.
  const vistos = new Set<string>();
  const modelos: Array<[RegExp, (n: number) => string]> = [
    [/\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}/g, (n) => `11.222.${String(333 + n).padStart(3, '0')}/0001-81`],
    [/\b\d{2}\.\d{3}\.\d{3}\b(?!\/)/g, (n) => `22.333.${String(444 + n).padStart(3, '0')}`],
    [/\d{3}\.\d{3}\.\d{3}-\d{2}/g, () => '111.222.333-44'],
    [/\d{3}\.\d{5}\.\d{2}-\d/g, (n) => `${String(123 + n).padStart(3, '0')}.45678.90-1`],
  ];
  for (const [padrao, gerar] of modelos) {
    let n = 0;
    for (const { str } of itens) {
      for (const achado of str.matchAll(padrao)) {
        if (vistos.has(achado[0])) continue;
        vistos.add(achado[0]);
        const falso = gerar(n++);
        PERMITIDOS.add(falso);
        pares.push([new RegExp(escapar(achado[0]), 'g'), falso]);
      }
    }
  }

  /**
   * Nomes e matrículas chegam QUEBRADOS em vários itens de texto, porque a coluna do PDF
   * envolve a linha. Trocar só a string inteira deixava "CENTRO ESTADUAL DE EDUCACAO
   * TECNOLOGICA" + "PAULA SOUZA" passarem intactos. Então a troca é por item: cada item que
   * é pedaço do alvo vira um pedaço do pseudônimo, preservando a contagem de itens.
   */
  /** Sufixos dos pedaços 2..n. O pedaço 1 carrega o pseudônimo; repeti-lo nos demais faria o
   *  nome remontado sair como "EMPREGADOR 12 EMPREGADOR 12 LTDA". */
  const PECAS = ['', 'LTDA', 'FILIAL', 'UNIDADE', 'SETOR', 'ANEXO'];
  /**
   * Devolve `true` quando de fato trocou alguma coisa, para que o contador do pseudônimo só
   * avance aí: avançar sempre criava buracos na numeração e, pior, deixava um empregador
   * novo herdar o pseudônimo de outro cujos pedaços já estavam tomados.
   */
  const trocarPedacos = (alvo: string, pseudonimo: () => string): boolean => {
    if (alvo === '') return false;
    const pedacos = [...new Set(itens.map((i) => i.str))].filter(
      (str) => str.length >= 4 && alvo.includes(str) && !exatas.has(str),
    );
    const precisaAlvo = !exatas.has(alvo);
    if (pedacos.length === 0 && !precisaAlvo) return false;
    const falsoBase = pseudonimo();
    pedacos.sort((a, b) => alvo.indexOf(a) - alvo.indexOf(b));
    pedacos.forEach((pedaco, k) => {
      const falso = k === 0 ? falsoBase : (PECAS[k] ?? `PARTE ${k}`);
      exatas.set(pedaco, falso);
      PERMITIDOS.add(falso);
    });
    // O alvo inteiro também, por duas razões: um nome curto que é um item só nunca entra em
    // `pedacos` (o filtro exige 4 caracteres), e um item que CONTÉM o nome mais outro texto
    // não é pedaço de ninguém. O par de regex cobre o segundo caso.
    if (precisaAlvo) {
      exatas.set(alvo, falsoBase);
      PERMITIDOS.add(falsoBase);
      pares.push([new RegExp(escapar(alvo), 'g'), falsoBase]);
    }
    return true;
  };

  /**
   * Item que é só uma corrida longa de dígitos: código de empregador, número de benefício,
   * matrícula sem formatação. Nunca é dinheiro (tem vírgula) nem data (tem barra). Regra
   * genérica porque a linha de benefício não chega em `vinculos` — ela é excluída antes — e
   * o NB dela escaparia de qualquer varredura feita pelos vínculos.
   */
  let c = 0;
  for (const { str } of itens) {
    if (!/^\d{8,}$/.test(str) || exatas.has(str)) continue;
    const falso = `${String(++c).padStart(3, '0')}0099${String(c).padStart(3, '0')}`;
    exatas.set(str, falso);
    PERMITIDOS.add(falso);
  }

  const { extrato, warnings } = montarExtrato(itens);
  // A data de nascimento identifica sozinha, e com ANOS_DESLOCADOS = 0 nada a tocaria.
  const nascimento = extrato.filiado.dataNascimento ?? '';
  if (nascimento !== '') {
    exatas.set(nascimento, DATA_NASCIMENTO_FICTICIA);
    PERMITIDOS.add(DATA_NASCIMENTO_FICTICIA);
  }
  trocarPedacos(extrato.filiado.nome ?? '', () => 'JOAO PROFESSOR DA SILVA');
  trocarPedacos(extrato.filiado.nomeMae ?? '', () => 'MARIA PROFESSORA DA SILVA');
  let e = 0;
  let m = 0;
  for (const vinculo of extrato.vinculos) {
    const origem = vinculo.origem ?? '';
    // Origem sem letra é código, não razão social: os padrões de documento já cuidaram dela.
    if (/\p{L}/u.test(origem) && !ORIGENS_ESTRUTURAIS.has(origem)) {
      trocarPedacos(origem, () => `EMPREGADOR ${String(++e).padStart(2, '0')}`);
    }
    // A matrícula é o registro do empregado naquele empregador: identifica, e às vezes
    // carrega o CNPJ dele sem formatação, que os padrões acima não pegam.
    trocarPedacos(vinculo.matricula ?? '', () => `MAT${String(++m).padStart(4, '0')}`);
  }
  return { pares, exatas, avisos: warnings };
}

const require = createRequire(import.meta.url);
GlobalWorkerOptions.workerSrc = join(
  dirname(require.resolve('pdfjs-dist/package.json')),
  'legacy',
  'build',
  'pdf.worker.min.mjs',
);

// O package.json é CommonJS, então não há top-level await: o corpo vai numa função async.
async function main(): Promise<void> {
  const mapa = carregarMapa();
  const buffer = readFileSync(ENTRADA);
  const doc = await getDocument({ data: new Uint8Array(buffer) }).promise;

  const itens: TextItem[] = [];
  for (let pagina = 1; pagina <= doc.numPages; pagina++) {
    const page = await doc.getPage(pagina);
    const viewport = page.getViewport({ scale: 1 });
    const conteudo = await page.getTextContent();
    itens.push(...normalizarItens(conteudo.items, viewport.transform, pagina));
  }

  // O mapa escrito à mão vem primeiro: ele é a exceção, e pode corrigir o que a regra erra.
  const { pares, exatas, avisos } = anonimizacaoEstrutural(itens);
  const anonimizados = itens.map((i) => {
    const comMapa = aplicarPares(i.str, mapa);
    const exata = exatas.get(comMapa);
    return { ...i, str: finalizar(exata ?? aplicarPares(comMapa, pares)) };
  });

  // A cobertura de NOMES depende do parser ter lido a linha: `extrato.vinculos` não contém
  // vínculo que levantou LAYOUT_DESCONHECIDO, e a razão social dele nunca seria trocada.
  // Como nenhuma verificação sabe reconhecer um nome, a única defesa é não gravar.
  if (avisos.some((a) => a.codigo === 'LAYOUT_DESCONHECIDO')) {
    console.error(
      '[make-fixture] o parser não leu alguma linha de vínculo deste extrato ' +
        '(LAYOUT_DESCONHECIDO). A razão social dela não seria anonimizada. Abortado.',
    );
    process.exit(1);
  }

  const sobrou = [...violacoesDePii(anonimizados), ...datasNaoDeslocadas(itens, anonimizados)];
  if (sobrou.length > 0) {
    // Só a contagem: imprimir o valor vazaria o dado que o check existe para barrar.
    console.error(`[make-fixture] ${sobrou.length} ocorrência(s) de PII genérica fora da lista permitida.`);
    process.exit(1);
  }

  mkdirSync(dirname(SAIDA), { recursive: true });
  writeFileSync(SAIDA, `${JSON.stringify(anonimizados, null, 0)}\n`);
  console.log(`[make-fixture] ${anonimizados.length} itens -> ${SAIDA}`);
}

main().catch((erro) => {
  console.error('[make-fixture] falhou:', erro instanceof Error ? erro.message : erro);
  process.exit(1);
});
