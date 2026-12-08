import type { ResultadoCompetencia, ResultadoTeto } from '@/lib/teto';
import { agruparPorAno, type GrupoAno } from './anos';
import type { Marca, Marcas } from './veredito';

/**
 * O mapa anos × 13 colunas: a visão que responde "quais meses" sem clique nenhum.
 *
 * A tela antiga dizia "16 meses acima do teto" num lugar e "6 meses a pedir" noutro, sem
 * nada explicando a diferença. São números diferentes porque são situações diferentes, e é
 * por isso que a célula tem **cinco** estados e não três (decisão do Cesar, 01/12/2026):
 * separar "você tem direito" de "você tinha", e "passou do teto" de "há o que pedir".
 *
 * Este módulo só deriva dados. Cor, glifo e rótulo são do componente.
 */

export type EstadoCelula =
  /** Acima do teto, com dinheiro a pedir dentro dos cinco anos. */
  | 'acimaNoPrazo'
  /** Acima do teto, com dinheiro — mas o prazo venceu. */
  | 'acimaPrescrito'
  /** Acima do teto e nada a pedir: uma fonte pagadora só, que já descontou até o teto. */
  | 'acimaSemPedido'
  /** Avaliado, não excedeu. */
  | 'dentroDoTeto'
  /** Fora do período coberto pelas tabelas, ou ausente do extrato. */
  | 'semDado';

export type Celula = {
  /** 1 a 12, e 13 para a gratificação natalina. */
  mes: number;
  /** `"08/2024"`; existe mesmo quando o estado é `semDado`. */
  competencia: string;
  estado: EstadoCelula;
  marca: Marca | undefined;
};

/** `GrupoAno` mais o que o mapa precisa. Sempre 13 células, de janeiro ao 13º. */
export type LinhaAno = GrupoAno & {
  celulas: Celula[];
  /** Competências avaliadas deste ano que o professor já respondeu, com qualquer marca. */
  conferidos: number;
};

export function estadoDaCompetencia(competencia: ResultadoCompetencia): EstadoCelula {
  if (!competencia.excedeuTeto) return 'dentroDoTeto';
  if (competencia.retidoAMaiorCentavos === 0) return 'acimaSemPedido';
  return competencia.prescricao.noPrazo ? 'acimaNoPrazo' : 'acimaPrescrito';
}

/**
 * Da mais severa para a menos. Serve para decidir a célula quando o motor entrega a **mesma**
 * competência duas vezes (`agruparPorAno` conta competências distintas, não registros): a
 * célula fica com a pior situação, porque esconder dinheiro no prazo atrás de um segundo
 * registro do mesmo mês é o defeito que esta tela existe para consertar.
 */
const SEVERIDADE: EstadoCelula[] = [
  'acimaNoPrazo',
  'acimaPrescrito',
  'acimaSemPedido',
  'dentroDoTeto',
  'semDado',
];

const MESES_DO_MAPA = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];

/** `"13/2024"` → 13. O 13º ocupa a última coluna por ser o maior. */
function mesDa(competencia: string): number {
  return Number(competencia.split('/')[0]);
}

export function montarMapa(teto: ResultadoTeto, marcas: Marcas): LinhaAno[] {
  return agruparPorAno(teto).map((grupo) => {
    const estados = new Map<number, EstadoCelula>();
    for (const competencia of grupo.meses) {
      const mes = mesDa(competencia.competencia);
      const novo = estadoDaCompetencia(competencia);
      const atual = estados.get(mes);
      if (atual === undefined || SEVERIDADE.indexOf(novo) < SEVERIDADE.indexOf(atual)) {
        estados.set(mes, novo);
      }
    }

    const celulas: Celula[] = MESES_DO_MAPA.map((mes) => {
      const competencia = `${String(mes).padStart(2, '0')}/${grupo.ano}`;
      const estado = estados.get(mes) ?? 'semDado';
      return {
        mes,
        competencia,
        estado,
        // Marca só existe onde há competência avaliada: marcar um mês que não lemos não é
        // conferência de nada, e contaria como conferido no portão da F4.
        marca: estado === 'semDado' ? undefined : marcas[competencia],
      };
    });

    return {
      ...grupo,
      celulas,
      conferidos: celulas.filter((c) => c.marca !== undefined).length,
    };
  });
}

/**
 * O ano que abre por padrão: o mais recente com mês acima do teto, porque é a resposta que o
 * professor veio buscar. Não havendo nenhum, o ano mais recente do extrato.
 */
export function anoInicial(linhas: LinhaAno[]): number | undefined {
  return (linhas.find((l) => l.mesesAcimaDoTeto > 0) ?? linhas[0])?.ano;
}

/**
 * O teto do ano, quando há um só — e `null` quando não há.
 *
 * "O teto é anual" é falso no modelo: `teto/tabelas.ts` resolve a vigência por
 * **competência**, e 2023 tem duas (a de maio mexeu na primeira faixa). Enunciar
 * "Teto de AAAA: R$ X" num ano de dois tetos seria afirmação falsa na tela — pior que a
 * coluna repetida que o enunciado veio substituir. Então é pergunta aos dados da linha.
 *
 * Ano sem mês avaliado também devolve `null`: não há teto a enunciar.
 */
export function tetoUnicoDoAno(linha: LinhaAno): number | null {
  const tetos = new Set(linha.meses.map((m) => m.tetoCentavos));
  return tetos.size === 1 ? [...tetos][0] : null;
}
