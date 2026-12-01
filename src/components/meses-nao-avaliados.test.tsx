// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MesesNaoAvaliados } from './meses-nao-avaliados';

afterEach(cleanup);

/** O extrato real do Cesar tem 425 competências fora do período coberto. */
const QUATROCENTAS_E_VINTE_CINCO = Array.from({ length: 425 }, (_, i) => {
  const mes = (i % 12) + 1;
  const ano = 1985 + Math.floor(i / 12);
  return `${String(mes).padStart(2, '0')}/${ano}`;
});

describe('MesesNaoAvaliados', () => {
  it('diz quantos são e que estão fora do período coberto, com os anos', () => {
    render(<MesesNaoAvaliados competencias={['07/2019', '08/2019']} aberto={false} />);
    expect(screen.getByText(/2 meses/)).toBeTruthy();
    // no resumo fechado e no corpo: a ressalva continua legível com o bloco recolhido
    expect(screen.getAllByText(/fora do período coberto/i)).toHaveLength(2);
    expect(screen.getByText(/2021 a 2026/)).toBeTruthy();
    expect(screen.getByText(/07\/2019, 08\/2019/)).toBeTruthy();
  });

  it('a lista é recolhível e nasce fechada; `aberto` abre, para conferir e imprimir', () => {
    render(<MesesNaoAvaliados competencias={['07/2019']} aberto={false} />);
    expect((screen.getByRole('group') as HTMLDetailsElement).open).toBe(false);
    cleanup();
    render(<MesesNaoAvaliados competencias={['07/2019']} aberto />);
    expect((screen.getByRole('group') as HTMLDetailsElement).open).toBe(true);
  });

  it('425 competências continuam todas na lista', () => {
    render(<MesesNaoAvaliados competencias={QUATROCENTAS_E_VINTE_CINCO} aberto />);
    expect(screen.getByText(/425 meses/)).toBeTruthy();
    expect(document.body.textContent).toContain(QUATROCENTAS_E_VINTE_CINCO.at(-1));
    expect(document.body.textContent).toContain(QUATROCENTAS_E_VINTE_CINCO[0]);
  });

  it('um mês só fala no singular', () => {
    render(<MesesNaoAvaliados competencias={['07/2019']} aberto={false} />);
    expect(screen.getByText(/1 mês/)).toBeTruthy();
  });

  it('sem competência nenhuma, não há bloco', () => {
    render(<MesesNaoAvaliados competencias={[]} aberto={false} />);
    expect(screen.queryByRole('group')).toBeNull();
  });
});
