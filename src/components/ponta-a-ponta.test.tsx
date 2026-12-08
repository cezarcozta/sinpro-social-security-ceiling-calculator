// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import fixture from '@/lib/cnis/__fixtures__/extrato-exemplo.textlayer.json';
import grande from '@/lib/cnis/__fixtures__/extrato-grande.textlayer.json';
import { montarExtrato } from '@/lib/cnis/parse-cnis';
import type { TextItem } from '@/lib/cnis/types';
import { calcularTeto } from '@/lib/teto';
import { montarMapa } from '@/lib/apresentacao/mapa';
import { TelaDoResultado } from './resultado-teto';

/**
 * O caminho inteiro com o extrato **real** (anonimizado): camada de texto → parser → motor
 * → a página do resultado. Substitui a conferência manual no navegador por algo que roda
 * sempre.
 *
 * Nenhuma asserção sobre valores do extrato real: o que este teste prova é que a tela
 * aguenta dado de verdade — todas as naturezas de vínculo, competências fora do período
 * coberto, avisos reais — sem quebrar nem mostrar `NaN`.
 *
 * O extrato de exemplo tem as datas deslocadas pela anonimização e termina antes de 2021,
 * então ele exercita justamente o caminho mais fácil de esquecer: **nada avaliado**, tudo em
 * `ignoradasSemTabela`. Os caminhos com dinheiro são cobertos pela fixture de gatilhos.
 */
describe('ponta a ponta com o extrato de exemplo', () => {
  afterEach(cleanup);

  const parse = montarExtrato(fixture as TextItem[]);
  const teto = calcularTeto(parse.extrato, '2026-11-19');

  it('a página renderiza, sem NaN e sem valor sem rótulo', () => {
    render(<TelaDoResultado parse={parse} teto={teto} onOutroExtrato={() => {}} />);
    expect(document.body.textContent).not.toContain('NaN');
    expect(document.body.textContent).not.toContain('undefined');
    // o rodapé permanente está lá qualquer que seja o veredito
    expect(screen.getByText(/triagem/i)).toBeTruthy();
    expect(screen.getAllByText(/não sai do seu navegador/i).length).toBeGreaterThan(0);
  });

  it('o mapa lista os anos do extrato real, do mais recente para o mais antigo', () => {
    render(<TelaDoResultado parse={parse} teto={teto} onOutroExtrato={() => {}} />);

    const anos = screen
      .queryAllByRole('row')
      .slice(1)
      .map((r) => Number(r.textContent?.slice(0, 4)));

    expect([...anos].sort((a, b) => b - a)).toEqual(anos);
    expect(document.body.textContent).not.toContain('NaN');
    // o extrato de exemplo é todo anterior a 2021: nada avaliado, tudo em ignoradasSemTabela
    if (anos.length === 0) {
      expect(screen.getAllByText(/fora do período coberto/i).length).toBeGreaterThan(0);
    }
  });

  it('todo valor em dinheiro da tela tem rótulo de natureza colado', () => {
    render(<TelaDoResultado parse={parse} teto={teto} onOutroExtrato={() => {}} />);

    const valores = [...document.querySelectorAll('span.whitespace-nowrap')];
    for (const valor of valores) {
      const rotulo = valor.parentElement!.textContent ?? '';
      expect(rotulo, valor.textContent ?? '').toMatch(/estimado|lido do extrato|valor exato/);
    }
  });
});

/**
 * O mesmo caminho com o extrato grande (21 vínculos, 21 páginas), que é o único fixture do
 * repositório com competências **dentro** de 2021–2026: ele exercita mapa, filtro e dinheiro,
 * e os números abaixo foram medidos no extrato real antes de virar fixture.
 *
 * Fixá-los aqui é o que impede o ciclo seguinte de mudar a conta sem perceber — e substitui a
 * conferência no navegador por algo que roda sempre.
 */
describe('ponta a ponta com o extrato grande', () => {
  afterEach(cleanup);

  const parse = montarExtrato(grande as TextItem[]);
  const teto = calcularTeto(parse.extrato, '2026-12-01');

  it('os números do extrato real, como medidos', () => {
    expect(parse.extrato.vinculos).toHaveLength(20);
    expect(teto.competencias).toHaveLength(71);
    expect(teto.ignoradasSemTabela).toHaveLength(425);
    expect(teto.resumo.mesesAcimaDoTeto).toBe(16);

    const estados = montarMapa(teto, {})
      .flatMap((l) => l.celulas)
      .reduce<Record<string, number>>((acc, c) => {
        acc[c.estado] = (acc[c.estado] ?? 0) + 1;
        return acc;
      }, {});
    // os 16 abertos nos três números que a tela antiga mostrava sem explicar a diferença
    expect(estados.acimaNoPrazo).toBe(6);
    expect(estados.acimaPrescrito).toBe(6);
    expect(estados.acimaSemPedido).toBe(4);
    expect(estados.dentroDoTeto).toBe(55);
  });

  it('a página renderiza o extrato grande sem NaN, com um alerta só', () => {
    render(<TelaDoResultado parse={parse} teto={teto} onOutroExtrato={() => {}} />);
    expect(document.body.textContent).not.toContain('NaN');
    expect(document.body.textContent).not.toContain('undefined');
    expect(screen.getAllByRole('alert')).toHaveLength(1);
  });

  it('com um mês aberto, todo valor em dinheiro ainda tem rótulo de natureza colado', () => {
    render(<TelaDoResultado parse={parse} teto={teto} onOutroExtrato={() => {}} />);
    // abrir um mês é o que faz as fontes pagadoras aparecerem: é lá que mora o valor por
    // empregador, e era o caminho que a varredura deixava de ver
    const acima = screen.getAllByRole('button', { name: /acima do teto/i })[0];
    fireEvent.click(acima);
    expect(screen.getAllByText(/Fontes? pagadora/).length).toBeGreaterThan(0);

    // O rótulo é da célula **ou** da coluna: na tabela do ano a natureza subiu para o
    // cabeçalho, e é ele que diz o que os números daquela coluna são. A §9 continua valendo
    // na varredura inteira — nenhum valor fica sem quem o explique.
    const natureza = /estimado|lido do extrato|valor exato/;
    const valores = [...document.querySelectorAll('span.whitespace-nowrap')];
    expect(valores.length).toBeGreaterThan(0);
    for (const valor of valores) {
      if (natureza.test(valor.parentElement!.textContent ?? '')) continue;

      const celula = valor.closest('td');
      const tabela = celula?.closest('table');
      expect(celula, valor.textContent ?? '').not.toBeNull();
      const cabecalho = tabela!.querySelectorAll('thead th')[celula!.cellIndex];
      expect(cabecalho?.textContent ?? '', valor.textContent ?? '').toMatch(natureza);
    }
  });
});
