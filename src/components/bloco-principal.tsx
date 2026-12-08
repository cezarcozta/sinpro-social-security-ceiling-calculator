import type { ReactNode } from 'react';
import type { ResultadoCompetencia } from '@/lib/teto';
import type { Acumulado, Sangria } from '@/lib/apresentacao/veredito';
import { dataLegivel } from '@/lib/apresentacao/data';
import { Dinheiro } from './dinheiro';

/**
 * O resultado inteiro num bloco só.
 *
 * Eram três seções — o veredito, o funil e os dois cartões de "o que dá para fazer" — e as
 * três falavam do mesmo dinheiro. Três defeitos vinham daí:
 *
 * 1. **O cartão do RH aparecia quando não havia nada para o RH.** Num extrato cujo último
 *    mês não excedeu, a tela oferecia "Gerar declaração para o RH" desabilitado, com um
 *    texto explicando que não havia o que interromper. Oferecer uma saída que não existe no
 *    caso do professor é pior do que não oferecer nada: ele passa a procurá-la.
 * 2. **O mesmo número aparecia duas vezes**, na manchete e no cartão da restituição, com
 *    redações diferentes.
 * 3. **O funil citava um número que não vinha de lugar nenhum.** "Por que 16 viraram 6"
 *    começava no 16 sem dizer de onde ele saía. Agora a conta começa nos meses avaliados —
 *    os mesmos que o mapa logo abaixo desenha — e desce até os que dá para pedir.
 *
 * A ordem é a do mockup aprovado (`docs/mockups/bloco-unico.html`): manchete, o dinheiro
 * com os meses que o compõem, o prazo que vence, a conta, por que não é RH, e como se pede.
 *
 * O risco número um desta tela continua sendo o professor achar que a carta ao RH devolve o
 * passado: a frase que diz o contrário é anti-objetivo da §2 do design e não pode sair daqui.
 */

/** Pluralização de "mês", que aparece em muitas frases deste arquivo. */
const meses = (n: number): string => (n === 1 ? '1 mês' : `${n} meses`);

/**
 * Pluralização de "competência" — o que o motor de fato conta.
 *
 * `mesesAvaliados` é `competencias.length`, e o 13º é uma competência própria (`13/AAAA`),
 * com teto isolado e coluna própria no mapa. Chamar isso de "mês" convidava à aritmética de
 * calendário: o Cesar leu "71 meses", lembrou dos cinco anos e perguntou de onde vinham 11
 * meses a mais que 60. Os dois recortes são independentes, e a palavra errada era metade da
 * armadilha. `meses()` continua existindo para as frases que falam de meses de verdade.
 */
const competencias = (n: number): string => (n === 1 ? '1 competência' : `${n} competências`);

/**
 * Qual dos seis vereditos a tela dá. A primeira condição que casar vence, e a ordem é o
 * requisito: o que não pôde ser avaliado vem antes do que está sangrando, que vem antes do
 * que o professor negou, que vem antes do dinheiro parado.
 */
type Caso = 'nadaAvaliado' | 'ativa' | 'divergente' | 'aPedir' | 'semPedido' | 'limpo';

export function casoDe(sangria: Sangria, acumulado: Acumulado): Caso {
  if (sangria.tipo === 'nadaAvaliado') return 'nadaAvaliado';
  if (sangria.tipo === 'ativa') return 'ativa';
  if (sangria.tipo === 'divergente') return 'divergente';
  if (acumulado.mesesAPedir > 0) return 'aPedir';
  if (acumulado.mesesAcimaDoTeto > 0) return 'semPedido';
  return 'limpo';
}

function tituloDe(caso: Caso, acumulado: Acumulado): string {
  switch (caso) {
    case 'nadaAvaliado':
      return 'Não foi possível avaliar seu extrato';
    case 'ativa':
      return 'Você está pagando INSS a mais';
    case 'divergente':
      return 'Você marcou este mês como divergente';
    case 'aPedir':
      return `Você passou do teto em ${meses(acumulado.mesesAPedir)} que ainda dá para pedir de volta`;
    case 'semPedido':
      // O dinheiro existiu e o prazo passou é uma notícia diferente de nunca ter havido
      // dinheiro. Dar o mesmo título às duas esconde a única que ainda ensina algo.
      return acumulado.mesesPrescritos > 0
        ? 'Você passou do teto, mas o prazo para pedir de volta já venceu'
        : 'Nada a pedir de volta — e isso não é erro de leitura';
    case 'limpo':
      return 'Não encontramos mês acima do teto';
  }
}

/** Divisória entre as partes do bloco. Elas são seções de um texto, não cartões. */
function Divisor(): ReactNode {
  return <hr className="border-t border-neutral-300" />;
}

/**
 * A conta que explica por que N meses acima do teto viram M a pedir.
 *
 * Não recalcula nada: a partição vem pronta de `derivarAcumulado`, onde um teste de
 * invariante garante que os quatro baldes somam `mesesAcimaDoTeto`. Se somasse por conta
 * própria, a conta poderia desfechar aqui sem ninguém notar.
 */
function Conta({ acumulado }: { acumulado: Acumulado }): ReactNode {
  type Linha = { chave: string; sinal: string; valor: number; fora: boolean; texto: ReactNode };

  const linhas: Linha[] = [
    {
      chave: 'acima',
      sinal: '',
      valor: acumulado.mesesAcimaDoTeto,
      fora: false,
      texto: (
        <>
          {acumulado.mesesAcimaDoTeto === 1 ? 'competência' : 'competências'} em que a soma dos
          seus salários passou do teto,{' '}
          {acumulado.mesesAvaliados === 1
            ? 'da única avaliada'
            : `das ${acumulado.mesesAvaliados} avaliadas`}
        </>
      ),
    },
    {
      chave: 'semPedido',
      sinal: '−',
      valor: acumulado.mesesSemPedido,
      fora: true,
      // Não afirma "uma fonte pagadora só": este balde recebe também o mês com guia de MEI
      // acima do teto, que tem duas fontes e dinheiro — só que por outro rito, e o achado
      // `MEI_DAS_INDEVIDO` tem bloco próprio na página.
      texto: (
        <>
          passaram do teto mas <strong>não geraram desconto a mais</strong> — o desconto já parou
          no teto, como deveria
        </>
      ),
    },
    {
      chave: 'prescritos',
      sinal: '−',
      valor: acumulado.mesesPrescritos,
      fora: true,
      texto: (
        <>
          geraram desconto a mais —{' '}
          <Dinheiro
            centavos={acumulado.totalPrescritoCentavos}
            natureza="estimado"
            elegibilidade="prescrito"
          />{' '}
          —, mas o <strong>prazo de cinco anos já venceu</strong> e esse dinheiro não pode mais
          ser pedido
        </>
      ),
    },
    {
      chave: 'reconferir',
      sinal: '−',
      valor: acumulado.mesesReconferir,
      fora: true,
      texto: (
        <>
          você marcou como &ldquo;não bate&rdquo; e ficaram fora do total até você conferir
        </>
      ),
    },
  ].filter((l) => l.valor > 0);

  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-lg font-semibold">
        {acumulado.mesesAPedir > 0
          ? `De onde saem esses ${meses(acumulado.mesesAPedir)}`
          : 'Por que não sobrou nada a pedir'}
      </h3>

      <p className="text-base text-neutral-800">
        Seu extrato trouxe <strong>{competencias(acumulado.mesesAvaliados)}</strong> dentro do
        período que esta calculadora cobre, 2021 a 2026 —{' '}
        {acumulado.mesesAvaliados === 1 ? 'a mesma' : 'as mesmas'} do mapa aqui embaixo, onde o
        13º tem coluna própria porque tem teto próprio.{' '}
        {acumulado.mesesAvaliados === 1
          ? 'Nela a soma dos seus salários passou do teto.'
          : `Em ${acumulado.mesesAcimaDoTeto} delas a soma dos seus salários passou do teto.`}{' '}
        Nem toda competência acima do teto vira dinheiro a pedir, e esta é a conta inteira:
      </p>

      <ul className="flex flex-col" aria-label="Por que nem todo mês acima do teto vira dinheiro a pedir">
        {linhas.map((linha) => (
          <li
            key={linha.chave}
            className={`flex gap-3 border-b border-neutral-300 py-2 text-base ${
              linha.fora ? 'text-neutral-700' : ''
            }`}
          >
            <span className="w-14 shrink-0 text-right font-semibold tabular-nums">
              {linha.sinal} {linha.valor}
            </span>
            <span className="min-w-0">{linha.texto}</span>
          </li>
        ))}

        {/* A última entra sempre, inclusive valendo zero: zero é a resposta, não a ausência
            dela — e com a linha de cima dizendo que houve dinheiro, o zero aqui é o que
            explica por que ele não aparece em lugar nenhum. */}
        <li className="flex gap-3 border-t-2 border-neutral-900 pt-2 text-base">
          <span className="w-14 shrink-0 text-right font-semibold tabular-nums">
            = {acumulado.mesesAPedir}
          </span>
          <span className="min-w-0">
            com valor e <strong>dentro do prazo</strong>
            {acumulado.mesesAPedir > 0 ? ' — é daqui que sai a estimativa lá de cima' : ''}
          </span>
        </li>
      </ul>

      {acumulado.mesesSemPedido > 0 && (
        <p className="text-base text-neutral-800">
          <strong>Passar do teto não é o problema.</strong> O problema é passar do teto com{' '}
          <em>duas fontes pagadoras</em> descontando, porque cada uma desconta sem saber da
          outra. Se você recolheu por conta própria nesses meses, confira também o bloco sobre o
          MEI mais abaixo: aquele valor segue outro caminho.
        </p>
      )}
    </div>
  );
}

const CTN = 'https://www.planalto.gov.br/ccivil_03/leis/l5172compilado.htm';
const LC118 = 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp118.htm';

/** Link para a fonte oficial da regra. Abre fora, para não tirar o professor do resultado. */
function Lei({ href, children }: { href: string; children: ReactNode }): ReactNode {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
    >
      {children}
    </a>
  );
}

/**
 * Por que o período coberto não é o prazo de cinco anos.
 *
 * Esta é a pergunta que a tela provocava e não respondia: lendo "71" ao lado de "prazo de
 * cinco anos", o leitor subtrai 60 e conclui que a conta está errada. São dois recortes
 * independentes — o período é fixo porque é onde há tabela do teto, e o prazo corre por
 * recolhimento, mês a mês, saindo de baixo a cada mês que passa.
 *
 * Mora **fora** do bloco `Conta`, no fim do componente: a `Conta` só existe quando houve mês
 * acima do teto, mas o número avaliado aparece também no caso limpo — e com ele a pergunta.
 *
 * Descreve o que o motor faz hoje (prazo contado do vencimento do recolhimento, dia 20 do mês
 * seguinte). Há divergência registrada no design entre isso e a contagem "da data da retenção"
 * de `docs/perguntas-ao-advogado.md`; quando ela for resolvida, é este texto que muda junto.
 */
function PorQueOPeriodo({
  mesesAvaliados,
  aberto,
}: {
  mesesAvaliados: number;
  /** Forçado aberto por "Abrir todos os anos": o papel tem que trazer tudo (§6.5). */
  aberto: boolean;
}): ReactNode {
  return (
    <details
      open={aberto}
      aria-label="Por que o período é 2021 a 2026, se o prazo é de cinco anos?"
      className="rounded-lg border border-neutral-400 px-4 py-3"
    >
      <summary className="cursor-pointer font-medium">
        Por que o período é 2021 a 2026, se o prazo é de cinco anos?
      </summary>

      <p className="mt-2 text-base text-neutral-800">
        São dois recortes diferentes, e eles não coincidem.
      </p>
      <p className="mt-2 text-base text-neutral-800">
        O <strong>período coberto</strong> é fixo: 2021 a 2026, os anos para os quais esta
        calculadora tem a tabela do teto.{' '}
        {mesesAvaliados === 1
          ? 'É de lá que sai a única competência avaliada.'
          : `É de lá que saem as ${competencias(mesesAvaliados)}.`}
      </p>
      <p className="mt-2 text-base text-neutral-800">
        O <strong>prazo de cinco anos</strong> corre por recolhimento, não por ano civil. Cada
        competência tem a sua data: o recolhimento vence no dia 20 do mês seguinte, e o prazo
        acaba cinco anos depois disso. Por isso alguns meses de 2021 já venceram e outros ainda
        não — e a cada mês que passa, mais um sai. Abrindo o mês na tabela você vê a data dos
        que já venceram ou estão a menos de 90 dias de vencer.
      </p>
      <p className="mt-2 text-base text-neutral-800">
        O <strong>13º conta à parte</strong> porque tem teto próprio no mês em que é pago. É por
        isso que um ano pode trazer mais de 12 competências.
      </p>
      <p className="mt-2 text-base text-neutral-800">
        A regra está no{' '}
        <Lei href={CTN}>art. 168, I, do Código Tributário Nacional</Lei>, interpretado pelo{' '}
        <Lei href={LC118}>art. 3º da Lei Complementar 118/2005</Lei>.
      </p>
    </details>
  );
}

export function BlocoPrincipal({
  sangria,
  acumulado,
  competencia,
  realce,
  aberto,
  onVerMesesNoPrazo,
}: {
  sangria: Sangria;
  acumulado: Acumulado;
  /** A competência da sangria, quando há; traz a base excedente exata. */
  competencia: ResultadoCompetencia | undefined;
  realce: boolean;
  /** "Abrir todos os anos" também abre o dobrável daqui: o papel tem que trazer tudo (§6.5). */
  aberto: boolean;
  /** Liga e desliga o realce dos meses no prazo, no mapa. */
  onVerMesesNoPrazo: () => void;
}): ReactNode {
  const caso = casoDe(sangria, acumulado);
  const temPedido = acumulado.mesesAPedir > 0;

  return (
    <section
      aria-labelledby="titulo-resultado"
      className="flex flex-col gap-4 rounded-lg border border-neutral-500 p-4 sm:p-6"
    >
      <h2 id="titulo-resultado" className="text-xl font-semibold">
        {tituloDe(caso, acumulado)}
      </h2>

      {caso === 'divergente' && sangria.tipo === 'divergente' && (
        <p className="text-base">
          Você disse que a nossa leitura de {sangria.competencia} não bate com o seu extrato,
          então não vamos afirmar nada sobre esse mês. Abrindo o mês abaixo você recebe um texto
          com o que lemos nele, para guardar.
        </p>
      )}

      {caso === 'limpo' && (
        <p className="text-base">
          {acumulado.mesesAvaliados === 1
            ? 'Na única competência avaliada a soma dos seus vínculos não passou do teto do INSS.'
            : `Em nenhuma das ${acumulado.mesesAvaliados} competências avaliadas a soma dos seus vínculos passou do teto do INSS.`}{' '}
          Vale conferir mês a mês de todo modo: a leitura do extrato é automática e pode falhar.
        </p>
      )}

      {caso === 'nadaAvaliado' && (
        <p className="text-base">
          Nenhum mês do seu extrato pôde ser avaliado — ou ele não traz competências, ou todas
          estão fora do período que esta calculadora cobre (2021 a 2026).
        </p>
      )}

      {caso === 'semPedido' && (
        <p className="text-base">
          Em {meses(acumulado.mesesAcimaDoTeto)}{' '}
          {acumulado.mesesAvaliados === 1
            ? 'da única competência avaliada'
            : `das ${acumulado.mesesAvaliados} competências avaliadas`}{' '}
          a soma dos seus salários passou do teto do INSS, e não há nada que dê para pedir de
          volta hoje. A conta abaixo diz por quê, linha por linha.
        </p>
      )}

      {/* ---- O desconto que continua acontecendo. Só aqui existe carta ao RH. ---- */}
      {caso === 'ativa' && sangria.tipo === 'ativa' && (
        <>
          <p className="text-base">
            No último mês do seu extrato ({sangria.competencia}), a soma dos seus vínculos passou
            do teto do INSS e você pagou a mais:
          </p>
          <p className="text-2xl">
            <Dinheiro centavos={sangria.centavos} natureza="estimado" elegibilidade="naoSeAplica" />
          </p>
          {competencia && (
            <p className="text-sm text-neutral-800">
              A parte do salário que passou do teto nesse mês é{' '}
              <Dinheiro
                centavos={competencia.baseExcedenteCentavos}
                natureza="exato"
                elegibilidade="naoSeAplica"
              />{' '}
              — essa conta é exata. Só o valor em dinheiro é estimativa, porque o extrato informa
              quanto você ganhou, não quanto cada fonte descontou.
            </p>
          )}
          {sangria.defasado && (
            <p className="text-sm text-neutral-800">
              Atenção: seu extrato vai até {sangria.competencia}. Se você mudou de escola depois
              disso, confira antes de usar este número.
            </p>
          )}

          <Divisor />

          <div className="flex flex-col gap-3">
            <h3 className="text-lg font-semibold">Como parar o desconto</h3>
            <p className="text-base">
              Isso se repete todo mês enquanto a situação for a mesma. Para interromper{' '}
              <strong>a partir do próximo salário</strong>, entregue uma declaração de múltiplos
              vínculos à escola que desconta por último.{' '}
              <strong>
                Essa declaração não devolve o que já foi descontado — ela só vale para os
                próximos meses.
              </strong>
            </p>
            <div className="flex flex-col gap-1">
              <button
                type="button"
                disabled
                className="self-start rounded-md bg-neutral-300 px-4 py-2 text-base font-medium text-neutral-700"
              >
                Gerar declaração para o RH
              </button>
              <span className="text-sm text-neutral-800">
                A declaração para o RH é o próximo passo do projeto e ainda não está pronta.
              </span>
            </div>
          </div>
        </>
      )}

      {/* ---- O dinheiro que já foi descontado ---- */}
      {temPedido && (
        <>
          {caso === 'ativa' && <Divisor />}

          <div className="flex flex-col gap-3">
            {caso === 'ativa' && (
              <h3 className="text-lg font-semibold">Pedir de volta o que já pagou</h3>
            )}

            <p className="text-base">
              {caso === 'ativa'
                ? `Além do mês em curso, em ${meses(acumulado.mesesAPedir)} do seu extrato duas fontes pagadoras já descontaram INSS sem saber uma da outra e a soma passou do teto. O que foi descontado a mais dá para pedir de volta à Receita Federal.`
                : 'Nesses meses duas fontes pagadoras descontaram INSS sem saber uma da outra, e a soma passou do teto. O que foi descontado a mais dá para pedir de volta à Receita Federal.'}
            </p>

            <p className="text-2xl">
              <Dinheiro
                centavos={acumulado.totalAPedirCentavos}
                natureza="estimado"
                elegibilidade="noPrazo"
              />
            </p>

            {/* O valor anda junto do mês: um mês que vence em 50 dias e vale R$ 8,04 é uma
                decisão diferente de um que vale R$ 400, e a lista de competências sozinha
                não deixava o professor tomar essa decisão. */}
            <ul
              className="flex flex-wrap gap-2"
              aria-label="Meses com valor a pedir e o valor de cada um"
            >
              {acumulado.aPedir.map((parcela) => (
                <li
                  key={parcela.competencia}
                  className={`flex flex-col rounded border px-2 py-1 ${
                    parcela.urgente
                      ? 'border-amber-700 bg-amber-50 text-amber-950'
                      : 'border-neutral-500'
                  }`}
                >
                  <span className="text-sm tabular-nums">{parcela.competencia}</span>
                  {/* Passa pelo `Dinheiro` como todo valor da tela: a ficha fica mais alta
                      por causa do rótulo, e é esse o preço da §9 — nunca um número sozinho. */}
                  <Dinheiro
                    centavos={parcela.centavos}
                    natureza="estimado"
                    elegibilidade="noPrazo"
                  />
                </li>
              ))}
            </ul>

            {/* Antes esta linha dizia "1 mês prescreve em até 90 dias", que não diz **qual**
                mês nem **quando** — o professor não tinha o que anotar na agenda. O prazo é a
                única coisa nesta tela que expira, então ele sai com nome e data. */}
            {acumulado.mesesUrgentes > 0 && acumulado.prazoMaisCurto && (
              <p className="border-l-4 border-amber-700 bg-amber-50 px-3 py-2 text-base text-amber-950">
                <strong>{acumulado.prazoMaisCurto.competencia}</strong> vence em{' '}
                <strong>{dataLegivel(acumulado.prazoMaisCurto.prescreveEm)}</strong>
                {acumulado.prazoMaisCurto.diasRestantes === 0
                  ? ' — hoje é o último dia.'
                  : `, daqui a ${acumulado.prazoMaisCurto.diasRestantes} dias.`}{' '}
                Depois dessa data o valor desse mês não pode mais ser pedido.
                {acumulado.mesesUrgentes > 1 &&
                  ` Outros ${acumulado.mesesUrgentes - 1} meses vencem logo em seguida.`}
              </p>
            )}

            <button
              type="button"
              onClick={onVerMesesNoPrazo}
              className="no-print self-start rounded-md bg-neutral-900 px-4 py-2 text-base font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              {realce
                ? 'Mostrar todos os meses de novo'
                : `Ver ${acumulado.mesesAPedir === 1 ? 'esse mês' : `esses ${acumulado.mesesAPedir} meses`} no mapa`}
            </button>
          </div>
        </>
      )}

      {/* ---- A conta: de onde saem os números acima ---- */}
      {acumulado.mesesAcimaDoTeto > 0 && (
        <>
          <Divisor />
          <Conta acumulado={acumulado} />
        </>
      )}

      {/* ---- Por que o RH não resolve isto ---- */}
      {temPedido && caso !== 'ativa' && (
        <>
          <Divisor />
          <div className="flex flex-col gap-3">
            <h3 className="text-lg font-semibold">Por que isso não se resolve com o RH</h3>
            <p className="text-base">
              {sangria.tipo === 'recente'
                ? `No último mês do seu extrato (${sangria.competencia}) a soma dos seus vínculos ficou abaixo do teto, então não há desconto a mais em curso para interromper hoje.`
                : 'Nos últimos 12 meses do seu extrato não houve desconto a mais, então não há nada em curso para interromper hoje.'}{' '}
              A declaração de múltiplos vínculos só vale daqui para a frente — ela não devolveria
              nada do que já foi descontado.{' '}
              <strong>
                O que você tem é passado, e passado se pede de volta na Receita Federal.
              </strong>
            </p>
          </div>
        </>
      )}

      {/* ---- O rito, que é diferente do da declaração ---- */}
      {temPedido && (
        <>
          <Divisor />
          <div className="flex flex-col gap-3">
            <h3 className="text-lg font-semibold">Como se pede</h3>
            <p className="text-base">
              É pedido de restituição no <strong>PER/DCOMP Web</strong> da Receita Federal, pelo
              e-CAC. São{' '}
              <strong>
                {acumulado.mesesAPedir === 1
                  ? '1 pedido'
                  : `${acumulado.mesesAPedir} pedidos separados, um por mês`}
              </strong>
              {acumulado.mesesAPedir > 1 ? ' — a Receita indefere pedido agrupado pelo total' : ''}
              . Confira cada valor contra o seu extrato antes de abrir: um pedido malfeito é
              negado e consome o prazo.
            </p>
            <p className="text-sm text-neutral-800">
              <strong>Os valores em reais são estimativa.</strong> O extrato informa quanto você
              ganhou, não quanto cada fonte descontou. A parte do salário que passou do teto,
              essa sim, é conta exata — ela aparece mês a mês na tabela abaixo.
            </p>
          </div>
        </>
      )}

      {acumulado.competenciasDivergentes.length > 0 && (
        <div className="rounded-md bg-neutral-100 px-3 py-2 text-base">
          <p>
            <strong>Meses a reconferir</strong> — você disse que a nossa leitura destes meses não
            bate com o seu extrato, então eles ficaram fora do total:
          </p>
          <p className="mt-1">{acumulado.competenciasDivergentes.join(', ')}</p>
        </div>
      )}

      {acumulado.mesesAvaliados > 0 && (
        <PorQueOPeriodo mesesAvaliados={acumulado.mesesAvaliados} aberto={aberto} />
      )}
    </section>
  );
}
