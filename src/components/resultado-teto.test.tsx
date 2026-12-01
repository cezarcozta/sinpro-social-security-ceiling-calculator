// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { TelaDoResultado } from './resultado-teto';
import type { ParseResult } from '@/lib/cnis';
import type { ResultadoTeto } from '@/lib/teto';
import {
  PARSE_GATILHOS,
  RESULTADO_GATILHOS,
  RESULTADO_VAZIO,
} from '@/lib/apresentacao/__fixtures__/gatilhos';

afterEach(cleanup);

function montar({
  parse = PARSE_GATILHOS,
  teto = RESULTADO_GATILHOS,
}: { parse?: ParseResult; teto?: ResultadoTeto } = {}) {
  const onOutroExtrato = vi.fn();
  render(<TelaDoResultado parse={parse} teto={teto} onOutroExtrato={onOutroExtrato} />);
  return { onOutroExtrato };
}

const secoes = () =>
  [...document.querySelectorAll('[data-secao]')].map((s) => s.getAttribute('data-secao'));

describe('TelaDoResultado', () => {
  it('a ordem da página é a da §6.1', () => {
    montar();
    expect(secoes()).toEqual([
      'alerta',
      'hoje',
      'funil',
      'acoes',
      'mapa',
      'ano',
      'nao-avaliados',
      'mei',
      'indicadores',
      'avisos',
      'extrato-lido',
      'rodape',
    ]);
  });

  it('o botão "Ver mês a mês e conferir" não existe mais', () => {
    montar();
    expect(screen.queryByRole('button', { name: /mês a mês/i })).toBeNull();
  });

  it('o mapa e a tabela do ano aparecem sem nenhum clique', () => {
    montar();
    expect(screen.getByRole('button', { name: /09\/2026 —/ })).toBeTruthy();
    expect(screen.getByRole('row', { name: /09\/2026/ })).toBeTruthy();
  });

  it('abre por padrão o ano mais recente com mês acima do teto', () => {
    montar();
    expect(screen.getByRole('heading', { name: /^2026/ })).toBeTruthy();
  });

  it('clicar numa célula de outro ano troca a tabela e abre aquele mês', () => {
    montar();
    fireEvent.click(screen.getByRole('button', { name: /08\/2024 —/ }));
    expect(screen.getByRole('heading', { name: /^2024/ })).toBeTruthy();
    expect(screen.getAllByRole('radio')).toHaveLength(2);
  });

  it('marcar "não bate" tira o mês do total a pedir e a marca aparece no mapa', () => {
    montar();
    fireEvent.click(screen.getByRole('button', { name: /09\/2026 —/ }));
    fireEvent.click(screen.getByRole('radio', { name: /não bate/i }));
    // 230,30 − 118,42
    expect(screen.getByText('R$ 111,88')).toBeTruthy();
    expect(screen.queryByText('R$ 230,30')).toBeNull();
    expect(screen.getByRole('button', { name: /09\/2026 —/ }).textContent).toContain('✗');
  });

  it('"ver os N meses" realça no mapa sem remover célula nenhuma, e desfaz', () => {
    montar();
    const antes = screen.getAllByRole('button', { name: /\d\d\/\d{4} —/ }).length;
    fireEvent.click(screen.getByRole('button', { name: /ver os \d+ mes/i }));
    expect(screen.getAllByRole('button', { name: /\d\d\/\d{4} —/ })).toHaveLength(antes);
    expect(screen.getByRole('button', { name: /02\/2021 —/ }).className).toMatch(/opacity/);
    fireEvent.click(screen.getByRole('button', { name: /mostrar todos/i }));
    expect(screen.getByRole('button', { name: /02\/2021 —/ }).className).not.toMatch(/opacity/);
  });

  it('"abrir todos os anos" abre as tabelas de todos os anos, o acordeão de avisos e os meses não avaliados', () => {
    montar();
    expect(screen.getAllByRole('heading', { name: /^20\d\d/ })).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: /abrir todos/i }));
    expect(screen.getAllByRole('heading', { name: /^20\d\d/ })).toHaveLength(4);
    for (const detalhes of document.querySelectorAll('details')) {
      expect((detalhes as HTMLDetailsElement).open).toBe(true);
    }
  });

  // Achado da revisão: a §6.5 diz que o botão esmaece **e rola até o mapa**. No celular o mapa
  // fica abaixo de dois cartões de altura cheia, e o botão parecia não fazer nada.
  it('"ver os N meses" rola até o mapa', () => {
    const rolou = vi.fn();
    Element.prototype.scrollIntoView = rolou;
    montar();
    fireEvent.click(screen.getByRole('button', { name: /ver os \d+ mes/i }));
    expect(rolou).toHaveBeenCalled();
  });

  // Achado da revisão: o botão também comanda os três blocos recolhíveis, mas estava preso a
  // "mais de um ano" — num extrato de um ano só não havia "o papel traz tudo" num clique.
  it('"abrir todos" existe mesmo com um ano só, porque abre também os blocos recolhíveis', () => {
    montar({
      teto: {
        ...RESULTADO_GATILHOS,
        competencias: RESULTADO_GATILHOS.competencias.filter((c) => c.competencia.endsWith('2026')),
      },
    });
    fireEvent.click(screen.getByRole('button', { name: /abrir todos/i }));
    for (const detalhes of document.querySelectorAll('details')) {
      expect((detalhes as HTMLDetailsElement).open).toBe(true);
    }
  });

  it('sem aviso de gravidade alta não há seção de alerta nenhuma, nem vazia', () => {
    montar({
      parse: {
        extrato: { filiado: {}, vinculos: [], legenda: [] },
        warnings: [{ codigo: 'CELULA_ORFA', pagina: 2, detalhe: 'celula solta' }],
      },
      // `RESULTADO_GATILHOS` traz `BASE_AUSENTE`, que é gravidade alta
      teto: { ...RESULTADO_GATILHOS, avisos: [] },
    });
    expect(screen.queryByRole('alert')).toBeNull();
    expect(secoes()).not.toContain('alerta');
  });

  it('a linha de alerta aparece no topo quando há aviso de gravidade alta, e é a única', () => {
    montar();
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(screen.getByRole('alert').querySelector('a')!.getAttribute('href')).toBe('#avisos');
  });

  it('o acordeão de avisos nasce fechado, no fim da página', () => {
    montar();
    const avisos = document.querySelector('#avisos') as HTMLDetailsElement;
    expect(avisos.open).toBe(false);
    expect(secoes().indexOf('avisos')).toBeGreaterThan(secoes().indexOf('mapa'));
  });

  it('não despeja JSON nem oferece download do extrato', () => {
    montar();
    expect(screen.queryByText(/json/i)).toBeNull();
    expect(screen.queryByRole('button', { name: /baixar/i })).toBeNull();
  });

  it('oferece descartar o extrato lido e ler outro', () => {
    const { onOutroExtrato } = montar();
    fireEvent.click(screen.getByRole('button', { name: /outro extrato/i }));
    expect(onOutroExtrato).toHaveBeenCalledOnce();
  });

  it('com extrato sem competência avaliada, a página explica em vez de ficar vazia', () => {
    montar({
      parse: { extrato: { filiado: {}, vinculos: [], legenda: [] }, warnings: [] },
      teto: { ...RESULTADO_VAZIO, ignoradasSemTabela: ['07/2019'] },
    });
    expect(screen.getByRole('heading', { name: /não foi possível avaliar/i })).toBeTruthy();
    expect(screen.getAllByText(/fora do período coberto/i).length).toBeGreaterThan(0);
    expect(secoes()).toEqual(['hoje', 'acoes', 'nao-avaliados', 'extrato-lido', 'rodape']);
  });
});
