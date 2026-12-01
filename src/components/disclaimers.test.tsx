// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { TelaDoResultado } from './resultado-teto';
import { PARSE_GATILHOS, RESULTADO_GATILHOS } from '@/lib/apresentacao/__fixtures__/gatilhos';

/**
 * A §9 da spec da F2 ("Disclaimers obrigatórios na interface") cobrada em teste.
 *
 * Cada linha da tabela abaixo é uma linha daquela seção, e cada uma é acionada por um campo
 * da saída do motor — de propósito, para que a tela implemente a regra em vez de depender de
 * alguém lembrar. A fixture `RESULTADO_GATILHOS` liga todos os gatilhos de uma vez.
 *
 * **Se este teste falhar, o ajuste é no componente, nunca aqui.** Uma frase que não cabe na
 * tela sem virar faixa de aviso vai colada ao número — é a regra da §7 do design da F3:
 * colado no número, promovido ao veredito, lista no fim, ou rodapé permanente.
 *
 * A coluna "onde" não existe mais: o ciclo da tela de 01/12/2026 juntou veredito e
 * conferência numa página só, e cada gatilho é cobrado uma vez nela. **Nenhuma linha saiu.**
 * O que a página esconde atrás de um clique (o detalhe do mês, os blocos recolhíveis) é
 * aberto aqui como o professor abriria.
 */

/** A página com tudo aberto: o mês do 13º expandido e os `<details>` abertos. */
function textoDaPagina(): string {
  const { container } = render(
    <TelaDoResultado parse={PARSE_GATILHOS} teto={RESULTADO_GATILHOS} onOutroExtrato={() => {}} />,
  );
  // "Abrir todos os anos" abre as tabelas de todos os anos, os avisos, os meses não
  // avaliados e os indicadores — é o mesmo botão que serve à impressão.
  fireEvent.click(screen.getByRole('button', { name: /abrir todos/i }));
  // O detalhe do mês só existe no mês aberto: o 13º traz a nota do teto próprio, e 02/2021
  // traz "fora do pedido".
  fireEvent.click(screen.getByRole('button', { name: /13\/2024 —/ }));
  const texto13 = container.textContent ?? '';
  fireEvent.click(screen.getByRole('button', { name: /02\/2021 —/ }));
  const textoPrescrito = container.textContent ?? '';
  fireEvent.click(screen.getByRole('button', { name: /12\/2021 —/ }));
  return `${texto13}\n${textoPrescrito}\n${container.textContent ?? ''}`;
}

const GATILHOS: ReadonlyArray<readonly [string, string, RegExp]> = [
  ['camadas[].lido === false', 'o valor em dinheiro é estimativa', /estimado/i],
  ['camadas[].lido === true', 'o valor foi lido do extrato', /lido do extrato/i],
  ['baseExcedenteCentavos > 0', 'a base excedente é aritmética exata', /valor exato/i],
  ['prescricao.noPrazo === false', 'passou do prazo e está fora do pedido', /fora do pedido/i],
  ['prescricao.urgente === true', 'prescreve em até 90 dias', /90 dias/i],
  ['achados[] MEI_DAS_INDEVIDO', 'o rito é a IN RFB 2.055/2021, no e-CAC', /2\.055/],
  ['achados[] fora do total', 'não está somado ao total geral', /não está somado/i],
  ['ignoradasSemTabela.length > 0', 'não foram avaliadas', /fora do período coberto/i],
  ['avisos.length > 0', 'houve linha que não entendemos', /não pôde ser lido|não entendemos/i],
  ['decimoTerceiro === true', 'o 13º tem teto próprio', /teto próprio/i],
  ['sempre', 'estimativa de triagem, não cálculo oficial', /triagem/i],
  ['sempre', 'confira os números contra o extrato', /confira os números contra o seu extrato/i],
  ['sempre', 'nada do extrato sai do navegador', /não sai do seu navegador/i],
] as const;

describe('§9 da spec da F2 — disclaimers obrigatórios', () => {
  afterEach(cleanup);

  it.each(GATILHOS)('%s → %s', (_gatilho, _promessa, frase) => {
    expect(textoDaPagina()).toMatch(frase);
  });

  it('o rodapé permanente aparece em qualquer veredito, inclusive no limpo', () => {
    const texto = render(
      <TelaDoResultado
        parse={{ extrato: { filiado: {}, vinculos: [], legenda: [] }, warnings: [] }}
        teto={{ ...RESULTADO_GATILHOS, competencias: [], achados: [], avisos: [] }}
        onOutroExtrato={() => {}}
      />,
    ).container.textContent;
    expect(texto).toMatch(/triagem/i);
    expect(texto).toMatch(/não sai do seu navegador/i);
  });
});
