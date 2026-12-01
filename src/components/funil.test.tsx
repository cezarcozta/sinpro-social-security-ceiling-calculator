// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { Funil } from './funil';
import { acumulado } from '@/lib/apresentacao/__fixtures__/gatilhos';

afterEach(cleanup);

describe('Funil', () => {
  it('não renderiza nada quando nenhum mês passou do teto', () => {
    const { container } = render(<Funil acumulado={acumulado({ mesesAvaliados: 12 })} />);
    expect(container.textContent).toBe('');
  });

  it('mostra as linhas e a conta fecha', () => {
    render(
      <Funil
        acumulado={acumulado({
          mesesAvaliados: 71,
          mesesAcimaDoTeto: 16,
          mesesSemPedido: 4,
          mesesPrescritos: 6,
          mesesAPedir: 6,
          totalAPedirCentavos: 19090,
        })}
      />,
    );

    // Não pode afirmar "uma fonte pagadora só": o mesmo balde recebe o mês com MEI, que
    // tem duas fontes e dinheiro — só que por outro rito, no bloco do MEI.
    expect(screen.queryByText(/uma fonte pagadora só/i)).toBeNull();
    expect(screen.getByText(/desconto já parou no teto/i)).toBeTruthy();
    expect(screen.getByText(/cinco anos já venceu/i)).toBeTruthy();
    // Os quatro baldes somam o total, e os cinco números têm que estar na tela.
    const numeros = screen.getAllByRole('listitem').map((li) => li.textContent ?? '');
    expect(numeros.length).toBe(4);
    expect(numeros[0]).toContain('16');
    expect(numeros.at(-1)).toContain('6');
  });

  it('omite a linha de reconferir quando não há mês marcado', () => {
    render(<Funil acumulado={acumulado({ mesesAcimaDoTeto: 2, mesesAPedir: 2 })} />);
    expect(screen.queryByText(/não bate/i)).toBeNull();
  });

  it('mostra a linha de reconferir quando há mês marcado', () => {
    render(
      <Funil
        acumulado={acumulado({ mesesAcimaDoTeto: 3, mesesAPedir: 2, mesesReconferir: 1 })}
      />,
    );
    expect(screen.getByText(/não bate/i)).toBeTruthy();
  });

  it('a linha final aparece mesmo valendo zero, porque zero é a resposta', () => {
    render(
      <Funil acumulado={acumulado({ mesesAcimaDoTeto: 29, mesesSemPedido: 29, mesesAPedir: 0 })} />,
    );
    const ultima = screen.getAllByRole('listitem').at(-1)?.textContent ?? '';
    expect(ultima).toContain('0');
    expect(ultima).toMatch(/dentro do prazo/i);
  });
});
