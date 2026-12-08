# 71 não são 60: separar o período coberto do prazo de cinco anos

**Data:** 2026-12-08 · **Tamanho:** mudança pequena

## Intenção e o porquê

O Cesar leu a tela e fez esta conta: "são 5 anos que dá para pedir de volta, então por que
71 meses analisados? 11 a mais que 60". A conta é razoável e a tela a provocou. Duas causas,
somadas numa frase só:

1. **A palavra está errada.** `mesesAvaliados` conta `teto.competencias.length`, e o 13º é
   uma competência própria (`13/AAAA`), com teto isolado — o mapa já lhe dá coluna própria.
   Chamar isso de "meses" convida à aritmética de calendário.
2. **Os dois recortes aparecem colados.** A frase põe "o período que esta calculadora cobre
   (2021 a 2026)" e, três linhas abaixo, "o prazo de cinco anos já venceu", como se fossem o
   mesmo recorte. São independentes: o período é fixo (é onde há tabela do teto), e o prazo
   corre **por recolhimento** (`prescricaoDe`), mês a mês, saindo de baixo a cada mês que passa.

Se um leitor atento tropeça aqui, quem não é atento conclui que a conta está errada — e é a
conta que sustenta o número em dinheiro logo acima.

## Objetivos

- Que o leitor entenda, sem clicar em nada, que 71 são competências (meses **e** 13ºs) e que o
  período coberto não é o prazo.
- Que quem quiser a regra ache a regra, com link para a fonte oficial.

## Não-objetivos

- **Não** mexer no motor. Nenhum número muda.
- **Não** repetir a urgência: o bloco "o prazo que vence" já dá a data do mês mais curto, e a
  data de cada mês já aparece ao abrir o mês na tabela.
- **Não** listar as datas de prescrição de novo dentro do dobrável.

## Anti-objetivo

Um dobrável que vire aula de direito tributário. Se ele passar de uns poucos parágrafos, a
tela ganhou peso e não ganhou clareza.

## Abordagens consideradas

- **A — só o substantivo.** Trocar "meses" por "competências" nas quatro frases do bloco.
  Barato, mas não explica o 13º nem separa os recortes: a conta 71 − 60 continua de pé.
- **B — substantivo + uma linha separando os recortes.** Mata a confusão, mas deixa quem quer
  a regra sem onde ir.
- **C — B mais um "saiba mais" dobrável, com link para a regra.** **Escolhida pelo Cesar**,
  com o link pedido explicitamente. Mantém a frase principal curta e dá fundo a quem procura.

## O que muda

**1. O parágrafo que abre a conta** (`Conta`, `bloco-principal.tsx`):

> Seu extrato trouxe **71 competências** dentro do período que esta calculadora cobre, 2021 a
> 2026 — as mesmas do mapa aqui embaixo, onde o 13º tem coluna própria porque tem teto próprio.
> Em 16 delas a soma dos seus salários passou do teto. Nem toda competência acima do teto vira
> dinheiro a pedir, e esta é a conta inteira:

**2. As outras três frases com "meses avaliados"**: a linha `acima` da conta ("dos 71
avaliados"), o caso `limpo` e o caso `semPedido`. Passam a dizer "competências" / "avaliadas".

**3. Um `<details>` no fim do bloco `Conta`**, depois da lista e do parágrafo "Passar do teto
não é o problema". Mesmo padrão visual de `MesesNaoAvaliados`.

> **Por que o período é 2021 a 2026, se o prazo é de cinco anos?**
>
> São dois recortes diferentes, e eles não coincidem.
>
> O **período coberto** é fixo: 2021 a 2026, os anos para os quais esta calculadora tem a
> tabela do teto. É de lá que saem as 71 competências.
>
> O **prazo de cinco anos** corre por recolhimento, não por ano civil. Cada competência tem a
> sua data: o recolhimento vence no dia 20 do mês seguinte, e o prazo acaba cinco anos depois
> disso. Por isso alguns meses de 2021 já venceram e outros ainda não — e a cada mês que passa,
> mais um sai. A data de cada mês aparece quando você abre o mês na tabela.
>
> O **13º conta à parte** porque tem teto próprio no mês em que é pago. É por isso que um ano
> pode trazer mais de 12 competências.
>
> A regra está no [art. 168, I, do Código Tributário Nacional][ctn], interpretado pelo
> [art. 3º da Lei Complementar 118/2005][lc118].

Links (os dois carregam, verificados em 2026-12-08, HTTP 200 sem redirecionar):
`https://www.planalto.gov.br/ccivil_03/leis/l5172compilado.htm` e
`https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp118.htm`. Abrem em aba nova, com
`rel="noreferrer"`.

## Decisões minhas, para o Cesar conferir

- **O dobrável abre junto com "Abrir todos os anos".** O botão existe para que "o papel traga
  tudo" (§6.5); um explicador que não imprime contraria isso. Custa uma prop `aberto` em
  `BlocoPrincipal`, vinda do `todosAbertos` que já existe em `resultado-teto.tsx`.
- **Aparece sempre que o bloco `Conta` aparece**, inclusive quando não sobrou nada a pedir: é
  justamente aí que a pergunta "por que 71?" mais aparece.
- **O texto não fixa números no dobrável** além do "71", que vem de `mesesAvaliados`.

## Constrangimentos

- Tudo é cópia e uma prop. Nenhuma mudança em `src/lib/teto/`.
- `resultado-teto.test.tsx` fixa a ordem das seções por `data-secao`; o `<details>` vive dentro
  de `principal` e não cria seção nova.
- §9 da spec da F2: nada de disclaimer sai do lugar.

## Uma coisa que o Cesar precisa saber (fora de escopo, mas acesa por esta mudança)

O motor conta os cinco anos a partir do **vencimento do recolhimento** (dia 20 do mês seguinte
à competência). Já `docs/perguntas-ao-advogado.md` registra o prazo como contado "da data da
retenção" (CTN art. 168, I, e SC Cosit 125/2021) — que é mais cedo, dentro do próprio mês do
pagamento. Se a leitura estrita valer, o motor é até ~30 dias generoso demais, e o mês de borda
(hoje, 11/2021, com 12 dias) é exatamente onde isso machuca.

Esta mudança **não** resolve isso e não finge resolver: o dobrável descreve o que o motor faz
hoje. Mas, uma vez que a tela publica a regra, a divergência fica visível. Vale uma pergunta ao
advogado e, se for o caso, um ciclo próprio.
