# Competências, não meses — e o prazo é outro recorte

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que o leitor do bloco principal entenda que os 71 são competências (meses **e** 13ºs) dentro de 2021–2026, e que esse período não é o prazo de cinco anos — que corre por recolhimento, mês a mês.

**Architecture:** Só cópia e uma prop. Duas tarefas em `src/components/bloco-principal.tsx`: trocar o substantivo nas quatro frases que dizem "meses avaliados", e acrescentar um `<details>` no fim do componente com a explicação e os links para a lei. Nenhuma mudança em `src/lib/`; nenhum número muda.

**Tech Stack:** Next.js (App Router), React, TypeScript, Tailwind, Vitest + Testing Library (jsdom).

**Spec:** `docs/superpowers/specs/2026-12-08-competencias-e-prazo-design.md`

## Global Constraints

- **Nada em `src/lib/teto/` muda.** Nenhum valor calculado é afetado.
- **Nenhum disclaimer sai do lugar** (§9 da spec da F2).
- O dobrável descreve **o que o motor faz hoje**: prazo contado do vencimento do recolhimento, dia 20 do mês seguinte à competência. Não antecipa a divergência registrada na última seção do design.
- URLs exatas, verificadas em 2026-12-08 (HTTP 200, sem redirecionar):
  - CTN: `https://www.planalto.gov.br/ccivil_03/leis/l5172compilado.htm`
  - LC 118/2005: `https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp118.htm`
- Links externos: `target="_blank"` e `rel="noreferrer"`.
- Rodar a suíte com `npx vitest run <arquivo>`.

## Review Focus

1. **`mesesAvaliados === 1`** — "1 competência", não "1 competências". Coberto no Passo 1 da Tarefa 1.
2. **Caso `limpo` com uma competência só** — a frase inteira concorda: "Em nenhuma das 1 competências" é o erro que o pluralizador sozinho não pega. Coberto no Passo 1 da Tarefa 1.
3. **O dobrável também precisa aparecer quando nada excedeu o teto.** É aí que o leitor vê "em nenhuma das 71 competências avaliadas" e faz a mesma conta 71 − 60. O bloco `Conta` não renderiza nesse caso (`mesesAcimaDoTeto > 0`), então o `<details>` **não** mora dentro de `Conta`: mora no fim de `BlocoPrincipal`, condicionado a `mesesAvaliados > 0`. Isto amplia a decisão do design, que o punha dentro de `Conta` — o motivo está aqui e vale conferir. Coberto nos Passos 1 e 6 da Tarefa 2.
4. **"Abrir todos os anos" tem que abrir o dobrável novo.** O teste existente em `resultado-teto.test.tsx` varre `document.querySelectorAll('details')` e exige `open === true` em todos; se a prop não for ligada, ele quebra — é a rede que já está no chão. Coberto no Passo 8 da Tarefa 2.
5. **Os links têm que ser âncoras de verdade, com `href`.** Numa explicação jurídica, um "link" que não leva a lugar nenhum é pior do que não ter link. Coberto no Passo 3 da Tarefa 2.

---

### Task 1: "Competência" no lugar de "mês" nas quatro frases

**Files:**
- Modify: `src/components/bloco-principal.tsx` (helper de plural; `Conta`, parágrafo de abertura e linha `acima`; casos `limpo` e `semPedido`)
- Test: `src/components/bloco-principal.test.tsx`

**Interfaces:**
- Produces: `const competencias = (n: number): string` em `bloco-principal.tsx`, irmão do `meses` que já existe — `1` → `"1 competência"`, `n` → `"n competências"`. O `meses` atual **continua existindo**: ele serve às frases sobre meses a pedir, que são meses de verdade.

- [ ] **Step 1: Write the failing tests**

Em `src/components/bloco-principal.test.tsx`, no `describe('BlocoPrincipal — a conta')`, substituir a asserção `toContain('71 meses')` do teste `'a conta parte dos meses avaliados, não de um número sem origem'` e acrescentar os casos de borda:

```tsx
it('a conta parte das competências avaliadas, não de um número sem origem', () => {
  montar({ sangria: { tipo: 'recente', competencia: '11/2026' }, acumulado: SEIS });
  const intro = screen.getByText(/dentro do período que esta calculadora cobre/i);
  expect(intro.textContent).toContain('71 competências');
  expect(intro.textContent).not.toContain('71 meses');
  expect(intro.textContent).toContain('16');
  // O 13º é a razão de 71 não ser um número de meses: ela fica na própria frase.
  expect(intro.textContent).toMatch(/13º/);
});

it('uma competência só não vira "1 competências"', () => {
  montar({ acumulado: acumulado({ mesesAvaliados: 1, mesesAcimaDoTeto: 1, mesesAPedir: 1 }) });
  expect(document.body.textContent).toContain('1 competência');
  expect(document.body.textContent).not.toContain('1 competências');
});

it('o caso limpo concorda no plural e na palavra', () => {
  montar({ acumulado: acumulado({ mesesAvaliados: 1 }) });
  const texto = document.body.textContent ?? '';
  expect(texto).toMatch(/na única competência avaliada/i);
  expect(texto).not.toMatch(/nenhum dos .* meses avaliados/i);
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/components/bloco-principal.test.tsx`
Expected: FAIL — as asserções de `'competências'` não casam; o texto ainda diz "meses".

- [ ] **Step 3: Implement**

Em `src/components/bloco-principal.tsx`:

1. Acrescentar `competencias(n)` ao lado de `meses(n)`, com o mesmo comentário de propósito.
2. Parágrafo de abertura de `Conta` — texto exato:

> Seu extrato trouxe **{competencias(mesesAvaliados)}** dentro do período que esta calculadora cobre, 2021 a 2026 — as mesmas do mapa aqui embaixo, onde o 13º tem coluna própria porque tem teto próprio. Em {mesesAcimaDoTeto} delas a soma dos seus salários passou do teto. Nem toda competência acima do teto vira dinheiro a pedir, e esta é a conta inteira:

(`**…**` é `<strong>`, como hoje.)

3. Linha `acima` da conta: `competências em que a soma dos seus salários passou do teto, das {mesesAvaliados} avaliadas`.
4. Caso `limpo`: `Em nenhuma das {mesesAvaliados} competências avaliadas a soma dos seus vínculos passou do teto do INSS.` — e, quando `mesesAvaliados === 1`, `Na única competência avaliada a soma dos seus vínculos não passou do teto do INSS.` O resto do parágrafo ("Vale conferir mês a mês de todo modo…") fica.
5. Caso `semPedido`: `Em {meses(mesesAcimaDoTeto)} das {mesesAvaliados} competências avaliadas …`. Aqui `meses()` fica: são meses acima do teto, não o universo avaliado.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/components/bloco-principal.test.tsx`
Expected: PASS, inclusive os testes antigos de `'não há conta quando nenhum mês passou do teto'` e `'com fonte única de verdade…'`.

- [ ] **Step 5: Run the whole suite and the types**

Run: `npx vitest run && npx tsc --noEmit`
Expected: PASS nos dois. `resultado-teto.test.tsx` e `disclaimers.test.tsx` passam por esse texto — se algum casava com "meses avaliados", ajustar a asserção, não o texto.

- [ ] **Step 6: Commit**

```bash
git add src/components/bloco-principal.tsx src/components/bloco-principal.test.tsx
git commit -m "fix: 71 nao sao meses, sao competencias"
```

---

### Task 2: O dobrável que separa o período coberto do prazo

**Files:**
- Modify: `src/components/bloco-principal.tsx` (novo componente local + prop `aberto`)
- Modify: `src/components/resultado-teto.tsx:98-107` (passar `aberto={todosAbertos}`)
- Test: `src/components/bloco-principal.test.tsx`, `src/components/resultado-teto.test.tsx`

**Interfaces:**
- Consumes: `competencias(n)` da Tarefa 1.
- Produces: `BlocoPrincipal` passa a aceitar `aberto: boolean` — obrigatória, não opcional: uma prop opcional aqui deixaria o `<details>` fechado no papel sem ninguém notar. Todo `montar()` do teste passa `aberto: false` por padrão.

- [ ] **Step 1: Write the failing tests**

Em `src/components/bloco-principal.test.tsx` (acrescentar `aberto` ao `montar`, com padrão `false`), num `describe` novo:

```tsx
describe('BlocoPrincipal — por que 2021 a 2026', () => {
  const abrir = () => screen.getByRole('group', { name: /por que o período é 2021 a 2026/i });

  it('explica os dois recortes e por que o 13º conta à parte', () => {
    montar({ acumulado: SEIS });
    const texto = abrir().textContent ?? '';
    expect(texto).toMatch(/dia 20 do mês seguinte/i);
    expect(texto).toMatch(/cinco anos/i);
    expect(texto).toMatch(/teto próprio/i);
  });

  it('leva à lei, nas duas fontes oficiais', () => {
    montar({ acumulado: SEIS });
    const ctn = screen.getByRole('link', { name: /art\. 168/i });
    const lc = screen.getByRole('link', { name: /118\/2005/i });
    expect(ctn.getAttribute('href')).toBe('https://www.planalto.gov.br/ccivil_03/leis/l5172compilado.htm');
    expect(lc.getAttribute('href')).toBe('https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp118.htm');
    for (const a of [ctn, lc]) {
      expect(a.getAttribute('target')).toBe('_blank');
      expect(a.getAttribute('rel')).toContain('noreferrer');
    }
  });

  it('aparece também quando nenhuma competência passou do teto', () => {
    montar({ acumulado: acumulado({ mesesAvaliados: 71 }) });
    expect(abrir()).toBeTruthy();
  });

  it('não aparece quando não houve competência avaliada', () => {
    montar({ sangria: SANGRIAS.nadaAvaliado, acumulado: acumulado({ mesesAvaliados: 0 }) });
    expect(screen.queryByRole('group', { name: /por que o período é 2021 a 2026/i })).toBeNull();
  });

  it('vem fechado, e "abrir todos" o abre', () => {
    const { rerender } = montarCru({ acumulado: SEIS, aberto: false });
    expect(document.querySelector('details')!.open).toBe(false);
    rerender(<BlocoPrincipal {...props({ acumulado: SEIS, aberto: true })} />);
    expect(document.querySelector('details')!.open).toBe(true);
  });
});
```

O último teste precisa de `rerender`: extrair de `montar` uma função que devolva o resultado de `render` (`montarCru`) e um `props(...)`, ou, mais simples, montar duas vezes com `cleanup()` entre as duas. Qualquer das duas serve.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/components/bloco-principal.test.tsx`
Expected: FAIL — não existe `role="group"` com esse nome.

- [ ] **Step 3: Implement the `<details>`**

Componente local `PorQueOPeriodo({ mesesAvaliados, aberto }: { mesesAvaliados: number; aberto: boolean })` em `bloco-principal.tsx`, no mesmo padrão visual de `MesesNaoAvaliados` (`<details open={aberto} className="rounded-lg border border-neutral-400 px-4 py-3">`, `<summary className="cursor-pointer font-medium">`). O `aria-label` do `<details>` é o que dá o nome acessível que os testes procuram.

Summary: `Por que o período é 2021 a 2026, se o prazo é de cinco anos?`

Corpo, texto exato (um `<p className="mt-2 text-base text-neutral-800">` por parágrafo):

> São dois recortes diferentes, e eles não coincidem.
>
> O **período coberto** é fixo: 2021 a 2026, os anos para os quais esta calculadora tem a tabela do teto. É de lá que saem as {competencias(mesesAvaliados)}.
>
> O **prazo de cinco anos** corre por recolhimento, não por ano civil. Cada competência tem a sua data: o recolhimento vence no dia 20 do mês seguinte, e o prazo acaba cinco anos depois disso. Por isso alguns meses de 2021 já venceram e outros ainda não — e a cada mês que passa, mais um sai. A data de cada mês aparece quando você abre o mês na tabela.
>
> O **13º conta à parte** porque tem teto próprio no mês em que é pago. É por isso que um ano pode trazer mais de 12 competências.
>
> A regra está no [art. 168, I, do Código Tributário Nacional][ctn], interpretado pelo [art. 3º da Lei Complementar 118/2005][lc118].

Os links sublinhados, no padrão de foco do projeto (`focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700`).

- [ ] **Step 4: Render it**

Em `BlocoPrincipal`, **no fim do `<section>`**, depois do bloco de "Meses a reconferir":

```tsx
{acumulado.mesesAvaliados > 0 && (
  <PorQueOPeriodo mesesAvaliados={acumulado.mesesAvaliados} aberto={aberto} />
)}
```

Acrescentar `aberto: boolean` às props de `BlocoPrincipal`, documentada com uma linha: ligada ao "Abrir todos os anos" porque o papel tem que trazer tudo (§6.5).

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx vitest run src/components/bloco-principal.test.tsx`
Expected: PASS.

- [ ] **Step 6: Wire it in `resultado-teto.tsx`**

Passar `aberto={todosAbertos}` ao `<BlocoPrincipal>` em `src/components/resultado-teto.tsx:98`.

- [ ] **Step 7: Run the types**

Run: `npx tsc --noEmit`
Expected: PASS — se falhar por prop faltando em algum ponto de montagem, é exatamente o aviso que a prop obrigatória existe para dar.

- [ ] **Step 8: Run the whole suite**

Run: `npx vitest run`
Expected: PASS, incluindo `'"abrir todos os anos" abre as tabelas de todos os anos, o acordeão de avisos e os meses não avaliados'` em `resultado-teto.test.tsx`, que varre todos os `<details>` e agora varre também este. Atualizar o nome desse teste para citar o dobrável novo.

- [ ] **Step 9: Lint**

Run: `npx eslint src/components/bloco-principal.tsx src/components/resultado-teto.tsx`
Expected: sem erros.

- [ ] **Step 10: Commit**

```bash
git add src/components/bloco-principal.tsx src/components/bloco-principal.test.tsx src/components/resultado-teto.tsx src/components/resultado-teto.test.tsx
git commit -m "feat: o periodo coberto nao e o prazo, e a tela leva a lei"
```
