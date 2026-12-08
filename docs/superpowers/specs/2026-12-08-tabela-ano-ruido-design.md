# Tirar o ruído da tabela do ano

Data: 2026-12-08 · escopo: mudança pequena · arquivos: `src/components/dinheiro.tsx`,
`src/components/tabela-ano.tsx` · mockup: `docs/mockups/tabela-ano-ruido.html` (versão B)

## Intenção e porquê

Num ano de 12 meses a tabela diz "valor exato" 30 vezes, repete o mesmo `R$ 8.475,55` 12
vezes na coluna Teto, e escreve `dentro do teto` e `—` lado a lado em 11 linhas — a mesma
frase duas vezes. O professor vê uma parede cinza uniforme, e o único mês que importa não
se destaca de nada. O ruído é o problema relatado; a navegação não é.

O princípio que organiza a correção: **a quantidade de tinta de uma linha é a importância
dela**. Onze linhas magras, uma densa.

Nenhuma das três repetições é dado do mês:

- **natureza** é propriedade da coluna. Soma, Teto e Acima do teto são sempre `exato`
  (aritmética do motor); Pago a mais é sempre `estimado`. O que varia de mês para mês é só
  a elegibilidade — `no prazo` / `prescrito`.
- **teto** é a regra contra a qual se lê, não um valor do mês, e não está no PDF do
  professor: vem da tabela da lei (`teto/tabelas.ts`).
- **`dentro do teto` + `—`** são a mesma informação em duas colunas.

## Objetivos

- O mês acima do teto é a linha com mais tinta da tabela, não uma entre iguais.
- A §9 da F2 continua estrutural: nenhum número aparece sem dizer o que é.
- Nenhuma informação sai da tela — só deixa de ser repetida.

## Não-objetivos

- Esconder ou colapsar os meses dentro do teto (resolve o problema de navegação, que não é
  este).
- Barra de proporção por linha: o `mapa-teto` já responde "quais meses"; ali seria enfeite.
- Trocar tipografia, palheta ou qualquer coisa fora desta tabela. Nenhuma cor nova.

## Anti-objetivos

- Abrir no `Dinheiro` uma porta pela qual alguém consiga, depois, renderizar número sem
  rótulo. Se a §9 voltar a depender de lembrete, a mudança falhou mesmo funcionando.
- **Enunciar um teto que não vale para todos os meses da linha.** `tabelaDe` resolve por
  competência, não por ano, e 2023 tem duas vigências: um ano com dois tetos tornaria a
  frase falsa.

## Restrições

- `no-restricted-imports` já impede formatar dinheiro fora do `Dinheiro`; fica.
- A folha de impressão da conferência depende de rótulo em texto, nunca só cor.
- `13/AAAA` é competência própria, última do ano (`apresentacao/anos.ts`), e usa a tabela
  de dezembro — não quebra a uniformidade do teto do ano.

## Abordagens consideradas

- **B — natureza no cabeçalho, teto no enunciado, colunas vazias fundidas** — escolhida.
  Tira as três camadas de repetição. Custo: a grade muda de forma conforme a linha (umas
  com quatro células, outras com duas) e o enunciado precisa ser derivado, não assumido.
- **A — só a natureza sobe para o cabeçalho.** Mudança mínima, grade intacta, mas deixa de
  pé as outras duas repetições, que juntas são maiores que a primeira.
- **Só tipografia** (rótulo menor e inline). Trata o sintoma. Entra junto da B.
- **Colapsar os meses dentro do teto.** Tira muito ruído, mas tira dado e resolve outro
  problema. Descartada.

## Como fica

```
2026  1 mês acima do teto
R$ 14,74 estimado · no prazo    0 de 13 conferidos
Teto de 2026: R$ 8.475,55 por mês. O 13º tem teto próprio.
───────────────────────────────────────────────────────────
Mês        Soma do mês   Acima do teto     Pago a mais
           valor exato   valor exato         estimado

01/2026    R$ 6.959,02             dentro do teto
07/2026    R$ 9.502,37     R$ 1.026,82   R$ 14,74 no prazo
13/2026    R$ 4.000,00             dentro do teto
```

## O desenho

1. **`Dinheiro` ganha a prop opcional `rotuladoPor`**, `{ natureza; elegibilidade }`: o que
   o cabeçalho da coluna **declara**. Renderiza só as partes em que a célula **difere** da
   declaração. Natureza e elegibilidade da célula continuam obrigatórias.

   O anti-objetivo morre por construção: não existe "não mostre o rótulo", existe "o
   cabeçalho diz X". Se a célula não for X, o rótulo reaparece sozinho; declaração errada
   no cabeçalho produz rótulo de volta, nunca número mudo.

2. **A tabela declara as colunas num só lugar.** Uma constante em `tabela-ano.tsx` dá
   título, natureza e elegibilidade de cada coluna de dinheiro; `<th>` e células leem dela,
   então não há como divergirem.
   - Soma do mês, Acima do teto: `exato` / `naoSeAplica` → célula fica só com o número.
   - Pago a mais: `estimado` / `naoSeAplica` → célula mostra "no prazo" ou "prescrito".

3. **O teto sai da grade quando é um só no ano.** A tabela calcula o conjunto de
   `tetoCentavos` dos meses do ano:
   - **um valor** → some a coluna Teto e enuncie acima da tabela: "Teto de AAAA: R$ X por
     mês." Se o ano tem 13º, a frase acrescenta "O 13º tem teto próprio.", que é o que o
     detalhe do mês já explica.
   - **mais de um** → a coluna Teto fica, com `rotuladoPor` como as outras. Nada de frase.

   O enunciado é derivado dos dados da linha, nunca de "teto é anual".

4. **Mês dentro do teto funde as duas colunas finais** numa célula só, `colSpan={2}`, com
   "dentro do teto" em cinza. O `—` desaparece. Mês acima do teto mantém as duas células
   preenchidas — é a diferença de forma que faz a linha pesar mais.

5. **Dinheiro alinhado à direita** nas colunas de valor, cabeçalho junto. A coluna vira uma
   régua: o mês que estoura é visivelmente o número mais longo.

6. **Espaçamento entre colunas.** `07/2026R$ 9.502,37` é falta de padding horizontal.
   Entra `pr-4` em `<th>` e `<td>`.

7. **O mês aberto parece aberto.** Fundo `bg-neutral-100` na linha do mês enquanto
   expandido e na linha do detalhe, e o detalhe recuado com uma régua à esquerda. A faixa
   vermelha continua significando só "acima do teto".

## O que fica a critério de quem implementa

Valores de padding, tom exato do fundo da linha aberta, nomes finais da prop e da
constante, e a redação exata do enunciado do teto. Os testes atuais de `tabela-ano` e
`dinheiro` dizem o que não pode quebrar; entram casos para: célula igual à coluna não
repete rótulo, célula diferente mostra, cabeçalho traz a natureza, ano com teto único
perde a coluna e ganha a frase, **ano com dois tetos mantém a coluna**, e linha dentro do
teto funde as duas últimas células.
