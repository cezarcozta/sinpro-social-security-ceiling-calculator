'use client';

import { useRef, useState } from 'react';
import type { ParseResult } from '@/lib/cnis';
import type { ResultadoTeto } from '@/lib/teto';
import { agruparAvisos, avisosExibiveis, textoDeAlerta } from '@/lib/apresentacao/avisos';
import { fontesPorCompetencia } from '@/lib/apresentacao/fontes';
import { indicadoresExibiveis } from '@/lib/apresentacao/indicadores';
import { anoInicial, montarMapa } from '@/lib/apresentacao/mapa';
import { derivarVeredito, type Marca, type Marcas } from '@/lib/apresentacao/veredito';
import { Acoes } from './acoes';
import { AcordeaoAvisos, AlertaDeAvisos } from './bloco-avisos';
import { BlocoIndicadores } from './bloco-indicadores';
import { BlocoMei } from './bloco-mei';
import { ExtratoLido } from './extrato-lido';
import { Funil } from './funil';
import { Hoje } from './hoje';
import { MapaTeto } from './mapa-teto';
import { MesesNaoAvaliados } from './meses-nao-avaliados';
import { Rodape } from './rodape';
import { TabelaAno } from './tabela-ano';

/**
 * A página do resultado: **uma só**, na ordem da §6.1 do design.
 *
 * Antes eram duas telas, e o botão "Ver mês a mês e conferir" era o defeito: o professor
 * subia o extrato, lia "16 meses acima do teto" e não tinha como saber **quais**, porque a
 * resposta estava atrás daquele clique. O botão não existe mais.
 *
 * **Sem rota e sem storage**, de propósito: levar o `ResultadoTeto` por navegação exigiria
 * `sessionStorage` — PII fora da memória volátil, contra a garantia que fez o professor subir
 * o arquivo. Refresh volta ao início, como o extrato.
 *
 * A ordem das seções é requisito, e cada uma leva `data-secao` para que um teste a fixe: o
 * acordeão de avisos e a lista de meses não avaliados não têm título que sirva de âncora.
 */
export function TelaDoResultado({
  parse,
  teto,
  onOutroExtrato,
}: {
  parse: ParseResult;
  teto: ResultadoTeto;
  /** Descarta o extrato lido e volta ao upload. Ver o comentário do botão. */
  onOutroExtrato: () => void;
}) {
  const [marcas, setMarcas] = useState<Marcas>({});
  const [anoSelecionado, setAnoSelecionado] = useState<number | undefined>(() =>
    anoInicial(montarMapa(teto, {})),
  );
  const [competenciaAberta, setCompetenciaAberta] = useState<string | undefined>(undefined);
  const [realce, setRealce] = useState(false);
  // Abrir tudo serve a duas coisas: conferir vários anos seguidos sem clicar em cada um, e
  // imprimir. Forçar `<details>` aberto só pela folha de impressão não é confiável entre
  // navegadores, então o controle é explícito — e o papel traz tudo (§6.5).
  const [todosAbertos, setTodosAbertos] = useState(false);
  // O mapa pode estar abaixo de dois cartões de altura cheia, sobretudo no celular: sem a
  // rolagem, apertar o botão principal parecia não fazer nada (§6.5).
  const mapa = useRef<HTMLDivElement>(null);

  const linhas = montarMapa(teto, marcas);
  const textoDoAlerta = textoDeAlerta(agruparAvisos(avisosExibiveis(parse, teto)));
  const fontes = fontesPorCompetencia(parse.extrato);
  const avisos = avisosExibiveis(parse, teto);
  const { informativos } = indicadoresExibiveis(parse.extrato);
  const { sangria, acumulado } = derivarVeredito(teto, marcas);
  const mei = teto.achados.find((a) => a.tipo === 'MEI_DAS_INDEVIDO');

  const mesDaSangria =
    sangria.tipo === 'nenhuma' || sangria.tipo === 'nadaAvaliado' ? undefined : sangria.competencia;
  const competenciaDaSangria = teto.competencias.find((c) => c.competencia === mesDaSangria);

  const marcar = (competencia: string, marca: Marca) =>
    setMarcas((atuais) => ({ ...atuais, [competencia]: marca }));

  /** Clicar numa célula do mapa faz duas coisas: troca o ano e abre aquele mês na tabela. */
  const selecionar = (competencia: string) => {
    setAnoSelecionado(Number(competencia.split('/')[1]));
    setCompetenciaAberta((atual) => (atual === competencia ? undefined : competencia));
  };

  const anosNaTabela = todosAbertos
    ? linhas
    : linhas.filter((l) => l.ano === anoSelecionado);

  return (
    <div className="flex flex-col gap-6">
      {/* A ressalva vem antes do número, como a §9 exige — numa linha, não numa parede. */}
      {/* A seção só existe quando a linha existe: invólucro vazio deixaria um vão no topo e
          faria o teste de ordem passar sobre uma seção que o professor não vê. */}
      {textoDoAlerta !== undefined && (
        <div data-secao="alerta">
          <AlertaDeAvisos avisos={avisos} idDoAcordeao="avisos" />
        </div>
      )}

      <div data-secao="hoje">
        <Hoje sangria={sangria} acumulado={acumulado} competencia={competenciaDaSangria} />
      </div>

      {/* Entre o veredito e as ações: a manchete dá o número, o funil diz de onde ele veio,
          e só então a página pede uma decisão. */}
      {acumulado.mesesAcimaDoTeto > 0 && (
        <div data-secao="funil">
          <Funil acumulado={acumulado} />
        </div>
      )}

      <div data-secao="acoes">
        <Acoes
          acumulado={acumulado}
          podeGerarDeclaracao={sangria.tipo === 'ativa'}
          realce={realce}
          onVerMesesNoPrazo={() => {
            setRealce((ligado) => !ligado);
            mapa.current?.scrollIntoView({ block: 'start' });
          }}
        />
      </div>

      {linhas.length > 0 && (
        <div data-secao="mapa" ref={mapa} className="flex flex-col gap-3">
          <MapaTeto
            linhas={linhas}
            anoSelecionado={anoSelecionado}
            competenciaAberta={competenciaAberta}
            realce={realce}
            onSelecionar={selecionar}
          />
          {/* Não é só "abrir os anos": o botão comanda os avisos, os meses não avaliados e os
              indicadores, e é o único caminho de um clique para "o papel traz tudo". Num
              extrato de um ano só ele continua fazendo sentido. */}
          {(linhas.length > 1 ||
            avisos.length > 0 ||
            teto.ignoradasSemTabela.length > 0 ||
            informativos.length > 0) && (
            <button
              type="button"
              onClick={() => setTodosAbertos((aberto) => !aberto)}
              className="no-print self-start rounded-md border border-neutral-500 px-3 py-1 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              {todosAbertos ? 'Fechar os anos' : 'Abrir todos os anos (para conferir ou imprimir)'}
            </button>
          )}
        </div>
      )}

      {anosNaTabela.length > 0 && (
        <div data-secao="ano" className="flex flex-col gap-6">
          {anosNaTabela.map((linha) => (
            <TabelaAno
              key={linha.ano}
              linha={linha}
              fontes={fontes}
              marcas={marcas}
              competenciaAberta={competenciaAberta}
              onAbrir={selecionar}
              onMarcar={marcar}
            />
          ))}
        </div>
      )}

      {teto.ignoradasSemTabela.length > 0 && (
        <div data-secao="nao-avaliados">
          <MesesNaoAvaliados competencias={teto.ignoradasSemTabela} aberto={todosAbertos} />
        </div>
      )}

      {mei && (
        <div data-secao="mei">
          <BlocoMei achado={mei} />
        </div>
      )}

      {informativos.length > 0 && (
        <div data-secao="indicadores">
          <BlocoIndicadores indicadores={informativos} aberto={todosAbertos} />
        </div>
      )}

      {avisos.length > 0 && (
        <div data-secao="avisos">
          <AcordeaoAvisos avisos={avisos} id="avisos" aberto={todosAbertos} />
        </div>
      )}

      {/* Depois dos avisos e antes do rodapé: quem chegou até aqui está conferindo, e é
          aqui que ele descobre se subiu o extrato certo. */}
      <div data-secao="extrato-lido">
        <ExtratoLido extrato={parse.extrato} aberto={todosAbertos} />
      </div>

      <div data-secao="rodape" className="flex flex-col gap-4">
        <Rodape />

        {/*
          Quem sobe o PDF errado — extrato do cônjuge, extrato antigo — não tinha saída: a
          dropzone desaparece no estado de resultado, e recarregar a página não é óbvio para o
          público desta ferramenta. Pior: o extrato lido, com nome, CPF e NIT, continuava em
          memória sem forma de descartar pela interface, numa tela cujo argumento central é
          controle do próprio dado.
        */}
        <button
          type="button"
          onClick={onOutroExtrato}
          className="no-print self-start text-base underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
        >
          Descartar e ler outro extrato
        </button>
      </div>
    </div>
  );
}
