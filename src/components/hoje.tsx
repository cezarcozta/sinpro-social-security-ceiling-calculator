import type { ReactNode } from 'react';
import type { ResultadoCompetencia } from '@/lib/teto';
import type { Sangria } from '@/lib/apresentacao/veredito';
import { Dinheiro } from './dinheiro';

/**
 * HOJE: o veredito do último mês do extrato, no topo da página.
 *
 * Os cinco casos são os de `Sangria`, e cada um tem texto próprio porque dizer "não passou do
 * teto" quando nada pôde ser avaliado, ou quando o professor marcou o mês como divergente,
 * seria afirmar o que não sabemos.
 *
 * O risco número um desta tela continua sendo o professor achar que a carta ao RH devolve o
 * passado: a frase que diz o contrário é anti-objetivo da §2 do design e não pode sair daqui.
 */
export function Hoje({
  sangria,
  competencia,
}: {
  sangria: Sangria;
  /** A competência da sangria, quando há; traz a base excedente exata. */
  competencia: ResultadoCompetencia | undefined;
}): ReactNode {
  return (
    <section aria-labelledby="titulo-hoje" className="rounded-lg border border-neutral-400 p-4 sm:p-5">
      <h2 id="titulo-hoje" className="text-xl font-semibold">
        {sangria.tipo === 'ativa'
          ? 'Você está pagando INSS a mais'
          : sangria.tipo === 'recente'
            ? 'Você passou do teto recentemente'
            : sangria.tipo === 'divergente'
              ? 'Você marcou este mês como divergente'
              : sangria.tipo === 'nenhuma'
                ? 'Não encontramos mês acima do teto'
                : 'Não foi possível avaliar seu extrato'}
      </h2>

      {sangria.tipo === 'ativa' && (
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

      {sangria.tipo === 'recente' && (
        <p className="mt-2 text-base">
          No último mês do seu extrato ({sangria.competencia}) você não passou do teto, mas
          passou em algum mês do último ano. Confira os meses abaixo antes de concluir qualquer
          coisa sobre a sua situação de hoje.
        </p>
      )}

      {sangria.tipo === 'divergente' && (
        <p className="mt-2 text-base">
          Você disse que a nossa leitura de {sangria.competencia} não bate com o seu extrato,
          então não vamos afirmar nada sobre esse mês. Abrindo o mês abaixo você recebe um texto
          com o que lemos nele, para guardar.
        </p>
      )}

      {sangria.tipo === 'nenhuma' && (
        <p className="mt-2 text-base">
          Em nenhum mês avaliado a soma dos seus vínculos passou do teto do INSS. Vale conferir
          mês a mês de todo modo: a leitura do extrato é automática e pode falhar.
        </p>
      )}

      {sangria.tipo === 'nadaAvaliado' && (
        <p className="mt-2 text-base">
          Nenhum mês do seu extrato pôde ser avaliado — ou ele não traz competências, ou todas
          estão fora do período que esta calculadora cobre (2021 a 2026).
        </p>
      )}
    </section>
  );
}
