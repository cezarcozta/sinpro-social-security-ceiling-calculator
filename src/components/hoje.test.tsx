// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { Hoje } from './hoje';
import type { Sangria } from '@/lib/apresentacao/veredito';
import { RESULTADO_GATILHOS } from '@/lib/apresentacao/__fixtures__/gatilhos';

afterEach(cleanup);

const SANGRIAS: Record<Sangria['tipo'], Sangria> = {
  ativa: { tipo: 'ativa', competencia: '09/2026', centavos: 11842, defasado: false },
  recente: { tipo: 'recente', competencia: '09/2026' },
  divergente: { tipo: 'divergente', competencia: '09/2026' },
  nenhuma: { tipo: 'nenhuma' },
  nadaAvaliado: { tipo: 'nadaAvaliado' },
};

const setembro = RESULTADO_GATILHOS.competencias.find((c) => c.competencia === '09/2026')!;

function montarHoje(tipo: Sangria['tipo'], sangria?: Sangria) {
  render(<Hoje sangria={sangria ?? SANGRIAS[tipo]} competencia={setembro} />);
}

describe('Hoje', () => {
  it.each([
    ['ativa', /pagando INSS a mais/i],
    ['recente', /passou do teto recentemente/i],
    ['divergente', /marcou este mês como divergente/i],
    ['nenhuma', /não encontramos mês acima do teto/i],
    ['nadaAvaliado', /não foi possível avaliar/i],
  ] as const)('o caso %s tem veredito próprio', (tipo, frase) => {
    montarHoje(tipo);
    expect(screen.getByRole('heading', { name: frase })).toBeTruthy();
  });

  it('na sangria ativa, diz que a declaração não devolve o passado', () => {
    montarHoje('ativa');
    expect(screen.getByText(/não devolve o que já foi descontado/i)).toBeTruthy();
  });

  it('a base excedente aparece como valor exato, separada da estimativa', () => {
    montarHoje('ativa');
    expect(screen.getAllByText(/valor exato/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/estimado/i).length).toBeGreaterThan(0);
  });

  it('extrato defasado avisa antes de qualquer conclusão sobre hoje', () => {
    montarHoje('ativa', { tipo: 'ativa', competencia: '09/2026', centavos: 11842, defasado: true });
    expect(screen.getByText(/confira antes de usar este número/i)).toBeTruthy();
  });
});
