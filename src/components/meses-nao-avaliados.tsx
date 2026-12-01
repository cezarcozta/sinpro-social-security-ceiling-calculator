import type { ReactNode } from 'react';

/**
 * As competências que o motor **não avaliou** por estarem fora do período coberto pelas
 * tabelas (2021 a 2026). Não é erro, mas tem que ficar visível (§9 da spec da F2).
 *
 * É o bloco que quase se perdeu no redesenho: ele vivia na tela de conferência, atrás do
 * botão que este ciclo eliminou. No extrato real do Cesar são **425** — mais do que tudo que
 * foi avaliado, e um extrato inteiramente anterior a 2021 produz um mapa vazio que só este
 * bloco explica.
 *
 * Recolhível porque 425 competências abertas numa página única empurrariam todo o resto para
 * fora da tela; nada é cortado da lista.
 */
export function MesesNaoAvaliados({
  competencias,
  aberto,
}: {
  competencias: string[];
  /** Forçado aberto por "Abrir todos os anos", para conferir e imprimir (§6.5). */
  aberto: boolean;
}): ReactNode {
  if (competencias.length === 0) return null;

  return (
    <details
      open={aberto}
      aria-label="Meses não avaliados"
      className="rounded-lg border border-neutral-400 px-4 py-3"
    >
      <summary className="cursor-pointer font-medium">
        Meses não avaliados{' '}
        <span className="font-normal text-neutral-800">
          ({competencias.length === 1 ? '1 mês' : `${competencias.length} meses`} fora do período
          coberto)
        </span>
      </summary>
      <p className="mt-2 text-sm text-neutral-800">
        Estas competências <strong>não foram avaliadas</strong> por estarem fora do período
        coberto por esta calculadora (2021 a 2026):
      </p>
      <p className="mt-1 break-words text-sm tabular-nums">{competencias.join(', ')}</p>
    </details>
  );
}
