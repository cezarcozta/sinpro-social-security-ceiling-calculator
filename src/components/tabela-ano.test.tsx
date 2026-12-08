// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { TabelaAno } from './tabela-ano';
import { montarMapa } from '@/lib/apresentacao/mapa';
import type { FontePagadora } from '@/lib/apresentacao/fontes';
import type { Marcas } from '@/lib/apresentacao/veredito';
import { RESULTADO_GATILHOS } from '@/lib/apresentacao/__fixtures__/gatilhos';

afterEach(cleanup);

const clt = (rotulo: string, valorCentavos: number, nome?: string): FontePagadora => ({
  rotulo,
  natureza: 'CLT',
  valorCentavos,
  lido: false,
  ...(nome ? { nome } : {}),
});

const FONTES = new Map<string, FontePagadora[]>([
  ['08/2024', [clt('11.111.111/0001-11', 500000, 'COLEGIO EXEMPLO LTDA'), clt('22.222.222/0001-22', 450000)]],
  ['02/2021', [clt('11.111.111/0001-11', 700000)]],
  ['12/2021', [clt('11.111.111/0001-11', 800000)]],
  ['13/2024', [clt('11.111.111/0001-11', 800000)]],
  ['09/2026', [clt('11.111.111/0001-11', 700000)]],
]);

function montar({
  ano,
  marcas = {},
  competenciaAberta,
  fontes = FONTES,
}: {
  ano: number;
  marcas?: Marcas;
  competenciaAberta?: string;
  fontes?: Map<string, FontePagadora[]>;
}) {
  const onAbrir = vi.fn();
  const onMarcar = vi.fn();
  render(
    <TabelaAno
      linha={montarMapa(RESULTADO_GATILHOS, marcas).find((l) => l.ano === ano)!}
      fontes={fontes}
      marcas={marcas}
      competenciaAberta={competenciaAberta}
      onAbrir={onAbrir}
      onMarcar={onMarcar}
    />,
  );
  return { onAbrir, onMarcar };
}

const linhasDeMes = () =>
  screen.getAllByRole('button', { name: /\d\d\/\d{4}/ }).map((b) => b.textContent);

const classeDaLinha = (competencia: string) =>
  screen.getByRole('button', { name: new RegExp(competencia.replace('/', '\\/')) }).closest('tr')!
    .className;

describe('TabelaAno', () => {
  it('uma linha por mês avaliado, em ordem crescente, com o 13º no fim', () => {
    montar({ ano: 2024 });
    expect(linhasDeMes()).toEqual(['08/2024', '12/2024', '13/2024']);
  });

  it('colunas: mês, soma, teto, acima do teto e pago a mais', () => {
    montar({ ano: 2024 });
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual([
      'Mês',
      'Soma do mêsvalor exato',
      'Tetovalor exato',
      'Acima do tetovalor exato',
      'Pago a maisestimado',
    ]);
  });

  it('o cabeçalho carrega a natureza da coluna', () => {
    montar({ ano: 2024 });
    const cabecalhos = screen.getAllByRole('columnheader').map((h) => h.textContent);
    expect(cabecalhos[1]).toMatch(/Soma do mês.*valor exato/);
    expect(cabecalhos[cabecalhos.length - 1]).toMatch(/Pago a mais.*estimado/);
  });

  it('a célula não repete o que o cabeçalho já disse', () => {
    montar({ ano: 2024 });
    const linha = screen.getByRole('button', { name: /08\/2024/ }).closest('tr')!;
    expect(linha.textContent).toContain('R$ 9.500,00');
    expect(linha.textContent).not.toMatch(/valor exato/);
  });

  // Review Focus: a elegibilidade diverge da declarada, então reaparece.
  it('o mês prescrito ainda diz "prescrito" na célula', () => {
    montar({ ano: 2021 });
    expect(
      screen.getByRole('button', { name: /02\/2021/ }).closest('tr')!.textContent,
    ).toMatch(/prescrito/);
  });

  it('o mês no prazo diz "no prazo" na célula', () => {
    montar({ ano: 2026 });
    expect(
      screen.getByRole('button', { name: /09\/2026/ }).closest('tr')!.textContent,
    ).toMatch(/no prazo/);
  });

  it('o mês não encosta na soma', () => {
    montar({ ano: 2024 });
    const td = screen.getByRole('button', { name: /08\/2024/ }).closest('td')!;
    expect(td.className).toMatch(/pr-4|px-/);
  });

  it('o mês fechado mostra a marca de conferido, e nenhum radio', () => {
    montar({ ano: 2024, marcas: { '08/2024': 'bate' }, competenciaAberta: undefined });
    expect(screen.getByRole('row', { name: /08\/2024/ }).textContent).toContain('✓');
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
  });

  it('só o mês aberto tem o par de radios', () => {
    montar({ ano: 2024, competenciaAberta: '08/2024' });
    expect(screen.getAllByRole('radio')).toHaveLength(2);
  });

  it('clicar na linha pede para abrir aquele mês', () => {
    const { onAbrir } = montar({ ano: 2024 });
    fireEvent.click(screen.getByRole('button', { name: /08\/2024/ }));
    expect(onAbrir).toHaveBeenCalledWith('08/2024');
  });

  // Achado da revisão: o mês aberto perdia soma, teto, excesso e pago a mais — justamente o
  // mês que o professor abriu para conferir contra o PDF, e justamente o que o papel precisa.
  it('o mês aberto continua mostrando os quatro números da linha', () => {
    montar({ ano: 2024, competenciaAberta: '08/2024' });
    const linha = screen.getByRole('button', { name: /08\/2024/ }).closest('tr')!;
    expect(linha.textContent).toContain('R$ 9.500,00');
    expect(linha.textContent).toContain('R$ 7.786,02');
    expect(linha.textContent).toContain('R$ 1.713,98');
    expect(linha.textContent).toContain('R$ 58,78');
  });

  it('o detalhe do mês aberto vive numa linha própria, sem apagar a do mês', () => {
    montar({ ano: 2024, competenciaAberta: '08/2024' });
    expect(screen.getAllByRole('row')[0].querySelectorAll('th')).toHaveLength(5);
    expect(screen.getByText(/Fontes pagadoras/).closest('tr')).not.toBe(
      screen.getByRole('button', { name: /08\/2024/ }).closest('tr'),
    );
  });

  it('o detalhe traz o nome do empregador e o CNPJ abaixo', () => {
    montar({ ano: 2024, competenciaAberta: '08/2024' });
    expect(screen.getByText('COLEGIO EXEMPLO LTDA')).toBeTruthy();
    expect(screen.getByText('11.111.111/0001-11')).toBeTruthy();
  });

  it('sem nome legível, o detalhe mostra só o código', () => {
    montar({ ano: 2024, competenciaAberta: '08/2024' });
    const codigo = screen.getByText('22.222.222/0001-22');
    expect(codigo.closest('li')!.textContent).not.toMatch(/LTDA/);
  });

  // Portado de `conferencia.test.tsx`, que sai no fim deste ciclo.
  it('distingue fonte lida de fonte estimada por texto, não só por cor', () => {
    const fontes = new Map<string, FontePagadora[]>([
      [
        '09/2026',
        [
          clt('11.111.111/0001-11', 700000),
          { rotulo: '98.765.432', natureza: 'CI_PROPRIO', valorCentavos: 300000, lido: true },
        ],
      ],
    ]);
    montar({ ano: 2026, competenciaAberta: '09/2026', fontes });
    expect(screen.getByText(/lido do extrato/i)).toBeTruthy();
    expect(screen.getAllByText(/estimado/i).length).toBeGreaterThan(0);
  });

  it('o mês prescrito traz a data e "fora do pedido"', () => {
    montar({ ano: 2021, competenciaAberta: '02/2021' });
    expect(screen.getByText(/20\/03\/2026/)).toBeTruthy();
    expect(screen.getByText(/fora do pedido/i)).toBeTruthy();
  });

  it('o mês urgente avisa do prazo em texto', () => {
    montar({ ano: 2021, competenciaAberta: '12/2021' });
    expect(screen.getByText(/90 dias|62 dias/i)).toBeTruthy();
  });

  it('o 13º diz que o teto é próprio', () => {
    montar({ ano: 2024, competenciaAberta: '13/2024' });
    expect(screen.getByText(/teto próprio/i)).toBeTruthy();
  });

  it('marcar "não bate" avisa a competência', () => {
    const { onMarcar } = montar({ ano: 2024, competenciaAberta: '08/2024' });
    fireEvent.click(screen.getByRole('radio', { name: /não bate/i }));
    expect(onMarcar).toHaveBeenCalledWith('08/2024', 'naoBate');
  });

  it('o mês marcado "não bate" mostra o texto para copiar, sem CNPJ', () => {
    montar({ ano: 2024, competenciaAberta: '08/2024', marcas: { '08/2024': 'naoBate' } });
    const texto = screen.getByLabelText(/texto do mês que não bateu/i) as HTMLTextAreaElement;
    expect(texto.value).toContain('08/2024');
    expect(texto.value).not.toMatch(/\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}/);
    expect(texto.value).not.toMatch(/LTDA/);
  });

  it('o mês acima do teto tem faixa à esquerda, e o prescrito a tem em cinza', () => {
    montar({ ano: 2021 });
    expect(classeDaLinha('02/2021')).toMatch(/border-l-4 border-l-neutral/);
    cleanup();
    montar({ ano: 2026 });
    expect(classeDaLinha('09/2026')).toMatch(/border-l-4 border-l-red/);
  });

  it('o ano aparece como título, com os meses acima do teto, o valor e os conferidos', () => {
    montar({ ano: 2024, marcas: { '08/2024': 'bate' } });
    const titulo = screen.getByRole('heading', { name: /2024/ });
    expect(titulo.textContent).toMatch(/2 meses acima/);
    expect(screen.getByText(/1 de 3 conferidos/)).toBeTruthy();
    // §6.1 põe o valor do ano nessa linha: sem ele o professor soma a coluna de cabeça
    expect(screen.getByText('R$ 80,88')).toBeTruthy();
  });

  it('ano sem valor a pedir não imprime zero rotulado "no prazo"', () => {
    montar({ ano: 2025 });
    expect(screen.queryByText('R$ 0,00')).toBeNull();
  });

  it('todo valor em dinheiro é rotulado — pela célula ou pela coluna', () => {
    montar({ ano: 2026, competenciaAberta: '09/2026' });
    const cabecalhos = screen.getAllByRole('columnheader').map((h) => h.textContent ?? '');
    const natureza = /estimado|lido do extrato|valor exato/;
    for (const valor of document.querySelectorAll('tbody span.whitespace-nowrap')) {
      // O rótulo próprio é o do vizinho imediato, como no teste antigo — não o da célula
      // inteira, senão um "estimado" de outra fonte pagadora cobriria o valor ao lado.
      if (natureza.test(valor.parentElement!.textContent ?? '')) continue;
      expect(cabecalhos[valor.closest('td')!.cellIndex]).toMatch(natureza);
    }
  });
});
