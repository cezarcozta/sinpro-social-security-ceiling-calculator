// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { BlocoMei } from './bloco-mei';

afterEach(cleanup);

describe('BlocoMei', () => {
  it('diz o valor, o rito da IN 2.055/2021 e que não está somado ao total', () => {
    render(
      <BlocoMei
        achado={{ tipo: 'MEI_DAS_INDEVIDO', competencias: ['09/2026'], valorCentavos: 7590 }}
      />,
    );
    expect(screen.getByText(/2\.055/)).toBeTruthy();
    expect(screen.getByText(/não está somado/i)).toBeTruthy();
    expect(screen.getByText('R$ 75,90')).toBeTruthy();
    expect(screen.getByText(/lido do extrato/i)).toBeTruthy();
  });

  it('vários meses falam no plural', () => {
    render(
      <BlocoMei
        achado={{
          tipo: 'MEI_DAS_INDEVIDO',
          competencias: ['08/2026', '09/2026'],
          valorCentavos: 15180,
        }}
      />,
    );
    expect(screen.getByText(/2 meses/)).toBeTruthy();
  });
});
