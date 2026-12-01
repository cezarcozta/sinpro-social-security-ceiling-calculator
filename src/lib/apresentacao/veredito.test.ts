import { describe, expect, it } from 'vitest';
import { derivarVeredito } from './veredito';
import { RESULTADO_GATILHOS, RESULTADO_VAZIO } from './__fixtures__/gatilhos';
import type { ResultadoCompetencia, ResultadoTeto } from '@/lib/teto';

/** Competência mínima, só com o que o veredito olha. */
function comp(
  competencia: string,
  opcoes: {
    excesso?: number;
    noPrazo?: boolean;
    urgente?: boolean;
    /** Sobrepõe o padrão `excesso > 0`. Existe para montar o caso que o motor produz de
     *  verdade: ruído de arredondamento, com `retidoAMaior` de um centavo e teto intacto. */
    excedeuTeto?: boolean;
  } = {},
): ResultadoCompetencia {
  const excesso = opcoes.excesso ?? 0;
  return {
    competencia,
    decimoTerceiro: competencia.startsWith('13/'),
    tetoCentavos: 847555,
    somaBaseCentavos: 900000,
    excedeuTeto: opcoes.excedeuTeto ?? excesso > 0,
    baseExcedenteCentavos: excesso > 0 ? 52445 : 0,
    retidoCentavos: 90000,
    devidoCentavos: 90000 - excesso,
    retidoAMaiorCentavos: excesso,
    camadas: [
      {
        natureza: 'CLT',
        baseCentavos: 900000,
        retidoCentavos: 90000,
        devidoCentavos: 90000 - excesso,
        lido: false,
      },
    ],
    multiplosVinculos: true,
    prescricao: {
      prescreveEm: '2031-10-20',
      noPrazo: opcoes.noPrazo ?? true,
      diasRestantes: 1796,
      urgente: opcoes.urgente ?? false,
    },
  };
}

function teto(competencias: ResultadoCompetencia[], dataReferencia = '2026-11-19'): ResultadoTeto {
  return { ...RESULTADO_VAZIO, dataReferencia, competencias };
}

describe('derivarVeredito — a sangria atual', () => {
  it('último mês com excesso vira sangria ativa, com o mês nomeado', () => {
    const { sangria } = derivarVeredito(teto([comp('08/2026'), comp('09/2026', { excesso: 11842 })]), {});
    expect(sangria).toEqual({
      tipo: 'ativa',
      competencia: '09/2026',
      centavos: 11842,
      defasado: false,
    });
  });

  it('último mês zero, com excesso nos 12 meses anteriores, vira sangria recente', () => {
    const { sangria } = derivarVeredito(
      teto([comp('03/2026', { excesso: 5000 }), comp('09/2026')]),
      {},
    );
    expect(sangria).toEqual({ tipo: 'recente', competencia: '09/2026' });
  });

  it('excesso antigo, fora da janela de 12 meses, não vira sangria recente', () => {
    const { sangria } = derivarVeredito(
      teto([comp('01/2024', { excesso: 5000 }), comp('09/2026')]),
      {},
    );
    expect(sangria.tipo).toBe('nenhuma');
  });

  it('último mês marcado "não bate" vira divergente, e a cifra não sai', () => {
    const { sangria } = derivarVeredito(teto([comp('09/2026', { excesso: 11842 })]), {
      '09/2026': 'naoBate',
    });
    expect(sangria).toEqual({ tipo: 'divergente', competencia: '09/2026' });
  });

  it('nunca houve excesso: sangria nenhuma', () => {
    expect(derivarVeredito(teto([comp('08/2026'), comp('09/2026')]), {}).sangria.tipo).toBe(
      'nenhuma',
    );
  });

  it('13º no fim do extrato não é a última competência', () => {
    const { sangria } = derivarVeredito(
      teto([comp('11/2025', { excesso: 700 }), comp('13/2025', { excesso: 900 })]),
      {},
    );
    expect(sangria).toMatchObject({ tipo: 'ativa', competencia: '11/2025', centavos: 700 });
  });

  it('extrato mais de 4 meses atrás marca defasado', () => {
    const { sangria } = derivarVeredito(teto([comp('06/2026', { excesso: 11842 })]), {});
    expect(sangria).toMatchObject({ tipo: 'ativa', defasado: true });
  });

  it('extrato de 4 meses atrás ainda não é defasado', () => {
    const { sangria } = derivarVeredito(teto([comp('07/2026', { excesso: 11842 })]), {});
    expect(sangria).toMatchObject({ tipo: 'ativa', defasado: false });
  });

  it('competências fora de ordem não mudam a escolha da última', () => {
    const { sangria } = derivarVeredito(
      teto([comp('09/2026', { excesso: 11842 }), comp('02/2026', { excesso: 1 })]),
      {},
    );
    expect(sangria).toMatchObject({ competencia: '09/2026' });
  });

  it('sem competência nenhuma é nadaAvaliado, não veredito limpo', () => {
    expect(derivarVeredito(RESULTADO_VAZIO, {}).sangria.tipo).toBe('nadaAvaliado');
  });

  it('tudo fora do período coberto também é nadaAvaliado', () => {
    const fora: ResultadoTeto = {
      ...RESULTADO_VAZIO,
      ignoradasSemTabela: ['01/2015', '02/2015'],
    };
    expect(derivarVeredito(fora, {}).sangria.tipo).toBe('nadaAvaliado');
  });

  it('data de referência décadas à frente não esconde mês no prazo: quem decide é o motor', () => {
    const { sangria, acumulado } = derivarVeredito(
      teto([comp('09/2026', { excesso: 11842 })], '2099-01-01'),
      {},
    );
    expect(sangria).toMatchObject({ tipo: 'ativa', defasado: true });
    expect(acumulado.totalAPedirCentavos).toBe(11842);
  });
});

describe('derivarVeredito — o acumulado', () => {
  // A igualdade vale para todo extrato sem ruído de arredondamento. O motor soma
  // `retidoAMaiorCentavos` de toda competência; a tela soma só as que passaram do teto, e a
  // diferença é no máximo um centavo por fonte — ver o teste do ruído mais abaixo.
  it('sem nenhuma marca, os totais recompostos são idênticos ao resumo do motor', () => {
    const { acumulado } = derivarVeredito(RESULTADO_GATILHOS, {});
    expect(acumulado.totalAPedirCentavos).toBe(RESULTADO_GATILHOS.resumo.totalAPedirCentavos);
    expect(acumulado.totalPrescritoCentavos).toBe(
      RESULTADO_GATILHOS.resumo.totalPrescritoCentavos,
    );
  });

  it('conta meses a pedir, prescritos e urgentes', () => {
    const { acumulado } = derivarVeredito(RESULTADO_GATILHOS, {});
    expect(acumulado.mesesAPedir).toBe(4);
    expect(acumulado.mesesPrescritos).toBe(1);
    expect(acumulado.mesesUrgentes).toBe(1);
  });

  it('mês sem marca conta normalmente', () => {
    const { acumulado } = derivarVeredito(RESULTADO_GATILHOS, { '08/2024': 'bate' });
    expect(acumulado.totalAPedirCentavos).toBe(23030);
  });

  it('"não bate" num mês no prazo sai do total a pedir e vai para os divergentes', () => {
    const { acumulado } = derivarVeredito(RESULTADO_GATILHOS, { '08/2024': 'naoBate' });
    expect(acumulado.totalAPedirCentavos).toBe(23030 - 5878);
    expect(acumulado.mesesAPedir).toBe(3);
    expect(acumulado.competenciasDivergentes).toEqual(['08/2024']);
  });

  it('"não bate" num mês prescrito desconta do prescrito, não do total a pedir', () => {
    const { acumulado } = derivarVeredito(RESULTADO_GATILHOS, { '02/2021': 'naoBate' });
    expect(acumulado.totalPrescritoCentavos).toBe(0);
    expect(acumulado.totalAPedirCentavos).toBe(23030);
    expect(acumulado.competenciasDivergentes).toEqual(['02/2021']);
  });

  it('múltiplos vínculos vem do motor, não é recomposto pela marca', () => {
    const { mesesComMultiplosVinculos } = derivarVeredito(RESULTADO_GATILHOS, {
      '08/2024': 'naoBate',
    });
    expect(mesesComMultiplosVinculos).toBe(6);
  });

  it('parte as competências acima do teto em quatro baldes que somam o total', () => {
    const t = teto([
      comp('01/2026', { excesso: 5000 }), // a pedir
      comp('02/2026', { excesso: 0 }), // não passou do teto
      comp('03/2026', { excesso: 3000, noPrazo: false }), // prescrito
      comp('04/2026', { excesso: 7000 }), // reconferir, pela marca
    ]);
    const { acumulado } = derivarVeredito(t, { '04/2026': 'naoBate' });

    expect(acumulado.mesesAcimaDoTeto).toBe(3);
    expect(acumulado.mesesSemPedido).toBe(0);
    expect(acumulado.mesesReconferir).toBe(1);
    expect(acumulado.mesesPrescritos).toBe(1);
    expect(acumulado.mesesAPedir).toBe(1);
    expect(
      acumulado.mesesSemPedido +
        acumulado.mesesReconferir +
        acumulado.mesesPrescritos +
        acumulado.mesesAPedir,
    ).toBe(acumulado.mesesAcimaDoTeto);
  });

  it('mês acima do teto sem retenção a maior é "sem pedido", não some da conta', () => {
    // Cenário B: fonte única que já parou no teto. `excedeuTeto` é true, o dinheiro é zero.
    const acima = { ...comp('05/2026', { excesso: 0 }), excedeuTeto: true };
    const { acumulado } = derivarVeredito(teto([acima]), {});

    expect(acumulado.mesesAcimaDoTeto).toBe(1);
    expect(acumulado.mesesSemPedido).toBe(1);
    expect(acumulado.mesesAPedir).toBe(0);
  });

  it('todos os meses com dinheiro marcados "não bate" zera o total e não quebra a partição', () => {
    const t = teto([comp('01/2026', { excesso: 5000 }), comp('02/2026', { excesso: 2000 })]);
    const { acumulado } = derivarVeredito(t, { '01/2026': 'naoBate', '02/2026': 'naoBate' });

    expect(acumulado.totalAPedirCentavos).toBe(0);
    expect(acumulado.aPedir).toEqual([]);
    expect(acumulado.prazoMaisCurto).toBeUndefined();
    expect(acumulado.mesesReconferir).toBe(2);
    expect(acumulado.mesesReconferir).toBe(acumulado.mesesAcimaDoTeto);
  });

  it('aPedir sai em ordem cronológica, com o 13º depois de dezembro, e leva o valor junto', () => {
    const t = teto([
      comp('13/2025', { excesso: 1000 }),
      comp('07/2026', { excesso: 1000 }),
      comp('12/2025', { excesso: 1000 }),
    ]);
    const { acumulado } = derivarVeredito(t, {});
    expect(acumulado.aPedir).toEqual([
      { competencia: '12/2025', centavos: 1000, urgente: false },
      { competencia: '13/2025', centavos: 1000, urgente: false },
      { competencia: '07/2026', centavos: 1000, urgente: false },
    ]);
  });

  it('prazoMaisCurto é o mês que vence primeiro entre os que dá para pedir', () => {
    const cedo = comp('12/2021', { excesso: 804, urgente: true });
    cedo.prescricao = { prescreveEm: '2027-01-20', noPrazo: true, diasRestantes: 50, urgente: true };
    const tarde = comp('07/2026', { excesso: 1474 });

    const { acumulado } = derivarVeredito(teto([tarde, cedo]), {});
    expect(acumulado.prazoMaisCurto).toEqual({
      competencia: '12/2021',
      prescreveEm: '2027-01-20',
      diasRestantes: 50,
    });
  });

  it('centavo de arredondamento sem passar do teto não vira mês a pedir', () => {
    // O motor produz isto: duas fontes de prestador a 11% podem somar um centavo a mais que
    // o devido sem a soma chegar perto do teto. Chamar isso de "mês acima do teto" imprime
    // uma frase falsa e convida o professor a abrir um PER/DCOMP de R$ 0,01.
    const ruido = comp('03/2026', { excesso: 1, excedeuTeto: false });
    const { acumulado } = derivarVeredito(teto([ruido, comp('09/2026')]), {});

    expect(acumulado.mesesAcimaDoTeto).toBe(0);
    expect(acumulado.mesesAPedir).toBe(0);
    expect(acumulado.totalAPedirCentavos).toBe(0);
    expect(acumulado.aPedir).toEqual([]);
  });

  it('a partição nunca soma mais que os meses acima do teto, nem com ruído do motor', () => {
    const t = teto([
      comp('01/2026', { excesso: 5000 }),
      comp('02/2026', { excesso: 1, excedeuTeto: false }),
      comp('03/2026', { excesso: 2, excedeuTeto: false, noPrazo: false }),
    ]);
    const { acumulado } = derivarVeredito(t, {});

    expect(
      acumulado.mesesSemPedido +
        acumulado.mesesReconferir +
        acumulado.mesesPrescritos +
        acumulado.mesesAPedir,
    ).toBe(acumulado.mesesAcimaDoTeto);
  });

  it('empate de prazo fica com o mês mais antigo', () => {
    const mesmo = { prescreveEm: '2027-01-20', noPrazo: true, diasRestantes: 50, urgente: true };
    const antigo = comp('07/2022', { excesso: 1000 });
    const novo = comp('07/2023', { excesso: 1000 });
    antigo.prescricao = { ...mesmo };
    novo.prescricao = { ...mesmo };

    const { acumulado } = derivarVeredito(teto([novo, antigo]), {});
    expect(acumulado.prazoMaisCurto?.competencia).toBe('07/2022');
  });

  it('mesesAvaliados conta as competências que o motor avaliou', () => {
    const { acumulado } = derivarVeredito(teto([comp('01/2026'), comp('02/2026')]), {});
    expect(acumulado.mesesAvaliados).toBe(2);
  });
});
