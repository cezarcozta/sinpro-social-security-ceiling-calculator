# Manchete do resultado e extrato lido — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fazer a manchete da tela dizer **quantos e quais** meses rendem dinheiro no prazo, parar de afirmar "não encontramos mês acima do teto" quando houve, e mostrar o que foi lido do PDF.

**Architecture:** Nenhuma mudança no motor. Tudo sai de `derivarVeredito`, que ganha a partição exata das competências acima do teto em quatro baldes, e de `CnisExtrato`, que já traz filiado e vínculos e hoje não chega à tela. Três componentes novos (`Funil`, `ExtratoLido`) e dois reescritos (`Hoje`, `Acoes`).

**Tech Stack:** Next.js 16.4 (App Router), React 19, Tailwind 4, Vitest + Testing Library, TypeScript estrito.

**Spec:** `docs/mockups/tela-resultado.html` (mockup aprovado pelo Cesar em 01/12/2026, com os dois cenários rodados sobre os PDFs reais) e `docs/superpowers/specs/2026-12-01-tela-resultado-design.md` (§2 objetivos e anti-objetivos, §6.1 ordem da página, §6.2 os cinco estados do mapa).

## Global Constraints

- Dinheiro é **centavos inteiros** em todo lugar; formatar é só da camada de apresentação.
- Nenhum valor em dinheiro sai da tela fora do componente `<Dinheiro>`, com as três props obrigatórias. O `eslint.config.mjs` proíbe importar `@/lib/apresentacao/dinheiro` fora dele.
- `dataReferencia` é sempre **injetada**, nunca `new Date()` dentro de lógica testável.
- Rótulo de estado é **texto**, nunca só cor (baixa visão e impressão).
- O anti-objetivo da §2 continua valendo: nunca deixar o professor achar que a declaração ao RH devolve o passado.
- Nada de rota nova e nada de `sessionStorage`: PII fica em memória volátil.
- Textos em português do Brasil, segunda pessoa ("você"), sem jargão de sistema.
- Verificação completa de cada tarefa: `rtk proxy npx vitest run` + `npx tsc --noEmit` + `npx eslint`. O `rtk` engole o stdout do vitest — usar `rtk proxy`, e `rm -rf .vitest/json` antes de ler o JSON.

## Review Focus

Classes de entrada que a spec implica e que nenhuma tarefa exercitaria sozinha. Cada linha ganhou um teste na tarefa dona do código.

1. **Extrato em que todo mês acima do teto é divergente** — o funil tem que fechar mesmo assim, e a manchete não pode anunciar dinheiro que o professor negou. (Tarefa 1, Tarefa 2)
2. **Dinheiro no prazo fora da janela de 12 meses** — hoje a sangria vira `nenhuma` e a manchete esconde dinheiro pedível. A manchete tem que ser comandada pelo dinheiro, não pela janela. (Tarefa 2)
3. **Meses acima do teto com retenção zero e nada mais** — cenário B, hoje a tela afirma o oposto do que aconteceu. (Tarefa 2)
4. **Competência prescrita no mesmo dia da referência** — `diasRestantes === 0` ainda é no prazo; o texto não pode dizer "faltam 0 dias" como se tivesse vencido. (Tarefa 4)
5. **Extrato sem nome, sem CPF e com vínculo sem razão social** — `Filiado` tem todo campo opcional e `origem` pode faltar; o bloco não pode renderizar "undefined". (Tarefa 5)

---

### Task 1: A partição das competências acima do teto

Hoje `Acumulado` conta só o que tem dinheiro. A tela precisa saber **para onde foram** os meses que não têm, porque é a diferença entre 16 e 6 que confunde o professor.

**Files:**
- Modify: `src/lib/apresentacao/veredito.ts` (tipo `Acumulado` e `derivarAcumulado`)
- Test: `src/lib/apresentacao/veredito.test.ts`

**Interfaces:**
- Consumes: `ResultadoTeto`, `Marcas` (já existentes).
- Produces: `Acumulado` com cinco campos novos, consumidos pelas tarefas 2, 3 e 4:

```ts
export type Acumulado = {
  // campos atuais, inalterados:
  totalAPedirCentavos: number;
  mesesAPedir: number;
  totalPrescritoCentavos: number;
  mesesPrescritos: number;
  mesesUrgentes: number;
  competenciasDivergentes: string[];

  // novos:
  /** Competências avaliadas pelo motor. Denominador do funil. */
  mesesAvaliados: number;
  /** Toda competência com `excedeuTeto`, sem desconto por marca: a marca diz que o nosso
   *  **valor** está errado, não que o mês deixou de passar do teto. */
  mesesAcimaDoTeto: number;
  /** Acima do teto, sem marca "não bate", e `retidoAMaiorCentavos === 0`: fonte única que
   *  já parou no teto. Não há o que pedir. */
  mesesSemPedido: number;
  /** Acima do teto, com valor, marcados "não bate". Saem do total e voltam na conferência. */
  mesesReconferir: number;
  /** As competências de `mesesAPedir`, em ordem cronológica (13/AAAA depois de 12/AAAA). */
  competenciasAPedir: string[];
  /** Entre as de `competenciasAPedir`, a que vence primeiro. `undefined` se não há nenhuma. */
  prazoMaisCurto: { competencia: string; prescreveEm: string; diasRestantes: number } | undefined;
};
```

A partição é exata e um teste a fixa: `mesesSemPedido + mesesReconferir + mesesPrescritos + mesesAPedir === mesesAcimaDoTeto`. Ordem dos baldes, aplicada só a competências com `excedeuTeto`: marca "não bate" primeiro, depois `retidoAMaiorCentavos === 0`, depois `!prescricao.noPrazo`, e o resto é `mesesAPedir`.

`mesesAPedir`, `totalAPedirCentavos`, `mesesPrescritos` e `totalPrescritoCentavos` continuam saindo exatamente do cálculo de hoje — a partição se encaixa neles, não os recalcula.

- [ ] **Step 1: Escrever os testes que falham**

Em `src/lib/apresentacao/veredito.test.ts`, no `describe('derivarVeredito — o acumulado')`, usando os helpers `comp()` e `teto()` que já existem no arquivo:

```ts
it('parte as competências acima do teto em quatro baldes que somam o total', () => {
  const t = teto([
    comp('01/2026', { excesso: 5000 }),                      // a pedir
    comp('02/2026', { excesso: 0 }),                         // acima? não: sem excesso
    comp('03/2026', { excesso: 3000, noPrazo: false }),      // prescrito
    comp('04/2026', { excesso: 7000 }),                      // reconferir, pela marca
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
  expect(acumulado.competenciasAPedir).toEqual([]);
  expect(acumulado.prazoMaisCurto).toBeUndefined();
  expect(acumulado.mesesReconferir).toBe(2);
  expect(acumulado.mesesReconferir).toBe(acumulado.mesesAcimaDoTeto);
});

it('competenciasAPedir sai em ordem cronológica, com o 13º depois de dezembro', () => {
  const t = teto([
    comp('13/2025', { excesso: 1000 }),
    comp('07/2026', { excesso: 1000 }),
    comp('12/2025', { excesso: 1000 }),
  ]);
  const { acumulado } = derivarVeredito(t, {});
  expect(acumulado.competenciasAPedir).toEqual(['12/2025', '13/2025', '07/2026']);
});

it('prazoMaisCurto é o mês que vence primeiro entre os que dá para pedir', () => {
  const cedo = { ...comp('12/2021', { excesso: 804, urgente: true }) };
  cedo.prescricao = { prescreveEm: '2027-01-20', noPrazo: true, diasRestantes: 50, urgente: true };
  const tarde = comp('07/2026', { excesso: 1474 }); // diasRestantes 1796 pelo helper

  const { acumulado } = derivarVeredito(teto([tarde, cedo]), {});
  expect(acumulado.prazoMaisCurto).toEqual({
    competencia: '12/2021',
    prescreveEm: '2027-01-20',
    diasRestantes: 50,
  });
});

it('mesesAvaliados conta as competências que o motor avaliou', () => {
  const { acumulado } = derivarVeredito(teto([comp('01/2026'), comp('02/2026')]), {});
  expect(acumulado.mesesAvaliados).toBe(2);
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `rtk proxy npx vitest run src/lib/apresentacao/veredito.test.ts`
Expected: FAIL — as propriedades novas vêm `undefined`.

- [ ] **Step 3: Estender `Acumulado` e `derivarAcumulado` em `src/lib/apresentacao/veredito.ts`**

Reaproveitar os predicados `comValor` e `divergente` que já estão na função. Para a ordem cronológica, reaproveitar o `ordinal()` que já existe no módulo. `prazoMaisCurto` é o `reduce` do menor `prescricao.diasRestantes` entre as competências de `mesesAPedir`; empate fica com a primeira em ordem cronológica.

Atualizar o comentário do tipo dizendo por que `mesesAcimaDoTeto` ignora as marcas — é a mesma razão já escrita para `mesesComMultiplosVinculos`.

- [ ] **Step 4: Rodar e ver passar**

Run: `rtk proxy npx vitest run src/lib/apresentacao/veredito.test.ts && npx tsc --noEmit`
Expected: PASS nos dois. O teste de invariante que já existe ("sem nenhuma marca, os totais recompostos são idênticos ao resumo do motor") tem que continuar verde.

- [ ] **Step 5: Commit**

```bash
git add src/lib/apresentacao/veredito.ts src/lib/apresentacao/veredito.test.ts
git commit -m "feat: parte as competencias acima do teto em quatro baldes"
```

---

### Task 2: A manchete comandada pelo dinheiro

O defeito que o Cesar circulou em vermelho: a caixa do topo diz "passou em algum mês do último ano" quando sabemos exatamente quais. E o defeito gêmeo do cenário B: `sangria.tipo === 'nenhuma'` imprime "Não encontramos mês acima do teto" num extrato com 29 meses acima do teto.

A causa dos dois é a mesma — a manchete é comandada pela **janela de 12 meses**, e deveria ser comandada pelo **dinheiro**.

**Files:**
- Modify: `src/components/hoje.tsx`
- Test: `src/components/hoje.test.tsx`

**Interfaces:**
- Consumes: `Sangria` e `Acumulado` (Tarefa 1), `ResultadoCompetencia`.
- Produces: `<Hoje sangria={...} acumulado={...} competencia={...} />` — prop `acumulado` é nova e obrigatória. A Tarefa 5 não depende dela.

Precedência da manchete, nesta ordem (a primeira que casar vence):

| # | Condição | Título |
|---|---|---|
| 1 | `sangria.tipo === 'nadaAvaliado'` | Não foi possível avaliar seu extrato *(inalterado)* |
| 2 | `sangria.tipo === 'ativa'` | Você está pagando INSS a mais *(inalterado)* |
| 3 | `sangria.tipo === 'divergente'` | Você marcou este mês como divergente *(inalterado)* |
| 4 | `acumulado.mesesAPedir > 0` | Você passou do teto em N meses que ainda dá para pedir de volta |
| 5 | `acumulado.mesesAcimaDoTeto > 0` | Nada a pedir de volta — e isso não é erro de leitura |
| 6 | resto | Não encontramos mês acima do teto *(texto atual de `nenhuma`)* |

O caso 4 traz, nesta ordem: o total em `<Dinheiro natureza="estimado" elegibilidade="noPrazo">`, as competências de `acumulado.competenciasAPedir` nomeadas uma a uma, e a frase que diz que isso é passado e se pede na Receita, não com carta ao RH. O caso 5 traz a explicação do mockup: passar do teto com **uma** fonte pagadora não gera desconto a mais, porque ela já parou no teto.

Os casos 4 e 5 substituem os textos de `recente` e de `nenhuma` como manchete; a frase de `recente` sobre o último mês vira parágrafo secundário do caso 4 quando `sangria.tipo === 'recente'`.

- [ ] **Step 1: Escrever os testes que falham**

Em `src/components/hoje.test.tsx`, seguindo os helpers que o arquivo já usa:

```ts
it('com dinheiro no prazo, a manchete nomeia quantos meses e quais', () => {
  render(
    <Hoje
      sangria={{ tipo: 'recente', competencia: '11/2026' }}
      acumulado={acumulado({
        mesesAPedir: 6,
        totalAPedirCentavos: 19090,
        mesesAcimaDoTeto: 16,
        competenciasAPedir: ['12/2021', '07/2022', '07/2023', '07/2024', '07/2025', '07/2026'],
      })}
      competencia={undefined}
    />,
  );
  expect(screen.getByRole('heading').textContent).toContain('6 meses');
  expect(screen.getByText(/R\$\s*190,90/)).toBeTruthy();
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
  expect(screen.getByText(/29/)).toBeTruthy();
  // A explicação é o que impede o professor de achar que perdeu dinheiro.
  expect(screen.getByText(/uma fonte|fonte única|já parou no teto/i)).toBeTruthy();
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

it('todos os meses marcados "não bate" não anunciam dinheiro', () => {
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
  expect(screen.queryByText(/pedir de volta.*R\$/)).toBeNull();
});

it('a sangria ativa continua liderando, mesmo havendo acumulado', () => {
  render(
    <Hoje
      sangria={{ tipo: 'ativa', competencia: '11/2026', centavos: 11842, defasado: false }}
      acumulado={acumulado({ mesesAPedir: 6, totalAPedirCentavos: 19090 })}
      competencia={undefined}
    />,
  );
  expect(screen.getByRole('heading').textContent).toContain('pagando INSS a mais');
});
```

Antes dos testes, acrescentar a `src/lib/apresentacao/__fixtures__/gatilhos.ts` o helper exportado `acumulado(parcial?: Partial<Acumulado>): Acumulado`, que preenche os campos restantes com zero, `[]` e `undefined`. Sem ele cada teste repetiria onze campos, e as tarefas 3 e 4 precisam do mesmo helper — ele nasce compartilhado, não é movido depois.

- [ ] **Step 2: Rodar e ver falhar**

Run: `rtk proxy npx vitest run src/components/hoje.test.tsx`
Expected: FAIL — `Hoje` ainda não aceita `acumulado` e os títulos novos não existem.

- [ ] **Step 3: Reescrever `Hoje` em `src/components/hoje.tsx`**

Acrescentar a prop `acumulado: Acumulado`. Substituir a cadeia de ternários do título pela tabela de precedência acima — extrair uma função pura local `tituloDe(sangria, acumulado): string` em vez de aninhar seis ternários, porque a cadeia atual já está no limite do legível.

Manter intacto o parágrafo da sangria ativa, inclusive a frase em negrito de que a declaração não devolve o passado: é anti-objetivo da §2 e tem teste próprio.

- [ ] **Step 4: Rodar e ver passar**

Run: `rtk proxy npx vitest run src/components/hoje.test.tsx && npx tsc --noEmit`
Expected: PASS. `resultado-teto.tsx` ainda não passa `acumulado`, então o `tsc` vai acusar — corrigir a chamada em `resultado-teto.tsx` (`<Hoje ... acumulado={acumulado} />`; a variável já existe lá, desestruturada de `derivarVeredito`).

- [ ] **Step 5: Rodar a suíte inteira**

Run: `rm -rf .vitest/json && rtk proxy npx vitest run`
Expected: PASS. `ponta-a-ponta.test.tsx` cobre a tela toda e vai apanhar qualquer texto que outro teste fixava.

- [ ] **Step 6: Commit**

```bash
git add src/components/hoje.tsx src/components/hoje.test.tsx src/components/resultado-teto.tsx src/lib/apresentacao/__fixtures__/gatilhos.ts
git commit -m "feat: manchete comandada pelo dinheiro, nao pela janela de 12 meses"
```

---

### Task 3: O funil, que explica por que 16 viraram 6

**Files:**
- Create: `src/components/funil.tsx`
- Create: `src/components/funil.test.tsx`
- Modify: `src/components/resultado-teto.tsx` (nova seção `data-secao="funil"`, entre `hoje` e `acoes`)
- Modify: `src/components/ponta-a-ponta.test.tsx` (a ordem das seções é fixada por um teste)

**Interfaces:**
- Consumes: `Acumulado` (Tarefa 1).
- Produces: `<Funil acumulado={...} />`.

Quatro linhas, e cada uma só aparece quando conta mais de zero — exceto a última, que aparece sempre que há mês acima do teto:

| Sinal | Valor | Texto |
|---|---|---|
| | `mesesAcimaDoTeto` | meses em que a soma dos salários passou do teto, dos N avaliados |
| − | `mesesSemPedido` | passaram do teto mas não geraram desconto a mais — uma fonte pagadora só, que já parou no teto |
| − | `mesesPrescritos` | tinham valor, mas o prazo de cinco anos já venceu |
| − | `mesesReconferir` | você marcou como "não bate" e ficaram fora do total |
| = | `mesesAPedir` | com valor e dentro do prazo |

O bloco inteiro não renderiza (`null`) quando `mesesAcimaDoTeto === 0`: não há diferença para explicar.

- [ ] **Step 1: Escrever os testes que falham**

Em `src/components/funil.test.tsx`:

```ts
it('não renderiza nada quando nenhum mês passou do teto', () => {
  const { container } = render(<Funil acumulado={acumulado({ mesesAvaliados: 12 })} />);
  expect(container.textContent).toBe('');
});

it('mostra as quatro linhas e a conta fecha', () => {
  render(<Funil acumulado={acumulado({
    mesesAvaliados: 71, mesesAcimaDoTeto: 16, mesesSemPedido: 4,
    mesesPrescritos: 6, mesesAPedir: 6, totalAPedirCentavos: 19090,
  })} />);
  expect(screen.getByText(/16/)).toBeTruthy();
  expect(screen.getByText(/uma fonte pagadora só/i)).toBeTruthy();
  expect(screen.getByText(/cinco anos já venceu/i)).toBeTruthy();
});

it('omite a linha de reconferir quando não há mês marcado', () => {
  render(<Funil acumulado={acumulado({ mesesAcimaDoTeto: 2, mesesAPedir: 2 })} />);
  expect(screen.queryByText(/não bate/i)).toBeNull();
});
```

Importar o helper `acumulado()` de `@/lib/apresentacao/__fixtures__/gatilhos`, criado na Tarefa 2.

- [ ] **Step 2: Rodar e ver falhar**

Run: `rtk proxy npx vitest run src/components/funil.test.tsx`
Expected: FAIL com "Cannot find module './funil'".

- [ ] **Step 3: Implementar `Funil({ acumulado }: { acumulado: Acumulado }): ReactNode` em `src/components/funil.tsx`**

Montar as linhas como um array de `{ sinal, valor, texto }` e filtrar os zeros, em vez de quatro blocos condicionais em JSX. A barra proporcional do mockup é decoração: se entrar, `aria-hidden`, porque o número já está em texto.

- [ ] **Step 4: Ligar na tela e fixar a ordem**

Em `resultado-teto.tsx`, inserir `<div data-secao="funil"><Funil acumulado={acumulado} /></div>` entre as seções `hoje` e `acoes`, e acrescentar `'funil'` à lista esperada no teste de ordem das seções em `ponta-a-ponta.test.tsx`.

- [ ] **Step 5: Rodar e ver passar**

Run: `rm -rf .vitest/json && rtk proxy npx vitest run && npx tsc --noEmit && npx eslint`
Expected: PASS nos três.

- [ ] **Step 6: Commit**

```bash
git add src/components/funil.tsx src/components/funil.test.tsx src/components/resultado-teto.tsx src/components/ponta-a-ponta.test.tsx
git commit -m "feat: bloco do funil explicando a diferenca entre as contagens"
```

---

### Task 4: O prazo vira data, não "em até 90 dias"

"1 mês prescreve em até 90 dias" não diz **qual** mês nem **quando**. O professor não tem o que anotar na agenda.

**Files:**
- Modify: `src/lib/apresentacao/data.ts` (nova função `dataLegivel`)
- Modify: `src/components/acoes.tsx`
- Test: `src/lib/apresentacao/data.test.ts`, `src/components/acoes.test.tsx`

**Interfaces:**
- Consumes: `Acumulado.prazoMaisCurto` (Tarefa 1).
- Produces: `dataLegivel(iso: string): string` — `"2027-01-20"` → `"20/01/2027"`.

- [ ] **Step 1: Escrever os testes que falham**

Em `src/lib/apresentacao/data.test.ts`:

```ts
it('converte AAAA-MM-DD em DD/MM/AAAA', () => {
  expect(dataLegivel('2027-01-20')).toBe('20/01/2027');
});

it('não passa por Date, para não deslocar o dia por fuso', () => {
  expect(dataLegivel('2026-12-20')).toBe('20/12/2026');
  expect(dataLegivel('2026-01-01')).toBe('01/01/2026');
});
```

Em `src/components/acoes.test.tsx`:

```ts
it('o aviso de urgência nomeia o mês e a data em que ele vence', () => {
  render(<Acoes acumulado={acumulado({
    mesesAPedir: 6, totalAPedirCentavos: 19090, mesesUrgentes: 1,
    competenciasAPedir: ['12/2021'],
    prazoMaisCurto: { competencia: '12/2021', prescreveEm: '2027-01-20', diasRestantes: 50 },
  })} podeGerarDeclaracao={false} realce={false} onVerMesesNoPrazo={() => {}} />);

  const aviso = screen.getByText(/12\/2021/);
  expect(aviso.textContent).toContain('20/01/2027');
  expect(aviso.textContent).toContain('50');
});

it('vencendo hoje, diz que é o último dia, não "faltam 0 dias"', () => {
  render(<Acoes acumulado={acumulado({
    mesesAPedir: 1, totalAPedirCentavos: 804, mesesUrgentes: 1,
    competenciasAPedir: ['12/2021'],
    prazoMaisCurto: { competencia: '12/2021', prescreveEm: '2026-12-20', diasRestantes: 0 },
  })} podeGerarDeclaracao={false} realce={false} onVerMesesNoPrazo={() => {}} />);

  expect(screen.getByText(/último dia/i)).toBeTruthy();
});

it('sem mês urgente, não há aviso de prazo', () => {
  render(<Acoes acumulado={acumulado({ mesesAPedir: 2, totalAPedirCentavos: 5000 })}
    podeGerarDeclaracao={false} realce={false} onVerMesesNoPrazo={() => {}} />);
  expect(screen.queryByText(/prescreve|vence/i)).toBeNull();
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `rtk proxy npx vitest run src/lib/apresentacao/data.test.ts src/components/acoes.test.tsx`
Expected: FAIL — `dataLegivel` não existe e o texto atual não traz data.

- [ ] **Step 3: Implementar `dataLegivel` e trocar o texto em `Acoes`**

`dataLegivel` faz `split('-')` e remonta: nada de `new Date`, pela mesma razão documentada em `dataReferenciaLocal` — um fuso a oeste de Greenwich devolveria o dia anterior.

Em `acoes.tsx`, substituir o bloco de `mesesUrgentes` por um que leia `acumulado.prazoMaisCurto`. Texto com os três dados: competência, data e dias restantes; `diasRestantes === 0` troca "faltam N dias" por "é o último dia". Quando `mesesUrgentes > 1`, acrescentar que os outros vêm logo depois, nomeando só o primeiro.

- [ ] **Step 4: Rodar e ver passar**

Run: `rm -rf .vitest/json && rtk proxy npx vitest run && npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/apresentacao/data.ts src/lib/apresentacao/data.test.ts src/components/acoes.tsx src/components/acoes.test.tsx
git commit -m "feat: aviso de prescricao nomeia o mes e a data de vencimento"
```

---

### Task 5: O que lemos do seu PDF

O extrato traz nome, NIT, CPF, data de geração e a lista de vínculos com CNPJ e período. **Nada disso chega à tela hoje.** O professor não tem como saber se subiu o extrato certo, nem se os 20 vínculos foram lidos.

**Files:**
- Create: `src/components/extrato-lido.tsx`
- Create: `src/components/extrato-lido.test.tsx`
- Modify: `src/components/resultado-teto.tsx` (seção `data-secao="extrato-lido"`, antes de `rodape`)
- Modify: `src/components/ponta-a-ponta.test.tsx` (ordem das seções)

**Interfaces:**
- Consumes: `CnisExtrato` (`parse.extrato`, já disponível em `resultado-teto.tsx`), `nomeDoEmpregador` de `@/lib/apresentacao/fontes`.
- Produces: `<ExtratoLido extrato={...} aberto={...} />` — `aberto` segue o botão "Abrir todos os anos", como os outros `<details>` da tela.

Dois `<details>`, ambos nascendo fechados:

1. **Cabeçalho do extrato** — nome, NIT, CPF, nascimento, nome da mãe, gerado em. Todo campo de `Filiado` é opcional: campo ausente **não renderiza a linha**, nunca "undefined" nem "—". Abaixo, a frase de que esses dados servem só para preencher a declaração ao RH e não saem do navegador.
2. **Vínculos encontrados** — uma linha por vínculo, com `seq`, nome (de `nomeDoEmpregador(origem)`, omitido quando não houver), `codigoEmp`, período `dataInicio → dataFim`, natureza em português, e a contagem de meses lidos (`remuneracoes.length` ou `contribuicoes.length`). Sem data de fim, o período diz "em aberto". Sem nenhum mês, diz "sem valores no extrato" — é o caso dos quatro vínculos `NATUREZA_INDEFINIDA`, e ver isso aqui explica o aviso que o professor lê no acordeão.

Naturezas em português: `CLT` → "emprego com carteira", `CI_PRESTADOR` → "prestador de serviço", `CI_PROPRIO` → "recolhimento por conta própria". Mapa exaustivo com `Record<NaturezaVinculo, string>`, para que uma natureza nova pare de compilar.

- [ ] **Step 1: Escrever os testes que falham**

Em `src/components/extrato-lido.test.tsx`, usando `PARSE_GATILHOS` de `@/lib/apresentacao/__fixtures__/gatilhos`:

```ts
it('mostra o cabeçalho do extrato', () => {
  render(<ExtratoLido extrato={PARSE_GATILHOS.extrato} aberto />);
  expect(screen.getByText(/NIT/)).toBeTruthy();
});

it('campo ausente no cabeçalho não vira "undefined" nem linha vazia', () => {
  const extrato = { ...PARSE_GATILHOS.extrato, filiado: { nit: '120.77747.22-8' } };
  render(<ExtratoLido extrato={extrato} aberto />);
  expect(screen.queryByText(/undefined/)).toBeNull();
  expect(screen.queryByText(/^CPF$/)).toBeNull();
});

it('lista cada vínculo com período e quantos meses foram lidos', () => {
  render(<ExtratoLido extrato={PARSE_GATILHOS.extrato} aberto />);
  const vinculos = PARSE_GATILHOS.extrato.vinculos;
  expect(screen.getAllByRole('listitem').length).toBe(vinculos.length);
});

it('vínculo sem razão social mostra só o código, sem inventar nome', () => {
  const [primeiro, ...resto] = PARSE_GATILHOS.extrato.vinculos;
  const semNome = { ...primeiro, origem: undefined, codigoEmp: '03.779.133' };
  render(<ExtratoLido extrato={{ ...PARSE_GATILHOS.extrato, vinculos: [semNome, ...resto] }} aberto />);
  expect(screen.getByText(/03\.779\.133/)).toBeTruthy();
  expect(screen.queryByText(/undefined/)).toBeNull();
});

it('vínculo sem nenhuma competência diz que não trouxe valores', () => {
  const [primeiro, ...resto] = PARSE_GATILHOS.extrato.vinculos;
  const vazio = { ...primeiro, remuneracoes: [] };
  render(<ExtratoLido extrato={{ ...PARSE_GATILHOS.extrato, vinculos: [vazio, ...resto] }} aberto />);
  expect(screen.getByText(/sem valores/i)).toBeTruthy();
});

it('vínculo em aberto não imprime uma data de fim vazia', () => {
  const [primeiro, ...resto] = PARSE_GATILHOS.extrato.vinculos;
  const aberto = { ...primeiro, dataFim: undefined };
  render(<ExtratoLido extrato={{ ...PARSE_GATILHOS.extrato, vinculos: [aberto, ...resto] }} aberto />);
  expect(screen.getByText(/em aberto/i)).toBeTruthy();
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `rtk proxy npx vitest run src/components/extrato-lido.test.tsx`
Expected: FAIL com "Cannot find module './extrato-lido'".

- [ ] **Step 3: Implementar `ExtratoLido({ extrato, aberto })` em `src/components/extrato-lido.tsx`**

Seguir o padrão de `<details>` de `bloco-indicadores.tsx` e `meses-nao-avaliados.tsx`, que já respondem à prop `aberto`. A lista de vínculos é um `<ul>`/`<li>` de verdade, não `<div>`: o teste conta `listitem` e quem usa leitor de tela precisa saber quantos são.

- [ ] **Step 4: Ligar na tela**

Em `resultado-teto.tsx`, `<div data-secao="extrato-lido"><ExtratoLido extrato={parse.extrato} aberto={todosAbertos} /></div>` imediatamente antes da seção `rodape`; acrescentar `'extrato-lido'` à ordem esperada em `ponta-a-ponta.test.tsx`.

- [ ] **Step 5: Rodar a verificação completa**

Run: `rm -rf .vitest/json && rtk proxy npx vitest run && npx tsc --noEmit && npx eslint && npx next build`
Expected: PASS nos quatro.

- [ ] **Step 6: Commit**

```bash
git add src/components/extrato-lido.tsx src/components/extrato-lido.test.tsx src/components/resultado-teto.tsx src/components/ponta-a-ponta.test.tsx
git commit -m "feat: bloco com o cabecalho do extrato e a lista de vinculos lidos"
```

---

## Fora deste ciclo, de propósito

- **A tabela direta dos meses com valor** (a do mockup, separada da tabela do ano). `TabelaAno` já mostra o detalhe por fonte pagadora quando o mês está aberto, e o botão "Realçar esses N meses no mapa" já leva até lá. Acrescentar uma segunda tabela com o mesmo dado é duplicação antes de haver evidência de que o caminho atual não serve.
- **Recolher os meses prescritos no mapa.** Eles já saem riscados, em cinza, com rótulo em texto — a decisão 1 do Cesar, de cinco estados. O mockup não mudou isso.
- **`NATUREZA_INDEFINIDA` com gravidade alta** (aberta no handoff de 01/12). A Tarefa 5 torna o aviso compreensível ao mostrar que os vínculos existem e não têm valores; se depois disso ele ainda exagerar, é ciclo próprio.
- **O gráfico do funil como barra proporcional.** Entra como decoração `aria-hidden` ou não entra; o número em texto é o requisito.
