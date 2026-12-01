import type { ReactNode } from 'react';
import { agruparAvisos, textoDeAlerta, type AvisoExibivel } from '@/lib/apresentacao/avisos';

/**
 * **Um** bloco de aviso, com as três origens juntas (parser, motor e indicadores do próprio
 * INSS), no topo da tela.
 *
 * Duas listas de aviso em lugares diferentes era o caminho para o professor não ler nenhuma.
 * E nada é suprimido para a tela ficar limpa: é a regra "falhar aberto" da §9 da spec da F2.
 */
export function BlocoAvisos({ avisos }: { avisos: AvisoExibivel[] }): ReactNode {
  if (avisos.length === 0) return null;

  return (
    <section
      role="alert"
      aria-label="Avisos sobre a leitura do extrato"
      className="rounded-md border border-amber-700 bg-amber-50 px-4 py-3 text-amber-950"
    >
      <h2 className="font-semibold">
        {avisos.length === 1
          ? 'Há 1 aviso sobre a leitura do seu extrato'
          : `Há ${avisos.length} avisos sobre a leitura do seu extrato`}
      </h2>
      <p className="mt-1 text-sm">
        O resultado abaixo pode estar incompleto. Confira estes pontos antes de usar os
        números.
      </p>
      <ul className="mt-2 flex flex-col gap-2">
        {avisos.map((aviso, i) => (
          <li key={`${aviso.codigo}-${i}`} className="text-base">
            {aviso.frase}
            <span className="block text-sm text-amber-900">
              {aviso.contexto ? `${aviso.contexto} — ` : ''}
              {aviso.detalhe}
              {/* Código cru só quando a tela não conhece o aviso: é o que o professor tem
                  para identificar o caso, e sem ele o aviso é irreportável. Para código
                  conhecido, a sigla seria ruído. */}
              {aviso.conhecido ? '' : ` (código ${aviso.codigo})`}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * A linha curta do topo da página, só quando há aviso de gravidade alta.
 *
 * A §9 da spec da F2 exige que a ressalva venha **antes** do número. A parede de 29 avisos no
 * topo cumpria isso e ensinava o professor a não ler aviso nenhum — era o preço errado para o
 * requisito (decisão do Cesar, 01/12/2026). Esta linha paga o requisito; o acordeão no fim da
 * página guarda o detalhe.
 *
 * É o **único** `role="alert"` da página: dois alertas vivos competindo é nenhum.
 */
export function AlertaDeAvisos({
  avisos,
  idDoAcordeao,
}: {
  avisos: AvisoExibivel[];
  idDoAcordeao: string;
}): ReactNode {
  const texto = textoDeAlerta(agruparAvisos(avisos));
  if (texto === undefined) return null;

  const [frase, chamada] = texto.split(' — ');

  return (
    <p
      role="alert"
      className="rounded-md border border-amber-700 bg-amber-50 px-3 py-2 text-base text-amber-950"
    >
      {frase} —{' '}
      <a href={`#${idDoAcordeao}`} className="underline">
        {chamada}
      </a>
    </p>
  );
}

/**
 * Os avisos no fim da página, num `<details>` fechado, agrupados.
 *
 * **Agrupar não é suprimir**: a contagem do cabeçalho é o total de avisos, não de grupos, e
 * cada ocorrência aparece na linha de detalhe. O que sai da tela é a repetição da mesma frase
 * quatro vezes, que era o que fazia a parede.
 */
export function AcordeaoAvisos({
  avisos,
  id,
  aberto,
}: {
  avisos: AvisoExibivel[];
  /** Alvo do link da linha de alerta. */
  id: string;
  /** Forçado aberto por "Abrir todos os anos", para conferir e imprimir (§6.5). */
  aberto: boolean;
}): ReactNode {
  if (avisos.length === 0) return null;

  const grupos = agruparAvisos(avisos);

  return (
    <details
      id={id}
      open={aberto}
      aria-label="Avisos sobre a leitura do extrato"
      className="rounded-md border border-amber-700 bg-amber-50 px-4 py-3 text-amber-950"
    >
      <summary className="cursor-pointer font-semibold">
        Avisos{' '}
        <span className="font-normal">
          ({avisos.length === 1 ? '1 aviso' : `${avisos.length} avisos`} sobre a leitura do seu
          extrato)
        </span>
      </summary>

      <p className="mt-2 text-sm">
        O resultado acima pode estar incompleto. Confira estes pontos antes de usar os números.
      </p>

      <ul className="mt-2 flex flex-col gap-2">
        {grupos.map((grupo) => (
          <li
            key={`${grupo.origem}-${grupo.codigo}`}
            data-gravidade={grupo.gravidade}
            className="text-base"
          >
            <span
              aria-hidden="true"
              className={`mr-2 inline-block h-2 w-2 rounded-full ${
                grupo.gravidade === 'alta' ? 'bg-red-700' : 'bg-amber-600'
              }`}
            />
            {grupo.frase}
            {grupo.quantidade > 1 && (
              <strong className="ml-1">
                (aconteceu {grupo.quantidade} vezes)
              </strong>
            )}
            <span className="block text-sm text-amber-900">
              {grupo.ocorrencias.join(' · ')}
              {/* Código cru só quando a tela não conhece o aviso: é o que o professor tem
                  para identificar o caso. Para código conhecido, a sigla seria ruído. */}
              {grupo.conhecido ? '' : ` (código ${grupo.codigo})`}
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}
