import type { ResultadoCompetencia, ResultadoTeto } from '@/lib/teto';

/**
 * Os dois vereditos da tela, derivados da saída do motor.
 *
 * A tela tem **dois** resultados, não um, e eles têm ritos diferentes:
 *
 * - **a sangria atual** — o desconto a mais que continua acontecendo. Se resolve com a
 *   declaração de múltiplos vínculos ao RH (Anexo VIII da IN RFB 2.110/2022), que é
 *   **prospectiva**: não devolve nada do passado;
 * - **o acumulado** — o que já foi descontado a mais. Se pede mês a mês no PER/DCOMP Web,
 *   no e-CAC, e só dos meses dentro dos cinco anos.
 *
 * Confundir os dois é o risco número um desta tela, e é por isso que eles são tipos
 * separados aqui.
 */

/** O que o professor respondeu sobre o mês, conferindo contra o PDF. */
export type Marca = 'bate' | 'naoBate';
/** Chave é a competência (`"08/2024"`). Ausência significa **sem marca**, não "não bate". */
export type Marcas = Readonly<Record<string, Marca>>;

export type Sangria =
  /** O último mês lido tem desconto a mais. `defasado` = extrato velho, pode não valer hoje. */
  | { tipo: 'ativa'; competencia: string; centavos: number; defasado: boolean }
  /** O último mês não excedeu, mas algum dos 12 anteriores excedeu. Nenhuma afirmação sobre hoje. */
  | { tipo: 'recente'; competencia: string }
  /** O professor marcou o último mês como divergente: não afirmamos o que ele nega. */
  | { tipo: 'divergente'; competencia: string }
  /** Há meses avaliados e nenhum excedeu. */
  | { tipo: 'nenhuma' }
  /** Nenhuma competência avaliada. Dizer "não passou do teto" aqui seria mentira. */
  | { tipo: 'nadaAvaliado' };

/** Um mês com valor a pedir. `urgente` é o que o motor marca como prestes a prescrever. */
export type ParcelaAPedir = { competencia: string; centavos: number; urgente: boolean };

export type Acumulado = {
  totalAPedirCentavos: number;
  mesesAPedir: number;
  totalPrescritoCentavos: number;
  mesesPrescritos: number;
  mesesUrgentes: number;
  competenciasDivergentes: string[];

  /**
   * A partição das competências acima do teto, que existe porque 16 e 6 são números
   * diferentes e a tela antiga os mostrava em lugares distintos sem nada explicando a
   * diferença. Os quatro baldes somam exatamente `mesesAcimaDoTeto` — um teste de
   * invariante fixa isso, para que a conta nunca desfeche na tela.
   */

  /** Competências avaliadas pelo motor. Denominador do funil. */
  mesesAvaliados: number;
  /**
   * Toda competência com `excedeuTeto`, **sem desconto por marca**. Mesma razão de
   * `mesesComMultiplosVinculos`: a marca do professor diz que o nosso **valor** está
   * errado, não que o mês deixou de passar do teto.
   */
  mesesAcimaDoTeto: number;
  /**
   * Acima do teto, sem marca "não bate", e `retidoAMaiorCentavos === 0`: fonte pagadora
   * única, que já parou no teto. Não há o que pedir — e dizer que não passou do teto
   * seria mentira.
   */
  mesesSemPedido: number;
  /** Acima do teto, com valor, marcados "não bate". Saem do total e voltam na conferência. */
  mesesReconferir: number;
  /**
   * As competências de `mesesAPedir`, em ordem cronológica (13/AAAA depois de 12/AAAA),
   * **com o valor de cada uma**.
   *
   * O valor anda junto da competência porque a tela mostra os dois na mesma ficha: um mês
   * que vence em 50 dias e vale R$ 8,04 é uma decisão diferente de um que vale R$ 400, e a
   * lista de competências sozinha não deixava o professor tomar essa decisão.
   */
  aPedir: ParcelaAPedir[];
  /** Entre as de `aPedir`, a que vence primeiro. `undefined` se não há nenhuma. */
  prazoMaisCurto: { competencia: string; prescreveEm: string; diasRestantes: number } | undefined;
};

export type Veredito = {
  sangria: Sangria;
  acumulado: Acumulado;
  mesesComMultiplosVinculos: number;
};

/** Meses desde o ano 0, para comparar competências sem passar por `Date`. */
function ordinal(competencia: string): number {
  const [mes, ano] = competencia.split('/');
  // O 13º é pago em dezembro: para distância no tempo, vale como 12.
  return Number(ano) * 12 + Math.min(Number(mes), 12);
}

/** Idem para a data de referência, que vem como `AAAA-MM-DD`. */
function ordinalDaData(dataReferencia: string): number {
  const [ano, mes] = dataReferencia.split('-');
  return Number(ano) * 12 + Number(mes);
}

/** Mais de 4 meses entre o último mês do extrato e hoje: o CNIS atrasa, e a tela admite. */
const MESES_DE_DEFASAGEM = 4;
/** Janela do "você passou do teto recentemente". */
const MESES_DA_JANELA_RECENTE = 12;

function derivarSangria(teto: ResultadoTeto, marcas: Marcas): Sangria {
  if (teto.competencias.length === 0) return { tipo: 'nadaAvaliado' };

  const mensais = teto.competencias.filter((c) => !c.decimoTerceiro);
  // Extrato só com 13º é possível em teoria; aí o mais recente de todos serve.
  const candidatas = mensais.length > 0 ? mensais : teto.competencias;
  const ultima = candidatas.reduce((maior, c) =>
    ordinal(c.competencia) > ordinal(maior.competencia) ? c : maior,
  );

  if (marcas[ultima.competencia] === 'naoBate') {
    return { tipo: 'divergente', competencia: ultima.competencia };
  }

  if (ultima.retidoAMaiorCentavos > 0) {
    return {
      tipo: 'ativa',
      competencia: ultima.competencia,
      centavos: ultima.retidoAMaiorCentavos,
      defasado:
        ordinalDaData(teto.dataReferencia) - ordinal(ultima.competencia) > MESES_DE_DEFASAGEM,
    };
  }

  const limite = ordinal(ultima.competencia) - MESES_DA_JANELA_RECENTE;
  const houveExcessoRecente = teto.competencias.some(
    (c) =>
      c.retidoAMaiorCentavos > 0 &&
      ordinal(c.competencia) >= limite &&
      marcas[c.competencia] !== 'naoBate',
  );

  return houveExcessoRecente
    ? { tipo: 'recente', competencia: ultima.competencia }
    : { tipo: 'nenhuma' };
}

function derivarAcumulado(teto: ResultadoTeto, marcas: Marcas): Acumulado {
  const comValor = (c: ResultadoCompetencia) => c.retidoAMaiorCentavos > 0;
  const divergente = (c: ResultadoCompetencia) => marcas[c.competencia] === 'naoBate';

  /**
   * **Tudo** abaixo sai deste conjunto, e é o que torna a partição exata nos dois sentidos.
   *
   * Antes o dinheiro saía de `competencias.filter(comValor)` e a contagem de
   * `competencias.filter(excedeuTeto)`, dois conjuntos diferentes — e eles divergem de
   * verdade: a cascata arredonda por fonte, então duas guias de prestador a 11% podem somar
   * um centavo a mais que o devido **sem a soma chegar perto do teto**. Com os conjuntos
   * separados, esse centavo virava "1 mês acima do teto a pedir", a tela afirmava que duas
   * fontes passaram do teto num mês de R$ 2.000, e convidava a abrir um PER/DCOMP de R$ 0,01.
   *
   * `retidoAMaior > 0` sem `excedeuTeto` é ruído de arredondamento, nunca dinheiro: sem
   * passar do teto, retido e devido só diferem pelo centavo da divisão. Fica de fora.
   */
  const acimaDoTeto = teto.competencias.filter((c) => c.excedeuTeto);

  const consideradas = acimaDoTeto.filter((c) => comValor(c) && !divergente(c));
  const noPrazo = consideradas.filter((c) => c.prescricao.noPrazo);
  const prescritas = consideradas.filter((c) => !c.prescricao.noPrazo);
  const somar = (lista: ResultadoCompetencia[]) =>
    lista.reduce((total, c) => total + c.retidoAMaiorCentavos, 0);

  // A partição, em ordem: marca primeiro, depois dinheiro, depois prazo. Os quatro baldes
  // saem todos de `acimaDoTeto`, então somam exatamente `acimaDoTeto.length` por construção
  // — e `mesesAPedir` abaixo é o mesmo `noPrazo.length`, não um segundo cálculo.
  const reconferir = acimaDoTeto.filter(divergente);
  const semPedido = acimaDoTeto.filter((c) => !divergente(c) && !comValor(c));

  // `ordinal` não serve aqui: ele colapsa o 13º em dezembro de propósito, porque mede
  // distância no tempo para a janela da sangria. Para listar, o 13º vem **depois** de
  // dezembro, como no mapa.
  const paraListar = (competencia: string): number => {
    const [mes, ano] = competencia.split('/');
    return Number(ano) * 100 + Number(mes);
  };
  const emOrdem = [...noPrazo].sort(
    (a, b) => paraListar(a.competencia) - paraListar(b.competencia),
  );
  // Empate de prazo fica com a primeira em ordem cronológica, porque `reduce` só troca em
  // estritamente menor e a lista já vem ordenada.
  const maisCurto = emOrdem.reduce<ResultadoCompetencia | undefined>(
    (menor, c) =>
      menor === undefined || c.prescricao.diasRestantes < menor.prescricao.diasRestantes ? c : menor,
    undefined,
  );

  return {
    totalAPedirCentavos: somar(noPrazo),
    mesesAPedir: noPrazo.length,
    totalPrescritoCentavos: somar(prescritas),
    mesesPrescritos: prescritas.length,
    mesesUrgentes: noPrazo.filter((c) => c.prescricao.urgente).length,
    competenciasDivergentes: teto.competencias.filter(divergente).map((c) => c.competencia),

    mesesAvaliados: teto.competencias.length,
    mesesAcimaDoTeto: acimaDoTeto.length,
    mesesSemPedido: semPedido.length,
    mesesReconferir: reconferir.length,
    aPedir: emOrdem.map((c) => ({
      competencia: c.competencia,
      centavos: c.retidoAMaiorCentavos,
      urgente: c.prescricao.urgente,
    })),
    prazoMaisCurto: maisCurto && {
      competencia: maisCurto.competencia,
      prescreveEm: maisCurto.prescricao.prescreveEm,
      diasRestantes: maisCurto.prescricao.diasRestantes,
    },
  };
}

export function derivarVeredito(teto: ResultadoTeto, marcas: Marcas): Veredito {
  return {
    sangria: derivarSangria(teto, marcas),
    acumulado: derivarAcumulado(teto, marcas),
    // Vem do motor sem recomposição: a marca do professor diz que nosso **valor** está
    // errado, não que o mês deixou de ter dois vínculos.
    mesesComMultiplosVinculos: teto.resumo.mesesComMultiplosVinculos,
  };
}
