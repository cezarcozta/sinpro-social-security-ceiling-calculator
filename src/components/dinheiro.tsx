import type { ReactNode } from 'react';
import { formatarCentavos } from '@/lib/apresentacao/dinheiro';

/**
 * Todo valor em dinheiro da tela passa por aqui, e as três props são **obrigatórias**: não
 * dá para renderizar dinheiro sem dizer o que ele é.
 *
 * É a §9 da spec da F2 virando estrutura em vez de lembrete — "nunca um número sozinho".
 * Um valor solto é o número que o professor leva ao RH. O `eslint.config.mjs` proíbe
 * importar `@/lib/apresentacao/dinheiro` em qualquer outro arquivo, para que não exista
 * caminho alternativo.
 *
 * Os rótulos são **texto**, nunca só cor: parte do público tem baixa visão, e cor sozinha
 * falha em impressão (a folha de impressão da conferência depende disso).
 */

export type Natureza =
  /** O CNIS informa a remuneração, não o desconto: o valor é simulado pela tabela progressiva. */
  | 'estimado'
  /** Valor escrito no extrato — o que o INSS registrou como pago (recolhimento próprio). */
  | 'lido'
  /** Aritmética exata, sem estimativa: soma, teto, base excedente. */
  | 'exato';

export type Elegibilidade = 'noPrazo' | 'prescrito' | 'naoSeAplica';

const NATUREZA: Record<Natureza, string> = {
  estimado: 'estimado',
  lido: 'lido do extrato',
  exato: 'valor exato',
};

const ELEGIBILIDADE: Record<Elegibilidade, string | null> = {
  noPrazo: 'no prazo',
  prescrito: 'prescrito',
  naoSeAplica: null,
};

/**
 * O que um cabeçalho de coluna **declara** sobre os valores dela. Não é "esconda o
 * rótulo": é "a coluna já disse isto". `Dinheiro` imprime só o que diverge da declaração,
 * então uma declaração errada faz o rótulo reaparecer — nunca produz número mudo.
 */
export type Declaracao = { natureza: Natureza; elegibilidade: Elegibilidade };

/** O texto do rótulo, para a célula imprimir ou para o cabeçalho da coluna declarar. */
export function rotuloDe(natureza: Natureza, elegibilidade: Elegibilidade): string {
  const prazo = ELEGIBILIDADE[elegibilidade];
  return prazo ? `${NATUREZA[natureza]} · ${prazo}` : NATUREZA[natureza];
}

export function Dinheiro({
  centavos,
  natureza,
  elegibilidade,
  rotuladoPor,
}: {
  centavos: number;
  natureza: Natureza;
  elegibilidade: Elegibilidade;
  /** O que o cabeçalho da coluna já disse. Ausente: a célula diz tudo, como sempre. */
  rotuladoPor?: Declaracao;
}): ReactNode {
  const prazo = ELEGIBILIDADE[elegibilidade];
  const partes = [
    rotuladoPor?.natureza === natureza ? null : NATUREZA[natureza],
    prazo === null || rotuladoPor?.elegibilidade === elegibilidade ? null : prazo,
  ].filter((parte) => parte !== null);

  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2">
      <span className="whitespace-nowrap font-medium tabular-nums">
        {formatarCentavos(centavos)}
      </span>
      {partes.length > 0 && (
        <span className="text-sm text-neutral-700">{partes.join(' · ')}</span>
      )}
    </span>
  );
}
