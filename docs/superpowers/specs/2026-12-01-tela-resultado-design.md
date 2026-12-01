# Design: a tela de resultado, e os vínculos que o parser perde

Data: 01/12/2026. Ciclo posterior ao PR #8, anterior à F4.

## 1. Intenção e o porquê

Cesar subiu um extrato real grande (21 vínculos) e a tela
devolveu, em ordem: uma parede de 29 avisos, um resumo que conta "16 meses acima do teto" sem
dizer **quais**, e um botão no fim da página levando à conferência. A frase dele:

> não fica claro em lugar algum qual mês e de onde as contribuições estão acima

Duas causas distintas, e só uma é de interface:

1. **O parser perde 5 dos 21 vínculos** nesse extrato. Quatro por um defeito de quebra de
   página; um por ser uma linha de benefício, que o CNIS lista junto dos vínculos. Os avisos
   repetidos que entopem o topo da tela são, em boa parte, esse defeito se repetindo.
2. **A informação que ele procurava já existe**, mas atrás de um botão e misturada a tudo: a
   tela de conferência mostra, por mês, soma, teto, excedente e **cada fonte pagadora com seu
   valor** — só que lista os 94 meses em sequência, sem hierarquia, com um par de rádios
   "Bate / Não bate" em cada um.

O objetivo é que a pessoa veja, em um segundo, **quais meses** passaram do teto e, em um
clique, **de onde** veio o excesso.

## 2. Objetivos, não-objetivos, anti-objetivos

**Objetivos**

- Responder "quais meses" sem clique nenhum.
- Responder "de onde" em um clique, com nome do empregador, não só CNPJ.
- Recuperar os 5 vínculos perdidos, ou dizer com precisão por que um deles não entra.
- Reduzir os avisos de uma parede para uma lista agrupada, fechada por padrão.

**Não-objetivos**

- A F4 (gerar o Anexo VIII). O botão aparece desabilitado, com "em breve".
- Ler o "Extrato Ano Civil" como entrada alternativa (adiado para depois da F4).
- Mudar o motor de cálculo. Nenhuma regra de teto muda aqui.
- Contabilizar competências de benefício no teto (ver §6.2).

**Anti-objetivos** — o que faria isto fracassar mesmo funcionando:

- Esconder aviso para a tela ficar limpa. O acordeão **fecha** os avisos; não os suprime, não
  os resume a ponto de perder o dado, e a contagem fica visível no cabeçalho fechado.
- Dar ao valor prescrito o mesmo peso do valor no prazo. Hoje a tela mostra R$ 790,02
  prescrito ao lado de R$ 190,90 no prazo, com a mesma tipografia, e o prescrito é maior: a
  primeira leitura é "tenho R$ 790 a receber", que é falso.
- Perder a frase "essa declaração não devolve o que já foi descontado".

## 3. Restrições

- **Client-side.** Nada sai do navegador. Nenhuma dependência nova de rede.
- **Dinheiro é inteiro.** Centavos inteiros e alíquotas em pontos-base, como no resto.
- **O portão de conferência continua no documento, não no número** (decisão da F3): a carta ao
  RH só sai de mês conferido. O redesenho não pode remover a marcação por mês.
- **Extratos reais ficam fora do git.** Entra no repositório uma **camada de texto anonimizada**
  do extrato de 21 vínculos, porque sem ela nada no repositório prova os dois números que
  definem sucesso: 5 vínculos recuperados e 29 avisos virando 12. Decisão de Cesar em
  01/12/2026. O PDF em si continua fora, e as guardas sobre PDFs reais seguem sob `skipIf`.
  **Sem deslocamento de datas nesta fixture** (segunda decisão de Cesar, no mesmo dia): o
  deslocamento de 10 anos usado na F1 joga as competências para fora da janela 2021–2026 e a
  fixture deixa de exercitar mapa, filtro e dinheiro. Ficam reais, portanto, as competências e
  os valores de remuneração; nome, CPF, NIT, CNPJ, matrícula, códigos e a data de nascimento
  são fictícios.
- A tela já é responsiva e tem folha de impressão (`conferencia.tsx`). Ambas precisam
  continuar funcionando.

## 4. Abordagens consideradas

### 4.1 Para a tela de conferência

Três formas foram desenhadas e mostradas no navegador:

| | O que era | Por que não |
|---|---|---|
| **A** Lista filtrada só nos meses acima do teto, um cartão cada | Resolve "quais", mas esconde os meses dentro do teto, que são justamente os que a pessoa precisa conferir contra o PDF para confiar no resultado | descartada |
| **B** Tabela densa por ano, uma linha por mês, expandindo o mês | Ótima para conferir, fraca para "quais meses" — ainda é rolagem | **escolhida como detalhe** |
| **C** Mapa anos × meses, clicar abre o detalhe | Responde "quais" de relance, inclusive a coluna do 13º | **escolhida como visão geral** |

**Escolhido: C por cima, B por baixo.** O mapa responde a pergunta; a tabela do ano serve para
conferir sem clicar dezesseis vezes.

### 4.2 Para a tela de resultado

| | O que era | Por que não |
|---|---|---|
| **A** Uma página só: veredito, mapa, tabela e conferência em sequência | — | **escolhida** |
| **B** Duas telas, mas o resumo nomeia os meses em etiquetas clicáveis | Mantém o botão que é a origem do problema | descartada |
| **C** Liderar pelas duas ações (parar agora / pedir de volta) | — | **escolhida** |

**Escolhido: A + C.** Uma página só, liderada pelas duas ações. O botão "Ver mês a mês e
conferir" deixa de existir: era ele que escondia a resposta atrás de um clique.

### 4.3 Para o defeito de quebra de página

| | O que era | Por que não |
|---|---|---|
| Recusar continuação cujo texto seja rótulo de coluna conhecido | Trata o sintoma; a linha continua classificada como dado | descartada |
| Olhar a próxima linha para decidir se esta é cabeçalho | `classificar` é por linha, sem lookahead; mudaria a assinatura e o contrato | descartada |
| **Reconhecer a linha de fragmentos de cabeçalho como ruído** | É o que ela é: a metade de cima de um cabeçalho de duas linhas | **escolhida** |

## 5. O defeito do parser, em detalhe

### 5.1 Quebra de página (4 vínculos perdidos)

O cabeçalho da tabela de vínculos vem em **duas linhas**:

```
p2 y=252 [dados            ] Matrícula do | Tipo Filiado no
p2 y=261 [cabecalho-vinculo] Seq. | NIT | Código Emp. | Origem do Vínculo | Trabalhador |
                              Vínculo | Data Início | Data Fim | Últ. Remun.
```

`classificar` só reconhece como `cabecalho-vinculo` a linha cujo **primeiro item é `Seq.`**. A
linha de cima cai em `dados`. O parser já conta com esse cabeçalho partido — é por isso que
`CAMPOS_VINCULO` mapeia `Vínculo → tipoFiliado` e `Trabalhador → matricula`, que são os
fragmentos da linha de baixo. O que ele não previu é o que a linha **de cima** faz quando a
página anterior terminou logo após uma linha de vínculo: o estado é `continuacao-vinculo`, a
célula `Tipo Filiado no` cai na coluna do tipo, e o tipo vira
`"Empregado ou Agente Público Tipo Filiado no"` — que não bate com nada, e o vínculo é
descartado com `LAYOUT_DESCONHECIDO`.

Atinge os vínculos 1, 4, 12 e 15 do extrato de teste: exatamente os que são o último da sua
página.

**Correção:** uma linha cujos itens sejam **todos** fragmentos de rótulo de cabeçalho conhecidos
é ruído. O conjunto conhecido é `{"Matrícula do", "Tipo Filiado no"}`; a comparação é por
conjunto, não por texto concatenado, porque a ordem em x varia entre extratos (no
"Relações Previdenciárias" sai `Tipo Filiado no | Matrícula do`; no completo, o inverso).

**Como falha aberto:** fragmento novo que o INSS crie não entra no conjunto, a linha continua
sendo `dados`, e o comportamento é o de hoje — ruim, mas avisado. Nunca silencioso.

### 5.1b Os números do extrato de teste, medidos

```
71 competências avaliadas (2021–2026) · 425 fora do período coberto
16 acima do teto
   12 com dinheiro a pedir  →  6 no prazo, 6 prescritos
    4 SEM nada a pedir      →  08/2021, 09/2021, 10/2021, 11/2021
```

Os quatro sem nada a pedir têm **uma fonte pagadora só**: ela já descontou até o teto, e
`cascata.ts` aplica `min(base_i, teto)` por fonte, então `excedeuTeto` é verdadeiro e
`retidoAMaiorCentavos` é zero. É daí que vêm os "16" de um lado da tela e os "6" do outro.
Hoje nada explica a diferença. **As 425 competências fora do período são o maior número da
página** e precisam aparecer (§6.6).

### 5.2 Linha de benefício (1 vínculo, 23 competências)

O CNIS lista benefícios na mesma tabela dos vínculos:

```
21 | <NIT> | 1880866371 | Benefício | 42 - APOSENTADORIA POR TEMPO DE ... | 17/06/2019 | 0 - ATIVO
```

As colunas não correspondem às de um vínculo de trabalho: `Origem do Vínculo` traz
`Benefício`, e onde estaria o tipo de filiado está a espécie do benefício. O parser lê
`tipoFiliado: ""`, emite `LAYOUT_DESCONHECIDO` e `BLOCO_PULADO` com 31 competências. (Medido de novo depois do
conserto da §5.1: são **23**. As 31 vinham do parser antigo, que atribuía errado as linhas na
quebra de página.)

**Decisão (minha, com a razão):** benefício **não entra no cálculo do teto**, e isso não é uma
limitação a consertar — é a regra certa. Benefício previdenciário não é salário de
contribuição; quem se aposenta e volta a trabalhar contribui sobre o trabalho, não sobre o
benefício. O que muda é **como** sai: em vez de dois avisos de alta gravidade dizendo que algo
não pôde ser lido, a linha passa a ser reconhecida e excluída de propósito, com um aviso de
gravidade média dizendo o que é e por que não entra.

Isto precisa de um código de aviso próprio (`BENEFICIO_IGNORADO`), porque `LAYOUT_DESCONHECIDO`
significa "não soubemos ler" e aqui soubemos.

**Forma no modelo (minha decisão):** a linha de benefício **não vira um `Vinculo`**. `Vinculo` é
união discriminada por `natureza`, com switches exaustivos em `teto/competencias.ts` e
`apresentacao/fontes.ts`; criar uma quarta natureza obrigaria os dois a tratar de um caso que
nunca deve entrar em cálculo. A linha é reconhecida, excluída de `vinculos`, e o aviso é o
canal que a torna visível. O parser pula o bloco inteiro — vínculo e tabela.

**`BLOCO_PULADO` é suprimido só neste caso**, porque aqui ele mentiria: as 31 competências não
"ficaram de fora porque não pôde ser lido", elas estão fora porque não são salário de
contribuição. O aviso `BENEFICIO_IGNORADO` diz quantas são. Em todos os outros casos
`BLOCO_PULADO` continua como está — suprimi-lo em geral violaria "falhar aberto".

**Detecção:** `Origem do Vínculo === "Benefício"`. Conferido no extrato de teste: a palavra
aparece uma vez só, nessa grafia. Grafia diferente cai no comportamento de hoje (aviso de
layout desconhecido), que é falhar aberto.

### 5.3 O que fica aberto, de propósito

- **`COMPETENCIA_DUPLICADA` seis vezes no vínculo 14.** Pode ser repetição legítima; o motor já
  decide por natureza. Não se mexe nisto agora, mas o agrupamento de avisos (§6.3) faz os seis
  virarem um item com a lista das competências.
- **Vínculos com 282 e 170 competências.** Plausível numa carreira longa (23 anos). Fora do
  período de cálculo, não afetam número nenhum. Não investigado.

## 6. A tela

### 6.1 Ordem da página

```
Calculadora de Teto Previdenciário
[faixa de privacidade]

[linha curta de alerta, só quando houver aviso de gravidade alta:
 "4 vínculos não entraram na conta — ver avisos" → leva ao acordeão]

HOJE
  ✓/⚠ veredito do último mês do extrato

O QUE DÁ PARA FAZER
  ┌ Parar o desconto a mais ┐  ┌ Pedir de volta o que já pagou ┐
  │ declaração ao RH        │  │ R$ X estimado, N meses no prazo│
  │ [Gerar declaração]      │  │ [Ver os N meses]               │
  └ (desabilitado: em breve)┘  └────────────────────────────────┘
  ⚠ prazo urgente, quando houver
  linha cinza: o que já prescreveu

ONDE VOCÊ PASSOU DO TETO     N lidos · N com mais de um vínculo · N acima
  [mapa anos × 13 colunas]
  [legenda]

<ANO SELECIONADO>            N meses acima · R$ X · N de N conferidos
  [tabela do ano, mês a mês, com o mês aberto expandido]

MESES NÃO AVALIADOS          N fora do período coberto (2021–2026)
  [lista compacta, recolhível]

[seção do MEI, quando houver DAS indevido]
[BlocoIndicadores: os indicadores informativos do INSS, fechado]

▸ Avisos                                             N

[rodapé: estimativa de triagem; privacidade; descartar e ler outro extrato]
```

### 6.2 O mapa

- Uma linha por ano, 13 colunas (jan…dez + 13º), do ano mais recente para o mais antigo.
- **Cinco estados por célula**, decididos por Cesar em 01/12/2026 depois de ver que 16, 12 e 6
  são números diferentes:

  | estado | significa | no extrato de teste |
  |---|---|---|
  | acima, com dinheiro no prazo | `excedeuTeto` e `retidoAMaior > 0` e `noPrazo` | 6 |
  | acima, com dinheiro prescrito | `excedeuTeto` e `retidoAMaior > 0` e não `noPrazo` | 6 |
  | acima, sem nada a pedir | `excedeuTeto` e `retidoAMaior === 0` (fonte única) | 4 |
  | dentro do teto | avaliado, não excedeu | 55 |
  | sem dado | competência fora do período coberto, ou ausente | 425 |

  A distinção entre os dois primeiros separa "você tem direito" de "você tinha". A do terceiro
  separa "passou do teto" de "há o que pedir" — era a confusão central da tela antiga.
- `MEI_DAS_INDEVIDO` é dinheiro indevido que de propósito não entra em `retidoAMaior`. **Não
  muda o estado da célula**; vive na sua própria seção (§6.1), como hoje. Misturá-lo ao mapa
  faria a cor significar duas regras diferentes.
- Cor nunca é o único portador: a célula acima do teto leva um glifo (▲ no prazo, △ prescrito),
  e tem `title`/`aria-label` com competência e situação.
- **Marca de conferido**: um glifo sobreposto na célula (✓ bate / ✗ não bate) e um contador no
  cabeçalho do ano ("6 de 16 conferidos"). Sem isto a marcação some ao fechar o mês, e o portão
  da F4 ("a carta só sai de mês conferido") fica impraticável em 71 competências.
- Clicar numa célula seleciona o ano e abre aquele mês na tabela abaixo.
- O ano que abre por padrão é o **mais recente com mês acima do teto**; não havendo nenhum, o
  ano mais recente do extrato.

### 6.3 Os avisos

- Um `<details>` fechado, rotulado **Avisos**, com a contagem no cabeçalho fechado, **no fim da
  página**.
- **Uma linha curta no topo quando houver aviso de gravidade alta**, com `role="alert"`, dizendo
  o tamanho do estrago e levando ao acordeão: "4 vínculos não entraram na conta — ver avisos".
  Decisão de Cesar em 01/12/2026: a §9 exige que a ressalva venha antes do número, e a parede de
  texto era o preço errado para isso. A linha paga o requisito; o acordeão guarda o detalhe.
  Sem aviso de gravidade alta, não há linha nenhuma no topo.
- **Avisos iguais são agrupados num item só.** Quatro `LAYOUT_DESCONHECIDO` idênticos viram
  "4 vínculos não puderam ser lidos", com a lista dos seqs na linha de detalhe. É isto que leva
  29 a 12 no extrato de teste.
- A gravidade continua visível (ponto vermelho / âmbar), e a ordem continua alta antes de média.
- Nada é suprimido: todo aviso aparece, agrupado.

### 6.4 A tabela do ano e o detalhe do mês

- Colunas: mês, soma do mês, teto, acima do teto, pago a mais. Meses acima do teto com faixa
  vermelha à esquerda (ou cinza, se prescritos).
- Clicar na linha expande o detalhe: fontes pagadoras com **nome do empregador** e CNPJ
  abaixo, soma, a nota de prescrição quando couber, e os rádios "Bate com o seu PDF".
- **Os rádios só existem no mês aberto.** Hoje são 71 pares na página.
- A linha do mês fechado mostra a marca de conferido (✓/✗), não os rádios.
- O 13º continua com a nota de teto próprio.

### 6.6 Meses não avaliados, MEI e indicadores

Os três blocos existem hoje e **continuam**, nas posições do §6.1. O primeiro é o mais
importante e quase se perdeu: hoje a lista de competências fora do período vive na tela de
conferência, atrás do botão que este ciclo elimina. No extrato de teste são **425** — mais do
que tudo que foi avaliado. Um extrato inteiramente anterior a 2021 (o caso da fixture atual do
repo) produziria um mapa vazio e nenhuma explicação se este bloco sumisse. Os textos cobrados
por `disclaimers.test.tsx` (`/fora do período coberto/`, `/2\.055/`, `/não está somado/`)
continuam valendo.

### 6.5 Decisões menores, minhas

- **"Ver os N meses" realça, não oculta.** Filtrar escondendo as outras células reintroduziria
  exatamente o motivo pelo qual a alternativa A foi descartada: a pessoa precisa dos meses
  dentro do teto para confiar no resultado. Então o botão **esmaece** tudo que não é "acima com
  dinheiro no prazo" e rola até o mapa, com um jeito óbvio de desfazer.
- **Nome do empregador:** vem de `Origem do Vínculo`, que às vezes é a razão social e às vezes
  um código. Quando não houver nome legível, mostra-se o CNPJ sozinho, como hoje. Nunca se
  inventa nome.
- **Impressão: o papel traz tudo.** Os meses no prazo atravessam cinco anos, então imprimir só
  o ano aberto seria inútil. O botão "Abrir todos os anos (para conferir ou imprimir)", que já
  existe em `conferencia.tsx`, **sobrevive** e passa a abrir também o acordeão de avisos e a
  lista de meses não avaliados. Forçar `<details>` aberto só pela folha de impressão já foi
  tentado e não é confiável — está comentado no componente.
- **Nome do empregador é campo novo, não troca de rótulo.** `FontePagadora.rotulo` fica como
  está, porque `textoDivergencia` o usa no registro que o professor guarda e `fontes.test.ts`
  tem invariante casando a soma das fontes com a base do motor. Entra um `nome?: string` ao
  lado. A regra de legibilidade: `Origem do Vínculo` serve como nome quando **contém pelo menos
  uma letra** e não é uma palavra-chave estrutural conhecida (`Benefício`); caso contrário
  mostra-se só o CNPJ, como hoje. Nunca se inventa nome.

## 7. Fases

Duas, nesta ordem, porque a tela depende de dados certos e de menos avisos:

1. **Parser:** o ruído de cabeçalho partido (§5.1) e o benefício (§5.2).
2. **Tela:** a página única (§6).

## 8. O que fica para quem implementa

- A estrutura de componentes: se o mapa é componente novo ao lado de `conferencia.tsx` ou se
  `conferencia.tsx` absorve a página inteira.
- Como o estado de ano/mês selecionado é guardado (`useState` no topo basta; não há rota).
- O agrupamento de avisos: onde vive (`apresentacao/avisos.ts` é o lugar natural) e qual é a
  chave de agrupamento.
- Tokens de cor concretos dentro da paleta já usada no projeto.
- Os testes, por TDD, como em todo o resto do repositório.
