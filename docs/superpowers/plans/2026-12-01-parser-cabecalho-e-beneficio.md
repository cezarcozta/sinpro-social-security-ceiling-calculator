# Fase 1 — Parser: cabeçalho partido, benefício e fixture grande

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Recuperar os 5 vínculos que o parser perde no extrato de 21 vínculos, e pôr no repositório uma fixture anonimizada que prove isso.

**Architecture:** Duas correções independentes em `src/lib/cnis` — uma na classificação de linhas (`sections.ts`), outra na máquina de estados dos vínculos (`parse-cnis.ts`) — mais a generalização de `scripts/make-fixture.ts` para gerar uma segunda fixture sem que ninguém precise ler os dados reais. Nenhuma regra de cálculo muda.

**Tech Stack:** TypeScript, Next.js 16, vitest, pdfjs-dist. Sem dependência nova.

**Spec:** `docs/superpowers/specs/2026-12-01-tela-resultado-design.md` (§5.1, §5.2, §3)

## Global Constraints

- **Dinheiro é inteiro:** centavos inteiros, alíquotas em pontos-base. Nenhuma tarefa aqui toca dinheiro, mas vale se alguma precisar.
- **Falhar aberto:** nada é suprimido para a saída ficar limpa. Código ou grafia que não conhecemos vira aviso, nunca silêncio.
- **O repositório é público.** Nenhum dado real de extrato entra no git: nem nome, CPF, NIT, CNPJ, código de autenticação, nem data não deslocada. O PDF nunca é versionado (`*.pdf` no `.gitignore`).
- **TDD:** teste vermelho antes de código, sempre. O `tsc` não é opcional — o vitest não faz checagem de tipo, e o `Record` exaustivo de `apresentacao/avisos.ts` só reclama no `tsc`.
- **Antes de cada rodada de teste:** `rm -rf .vitest/json`. O proxy `rtk` engole o stdout do vitest e deixa um `output.json` velho, que já causou diagnóstico errado três vezes.
- Verificação de uma tarefa = `npx vitest run` (suíte inteira) + `npx tsc --noEmit` + `npx eslint`.

## Review Focus

Classes de entrada que a spec implica e que nenhuma tarefa exercitaria sozinha. Cada uma ganhou teste na tarefa que é dona do código.

1. **Fragmento de cabeçalho que o INSS criar e nós não conhecermos** — a linha volta a ser `dados` e o vínculo é descartado com aviso, como hoje. Nunca silêncio. (Tarefa 1)
2. **"Benefício" em grafia diferente** (maiúsculas, plural) — cai no comportamento de hoje, com aviso de layout desconhecido. (Tarefa 2)
3. **Benefício como único "vínculo" do extrato** — `vinculos` fica vazio e `NENHUM_VINCULO` precisa disparar, senão a tela volta a terminar em silêncio. (Tarefa 2)
4. **Página que termina logo após a linha de vínculo e cuja seguinte começa com tabela sem repetir o cabeçalho de colunas** — a correção da Tarefa 1 não pode quebrar `CABECALHO_REAPROVEITADO`. (Tarefa 1)
5. **Gerador de fixture rodado sem o mapa de anonimização, ou deixando PII para trás** — tem que falhar fechado, sem gravar arquivo. (Tarefa 3)

---

## File Structure

| Arquivo | Responsabilidade | Mudança |
|---|---|---|
| `src/lib/cnis/sections.ts` | classificar linhas | reconhecer a meia-linha de cabeçalho como ruído |
| `src/lib/cnis/sections.test.ts` | — | testes da classificação |
| `src/lib/cnis/parse-cnis.ts` | máquina de estados | reconhecer e excluir a linha de benefício |
| `src/lib/cnis/parse-cnis.test.ts` | — | testes sintéticos e de ponta a ponta |
| `src/lib/cnis/types.ts` | contratos | `BENEFICIO_IGNORADO` em `WarningCode` |
| `src/lib/apresentacao/avisos.ts` | frases de tela | frase do novo código (o `Record` exaustivo obriga) |
| `src/lib/apresentacao/avisos.test.ts` | — | contagem de frases |
| `scripts/make-fixture.ts` | gerar fixture anonimizada | aceitar saída e anonimizar estruturalmente |
| `src/lib/cnis/__fixtures__/extrato-grande.textlayer.json` | fixture nova | criar |

---

### Task 1: A meia-linha do cabeçalho de vínculos é ruído

O cabeçalho da tabela de vínculos vem em duas linhas. `classificar` só reconhece a de baixo, que começa com `Seq.`. A de cima — os fragmentos `Matrícula do` e `Tipo Filiado no` — cai em `dados`, e quando a página anterior terminou logo após uma linha de vínculo o estado é `continuacao-vinculo`: a célula `Tipo Filiado no` entra na coluna do tipo e o produz `"Empregado ou Agente Público Tipo Filiado no"`, que não bate com nada.

**Files:**
- Modify: `src/lib/cnis/sections.ts` (`RUIDO_EXATO` e `classificar`, linhas 13–53)
- Test: `src/lib/cnis/sections.test.ts`, `src/lib/cnis/parse-cnis.test.ts`

**Interfaces:**
- Consumes: `Row`, `TipoLinha` de `./types` e a assinatura atual `classificar(linha: Row): TipoLinha`.
- Produces: nenhuma assinatura nova. `classificar` passa a devolver `'ignorar'` para a meia-linha.

- [ ] **Step 1: Write the failing tests** em `src/lib/cnis/sections.test.ts`

```ts
const FRAGMENTOS = [
  ['ordem do extrato completo', [[488, 'Matrícula do'], [406, 'Tipo Filiado no']]],
  ['ordem do extrato de vínculos', [[406, 'Tipo Filiado no'], [488, 'Matrícula do']]],
  ['fragmento sozinho', [[406, 'Tipo Filiado no']]],
] as const;

it.each(FRAGMENTOS)('trata a meia-linha do cabeçalho de vínculos como ruído (%s)', (_, celulas) => {
  expect(classificar(linha(celulas))).toBe('ignorar');
});

it('uma linha que mistura fragmento e dado continua sendo dado', () => {
  expect(classificar(linha([[406, 'Tipo Filiado no'], [650, '01/2020']]))).toBe('dados');
});

// Review Focus 1: fragmento que o INSS criar e não conhecermos.
it('fragmento de cabeçalho desconhecido continua sendo dado, para falhar aberto', () => {
  expect(classificar(linha([[406, 'Rótulo Novo Do INSS']]))).toBe('dados');
});
```

`linha()` é o helper já existente no arquivo; reuse-o.

- [ ] **Step 2: Run to verify they fail**

Run: `rm -rf .vitest/json && npx vitest run src/lib/cnis/sections.test.ts`
Expected: os três primeiros FAIL com `expected 'dados' to be 'ignorar'`; o quarto já passa.

- [ ] **Step 3: Implement**

Em `src/lib/cnis/sections.ts`, acrescente

```ts
const FRAGMENTOS_CABECALHO: ReadonlySet<string> = new Set(['Matrícula do', 'Tipo Filiado no']);
```

e, em `classificar`, antes do `return 'dados'`, devolva `'ignorar'` quando **todos** os itens da linha pertencerem a esse conjunto. A comparação é por conjunto, item a item — nunca pelo texto concatenado, porque a ordem em x muda entre extratos. Documente no comentário por que o conjunto existe e que fragmento desconhecido cai em `dados` de propósito (falhar aberto).

- [ ] **Step 4: Run to verify they pass**

Run: `rm -rf .vitest/json && npx vitest run src/lib/cnis/sections.test.ts`
Expected: PASS

- [ ] **Step 5: Write the regression test for the page break** em `src/lib/cnis/parse-cnis.test.ts`

Use `extratoSintetico` com duas páginas, no padrão já usado no arquivo (`pagina1`/`pagina2`, veja a linha ~394): a página 1 termina com `CABECALHO_VINCULO` e uma linha de vínculo CLT cujo tipo quebra em `Empregado ou Agente` + `Público`; a página 2 começa com a meia-linha `[[488,'Matrícula do'],[406,'Tipo Filiado no']]`, depois `CABECALHO_VINCULO`, depois o segundo vínculo, a seção `Remunerações` e uma competência.

```ts
it('não engole o cabeçalho da página seguinte como tipo do vínculo anterior', () => {
  const { extrato: e, warnings: w } = montarExtrato([...pagina1, ...pagina2]);
  expect(e.vinculos.map((v) => v.seq)).toEqual([1, 2]);
  expect(e.vinculos[0].tipoFiliado).toBe(TIPO_FILIADO_CLT);
  expect(w.filter((a) => a.codigo === 'LAYOUT_DESCONHECIDO')).toEqual([]);
});
```

- [ ] **Step 6: Run to verify it fails, then passes**

Run: `rm -rf .vitest/json && npx vitest run src/lib/cnis/parse-cnis.test.ts`
Expected: já PASSA, porque o Step 3 corrigiu a causa. **Se passar, reverta o Step 3 em memória** (comente a linha nova), rode de novo e confirme que falha com o tipo contendo `Tipo Filiado no`; depois restaure. Um teste de regressão que nunca se viu falhar não prova nada.

- [ ] **Step 7: Guard `CABECALHO_REAPROVEITADO`** (Review Focus 4)

Rode `npx vitest run src/lib/cnis` inteiro e confirme que o teste existente de cabeçalho reaproveitado continua verde. Se cair, a correção está consumindo linha que ele precisava — conserte o código, não o teste.

- [ ] **Step 8: Verify and commit**

Run: `rm -rf .vitest/json && npx vitest run && npx tsc --noEmit && npx eslint`
Expected: tudo verde.

```bash
git add src/lib/cnis/sections.ts src/lib/cnis/sections.test.ts src/lib/cnis/parse-cnis.test.ts
git commit -m "fix(f1): o cabecalho da pagina seguinte virava o tipo do vinculo anterior"
```

---

### Task 2: A linha de benefício é reconhecida e excluída de propósito

O CNIS lista benefícios na mesma tabela dos vínculos, com `Origem do Vínculo === 'Benefício'` e a espécie do benefício onde estaria o tipo de filiado. Hoje saem dois avisos de gravidade alta dizendo que algo não pôde ser lido. Benefício não é salário de contribuição: a exclusão é a regra certa, e precisa sair dita assim.

**Files:**
- Modify: `src/lib/cnis/parse-cnis.ts` (ramo `aguardando-valores-vinculo`, ~linha 215)
- Modify: `src/lib/cnis/types.ts` (`WarningCode`)
- Modify: `src/lib/apresentacao/avisos.ts` (`FRASES`)
- Test: `src/lib/cnis/parse-cnis.test.ts`, `src/lib/apresentacao/avisos.test.ts`

**Interfaces:**
- Consumes: `ParseWarning`, `WarningCode` de `./types`.
- Produces: `WarningCode` ganha `'BENEFICIO_IGNORADO'`. A linha de benefício **não** vira um `Vinculo`: `Vinculo` segue com as três naturezas de hoje, e os switches exaustivos de `teto/competencias.ts` e `apresentacao/fontes.ts` não mudam.

- [ ] **Step 1: Write the failing tests** em `src/lib/cnis/parse-cnis.test.ts`

```ts
const LINHA_BENEFICIO: [number, Celula[]] = [
  214,
  [[42, '21'], [67, '123.45678.90-1'], [139, '1880866371'], [287, 'Benefício'],
   [554, '42 - APOSENTADORIA POR TEMPO DE CONTRIBUICAO'], [651, '17/06/2019'], [702, '0 - ATIVO']],
];

it('exclui o benefício do cálculo e diz que é um benefício', () => {
  const { extrato: e, warnings: w } = montarExtrato(
    extratoSintetico([
      CABECALHO_VINCULO, LINHA_VINCULO_CI,
      [251, [[54, 'Contribuições']]], cabecalhoProprio(267),
      [290, [[43, '01/2022'], [120, '15/02/2022'], [200, '55,00'], [300, '1.100,00']]],
      CABECALHO_VINCULO, LINHA_BENEFICIO,
      [400, [[54, 'Remunerações']]], CABECALHO_CLT_TABELA(420),
      [440, [[43, '03/2022'], [131, '2.500,00']]],
    ]),
  );
  expect(e.vinculos.map((v) => v.seq)).toEqual([1]);
  expect(w.map((a) => a.codigo)).toEqual(['BENEFICIO_IGNORADO']);
  expect(w[0].detalhe).toContain('1 competência');
});

it('benefício sozinho ainda emite NENHUM_VINCULO', () => {
  const { warnings: w } = montarExtrato(extratoSintetico([CABECALHO_VINCULO, LINHA_BENEFICIO]));
  expect(w.map((a) => a.codigo)).toEqual(['BENEFICIO_IGNORADO', 'NENHUM_VINCULO']);
});

it('grafia diferente de Benefício não é reconhecida, e isso vira aviso', () => {
  const outra: [number, Celula[]] = [214, [...LINHA_BENEFICIO[1]].map((c) =>
    c[1] === 'Benefício' ? [c[0], 'BENEFICIOS'] as Celula : c) as Celula[]];
  const { warnings: w } = montarExtrato(extratoSintetico([CABECALHO_VINCULO, outra]));
  expect(w.map((a) => a.codigo)).toContain('LAYOUT_DESCONHECIDO');
});
```

- [ ] **Step 2: Run to verify they fail**

Run: `rm -rf .vitest/json && npx vitest run src/lib/cnis/parse-cnis.test.ts`
Expected: FAIL — os códigos vêm `LAYOUT_DESCONHECIDO` e `BLOCO_PULADO`.

- [ ] **Step 3: Implement em `parse-cnis.ts`**

No ramo `aguardando-valores-vinculo`, **antes** da checagem de `tipoFiliado === '' || seq === 0`: quando `celulas['Origem do Vínculo'] === 'Benefício'`, emita `BENEFICIO_IGNORADO` com o seq e, no `detalhe`, a frase e a contagem de competências que ficaram de fora; então entre em `pulando` **sem** acumular `puladas`, para que `BLOCO_PULADO` não saia neste caso. A contagem do detalhe precisa das competências do bloco, que só são conhecidas ao fim dele: acumule-as como hoje e emita o aviso em `fecharPuladas`, com o código escolhido por uma flag do bloco corrente (`pulandoBeneficio`), em vez de emitir na hora. A supressão vale **só** para benefício; todo outro bloco pulado continua emitindo `BLOCO_PULADO`.

Comparação exata e sensível a maiúsculas: grafia diferente cai no caminho de hoje, que é falhar aberto.

- [ ] **Step 4: Add the warning code and the screen phrase**

Em `src/lib/cnis/types.ts`, acrescente `'BENEFICIO_IGNORADO'` a `WarningCode`, com comentário de uma linha dizendo que benefício não é salário de contribuição. Rode `npx tsc --noEmit` e confirme o erro em `apresentacao/avisos.ts` — é o `Record` exaustivo cobrando a frase. Suba a contagem em `avisos.test.ts` de 15 para 16, veja falhar, e só então acrescente a entrada em `FRASES`:

- gravidade: `'media'` (nada se perdeu; a exclusão é deliberada)
- frase: diz que o extrato traz um benefício, que ele não entra na conta do teto, e por quê. Sem conter o código, com mais de 20 caracteres e distinta das outras — `avisos.test.ts` cobra as três coisas.

- [ ] **Step 5: Run everything**

Run: `rm -rf .vitest/json && npx vitest run && npx tsc --noEmit && npx eslint`
Expected: tudo verde.

- [ ] **Step 6: Commit**

```bash
git add src/lib/cnis/parse-cnis.ts src/lib/cnis/parse-cnis.test.ts src/lib/cnis/types.ts src/lib/apresentacao/avisos.ts src/lib/apresentacao/avisos.test.ts
git commit -m "fix(f1): beneficio e excluido de proposito, nao por nao sabermos ler"
```

---

### Task 3: `make-fixture.ts` gera uma segunda fixture sem ninguém ler o dado real

Hoje o script grava num caminho fixo e depende de `anonimizacao.local.json`, um mapa escrito à mão. Para o extrato de 21 vínculos esse mapa teria ~25 entradas e exigiria que alguém lesse os nomes reais. A anonimização passa a ser **estrutural**: o script substitui documentos e nomes por valores fictícios determinísticos, derivados da posição, e o mapa manual continua existindo para o que as regras não pegarem.

**Files:**
- Modify: `scripts/make-fixture.ts`
- Create: `src/lib/cnis/__fixtures__/extrato-grande.textlayer.json` (saída do script)

**Interfaces:**
- Produces: `npx tsx scripts/make-fixture.ts <entrada.pdf> <saida.json>`. Sem o segundo argumento, mantém o caminho de hoje, para não quebrar o uso existente.

- [ ] **Step 1: Parametrizar a saída**

`SAIDA` passa a ser `process.argv[3] ?? 'src/lib/cnis/__fixtures__/extrato-exemplo.textlayer.json'`.

- [ ] **Step 2: Anonimização estrutural dos documentos**

Antes do mapa manual, substitua por regex, de forma determinística e estável entre rodadas (o mesmo valor real sempre vira o mesmo fictício, dentro de uma rodada): CNPJ, código CEI/CNO, CPF e NIT. Gere os fictícios por contador — `11.222.333/0001-81`, `11.222.334/0001-81`, … — e **acrescente cada um gerado a `PERMITIDOS`**, para que a verificação final do próprio script continue válida.

- [ ] **Step 3: Anonimização estrutural dos nomes**

Os nomes vivem em posições conhecidas: o valor logo após `Nome:` e `Nome da mãe:` na linha do filiado, e a célula `Origem do Vínculo` na linha de vínculo. Substitua-os por nomes fictícios determinísticos (`JOAO PROFESSOR DA SILVA`, `COLEGIO ALFA LTDA`, `COLEGIO BETA LTDA`, …), preservando duas propriedades que os testes vão precisar: **origem que é código numérico continua código numérico**, e a palavra `Benefício` **não** é substituída.

- [ ] **Step 4: Rodar e conferir que falha fechado** (Review Focus 5)

```bash
npx tsx scripts/make-fixture.ts extrato-remune2-exemplo.pdf.pdf src/lib/cnis/__fixtures__/extrato-grande.textlayer.json
```

Confirme, nesta ordem: (a) sem `anonimizacao.local.json` o script sai com erro e **não** grava; (b) com ele, grava; (c) `grep -c` por padrão de CPF/CNPJ real conhecido na saída devolve zero — a verificação de PII do próprio script já faz isso, e tem que estar passando.

- [ ] **Step 5: Conferência humana antes de versionar**

**Pare e peça ao Cesar para abrir a fixture e confirmar que nenhum nome, documento ou data real sobrou.** O script verifica formato, não semântica: um nome de empregador que a regra não pegou passaria. Esta é a única tarefa do plano cujo gate é humano, porque o repositório é público e o erro é irreversível.

- [ ] **Step 6: Commit**

```bash
git add scripts/make-fixture.ts src/lib/cnis/__fixtures__/extrato-grande.textlayer.json
git commit -m "test: fixture anonimizada do extrato de 21 vinculos"
```

---

### Task 4: O teste que fixa os números do extrato grande

**Files:**
- Test: `src/lib/cnis/parse-cnis.test.ts`

**Interfaces:**
- Consumes: a fixture da Tarefa 3 e `montarExtrato`.

- [ ] **Step 1: Write the test**

```ts
import grande from './__fixtures__/extrato-grande.textlayer.json';

describe('montarExtrato sobre o extrato de 21 vínculos', () => {
  const { extrato: e, warnings: w } = montarExtrato(grande as TextItem[]);

  it('lê todos os vínculos de trabalho e exclui só o benefício', () => {
    expect(e.vinculos).toHaveLength(20);
    expect(w.filter((a) => a.codigo === 'LAYOUT_DESCONHECIDO')).toEqual([]);
    expect(w.filter((a) => a.codigo === 'BLOCO_PULADO')).toEqual([]);
    expect(w.map((a) => a.codigo)).toContain('BENEFICIO_IGNORADO');
  });

  it('nenhum tipo de filiado carrega fragmento de cabeçalho', () => {
    for (const v of e.vinculos) expect(v.tipoFiliado).not.toContain('Tipo Filiado no');
  });
});
```

Os 20 são os 21 da tabela menos o benefício. **Se o número real divergir, confira antes de ajustar o teste:** pode ser outro vínculo ainda se perdendo, e aí o conserto é no código.

- [ ] **Step 2: Run**

Run: `rm -rf .vitest/json && npx vitest run src/lib/cnis/parse-cnis.test.ts`
Expected: PASS. Falhou? O número vem do parser, não do teste.

- [ ] **Step 3: Verify and commit**

Run: `rm -rf .vitest/json && npx vitest run && npx tsc --noEmit && npx eslint && npx next build`

```bash
git add src/lib/cnis/parse-cnis.test.ts
git commit -m "test: fixa os 20 vinculos e zero avisos de layout no extrato grande"
```

---

## Fora deste plano

A tela (§6 da spec) é a fase 2, com plano próprio. Também ficam de fora, por decisão da spec: ler o "Extrato Ano Civil" como entrada, as seis `COMPETENCIA_DUPLICADA` do vínculo 14 e os vínculos com 282 e 170 competências.
