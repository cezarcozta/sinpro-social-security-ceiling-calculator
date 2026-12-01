# Ciclo da tela: a página única do resultado — plano de implementação

> **Para quem executa:** SUB-SKILL OBRIGATÓRIA: use `superpowers:subagent-driven-development`
> (recomendada) ou `superpowers:executing-plans` para implementar tarefa por tarefa. Os passos
> usam caixa (`- [ ]`) para acompanhamento.

**Objetivo:** substituir as duas telas do resultado por uma página única que responde "quais
meses passaram do teto" sem clique e "de onde veio o excesso" em um clique.

**Arquitetura:** o mapa anos × 13 colunas (visão geral) por cima, a tabela do ano com o mês
expandido (detalhe) por baixo, numa página só. Os dados de cada bloco são derivados em módulos
puros de `src/lib/apresentacao/` e os componentes só desenham — o padrão que o repositório já
usa (`anos.ts`/`conferencia.tsx`, `veredito.ts`/`veredito.tsx`). `veredito.tsx` e
`conferencia.tsx` se dissolvem em componentes por seção; o estado (marcas, ano selecionado, mês
aberto, realce) sobe para a página.

**Stack:** Next.js (App Router), React, TypeScript, Tailwind, vitest + @testing-library/react.
Nenhuma dependência nova.

**Spec:** `docs/superpowers/specs/2026-12-01-tela-resultado-design.md` — este plano implementa a
**fase 2** da §7 (a fase 1, o parser, foi mesclada nos PRs #8 e #9). Quem executa lê as duas.

## Restrições globais

- **Client-side.** Nada sai do navegador; nenhuma dependência nova de rede.
- **Dinheiro é centavos inteiros** e só sai pelo componente `Dinheiro`
  (`@/components/dinheiro`), que exige `natureza` e `elegibilidade`. `eslint.config.mjs`
  proíbe importar `@/lib/apresentacao/dinheiro` em qualquer outro arquivo.
- **Nunca um número sozinho** (§9 da spec da F2): todo valor em dinheiro tem rótulo de natureza
  colado. `ponta-a-ponta.test.tsx` cobra isso varrendo `span.whitespace-nowrap`.
- **O portão de conferência continua por mês.** A marcação por competência não pode
  desaparecer: a F4 depende dela.
- **Cor nunca é o único portador.** Toda célula e toda linha com significado levam glifo e
  `aria-label`/texto.
- **Nada de aviso é suprimido.** Agrupar não é esconder; a contagem fica visível no cabeçalho
  fechado.
- **Responsivo e imprimível.** A folha de impressão existente (`.no-print`) continua
  funcionando, e o papel traz tudo (§6.5).
- **Sem rota e sem storage.** O `ResultadoTeto` vive em memória; refresh volta ao início.
- **Textos cobrados em teste** por `disclaimers.test.tsx` continuam valendo, agora numa página
  só: `/fora do período coberto/`, `/2\.055/`, `/não está somado/`, `/triagem/`,
  `/não sai do seu navegador/`, `/teto próprio/`, `/fora do pedido/`, `/90 dias/`.
- Verificação completa: `rtk proxy npx vitest run` · `npx tsc --noEmit` · `npx eslint` ·
  `npx next build`. O `rtk` engole o stdout do vitest sem `proxy`, e o vitest **não** faz
  checagem de tipo.

## Foco da revisão

Cinco entradas que a spec implica e que nenhuma tarefa exercitaria por conta própria. Cada
linha ganhou teste na tarefa que é dona do código.

1. **Competência repetida em `teto.competencias`** — dois registros do mesmo mês. `anos.ts`
   conta "competências distintas, não registros", então o motor pode entregar repetição. O mapa
   tem uma célula por mês: ela precisa de regra explícita, não de "a última vence". (Tarefa 3)
2. **Aviso de gravidade alta que não é de vínculo** (`DATA_SUSPEITA`, `BASE_AUSENTE`). A linha
   do topo não pode dizer "4 vínculos não entraram na conta" quando o aviso é a data do
   aparelho. (Tarefa 2)
3. **Ano com 13º e nenhum mês mensal.** A 13ª coluna é a única preenchida; o ano não pode
   sumir do mapa nem abrir vazio. (Tarefa 3)
4. **Mês acima do teto marcado "não bate".** Sai do total a pedir, mas **não** sai do mapa — e
   conta como conferido. (Tarefas 3 e 4)
5. **`MEI_DAS_INDEVIDO` no mesmo mês de excesso.** Não muda o estado da célula (§6.2); vive na
   sua seção. (Tarefa 3)

---

## Estrutura de arquivos

**Criar**

| arquivo | responsabilidade |
|---|---|
| `src/lib/apresentacao/mapa.ts` | os cinco estados de célula, as 13 colunas por ano, contadores de conferidos, ano inicial |
| `src/components/mapa-teto.tsx` | a grade anos × 13, legenda, glifos, marcas, clique |
| `src/components/tabela-ano.tsx` | a tabela do ano e o detalhe do mês aberto (absorve `LinhaMes` e `Fonte`) |
| `src/components/hoje.tsx` | a seção HOJE: veredito do último mês |
| `src/components/acoes.tsx` | O QUE DÁ PARA FAZER: os dois cartões, prescrito em cinza, prazo urgente |
| `src/components/bloco-mei.tsx` | a seção do DAS de MEI (extraída de `veredito.tsx`) |
| `src/components/meses-nao-avaliados.tsx` | a lista recolhível de competências fora do período |

**Modificar**

| arquivo | mudança |
|---|---|
| `src/lib/apresentacao/fontes.ts` | `nome?: string` na `FontePagadora` |
| `src/lib/apresentacao/avisos.ts` | agrupamento, texto da linha de alerta, gravidade de `NATUREZA_INDEFINIDA` |
| `src/components/bloco-avisos.tsx` | acordeão no fim da página + linha de alerta no topo |
| `src/components/resultado-teto.tsx` | deixa de alternar duas telas: monta a página única |
| `src/components/disclaimers.test.tsx` | uma página só, não duas |
| `src/components/ponta-a-ponta.test.tsx` | sem o clique que ia para a conferência |

**Remover** (tarefa 10): `src/components/veredito.tsx`, `src/components/veredito.test.tsx`,
`src/components/conferencia.tsx`, `src/components/conferencia.test.tsx`.

---

### Task 1: nome do empregador na fonte pagadora

**Arquivos:**
- Modificar: `src/lib/apresentacao/fontes.ts`
- Teste: `src/lib/apresentacao/fontes.test.ts`

**Interfaces:**
- Consome: `Vinculo.origem` (o campo "Origem do Vínculo" do CNIS, já lido pelo parser).
- Produz: `FontePagadora` com `nome?: string`; `nomeDoEmpregador(origem: string | undefined): string | undefined`.
  `rotulo` **não muda** (`textoDivergencia` o usa, e `fontes.test.ts` tem invariante casando a
  soma das fontes com a base do motor).

- [ ] **Passo 1: escrever os testes que falham**

```ts
describe('nomeDoEmpregador', () => {
  it('serve como nome quando tem pelo menos uma letra', () => {
    expect(nomeDoEmpregador('COLEGIO EXEMPLO LTDA')).toBe('COLEGIO EXEMPLO LTDA');
  });
  it('não serve quando é só dígitos e pontuação', () => {
    expect(nomeDoEmpregador('11.111.111/0001-11')).toBeUndefined();
    expect(nomeDoEmpregador('1880866371')).toBeUndefined();
  });
  it('não serve quando é palavra-chave estrutural do CNIS', () => {
    expect(nomeDoEmpregador('Benefício')).toBeUndefined();
  });
  it('ausente, vazio ou só espaço não inventa nome', () => {
    expect(nomeDoEmpregador(undefined)).toBeUndefined();
    expect(nomeDoEmpregador('   ')).toBeUndefined();
  });
});

it('a fonte leva o nome do empregador quando a origem é legível', () => {
  const fontes = fontesPorCompetencia(extratoCom({ origem: 'COLEGIO EXEMPLO LTDA' }));
  expect(fontes.get('08/2024')![0].nome).toBe('COLEGIO EXEMPLO LTDA');
});

it('sem origem legível a fonte fica só com o rótulo, como antes', () => {
  const fontes = fontesPorCompetencia(extratoCom({ origem: undefined }));
  expect(fontes.get('08/2024')![0].nome).toBeUndefined();
  expect(fontes.get('08/2024')![0].rotulo).toBe('11.111.111/0001-11');
});
```

- [ ] **Passo 2: rodar e ver falhar**

Run: `rtk proxy npx vitest run src/lib/apresentacao/fontes.test.ts`
Esperado: FAIL — `nomeDoEmpregador` não existe.

- [ ] **Passo 3: implementar `nomeDoEmpregador(origem: string | undefined): string | undefined` em `src/lib/apresentacao/fontes.ts`**

A regra de legibilidade da §6.5: o texto aparado serve como nome quando casa `/\p{L}/u` e não
está em `PALAVRAS_ESTRUTURAIS = new Set(['Benefício'])`; caso contrário, `undefined`. Nunca se
inventa nome. Acrescentar `nome: nomeDoEmpregador(vinculo.origem)` nas fontes dos dois ramos
(`CI_PROPRIO` e remunerado).

- [ ] **Passo 4: rodar e ver passar**

Run: `rtk proxy npx vitest run src/lib/apresentacao/fontes.test.ts` · Esperado: PASS
Run: `npx tsc --noEmit` · Esperado: sem erro.

- [ ] **Passo 5: commit**

```bash
git add src/lib/apresentacao/fontes.ts src/lib/apresentacao/fontes.test.ts
git commit -m "feat(tela): nome do empregador na fonte pagadora, quando legivel"
```

---

### Task 2: agrupar avisos, e consertar a gravidade de `NATUREZA_INDEFINIDA`

**Arquivos:**
- Modificar: `src/lib/apresentacao/avisos.ts`
- Teste: `src/lib/apresentacao/avisos.test.ts`

**Interfaces:**
- Consome: `avisosExibiveis(parse, teto): AvisoExibivel[]`, que não muda de assinatura.
- Produz:

```ts
export type AvisoAgrupado = {
  codigo: string;
  frase: string;
  gravidade: Gravidade;
  origem: Origem;
  conhecido: boolean;
  /** Quantos avisos idênticos foram reunidos; 1 quando não houve agrupamento. */
  quantidade: number;
  /** `"contexto — detalhe"` de cada ocorrência, na ordem de entrada. */
  ocorrencias: string[];
};
export function agruparAvisos(avisos: AvisoExibivel[]): AvisoAgrupado[];
export function textoDeAlerta(agrupados: AvisoAgrupado[]): string | undefined;
```

- [ ] **Passo 1: escrever os testes que falham**

```ts
describe('agruparAvisos', () => {
  it('quatro avisos do mesmo código viram um item com quatro ocorrências', () => {
    const agrupados = agruparAvisos(avisosExibiveis(parseComQuatroLayoutsDesconhecidos, TETO_VAZIO));
    expect(agrupados).toHaveLength(1);
    expect(agrupados[0].quantidade).toBe(4);
    expect(agrupados[0].ocorrencias).toHaveLength(4);
    expect(agrupados[0].ocorrencias[0]).toMatch(/página 2, vínculo 1/);
  });

  it('agrupa por origem e código, não só por código', () => {
    // COMPETENCIA_DUPLICADA existe no parser e no motor com frases diferentes
    const agrupados = agruparAvisos([avisoParser('COMPETENCIA_DUPLICADA'), avisoMotor('DUPLICADA_DESCARTADA')]);
    expect(agrupados).toHaveLength(2);
  });

  it('mantém gravidade alta antes de media, e a ordem de entrada dentro da gravidade', () => {
    const codigos = agruparAvisos(avisosExibiveis(PARSE_GATILHOS, RESULTADO_GATILHOS)).map((a) => a.gravidade);
    expect(codigos).toEqual([...codigos].sort((a, b) => (a === 'alta' ? -1 : 1)));
  });

  it('não perde nenhum aviso: a soma das quantidades é o total de entrada', () => {
    const avisos = avisosExibiveis(PARSE_GATILHOS, RESULTADO_GATILHOS);
    expect(agruparAvisos(avisos).reduce((s, a) => s + a.quantidade, 0)).toBe(avisos.length);
  });
});

describe('textoDeAlerta', () => {
  it('sem aviso de gravidade alta, não há linha no topo', () => {
    expect(textoDeAlerta(agruparAvisos([avisoParser('CELULA_ORFA')]))).toBeUndefined();
  });
  it('conta as ocorrências de gravidade alta, não os grupos', () => {
    const texto = textoDeAlerta(agruparAvisos(quatroLayoutsDesconhecidosMaisUmBlocoPulado));
    expect(texto).toMatch(/5/);
  });
  // Foco da revisão 2: aviso alta que não é de vínculo
  it('não fala de vínculo quando o aviso de gravidade alta é a data do aparelho', () => {
    const texto = textoDeAlerta(agruparAvisos(avisosExibiveis(PARSE_VAZIO, tetoComDataImplausivel)));
    expect(texto).not.toMatch(/vínculo/i);
    expect(texto).toMatch(/aviso/i);
  });
});

describe('NATUREZA_INDEFINIDA', () => {
  it('é gravidade media: nada se perdeu, o vínculo é que não tem mês', () => {
    expect(FRASES.NATUREZA_INDEFINIDA.gravidade).toBe('media');
  });
  it('a frase não afirma que valores ficaram fora da conta', () => {
    expect(FRASES.NATUREZA_INDEFINIDA.frase).not.toMatch(/não entrou na conta/i);
  });
});
```

- [ ] **Passo 2: rodar e ver falhar**

Run: `rtk proxy npx vitest run src/lib/apresentacao/avisos.test.ts`
Esperado: FAIL — `agruparAvisos` não existe; `NATUREZA_INDEFINIDA` está em `alta`.

- [ ] **Passo 3: implementar `agruparAvisos` e `textoDeAlerta` em `src/lib/apresentacao/avisos.ts`**

Chave de agrupamento: `` `${origem}|${codigo}` ``. A ordem de saída é a ordem de primeira
aparição na lista já ordenada por gravidade, então o `sort` de `avisosExibiveis` continua
sendo a única regra de ordem. `textoDeAlerta` soma as `quantidade` dos grupos de gravidade
alta e devolve `undefined` quando não houver nenhum.

Texto da linha, único lugar onde ele existe (o Cesar deve reescrever; é texto de produto, não
citação de sistema):

> `"N pontos do seu extrato podem não ter entrado na conta — ver avisos"` (`"1 ponto"` no
> singular).

Ele conta ocorrências, não grupos, e não nomeia "vínculo" porque `DATA_SUSPEITA` e
`BASE_AUSENTE` também são gravidade alta.

- [ ] **Passo 4: reescrever a frase de `NATUREZA_INDEFINIDA` em `FRASES`, para gravidade `media`**

O defeito está medido no handoff: são 4 dos 11 avisos do parser na tela do Cesar, todos em
vermelho dizendo que nada daquele vínculo entrou na conta, quando o extrato simplesmente não
traz mês naquele vínculo. Nada se perdeu. A frase passa a dizer isso:

> `"Um vínculo do seu extrato não traz tabela de meses, então nada havia para somar nele. O tipo do vínculo foi deduzido do cadastro."`

`avisos.test.ts` tem um teste que exige frases distintas e com mais de 20 caracteres para os
16 códigos: ele continua valendo.

- [ ] **Passo 5: rodar e ver passar**

Run: `rtk proxy npx vitest run src/lib/apresentacao` · Esperado: PASS
Run: `npx tsc --noEmit` · Esperado: sem erro.

- [ ] **Passo 6: commit**

```bash
git add src/lib/apresentacao/avisos.ts src/lib/apresentacao/avisos.test.ts
git commit -m "feat(tela): agrupa avisos iguais e corrige a gravidade de NATUREZA_INDEFINIDA"
```

---

### Task 3: os dados do mapa

**Arquivos:**
- Criar: `src/lib/apresentacao/mapa.ts`
- Teste: `src/lib/apresentacao/mapa.test.ts`

**Interfaces:**
- Consome: `agruparPorAno(teto): GrupoAno[]` de `@/lib/apresentacao/anos`; `Marca`/`Marcas` de
  `@/lib/apresentacao/veredito`.
- Produz:

```ts
export type EstadoCelula =
  | 'acimaNoPrazo'     // excedeuTeto && retidoAMaior > 0 && prescricao.noPrazo
  | 'acimaPrescrito'   // excedeuTeto && retidoAMaior > 0 && !noPrazo
  | 'acimaSemPedido'   // excedeuTeto && retidoAMaior === 0 (fonte única)
  | 'dentroDoTeto'     // avaliado, não excedeu
  | 'semDado';         // fora do período coberto, ou ausente

export type Celula = {
  /** 1..12, e 13 para a gratificação natalina. */
  mes: number;
  /** `"08/2024"`; existe mesmo quando o estado é `semDado`. */
  competencia: string;
  estado: EstadoCelula;
  marca: Marca | undefined;
};

/** `GrupoAno` mais o que o mapa precisa. 13 células, sempre, de jan ao 13º. */
export type LinhaAno = GrupoAno & { celulas: Celula[]; conferidos: number };

export function estadoDaCompetencia(c: ResultadoCompetencia): EstadoCelula;
export function montarMapa(teto: ResultadoTeto, marcas: Marcas): LinhaAno[];
/** O ano que abre por padrão: o mais recente com mês acima do teto; senão o mais recente. */
export function anoInicial(linhas: LinhaAno[]): number | undefined;
```

- [ ] **Passo 1: escrever os testes que falham**

```ts
describe('estadoDaCompetencia', () => {
  it.each([
    ['09/2026', 'acimaNoPrazo'],
    ['02/2021', 'acimaPrescrito'],
    ['12/2024', 'dentroDoTeto'],
  ])('%s → %s', (competencia, estado) => {
    expect(estadoDaCompetencia(competenciaDeGatilhos(competencia))).toBe(estado);
  });

  it('acima do teto com retido zero é "sem nada a pedir", não "dentro do teto"', () => {
    expect(estadoDaCompetencia(fonteUnicaAcimaDoTeto)).toBe('acimaSemPedido');
  });
});

describe('montarMapa', () => {
  it('uma linha por ano do mais recente para o mais antigo, 13 células cada', () => {
    const linhas = montarMapa(RESULTADO_GATILHOS, {});
    expect(linhas.map((l) => l.ano)).toEqual([2026, 2025, 2024, 2021]);
    for (const linha of linhas) {
      expect(linha.celulas).toHaveLength(13);
      expect(linha.celulas.map((c) => c.mes)).toEqual([1,2,3,4,5,6,7,8,9,10,11,12,13]);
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
    const linhas = montarMapa(tetoSoCom13De2023, {});
    expect(linhas.map((l) => l.ano)).toEqual([2023]);
    expect(linhas[0].celulas.filter((c) => c.estado !== 'semDado').map((c) => c.mes)).toEqual([13]);
  });

  // Foco da revisão 1
  it('competência repetida na saída do motor ocupa uma célula só, e fica a pior situação', () => {
    const linhas = montarMapa(tetoComDoisRegistrosDe_08_2024, {});
    const agosto = linhas[0].celulas[7];
    expect(agosto.estado).toBe('acimaNoPrazo');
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
    const linhas = montarMapa(RESULTADO_GATILHOS, { '01/2026': 'bate' });
    expect(linhas[0].conferidos).toBe(0);
  });
});

describe('anoInicial', () => {
  it('é o ano mais recente com mês acima do teto', () => {
    expect(anoInicial(montarMapa(RESULTADO_GATILHOS, {}))).toBe(2026);
  });
  it('sem nenhum mês acima do teto, é o ano mais recente do extrato', () => {
    expect(anoInicial(montarMapa(tetoTodoDentroDoTeto, {}))).toBe(2025);
  });
  it('sem competência avaliada nenhuma, não há ano', () => {
    expect(anoInicial(montarMapa(RESULTADO_VAZIO, {}))).toBeUndefined();
  });
});
```

- [ ] **Passo 2: rodar e ver falhar**

Run: `rtk proxy npx vitest run src/lib/apresentacao/mapa.test.ts`
Esperado: FAIL — o módulo não existe.

- [ ] **Passo 3: implementar `src/lib/apresentacao/mapa.ts`**

`montarMapa` parte de `agruparPorAno(teto)` — não reimplementa agrupamento nem contadores — e
acrescenta as 13 células e `conferidos`. Para a competência repetida (foco 1), a ordem de
severidade entre estados é
`acimaNoPrazo > acimaPrescrito > acimaSemPedido > dentroDoTeto > semDado`, e a célula fica com
a mais severa: a tela não pode esconder dinheiro no prazo por causa de um segundo registro do
mesmo mês. `conferidos` conta competências de `meses` com marca em `marcas`, qualquer que seja
a marca — conferido é ter respondido.

- [ ] **Passo 4: rodar e ver passar**

Run: `rtk proxy npx vitest run src/lib/apresentacao/mapa.test.ts` · Esperado: PASS
Run: `npx tsc --noEmit` · Esperado: sem erro.

- [ ] **Passo 5: commit**

```bash
git add src/lib/apresentacao/mapa.ts src/lib/apresentacao/mapa.test.ts
git commit -m "feat(tela): dados do mapa anos x 13 colunas, com os cinco estados"
```

---

### Task 4: o mapa na tela

**Arquivos:**
- Criar: `src/components/mapa-teto.tsx`
- Teste: `src/components/mapa-teto.test.tsx`

**Interfaces:**
- Consome: `LinhaAno`, `Celula`, `EstadoCelula` da tarefa 3.
- Produz:

```tsx
export function MapaTeto({
  linhas, anoSelecionado, competenciaAberta, realce, onSelecionar,
}: {
  linhas: LinhaAno[];
  anoSelecionado: number | undefined;
  competenciaAberta: string | undefined;
  /** `true` = esmaecer tudo que não é "acima com dinheiro no prazo" (§6.5). */
  realce: boolean;
  /** Seleciona o ano e abre aquele mês na tabela abaixo. */
  onSelecionar: (competencia: string) => void;
}): ReactNode
```

- [ ] **Passo 1: escrever os testes que falham**

```tsx
describe('MapaTeto', () => {
  it('uma linha por ano, 13 células, do mais recente para o mais antigo', () => {
    montar();
    expect(screen.getAllByRole('row').slice(1).map((r) => r.textContent?.slice(0, 4)))
      .toEqual(['2026', '2025', '2024', '2021']);
    expect(screen.getAllByRole('columnheader').at(-1)!.textContent).toMatch(/13/);
  });

  it('a célula acima do teto tem glifo e aria-label com competência e situação', () => {
    montar();
    const celula = screen.getByRole('button', { name: /09\/2026/ });
    expect(celula.getAttribute('aria-label')).toMatch(/acima do teto/i);
    expect(celula.getAttribute('aria-label')).toMatch(/no prazo/i);
    expect(celula.textContent).toContain('▲');
  });

  it('célula sem dado não é clicável e diz que não foi avaliada', () => {
    montar();
    const janeiro = screen.getByLabelText(/01\/2026/);
    expect(janeiro.tagName).not.toBe('BUTTON');
    expect(janeiro.getAttribute('aria-label')).toMatch(/não avaliado/i);
  });

  it('clicar numa célula avisa a competência', () => {
    const { onSelecionar } = montar();
    fireEvent.click(screen.getByRole('button', { name: /09\/2026/ }));
    expect(onSelecionar).toHaveBeenCalledWith('09/2026');
  });

  it('a marca de conferido aparece na célula, e o ano traz o contador', () => {
    montar({ marcas: { '09/2026': 'bate' } });
    expect(screen.getByRole('button', { name: /09\/2026/ }).textContent).toContain('✓');
    expect(screen.getByText(/1 de 1 conferidos/)).toBeTruthy();
  });

  it('o realce esmaece o que não é dinheiro no prazo, sem remover do DOM', () => {
    montar({ realce: true });
    expect(screen.getByRole('button', { name: /09\/2026/ }).className).not.toMatch(/opacity/);
    expect(screen.getByRole('button', { name: /02\/2021/ }).className).toMatch(/opacity/);
    expect(screen.getByRole('button', { name: /12\/2024/ })).toBeTruthy();
  });

  it('a legenda nomeia os cinco estados em texto', () => {
    montar();
    for (const frase of [/no prazo/i, /prescrit/i, /nada a pedir|sem valor/i, /dentro do teto/i, /não avaliado/i]) {
      expect(screen.getByText(frase)).toBeTruthy();
    }
  });

  it('o cabeçalho conta meses lidos, com mais de um vínculo e acima do teto', () => {
    montar();
    expect(screen.getByText(/7 meses lidos/)).toBeTruthy();
    expect(screen.getByText(/6 com mais de um vínculo/)).toBeTruthy();
    expect(screen.getByText(/5 acima do teto/)).toBeTruthy();
  });
});
```

- [ ] **Passo 2: rodar e ver falhar**

Run: `rtk proxy npx vitest run src/components/mapa-teto.test.tsx` · Esperado: FAIL.

- [ ] **Passo 3: implementar `MapaTeto` em `src/components/mapa-teto.tsx`**

Uma `<table>` com `<caption>` e `<th scope="col">` de jan a dez mais 13º, e `<th scope="row">`
com o ano e o contador de conferidos. Célula com dado é `<button>`; célula `semDado` é um
`<span>`/`<td>` com `aria-label`, nunca clicável. Um `Record<EstadoCelula, …>` concentra classe
de cor, glifo e o trecho de `aria-label` de cada estado — exaustivo, para que um sexto estado
não compile sem aparência. O realce usa opacidade, nunca `display: none` (§6.5). Os contadores
do cabeçalho vêm somados das `linhas`, não do `resumo` do motor, para não divergir do mapa.
Tokens de cor dentro da paleta já usada no projeto (emerald/amber/red/neutral do Tailwind).

- [ ] **Passo 4: rodar e ver passar**

Run: `rtk proxy npx vitest run src/components/mapa-teto.test.tsx` · Esperado: PASS
Run: `npx tsc --noEmit && npx eslint` · Esperado: sem erro.

- [ ] **Passo 5: commit**

```bash
git add src/components/mapa-teto.tsx src/components/mapa-teto.test.tsx
git commit -m "feat(tela): mapa anos x meses com os cinco estados e marca de conferido"
```

---

### Task 5: a tabela do ano e o detalhe do mês

**Arquivos:**
- Criar: `src/components/tabela-ano.tsx`
- Teste: `src/components/tabela-ano.test.tsx`
- Referência: `src/components/conferencia.tsx` (de onde vêm `LinhaMes` e `Fonte`, com os textos
  de prescrição, urgência, 13º e divergência já cobrados por teste)

**Interfaces:**
- Consome: `LinhaAno` (tarefa 3), `FontePagadora` com `nome` (tarefa 1), `Marca`/`Marcas`.
- Produz:

```tsx
export function TabelaAno({
  linha, fontes, marcas, competenciaAberta, onAbrir, onMarcar,
}: {
  linha: LinhaAno;
  /** Por competência, como `fontesPorCompetencia` devolve. */
  fontes: Map<string, FontePagadora[]>;
  marcas: Marcas;
  competenciaAberta: string | undefined;
  onAbrir: (competencia: string) => void;
  onMarcar: (competencia: string, marca: Marca) => void;
}): ReactNode
```

- [ ] **Passo 1: escrever os testes que falham**

```tsx
describe('TabelaAno', () => {
  it('uma linha por mês avaliado, em ordem crescente, com o 13º no fim', () => {
    montar({ ano: 2024 });
    expect(linhasDeMes()).toEqual(['08/2024', '12/2024', '13/2024']);
  });

  it('colunas: mês, soma, teto, acima do teto e pago a mais', () => {
    montar({ ano: 2024 });
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent))
      .toEqual(['Mês', 'Soma do mês', 'Teto', 'Acima do teto', 'Pago a mais']);
  });

  it('o mês fechado mostra a marca de conferido, e nenhum radio', () => {
    montar({ ano: 2024, marcas: { '08/2024': 'bate' }, competenciaAberta: undefined });
    expect(screen.getByRole('row', { name: /08\/2024/ }).textContent).toContain('✓');
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
  });

  it('só o mês aberto tem o par de radios', () => {
    montar({ ano: 2024, competenciaAberta: '08/2024' });
    expect(screen.getAllByRole('radio')).toHaveLength(2);
  });

  it('clicar na linha pede para abrir aquele mês', () => {
    const { onAbrir } = montar({ ano: 2024 });
    fireEvent.click(screen.getByRole('button', { name: /08\/2024/ }));
    expect(onAbrir).toHaveBeenCalledWith('08/2024');
  });

  it('o detalhe traz o nome do empregador e o CNPJ abaixo', () => {
    montar({ ano: 2024, competenciaAberta: '08/2024' });
    expect(screen.getByText('COLEGIO EXEMPLO LTDA')).toBeTruthy();
    expect(screen.getByText('11.111.111/0001-11')).toBeTruthy();
  });


  it('o mês prescrito traz a data e "fora do pedido"', () => {
    montar({ ano: 2021, competenciaAberta: '02/2021' });
    expect(screen.getByText(/20\/03\/2026/)).toBeTruthy();
    expect(screen.getByText(/fora do pedido/i)).toBeTruthy();
  });

  it('o mês urgente avisa do prazo em texto', () => {
    montar({ ano: 2021, competenciaAberta: '12/2021' });
    expect(screen.getByText(/90 dias|62 dias/i)).toBeTruthy();
  });

  it('o 13º diz que o teto é próprio', () => {
    montar({ ano: 2024, competenciaAberta: '13/2024' });
    expect(screen.getByText(/teto próprio/i)).toBeTruthy();
  });

  it('marcar "não bate" avisa a competência e mostra o texto para copiar, sem CNPJ', () => {
    const { onMarcar } = montar({ ano: 2024, competenciaAberta: '08/2024', marcas: { '08/2024': 'naoBate' } });
    fireEvent.click(screen.getByRole('radio', { name: /não bate/i }));
    expect(onMarcar).toHaveBeenCalledWith('08/2024', 'naoBate');
    const texto = screen.getByLabelText(/texto do mês que não bateu/i) as HTMLTextAreaElement;
    expect(texto.value).toContain('08/2024');
    expect(texto.value).not.toMatch(/\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}/);
  });

  it('o mês acima do teto tem faixa à esquerda, e o prescrito a tem em cinza', () => {
    montar({ ano: 2021 });
    expect(classeDaLinha('02/2021')).toMatch(/border-l.*neutral/);
    montar({ ano: 2026 });
    expect(classeDaLinha('09/2026')).toMatch(/border-l.*red/);
  });

});
```

- [ ] **Passo 2: rodar e ver falhar**

Run: `rtk proxy npx vitest run src/components/tabela-ano.test.tsx` · Esperado: FAIL.

- [ ] **Passo 3: implementar `TabelaAno` em `src/components/tabela-ano.tsx`**

Uma `<table>` cujas linhas de mês são `<tr>` com um `<button>` na célula do mês (abre o
detalhe), e o detalhe como uma `<tr>` extra logo abaixo, só para o mês aberto. O `<fieldset>`
com `<legend>Competência MM/AAAA</legend>`, os radios, o aviso de prescrição, o de urgência, a
nota do 13º e a `<textarea>` de divergência são os de `conferencia.tsx`, movidos — mesmos
textos, porque `disclaimers.test.tsx` os cobra. A faixa da esquerda é `border-l-4` vermelha
quando `acimaNoPrazo`/`acimaSemPedido` e neutra quando `acimaPrescrito`, sempre acompanhada da
informação em texto na própria linha. Os radios ficam em `.no-print`.

- [ ] **Passo 4: rodar e ver passar**

Run: `rtk proxy npx vitest run src/components/tabela-ano.test.tsx` · Esperado: PASS
Run: `npx tsc --noEmit && npx eslint` · Esperado: sem erro.

- [ ] **Passo 5: commit**

```bash
git add src/components/tabela-ano.tsx src/components/tabela-ano.test.tsx
git commit -m "feat(tela): tabela do ano com o mes expandido e o nome do empregador"
```

---

### Task 6: HOJE e O QUE DÁ PARA FAZER

**Arquivos:**
- Criar: `src/components/hoje.tsx`, `src/components/acoes.tsx`
- Teste: `src/components/hoje.test.tsx`, `src/components/acoes.test.tsx`
- Referência: `src/components/veredito.tsx` (textos dos cinco casos de `Sangria`, do acumulado
  e do PER/DCOMP, todos já cobrados por `veredito.test.tsx` e `disclaimers.test.tsx`)

**Interfaces:**
- Consome: `derivarVeredito(teto, marcas)` → `{ sangria, acumulado }`, sem mudança.
- Produz:

```tsx
export function Hoje({ sangria, competencia }: {
  sangria: Sangria;
  /** A competência da sangria, quando há; traz a base excedente exata. */
  competencia: ResultadoCompetencia | undefined;
}): ReactNode

export function Acoes({ acumulado, podeGerarDeclaracao, realce, onVerMesesNoPrazo }: {
  acumulado: Acumulado;
  /** `true` quando a sangria é `ativa`: é o cartão do RH que fica em destaque. */
  podeGerarDeclaracao: boolean;
  realce: boolean;
  /** Liga/desliga o realce dos meses no prazo no mapa. */
  onVerMesesNoPrazo: () => void;
}): ReactNode
```

- [ ] **Passo 1: escrever os testes que falham**

```tsx
describe('Hoje', () => {
  it.each([
    ['ativa', /pagando INSS a mais/i],
    ['recente', /passou do teto recentemente/i],
    ['divergente', /marcou este mês como divergente/i],
    ['nenhuma', /não encontramos mês acima do teto/i],
    ['nadaAvaliado', /não foi possível avaliar/i],
  ])('o caso %s tem veredito próprio', (tipo, frase) => {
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

});

describe('Acoes', () => {
  it('dois cartões: declaração ao RH e restituição', () => {
    montarAcoes();
    expect(screen.getByRole('heading', { name: /parar o desconto/i })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /pedir de volta/i })).toBeTruthy();
  });

  it('o botão da declaração está desabilitado e diz "em breve"', () => {
    montarAcoes();
    expect((screen.getByRole('button', { name: /gerar declaração/i }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/ainda não está pronta|em breve/i)).toBeTruthy();
  });

  it('o valor no prazo lidera; o prescrito vem em linha menor e fora do pedido', () => {
    montarAcoes();
    const noPrazo = screen.getByText('R$ 230,30');
    const prescrito = screen.getByText('R$ 20,00');
    expect(noPrazo.closest('p,dd')!.className).not.toMatch(/text-sm/);
    expect(prescrito.closest('p,dd')!.textContent).toMatch(/fora do pedido/i);
  });

  it('sem nada a pedir, não imprime "0 meses: R$ 0,00 — no prazo"', () => {
    montarAcoes({ acumulado: { ...ACUMULADO, mesesAPedir: 0, totalAPedirCentavos: 0 } });
    expect(screen.queryByText('R$ 0,00')).toBeNull();
    expect(screen.getByText(/nenhum mês dentro do prazo/i)).toBeTruthy();
  });

  it('avisa quando há mês prescrevendo em até 90 dias', () => {
    montarAcoes();
    expect(screen.getByText(/90 dias/)).toBeTruthy();
  });

  it('o botão "ver os N meses" chama o realce, e muda de texto quando ligado', () => {
    const { onVerMesesNoPrazo } = montarAcoes();
    fireEvent.click(screen.getByRole('button', { name: /ver os 4 meses/i }));
    expect(onVerMesesNoPrazo).toHaveBeenCalledOnce();
    montarAcoes({ realce: true });
    expect(screen.getByRole('button', { name: /mostrar todos|desfazer/i })).toBeTruthy();
  });

  it('diz que a restituição é pedida no PER/DCOMP Web, mês a mês', () => {
    montarAcoes();
    expect(screen.getByText(/PER\/DCOMP Web/)).toBeTruthy();
  });

});
```

- [ ] **Passo 2: rodar e ver falhar**

Run: `rtk proxy npx vitest run src/components/hoje.test.tsx src/components/acoes.test.tsx`
Esperado: FAIL.

- [ ] **Passo 3: implementar `Hoje` e `Acoes`**

Os textos dos cinco casos de `Sangria`, do acumulado, do MEI e do PER/DCOMP vêm de
`veredito.tsx` sem reescrita: eles foram revisados pelo Cesar e estão cobrados por teste. O que
muda é a moldura — dois cartões lado a lado (`grid sm:grid-cols-2`), o do RH liderando quando
`podeGerarDeclaracao`, e o prescrito rebaixado a linha cinza (`text-sm text-neutral-800`) com
"fora do pedido", que é o anti-objetivo da §2 virando layout.

- [ ] **Passo 4: rodar e ver passar**

Run: `rtk proxy npx vitest run src/components/hoje.test.tsx src/components/acoes.test.tsx` · Esperado: PASS
Run: `npx tsc --noEmit && npx eslint` · Esperado: sem erro.

- [ ] **Passo 5: commit**

```bash
git add src/components/hoje.tsx src/components/hoje.test.tsx src/components/acoes.tsx src/components/acoes.test.tsx
git commit -m "feat(tela): secao Hoje e os dois cartoes de acao"
```

---

### Task 7: os avisos — acordeão no fim, linha de alerta no topo

**Arquivos:**
- Modificar: `src/components/bloco-avisos.tsx`
- Teste: `src/components/bloco-avisos.test.tsx` (novo)

**Interfaces:**
- Consome: `agruparAvisos`, `textoDeAlerta` (tarefa 2).
- Produz:

```tsx
/** A linha curta do topo. Devolve `null` quando não há aviso de gravidade alta. */
export function AlertaDeAvisos({ avisos, idDoAcordeao }: {
  avisos: AvisoExibivel[]; idDoAcordeao: string;
}): ReactNode

export function BlocoAvisos({ avisos, id, aberto }: {
  avisos: AvisoExibivel[];
  /** Alvo do link da linha de alerta. */
  id: string;
  /** Forçado aberto por "Abrir todos os anos", para conferir e imprimir (§6.5). */
  aberto: boolean;
}): ReactNode
```

- [ ] **Passo 1: escrever os testes que falham**

```tsx
describe('AlertaDeAvisos', () => {
  it('é role=alert, leva ao acordeão e diz o tamanho do estrago', () => {
    render(<AlertaDeAvisos avisos={quatroLayoutsDesconhecidos} idDoAcordeao="avisos" />);
    const alerta = screen.getByRole('alert');
    expect(alerta.textContent).toMatch(/4/);
    expect(alerta.querySelector('a')!.getAttribute('href')).toBe('#avisos');
  });
  it('sem aviso de gravidade alta, não existe', () => {
    render(<AlertaDeAvisos avisos={[avisoMedia]} idDoAcordeao="avisos" />);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('BlocoAvisos', () => {
  it('nasce fechado, com a contagem no cabeçalho', () => {
    montarBloco({ avisos: TRES_AVISOS });
    const detalhes = screen.getByRole('group') as HTMLDetailsElement;
    expect(detalhes.open).toBe(false);
    expect(screen.getByText(/Avisos/).textContent).toMatch(/3/);
  });

  it('avisos iguais viram um item, com a lista das ocorrências', () => {
    montarBloco({ avisos: QUATRO_LAYOUTS });
    fireEvent.click(screen.getByText(/Avisos/));
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByText(/4/)).toBeTruthy();
    expect(screen.getByText(/vínculo 1/)).toBeTruthy();
    expect(screen.getByText(/vínculo 15/)).toBeTruthy();
  });

  it('nada é suprimido: a contagem do cabeçalho é o total de avisos, não de grupos', () => {
    montarBloco({ avisos: [...QUATRO_LAYOUTS, avisoParser('BLOCO_PULADO')] });
    expect(screen.getByText(/Avisos/).textContent).toMatch(/5/);
  });


  it('código desconhecido continua aparecendo cru', () => {
    montarBloco({ avisos: [avisoDeCodigoFuturo] });
    fireEvent.click(screen.getByText(/Avisos/));
    expect(screen.getByText(/código FUTURO_X/)).toBeTruthy();
  });

  it('`aberto` abre o acordeão, para conferir e imprimir', () => {
    montarBloco({ avisos: TRES_AVISOS, aberto: true });
    expect((screen.getByRole('group') as HTMLDetailsElement).open).toBe(true);
  });

  it('sem aviso nenhum, não há acordeão', () => {
    montarBloco({ avisos: [] });
    expect(screen.queryByText(/Avisos/)).toBeNull();
  });
});
```

- [ ] **Passo 2: rodar e ver falhar**

Run: `rtk proxy npx vitest run src/components/bloco-avisos.test.tsx` · Esperado: FAIL.

- [ ] **Passo 3: reescrever `src/components/bloco-avisos.tsx`**

`BlocoAvisos` passa de `<section role="alert">` no topo para `<details id={id} open={aberto}>`
no fim, com `<summary>` trazendo "Avisos" e o total de ocorrências. Cada `<li>` é um grupo:
frase, `quantidade` quando maior que 1, as `ocorrencias` numa linha de detalhe, e
`data-gravidade` para o ponto de cor e para o teste. `role="alert"` sai daqui e passa a viver
só em `AlertaDeAvisos`, para que a página tenha um único alerta vivo.

- [ ] **Passo 4: rodar e ver passar**

Run: `rtk proxy npx vitest run src/components/bloco-avisos.test.tsx` · Esperado: PASS
Run: `npx tsc --noEmit && npx eslint` · Esperado: sem erro.

- [ ] **Passo 5: commit**

```bash
git add src/components/bloco-avisos.tsx src/components/bloco-avisos.test.tsx
git commit -m "feat(tela): avisos agrupados em acordeao no fim, com linha de alerta no topo"
```

---

### Task 8: meses não avaliados e MEI, em blocos próprios

**Arquivos:**
- Criar: `src/components/meses-nao-avaliados.tsx`, `src/components/bloco-mei.tsx`
- Teste: `src/components/meses-nao-avaliados.test.tsx`, `src/components/bloco-mei.test.tsx`
- Referência: o bloco "Meses não avaliados" de `conferencia.tsx` e a seção do MEI de
  `veredito.tsx`

**Interfaces:**
```tsx
export function MesesNaoAvaliados({ competencias, aberto }: { competencias: string[]; aberto: boolean }): ReactNode
export function BlocoMei({ achado }: { achado: AchadoTeto }): ReactNode
```

- [ ] **Passo 1: escrever os testes que falham**

```tsx
describe('MesesNaoAvaliados', () => {
  it('diz quantos são e que estão fora do período coberto, com os anos', () => {
    render(<MesesNaoAvaliados competencias={['07/2019', '08/2019']} aberto={false} />);
    expect(screen.getByText(/2 meses/)).toBeTruthy();
    expect(screen.getByText(/fora do período coberto/i)).toBeTruthy();
    expect(screen.getByText(/2021 a 2026/)).toBeTruthy();
  });
  it('`aberto` abre, para conferir e imprimir', () => {
    render(<MesesNaoAvaliados competencias={['07/2019']} aberto />);
    expect((screen.getByRole('group') as HTMLDetailsElement).open).toBe(true);
  });
  it('425 competências continuam todas na lista', () => {
    render(<MesesNaoAvaliados competencias={quatrocentasEVinteCinco} aberto />);
    expect(screen.getByText(/425 meses/)).toBeTruthy();
    expect(document.body.textContent).toContain(quatrocentasEVinteCinco.at(-1));
  });
  it('sem competência nenhuma, não há bloco', () => {
    render(<MesesNaoAvaliados competencias={[]} aberto={false} />);
    expect(screen.queryByRole('group')).toBeNull();
  });
});

describe('BlocoMei', () => {
  it('diz o valor, o rito da IN 2.055/2021 e que não está somado ao total', () => {
    render(<BlocoMei achado={{ tipo: 'MEI_DAS_INDEVIDO', competencias: ['09/2026'], valorCentavos: 7590 }} />);
    expect(screen.getByText(/2\.055/)).toBeTruthy();
    expect(screen.getByText(/não está somado/i)).toBeTruthy();
    expect(screen.getByText('R$ 75,90')).toBeTruthy();
    expect(screen.getByText(/lido do extrato/i)).toBeTruthy();
  });
});
```

- [ ] **Passo 2: rodar e ver falhar**

Run: `rtk proxy npx vitest run src/components/meses-nao-avaliados.test.tsx src/components/bloco-mei.test.tsx`
Esperado: FAIL.

- [ ] **Passo 3: implementar os dois componentes**

Textos movidos de `conferencia.tsx` e `veredito.tsx` sem reescrita — `disclaimers.test.tsx`
cobra `/fora do período coberto/`, `/2\.055/` e `/não está somado/`. `MesesNaoAvaliados` ganha
`<details>` com a contagem no `<summary>`, porque 425 competências não cabem abertas numa
página que agora é única.

- [ ] **Passo 4: rodar e ver passar**

Run: `rtk proxy npx vitest run src/components/meses-nao-avaliados.test.tsx src/components/bloco-mei.test.tsx` · Esperado: PASS
Run: `npx tsc --noEmit && npx eslint` · Esperado: sem erro.

- [ ] **Passo 5: commit**

```bash
git add src/components/meses-nao-avaliados.* src/components/bloco-mei.*
git commit -m "feat(tela): meses nao avaliados recolhivel e bloco do MEI em componentes proprios"
```

---

### Task 9: a página única

**Arquivos:**
- Modificar: `src/components/resultado-teto.tsx`
- Teste: `src/components/resultado-teto.test.tsx` (reescrito), `src/components/disclaimers.test.tsx`,
  `src/components/ponta-a-ponta.test.tsx`

**Interfaces:**
- Consome: tudo das tarefas 3 a 8, mais `derivarVeredito`, `avisosExibiveis`,
  `fontesPorCompetencia`, `indicadoresExibiveis`, `BlocoIndicadores`, `Rodape`.
- Produz: `export function TelaDoResultado({ parse, teto, onOutroExtrato }): ReactNode` —
  **singular**, porque não há mais duas telas. `src/components/upload-cnis.tsx` passa a importar
  este nome.

Estado, todo em `useState` no topo (sem rota, sem storage): `marcas`, `anoSelecionado`
(inicial: `anoInicial(linhas)`), `competenciaAberta`, `realce`, `todosAbertos`.

- [ ] **Passo 1: escrever os testes que falham**

```tsx
describe('TelaDoResultado', () => {
  it('a ordem da página é a da §6.1', () => {
    montar();
    const secoes = [...document.querySelectorAll('[data-secao]')].map((s) => s.getAttribute('data-secao'));
    expect(secoes).toEqual([
      'alerta', 'hoje', 'acoes', 'mapa', 'ano', 'nao-avaliados', 'mei', 'indicadores', 'avisos', 'rodape',
    ]);
  });

  it('o botão "Ver mês a mês e conferir" não existe mais', () => {
    montar();
    expect(screen.queryByRole('button', { name: /mês a mês/i })).toBeNull();
  });

  it('o mapa e a tabela do mês aparecem sem nenhum clique', () => {
    montar();
    expect(screen.getByRole('button', { name: /09\/2026/ })).toBeTruthy();
    expect(screen.getByRole('row', { name: /09\/2026/ })).toBeTruthy();
  });


  it('clicar numa célula de outro ano troca a tabela e abre aquele mês', () => {
    montar();
    fireEvent.click(screen.getByRole('button', { name: /08\/2024/ }));
    expect(screen.getByRole('heading', { name: /2024/ })).toBeTruthy();
    expect(screen.getAllByRole('radio')).toHaveLength(2);
  });

  it('marcar "não bate" tira o mês do total a pedir e a marca aparece no mapa', () => {
    montar();
    fireEvent.click(screen.getByRole('button', { name: /09\/2026/ }));
    fireEvent.click(screen.getByRole('radio', { name: /não bate/i }));
    expect(screen.getByText('R$ 111,88')).toBeTruthy(); // 230,30 − 118,42
    expect(screen.getByRole('button', { name: /09\/2026/ }).textContent).toContain('✗');
  });

  it('"ver os N meses" realça no mapa sem remover célula nenhuma, e desfaz', () => {
    montar();
    const antes = screen.getAllByRole('button', { name: /\d\d\/\d{4}/ }).length;
    fireEvent.click(screen.getByRole('button', { name: /ver os \d+ mes/i }));
    expect(screen.getAllByRole('button', { name: /\d\d\/\d{4}/ })).toHaveLength(antes);
    fireEvent.click(screen.getByRole('button', { name: /mostrar todos|desfazer/i }));
    expect(screen.getByRole('button', { name: /02\/2021/ }).className).not.toMatch(/opacity/);
  });

  it('"abrir todos os anos" abre as tabelas, o acordeão de avisos e os meses não avaliados', () => {
    montar();
    fireEvent.click(screen.getByRole('button', { name: /abrir todos/i }));
    expect(screen.getAllByRole('group').filter((g) => g.tagName === 'DETAILS').every((g) => (g as HTMLDetailsElement).open)).toBe(true);
  });

  it('a linha de alerta aparece no topo quando há aviso de gravidade alta', () => {
    montar();
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getAllByRole('alert')).toHaveLength(1);
  });

  it('o acordeão de avisos nasce fechado, no fim da página', () => {
    montar();
    const avisos = screen.getByText(/^Avisos/).closest('details') as HTMLDetailsElement;
    expect(avisos.open).toBe(false);
  });


  it('oferece descartar o extrato lido e ler outro', () => {
    const { onOutroExtrato } = montar();
    fireEvent.click(screen.getByRole('button', { name: /outro extrato/i }));
    expect(onOutroExtrato).toHaveBeenCalledOnce();
  });

  it('com extrato sem competência avaliada, a página explica em vez de ficar vazia', () => {
    montar({ teto: { ...RESULTADO_VAZIO, ignoradasSemTabela: ['07/2019'] } });
    expect(screen.getByRole('heading', { name: /não foi possível avaliar/i })).toBeTruthy();
    expect(screen.getByText(/fora do período coberto/i)).toBeTruthy();
  });
});
```

- [ ] **Passo 2: adaptar os dois testes-guarda a uma página só**

Em `disclaimers.test.tsx`, a coluna `Onde` (`'veredito' | 'conferencia' | 'ambas'`) deixa de
existir: há uma página, então cada gatilho da §9 é cobrado uma vez em `TelaDoResultado`. Os
gatilhos que viviam na conferência (`/fora do período coberto/`, `/teto próprio/`) agora exigem
que a tabela e os blocos recolhíveis estejam renderizados — o teste monta a página com
`competenciaAberta` em `13/2024` abrindo pelo clique na célula, como um usuário faria. **A
tabela de gatilhos não encolhe:** nenhuma linha sai.

Em `ponta-a-ponta.test.tsx`, cai o `fireEvent.click(… /conferir|não avaliados/)`: tudo está na
mesma página. As asserções que importam ficam — sem `NaN`, sem `undefined`, rodapé permanente,
e todo valor em dinheiro com rótulo colado.

- [ ] **Passo 3: rodar e ver falhar**

Run: `rtk proxy npx vitest run src/components` · Esperado: FAIL — `TelaDoResultado` não existe.

- [ ] **Passo 4: implementar a página em `src/components/resultado-teto.tsx`**

Cada bloco entra num `<section data-secao="…">` com o nome que o teste de ordem fixa
(`alerta`, `hoje`, `acoes`, `mapa`, `ano`, `nao-avaliados`, `mei`, `indicadores`, `avisos`,
`rodape`): a ordem da §6.1 é requisito, e nem o acordeão de avisos nem a lista de meses não
avaliados têm título de seção para ancorá-la. O `<section>` só existe quando o bloco rende
algo — invólucro vazio faria o teste de ordem passar sobre uma seção que o professor não vê.

Monta, nessa ordem: `AlertaDeAvisos` → `Hoje` → `Acoes` → seção do mapa (`MapaTeto` com
cabeçalho e legenda) → `TabelaAno` do ano selecionado (ou todas, quando `todosAbertos`) →
`MesesNaoAvaliados` → `BlocoMei` → `BlocoIndicadores` → `BlocoAvisos` → `Rodape` → botão
"Descartar e ler outro extrato". `onSelecionar` de uma célula faz duas coisas: troca
`anoSelecionado` e põe `competenciaAberta`. O botão "Abrir todos os anos (para conferir ou
imprimir)" sobrevive com o texto que já tem e passa a comandar também `BlocoAvisos` e
`MesesNaoAvaliados` pelo prop `aberto`.

- [ ] **Passo 5: apontar `upload-cnis.tsx` para o novo nome**

Trocar o import e o uso de `TelasDoResultado` por `TelaDoResultado`. Nada mais muda ali: as
props são as mesmas, e desmontar o componente continua zerando marcas e extrato.

- [ ] **Passo 6: rodar a verificação completa**

Run: `rm -rf .vitest/json && rtk proxy npx vitest run` · Esperado: todos passam
Run: `npx tsc --noEmit` · Esperado: sem erro
Run: `npx eslint` · Esperado: sem erro
Run: `npx next build` · Esperado: build limpo

- [ ] **Passo 7: commit**

```bash
git add src/components/resultado-teto.tsx src/components/resultado-teto.test.tsx \
        src/components/disclaimers.test.tsx src/components/ponta-a-ponta.test.tsx \
        src/components/upload-cnis.tsx
git commit -m "feat(tela): uma pagina so, liderada pelas duas acoes"
```

---

### Task 10: remover as duas telas antigas

**Arquivos:**
- Remover: `src/components/veredito.tsx`, `src/components/veredito.test.tsx`,
  `src/components/conferencia.tsx`, `src/components/conferencia.test.tsx`

- [ ] **Passo 1: confirmar que nada mais importa os dois componentes**

Run: `rtk proxy grep -rn "veredito'\|conferencia'\|Conferencia\|<Veredito" src --include=*.tsx`
Esperado: nenhuma ocorrência fora dos quatro arquivos a remover. `@/lib/apresentacao/veredito`
(o módulo de dados) **continua**, e é um caminho diferente: não confundir.

- [ ] **Passo 2: remover os quatro arquivos**

```bash
git rm src/components/veredito.tsx src/components/veredito.test.tsx \
       src/components/conferencia.tsx src/components/conferencia.test.tsx
```

- [ ] **Passo 3: rodar a verificação completa**

Run: `rm -rf .vitest/json && rtk proxy npx vitest run` · Esperado: todos passam, sem os testes removidos
Run: `npx tsc --noEmit && npx eslint && npx next build` · Esperado: sem erro

- [ ] **Passo 4: conferir no navegador, com o extrato grande**

`npx next dev` e subir `extrato-remune2-exemplo.pdf.pdf`. Os números medidos no extrato real,
do handoff, servem de oráculo: 71 competências avaliadas, 425 fora do período, 16 acima do teto
→ 6 no prazo + 6 prescritos + 4 sem nada a pedir, e **menos** de 28 avisos na tela (o
agrupamento reduz os itens; a contagem no cabeçalho continua 28, agora com
`NATUREZA_INDEFINIDA` em gravidade média).

- [ ] **Passo 5: commit**

```bash
git commit -m "refactor: remove as duas telas antigas do resultado"
```
