// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { ExtratoLido } from './extrato-lido';
import { PARSE_GATILHOS } from '@/lib/apresentacao/__fixtures__/gatilhos';

afterEach(cleanup);

const EXTRATO = PARSE_GATILHOS.extrato;
const listaDeVinculos = () => screen.getByRole('list', { name: /vínculos/i });

describe('ExtratoLido', () => {
  it('mostra o cabeçalho do extrato', () => {
    render(<ExtratoLido extrato={EXTRATO} aberto />);
    expect(screen.getByText('MARIA DE EXEMPLO')).toBeTruthy();
    expect(screen.getByText('123.45678.90-1')).toBeTruthy();
  });

  it('campo ausente no cabeçalho não vira "undefined" nem linha vazia', () => {
    render(<ExtratoLido extrato={{ ...EXTRATO, filiado: { nit: '120.77747.22-8' } }} aberto />);
    expect(document.body.textContent).not.toContain('undefined');
    expect(screen.queryByText('CPF')).toBeNull();
    expect(screen.getByText('120.77747.22-8')).toBeTruthy();
  });

  it('lista cada vínculo lido, um item por vínculo', () => {
    render(<ExtratoLido extrato={EXTRATO} aberto />);
    expect(within(listaDeVinculos()).getAllByRole('listitem')).toHaveLength(
      EXTRATO.vinculos.length,
    );
  });

  it('vínculo sem razão social mostra só o código, sem inventar nome', () => {
    const [primeiro, ...resto] = EXTRATO.vinculos;
    const semNome = { ...primeiro, origem: undefined, codigoEmp: '03.779.133' };
    render(<ExtratoLido extrato={{ ...EXTRATO, vinculos: [semNome, ...resto] }} aberto />);

    expect(screen.getByText(/03\.779\.133/)).toBeTruthy();
    expect(document.body.textContent).not.toContain('undefined');
  });

  it('vínculo sem nenhuma competência diz que não trouxe valores', () => {
    const [primeiro, ...resto] = EXTRATO.vinculos;
    const vazio = { ...primeiro, remuneracoes: [] };
    render(<ExtratoLido extrato={{ ...EXTRATO, vinculos: [vazio, ...resto] }} aberto />);
    expect(screen.getByText(/sem valores/i)).toBeTruthy();
  });

  it('vínculo em aberto não imprime uma data de fim vazia', () => {
    const [primeiro, ...resto] = EXTRATO.vinculos;
    const emAberto = { ...primeiro, dataInicio: '28/07/2003', dataFim: undefined };
    render(<ExtratoLido extrato={{ ...EXTRATO, vinculos: [emAberto, ...resto] }} aberto />);
    expect(screen.getByText(/28\/07\/2003 → em aberto/)).toBeTruthy();
  });

  it('conta os meses lidos de cada vínculo', () => {
    render(<ExtratoLido extrato={EXTRATO} aberto />);
    const itens = within(listaDeVinculos()).getAllByRole('listitem');
    const primeiro = EXTRATO.vinculos[0];
    const meses = 'remuneracoes' in primeiro ? primeiro.remuneracoes.length : 0;
    expect(itens[0].textContent).toContain(`${meses}`);
  });

  it('diz que os dados do cabeçalho não saem do navegador', () => {
    render(<ExtratoLido extrato={EXTRATO} aberto />);
    expect(screen.getByText(/não saem do seu navegador|não sai do seu navegador/i)).toBeTruthy();
  });
});
