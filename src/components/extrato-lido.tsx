import type { ReactNode } from 'react';
import type { CnisExtrato, NaturezaVinculo, Vinculo } from '@/lib/cnis';
import { nomeDoEmpregador } from '@/lib/apresentacao/fontes';

/**
 * O QUE LEMOS DO SEU PDF: o cabeçalho do extrato e a lista de vínculos.
 *
 * Nada disto chegava à tela. O professor subia o arquivo, via um número, e não tinha como
 * saber se subiu o extrato certo nem se os vínculos todos foram lidos — o que torna
 * impossível confiar no número, e é a tela inteira pedindo que ele confie.
 *
 * Serve também para desarmar um aviso que assusta sem motivo: quatro vínculos do extrato
 * grande saem com `NATUREZA_INDEFINIDA` e o acordeão diz que nada deles entrou na conta.
 * Vendo aqui que esses vínculos existem e **não têm valores**, o aviso passa a fazer
 * sentido em vez de sugerir dinheiro perdido.
 *
 * Nasce fechado, como os outros `<details>` da página, e obedece ao "Abrir todos os anos",
 * porque um `<details>` fechado imprime fechado (§6.5).
 */

/** Mapa exaustivo: uma natureza nova no parser para de compilar aqui em vez de virar sigla. */
const NATUREZA: Record<NaturezaVinculo, string> = {
  CLT: 'emprego com carteira',
  CI_PRESTADOR: 'prestador de serviço',
  CI_PROPRIO: 'recolhimento por conta própria',
};

function mesesLidos(vinculo: Vinculo): number {
  return vinculo.natureza === 'CI_PROPRIO'
    ? vinculo.contribuicoes.length
    : vinculo.remuneracoes.length;
}

/** `undefined` não vira linha: um rótulo sobre o vazio é pior que a ausência do rótulo. */
function Campo({ rotulo, valor }: { rotulo: string; valor: string | undefined }): ReactNode {
  if (valor === undefined || valor.trim() === '') return null;
  return (
    <>
      <dt className="text-neutral-700">{rotulo}</dt>
      <dd className="m-0">{valor}</dd>
    </>
  );
}

export function ExtratoLido({
  extrato,
  aberto = false,
}: {
  extrato: CnisExtrato;
  aberto?: boolean;
}): ReactNode {
  const { filiado, vinculos } = extrato;

  return (
    <div className="flex flex-col gap-3">
      <details open={aberto} className="rounded-md border border-neutral-300 bg-neutral-50 px-4 py-3">
        <summary className="cursor-pointer font-medium">Cabeçalho do extrato que você subiu</summary>
        <dl className="mt-2 grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-base">
          <Campo rotulo="Nome" valor={filiado.nome} />
          <Campo rotulo="NIT" valor={filiado.nit} />
          <Campo rotulo="CPF" valor={filiado.cpf} />
          <Campo rotulo="Nascimento" valor={filiado.dataNascimento} />
          <Campo rotulo="Nome da mãe" valor={filiado.nomeMae} />
          <Campo rotulo="Extrato gerado em" valor={extrato.geradoEm} />
        </dl>
        <p className="mt-2 text-sm text-neutral-800">
          Confira se é o seu extrato e se é recente. Esses dados servem só para preencher a
          declaração ao RH e não saem do seu navegador.
        </p>
      </details>

      <details open={aberto} className="rounded-md border border-neutral-300 bg-neutral-50 px-4 py-3">
        <summary className="cursor-pointer font-medium">
          Vínculos encontrados no extrato ({vinculos.length})
        </summary>
        <p className="mt-2 text-sm text-neutral-800">
          Se faltar algum vínculo aqui, o número lá em cima está errado junto — a leitura do
          PDF é automática e pode falhar.
        </p>
        <ul aria-label="Vínculos encontrados" className="mt-2 flex flex-col gap-2">
          {vinculos.map((vinculo) => {
            const nome = nomeDoEmpregador(vinculo.origem);
            const meses = mesesLidos(vinculo);
            return (
              <li key={vinculo.seq} className="text-base">
                <span className="font-medium">{nome ?? vinculo.codigoEmp ?? `vínculo ${vinculo.seq}`}</span>
                <span className="block text-sm text-neutral-700">
                  {/* O código só repete a linha de cima quando ele é o próprio rótulo. */}
                  {nome && vinculo.codigoEmp ? `${vinculo.codigoEmp} · ` : ''}
                  {vinculo.dataInicio ?? 'início não informado'} → {vinculo.dataFim ?? 'em aberto'}{' '}
                  · {NATUREZA[vinculo.natureza]}
                </span>
                <span className="block text-sm text-neutral-700">
                  {meses === 0
                    ? 'sem valores no extrato'
                    : `${meses} ${meses === 1 ? 'mês lido' : 'meses lidos'}`}
                </span>
              </li>
            );
          })}
        </ul>
      </details>
    </div>
  );
}
