import type { ReactNode } from 'react';
import type { Acumulado } from '@/lib/apresentacao/veredito';
import { dataLegivel } from '@/lib/apresentacao/data';
import { Dinheiro } from './dinheiro';

/**
 * O QUE DÁ PARA FAZER: os dois caminhos, lado a lado, logo abaixo do veredito.
 *
 * A página é liderada pelas duas ações (A + C da §4.2 do design), e elas têm **ritos
 * diferentes**: a declaração ao RH é prospectiva e o professor resolve sozinho; a restituição
 * é pedido no PER/DCOMP Web, mês a mês, e só dos cinco últimos anos. Confundir os dois é o
 * risco número um da tela.
 *
 * O prescrito vem em linha cinza, menor, **depois** do valor no prazo. Na tela antiga ele
 * aparecia com a mesma tipografia e era o maior dos dois números, e a primeira leitura era
 * "tenho isso a receber" — falso, e anti-objetivo da §2.
 */
export function Acoes({
  acumulado,
  podeGerarDeclaracao,
  realce,
  onVerMesesNoPrazo,
}: {
  acumulado: Acumulado;
  /** `true` quando a sangria é `ativa`: é o cartão do RH que fica em destaque. */
  podeGerarDeclaracao: boolean;
  realce: boolean;
  /** Liga e desliga o realce dos meses no prazo, no mapa. */
  onVerMesesNoPrazo: () => void;
}): ReactNode {
  return (
    <section aria-labelledby="titulo-acoes" className="flex flex-col gap-3">
      <h2 id="titulo-acoes" className="text-xl font-semibold">
        O que dá para fazer
      </h2>

      <div className="grid gap-3 sm:grid-cols-2">
        <div
          className={`flex flex-col gap-2 rounded-lg border p-4 ${
            podeGerarDeclaracao ? 'border-neutral-900 bg-neutral-50' : 'border-neutral-400'
          }`}
        >
          <h3 className="text-lg font-semibold">Parar o desconto a mais</h3>
          <p className="text-base">
            {podeGerarDeclaracao
              ? 'Uma declaração de múltiplos vínculos entregue à escola que desconta por último interrompe o excesso a partir do próximo salário.'
              : 'Não encontramos desconto a mais no último mês do seu extrato, então não há o que interromper agora.'}
          </p>
          <div className="mt-auto flex flex-col gap-1">
            <button
              type="button"
              disabled
              className="self-start rounded-md bg-neutral-300 px-4 py-2 text-base font-medium text-neutral-700"
            >
              Gerar declaração para o RH
            </button>
            <span className="text-sm text-neutral-800">
              A declaração para o RH é o próximo passo do projeto e ainda não está pronta.
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-2 rounded-lg border border-neutral-400 p-4">
          <h3 className="text-lg font-semibold">Pedir de volta o que já pagou</h3>

          {acumulado.mesesAPedir > 0 ? (
            <>
              <p className="text-xl">
                <Dinheiro
                  centavos={acumulado.totalAPedirCentavos}
                  natureza="estimado"
                  elegibilidade="noPrazo"
                />
              </p>
              <p className="text-base">
                em {acumulado.mesesAPedir === 1 ? '1 mês ainda no prazo' : `${acumulado.mesesAPedir} meses ainda no prazo`}
                {acumulado.competenciasDivergentes.length > 0
                  ? ', pelos meses que você confirmou'
                  : ''}
                .
              </p>
            </>
          ) : (
            /* Sem este caso a tela imprimia "Em 0 meses ainda no prazo: R$ 0,00 — no prazo",
               que é o anti-objetivo da §2: zero com rótulo de prazo parecendo veredito. */
            <p className="text-base">Nenhum mês dentro do prazo de cinco anos tem valor a pedir.</p>
          )}

          {/* Antes esta linha dizia "1 mês prescreve em até 90 dias", que não diz **qual**
              mês nem **quando** — o professor não tinha o que anotar na agenda. O prazo é a
              única coisa nesta tela que expira, então ele sai com nome e data. */}
          {acumulado.mesesUrgentes > 0 && acumulado.prazoMaisCurto && (
            <p className="rounded-md bg-amber-50 px-3 py-2 text-base text-amber-950">
              <strong>{acumulado.prazoMaisCurto.competencia}</strong> vence em{' '}
              <strong>{dataLegivel(acumulado.prazoMaisCurto.prescreveEm)}</strong>
              {acumulado.prazoMaisCurto.diasRestantes === 0
                ? ' — hoje é o último dia.'
                : `, daqui a ${acumulado.prazoMaisCurto.diasRestantes} dias.`}{' '}
              Depois dessa data o valor desse mês não pode mais ser pedido.
              {acumulado.mesesUrgentes > 1 &&
                ` Outros ${acumulado.mesesUrgentes - 1} meses vencem logo em seguida.`}
            </p>
          )}

          {acumulado.mesesAPedir > 0 && (
            <button
              type="button"
              onClick={onVerMesesNoPrazo}
              className="self-start rounded-md bg-neutral-900 px-4 py-2 text-base font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              {realce
                ? 'Mostrar todos os meses de novo'
                : `Ver os ${acumulado.mesesAPedir} ${acumulado.mesesAPedir === 1 ? 'mês' : 'meses'} no prazo`}
            </button>
          )}

          {acumulado.mesesPrescritos > 0 && (
            <div className="text-sm text-neutral-800">
              Em{' '}
              {acumulado.mesesPrescritos === 1
                ? '1 mês já prescrito'
                : `${acumulado.mesesPrescritos} meses já prescritos`}{' '}
              há <Dinheiro centavos={acumulado.totalPrescritoCentavos} natureza="estimado" elegibilidade="prescrito" /> —{' '}
              <strong>fora do pedido</strong>, listado só para conferência.
            </div>
          )}

          <p className="text-base">
            Esse dinheiro segue um caminho diferente da declaração: é pedido de restituição, mês
            a mês, no PER/DCOMP Web da Receita Federal. Confira os valores contra o seu extrato
            antes de abrir o pedido — um pedido malfeito é negado e consome o prazo.
          </p>

          {acumulado.competenciasDivergentes.length > 0 && (
            <div className="rounded-md bg-neutral-100 px-3 py-2 text-base">
              <p>
                <strong>Meses a reconferir</strong> — você disse que a nossa leitura destes meses
                não bate com o seu extrato, então eles ficaram fora do total:
              </p>
              <p className="mt-1">{acumulado.competenciasDivergentes.join(', ')}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
