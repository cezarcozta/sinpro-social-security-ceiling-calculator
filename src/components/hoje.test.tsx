// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { Hoje } from './hoje';
import type { Sangria } from '@/lib/apresentacao/veredito';
import { acumulado, RESULTADO_GATILHOS } from '@/lib/apresentacao/__fixtures__/gatilhos';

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
  render(
    <Hoje sangria={sangria ?? SANGRIAS[tipo]} acumulado={acumulado()} competencia={setembro} />,
  );
}

describe('Hoje', () => {
  // `recente` saiu desta tabela de propósito: ele não tem mais título próprio. Um extrato
  // "recente" sempre tem mês acima do teto, então a manchete é sempre `aPedir` ou
  // `semPedido`, que são mais específicas — ver `casoDe`.
  it.each([
    ['ativa', /pagando INSS a mais/i],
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

describe('Hoje — a manchete é comandada pelo dinheiro', () => {
  const SEIS = acumulado({
    mesesAvaliados: 71,
    mesesAcimaDoTeto: 16,
    mesesSemPedido: 4,
    mesesPrescritos: 6,
    mesesAPedir: 6,
    totalAPedirCentavos: 19090,
    competenciasAPedir: ['12/2021', '07/2022', '07/2023', '07/2024', '07/2025', '07/2026'],
  });

  it('com dinheiro no prazo, a manchete nomeia quantos meses e quais', () => {
    render(<Hoje sangria={{ tipo: 'recente', competencia: '11/2026' }} acumulado={SEIS} competencia={undefined} />);

    expect(screen.getByRole('heading').textContent).toContain('6 meses');
    expect(screen.getByText(/190,90/)).toBeTruthy();
    for (const mes of ['12/2021', '07/2022', '07/2026']) {
      expect(screen.getByText(new RegExp(mes))).toBeTruthy();
    }
  });

  it('com dinheiro no prazo fora da janela de 12 meses, a manchete ainda lidera com o dinheiro', () => {
    // sangria "nenhuma" significa só que nada aconteceu nos últimos 12 meses.
    render(
      <Hoje
        sangria={{ tipo: 'nenhuma' }}
        acumulado={acumulado({
          mesesAPedir: 1,
          totalAPedirCentavos: 5000,
          mesesAcimaDoTeto: 1,
          competenciasAPedir: ['03/2022'],
        })}
        competencia={undefined}
      />,
    );

    expect(screen.getByRole('heading').textContent).not.toContain('Não encontramos');
    expect(screen.getByText(/03\/2022/)).toBeTruthy();
  });

  it('meses acima do teto sem nada a pedir não viram "não encontramos mês acima do teto"', () => {
    render(
      <Hoje
        sangria={{ tipo: 'nenhuma' }}
        acumulado={acumulado({ mesesAcimaDoTeto: 29, mesesSemPedido: 29, mesesAvaliados: 62 })}
        competencia={undefined}
      />,
    );

    expect(screen.getByRole('heading').textContent).not.toContain('Não encontramos');
    expect(screen.getAllByText(/29 meses/).length).toBeGreaterThan(0);
    // A explicação é o que impede o professor de achar que perdeu dinheiro.
    expect(screen.getByText(/Passar do teto não é o problema/i)).toBeTruthy();
  });

  it('sem nenhum mês acima do teto, aí sim diz que não encontramos', () => {
    render(
      <Hoje
        sangria={{ tipo: 'nenhuma' }}
        acumulado={acumulado({ mesesAvaliados: 12 })}
        competencia={undefined}
      />,
    );

    expect(screen.getByRole('heading').textContent).toContain('Não encontramos mês acima do teto');
  });

  it('todos os meses com dinheiro marcados "não bate" não anunciam dinheiro', () => {
    render(
      <Hoje
        sangria={{ tipo: 'nenhuma' }}
        acumulado={acumulado({
          mesesAcimaDoTeto: 2,
          mesesReconferir: 2,
          competenciasDivergentes: ['01/2026', '02/2026'],
        })}
        competencia={undefined}
      />,
    );

    expect(screen.queryByText(/190,90|R\$/)).toBeNull();
  });

  it('a sangria ativa continua liderando, mesmo havendo acumulado', () => {
    render(
      <Hoje
        sangria={{ tipo: 'ativa', competencia: '11/2026', centavos: 11842, defasado: false }}
        acumulado={SEIS}
        competencia={undefined}
      />,
    );

    expect(screen.getByRole('heading').textContent).toContain('pagando INSS a mais');
  });
});

describe('Hoje — quando não há nada a pedir, o motivo tem que ser o certo', () => {
  // A afirmação que só pode aparecer quando `mesesSemPedido > 0`.
  const SEM_DESCONTO = /não houve desconto a mais/i;

  it('com dinheiro só em meses prescritos, não diz que não houve desconto a mais', () => {
    render(
      <Hoje
        sangria={{ tipo: 'recente', competencia: '06/2021' }}
        acumulado={acumulado({
          mesesAvaliados: 4,
          mesesAcimaDoTeto: 3,
          mesesSemPedido: 0,
          mesesPrescritos: 3,
          totalPrescritoCentavos: 189177,
        })}
        competencia={undefined}
      />,
    );

    expect(screen.queryByText(SEM_DESCONTO)).toBeNull();
    // O que importa para essa pessoa é que o dinheiro existiu e o prazo passou.
    expect(screen.getByRole('heading').textContent).toMatch(/prazo para pedir de volta já venceu/i);
    const paragrafo = screen.getByText(/1\.891,77/).closest('p');
    expect(paragrafo?.textContent).toContain('3 meses');
    expect(paragrafo?.textContent).toMatch(/houve. desconto a mais|houve desconto a mais/);
    expect(paragrafo?.textContent).toMatch(/cinco anos já venceu/);
  });

  it('com todos os meses marcados "não bate", não diz que não houve desconto a mais', () => {
    render(
      <Hoje
        sangria={{ tipo: 'nenhuma' }}
        acumulado={acumulado({
          mesesAvaliados: 3,
          mesesAcimaDoTeto: 2,
          mesesSemPedido: 0,
          mesesReconferir: 2,
          competenciasDivergentes: ['03/2026', '04/2026'],
        })}
        competencia={undefined}
      />,
    );

    expect(screen.queryByText(SEM_DESCONTO)).toBeNull();
    expect(screen.queryByText(/fora isso/i)).toBeNull();
    expect(screen.getByText(/não bate/i)).toBeTruthy();
  });

  it('com fonte única de verdade, aí sim diz que não houve desconto a mais, e quantos', () => {
    render(
      <Hoje
        sangria={{ tipo: 'nenhuma' }}
        acumulado={acumulado({ mesesAvaliados: 62, mesesAcimaDoTeto: 29, mesesSemPedido: 29 })}
        competencia={undefined}
      />,
    );

    expect(screen.getByText(SEM_DESCONTO).textContent).toContain('29 meses');
  });
});
