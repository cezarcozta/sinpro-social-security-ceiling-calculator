// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MapaTeto } from './mapa-teto';
import { montarMapa } from '@/lib/apresentacao/mapa';
import type { Marcas } from '@/lib/apresentacao/veredito';
import { RESULTADO_GATILHOS } from '@/lib/apresentacao/__fixtures__/gatilhos';

afterEach(cleanup);

function montar({ marcas = {}, realce = false }: { marcas?: Marcas; realce?: boolean } = {}) {
  const onSelecionar = vi.fn();
  render(
    <MapaTeto
      linhas={montarMapa(RESULTADO_GATILHOS, marcas)}
      anoSelecionado={2026}
      competenciaAberta={undefined}
      realce={realce}
      onSelecionar={onSelecionar}
    />,
  );
  return { onSelecionar };
}

describe('MapaTeto', () => {
  it('uma linha por ano, 13 células, do mais recente para o mais antigo', () => {
    montar();
    expect(
      screen
        .getAllByRole('row')
        .slice(1)
        .map((r) => r.textContent?.slice(0, 4)),
    ).toEqual(['2026', '2025', '2024', '2021']);
    expect(screen.getAllByRole('columnheader').at(-1)!.textContent).toMatch(/13/);
    expect(screen.getAllByRole('row')[1].querySelectorAll('td')).toHaveLength(13);
  });

  it('a célula acima do teto tem glifo e aria-label com competência e situação', () => {
    montar();
    const celula = screen.getByRole('button', { name: /09\/2026/ });
    expect(celula.getAttribute('aria-label')).toMatch(/acima do teto/i);
    expect(celula.getAttribute('aria-label')).toMatch(/no prazo/i);
    expect(celula.textContent).toContain('▲');
  });

  it('o prescrito usa glifo diferente do que está no prazo', () => {
    montar();
    const prescrito = screen.getByRole('button', { name: /02\/2021/ });
    expect(prescrito.textContent).toContain('△');
    expect(prescrito.getAttribute('aria-label')).toMatch(/prescrit/i);
  });

  it('acima do teto sem nada a pedir não promete dinheiro no rótulo', () => {
    render(
      <MapaTeto
        linhas={montarMapa(
          {
            ...RESULTADO_GATILHOS,
            competencias: [
              {
                ...RESULTADO_GATILHOS.competencias[2],
                competencia: '08/2021',
                retidoAMaiorCentavos: 0,
              },
            ],
          },
          {},
        )}
        anoSelecionado={2021}
        competenciaAberta={undefined}
        realce={false}
        onSelecionar={() => {}}
      />,
    );
    const celula = screen.getByRole('button', { name: /08\/2021/ });
    expect(celula.getAttribute('aria-label')).toMatch(/acima do teto/i);
    expect(celula.getAttribute('aria-label')).toMatch(/nada a pedir/i);
  });

  it('célula sem dado não é clicável e diz que não foi avaliada', () => {
    montar();
    const janeiro = screen.getByLabelText(/01\/2026/);
    expect(janeiro.tagName).not.toBe('BUTTON');
    expect(janeiro.getAttribute('aria-label')).toMatch(/não avaliado/i);
  });

  it('clicar numa célula avisa a competência', () => {
    const { onSelecionar } = montar();
    fireEvent.click(screen.getByRole('button', { name: /09\/2026/ }));
    expect(onSelecionar).toHaveBeenCalledWith('09/2026');
  });

  it('a marca de conferido aparece na célula, e o ano traz o contador', () => {
    montar({ marcas: { '09/2026': 'bate' } });
    expect(screen.getByRole('button', { name: /09\/2026/ }).textContent).toContain('✓');
    expect(screen.getByText(/1 de 1 conferidos/)).toBeTruthy();
  });

  it('a marca de divergência tem glifo próprio', () => {
    montar({ marcas: { '09/2026': 'naoBate' } });
    expect(screen.getByRole('button', { name: /09\/2026/ }).textContent).toContain('✗');
  });

  it('o realce esmaece o que não é dinheiro no prazo, sem remover do DOM', () => {
    montar({ realce: true });
    expect(screen.getByRole('button', { name: /09\/2026/ }).className).not.toMatch(/opacity/);
    expect(screen.getByRole('button', { name: /02\/2021/ }).className).toMatch(/opacity/);
    expect(screen.getByRole('button', { name: /12\/2024/ })).toBeTruthy();
  });

  // Achado da revisão: `acumulado.mesesAPedir` exclui o mês marcado "não bate", mas o realce
  // acendia a célula dele — o botão dizia "ver os 3 meses" e 4 ficavam acesas.
  it('o realce esmaece o mês no prazo que o professor marcou "não bate"', () => {
    montar({ realce: true, marcas: { '09/2026': 'naoBate' } });
    expect(screen.getByRole('button', { name: /09\/2026/ }).className).toMatch(/opacity/);
  });

  it('o realce não esmaece o mês no prazo que ele confirmou', () => {
    montar({ realce: true, marcas: { '09/2026': 'bate' } });
    expect(screen.getByRole('button', { name: /09\/2026/ }).className).not.toMatch(/opacity/);
  });

  // Achado da revisão: `aria-label` em `<span>` genérico é ignorado por leitor de tela, e o
  // conteúdo visível é `aria-hidden` — as 425 células "não avaliado" anunciavam vazio.
  it('a célula sem dado tem papel de imagem, para o leitor de tela anunciar o rótulo', () => {
    montar();
    expect(screen.getByLabelText(/01\/2026/).getAttribute('role')).toBe('img');
  });

  it('a legenda nomeia os cinco estados em texto', () => {
    montar();
    for (const frase of [
      /com valor a pedir no prazo/i,
      /prescrit/i,
      /nada a pedir/i,
      /dentro do teto/i,
      /não avaliado/i,
    ]) {
      expect(screen.getByText(frase)).toBeTruthy();
    }
  });

  it('o cabeçalho conta meses lidos, com mais de um vínculo e acima do teto', () => {
    montar();
    expect(screen.getByText(/7 meses lidos/)).toBeTruthy();
    expect(screen.getByText(/6 com mais de um vínculo/)).toBeTruthy();
    expect(screen.getByText(/5 acima do teto/)).toBeTruthy();
  });

  it('o ano selecionado fica marcado para quem lê a tela', () => {
    montar();
    expect(screen.getByRole('row', { name: /2026/ }).getAttribute('aria-current')).toBe('true');
  });
});
