import type { ReactNode } from 'react';
import type { Celula, EstadoCelula, LinhaAno } from '@/lib/apresentacao/mapa';

/**
 * O mapa anos × 13 colunas: a resposta a "quais meses passaram do teto", sem clique nenhum.
 *
 * É a metade de cima da tela (alternativa C da §4.1 do design). A de baixo é a tabela do ano,
 * que serve para conferir sem clicar dezesseis vezes.
 *
 * **Cor nunca é o único portador**: cada estado tem glifo e vai inteiro no `aria-label`, com a
 * competência. Parte do público tem baixa visão, e a página é impressa.
 */

type Aparencia = {
  /** Vai para o `aria-label`, depois da competência. */
  rotulo: string;
  glifo: string;
  classe: string;
};

/**
 * Exaustivo de propósito: um sexto estado em `EstadoCelula` não compila até ganhar aparência,
 * em vez de chegar à tela como célula invisível.
 */
const APARENCIA: Record<EstadoCelula, Aparencia> = {
  acimaNoPrazo: {
    rotulo: 'acima do teto, com valor a pedir no prazo',
    glifo: '▲',
    classe: 'bg-red-100 text-red-950 border-red-700',
  },
  acimaPrescrito: {
    rotulo: 'acima do teto, valor prescrito',
    glifo: '△',
    classe: 'bg-neutral-200 text-neutral-900 border-neutral-600',
  },
  acimaSemPedido: {
    rotulo: 'acima do teto, sem nada a pedir',
    glifo: '◆',
    classe: 'bg-amber-100 text-amber-950 border-amber-700',
  },
  dentroDoTeto: {
    rotulo: 'dentro do teto',
    glifo: '·',
    classe: 'bg-emerald-50 text-emerald-950 border-emerald-700',
  },
  semDado: {
    rotulo: 'não avaliado',
    glifo: '',
    classe: 'bg-white text-neutral-500 border-neutral-300',
  },
};

const MARCA = { bate: '✓', naoBate: '✗' } as const;

const ROTULOS_DE_MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

const COMUM = 'flex h-8 w-full items-center justify-center gap-0.5 rounded border text-sm tabular-nums';

function CelulaDoMapa({
  celula,
  aberta,
  esmaecida,
  onSelecionar,
}: {
  celula: Celula;
  aberta: boolean;
  esmaecida: boolean;
  onSelecionar: (competencia: string) => void;
}): ReactNode {
  const { rotulo, glifo, classe } = APARENCIA[celula.estado];
  const marca = celula.marca ? MARCA[celula.marca] : '';
  const etiqueta = `${celula.competencia} — ${rotulo}${celula.marca ? `, ${celula.marca === 'bate' ? 'conferido' : 'marcado como divergente'}` : ''}`;
  // Esmaecer, nunca esconder: a alternativa A da §4.1 foi descartada porque o professor
  // precisa dos meses dentro do teto para confiar no resultado.
  const opacidade = esmaecida ? ' opacity-30' : '';

  if (celula.estado === 'semDado') {
    return (
      <td className="p-0.5">
        <span role="img" aria-label={etiqueta} className={`${COMUM} ${classe}${opacidade}`}>
          <span aria-hidden="true">–</span>
        </span>
      </td>
    );
  }

  return (
    <td className="p-0.5">
      <button
        type="button"
        aria-label={etiqueta}
        aria-pressed={aberta}
        onClick={() => onSelecionar(celula.competencia)}
        className={`${COMUM} ${classe}${opacidade} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700${aberta ? ' ring-2 ring-neutral-900' : ''}`}
      >
        <span aria-hidden="true">{glifo}</span>
        <span aria-hidden="true">{marca}</span>
      </button>
    </td>
  );
}

export function MapaTeto({
  linhas,
  anoSelecionado,
  competenciaAberta,
  realce,
  onSelecionar,
}: {
  linhas: LinhaAno[];
  anoSelecionado: number | undefined;
  competenciaAberta: string | undefined;
  /** `true` = esmaecer tudo que não é "acima com dinheiro no prazo" (§6.5). */
  realce: boolean;
  /** Seleciona o ano e abre aquele mês na tabela abaixo. */
  onSelecionar: (competencia: string) => void;
}): ReactNode {
  if (linhas.length === 0) return null;

  // Somados das linhas, não lidos do `resumo` do motor: dois caminhos para o mesmo número é
  // como a tela antiga chegou a mostrar 16 de um lado e 6 do outro sem explicar a diferença.
  const mesesLidos = linhas.reduce((total, l) => total + l.meses.length, 0);
  const comMultiplos = linhas.reduce(
    (total, l) => total + l.meses.filter((m) => m.multiplosVinculos).length,
    0,
  );
  const acimaDoTeto = linhas.reduce((total, l) => total + l.mesesAcimaDoTeto, 0);

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold">Onde você passou do teto</h2>

      <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-neutral-800">
        <span>{mesesLidos === 1 ? '1 mês lido' : `${mesesLidos} meses lidos`}</span>
        <span>{comMultiplos} com mais de um vínculo</span>
        <span>{acimaDoTeto} acima do teto</span>
      </p>

      <table className="w-full border-collapse">
        <caption className="sr-only">
          Meses do seu extrato por ano, com a situação de cada um em relação ao teto do INSS.
        </caption>
        <thead>
          <tr>
            <th scope="col" className="px-1 text-left text-sm font-medium">
              Ano
            </th>
            {ROTULOS_DE_MES.map((mes) => (
              <th key={mes} scope="col" className="px-0.5 text-center text-xs font-medium">
                {mes}
              </th>
            ))}
            <th scope="col" className="px-0.5 text-center text-xs font-medium">
              13º
            </th>
          </tr>
        </thead>
        <tbody>
          {linhas.map((linha) => (
            <tr
              key={linha.ano}
              aria-current={linha.ano === anoSelecionado ? 'true' : undefined}
              className={linha.ano === anoSelecionado ? 'bg-neutral-100' : undefined}
            >
              <th scope="row" className="whitespace-nowrap px-1 text-left align-middle">
                <span className="font-semibold tabular-nums">{linha.ano}</span>
                <span className="block text-xs font-normal text-neutral-700">
                  {linha.conferidos} de {linha.meses.length} conferidos
                </span>
              </th>
              {linha.celulas.map((celula) => (
                <CelulaDoMapa
                  key={celula.competencia}
                  celula={celula}
                  aberta={celula.competencia === competenciaAberta}
                  // O realce destaca o que o cartão de restituição conta, e o cartão não conta
              // mês que o professor disse que não bate: acender a célula dele faria o botão
              // prometer "ver os 3 meses" e acender 4.
              esmaecida={
                realce && !(celula.estado === 'acimaNoPrazo' && celula.marca !== 'naoBate')
              }
                  onSelecionar={onSelecionar}
                />
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-neutral-800">
        {(Object.keys(APARENCIA) as EstadoCelula[]).map((estado) => (
          <li key={estado} className="flex items-center gap-1">
            <span aria-hidden="true" className={`${APARENCIA[estado].classe} rounded border px-1`}>
              {APARENCIA[estado].glifo || '–'}
            </span>
            <span>{APARENCIA[estado].rotulo}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
