import { Fragment, type ReactNode } from 'react';
import type { ResultadoCompetencia } from '@/lib/teto';
import { textoDivergencia } from '@/lib/apresentacao/divergencia';
import type { FontePagadora } from '@/lib/apresentacao/fontes';
import { tetoUnicoDoAno, type Celula, type LinhaAno } from '@/lib/apresentacao/mapa';
import type { Marca, Marcas } from '@/lib/apresentacao/veredito';
import { Dinheiro, rotuloDe, type Declaracao } from './dinheiro';

/**
 * A tabela do ano, mês a mês, com o mês aberto expandido: a metade de baixo da tela
 * (alternativa B da §4.1 do design). O mapa responde "quais meses"; aqui o professor confere
 * contra o PDF sem clicar dezesseis vezes.
 *
 * Duas coisas vêm da tela de conferência antiga e continuam sendo o ponto desta tabela:
 *
 * 1. o detalhe por **empregador**, que o motor não tem (`camadas` é por natureza) e que é o
 *    que o professor consegue comparar com o PDF dele;
 * 2. o portão da F4 — a carta ao RH só sai de mês conferido.
 *
 * O que mudou: os rádios existem **só no mês aberto**. Eram 71 pares na página do extrato
 * real, e uma página cheia de rádios não é uma pergunta, é um formulário.
 */

/** `"2026-03-20"` → `"20/03/2026"`, que é como o professor lê data. */
function dataBr(iso: string): string {
  const [ano, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${ano}`;
}

const MESES_PT = [
  'JAN',
  'FEV',
  'MAR',
  'ABR',
  'MAI',
  'JUN',
  'JUL',
  'AGO',
  'SET',
  'OUT',
  'NOV',
  'DEZ',
] as const;

/** `"07/2026"` → `"JUL/2026"`; `"13/2024"` → `"13º/2024"`. A chave interna continua `MM/AAAA`. */
export function rotuloCompetencia(competencia: string): string {
  const [mes, ano] = competencia.split('/');
  const n = Number(mes);
  if (n === 13) return `13º/${ano}`;
  if (n >= 1 && n <= 12) return `${MESES_PT[n - 1]}/${ano}`;
  return competencia;
}

const MARCA = { bate: '✓', naoBate: '✗' } as const;

function Fonte({ fonte }: { fonte: FontePagadora }): ReactNode {
  return (
    <li className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <span className="break-all text-sm text-neutral-800">
        {/* Nome quando o extrato traz um legível, com o código abaixo; nunca se inventa nome. */}
        {fonte.nome ? (
          <>
            <span className="block font-medium text-neutral-900">{fonte.nome}</span>
            <span className="block text-xs text-neutral-700">{fonte.rotulo}</span>
          </>
        ) : (
          fonte.rotulo
        )}
      </span>
      <Dinheiro
        centavos={fonte.valorCentavos}
        natureza={fonte.lido ? 'lido' : 'estimado'}
        elegibilidade="naoSeAplica"
      />
    </li>
  );
}

function DetalheDoMes({
  mes,
  fontes,
  marca,
  onMarcar,
}: {
  mes: ResultadoCompetencia;
  fontes: FontePagadora[];
  marca: Marca | undefined;
  onMarcar: (competencia: string, marca: Marca) => void;
}): ReactNode {
  const { competencia, prescricao } = mes;

  return (
    <fieldset className="my-1 flex flex-col gap-2 border-l-2 border-neutral-300 py-2 pr-1 pl-4">
      <legend className="px-1 font-medium">Competência {rotuloCompetencia(competencia)}</legend>

      {mes.decimoTerceiro && (
        <p className="text-sm text-neutral-800">
          13º salário: tem <strong>teto próprio</strong>, calculado em separado do salário de
          dezembro.
        </p>
      )}

      {fontes.length > 0 && (
        <div>
          <p className="text-sm text-neutral-800">
            {fontes.length === 1 ? 'Fonte pagadora:' : 'Fontes pagadoras:'}
          </p>
          <ul className="mt-1 flex flex-col gap-2">
            {fontes.map((fonte, i) => (
              <Fonte key={`${fonte.rotulo}-${i}`} fonte={fonte} />
            ))}
          </ul>
        </div>
      )}

      {!prescricao.noPrazo && (
        <p className="text-sm text-neutral-800">
          O prazo de cinco anos deste mês venceu em {dataBr(prescricao.prescreveEm)}:{' '}
          <strong>fora do pedido</strong>. Fica listado só para conferência.
        </p>
      )}

      {prescricao.noPrazo && prescricao.urgente && (
        <p className="rounded-md bg-amber-50 px-2 py-1 text-sm text-amber-950">
          Atenção ao prazo: este mês prescreve em {dataBr(prescricao.prescreveEm)}, em menos de
          90 dias ({prescricao.diasRestantes} dias).
        </p>
      )}

      <div className="no-print flex flex-wrap gap-x-5 gap-y-1 pt-1">
        <label className="flex items-center gap-2 text-base">
          <input
            type="radio"
            name={`confere-${competencia}`}
            checked={marca === 'bate'}
            onChange={() => onMarcar(competencia, 'bate')}
          />
          Bate com meu PDF
        </label>
        <label className="flex items-center gap-2 text-base">
          <input
            type="radio"
            name={`confere-${competencia}`}
            checked={marca === 'naoBate'}
            onChange={() => onMarcar(competencia, 'naoBate')}
          />
          Não bate
        </label>
      </div>

      {marca === 'naoBate' && (
        <div className="no-print flex flex-col gap-1 rounded-md bg-neutral-100 p-3">
          <label htmlFor={`divergencia-${competencia}`} className="text-sm font-medium">
            Texto do mês que não bateu
          </label>
          <p className="text-sm text-neutral-800">
            Copie para registro, se quiser guardar o que lemos neste mês. Nada é enviado
            automaticamente: só sai do seu dispositivo se você mesmo mandar.
          </p>
          <textarea
            id={`divergencia-${competencia}`}
            readOnly
            rows={10}
            className="w-full rounded-md border border-neutral-400 bg-white p-2 font-mono text-sm"
            value={textoDivergencia(mes, fontes)}
          />
        </div>
      )}
    </fieldset>
  );
}

/**
 * As colunas de dinheiro, declaradas **uma vez**: o `<th>` imprime a natureza e a célula
 * recebe a mesma declaração em `rotuladoPor`, então cabeçalho e célula não têm como
 * divergir por descuido. É o que permite tirar "valor exato" de dentro de trinta células
 * sem afrouxar a §9 — o número continua dizendo o que é, só que uma vez por coluna.
 *
 * Soma, Teto e Acima do teto são sempre aritmética do motor; Pago a mais é sempre
 * estimativa. O que varia de mês para mês é só a elegibilidade, e por isso ela continua
 * saindo na célula.
 *
 * **Daqui em diante o `<thead>` faz parte da garantia da §9**: ele é o rótulo de trinta
 * números. Nunca escondê-lo — nem com `no-print`, nem por rolagem que o tire da tela sem
 * `sticky`. Há teste prendendo o caso da impressão.
 */
const COLUNAS = {
  soma: { titulo: 'Soma do mês', declaracao: { natureza: 'exato', elegibilidade: 'naoSeAplica' } },
  teto: { titulo: 'Teto', declaracao: { natureza: 'exato', elegibilidade: 'naoSeAplica' } },
  acima: {
    titulo: 'Acima do teto',
    declaracao: { natureza: 'exato', elegibilidade: 'naoSeAplica' },
  },
  pago: {
    titulo: 'Pago a mais',
    declaracao: { natureza: 'estimado', elegibilidade: 'naoSeAplica' },
  },
} satisfies Record<string, { titulo: string; declaracao: Declaracao }>;

const ORDEM = ['soma', 'teto', 'acima', 'pago'] as const;

/**
 * A faixa da esquerda. Vermelha quando há excesso, cinza quando o excesso prescreveu — e
 * nunca sozinha: a situação também está em texto na linha e no `aria-label` do mapa.
 */
function faixaDa(celula: Celula | undefined): string {
  switch (celula?.estado) {
    case 'acimaNoPrazo':
    case 'acimaSemPedido':
      return 'border-l-4 border-l-red-700';
    case 'acimaPrescrito':
      return 'border-l-4 border-l-neutral-500';
    default:
      return 'border-l-4 border-l-transparent';
  }
}

export function TabelaAno({
  linha,
  fontes,
  marcas,
  competenciaAberta,
  onAbrir,
  onMarcar,
}: {
  linha: LinhaAno;
  /** Por competência, como `fontesPorCompetencia` devolve. */
  fontes: Map<string, FontePagadora[]>;
  marcas: Marcas;
  competenciaAberta: string | undefined;
  onAbrir: (competencia: string) => void;
  onMarcar: (competencia: string, marca: Marca) => void;
}): ReactNode {
  const porCompetencia = new Map(linha.celulas.map((c) => [c.competencia, c]));

  /* O teto só sai da grade quando é um só no ano: doze repetições idênticas são ruído, mas
     enunciar um teto que não vale para todos os meses seria afirmação falsa. */
  const tetoDoAno = tetoUnicoDoAno(linha);
  const colunas = ORDEM.filter((chave) => chave !== 'teto' || tetoDoAno === null);
  const temDecimoTerceiro = linha.meses.some((m) => m.competencia.startsWith('13/'));

  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-xl font-semibold">
        {linha.ano}
        <span className="ml-2 text-base font-normal text-neutral-800">
          {linha.mesesAcimaDoTeto === 1
            ? '1 mês acima do teto'
            : `${linha.mesesAcimaDoTeto} meses acima do teto`}
        </span>
      </h2>
      <p className="flex flex-wrap items-baseline gap-x-3 text-sm text-neutral-800">
        {/* §6.1 põe o valor do ano nesta linha: sem ele o professor soma a coluna de cabeça.
            Zero não aparece — "R$ 0,00 no prazo" é veredito falso (anti-objetivo da §2). */}
        {linha.totalAPedirCentavos > 0 && (
          <Dinheiro
            centavos={linha.totalAPedirCentavos}
            natureza="estimado"
            elegibilidade="noPrazo"
          />
        )}
        <span>
          {linha.conferidos} de {linha.meses.length} conferidos
        </span>
      </p>

      {tetoDoAno !== null && (
        <p className="flex flex-wrap items-baseline gap-x-2 border-b border-neutral-200 pb-2 text-base">
          <span>Teto de {linha.ano}:</span>
          <Dinheiro centavos={tetoDoAno} natureza="exato" elegibilidade="naoSeAplica" />
          <span>por mês.{temDecimoTerceiro ? ' O 13º tem teto próprio.' : ''}</span>
        </p>
      )}

      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-neutral-300 text-sm">
            <th scope="col" className="py-1 pr-4 pl-2 font-medium">
              Mês
            </th>
            {colunas.map((chave) => {
              const { titulo, declaracao } = COLUNAS[chave];
              return (
                <th key={chave} scope="col" className="py-1 pr-4 text-right font-medium">
                  {titulo}
                  <span className="block text-sm font-normal text-neutral-700">
                    {rotuloDe(declaracao.natureza, declaracao.elegibilidade)}
                  </span>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {linha.meses.map((mes) => {
            const aberto = mes.competencia === competenciaAberta;
            const marca = marcas[mes.competencia];
            const faixa = faixaDa(porCompetencia.get(mes.competencia));

            return (
              <Fragment key={mes.competencia}>
                <tr
                  className={`border-b border-neutral-200 align-baseline ${faixa} ${
                    aberto ? 'bg-neutral-100' : ''
                  }`}
                >
                  <td className="py-1 pr-4 pl-2">
                    <button
                      type="button"
                      aria-expanded={aberto}
                      onClick={() => onAbrir(mes.competencia)}
                      className="font-medium underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                    >
                      {rotuloCompetencia(mes.competencia)}
                    </button>
                    {marca && (
                      <span
                        className="ml-2"
                        title={marca === 'bate' ? 'conferido' : 'marcado como divergente'}
                      >
                        {MARCA[marca]}
                      </span>
                    )}
                  </td>
                  {/* Os quatro números ficam na linha **sempre**, aberta ou fechada: o mês que
                      o professor abre é justamente o que ele está conferindo contra o PDF, e
                      era o único que perdia teto, excesso e pago a mais. O papel também. */}
                  <td className="py-1 pr-4 text-right">
                    <Dinheiro
                      centavos={mes.somaBaseCentavos}
                      natureza="exato"
                      elegibilidade="naoSeAplica"
                      rotuladoPor={COLUNAS.soma.declaracao}
                    />
                  </td>
                  {tetoDoAno === null && (
                    <td className="py-1 pr-4 text-right">
                      <Dinheiro
                        centavos={mes.tetoCentavos}
                        natureza="exato"
                        elegibilidade="naoSeAplica"
                        rotuladoPor={COLUNAS.teto.declaracao}
                      />
                    </td>
                  )}
                  {/* As duas colunas só fundem quando **nenhuma** das duas tem valor: aí
                      diziam a mesma coisa duas vezes ("dentro do teto" e "—"), onze vezes
                      por ano. Havendo qualquer valor, as duas células ficam — inclusive no
                      mês sem excesso cujo `retidoAMaiorCentavos` é positivo por resíduo de
                      arredondamento da cascata, que entra no total do ano e precisa poder
                      ser reconciliado aqui. */}
                  {mes.excedeuTeto || mes.retidoAMaiorCentavos > 0 ? (
                    <>
                      <td className="py-1 pr-4 text-right">
                        {mes.excedeuTeto ? (
                          <Dinheiro
                            centavos={mes.baseExcedenteCentavos}
                            natureza="exato"
                            elegibilidade="naoSeAplica"
                            rotuladoPor={COLUNAS.acima.declaracao}
                          />
                        ) : (
                          <span className="text-sm text-neutral-700">dentro do teto</span>
                        )}
                      </td>
                      <td className="py-1 pr-4 text-right">
                        {mes.retidoAMaiorCentavos > 0 ? (
                          <Dinheiro
                            centavos={mes.retidoAMaiorCentavos}
                            natureza="estimado"
                            elegibilidade={mes.prescricao.noPrazo ? 'noPrazo' : 'prescrito'}
                            rotuladoPor={COLUNAS.pago.declaracao}
                          />
                        ) : (
                          <span className="text-sm text-neutral-700">nada a pedir</span>
                        )}
                      </td>
                    </>
                  ) : (
                    <td colSpan={2} className="py-1 pr-4 text-right text-sm text-neutral-700">
                      dentro do teto
                    </td>
                  )}
                </tr>

                {aberto && (
                  <tr className={`border-b border-neutral-200 bg-neutral-100 ${faixa}`}>
                    <td colSpan={colunas.length + 1} className="py-1">
                      <DetalheDoMes
                        mes={mes}
                        fontes={fontes.get(mes.competencia) ?? []}
                        marca={marca}
                        onMarcar={onMarcar}
                      />
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
