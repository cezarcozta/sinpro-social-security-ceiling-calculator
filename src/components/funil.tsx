import type { ReactNode } from 'react';
import type { Acumulado } from '@/lib/apresentacao/veredito';

/**
 * Por que N meses acima do teto viram M a pedir.
 *
 * A tela antiga mostrava "16 meses acima do teto" num lugar e "6 meses a pedir" noutro, sem
 * nada explicando a diferença — e o professor que somasse os dois chegaria à conclusão
 * errada sobre o próprio dinheiro. São situações diferentes, e cada subtração aqui tem uma
 * causa que ele pode conferir no extrato.
 *
 * A partição vem pronta de `derivarAcumulado`, onde um teste de invariante garante que os
 * quatro baldes somam `mesesAcimaDoTeto`. Este componente não recalcula nada: se somasse
 * por conta própria, a conta poderia desfechar aqui sem ninguém notar.
 */

type Linha = { chave: string; sinal: string; valor: number; texto: ReactNode };

export function Funil({ acumulado }: { acumulado: Acumulado }): ReactNode {
  // Sem mês acima do teto não há diferença nenhuma para explicar.
  if (acumulado.mesesAcimaDoTeto === 0) return null;

  const linhas: Linha[] = [
    {
      chave: 'acima',
      sinal: '',
      valor: acumulado.mesesAcimaDoTeto,
      texto: (
        <>
          meses em que a soma dos seus salários passou do teto, dos {acumulado.mesesAvaliados}{' '}
          avaliados
        </>
      ),
    },
    {
      chave: 'semPedido',
      sinal: '−',
      valor: acumulado.mesesSemPedido,
      // Não afirma "uma fonte pagadora só": este balde recebe também o mês com guia de MEI
      // acima do teto, que tem duas fontes e dinheiro — só que por outro rito, e o achado
      // `MEI_DAS_INDEVIDO` tem bloco próprio na página.
      texto: (
        <>
          passaram do teto mas <strong>não geraram desconto a mais</strong> — o desconto já
          parou no teto
        </>
      ),
    },
    {
      chave: 'prescritos',
      sinal: '−',
      valor: acumulado.mesesPrescritos,
      texto: (
        <>
          tinham valor, mas o prazo de <strong>cinco anos já venceu</strong>
        </>
      ),
    },
    {
      chave: 'reconferir',
      sinal: '−',
      valor: acumulado.mesesReconferir,
      texto: <>você marcou como &ldquo;não bate&rdquo; e ficaram fora do total</>,
    },
  ].filter((l) => l.valor > 0);

  // A última entra sempre, inclusive valendo zero: zero é a resposta, não a ausência dela.
  linhas.push({
    chave: 'aPedir',
    sinal: '=',
    valor: acumulado.mesesAPedir,
    texto: (
      <>
        com valor e <strong>dentro do prazo</strong> — é daqui que sai a estimativa acima
      </>
    ),
  });

  return (
    <section
      aria-labelledby="titulo-funil"
      className="rounded-lg border border-neutral-400 p-4 sm:p-5"
    >
      <h2 id="titulo-funil" className="text-lg font-semibold">
        Por que {acumulado.mesesAcimaDoTeto} viraram {acumulado.mesesAPedir}
      </h2>
      <p className="mt-1 text-sm text-neutral-800">
        Passar do teto e ter dinheiro a pedir não são a mesma coisa. Cada linha abaixo diz o
        que tirou aqueles meses da conta.
      </p>

      <ul className="mt-3 flex flex-col gap-2">
        {linhas.map((linha) => (
          <li key={linha.chave} className="flex gap-3 text-base">
            <span className="w-12 shrink-0 text-right font-semibold tabular-nums">
              {linha.sinal} {linha.valor}
            </span>
            <span>{linha.texto}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
