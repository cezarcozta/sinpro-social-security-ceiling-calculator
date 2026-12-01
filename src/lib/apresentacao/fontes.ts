import type { CnisExtrato, NaturezaVinculo } from '@/lib/cnis';

/**
 * Quem pagou o quê, mês a mês — o dado que a conferência precisa e que a saída do motor
 * **não** tem.
 *
 * `ResultadoCompetencia.camadas` agrupa por natureza (todo o CLT somado, todo o prestador
 * somado), porque é assim que a cascata do teto funciona. Para conferir contra o PDF, o
 * professor precisa de outra coisa: uma linha por empregador, com o valor daquele
 * empregador. Isso só existe no `CnisExtrato`, então a tela deriva aqui.
 *
 * As duas regras de duplicata são **as mesmas do motor** (`teto/competencias.ts`), de
 * propósito: se a tela somasse o que o motor descartou, a soma das linhas não fecharia com
 * a base do mês e o professor veria dois números diferentes para a mesma coisa. Um teste
 * fixa essa igualdade em toda competência da fixture.
 */

export type FontePagadora = {
  /** Código do empregador como o CNIS escreve (CNPJ, CEI ou CNO), ou `vínculo N`. */
  rotulo: string;
  /**
   * Razão social, quando o extrato traz uma legível em "Origem do Vínculo". Campo novo ao
   * lado do `rotulo`, nunca em vez dele: `textoDivergencia` usa o rótulo no registro que o
   * professor guarda, e um teste de invariante casa a soma das fontes com a base do motor.
   */
  nome?: string;
  natureza: NaturezaVinculo;
  valorCentavos: number;
  /** `true` = valor escrito no extrato; `false` = remuneração, com desconto estimado. */
  lido: boolean;
};

/**
 * "Origem do Vínculo" às vezes é a razão social, às vezes um código, às vezes a palavra que
 * o CNIS usa para dizer que a linha não é um vínculo de trabalho. Serve como nome quando tem
 * pelo menos uma letra e não é uma dessas palavras; fora disso, **não se inventa nome** e a
 * tela mostra só o código, como antes.
 */
const PALAVRAS_ESTRUTURAIS = new Set(['Benefício']);

export function nomeDoEmpregador(origem: string | undefined): string | undefined {
  const texto = origem?.trim();
  if (!texto || PALAVRAS_ESTRUTURAIS.has(texto) || !/\p{L}/u.test(texto)) return undefined;
  return texto;
}

export function fontesPorCompetencia(extrato: CnisExtrato): Map<string, FontePagadora[]> {
  const porCompetencia = new Map<string, FontePagadora[]>();

  const acrescentar = (competencia: string, fonte: FontePagadora) => {
    const lista = porCompetencia.get(competencia);
    if (lista) lista.push(fonte);
    else porCompetencia.set(competencia, [fonte]);
  };

  for (const vinculo of extrato.vinculos) {
    const rotulo = vinculo.codigoEmp ?? `vínculo ${vinculo.seq}`;
    const nome = nomeDoEmpregador(vinculo.origem);

    if (vinculo.natureza === 'CI_PROPRIO') {
      // Recolhimento próprio: duas guias no mesmo mês somam de verdade.
      const soma = new Map<string, number>();
      for (const c of vinculo.contribuicoes) {
        soma.set(c.competencia, (soma.get(c.competencia) ?? 0) + c.salarioContribuicaoCentavos);
      }
      for (const [competencia, valorCentavos] of soma) {
        acrescentar(competencia, {
          rotulo,
          nome,
          natureza: 'CI_PROPRIO',
          valorCentavos,
          lido: true,
        });
      }
      continue;
    }

    // Salário: competência repetida na mesma tabela é artefato de leitura — fica a primeira.
    const vistas = new Set<string>();
    for (const r of vinculo.remuneracoes) {
      if (vistas.has(r.competencia)) continue;
      vistas.add(r.competencia);
      acrescentar(r.competencia, {
        rotulo,
        nome,
        natureza: vinculo.natureza,
        valorCentavos: r.valorCentavos,
        lido: false,
      });
    }
  }

  return porCompetencia;
}
