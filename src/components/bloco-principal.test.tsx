// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { BlocoPrincipal } from './bloco-principal';
import { derivarVeredito, type Acumulado, type Sangria } from '@/lib/apresentacao/veredito';
import { acumulado, RESULTADO_GATILHOS } from '@/lib/apresentacao/__fixtures__/gatilhos';

afterEach(cleanup);

const ACUMULADO = derivarVeredito(RESULTADO_GATILHOS, {}).acumulado;
const setembro = RESULTADO_GATILHOS.competencias.find((c) => c.competencia === '09/2026')!;

const SANGRIAS: Record<Sangria['tipo'], Sangria> = {
  ativa: { tipo: 'ativa', competencia: '09/2026', centavos: 11842, defasado: false },
  recente: { tipo: 'recente', competencia: '09/2026' },
  divergente: { tipo: 'divergente', competencia: '09/2026' },
  nenhuma: { tipo: 'nenhuma' },
  nadaAvaliado: { tipo: 'nadaAvaliado' },
};

function montar({
  sangria = SANGRIAS.nenhuma,
  acumulado: acum = ACUMULADO,
  competencia = setembro,
  realce = false,
  aberto = false,
}: {
  sangria?: Sangria;
  acumulado?: Acumulado;
  competencia?: (typeof RESULTADO_GATILHOS)['competencias'][number] | undefined;
  realce?: boolean;
  aberto?: boolean;
} = {}) {
  const onVerMesesNoPrazo = vi.fn();
  render(
    <BlocoPrincipal
      sangria={sangria}
      acumulado={acum}
      competencia={competencia}
      realce={realce}
      aberto={aberto}
      onVerMesesNoPrazo={onVerMesesNoPrazo}
    />,
  );
  return { onVerMesesNoPrazo };
}

/** O cenário aprovado no mockup: 71 avaliados, 16 acima do teto, 6 a pedir. */
const SEIS = acumulado({
  mesesAvaliados: 71,
  mesesAcimaDoTeto: 16,
  mesesSemPedido: 4,
  mesesPrescritos: 6,
  totalPrescritoCentavos: 79002,
  mesesAPedir: 6,
  totalAPedirCentavos: 19090,
  mesesUrgentes: 1,
  prazoMaisCurto: { competencia: '12/2021', prescreveEm: '2027-01-20', diasRestantes: 50 },
  aPedir: [
    { competencia: '12/2021', centavos: 804, urgente: true },
    { competencia: '07/2022', centavos: 3120, urgente: false },
    { competencia: '07/2023', centavos: 3544, urgente: false },
    { competencia: '07/2024', centavos: 3802, urgente: false },
    { competencia: '07/2025', centavos: 3910, urgente: false },
    { competencia: '07/2026', centavos: 3910, urgente: false },
  ],
});

describe('BlocoPrincipal — a manchete', () => {
  // `recente` não tem título próprio: um extrato "recente" sempre tem mês acima do teto,
  // então a manchete é sempre `aPedir` ou `semPedido`, que são mais específicas.
  it.each([
    [SANGRIAS.ativa, /pagando INSS a mais/i],
    [SANGRIAS.divergente, /marcou este mês como divergente/i],
    [SANGRIAS.nadaAvaliado, /não foi possível avaliar/i],
  ] as const)('cada caso tem veredito próprio', (sangria, frase) => {
    montar({ sangria, acumulado: acumulado() });
    expect(screen.getByRole('heading', { name: frase })).toBeTruthy();
  });

  it('com dinheiro no prazo, a manchete nomeia quantos meses e quais, com o valor de cada um', () => {
    montar({ sangria: { tipo: 'recente', competencia: '11/2026' }, acumulado: SEIS });

    expect(screen.getAllByRole('heading')[0].textContent).toContain('6 meses');
    expect(screen.getByText('R$ 190,90')).toBeTruthy();
    // O valor anda junto do mês: a ficha de 12/2021 traz os R$ 8,04 dela.
    const fichas = within(screen.getByRole('list', { name: /meses com valor a pedir/i }));
    expect(fichas.getByText('12/2021').closest('li')!.textContent).toContain('R$ 8,04');
    expect(fichas.getByText('07/2026').closest('li')!.textContent).toContain('R$ 39,10');
  });

  it('com dinheiro no prazo fora da janela de 12 meses, a manchete ainda lidera com o dinheiro', () => {
    // sangria "nenhuma" significa só que nada aconteceu nos últimos 12 meses.
    montar({
      acumulado: acumulado({
        mesesAPedir: 1,
        totalAPedirCentavos: 5000,
        mesesAcimaDoTeto: 1,
        aPedir: [{ competencia: '03/2022', centavos: 5000, urgente: false }],
      }),
    });

    expect(screen.getAllByRole('heading')[0].textContent).not.toContain('Não encontramos');
    expect(screen.getByText('03/2022')).toBeTruthy();
  });

  it('meses acima do teto sem nada a pedir não viram "não encontramos mês acima do teto"', () => {
    montar({
      acumulado: acumulado({ mesesAcimaDoTeto: 29, mesesSemPedido: 29, mesesAvaliados: 62 }),
    });

    expect(screen.getAllByRole('heading')[0].textContent).not.toContain('Não encontramos');
    expect(screen.getAllByText(/29 meses|29/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Passar do teto não é o problema/i)).toBeTruthy();
  });

  it('sem nenhum mês acima do teto, aí sim diz que não encontramos', () => {
    montar({ acumulado: acumulado({ mesesAvaliados: 12 }) });
    expect(screen.getAllByRole('heading')[0].textContent).toContain(
      'Não encontramos mês acima do teto',
    );
  });

  it('a sangria ativa continua liderando, mesmo havendo acumulado', () => {
    montar({
      sangria: { tipo: 'ativa', competencia: '11/2026', centavos: 11842, defasado: false },
      acumulado: SEIS,
      competencia: undefined,
    });
    expect(screen.getAllByRole('heading')[0].textContent).toContain('pagando INSS a mais');
  });

  it('todos os meses com dinheiro marcados "não bate" não anunciam dinheiro', () => {
    montar({
      acumulado: acumulado({
        mesesAcimaDoTeto: 2,
        mesesReconferir: 2,
        competenciasDivergentes: ['01/2026', '02/2026'],
      }),
    });
    expect(screen.queryByText(/^R\$/)).toBeNull();
  });
});

describe('BlocoPrincipal — a sangria em curso', () => {
  it('diz que a declaração não devolve o passado', () => {
    montar({ sangria: SANGRIAS.ativa, acumulado: acumulado() });
    expect(screen.getByText(/não devolve o que já foi descontado/i)).toBeTruthy();
  });

  it('a base excedente aparece como valor exato, separada da estimativa', () => {
    montar({ sangria: SANGRIAS.ativa, acumulado: acumulado() });
    expect(screen.getAllByText(/valor exato/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/estimado/i).length).toBeGreaterThan(0);
  });

  it('extrato defasado avisa antes de qualquer conclusão sobre hoje', () => {
    montar({
      sangria: { tipo: 'ativa', competencia: '09/2026', centavos: 11842, defasado: true },
      acumulado: acumulado(),
    });
    expect(screen.getByText(/confira antes de usar este número/i)).toBeTruthy();
  });

  it('só aqui existe botão de declaração, e ele está desabilitado', () => {
    montar({ sangria: SANGRIAS.ativa, acumulado: acumulado() });
    const botao = screen.getByRole('button', { name: /gerar declaração/i }) as HTMLButtonElement;
    expect(botao.disabled).toBe(true);
    expect(screen.getByText(/ainda não está pronta/i)).toBeTruthy();
  });

  /**
   * O defeito que motivou este bloco: sem desconto em curso, a tela oferecia "Gerar
   * declaração para o RH" desabilitado e um texto dizendo que não havia o que interromper.
   * Oferecer uma saída que não existe no caso do professor é pior que não oferecer nada.
   */
  it.each([
    ['com dinheiro a pedir', SEIS],
    ['sem nada a pedir', acumulado({ mesesAvaliados: 29, mesesAcimaDoTeto: 3, mesesSemPedido: 3 })],
    ['sem mês acima do teto', acumulado({ mesesAvaliados: 12 })],
  ])('sem sangria ativa (%s) não há cartão nem botão de declaração ao RH', (_, acum) => {
    montar({ sangria: { tipo: 'recente', competencia: '11/2026' }, acumulado: acum });
    expect(screen.queryByRole('button', { name: /gerar declaração/i })).toBeNull();
    expect(screen.queryByRole('heading', { name: /parar o desconto/i })).toBeNull();
  });

  it('havendo dinheiro mas nenhuma sangria, a tela diz por que o RH não resolve', () => {
    montar({ sangria: { tipo: 'recente', competencia: '11/2026' }, acumulado: SEIS });
    const porque = screen.getByRole('heading', { name: /não se resolve com o RH/i });
    expect(porque).toBeTruthy();
    expect(screen.getByText(/passado se pede de volta na Receita Federal/i)).toBeTruthy();
  });
});

describe('BlocoPrincipal — a conta', () => {
  it('a conta parte das competências avaliadas, não de um número sem origem', () => {
    montar({ sangria: { tipo: 'recente', competencia: '11/2026' }, acumulado: SEIS });
    const intro = screen.getByText(/dentro do período que esta calculadora cobre/i);
    expect(intro.textContent).toContain('71 competências');
    expect(intro.textContent).not.toContain('71 meses');
    expect(intro.textContent).toContain('16');
    // O 13º é a razão de 71 não ser um número de meses: ela fica na própria frase.
    expect(intro.textContent).toMatch(/13º/);
  });

  // Casar contra `document.body.textContent` dá verde falso aqui: o número vive num <span> e
  // a palavra no seguinte, então "1" e "competências" chegam colados e `not.toContain` passa
  // sem a frase estar certa. A asserção tem que ser no nó da própria frase.
  it('uma competência só concorda no singular, frase por frase', () => {
    montar({ acumulado: acumulado({ mesesAvaliados: 1, mesesAcimaDoTeto: 1, mesesAPedir: 1 }) });

    const intro = screen.getByText(/dentro do período que esta calculadora cobre/i);
    expect(intro.textContent).toContain('1 competência dentro');
    expect(intro.textContent).toMatch(/a mesma do mapa/i);
    expect(intro.textContent).not.toMatch(/as mesmas|delas/i);

    const linha = screen.getByText(/em que a soma dos seus salários passou do teto/i).closest('li')!;
    expect(linha.textContent).toMatch(/competência em que a soma/i);
    expect(linha.textContent).toMatch(/da única avaliada/i);
    expect(linha.textContent).not.toMatch(/competências|avaliadas/i);

    const dobravel = screen.getByRole('group', { name: /por que o período é 2021 a 2026/i });
    expect(dobravel.textContent).toMatch(/sai a única competência avaliada/i);
    expect(dobravel.textContent).not.toMatch(/saem as 1/i);
  });

  it('sem nada a pedir e com uma competência só, a frase também concorda', () => {
    montar({ acumulado: acumulado({ mesesAvaliados: 1, mesesAcimaDoTeto: 1, mesesSemPedido: 1 }) });
    const p = screen.getByText(/não há nada que dê para pedir de volta hoje/i);
    expect(p.textContent).toMatch(/da única competência avaliada/i);
    expect(p.textContent).not.toMatch(/das 1 competências/i);
  });

  it('o caso limpo concorda no plural e na palavra', () => {
    montar({ acumulado: acumulado({ mesesAvaliados: 1 }) });
    const texto = document.body.textContent ?? '';
    expect(texto).toMatch(/na única competência avaliada/i);
    expect(texto).not.toMatch(/nenhum dos .* meses avaliados/i);
  });

  it('as linhas aparecem e a conta fecha', () => {
    montar({ sangria: { tipo: 'recente', competencia: '11/2026' }, acumulado: SEIS });

    // Não pode afirmar "uma fonte pagadora só": o mesmo balde recebe o mês com MEI, que
    // tem duas fontes e dinheiro — só que por outro rito, no bloco do MEI.
    expect(screen.queryByText(/uma fonte pagadora só/i)).toBeNull();
    expect(screen.getByText(/desconto já parou no teto/i)).toBeTruthy();
    expect(screen.getByText(/cinco anos já venceu/i)).toBeTruthy();
    expect(screen.getByText('R$ 790,02')).toBeTruthy();

    const conta = within(screen.getByRole('list', { name: /nem todo mês acima do teto/i }));
    const linhas = conta.getAllByRole('listitem').map((li) => li.textContent ?? '');
    expect(linhas).toHaveLength(4);
    expect(linhas[0]).toContain('16');
    expect(linhas.at(-1)).toContain('= 6');
  });

  it('não há conta quando nenhum mês passou do teto', () => {
    montar({ acumulado: acumulado({ mesesAvaliados: 12 }) });
    expect(screen.queryByText(/esta é a conta inteira/i)).toBeNull();
  });

  it('omite a linha de reconferir quando não há mês marcado', () => {
    montar({ acumulado: acumulado({ mesesAcimaDoTeto: 2, mesesAPedir: 2 }) });
    expect(screen.queryByText(/não bate/i)).toBeNull();
  });

  it('mostra a linha de reconferir quando há mês marcado', () => {
    montar({
      acumulado: acumulado({ mesesAcimaDoTeto: 3, mesesAPedir: 2, mesesReconferir: 1 }),
    });
    expect(screen.getByText(/não bate/i)).toBeTruthy();
  });

  it('a linha final aparece mesmo valendo zero, porque zero é a resposta', () => {
    montar({ acumulado: acumulado({ mesesAcimaDoTeto: 29, mesesSemPedido: 29, mesesAPedir: 0 }) });
    const conta = within(screen.getByRole('list', { name: /nem todo mês acima do teto/i }));
    const ultima = conta.getAllByRole('listitem').at(-1)?.textContent ?? '';
    expect(ultima).toContain('= 0');
    expect(ultima).toMatch(/dentro do prazo/i);
  });
});

describe('BlocoPrincipal — quando não há nada a pedir, o motivo tem que ser o certo', () => {
  /** A afirmação que só pode aparecer quando `mesesSemPedido > 0`. */
  const SEM_DESCONTO = /não geraram desconto a mais/i;

  it('com dinheiro só em meses prescritos, não diz que não houve desconto a mais', () => {
    montar({
      sangria: { tipo: 'recente', competencia: '06/2021' },
      acumulado: acumulado({
        mesesAvaliados: 4,
        mesesAcimaDoTeto: 3,
        mesesSemPedido: 0,
        mesesPrescritos: 3,
        totalPrescritoCentavos: 189177,
      }),
    });

    expect(screen.queryByText(SEM_DESCONTO)).toBeNull();
    expect(screen.getAllByRole('heading')[0].textContent).toMatch(
      /prazo para pedir de volta já venceu/i,
    );
    const linha = screen.getByText('R$ 1.891,77').closest('li');
    expect(linha?.textContent).toContain('3');
    expect(linha?.textContent).toMatch(/cinco anos já venceu/);
  });

  it('com todos os meses marcados "não bate", não diz que não houve desconto a mais', () => {
    montar({
      acumulado: acumulado({
        mesesAvaliados: 3,
        mesesAcimaDoTeto: 2,
        mesesSemPedido: 0,
        mesesReconferir: 2,
        competenciasDivergentes: ['03/2026', '04/2026'],
      }),
    });

    expect(screen.queryByText(SEM_DESCONTO)).toBeNull();
    expect(screen.getAllByText(/não bate/i).length).toBeGreaterThan(0);
  });

  it('com fonte única de verdade, aí sim diz que não geraram desconto a mais, e quantos', () => {
    montar({ acumulado: acumulado({ mesesAvaliados: 62, mesesAcimaDoTeto: 29, mesesSemPedido: 29 }) });
    expect(screen.getByText(SEM_DESCONTO).closest('li')!.textContent).toContain('29');
  });
});

describe('BlocoPrincipal — o pedido', () => {
  it('a fixture traz os quatro meses no prazo e o mês prescrito', () => {
    expect(ACUMULADO.mesesAPedir).toBe(4);
    expect(ACUMULADO.totalAPedirCentavos).toBe(23030);
    expect(ACUMULADO.totalPrescritoCentavos).toBe(2000);
  });

  it('o valor no prazo lidera; o prescrito vem dentro da conta, fora do pedido', () => {
    montar({ sangria: { tipo: 'recente', competencia: '11/2026' } });
    expect(screen.getByText('R$ 230,30').closest('p')!.className).toMatch(/text-2xl/);
    expect(screen.getByText('R$ 20,00').closest('li')!.textContent).toMatch(/não pode mais ser pedido/i);
  });

  it('sem nada a pedir, não imprime "R$ 0,00 — no prazo" em lugar nenhum', () => {
    montar({ acumulado: { ...ACUMULADO, mesesAPedir: 0, totalAPedirCentavos: 0, aPedir: [] } });
    expect(screen.queryByText('R$ 0,00')).toBeNull();
  });

  it('o aviso de urgência nomeia o mês e a data em que ele vence', () => {
    montar({ sangria: { tipo: 'recente', competencia: '11/2026' } });
    const aviso = screen.getByText(/vence em/i).closest('p')!;
    expect(aviso.textContent).toContain('12/2021');
    expect(aviso.textContent).toContain('20/01/2027');
    expect(aviso.textContent).toContain('62');
  });

  it('vencendo hoje, diz que é o último dia, não "faltam 0 dias"', () => {
    montar({
      acumulado: acumulado({
        mesesAPedir: 1,
        totalAPedirCentavos: 804,
        mesesUrgentes: 1,
        mesesAcimaDoTeto: 1,
        aPedir: [{ competencia: '12/2021', centavos: 804, urgente: true }],
        prazoMaisCurto: { competencia: '12/2021', prescreveEm: '2026-12-20', diasRestantes: 0 },
      }),
    });
    expect(screen.getByText(/último dia/i)).toBeTruthy();
  });

  it('sem mês urgente, não há aviso de prazo', () => {
    montar({
      acumulado: acumulado({
        mesesAPedir: 1,
        mesesAcimaDoTeto: 1,
        totalAPedirCentavos: 5000,
        aPedir: [{ competencia: '03/2022', centavos: 5000, urgente: false }],
      }),
    });
    expect(screen.queryByText(/vence em/i)).toBeNull();
  });

  it('o botão de realce chama o realce', () => {
    const { onVerMesesNoPrazo } = montar({ sangria: { tipo: 'recente', competencia: '11/2026' } });
    fireEvent.click(screen.getByRole('button', { name: /^ver esses 4 meses/i }));
    expect(onVerMesesNoPrazo).toHaveBeenCalledOnce();
  });

  it('com o realce ligado, o botão oferece desfazer', () => {
    montar({ sangria: { tipo: 'recente', competencia: '11/2026' }, realce: true });
    expect(screen.getByRole('button', { name: /mostrar todos/i })).toBeTruthy();
  });

  it('sem mês no prazo, não há botão de realce: não há o que realçar', () => {
    montar({ acumulado: { ...ACUMULADO, mesesAPedir: 0, totalAPedirCentavos: 0, aPedir: [] } });
    expect(screen.queryByRole('button', { name: /no mapa/i })).toBeNull();
  });

  it('nomeia o rito da restituição sem ensiná-lo, e sem mandar o professor a ninguém', () => {
    montar({ sangria: { tipo: 'recente', competencia: '11/2026' } });
    expect(screen.getAllByText(/PER\/DCOMP Web/).length).toBeGreaterThan(0);
    expect(screen.queryByRole('link', { name: /e-CAC/i })).toBeNull();
    expect(document.body.textContent).not.toMatch(/sindicato|sinpro/i);
  });

  it('os meses marcados como divergentes aparecem listados, fora do total', () => {
    montar({ acumulado: { ...ACUMULADO, competenciasDivergentes: ['08/2024'] } });
    const caixa = screen.getByText(/reconferir/i).closest('div')!;
    expect(within(caixa).getByText('08/2024')).toBeTruthy();
  });
});

const PERIODO = /por que o período é 2021 a 2026/i;

describe('BlocoPrincipal — por que 2021 a 2026', () => {
  const dobravel = () => screen.getByRole('group', { name: PERIODO });

  it('explica os dois recortes e por que o 13º conta à parte', () => {
    montar({ acumulado: SEIS });
    const texto = dobravel().textContent ?? '';
    expect(texto).toMatch(/dia 20 do mês seguinte/i);
    expect(texto).toMatch(/cinco anos/i);
    expect(texto).toMatch(/teto próprio/i);
  });

  // A tabela só mostra a data de prescrição no mês vencido ou a menos de 90 dias
  // (tabela-ano.tsx). Prometer "a data de cada mês" mandava o professor procurar o que não
  // está lá — logo depois de a tela ter publicado a regra e linkado a lei.
  it('não promete uma data que a tabela não mostra', () => {
    montar({ acumulado: SEIS });
    const texto = dobravel().textContent ?? '';
    expect(texto).toMatch(/já venceram ou estão a menos de 90 dias/i);
    expect(texto).not.toMatch(/a data de cada mês aparece quando você abre/i);
  });

  it('leva à lei, nas duas fontes oficiais', () => {
    montar({ acumulado: SEIS });
    const ctn = screen.getByRole('link', { name: /art\. 168/i });
    const lc = screen.getByRole('link', { name: /118\/2005/i });
    expect(ctn.getAttribute('href')).toBe(
      'https://www.planalto.gov.br/ccivil_03/leis/l5172compilado.htm',
    );
    expect(lc.getAttribute('href')).toBe(
      'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp118.htm',
    );
    for (const a of [ctn, lc]) {
      expect(a.getAttribute('target')).toBe('_blank');
      expect(a.getAttribute('rel')).toContain('noreferrer');
    }
  });

  // A `Conta` não renderiza quando nada excedeu — mas o número avaliado aparece na mesma, e
  // com ele a mesma pergunta. O dobrável não pode morar dentro da conta.
  it('aparece também quando nenhuma competência passou do teto', () => {
    montar({ acumulado: acumulado({ mesesAvaliados: 71 }) });
    expect(dobravel()).toBeTruthy();
  });

  it('não aparece quando não houve competência avaliada', () => {
    montar({ sangria: SANGRIAS.nadaAvaliado, acumulado: acumulado({ mesesAvaliados: 0 }) });
    expect(screen.queryByRole('group', { name: PERIODO })).toBeNull();
  });

  it('vem fechado, e "abrir todos os anos" o abre — senão o papel não o traz', () => {
    montar({ acumulado: SEIS, aberto: false });
    expect((dobravel() as HTMLDetailsElement).open).toBe(false);
    cleanup();
    montar({ acumulado: SEIS, aberto: true });
    expect((dobravel() as HTMLDetailsElement).open).toBe(true);
  });
});
