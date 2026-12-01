# Pesquisa de 01/12/2026: mercado, processo e o texto do Anexo VIII

Feita antes de abrir a F4, a pedido do Cesar, com três perguntas: quem já vende esse serviço,
como é o processo de verdade (sobretudo o e-CAC), e onde dá para atuar junto a advogados e
contadores. No mesmo pedido, o público do produto deixou de ser "professores do Sinpro-ABC" e
passou a ser **qualquer pessoa com mais de uma fonte pagadora somando acima do teto** —
profissionais da saúde (enfermeiros, médicos com plantão e consultório) entram explicitamente.

Este arquivo existe para a F4 **não depender de busca na web**: os trechos literais que a
declaração e o cálculo precisam estão transcritos aqui.

---

## 1. O Anexo VIII, literal

Fonte: formulário publicado pela UFES, idêntico ao modelo da IN.

```
ANEXO VIII
REMUNERAÇÃO RECEBIDA EM OUTROS VÍNCULOS - ORDENAÇÃO PARA FINS DE DESCONTO

SEGURADO:
CPF:
DESTINATÁRIO:
CNPJ/CPF:
RAZÃO SOCIAL/NOME:

Declaro, sob as penas da lei, a ordem de precedência e as remunerações que foram ou serão
tributadas por outros empregadores, que devem ser observadas para fins de desconto de minha
contribuição à Seguridade Social, na forma prevista no § 1º do art. 36 da Instrução Normativa
RFB nº 2.110, de 2022:

Ordem | CNPJ/CPF | Categoria | Remuneração
  1   |          |           |
  2   |          |           |
  3   |          |           |

A remuneração tributada em outras empresas atingiu o limite máximo do salário de
contribuição?   Sim ( )  Não ( )

Assinatura e CPF do responsável pelas informações

Orientações de preenchimento:
Cabeçalho:
SEGURADO: nome do segurado declarante.
CPF: número de inscrição no CPF do segurado declarante.
DESTINATÁRIO: razão social ou nome do empregador que está recebendo a declaração.
CNPJ/CPF: número de inscrição no CNPJ ou CPF do empregador que está recebendo a declaração.
Quadro:
Coluna "ORDEM": informar a ordem para determinar a sequência de empregadores que efetuaram
ou efetuarão o desconto.
Coluna "CNPJ": informar o número de inscrição no CNPJ ou CPF do empregador.
Coluna "CATEGORIA": informar a categoria (empregado, empregado doméstico, trabalhador avulso
ou contribuinte individual).
Coluna "REMUNERAÇÃO": informar a remuneração que foi ou será tributada pelo empregador
informado.
```

**Consequências para a F4, já decididas pelo Cesar em 01/12/2026:**

- O campo **DESTINATÁRIO é essencial e entra na tela**. Isso **revisa** a decisão de 26/11/2026
  ("nenhum destinatário"), que era sobre não encaminhar o professor a sindicato, contador ou
  advogado. Destinatário aqui é outra coisa: é o empregador que recebe a declaração, exigido
  pelo art. 36, § 1º, III, e sem ele o documento não cumpre a norma.
- A categoria é campo do formulário, com quatro valores fechados: empregado, empregado
  doméstico, trabalhador avulso, contribuinte individual. O motor já classifica natureza de
  vínculo (F1.5) — é daí que a coluna sai.
- A pergunta "atingiu o limite máximo?" é Sim/Não, e o motor já sabe responder.
- A declaração é gerada **por destinatário**, não uma só: a ordem de precedência muda conforme
  quem recebe (quem recebe não se lista a si mesmo).

## 2. Art. 36 da IN RFB 2.110/2022, literal

```
Art. 36. O segurado empregado, inclusive o doméstico, que possuir mais de um vínculo, deverá
comunicar a todos os seus empregadores, mensalmente, a remuneração recebida até o limite
máximo do salário de contribuição, envolvendo todos os vínculos, a fim de que o empregador
possa apurar corretamente o salário de contribuição sobre o qual deverá incidir a contribuição
social previdenciária do segurado, bem como a alíquota a ser aplicada.

§ 1º Para o cumprimento do disposto neste artigo, o segurado deverá apresentar declaração,
conforme modelo constante do Anexo VIII, na qual deverão ser informados:
I - os empregadores, discriminados na ordem em que efetuaram ou efetuarão o desconto de sua
contribuição;
II - o valor sobre o qual é descontada a contribuição ou a declaração de que a remuneração
recebida atingiu o limite máximo do salário de contribuição; e
III - o nome empresarial da empresa ou empresas, com o número da inscrição no CNPJ, ou o nome
do empregador doméstico, com seu número de inscrição no Cadastro de Pessoas Físicas (CPF), que
efetuou ou efetuará o desconto sobre o valor declarado.

§ 2º Quando o segurado receber mensalmente remuneração igual ou superior ao limite máximo do
salário de contribuição, a declaração prevista no § 1º poderá abranger várias competências do
exercício, devendo ser renovada, após o período indicado na referida declaração ou ao término
do exercício em curso, ou ser cancelada, caso haja rescisão do contrato de trabalho, o que
ocorrer primeiro.

§ 3º O segurado deverá manter sob sua guarda cópia da declaração referida no § 1º, juntamente
com os comprovantes de pagamento, para fins de apresentação ao INSS ou à RFB, quando
solicitado.

§ 4º Aplicam-se, no que couber, as disposições deste artigo ao trabalhador avulso que,
concomitantemente, exerce atividade de segurado empregado ou empregado doméstico.
```

**O § 2º obriga um aviso de validade na tela**, decidido pelo Cesar em 01/12/2026: a declaração
não é eterna. Vence ao término do período indicado nela ou ao fim do exercício, o que vier
primeiro, e **tem de ser cancelada se o vínculo for rescindido**. Quem assina e esquece fica com
desconto errado no ano seguinte — e agora errado para menos, o que gera débito, não crédito.

O § 3º dá finalidade legal à folha de conferência imprimível que a F3 já produz: é a cópia que
o segurado precisa guardar com os comprovantes.

## 3. Art. 39: o mesmo formulário serve ao contribuinte individual

```
Art. 39. O contribuinte individual que prestar serviços a mais de uma empresa ou,
concomitantemente, exercer atividade como segurado empregado, empregado doméstico ou
trabalhador avulso, quando o total das remunerações recebidas no mês for superior ao limite
máximo do salário de contribuição, deverá, para efeito de controle do limite, informar o fato à
empresa em que isso ocorrer, mediante a apresentação do comprovante de pagamento, da declaração
prevista no § 1º do art. 36 ou do comprovante previsto no inciso V do caput do art. 27, conforme
o caso.

§ 2º Quando a prestação de serviços ocorrer de forma regular a pelo menos uma empresa, da qual
o segurado como contribuinte individual, empregado ou trabalhador avulso receba, mês a mês,
remuneração igual ou superior ao limite máximo do salário de contribuição, a declaração prevista
no § 1º do art. 36 poderá abranger várias competências do exercício, desde que identificadas
todas as competências a que se referir, e, quando for o caso, aquela ou aquelas empresas que
efetuarão o desconto até o limite máximo do salário de contribuição, devendo a referida
declaração ser renovada ao término do período nela indicado ou ao término do exercício em curso,
o que ocorrer primeiro.

§ 3º O segurado contribuinte individual é responsável pela apresentação da declaração prestada
na forma do § 1º do art. 36 e, na hipótese de, por qualquer razão, deixar de receber a
remuneração declarada ou receber remuneração inferior à informada na declaração, deverá recolher
a contribuição incidente sobre a soma das remunerações recebidas das empresas sobre as quais não
houve o desconto em face da declaração por ele prestada, observados os limites mínimo e [...]
```

Dois pontos para a F4: a declaração que cobre várias competências precisa **identificar todas as
competências a que se refere**; e o § 3º põe risco no declarante que declara remuneração que não
se confirma. É mais um motivo para o portão de conferência que a F3 fechou.

## 4. Art. 49, § 2º: a cascata que o motor implementa

```
§ 2º A apuração da contribuição descontada do segurado empregado, trabalhador avulso ou
contribuinte individual que presta serviços remunerados a mais de uma empresa ou
concomitantemente a empregador doméstico [...] será efetuada da seguinte forma:
[...]
II - a partir da competência de março de 2020:
a) tratando-se de serviços prestados apenas por segurados empregado, empregado doméstico ou
trabalhador avulso, cada empregador informado na declaração de que trata o § 1º do art. 36
aplicará as alíquotas sobre a remuneração devida ao segurado, observadas as faixas já tributadas
nas empresas anteriores, até o limite máximo do salário de contribuição, respeitado o disposto no
inciso II do caput do art. 35; e
b) tratando-se de serviços concomitantes prestados por segurados na condição de contribuinte
individual e nas condições de empregado, empregado doméstico ou trabalhador avulso:
1. à soma das remunerações como segurado empregado, empregado doméstico e trabalhador avulso,
aplica-se o disposto na alínea "a"; e
2. às demais remunerações decorrentes da atividade de contribuinte individual, aplicam-se os
procedimentos definidos no inciso III até o valor correspondente à diferença entre o limite
máximo do salário de contribuição e o somatório das remunerações recebidas na condição de
empregado, empregado doméstico ou trabalhador avulso; e
[...]
§ 6º Nas hipóteses previstas na alínea "b" do inciso I e na alínea "b" do inciso II do § 2º, a
remuneração recebida pelo segurado na condição de contribuinte individual será somada à
remuneração recebida na condição de segurado empregado, empregado doméstico ou trabalhador
avulso, para fins de observância do limite máximo do salário de contribuição, mas não para fins
de enquadramento na tabela de faixas salariais a que se refere o art. 35.
```

A ordem legal que `src/lib/teto/cascata.ts` implementa (CLT primeiro, contribuinte individual
sobre o que sobrar até o teto) é esta. **O § 6º é pendência nova a conferir:** a remuneração do
contribuinte individual soma para o teto, mas **não** para escolher a faixa da tabela do art. 35.
Se a cascata usa a soma total para enquadrar a camada do CI na tabela progressiva, há erro de
alíquota ali.

## 5. O PER/DCOMP Web, campo por campo

Fonte: roteiro oficial da Receita Federal, "PER/DCOMP Web: Contribuição Previdenciária Indevida
ou a Maior — Pessoa Física - Segurado da Previdência Social", versão 28/07/2026.

- **A hipótese é pré-listada pela Receita.** Na Justificativa do Pedido, uma das opções é
  "Contribuição acima do limite máximo (todas as categorias de segurados)". Não é tese: é item
  de formulário. O roteiro ressalva que a lista "não é exaustiva" e que o contribuinte deve
  verificar se está respaldado pela legislação antes de transmitir.
- **Um pedido por competência.** Literal: "Não é possível informar mais de uma competência em um
  mesmo PER/DCOMP. Se há mais de uma competência com crédito, será necessário fazer um
  PER/DCOMP para cada competência." Cinco anos podem virar até 60 pedidos.
- **Aba "Contribuições Descontadas"**, preenchida quando houve retenção na fonte. Por fonte
  pagadora: CPF/CNPJ de quem descontou (nunca o do próprio segurado); Remuneração Recebida;
  **Valor da Contribuição Descontada**, que é o total descontado, "e não apenas a parte indevida
  ou a maior". E: "Inclua todos os descontos sofridos, e não apenas os indevidos ou a maior."
- **Aba "Detalhamento GPS"** não se aplica a segurado empregado: ele não recolhe GPS, o
  empregador recolhe. Aplica-se a contribuinte individual, facultativo, especial e ao empregador
  doméstico.
- Pede **NIT de 11 dígitos** e **categoria do segurado**. Quando o crédito é das duas categorias
  ao mesmo tempo (CI e empregado), informa-se "Contribuinte Individual", mas as abas seguintes
  trazem as duas.
- **Competência**: no caso de retenção na fonte, é "o ano/mês a que se refere a remuneração
  recebida sobre a qual foi descontada a contribuição".
- **Prazo**: "O direito de solicitar o crédito se extingue após 5 anos, contados da data de
  arrecadação do pagamento ou da data da retenção (Lei nº 5.172/1966, art. 168, inciso I;
  Solução de Consulta Cosit nº 125/2021)." É por pagamento — o que `prescricao.ts` já faz.
- **Selic**: no pedido de restituição o crédito é corrigido, mas o valor atualizado não é
  calculado no PER/DCOMP Web, porque corre até a data do pagamento ao contribuinte. Em
  compensação, conta do 2º mês seguinte à competência.
- **Pagamento só ao próprio contribuinte**: conta em banco habilitado ou PIX com chave vinculada
  ao CPF dele. Exceções apenas para espólio, menor/incapaz e saída definitiva do país.
- **Procurador** (contador ou advogado) precisa de procuração por instrumento público ou
  particular.

**A lacuna de dado que isso revela:** o CNIS traz a remuneração por CNPJ, mas **não traz o valor
descontado**. Nosso motor estima a retenção a partir da remuneração e da tabela da competência.
O PER/DCOMP pede o valor real, por fonte pagadora. Logo a ferramenta entrega **estimativa e
triagem**; o preenchimento do pedido exige holerite, ou um passo em que o usuário informe os
descontos. Daí o **aviso de estimativa** que o Cesar mandou acrescentar em 01/12/2026.

## 6. Os três tipos de extrato CNIS

Fonte: página oficial do serviço em gov.br, "Emitir Extrato de Contribuição (CNIS)", última
modificação em 13/08/2026. A página diz que há "3 (três) tipos de extratos":

| Nome na tela do Meu INSS | Conteúdo | Serve para nós? |
|---|---|---|
| **Relações Previdenciárias** | só os períodos trabalhados e/ou contribuídos, sem valores | **não** |
| **Relações Previdenciárias e Remunerações** | os períodos mais os valores de remuneração | **sim, é o único** |
| **Ano Civil** | contribuições ano a ano, a partir de 11/2019 | não |

Exige conta gov.br de nível Bronze, Prata ou Ouro. O serviço é gratuito e o PDF sai na hora.

**Pendência aberta:** `parse-cnis.ts:122` só rejeita PDF que não seja "Extrato Previdenciário".
Se o tipo "Relações Previdenciárias" também carrega esse título, o parser lê os vínculos, não
encontra remuneração nenhuma e a tela diz "nada encontrado" em vez de "você baixou a versão
errada". Seria falso negativo silencioso — o mesmo erro que a F1.5 corrigiu. O Cesar vai baixar
os três extratos para testar antes de abrir a F4.

## 7. Mercado: quem já vende isso

| | Modelo | Preço | Quem executa |
|---|---|---|---|
| **RevisaPrev** | 100% digital, simulação grátis, "pague após receber" | não publica o percentual | escritório terceiro (Celso Faria Portela Pereira, Sociedade Individual de Advocacia); a RevisaPrev faz cálculo, documentação e contrato |
| **Resolvvi** | legaltech multiproduto, "só paga se ganhar", pede upload do CNIS | 30% numa página, 35% em outra | "advogado parceiro" não identificado; só casos até 60 salários mínimos, via RPV |

Três leituras:

- **Os dois vão por via judicial, não administrativa.** A Resolvvi fala em RPV e precatório e em
  processo de "3 anos ou mais"; a RevisaPrev afirma que o Tribunal separa na origem o valor do
  cliente e a taxa. Isso só existe em ação judicial. Na via administrativa a Receita paga apenas
  em conta do próprio contribuinte, então **nenhum intermediário consegue retirar o percentual
  na fonte**. Isso explica o desenho deles e condiciona qualquer modelo de cobrança nosso.
- **Nenhum dos dois automatiza o cálculo.** Vendem triagem mais encaminhamento humano. O
  diferencial técnico (cascata legal mês a mês, com a tabela de cada vigência) é nosso.
- **Os dois pedem o CNIS no servidor deles.** O processamento client-side deixa de ser só
  escrúpulo de LGPD e passa a ser argumento comercial.

Há precedente concreto com enfermeiro: o Juizado Especial Federal de Goiânia condenou o INSS a
devolver contribuições acima do teto de enfermeiro com dois vínculos concomitantes, de 04/2018 a
08/2022, tendo o CNIS como prova. É o que sustenta a ampliação do público para a saúde.

## 8. Onde dá para atuar com advogados e contadores

O que a norma permite:

- O **próprio segurado** tem legitimidade para pedir, mesmo não tendo sido ele quem recolheu.
- **Contador ou advogado** pode pedir como representante, com procuração pública ou particular.
- A restituição pode ficar condicionada à retificação da declaração do empregador
  (GFIP/DCTFWeb), "exceto quando o requerente não for responsável pela declaração". Se essa
  exceção basta para o empregado, é pergunta para advogado — está na lista enviada.

O limite ético, que restringe o modelo de negócio:

- Provimento OAB **205/2021** veda captação, definida como marketing ativo que induz à
  contratação ou estimula o litígio.
- O Tribunal de Ética da **OAB/SP** entendeu que plataforma que conecta advogado a cliente é
  captação indevida; banco de dados passivo é admissível.
- A **OAB-RJ** barrou intermediação por plataformas digitais: advogado pode contratar empresa de
  tecnologia, desde que ela não administre a atividade, não intermedeie clientela e não
  participe dos resultados econômicos. Comissão por indicação é vedada.
- Contraponto: juiz federal do DF negou ação da OAB contra a Resolvvi, entendendo que ela só
  intermedeia. Decisão isolada e anterior à norma do RJ.

Três modelos que não participam de resultado econômico de causa, e por isso são os candidatos:

1. **Licença da ferramenta ao profissional** — escritório contábil ou previdenciário usa com os
   clientes dele, cobrança por uso ou assinatura, nunca por êxito.
2. **Ferramenta gratuita ao segurado**, que gera o dossiê e leva a quem quiser.
3. **Convênio com entidade de classe** (sindicato, conselho, associação) como benefício aos
   associados.

## 9. Fontes

- Receita Federal, roteiro PER/DCOMP Web, Contribuição Previdenciária Indevida ou a Maior,
  Pessoa Física, v. 28/07/2026
- Receita Federal, Restituição de Contribuições Previdenciárias Federais
- IN RFB nº 2.110/2022, texto integral (visão multivigente, normas.receita.fazenda.gov.br)
- Anexo VIII da IN RFB 2.110/2022, formulário
- gov.br, Emitir Extrato de Contribuição (CNIS), modificada em 13/08/2026
- revisaprev.com.br/restituicao/ e resolvvi.com/restituicao-inss/
- Migalhas, Portal Comunique-se e DIAP sobre múltiplos vínculos e profissionais da saúde
- Migalhas e Amplo Jurídico sobre Provimento 205/2021, OAB/SP e OAB-RJ; JOTA sobre a ação da
  OAB contra a Resolvvi
