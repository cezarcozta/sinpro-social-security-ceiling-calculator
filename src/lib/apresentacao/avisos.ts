import type { ParseResult, WarningCode } from '@/lib/cnis';
import { VIGENCIAS, type CodigoAvisoTeto, type ResultadoTeto } from '@/lib/teto';
import { indicadoresExibiveis } from './indicadores';

/**
 * Avisos das três camadas (parser, motor, indicadores do próprio INSS) traduzidos para
 * português e reunidos numa lista só.
 *
 * Duas regras da §9 da spec da F2 vivem aqui:
 *
 * - **Falhar aberto.** Nada é suprimido para a tela ficar limpa, e código que não
 *   conhecemos sai com frase genérica e gravidade alta — assume o pior, porque não saber
 *   o que uma linha significa é pior que saber que ela foi descartada.
 * - **Um bloco só.** Três listas de aviso em lugares diferentes era o caminho para o
 *   professor não ler nenhuma.
 */

export type Gravidade = 'alta' | 'media';
export type Origem = 'parser' | 'motor' | 'inss';

export type AvisoExibivel = {
  codigo: string;
  /** O que aconteceu e o que isso faz com o resultado, sem jargão de parser. */
  frase: string;
  /** O `detalhe` da origem, cru. */
  detalhe: string;
  /** Onde aconteceu: competência, ou página e vínculo. */
  contexto?: string;
  gravidade: Gravidade;
  origem: Origem;
  /**
   * `false` = código que esta versão da tela não conhece. A tela então **exibe o código
   * cru** junto da frase genérica (§6.5 do design da F3): sem isso, um motor mais novo que a
   * tela produziria um aviso impossível de identificar.
   */
  conhecido: boolean;
};

/**
 * Dicionário exaustivo: `Record` sobre a união dos códigos, então acrescentar um código no
 * parser ou no motor **não compila** até ganhar frase aqui.
 *
 * `alta` = dado perdido ou número afetado. `media` = a leitura se apoiou em algo e pede
 * conferência, mas nada foi descartado.
 */
export const FRASES: Record<WarningCode | CodigoAvisoTeto, { frase: string; gravidade: Gravidade }> =
  {
    LAYOUT_DESCONHECIDO: {
      frase:
        'Uma tabela do extrato veio num formato que não conhecemos, e as competências dela ficaram fora da conta.',
      gravidade: 'alta',
    },
    CELULA_ORFA: {
      frase:
        'Um valor do extrato ficou solto, sem coluna identificável. Pode ser remuneração que não entrou na conta.',
      gravidade: 'media',
    },
    COMPETENCIA_DUPLICADA: {
      frase:
        'O mesmo mês aparece mais de uma vez no extrato. Confira esse mês com atenção: pode ser repetição de leitura ou dois recolhimentos de verdade.',
      gravidade: 'media',
    },
    // Gravidade `media`, não `alta`: no extrato real do Cesar isto saía quatro vezes em
    // vermelho dizendo que nada daquele vínculo foi somado — quando o extrato simplesmente
    // não traz mês nenhum ali. Nada se perdeu, então o aviso pede conferência, não alarme.
    NATUREZA_INDEFINIDA: {
      frase:
        'Um vínculo do seu extrato não traz tabela de meses, então não havia valor nenhum para somar nele. O tipo do vínculo foi deduzido do cadastro.',
      gravidade: 'media',
    },
    NATUREZA_DIVERGENTE: {
      frase:
        'O formato da tabela e o tipo de filiado discordam num vínculo. Seguimos o formato da tabela, que é o que traz os valores.',
      gravidade: 'media',
    },
    TABELA_DESCARTADA: {
      frase:
        'Um vínculo trouxe duas tabelas de formatos diferentes, e só uma pôde ser usada. As competências da outra ficaram fora da conta.',
      gravidade: 'alta',
    },
    CABECALHO_REAPROVEITADO: {
      frase:
        'Uma tabela continuou na página seguinte sem repetir o cabeçalho. Lemos as colunas pela posição da página anterior — confira esses meses.',
      gravidade: 'media',
    },
    BLOCO_PULADO: {
      frase:
        'Um trecho do extrato não pôde ser lido, e as competências dele ficaram fora da conta.',
      gravidade: 'alta',
    },
    BENEFICIO_IGNORADO: {
      frase:
        'Seu extrato traz um benefício do INSS, que não entra na conta do teto: benefício não é salário, e quem se aposenta e volta a trabalhar contribui sobre o trabalho.',
      gravidade: 'media',
    },
    NENHUM_VINCULO: {
      frase:
        'Não encontramos nenhum vínculo de trabalho neste PDF. Confira se o arquivo é o extrato que lista os vínculos com as remunerações, baixado no Meu INSS.',
      gravidade: 'alta',
    },
    NENHUMA_COMPETENCIA: {
      frase:
        'Os vínculos foram lidos, mas nenhum deles trouxe meses com valores. Confira se o extrato baixado é o que traz as remunerações mês a mês.',
      gravidade: 'alta',
    },
    DUPLICADA_DESCARTADA: {
      frase:
        'O mesmo mês apareceu repetido numa tabela de salário, e consideramos só a primeira linha — somar dobraria a remuneração do mês e inventaria crédito.',
      gravidade: 'alta',
    },
    COMPETENCIA_INVALIDA: {
      frase: 'Um mês veio escrito de forma que não reconhecemos, e ficou fora do cálculo.',
      gravidade: 'alta',
    },
    ALIQUOTA_DIVERGENTE: {
      frase:
        'Num recolhimento próprio, o valor pago não corresponde à alíquota que o extrato indica. Não entendemos essa linha, então o resultado dela é duvidoso.',
      gravidade: 'media',
    },
    BASE_AUSENTE: {
      frase:
        'Há contribuição paga sem o salário de contribuição correspondente. Sem essa base não há como dizer quanto era devido, então esse valor ficou fora do total.',
      gravidade: 'alta',
    },
    PRESCRICAO_INDETERMINADA: {
      frase:
        'Não foi possível calcular o prazo de cinco anos de um mês, então ele não entrou no total a pedir.',
      gravidade: 'media',
    },
  };

const GENERICO = {
  frase:
    'Houve uma linha do extrato que não entendemos. O resultado pode estar incompleto — confira os valores contra o seu extrato.',
  gravidade: 'alta' as const,
};

const PESO: Record<Gravidade, number> = { alta: 0, media: 1 };

/** Ordem estável: gravidade alta primeiro, e dentro da gravidade a ordem de entrada. */
/** Primeira e última competência com tabela de teto, em meses desde o ano 0. */
const PRIMEIRA_VIGENCIA = (() => {
  const [ano, mes] = VIGENCIAS[0].vigencia.split('-');
  return Number(ano) * 12 + Number(mes);
})();
const ULTIMA_VIGENCIA = (() => {
  const [ano, mes] = VIGENCIAS[VIGENCIAS.length - 1].vigencia.split('-');
  return Number(ano) * 12 + Number(mes);
})();
/** Folga depois da última tabela: o ano corrente inteiro, até a portaria seguinte sair. */
const FOLGA_EM_MESES = 12;

/**
 * A data de referência vem do relógio do aparelho, e o motor decide prescrição com ela. Com
 * o relógio anos à frente, tudo aparece prescrito e o professor conclui que não tem nada a
 * pedir; anos atrás, mês já prescrito entra no total e ele leva ao e-CAC um pedido morto.
 * Nenhum dos dois é visível sem este aviso.
 */
function dataImplausivel(dataReferencia: string): boolean {
  const [ano, mes] = dataReferencia.split('-');
  const ordinal = Number(ano) * 12 + Number(mes);
  return ordinal < PRIMEIRA_VIGENCIA || ordinal > ULTIMA_VIGENCIA + FOLGA_EM_MESES;
}

export function avisosExibiveis(parse: ParseResult, teto: ResultadoTeto): AvisoExibivel[] {
  const lista: AvisoExibivel[] = [];

  if (dataImplausivel(teto.dataReferencia)) {
    lista.push({
      codigo: 'DATA_SUSPEITA',
      frase:
        'A data do seu aparelho está fora do período que esta calculadora cobre. Os prazos de cinco anos foram calculados com ela, então podem estar errados — confira a data e a hora do aparelho e leia o extrato de novo.',
      gravidade: 'alta',
      conhecido: true,
      origem: 'motor',
      detalhe: `data usada no cálculo: ${teto.dataReferencia}`,
    });
  }

  for (const aviso of parse.warnings) {
    const conhecida = FRASES[aviso.codigo];
    const { frase, gravidade } = conhecida ?? GENERICO;
    lista.push({
      codigo: aviso.codigo,
      frase,
      gravidade,
      conhecido: conhecida !== undefined,
      origem: 'parser',
      detalhe: aviso.detalhe,
      contexto:
        aviso.seq === undefined
          ? `página ${aviso.pagina}`
          : `página ${aviso.pagina}, vínculo ${aviso.seq}`,
    });
  }

  for (const aviso of teto.avisos) {
    const conhecida = FRASES[aviso.codigo];
    const { frase, gravidade } = conhecida ?? GENERICO;
    lista.push({
      codigo: aviso.codigo,
      frase,
      gravidade,
      conhecido: conhecida !== undefined,
      origem: 'motor',
      detalhe: aviso.detalhe,
      contexto: `competência ${aviso.competencia}`,
    });
  }

  // Os indicadores do INSS entram agrupados por código, com a descrição que o próprio
  // INSS escreveu na legenda do extrato, e só os que pedem conferência. `IREC-MEI` e
  // `IREC-LC123` ficam de fora daqui: são o regime de recolhimento, o motor os consome, e
  // chamá-los de pendência era avisar sobre o dado que entendemos.
  for (const indicador of indicadoresExibiveis(parse.extrato).avisos) {
    lista.push({
      codigo: indicador.codigo,
      frase:
        indicador.descricao === ''
          ? 'O INSS marcou este ponto do seu extrato. Isso pode afetar os valores registrados — vale conferir no extrato original.'
          : `O INSS marcou: ${indicador.descricao}`,
      // `media`, inclusive para código que não classificamos: um indicador que não
      // conhecemos pede conferência, mas não é dado perdido — e `alta` ao lado de uma
      // tabela descartada apagaria a diferença. Falhar aberto está em aparecer e em
      // mostrar o código cru, não em inflar a gravidade.
      gravidade: 'media',
      // "Conhecido" aqui é "a tela sabe dizer o que isto é". Sem descrição na legenda ela
      // não sabe, mesmo classificando o código — e então o `AcordeaoAvisos` mostra o código
      // cru, que é o que o professor tem para conferir no extrato.
      conhecido: indicador.classificado && indicador.descricao !== '',
      origem: 'inss',
      detalhe: indicador.onde,
    });
  }

  return lista.sort((a, b) => PESO[a.gravidade] - PESO[b.gravidade]);
}

/**
 * Avisos idênticos reunidos num item só: quatro `LAYOUT_DESCONHECIDO` viram "4 vínculos não
 * puderam ser lidos", com a lista das ocorrências na linha de detalhe.
 *
 * Agrupar não é esconder — a §2 do design chama isso de anti-objetivo. A `quantidade` e as
 * `ocorrencias` guardam tudo que a lista plana tinha; o que sai da tela é a repetição da
 * mesma frase, que era o que ensinava o professor a não ler aviso nenhum.
 */
export type AvisoAgrupado = {
  codigo: string;
  frase: string;
  gravidade: Gravidade;
  origem: Origem;
  conhecido: boolean;
  /** Quantos avisos idênticos foram reunidos; 1 quando não houve agrupamento. */
  quantidade: number;
  /** `"contexto — detalhe"` de cada ocorrência, na ordem de entrada. */
  ocorrencias: string[];
};

export function agruparAvisos(avisos: AvisoExibivel[]): AvisoAgrupado[] {
  // Chave por origem **e** código: `COMPETENCIA_DUPLICADA` do parser e
  // `DUPLICADA_DESCARTADA` do motor falam do mesmo mês com frases diferentes, e juntá-los
  // apagaria a diferença entre "confira" e "descartamos a segunda linha".
  const grupos = new Map<string, AvisoAgrupado>();

  for (const aviso of avisos) {
    const ocorrencia = aviso.contexto ? `${aviso.contexto} — ${aviso.detalhe}` : aviso.detalhe;
    const chave = `${aviso.origem}|${aviso.codigo}`;
    const grupo = grupos.get(chave);
    if (grupo) {
      grupo.quantidade += 1;
      grupo.ocorrencias.push(ocorrencia);
      continue;
    }
    grupos.set(chave, {
      codigo: aviso.codigo,
      frase: aviso.frase,
      gravidade: aviso.gravidade,
      origem: aviso.origem,
      conhecido: aviso.conhecido,
      quantidade: 1,
      ocorrencias: [ocorrencia],
    });
  }

  // A ordem é a de primeira aparição, e a entrada já vem ordenada por gravidade: o `sort` de
  // `avisosExibiveis` continua sendo a única regra de ordem no módulo.
  return [...grupos.values()];
}

/**
 * A linha curta do topo da página, quando há aviso de gravidade alta (§6.3). Ela paga o
 * requisito da §9 — a ressalva antes do número — sem a parede de texto que era o preço
 * errado para isso.
 *
 * Conta **ocorrências**, não grupos, porque é o tamanho do estrago que importa. E não diz
 * "vínculo": `DATA_SUSPEITA` e `BASE_AUSENTE` também são gravidade alta, e nomear vínculo
 * ali seria mentir sobre a data do aparelho.
 */
export function textoDeAlerta(agrupados: AvisoAgrupado[]): string | undefined {
  const altas = agrupados.filter((a) => a.gravidade === 'alta');

  // `DATA_SUSPEITA` lidera e tem frase própria. É o único aviso em que os números do topo
  // saem **errados** em vez de incompletos: com o relógio torto, tudo pode aparecer
  // prescrito e o professor conclui que não tem nada a pedir. A frase genérica ("pode não
  // ter entrado na conta") seria a mais branda do conjunto para o pior caso, e a frase que
  // explica o problema mora no acordeão, que nasce fechado.
  if (altas.some((a) => a.codigo === 'DATA_SUSPEITA')) {
    return 'A data do seu aparelho está fora do período que esta calculadora cobre, e os prazos de cinco anos foram calculados com ela — ver avisos';
  }

  const pontos = altas.reduce((total, a) => total + a.quantidade, 0);
  if (pontos === 0) return undefined;

  return pontos === 1
    ? '1 ponto do seu extrato pode não ter entrado na conta — ver avisos'
    : `${pontos} pontos do seu extrato podem não ter entrado na conta — ver avisos`;
}
