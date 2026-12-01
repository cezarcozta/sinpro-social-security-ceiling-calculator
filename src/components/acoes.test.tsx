// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Acoes } from './acoes';
import { derivarVeredito, type Acumulado } from '@/lib/apresentacao/veredito';
import { acumulado, RESULTADO_GATILHOS } from '@/lib/apresentacao/__fixtures__/gatilhos';

afterEach(cleanup);

const ACUMULADO = derivarVeredito(RESULTADO_GATILHOS, {}).acumulado;

function montarAcoes({
  acumulado = ACUMULADO,
  podeGerarDeclaracao = true,
  realce = false,
}: { acumulado?: Acumulado; podeGerarDeclaracao?: boolean; realce?: boolean } = {}) {
  const onVerMesesNoPrazo = vi.fn();
  render(
    <Acoes
      acumulado={acumulado}
      podeGerarDeclaracao={podeGerarDeclaracao}
      realce={realce}
      onVerMesesNoPrazo={onVerMesesNoPrazo}
    />,
  );
  return { onVerMesesNoPrazo };
}

describe('Acoes', () => {
  it('a fixture traz os quatro meses no prazo e o mês prescrito', () => {
    expect(ACUMULADO.mesesAPedir).toBe(4);
    expect(ACUMULADO.totalAPedirCentavos).toBe(23030);
    expect(ACUMULADO.totalPrescritoCentavos).toBe(2000);
  });

  it('dois cartões: declaração ao RH e restituição', () => {
    montarAcoes();
    expect(screen.getByRole('heading', { name: /parar o desconto/i })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /pedir de volta/i })).toBeTruthy();
  });

  it('o botão da declaração está desabilitado e diz "em breve"', () => {
    montarAcoes();
    expect(
      (screen.getByRole('button', { name: /gerar declaração/i }) as HTMLButtonElement).disabled,
    ).toBe(true);
    expect(screen.getByText(/ainda não está pronta|em breve/i)).toBeTruthy();
  });

  it('o valor no prazo lidera; o prescrito vem em linha menor e fora do pedido', () => {
    montarAcoes();
    const noPrazo = screen.getByText('R$ 230,30');
    const prescrito = screen.getByText('R$ 20,00');
    expect(noPrazo.closest('p,dd')!.className).not.toMatch(/text-sm/);
    expect(prescrito.closest('p,dd,div')!.textContent).toMatch(/fora do pedido/i);
  });

  it('sem nada a pedir, não imprime "0 meses: R$ 0,00 — no prazo"', () => {
    montarAcoes({ acumulado: { ...ACUMULADO, mesesAPedir: 0, totalAPedirCentavos: 0 } });
    expect(screen.queryByText('R$ 0,00')).toBeNull();
    expect(screen.getByText(/nenhum mês dentro do prazo/i)).toBeTruthy();
  });

  it('o aviso de urgência nomeia o mês e a data em que ele vence', () => {
    montarAcoes();
    const aviso = screen.getByText(/12\/2021/).closest('p');
    expect(aviso?.textContent).toContain('20/01/2027');
    expect(aviso?.textContent).toContain('62');
  });

  it('vencendo hoje, diz que é o último dia, não "faltam 0 dias"', () => {
    montarAcoes({
      acumulado: acumulado({
        mesesAPedir: 1,
        totalAPedirCentavos: 804,
        mesesUrgentes: 1,
        competenciasAPedir: ['12/2021'],
        prazoMaisCurto: { competencia: '12/2021', prescreveEm: '2026-12-20', diasRestantes: 0 },
      }),
    });
    expect(screen.getByText(/último dia/i)).toBeTruthy();
  });

  it('sem mês urgente, não há aviso de prazo', () => {
    montarAcoes({
      acumulado: acumulado({ mesesAPedir: 2, totalAPedirCentavos: 5000 }),
    });
    expect(screen.queryByText(/prescreve|vence/i)).toBeNull();
  });

  it('o botão "ver os N meses" chama o realce', () => {
    const { onVerMesesNoPrazo } = montarAcoes();
    fireEvent.click(screen.getByRole('button', { name: /ver os 4 meses/i }));
    expect(onVerMesesNoPrazo).toHaveBeenCalledOnce();
  });

  it('com o realce ligado, o botão oferece desfazer', () => {
    montarAcoes({ realce: true });
    expect(screen.getByRole('button', { name: /mostrar todos|desfazer/i })).toBeTruthy();
  });

  it('sem mês no prazo, não há botão de realce: não há o que realçar', () => {
    montarAcoes({ acumulado: { ...ACUMULADO, mesesAPedir: 0, totalAPedirCentavos: 0 } });
    expect(screen.queryByRole('button', { name: /ver os/i })).toBeNull();
  });

  it('diz que a restituição é pedida no PER/DCOMP Web, mês a mês', () => {
    montarAcoes();
    expect(screen.getByText(/PER\/DCOMP Web/)).toBeTruthy();
  });

  // Portado de `veredito.test.tsx`, que sai no fim deste ciclo: a regra é da F3 e não tem
  // outro dono. A tela não tem destinatário — não existe canal para encaminhar o professor.
  it('nomeia o rito da restituição sem ensiná-lo, e sem mandar o professor a ninguém', () => {
    montarAcoes();
    expect(screen.getAllByText(/PER\/DCOMP/).length).toBeGreaterThan(0);
    expect(screen.queryByRole('link', { name: /e-CAC/i })).toBeNull();
    expect(document.body.textContent).not.toMatch(/sindicato|sinpro/i);
  });

  it('os meses marcados como divergentes aparecem listados, fora do total', () => {
    montarAcoes({ acumulado: { ...ACUMULADO, competenciasDivergentes: ['08/2024'] } });
    expect(screen.getByText(/reconferir/i)).toBeTruthy();
    expect(screen.getByText(/08\/2024/)).toBeTruthy();
  });

  it('a declaração só lidera quando a sangria está ativa', () => {
    montarAcoes({ podeGerarDeclaracao: false });
    expect(screen.getByText(/não encontramos desconto a mais no último mês/i)).toBeTruthy();
  });
});
