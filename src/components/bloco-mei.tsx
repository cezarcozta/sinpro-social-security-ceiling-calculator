import type { ReactNode } from 'react';
import type { AchadoTeto } from '@/lib/teto';
import { Dinheiro } from './dinheiro';

/**
 * O INSS do DAS de MEI recolhido sem necessidade.
 *
 * Fica em seção própria, fora do mapa e fora dos totais, porque o **rito é outro**: Anexo I
 * da IN RFB 2.055/2021, em processo no e-CAC, e não o PER/DCOMP Web. Somá-lo ao total daria
 * ao professor um número que ele não consegue pedir num lugar só; pintá-lo no mapa faria a
 * cor da célula significar duas regras diferentes (§6.2).
 */
export function BlocoMei({ achado }: { achado: AchadoTeto }): ReactNode {
  return (
    <section aria-labelledby="titulo-mei" className="rounded-lg border border-neutral-400 p-4 sm:p-5">
      <h2 id="titulo-mei" className="text-lg font-semibold">
        Há também o INSS do seu DAS de MEI
      </h2>
      <p className="mt-2 text-base">
        Em{' '}
        {achado.competencias.length === 1 ? 'um mês' : `${achado.competencias.length} meses`} você
        já atingiu o teto só com os vínculos de empregado. A parte de INSS do DAS pago como MEI,
        de <Dinheiro centavos={achado.valorCentavos} natureza="lido" elegibilidade="naoSeAplica" />,
        foi recolhida sem necessidade.
      </p>
      <p className="mt-2 text-base">
        Esse valor <strong>não está somado</strong> aos números acima porque o caminho é outro:
        pedido pelo Anexo I da IN RFB 2.055/2021, em processo no e-CAC, e não pelo PER/DCOMP Web.
      </p>
    </section>
  );
}
