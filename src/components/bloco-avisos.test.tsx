// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { AcordeaoAvisos, AlertaDeAvisos } from './bloco-avisos';
import { avisosExibiveis, type AvisoExibivel } from '@/lib/apresentacao/avisos';
import type { ParseResult } from '@/lib/cnis';
import type { ResultadoTeto } from '@/lib/teto';
import { PARSE_GATILHOS, RESULTADO_GATILHOS, RESULTADO_VAZIO } from '@/lib/apresentacao/__fixtures__/gatilhos';

afterEach(cleanup);

const PARSE_VAZIO: ParseResult = {
  extrato: { filiado: {}, vinculos: [], legenda: [] },
  warnings: [],
};

/** Os avisos da fixture de gatilhos: dois do parser, um do motor, dois de indicador do INSS. */
const AVISOS_GATILHOS = avisosExibiveis(PARSE_GATILHOS, RESULTADO_GATILHOS);

/** Os quatro `LAYOUT_DESCONHECIDO` do extrato grande: um por vínculo quebrado. */
const QUATRO_LAYOUTS = avisosExibiveis(
  {
    ...PARSE_VAZIO,
    warnings: [1, 4, 12, 15].map((seq) => ({
      codigo: 'LAYOUT_DESCONHECIDO' as const,
      pagina: seq + 1,
      seq,
      detalhe: `tipo de filiado não reconhecido no vínculo ${seq}`,
    })),
  },
  RESULTADO_VAZIO,
);

const UM_MEDIA = avisosExibiveis(PARSE_VAZIO, {
  ...RESULTADO_VAZIO,
  avisos: [{ codigo: 'ALIQUOTA_DIVERGENTE', competencia: '09/2026', detalhe: 'alíquota 7,5%' }],
});

const UM_FUTURO = avisosExibiveis(PARSE_VAZIO, {
  ...RESULTADO_VAZIO,
  avisos: [
    { codigo: 'FUTURO_X', competencia: '01/2026', detalhe: 'código novo' },
  ] as unknown as ResultadoTeto['avisos'],
});

const montarBloco = ({ avisos, aberto = false }: { avisos: AvisoExibivel[]; aberto?: boolean }) =>
  render(<AcordeaoAvisos avisos={avisos} id="avisos" aberto={aberto} />);

describe('AlertaDeAvisos', () => {
  it('é role=alert, leva ao acordeão e diz o tamanho do estrago', () => {
    render(<AlertaDeAvisos avisos={QUATRO_LAYOUTS} idDoAcordeao="avisos" />);
    const alerta = screen.getByRole('alert');
    expect(alerta.textContent).toMatch(/4/);
    expect(alerta.querySelector('a')!.getAttribute('href')).toBe('#avisos');
  });

  it('sem aviso de gravidade alta, não existe', () => {
    render(<AlertaDeAvisos avisos={UM_MEDIA} idDoAcordeao="avisos" />);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('sem aviso nenhum, não existe', () => {
    render(<AlertaDeAvisos avisos={[]} idDoAcordeao="avisos" />);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('AcordeaoAvisos', () => {
  it('nasce fechado, com a contagem no cabeçalho', () => {
    montarBloco({ avisos: AVISOS_GATILHOS });
    expect((screen.getByRole('group') as HTMLDetailsElement).open).toBe(false);
    expect(screen.getByText(/Avisos/).textContent).toContain(`${AVISOS_GATILHOS.length} avisos`);
  });

  it('avisos iguais viram um item, com a lista das ocorrências', () => {
    montarBloco({ avisos: QUATRO_LAYOUTS });
    fireEvent.click(screen.getByText(/Avisos/));
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByText(/4 vezes/)).toBeTruthy();
    expect(screen.getByText(/vínculo 1\b/)).toBeTruthy();
    expect(screen.getByText(/vínculo 15/)).toBeTruthy();
  });

  it('nada é suprimido: a contagem do cabeçalho é o total de avisos, não de grupos', () => {
    montarBloco({ avisos: QUATRO_LAYOUTS });
    expect(screen.getByText(/Avisos/).textContent).toMatch(/4/);
  });

  it('a gravidade fica visível em cada item', () => {
    montarBloco({ avisos: AVISOS_GATILHOS });
    const gravidades = screen.getAllByRole('listitem').map((li) => li.getAttribute('data-gravidade'));
    expect(gravidades).toContain('alta');
    expect(gravidades).toContain('media');
    // alta antes de media, como `avisosExibiveis` ordena
    expect(gravidades).toEqual([...gravidades].sort());
  });

  it('código desconhecido continua aparecendo cru', () => {
    montarBloco({ avisos: UM_FUTURO });
    expect(screen.getByText(/código FUTURO_X/)).toBeTruthy();
  });

  it('código conhecido não polui a tela com a sigla', () => {
    montarBloco({ avisos: AVISOS_GATILHOS });
    expect(document.body.textContent).not.toContain('BASE_AUSENTE');
  });

  it('`aberto` abre o acordeão, para conferir e imprimir', () => {
    montarBloco({ avisos: AVISOS_GATILHOS, aberto: true });
    expect((screen.getByRole('group') as HTMLDetailsElement).open).toBe(true);
  });

  it('sem aviso nenhum, não há acordeão', () => {
    montarBloco({ avisos: [] });
    expect(screen.queryByText(/Avisos/)).toBeNull();
  });

  it('não é role=alert: o alerta vivo da página é a linha do topo', () => {
    montarBloco({ avisos: AVISOS_GATILHOS });
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
