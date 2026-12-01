import type { ReactNode } from 'react';
import type { ResultadoCompetencia } from '@/lib/teto';
import type { Acumulado, Sangria } from '@/lib/apresentacao/veredito';
import { Dinheiro } from './dinheiro';

/**
 * HOJE: o veredito no topo da página.
 *
 * A manchete é comandada pelo **dinheiro**, não pela janela de 12 meses — e essa é a
 * correção do defeito que a tela carregava em dois lugares ao mesmo tempo:
 *
 * - um extrato cujo último mês não excedeu, mas que tem seis meses pedíveis, dizia "passou
 *   do teto recentemente" e escondia os R$ 190,90 e os seis meses que o professor veio
 *   buscar;
 * - um extrato com 29 meses acima do teto e nada a pedir dizia **"não encontramos mês acima
 *   do teto"**, que é o oposto do que aconteceu. `sangria.tipo === 'nenhuma'` nunca
 *   significou isso: significa só que nada aconteceu nos últimos 12 meses.
 *
 * Daí a precedência de `tituloDe`, em vez da cadeia de ternários sobre `sangria.tipo`.
 *
 * O risco número um desta tela continua sendo o professor achar que a carta ao RH devolve o
 * passado: a frase que diz o contrário é anti-objetivo da §2 do design e não pode sair daqui.
 */

/** Pluralização de "mês", que aparece em cinco frases diferentes deste arquivo. */
const meses = (n: number): string => (n === 1 ? '1 mês' : `${n} meses`);

/**
 * Qual dos seis vereditos a tela dá. A primeira condição que casar vence, e a ordem é o
 * requisito: o que não pôde ser avaliado vem antes do que está sangrando, que vem antes do
 * que o professor negou, que vem antes do dinheiro parado.
 */
type Caso = 'nadaAvaliado' | 'ativa' | 'divergente' | 'aPedir' | 'semPedido' | 'limpo';

export function casoDe(sangria: Sangria, acumulado: Acumulado): Caso {
  if (sangria.tipo === 'nadaAvaliado') return 'nadaAvaliado';
  if (sangria.tipo === 'ativa') return 'ativa';
  if (sangria.tipo === 'divergente') return 'divergente';
  if (acumulado.mesesAPedir > 0) return 'aPedir';
  if (acumulado.mesesAcimaDoTeto > 0) return 'semPedido';
  return 'limpo';
}

function tituloDe(caso: Caso, acumulado: Acumulado): string {
  switch (caso) {
    case 'nadaAvaliado':
      return 'Não foi possível avaliar seu extrato';
    case 'ativa':
      return 'Você está pagando INSS a mais';
    case 'divergente':
      return 'Você marcou este mês como divergente';
    case 'aPedir':
      return `Você passou do teto em ${meses(acumulado.mesesAPedir)} que ainda dá para pedir de volta`;
    case 'semPedido':
      // O dinheiro existiu e o prazo passou é uma notícia diferente de nunca ter havido
      // dinheiro. Dar o mesmo título às duas esconde a única que ainda ensina algo.
      return acumulado.mesesPrescritos > 0
        ? 'Você passou do teto, mas o prazo para pedir de volta já venceu'
        : 'Nada a pedir de volta — e isso não é erro de leitura';
    case 'limpo':
      return 'Não encontramos mês acima do teto';
  }
}

export function Hoje({
  sangria,
  acumulado,
  competencia,
}: {
  sangria: Sangria;
  acumulado: Acumulado;
  /** A competência da sangria, quando há; traz a base excedente exata. */
  competencia: ResultadoCompetencia | undefined;
}): ReactNode {
  const caso = casoDe(sangria, acumulado);

  return (
    <section aria-labelledby="titulo-hoje" className="rounded-lg border border-neutral-400 p-4 sm:p-5">
      <h2 id="titulo-hoje" className="text-xl font-semibold">
        {tituloDe(caso, acumulado)}
      </h2>

      {caso === 'ativa' && sangria.tipo === 'ativa' && (
        <>
          <p className="mt-2 text-base">
            No último mês do seu extrato ({sangria.competencia}), a soma dos seus vínculos
            passou do teto do INSS e você pagou a mais:
          </p>
          <p className="mt-2 text-2xl">
            <Dinheiro centavos={sangria.centavos} natureza="estimado" elegibilidade="naoSeAplica" />
          </p>
          {competencia && (
            <p className="mt-2 text-sm text-neutral-800">
              A parte do salário que passou do teto nesse mês é{' '}
              <Dinheiro
                centavos={competencia.baseExcedenteCentavos}
                natureza="exato"
                elegibilidade="naoSeAplica"
              />{' '}
              — essa conta é exata. Só o valor em dinheiro é estimativa, porque o extrato
              informa quanto você ganhou, não quanto cada fonte descontou.
            </p>
          )}
          {sangria.defasado && (
            <p className="mt-2 text-sm text-neutral-800">
              Atenção: seu extrato vai até {sangria.competencia}. Se você mudou de escola depois
              disso, confira antes de usar este número.
            </p>
          )}
          <p className="mt-3 text-base">
            Isso se repete todo mês enquanto a situação for a mesma. Para interromper{' '}
            <strong>a partir do próximo salário</strong>, entregue uma declaração de múltiplos
            vínculos à escola que desconta por último.{' '}
            <strong>
              Essa declaração não devolve o que já foi descontado — ela só vale para os próximos
              meses.
            </strong>
          </p>
        </>
      )}

      {caso === 'divergente' && sangria.tipo === 'divergente' && (
        <p className="mt-2 text-base">
          Você disse que a nossa leitura de {sangria.competencia} não bate com o seu extrato,
          então não vamos afirmar nada sobre esse mês. Abrindo o mês abaixo você recebe um texto
          com o que lemos nele, para guardar.
        </p>
      )}

      {caso === 'aPedir' && (
        <>
          <p className="mt-2 text-base">
            Nesses meses duas fontes pagadoras descontaram INSS sem saber uma da outra, e a
            soma passou do teto. A estimativa do que dá para pedir de volta é:
          </p>
          <p className="mt-2 text-2xl">
            <Dinheiro
              centavos={acumulado.totalAPedirCentavos}
              natureza="estimado"
              elegibilidade="noPrazo"
            />
          </p>
          <ul className="mt-3 flex flex-wrap gap-2" aria-label="Meses com valor a pedir">
            {acumulado.competenciasAPedir.map((mes) => (
              <li
                key={mes}
                className="rounded border border-neutral-500 px-2 py-1 text-base tabular-nums"
              >
                {mes}
              </li>
            ))}
          </ul>
          {sangria.tipo === 'recente' || sangria.tipo === 'nenhuma' ? (
            <p className="mt-3 text-base">
              {sangria.tipo === 'recente'
                ? `No último mês do seu extrato (${sangria.competencia}) você não passou do teto, então não há desconto em curso para interromper hoje.`
                : 'Nos últimos 12 meses do seu extrato não houve desconto a mais, então não há nada em curso para interromper hoje.'}{' '}
              <strong>
                O que existe é passado, e passado se pede de volta na Receita — não se resolve
                com declaração ao RH.
              </strong>
            </p>
          ) : null}
        </>
      )}

      {/*
        Um parágrafo por balde **não vazio**, e nunca um texto escrito para um balde
        disparado pela união dos quatro. A versão anterior afirmava "em nenhum deles houve
        desconto a mais" sempre que não havia o que pedir — inclusive num extrato onde
        houve R$ 1.891,77 de desconto a mais que simplesmente prescreveu. A mesma página
        dizia o contrário duas vezes logo abaixo, no funil e nas ações.
      */}
      {caso === 'semPedido' && (
        <>
          <p className="mt-2 text-base">
            Em {meses(acumulado.mesesAcimaDoTeto)} dos {acumulado.mesesAvaliados} avaliados a
            soma dos seus salários passou do teto do INSS, e não há nada que dê para pedir de
            volta hoje. Os motivos são estes:
          </p>

          {acumulado.mesesSemPedido > 0 && (
            <p className="mt-3 text-base">
              Em {meses(acumulado.mesesSemPedido)} não houve desconto a mais — o desconto já
              parou no teto, como deveria. <strong>Passar do teto não é o problema.</strong> O
              problema é passar do teto com <em>duas fontes pagadoras</em> descontando, porque
              cada uma desconta sem saber da outra. Se você recolheu por conta própria nesses
              meses, confira também o bloco sobre o MEI mais abaixo: aquele valor segue outro
              caminho.
            </p>
          )}

          {acumulado.mesesPrescritos > 0 && (
            <p className="mt-3 text-base">
              Em {meses(acumulado.mesesPrescritos)} <strong>houve</strong> desconto a mais,{' '}
              <Dinheiro
                centavos={acumulado.totalPrescritoCentavos}
                natureza="estimado"
                elegibilidade="prescrito"
              />
              , mas o prazo de cinco anos já venceu e esse dinheiro não pode mais ser pedido.
            </p>
          )}

          {acumulado.mesesReconferir > 0 && (
            <p className="mt-3 text-base">
              Em {meses(acumulado.mesesReconferir)} você disse que a nossa leitura{' '}
              <strong>não bate</strong> com o seu extrato, então eles ficam fora de qualquer
              total até você conferir.
            </p>
          )}
        </>
      )}

      {caso === 'limpo' && (
        <p className="mt-2 text-base">
          Em nenhum dos {acumulado.mesesAvaliados} meses avaliados a soma dos seus vínculos
          passou do teto do INSS. Vale conferir mês a mês de todo modo: a leitura do extrato é
          automática e pode falhar.
        </p>
      )}

      {caso === 'nadaAvaliado' && (
        <p className="mt-2 text-base">
          Nenhum mês do seu extrato pôde ser avaliado — ou ele não traz competências, ou todas
          estão fora do período que esta calculadora cobre (2021 a 2026).
        </p>
      )}
    </section>
  );
}
