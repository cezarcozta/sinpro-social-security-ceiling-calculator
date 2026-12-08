import { describe, expect, it } from 'vitest';
import { anoInicial, estadoDaCompetencia, montarMapa, tetoUnicoDoAno } from './mapa';
import { RESULTADO_GATILHOS, RESULTADO_VAZIO } from './__fixtures__/gatilhos';
import { VIGENCIAS, type ResultadoCompetencia, type ResultadoTeto, type TabelaVigencia } from '@/lib/teto';

const de = (competencia: string): ResultadoCompetencia =>
  RESULTADO_GATILHOS.competencias.find((c) => c.competencia === competencia)!;

/** Acima do teto com uma fonte pagadora só: ela já descontou até o teto, nada a pedir. */
const FONTE_UNICA_ACIMA: ResultadoCompetencia = {
  ...de('08/2024'),
  competencia: '08/2021',
  retidoAMaiorCentavos: 0,
};

const tetoCom = (competencias: ResultadoCompetencia[]): ResultadoTeto => ({
  ...RESULTADO_VAZIO,
  competencias,
});

describe('estadoDaCompetencia', () => {
  it.each([
    ['09/2026', 'acimaNoPrazo'],
    ['02/2021', 'acimaPrescrito'],
    ['12/2024', 'dentroDoTeto'],
  ])('%s → %s', (competencia, estado) => {
    expect(estadoDaCompetencia(de(competencia))).toBe(estado);
  });

  it('acima do teto com retido zero é "sem nada a pedir", não "dentro do teto"', () => {
    expect(estadoDaCompetencia(FONTE_UNICA_ACIMA)).toBe('acimaSemPedido');
  });
});

describe('montarMapa', () => {
  it('uma linha por ano do mais recente para o mais antigo, 13 células cada', () => {
    const linhas = montarMapa(RESULTADO_GATILHOS, {});
    expect(linhas.map((l) => l.ano)).toEqual([2026, 2025, 2024, 2021]);
    for (const linha of linhas) {
      expect(linha.celulas).toHaveLength(13);
      expect(linha.celulas.map((c) => c.mes)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
    }
  });

  it('mês sem competência avaliada fica "semDado", com a competência escrita', () => {
    const janeiro = montarMapa(RESULTADO_GATILHOS, {})[0].celulas[0];
    expect(janeiro.estado).toBe('semDado');
    expect(janeiro.competencia).toBe('01/2026');
  });

  it('a célula do 13º é a última coluna e usa a competência 13/AAAA', () => {
    const linha2024 = montarMapa(RESULTADO_GATILHOS, {}).find((l) => l.ano === 2024)!;
    expect(linha2024.celulas[12]).toMatchObject({ competencia: '13/2024', estado: 'acimaNoPrazo' });
  });

  // Foco da revisão 3
  it('ano com 13º e nenhum mês mensal aparece, com só a 13ª coluna preenchida', () => {
    const linhas = montarMapa(
      tetoCom([{ ...de('13/2024'), competencia: '13/2023' }]),
      {},
    );
    expect(linhas.map((l) => l.ano)).toEqual([2023]);
    expect(linhas[0].celulas.filter((c) => c.estado !== 'semDado').map((c) => c.mes)).toEqual([13]);
  });

  // Foco da revisão 1
  it('competência repetida na saída do motor ocupa uma célula só, e fica a pior situação', () => {
    const linhas = montarMapa(
      tetoCom([
        { ...de('08/2024'), retidoAMaiorCentavos: 0 },
        de('08/2024'),
      ]),
      {},
    );
    expect(linhas[0].celulas[7].estado).toBe('acimaNoPrazo');
  });

  it('a pior situação vale em qualquer ordem de entrada', () => {
    const linhas = montarMapa(
      tetoCom([de('08/2024'), { ...de('08/2024'), retidoAMaiorCentavos: 0 }]),
      {},
    );
    expect(linhas[0].celulas[7].estado).toBe('acimaNoPrazo');
  });

  // Foco da revisão 5
  it('MEI_DAS_INDEVIDO no mês não muda o estado da célula', () => {
    const comMei = montarMapa(RESULTADO_GATILHOS, {});
    const semMei = montarMapa({ ...RESULTADO_GATILHOS, achados: [] }, {});
    expect(comMei[0].celulas).toEqual(semMei[0].celulas);
  });

  // Foco da revisão 4
  it('mês marcado "não bate" continua no mapa e conta como conferido', () => {
    const linhas = montarMapa(RESULTADO_GATILHOS, { '09/2026': 'naoBate' });
    const setembro = linhas[0].celulas[8];
    expect(setembro.estado).toBe('acimaNoPrazo');
    expect(setembro.marca).toBe('naoBate');
    expect(linhas[0].conferidos).toBe(1);
  });

  it('conferidos conta só competências avaliadas, nunca célula sem dado', () => {
    expect(montarMapa(RESULTADO_GATILHOS, { '01/2026': 'bate' })[0].conferidos).toBe(0);
  });

  it('mantém os contadores que `agruparPorAno` já calcula', () => {
    const linha2024 = montarMapa(RESULTADO_GATILHOS, {}).find((l) => l.ano === 2024)!;
    expect(linha2024.meses).toHaveLength(3);
    expect(linha2024.mesesAcimaDoTeto).toBe(2);
  });

  it('extrato sem competência avaliada nenhuma não tem linha', () => {
    expect(montarMapa(RESULTADO_VAZIO, {})).toEqual([]);
  });
});

describe('anoInicial', () => {
  it('é o ano mais recente com mês acima do teto', () => {
    expect(anoInicial(montarMapa(RESULTADO_GATILHOS, {}))).toBe(2026);
  });

  it('sem nenhum mês acima do teto, é o ano mais recente do extrato', () => {
    const dentro = montarMapa(
      tetoCom([de('12/2024'), { ...de('05/2025'), competencia: '05/2025' }]),
      {},
    );
    expect(anoInicial(dentro)).toBe(2025);
  });

  it('sem competência avaliada nenhuma, não há ano', () => {
    expect(anoInicial(montarMapa(RESULTADO_VAZIO, {}))).toBeUndefined();
  });
});

describe('tetoUnicoDoAno', () => {
  const linhaDe = (ano: number) => montarMapa(RESULTADO_GATILHOS, {}).find((l) => l.ano === ano)!;

  it('ano com um teto só devolve o teto', () => {
    const linha = linhaDe(2024);
    expect(tetoUnicoDoAno(linha)).toBe(linha.meses[0].tetoCentavos);
  });

  it('ano com dois tetos devolve null', () => {
    const linha = linhaDe(2024);
    const misturado = {
      ...linha,
      meses: [linha.meses[0], { ...linha.meses[1], tetoCentavos: 999999 }],
    };
    expect(tetoUnicoDoAno(misturado)).toBeNull();
  });

  // Achado da revisão: a frase impressa é "Teto de AAAA: R$ X por mês", sobre o ano
  // **inteiro**. Se o extrato cobre só parte de um ano cujo teto mudou no meio, concordar
  // com os meses lidos não basta: a frase afirmaria o que não vale para os meses ausentes.
  it('ano cujo teto muda no meio devolve null mesmo lendo só um lado da mudança', () => {
    const vigenciaNova: TabelaVigencia = { ...VIGENCIAS[0], vigencia: '2021-07', tetoCentavos: 999999 };
    const so1oSemestre = {
      ...linhaDe(2021),
      meses: linhaDe(2021).meses.filter((m) => Number(m.competencia.slice(0, 2)) <= 6),
    };
    expect(tetoUnicoDoAno(so1oSemestre, [...VIGENCIAS, vigenciaNova])).toBeNull();
  });

  it('ano sem mês avaliado devolve null', () => {
    expect(tetoUnicoDoAno({ ...linhaDe(2024), meses: [] })).toBeNull();
  });
});
