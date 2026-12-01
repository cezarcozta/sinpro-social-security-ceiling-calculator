import { describe, expect, it } from 'vitest';
import { agruparAvisos, avisosExibiveis, FRASES, textoDeAlerta } from './avisos';
import type { ParseResult, Vinculo } from '@/lib/cnis';
import type { AvisoTeto, ResultadoTeto } from '@/lib/teto';

const TETO_VAZIO: ResultadoTeto = {
  dataReferencia: '2026-11-19',
  competencias: [],
  ignoradasSemTabela: [],
  achados: [],
  avisos: [],
  resumo: {
    mesesComMultiplosVinculos: 0,
    mesesAcimaDoTeto: 0,
    totalAPedirCentavos: 0,
    totalPrescritoCentavos: 0,
  },
};

const PARSE_VAZIO: ParseResult = { extrato: { filiado: {}, vinculos: [], legenda: [] }, warnings: [] };

/** Um aviso de gravidade média, do motor, para contrastar com os de gravidade alta. */
const TETO_COM_AVISO_MEDIA: ResultadoTeto = {
  ...TETO_VAZIO,
  avisos: [
    {
      codigo: 'ALIQUOTA_DIVERGENTE',
      competencia: '09/2026',
      detalhe: 'alíquota 7,5% não bate',
    },
  ],
};

const vinculo = (seq: number, indicadores?: string[]): Vinculo => ({
  seq,
  tipoFiliado: 'Empregado',
  natureza: 'CLT',
  remuneracoes: [],
  ...(indicadores ? { indicadores } : {}),
});

describe('avisosExibiveis', () => {
  it('tem frase própria para todos os códigos conhecidos', () => {
    const entradas = Object.entries(FRASES);
    expect(entradas.length).toBe(16);
    for (const [codigo, { frase }] of entradas) {
      expect(frase.length).toBeGreaterThan(20);
      expect(frase).not.toContain(codigo);
    }
    const frases = entradas.map(([, v]) => v.frase);
    expect(new Set(frases).size).toBe(frases.length);
  });

  it('ordena gravidade alta antes de media, qualquer que seja a ordem de entrada', () => {
    const parse: ParseResult = {
      ...PARSE_VAZIO,
      warnings: [
        { codigo: 'CELULA_ORFA', pagina: 2, detalhe: 'celula solta' },
        { codigo: 'BLOCO_PULADO', pagina: 3, detalhe: '4 competencias' },
      ],
    };
    expect(avisosExibiveis(parse, TETO_VAZIO).map((a) => a.codigo)).toEqual([
      'BLOCO_PULADO',
      'CELULA_ORFA',
    ]);
  });

  it('código desconhecido vira frase genérica, com o código visível e gravidade alta', () => {
    const teto: ResultadoTeto = {
      ...TETO_VAZIO,
      avisos: [{ codigo: 'FUTURO_X', competencia: '01/2026', detalhe: 'd' } as unknown as AvisoTeto],
    };
    const [aviso] = avisosExibiveis(PARSE_VAZIO, teto);
    expect(aviso.codigo).toBe('FUTURO_X');
    expect(aviso.frase).toMatch(/não entendemos/i);
    expect(aviso.gravidade).toBe('alta');
    expect(aviso.origem).toBe('motor');
  });

  it('dá um aviso por indicador do INSS, agrupando os vínculos de cada um', () => {
    const parse: ParseResult = {
      extrato: {
        filiado: {},
        legenda: [],
        vinculos: [vinculo(1, ['PREM-EXT']), vinculo(2, ['IREM-INDPEND', 'PREM-EXT']), vinculo(3)],
      },
      warnings: [],
    };
    const doInss = avisosExibiveis(parse, TETO_VAZIO).filter((a) => a.origem === 'inss');
    expect(doInss.map((a) => a.codigo).sort()).toEqual(['IREM-INDPEND', 'PREM-EXT']);
    expect(doInss.find((a) => a.codigo === 'PREM-EXT')!.detalhe).toBe('vínculos 1 e 2');
    expect(doInss.every((a) => a.gravidade === 'media')).toBe(true);
  });

  it('sem legenda no extrato, o aviso do INSS sai com o código cru para conferir', () => {
    const parse: ParseResult = {
      extrato: { filiado: {}, legenda: [], vinculos: [vinculo(1, ['PREM-EXT'])] },
      warnings: [],
    };
    expect(avisosExibiveis(parse, TETO_VAZIO).find((a) => a.codigo === 'PREM-EXT')!.conhecido).toBe(
      false,
    );
  });

  it('com legenda, o aviso usa a descrição que o próprio INSS escreveu', () => {
    const parse: ParseResult = {
      extrato: {
        filiado: {},
        legenda: [{ codigo: 'PREM-EXT', descricao: 'Remuneração extemporânea' }],
        vinculos: [vinculo(1, ['PREM-EXT'])],
      },
      warnings: [],
    };
    const aviso = avisosExibiveis(parse, TETO_VAZIO).find((a) => a.codigo === 'PREM-EXT')!;
    expect(aviso.frase).toContain('Remuneração extemporânea');
    expect(aviso.conhecido).toBe(true);
  });

  it('não chama de pendência o regime de recolhimento que o motor consome', () => {
    const parse: ParseResult = {
      extrato: { filiado: {}, legenda: [], vinculos: [vinculo(1, ['IREC-MEI', 'IREC-LC123'])] },
      warnings: [],
    };
    expect(avisosExibiveis(parse, TETO_VAZIO).filter((a) => a.origem === 'inss')).toEqual([]);
  });

  it('diz a competência do aviso do motor e a página do aviso do parser', () => {
    const parse: ParseResult = {
      ...PARSE_VAZIO,
      warnings: [{ codigo: 'CABECALHO_REAPROVEITADO', pagina: 7, seq: 4, detalhe: 'x' }],
    };
    const teto: ResultadoTeto = {
      ...TETO_VAZIO,
      avisos: [{ codigo: 'BASE_AUSENTE', competencia: '03/2025', detalhe: 'y' }],
    };
    const avisos = avisosExibiveis(parse, teto);
    expect(avisos.find((a) => a.codigo === 'BASE_AUSENTE')!.contexto).toBe('competência 03/2025');
    expect(avisos.find((a) => a.codigo === 'CABECALHO_REAPROVEITADO')!.contexto).toBe(
      'página 7, vínculo 4',
    );
  });

  it('recolhe indicador de competência, não só de vínculo', () => {
    const parse: ParseResult = {
      extrato: {
        filiado: {},
        legenda: [],
        vinculos: [
          {
            seq: 1,
            tipoFiliado: 'Empregado',
            natureza: 'CLT',
            remuneracoes: [
              { competencia: '09/2026', valorCentavos: 700000, indicadores: ['PREM-EXT'] },
            ],
          },
        ],
      },
      warnings: [],
    };
    const [aviso] = avisosExibiveis(parse, TETO_VAZIO);
    expect(aviso.origem).toBe('inss');
    expect(aviso.codigo).toBe('PREM-EXT');
    // O `detalhe` é só onde aconteceu: o código vive em `codigo`, e a tela o imprime
    // quando não sabe descrevê-lo.
    expect(aviso.detalhe).toBe('09/2026');
  });

  it('extrato sem aviso nenhum devolve lista vazia', () => {
    expect(avisosExibiveis(PARSE_VAZIO, TETO_VAZIO)).toEqual([]);
  });
});

describe('avisosExibiveis — correções da revisão final', () => {
  it('marca o aviso desconhecido como não reconhecido, para a tela mostrar o código', () => {
    const teto: ResultadoTeto = {
      ...TETO_VAZIO,
      avisos: [{ codigo: 'FUTURO_X', competencia: '01/2026', detalhe: 'd' } as unknown as AvisoTeto],
    };
    expect(avisosExibiveis(PARSE_VAZIO, teto)[0].conhecido).toBe(false);
    const conhecido: ResultadoTeto = {
      ...TETO_VAZIO,
      avisos: [{ codigo: 'BASE_AUSENTE', competencia: '01/2026', detalhe: 'd' }],
    };
    expect(avisosExibiveis(PARSE_VAZIO, conhecido)[0].conhecido).toBe(true);
  });

  it('avisa quando a data do aparelho está fora do período das tabelas de teto', () => {
    const adiantado = avisosExibiveis(PARSE_VAZIO, { ...TETO_VAZIO, dataReferencia: '2099-01-01' });
    expect(adiantado[0].codigo).toBe('DATA_SUSPEITA');
    expect(adiantado[0].frase).toMatch(/data do seu (aparelho|dispositivo)/i);
    expect(adiantado[0].gravidade).toBe('alta');

    const atrasado = avisosExibiveis(PARSE_VAZIO, { ...TETO_VAZIO, dataReferencia: '2015-06-01' });
    expect(atrasado[0].codigo).toBe('DATA_SUSPEITA');
  });

  it('data dentro do período coberto não gera aviso', () => {
    expect(avisosExibiveis(PARSE_VAZIO, { ...TETO_VAZIO, dataReferencia: '2026-11-19' })).toEqual(
      [],
    );
  });
});

/** Quatro `LAYOUT_DESCONHECIDO` como o extrato grande produz: um por vínculo quebrado. */
const QUATRO_LAYOUTS: ParseResult = {
  ...PARSE_VAZIO,
  warnings: [1, 4, 12, 15].map((seq) => ({
    codigo: 'LAYOUT_DESCONHECIDO' as const,
    pagina: seq + 1,
    seq,
    detalhe: `tipo de filiado não reconhecido no vínculo ${seq}`,
  })),
};

describe('agruparAvisos', () => {
  it('quatro avisos do mesmo código viram um item com quatro ocorrências', () => {
    const agrupados = agruparAvisos(avisosExibiveis(QUATRO_LAYOUTS, TETO_VAZIO));
    expect(agrupados).toHaveLength(1);
    expect(agrupados[0].quantidade).toBe(4);
    expect(agrupados[0].ocorrencias).toHaveLength(4);
    expect(agrupados[0].ocorrencias[0]).toMatch(/página 2, vínculo 1/);
  });

  it('agrupa por origem e código, não só por código', () => {
    const parse: ParseResult = {
      ...PARSE_VAZIO,
      warnings: [{ codigo: 'COMPETENCIA_DUPLICADA', pagina: 2, seq: 1, detalhe: '08/2024' }],
    };
    const teto: ResultadoTeto = {
      ...TETO_VAZIO,
      avisos: [{ codigo: 'DUPLICADA_DESCARTADA', competencia: '08/2024', detalhe: 'segunda linha' }],
    };
    expect(agruparAvisos(avisosExibiveis(parse, teto))).toHaveLength(2);
  });

  it('mantém gravidade alta antes de media', () => {
    const gravidades = agruparAvisos(avisosExibiveis(QUATRO_LAYOUTS, TETO_COM_AVISO_MEDIA)).map(
      (a) => a.gravidade,
    );
    expect(gravidades).toEqual(['alta', 'media']);
  });

  it('não perde nenhum aviso: a soma das quantidades é o total de entrada', () => {
    const avisos = avisosExibiveis(QUATRO_LAYOUTS, TETO_COM_AVISO_MEDIA);
    expect(agruparAvisos(avisos).reduce((s, a) => s + a.quantidade, 0)).toBe(avisos.length);
  });

  it('aviso único vira grupo de quantidade 1, com a ocorrência preservada', () => {
    const [grupo] = agruparAvisos(avisosExibiveis(PARSE_VAZIO, TETO_COM_AVISO_MEDIA));
    expect(grupo.quantidade).toBe(1);
    expect(grupo.ocorrencias).toEqual(['competência 09/2026 — alíquota 7,5% não bate']);
  });
});

describe('textoDeAlerta', () => {
  it('sem aviso de gravidade alta, não há linha no topo', () => {
    expect(textoDeAlerta(agruparAvisos(avisosExibiveis(PARSE_VAZIO, TETO_COM_AVISO_MEDIA)))).toBeUndefined();
  });

  it('conta as ocorrências de gravidade alta, não os grupos', () => {
    const comBlocoPulado: ParseResult = {
      ...QUATRO_LAYOUTS,
      warnings: [
        ...QUATRO_LAYOUTS.warnings,
        { codigo: 'BLOCO_PULADO', pagina: 6, detalhe: '2 competências' },
      ],
    };
    expect(textoDeAlerta(agruparAvisos(avisosExibiveis(comBlocoPulado, TETO_VAZIO)))).toMatch(/5/);
  });

  it('não fala de vínculo quando o aviso de gravidade alta é a data do aparelho', () => {
    const texto = textoDeAlerta(
      agruparAvisos(avisosExibiveis(PARSE_VAZIO, { ...TETO_VAZIO, dataReferencia: '2015-03-01' })),
    );
    expect(texto).not.toMatch(/vínculo/i);
  });

  // A data torta do aparelho é o único caso em que os números do topo saem errados: tudo pode
  // aparecer prescrito, e o professor conclui que não tem nada a pedir. Dizer "não entrou na
  // conta" ali é a frase mais branda para o pior caso.
  it('a data do aparelho ganha frase própria, sobre os prazos', () => {
    const texto = textoDeAlerta(
      agruparAvisos(avisosExibiveis(PARSE_VAZIO, { ...TETO_VAZIO, dataReferencia: '2015-03-01' })),
    );
    expect(texto).toMatch(/data do seu aparelho/i);
    expect(texto).toMatch(/prazo/i);
    expect(texto).not.toMatch(/entrado na conta/i);
  });

  it('com data torta e dado perdido junto, a data lidera', () => {
    const parse: ParseResult = {
      ...PARSE_VAZIO,
      warnings: [{ codigo: 'BLOCO_PULADO', pagina: 6, detalhe: '2 competências' }],
    };
    const texto = textoDeAlerta(
      agruparAvisos(avisosExibiveis(parse, { ...TETO_VAZIO, dataReferencia: '2015-03-01' })),
    );
    expect(texto).toMatch(/data do seu aparelho/i);
  });

  it('um aviso só fala no singular', () => {
    const parse: ParseResult = {
      ...PARSE_VAZIO,
      warnings: [{ codigo: 'BLOCO_PULADO', pagina: 6, detalhe: '2 competências' }],
    };
    expect(textoDeAlerta(agruparAvisos(avisosExibiveis(parse, TETO_VAZIO)))).toMatch(/^1 ponto /);
  });
});

describe('NATUREZA_INDEFINIDA', () => {
  it('é gravidade media: nada se perdeu, o vínculo é que não tem mês', () => {
    expect(FRASES.NATUREZA_INDEFINIDA.gravidade).toBe('media');
  });

  it('a frase não afirma que valores ficaram fora da conta', () => {
    expect(FRASES.NATUREZA_INDEFINIDA.frase).not.toMatch(/entrou na conta/i);
  });
});
