# Tirar o ruído da tabela do ano — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tirar da tabela do ano as três repetições que a poluem — a natureza em cada célula, o teto idêntico em cada linha, e `dentro do teto` + `—` dizendo a mesma coisa — sem afrouxar a §9 ("nunca um número sozinho").

**Architecture:** O rótulo de natureza sobe para o `<th>`; `Dinheiro` ganha `rotuladoPor`, que é *o que o cabeçalho declarou*, e imprime só o que diverge disso. A coluna Teto sai da grade e vira enunciado **quando, e só quando**, todos os meses do ano têm o mesmo teto — derivado por `tetoUnicoDoAno`, nunca assumido. Linha dentro do teto funde as duas últimas células.

**Tech Stack:** Next 16 / React 19 / TypeScript / Tailwind / Vitest + Testing Library (jsdom).

**Spec:** `docs/superpowers/specs/2026-12-08-tabela-ano-ruido-design.md`
**Mockup da versão escolhida (B):** `docs/mockups/tabela-ano-ruido.html`

## Global Constraints

- Todo dinheiro na tela passa por `Dinheiro` (`eslint` proíbe importar `@/lib/apresentacao/dinheiro` em `components/` e `app/`). `natureza` e `elegibilidade` continuam **obrigatórias** em toda célula.
- Rótulo é **texto**, nunca só cor: parte do público tem baixa visão e a folha é impressa.
- Nada do que a tabela mostra hoje pode sumir da tela — só deixar de ser repetido.
- Nenhuma cor, família tipográfica ou dependência nova.
- Competência `13/AAAA` é linha própria, última do ano, e usa a tabela de dezembro.
- Textos exatos: `valor exato`, `estimado`, `lido do extrato`, `no prazo`, `prescrito`, `dentro do teto`, `nada a pedir`, e o enunciado `Teto de AAAA: R$ X por mês.` (+ ` O 13º tem teto próprio.` quando o ano tem 13º).

## Review Focus

- **Ano sem meses avaliados** (`linha.meses` vazio): `tetoUnicoDoAno` não pode produzir enunciado nenhum nem `R$ NaN`. → Task 2.
- **Mês acima do teto com `retidoAMaiorCentavos === 0`** ("nada a pedir"): tem valor em Acima do teto, então **não** pode ser fundido. → Task 5.
- **Mês prescrito com valor**: a elegibilidade diverge da declarada no cabeçalho, então `prescrito` tem de reaparecer na célula. → Task 3.
- **Impressão**: o enunciado do teto não pode ficar em `no-print` — na folha ele é a única ocorrência do teto. → Task 4.
- **Leitor de tela na célula fundida**: `colSpan={2}` quebra a associação com um dos cabeçalhos; a célula precisa dizer `dentro do teto` por extenso, não um glifo. → Task 5.

---

### Task 1: `Dinheiro` imprime só o que diverge do cabeçalho

**Files:**
- Modify: `src/components/dinheiro.tsx`
- Test: `src/components/dinheiro.test.tsx`

**Interfaces:**
- Produces:
  - `export type Declaracao = { natureza: Natureza; elegibilidade: Elegibilidade }`
  - `export function rotuloDe(natureza: Natureza, elegibilidade: Elegibilidade): string` — `"valor exato"`, `"estimado · no prazo"`, `"estimado"` quando a elegibilidade é `naoSeAplica`.
  - `Dinheiro` ganha a prop opcional `rotuladoPor?: Declaracao`. Sem ela, o comportamento de hoje, intacto.

- [ ] **Step 1: Write the failing tests** em `src/components/dinheiro.test.tsx`

```tsx
it('cabeçalho já disse tudo: a célula fica só com o número', () => {
  render(<Dinheiro centavos={695902} natureza="exato" elegibilidade="naoSeAplica"
    rotuladoPor={{ natureza: 'exato', elegibilidade: 'naoSeAplica' }} />);
  expect(screen.getByText('R$ 6.959,02')).toBeTruthy();
  expect(screen.queryByText(/exato/i)).toBeNull();
});

it('elegibilidade divergente reaparece sozinha, sem o ponto do meio', () => {
  render(<Dinheiro centavos={1474} natureza="estimado" elegibilidade="noPrazo"
    rotuladoPor={{ natureza: 'estimado', elegibilidade: 'naoSeAplica' }} />);
  expect(screen.getByText('no prazo')).toBeTruthy();
  expect(screen.queryByText(/estimado/i)).toBeNull();
});

it('natureza divergente reaparece inteira', () => {
  render(<Dinheiro centavos={300000} natureza="lido" elegibilidade="naoSeAplica"
    rotuladoPor={{ natureza: 'estimado', elegibilidade: 'naoSeAplica' }} />);
  expect(screen.getByText(/lido do extrato/i)).toBeTruthy();
});

it('sem rotuladoPor, nada muda', () => {
  render(<Dinheiro centavos={5878} natureza="estimado" elegibilidade="noPrazo" />);
  expect(screen.getByText(/estimado · no prazo/i)).toBeTruthy();
});

it('rotuloDe monta o texto que o cabeçalho vai imprimir', () => {
  expect(rotuloDe('exato', 'naoSeAplica')).toBe('valor exato');
  expect(rotuloDe('estimado', 'noPrazo')).toBe('estimado · no prazo');
});
```

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run src/components/dinheiro.test.tsx`
Expected: FAIL — `rotuloDe` não existe e `rotuladoPor` é ignorada.

- [ ] **Step 3: Implement em `src/components/dinheiro.tsx`**

Extraia os dicionários `NATUREZA`/`ELEGIBILIDADE` para `rotuloDe`. Em `Dinheiro`, calcule `mostraNatureza = rotuladoPor?.natureza !== natureza` e `mostraPrazo = prazo !== null && rotuladoPor?.elegibilidade !== elegibilidade`; junte as partes presentes com `' · '`; não havendo nenhuma, não renderize o `<span>` do rótulo. O `<span className="whitespace-nowrap ...">` do número fica como está — testes de outros arquivos dependem dele.

- [ ] **Step 4: Run to verify they pass**

Run: `npx vitest run src/components/dinheiro.test.tsx`
Expected: PASS, inclusive os seis testes que já existiam.

- [ ] **Step 5: Commit**

```bash
git add src/components/dinheiro.tsx src/components/dinheiro.test.tsx
git commit -m "feat: o Dinheiro imprime só o que o cabeçalho não disse"
```

---

### Task 2: `tetoUnicoDoAno`

**Files:**
- Modify: `src/lib/apresentacao/mapa.ts`
- Test: `src/lib/apresentacao/mapa.test.ts`

**Interfaces:**
- Consumes: `LinhaAno` (mesmo arquivo).
- Produces: `export function tetoUnicoDoAno(linha: LinhaAno): number | null` — os centavos quando **todos** os meses avaliados do ano têm o mesmo `tetoCentavos`; `null` quando há mais de um valor **ou** quando não há mês avaliado.

- [ ] **Step 1: Write the failing test** em `src/lib/apresentacao/mapa.test.ts`

```ts
const linhaDe = (ano: number) => montarMapa(RESULTADO_GATILHOS, {}).find((l) => l.ano === ano)!;

it('ano com um teto só devolve o teto', () => {
  const linha = linhaDe(2024);
  expect(tetoUnicoDoAno(linha)).toBe(linha.meses[0].tetoCentavos);
});

it('ano com dois tetos devolve null', () => {
  const linha = linhaDe(2024);
  const misturado = { ...linha, meses: [linha.meses[0], { ...linha.meses[1], tetoCentavos: 999999 }] };
  expect(tetoUnicoDoAno(misturado)).toBeNull();
});

it('ano sem mês avaliado devolve null', () => {
  expect(tetoUnicoDoAno({ ...linhaDe(2024), meses: [] })).toBeNull();
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `npx vitest run src/lib/apresentacao/mapa.test.ts`
Expected: FAIL — `tetoUnicoDoAno` não existe.

- [ ] **Step 3: Implement `tetoUnicoDoAno` em `src/lib/apresentacao/mapa.ts`**

Comentário no código dizendo por que a pergunta existe: `tabelaDe` resolve por competência, não por ano (2023 tem duas vigências), então "o teto do ano" é uma pergunta aos dados, não um fato.

- [ ] **Step 4: Run to verify it passes**

Run: `npx vitest run src/lib/apresentacao/mapa.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/apresentacao/mapa.ts src/lib/apresentacao/mapa.test.ts
git commit -m "feat: o teto do ano é pergunta aos dados, não fato"
```

---

### Task 3: natureza no cabeçalho, dinheiro à direita, colunas separadas

**Files:**
- Modify: `src/components/tabela-ano.tsx`
- Test: `src/components/tabela-ano.test.tsx`

**Interfaces:**
- Consumes: `rotuloDe`, `Declaracao`, `Dinheiro` (Task 1).
- Produces: uma constante module-local em `tabela-ano.tsx` — uma entrada por coluna de dinheiro, com `titulo: string` e `declaracao: Declaracao` — que `<th>` e células leem. Fonte única: cabeçalho e célula não podem divergir.

Declarações: Soma do mês `exato`/`naoSeAplica` · Teto `exato`/`naoSeAplica` · Acima do teto `exato`/`naoSeAplica` · Pago a mais `estimado`/`naoSeAplica`.

- [ ] **Step 1: Write the failing tests** em `src/components/tabela-ano.test.tsx`

```tsx
it('o cabeçalho carrega a natureza da coluna', () => {
  montar({ ano: 2024 });
  const cabecalhos = screen.getAllByRole('columnheader').map((h) => h.textContent);
  expect(cabecalhos[1]).toMatch(/Soma do mês.*valor exato/);
  expect(cabecalhos[cabecalhos.length - 1]).toMatch(/Pago a mais.*estimado/);
});

it('a célula não repete o que o cabeçalho já disse', () => {
  montar({ ano: 2024 });
  const linha = screen.getByRole('button', { name: /08\/2024/ }).closest('tr')!;
  expect(linha.textContent).toContain('R$ 9.500,00');
  expect(linha.textContent).not.toMatch(/valor exato/);
});

// Review Focus: a elegibilidade diverge da declarada, então reaparece.
it('o mês prescrito ainda diz "prescrito" na célula', () => {
  montar({ ano: 2021 });
  expect(screen.getByRole('button', { name: /02\/2021/ }).closest('tr')!.textContent)
    .toMatch(/prescrito/);
});

it('o mês no prazo diz "no prazo" na célula', () => {
  montar({ ano: 2026 });
  expect(screen.getByRole('button', { name: /09\/2026/ }).closest('tr')!.textContent)
    .toMatch(/no prazo/);
});

it('o mês não encosta na soma', () => {
  montar({ ano: 2024 });
  const td = screen.getByRole('button', { name: /08\/2024/ }).closest('td')!;
  expect(td.className).toMatch(/pr-4|px-/);
});
```

E **reescreva** o teste-guarda existente `'todo valor em dinheiro tem rótulo de natureza colado'` para o invariante novo, mantendo o nome do `it` o mais próximo possível do que diz hoje:

```tsx
it('todo valor em dinheiro é rotulado — pela célula ou pela coluna', () => {
  montar({ ano: 2026, competenciaAberta: '09/2026' });
  const cabecalhos = screen.getAllByRole('columnheader').map((h) => h.textContent ?? '');
  const natureza = /estimado|lido do extrato|valor exato/;
  for (const valor of document.querySelectorAll('tbody span.whitespace-nowrap')) {
    // O rótulo próprio é o do vizinho imediato, como no teste antigo — não o da célula
    // inteira, senão um "estimado" de outra fonte pagadora cobriria o valor ao lado.
    if (natureza.test(valor.parentElement!.textContent ?? '')) continue;
    expect(cabecalhos[valor.closest('td')!.cellIndex]).toMatch(natureza);
  }
});
```

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run src/components/tabela-ano.test.tsx`
Expected: FAIL — cabeçalhos ainda são só o título; células ainda repetem `valor exato`.

- [ ] **Step 3: Implement em `src/components/tabela-ano.tsx`**

Monte a constante de colunas; renderize cada `<th>` com o título e, abaixo dele, `rotuloDe(...)` num `<span className="block font-normal text-sm text-neutral-700">`; passe `rotuladoPor={coluna.declaracao}` em cada `<Dinheiro>` da linha. `text-right` nas colunas de dinheiro (`<th>` e `<td>`), `pr-4` em todas as células, Mês à esquerda. O teste existente `'colunas: mês, soma, teto...'` compara `textContent` exato: ajuste-o para os títulos novos com a natureza embutida.

- [ ] **Step 4: Run to verify they pass**

Run: `npx vitest run src/components/tabela-ano.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/components/tabela-ano.tsx src/components/tabela-ano.test.tsx
git commit -m "feat: a natureza do valor é da coluna, não de cada célula"
```

---

### Task 4: o teto sai da grade quando é um só no ano

**Files:**
- Modify: `src/components/tabela-ano.tsx`
- Test: `src/components/tabela-ano.test.tsx`

**Interfaces:**
- Consumes: `tetoUnicoDoAno` (Task 2); a constante de colunas (Task 3), de onde a coluna Teto passa a entrar ou não.

- [ ] **Step 1: Write the failing tests**

```tsx
it('ano de teto único: a coluna some e o teto vira enunciado', () => {
  montar({ ano: 2024 });
  expect(screen.getAllByRole('columnheader').map((h) => h.textContent))
    .not.toContainEqual(expect.stringMatching(/^Teto/));
  expect(screen.getByText(/Teto de 2024: R\$ 7\.786,02 por mês/)).toBeTruthy();
});

it('ano com 13º avisa que o 13º tem teto próprio', () => {
  montar({ ano: 2024 });
  expect(screen.getByText(/O 13º tem teto próprio/)).toBeTruthy();
});

// Review Focus: enunciado falso é pior que coluna repetida.
it('ano com dois tetos mantém a coluna e não enuncia nada', () => {
  const linha = montarMapa(RESULTADO_GATILHOS, {}).find((l) => l.ano === 2024)!;
  render(<TabelaAno linha={{ ...linha, meses: [linha.meses[0], { ...linha.meses[1], tetoCentavos: 999999 }] }}
    fontes={FONTES} marcas={{}} competenciaAberta={undefined} onAbrir={vi.fn()} onMarcar={vi.fn()} />);
  expect(screen.getAllByRole('columnheader').map((h) => h.textContent))
    .toContainEqual(expect.stringMatching(/^Teto/));
  expect(screen.queryByText(/Teto de 2024:/)).toBeNull();
});

// Review Focus: na folha impressa o enunciado é a única ocorrência do teto.
it('o enunciado do teto também sai no papel', () => {
  montar({ ano: 2024 });
  expect(screen.getByText(/Teto de 2024:/).closest('.no-print')).toBeNull();
});
```

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run src/components/tabela-ano.test.tsx`
Expected: FAIL — a coluna Teto está sempre lá e não há enunciado.

- [ ] **Step 3: Implement em `src/components/tabela-ano.tsx`**

`const tetoDoAno = tetoUnicoDoAno(linha)`. Havendo valor, tire a coluna Teto da lista de colunas e renderize, entre a linha de resumo do ano e a `<table>`, um `<p>` com `Teto de {linha.ano}: <Dinheiro centavos={tetoDoAno} natureza="exato" elegibilidade="naoSeAplica" /> por mês.`, seguido de ` O 13º tem teto próprio.` quando `linha.meses` tiver competência começando em `13/`. Sem valor, nada muda em relação à Task 3.

- [ ] **Step 4: Run to verify they pass**

Run: `npx vitest run src/components/tabela-ano.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/components/tabela-ano.tsx src/components/tabela-ano.test.tsx
git commit -m "feat: o teto do ano é enunciado, não coluna repetida"
```

---

### Task 5: linha dentro do teto funde as duas últimas células; o mês aberto parece aberto

**Files:**
- Modify: `src/components/tabela-ano.tsx`
- Test: `src/components/tabela-ano.test.tsx`

- [ ] **Step 1: Write the failing tests**

```tsx
it('mês dentro do teto diz isso uma vez só, numa célula fundida', () => {
  montar({ ano: 2024 });
  const linha = screen.getByRole('button', { name: /12\/2024/ }).closest('tr')!;
  const fundida = [...linha.querySelectorAll('td')].find((td) => td.colSpan === 2)!;
  expect(fundida.textContent).toBe('dentro do teto');
  expect(linha.textContent).not.toContain('—');
});

// Review Focus: tem valor em "Acima do teto", então não funde.
it('acima do teto sem nada a pedir mantém as duas células', () => {
  montar({ ano: 2025 });
  const linha = screen.getAllByRole('row').find((r) => /nada a pedir/.test(r.textContent ?? ''))!;
  expect([...linha.querySelectorAll('td')].some((td) => td.colSpan === 2)).toBe(false);
});

it('o mês aberto tem fundo próprio, e a linha do detalhe também', () => {
  montar({ ano: 2024, competenciaAberta: '08/2024' });
  const mes = screen.getByRole('button', { name: /08\/2024/ }).closest('tr')!;
  expect(mes.className).toMatch(/bg-neutral-100/);
  expect(screen.getByText(/Fontes pagadoras/).closest('tr')!.className).toMatch(/bg-neutral-100/);
});

it('fechado, o mês não tem fundo', () => {
  montar({ ano: 2024 });
  expect(screen.getByRole('button', { name: /08\/2024/ }).closest('tr')!.className)
    .not.toMatch(/bg-neutral-100/);
});
```

Se `RESULTADO_GATILHOS` não tiver mês "acima do teto sem nada a pedir" em 2025, encontre o ano que tem (estado `acimaSemPedido` em `montarMapa`) e use esse ano no teste; não invente fixture nova.

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run src/components/tabela-ano.test.tsx`
Expected: FAIL — hoje são sempre duas células, e a linha aberta não tem fundo.

- [ ] **Step 3: Implement em `src/components/tabela-ano.tsx`**

Na linha do mês: quando `!mes.excedeuTeto`, renderize uma só `<td colSpan={2} className="... text-right text-sm text-neutral-700">dentro do teto</td>` no lugar das duas últimas; caso contrário, as duas como hoje. Acrescente `bg-neutral-100` à linha do mês quando `aberto`, e à linha do detalhe; no `DetalheDoMes`, recuo com régua à esquerda (`border-l-2 border-neutral-300 pl-4`).

- [ ] **Step 4: Run to verify they pass**

Run: `npx vitest run src/components/tabela-ano.test.tsx`
Expected: PASS

- [ ] **Step 5: Verificar a suíte inteira e o lint**

Run: `npm test && npm run lint`
Expected: tudo passando — em especial `resultado-teto.test.tsx`, `bloco-principal.test.tsx` e `ponta-a-ponta.test.tsx`, que atravessam esta tabela.

- [ ] **Step 6: Commit**

```bash
git add src/components/tabela-ano.tsx src/components/tabela-ano.test.tsx
git commit -m "feat: linha magra para o mês comum, linha densa para o que importa"
```
