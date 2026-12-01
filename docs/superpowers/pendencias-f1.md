# Pendências conhecidas depois da F1

Registradas na revisão final da F1 (2026-11-18) e deliberadamente deixadas para depois.
Nenhuma bloqueia a F1; as duas primeiras seções são as que mais importam antes de o app
ir ao ar.

## Risco de validação: um único extrato real

O parser foi construído e validado contra **um** Extrato Previdenciário real. As defesas
atuais detectam **cabeçalho diferente** (`LAYOUT_DESCONHECIDO`, tipo de filiado
desconhecido, célula órfã). Nenhuma defesa detecta **dados diferentes sob cabeçalho
igual**.

Próximo ciclo, já decidido com o usuário: não haverá mais extratos reais, então os
cenários serão **sintetizados** por um builder de camada de texto — um helper de teste
que monta `TextItem[]` nas coordenadas reais medidas do extrato de exemplo. O extrato real
permanece como teste de geometria verdadeira. Cenários a cobrir:

1. **Dois vínculos CLT no mesmo mês**, com soma acima e abaixo do teto. É o caso central
   do produto e hoje não tem cobertura nenhuma: na única amostra, os dois vínculos CLT não
   se sobrepõem em mês nenhum (um termina em 06/2008, o outro começa em 01/2013).
   Corrigindo o registro: **há** sobreposição na amostra, descoberta na F1.5 — 06/2015 tem
   o vínculo 4 (CLT) e o 5 (prestador) ao mesmo tempo. O que não existe é sobreposição
   CLT+CLT.
2. **13º salário** (competência `13/AAAA`). O parser aceita `MM=13`, mas nenhuma fixture
   tem. O 13º tem teto isolado, então a F2 depende disso.
3. **Vínculo em aberto** (sem `Data Fim`) e **lacunas** de meses no meio do vínculo.
4. **Três vínculos simultâneos**, competência duplicada, e vínculo atravessando a quebra
   de página com grupos de colunas pela metade.

## Verificações de integridade que o próprio documento permite

- ~~**Completude por vínculo:**~~ **feito na F1.5** (`parse-cnis.test.ts`, "a contagem de
  competências bate com o intervalo de datas do vínculo" e "nenhum vínculo perde
  competências em silêncio").
- **Conferência contra "Valores Consolidados por Ano Civil":** essa seção traz o valor
  consolidado por mês, emitido pelo próprio INSS, dentro do mesmo documento. É um checksum
  nativo. Hoje a seção só é reconhecida como marcador de fim da varredura. Divergência
  deveria virar aviso alto, nunca um número silenciosamente menor.

## Produto

- **Fase de conferência na UI:** mostrar a tabela mês a mês e pedir ao professor que
  confira contra o PDF antes de usar o número; rotular o resultado como estimativa.
- **Canal de erro sem telemetria:** sem backend não há como saber que o parser falhou para
  alguém. Um botão "o resultado não bate" que gere um texto para o professor guardar e levar
  a quem for ajudá-lo — nenhum dado sai automaticamente.
- **Empregado Doméstico** hoje gera aviso em vez de entrar como CLT. É segurado empregado
  do RGPS e seu salário de contribuição entra no teto, então a escolha atual falha fechada
  (avisa) em vez de subestimar em silêncio. Decisão de produto pendente.
- **"Competências lidas"** soma registros, não meses distintos: com dois vínculos no mesmo
  mês o número fica maior que a quantidade de meses. Relevante para o dashboard da F3.

## Pendências depois da F1.5

Registradas na revisão final do branch `f1.5-naturezas-vinculo` (2026-11-19). As três
primeiras são decisões que a **F2 tem que tomar**, não defeitos do parser.

### Decisões que a F2 precisa tomar

- ~~**Competência duplicada chega duplicada.**~~ **decidido na F2**: a regra é por natureza,
  em `teto/competencias.ts` — `CLT` e `CI_PRESTADOR` no mesmo vínculo ficam com a primeira
  e emitem `DUPLICADA_DESCARTADA`; `CI_PROPRIO` soma. Registro original abaixo.

- **Competência duplicada chega duplicada.** O parser registra
  `COMPETENCIA_DUPLICADA` e entrega os dois registros, por decisão documentada em
  `types.ts`: descartar perderia dinheiro quando a repetição é legítima (duas guias no
  mesmo mês no recolhimento próprio somam de verdade). A F2 tem que decidir **por
  natureza** — somar em `CI_PROPRIO`, tratar como artefato de leitura em `CLT` e
  `CI_PRESTADOR`. Se a F2 só somar, uma duplicata de tabela CLT dobra a base do mês e
  inventa crédito, que é o erro mais caro que este produto pode cometer.
- **Avisos novos que a UI precisa saber exibir**, além dos da F1: `TABELA_DESCARTADA`
  (vínculo com duas tabelas de layouts diferentes — a lista da primeira não entra no
  resultado, e o aviso diz quais competências), `CABECALHO_REAPROVEITADO` (tabela
  continuou sem repetir o cabeçalho; as colunas da página anterior foram reaproveitadas)
  e `BLOCO_PULADO` (quantas competências ficaram de fora de um bloco ilegível). Todos se
  encaixam na regra "falhar aberto" da §9 da spec da F2.
- ~~**O texto da UI mente hoje.**~~ **corrigido na F2**: o aviso agora rotula cada vínculo
  pela natureza lida (`NATUREZA_LEGIVEL`) e afirma só que as competências contam para o
  teto, sem prometer um cálculo que aquela tela não exibe. Registro original abaixo.

- **O texto da UI mente hoje.** `upload-cnis.tsx` chama todo vínculo não-CLT de
  "contribuinte individual" — mas `TIPOS_NAO_CLT` aceita Trabalhador Avulso, Segurado
  Especial e Segurado Facultativo, que `naturezaPeloTipo` rotula `CI_PROPRIO` — e afirma
  que "o cálculo de teto considera todos eles", quando o motor ainda não existe. Corrigir
  junto com a F2, que é quando a frase passa a poder ser verdadeira.

### Defeitos pequenos, deliberadamente não corrigidos

- `NATUREZA_INDEFINIDA` diz "não tem tabela de competências" mesmo quando a tabela existia
  e não foi entendida; o usuário recebe dois avisos sobre a mesma causa, o segundo
  enganoso. Distinguir "nunca vi tabela" de "vi e não entendi".
- A costura de indicador quebrado em duas linhas não exige proximidade: `ultimoPorGrupo`
  é reiniciado a cada cabeçalho de tabela, mas um token em maiúsculas que caia sozinho na
  coluna `Indicadores` páginas depois ainda cola na última competência daquele grupo.
  Exigir mesma página, ou diferença de uma linha visual.
- `gruposComDado` identifica o grupo já consumido por identidade de objeto
  (`comCompetencia.some((g) => g.celulas === celulas)`): funciona, é frágil e é O(n²).
- `let vinculo = null as EmConstrucao | null` existe só para contornar o estreitamento do
  TS diante da atribuição dentro de `fecharPendente`, e `finalizar` carrega dois
  `eslint-disable`. Um objeto-container ou devolver o vínculo de `fecharPendente()`
  resolve sem cast.
- O comentário de `ORDEM` em `layouts.ts` sugere que a ordem resolve ambiguidade entre
  layouts; na prática os conjuntos de rótulos são disjuntos e a ordem é irrelevante. A
  constante ainda duplica as chaves de `NOMES_LAYOUT` (podia ser `Object.keys`).

### Classes de entrada agora cobertas

O builder de camada de texto sintética que a F1 deixou pendente **nasceu** na F1.5, pequeno,
em `parse-cnis.test.ts` (`extratoSintetico`). Já cobre: vínculo com duas tabelas, rótulo de
seção partido pelo PDF, tabela que continua sem repetir o cabeçalho de colunas, cabeçalho
de vínculo repetido no meio da tabela e bloco pulado. **Não** cobre ainda, e continua
pendente: dois vínculos CLT no mesmo mês, 13º (`13/AAAA`), vínculo em aberto e três
vínculos simultâneos.

## Técnicas, de baixo impacto

- `vitest.config.ts` dispara aviso do Vite (ESM carregado como CommonJS). Renomear para
  `.mts` ou declarar `"type": "module"` deixa a saída de teste limpa.
- O pdf.js emite aviso sobre `standardFontDataUrl`. Verificado na revisão final: os
  defaults do pdf.js são `null`, não URLs de CDN — nenhum request externo. É só ruído.
- Download do JSON: o `<a>` não é anexado ao DOM e a URL é revogada de imediato; funciona
  no Chromium, mas Firefox e Safari podem cancelar. Anexar, clicar, remover e revogar com
  `setTimeout`.
- Soltar o PDF fora da dropzone faz o navegador abrir o arquivo e sair do app.
- Acessibilidade: `role="region"` redundante; `role="alert"` sobrescreve a semântica do
  `<ul>`; `role="status"` montado já com conteúdo pode não ser anunciado; o contorno da
  dropzone fica abaixo de 3:1 (WCAG 1.4.11) — relevante para um público mais velho.
- Sem testes para `PDF_PROTEGIDO` e `SEM_CAMADA_DE_TEXTO`, nem para o wrapper `parseCnis`.
- O check positivo de PII do `make-fixture.ts` não tem padrão para nomes, então a
  substituição de nome é a única defesa para nome e nome da mãe.
- Navegadores não verificados: Firefox, Safari. Também não verificados: leitor de tela
  real e modo escuro do sistema.

## Pendências depois da F2

Registradas no fim da execução do plano da F2 (2026-11-19). O motor vive em
`src/lib/teto/` e é biblioteca pura: sem UI, sem I/O, sem `new Date()`.

### Bloqueia o app ir ao ar

- ~~**Tabelas de 2022 a 2025 vêm de fonte secundária.**~~ **Fechado em 19/11/2026.** As sete
  vigências foram conferidas em fonte primária, valor por valor — quatro limites de faixa e
  o teto de cada uma, 35 números — contra o texto das portarias (MTP/ME 12/2022; MPS/MF
  26/2023, Anexo II; MPS/MF 27/2023, Anexo II-A; MPS/MF 2/2024; MPS/MF 6/2025) e as páginas
  oficiais do INSS (tabela histórica, para 2021; tabela vigente, para 2026). **Zero
  divergências** — a fonte secundária estava correta nos cinco anos do meio. Um teste de
  fixação em `tabelas.test.ts` pina os valores com a portaria de origem em comentário, para
  que uma edição futura não os troque em silêncio. Ao acrescentar 2027, conferir do mesmo
  modo e anotar.
- **Os disclaimers da §9 da spec da F2 são requisito da F3**, não sugestão. Cada linha
  daquela tabela é acionada por um campo da saída (`camadas[].lido`,
  `prescricao.noPrazo`, `prescricao.urgente`, `ignoradasSemTabela`, `avisos`,
  `decimoTerceiro`, `achados`), justamente para que a F3 implemente a regra em vez de
  depender de alguém lembrar.

### Avisos novos que a F3 precisa saber exibir

Além dos da F1 e da F1.5, o motor emite: `DUPLICADA_DESCARTADA` (competência repetida na
mesma tabela CLT ou de prestador — ficou a primeira), `COMPETENCIA_INVALIDA` (competência
que não casa com `MM/AAAA`, fora do cálculo), `ALIQUOTA_DIVERGENTE` (a alíquota efetiva do
recolhimento próprio não bate com o que os indicadores prometem — não entendemos a linha),
`BASE_AUSENTE` (contribuição sem salário de contribuição; a camada não entra no total) e
`PRESCRICAO_INDETERMINADA`. Todos se encaixam na regra "falhar aberto".

### Decisões do motor que a F3 herda

- **O valor do DAS do MEI não entra em `totalAPedirCentavos`** e sai em
  `achados: MEI_DAS_INDEVIDO`, porque o caminho de restituição é o Anexo I da IN RFB
  2.055/2021 no e-CAC, não o PER/DCOMP Web. Exibir os dois somados mandaria o professor
  pedir pelo rito errado.
- **A camada com `BASE_AUSENTE` fica fora do total.** Falhar aberto no aviso, fechado no
  dinheiro: afirmar que todo o valor pago é indevido, quando falta justamente o dado que
  diria quanto era devido, seria inventar crédito.
- **A §6.1 da spec omite o `min(base_i, teto)` na camada do prestador.** O motor aplica o
  `min` nas três camadas; sem isso um professor com um único vínculo de prestador acima do
  teto apareceria com crédito inexistente. Corrigir a spec quando ela for revisada.

### Fora do escopo da F2, ainda abertas

- **`IREC-LC123-SUP`** (Plano Simplificado acima da base do mínimo, cujo excesso é
  restituível) não aparece na fixture e não é tratado. Candidato a achado próprio.
- **`PSC-MEN-SM` / `PSC-MEN-SM-EC103`** (salário de contribuição abaixo do mínimo) aparecem
  na fixture, inclusive em vínculo CLT, e não são tratados. Afetam agrupamento e
  complementação, não o teto.
- **`Valores Consolidados por Ano Civil`** continua sem uso como checksum. O motor da F2 é
  o consumidor natural dessa conferência: é um valor por mês emitido pelo próprio INSS,
  dentro do mesmo documento.
- **Procedimento de restituição divergente entre fontes** (PER/DCOMP Web vs. declaração
  anual de IR). Importa para o texto da F4.
- **Cenários de parser ainda sem fixture sintética**: dois vínculos CLT no mesmo mês, 13º
  (`13/AAAA`), vínculo em aberto e três vínculos simultâneos. O motor da F2 cobre os quatro
  com literais `CnisExtrato`, mas o caminho PDF → `CnisExtrato` não.

## Pendências depois da F3

Registradas no fim da execução do plano da F3 (2026-11-19). As telas vivem em
`src/components/` e a derivação em `src/lib/apresentacao/`, pura e sem React.

### Bloqueia o app ir ao ar

Nada. O único valor de espera do ciclo — o contato para onde a tela encaminhava o professor —
deixou de existir em 26/11/2026, junto com o encaminhamento: a tela não tem mais
destinatário, e os disclaimers da §9 mandam conferir os números contra o próprio extrato.

### Decisões da F3 que a F4 herda

- **O portão de conferência ainda não existe.** A §4.1 do design põe o portão no documento,
  não no número: a carta ao RH só deve sair de mês conferido. Como o botão da F4 está
  desabilitado, definir agora o que conta como "conferido" seria decidir pela F4 antes de
  saber de que meses ela fala. A F4 precisa fechar isso.
- **A declaração é prospectiva, e a tela diz isso em texto.** Se a F4 mudar o texto, não pode
  perder a frase "essa declaração não devolve o que já foi descontado": é o risco número um
  do produto.
- **O Anexo VIII pede dado que o CNIS não tem** — CNPJ e razão social do destinatário,
  remuneração atual por empregador e a **ordem** dos descontos (IN RFB 2.110/2022, art. 36
  §1º). `fontesPorCompetencia` já entrega uma linha por empregador com o código do CNIS; falta
  razão social, ordem e a confirmação da remuneração atual.
- **O texto de divergência não leva CNPJ**, por decisão de privacidade tomada na execução: um
  CNPJ de escola do Grande ABC reidentifica o professor. Se a F4 precisar do CNPJ num texto
  que sai do dispositivo, é decisão nova. O texto também não tem destinatário: desde
  26/11/2026 ele é "para guardar", não "para enviar".

### Abertas, não bloqueantes

- **Tema escuro** fora de escopo por decisão (§5.5 do design). `color-scheme: light` fixa o
  comportamento em vez de deixá-lo meio-implementado. Fazer tema escuro de verdade é um
  ciclo próprio, e os cartões brancos e as faixas de aviso precisariam de par escuro.
- **Gráfico por ano** derivável de `agruparPorAno` sem mudar arquitetura. A `AGENTS.md` §F3
  pede "gráfico **ou** tabela expansível", e a tabela cumpre.
- **Firefox, Safari e leitor de tela reais** continuam não verificados — e agora pesam mais,
  porque a F3 introduziu formulário (radio por competência, `<textarea>`, `<details>`).
  Verificado em teste: papel acessível, nome acessível por `<legend>`, navegação por teclado
  nativa. Não verificado: como um leitor de tela real anuncia 286 elementos de formulário num
  extrato longo.
- **Impressão não foi vista num navegador.** A folha `@media print` está escrita e os
  controles marcados `.no-print`, mas ninguém imprimiu. É o item de menor prioridade do
  ciclo, declarado assim no design.
- ~~**Falta tradução para os indicadores do INSS.**~~ **Fechado em 26/11/2026.** `AvisoTeto.codigo`
  virou união (`CodigoAvisoTeto`), o que torna o dicionário de frases exaustivo em tempo de
  compilação; o `ParseWarning.codigo` da F1 já era união. Os **indicadores do INSS** não
  ganharam união — ganharam fonte: o extrato traz a seção "Legenda de Indicadores" na última
  página, onde o próprio INSS descreve os códigos que aquele documento usa. Ver a seção
  "Indicadores do INSS" abaixo.
- **A verificação ponta a ponta usa o extrato de exemplo, que é todo anterior a 2021** (as
  datas foram deslocadas na anonimização). Ela prova o caminho "nada avaliado" com dado real;
  os caminhos com dinheiro são provados pela fixture de gatilhos, não por dado real. Um
  extrato real com competência dentro de 2021–2026 cobriria os dois — e não haverá mais
  extratos reais, por decisão de privacidade.

### Menores adiados pela revisão final da F3

Levantados pelo revisor fresco do branch e deliberadamente não corrigidos — nenhum muda
número na tela.

- **`"2021 a 2026"` escrito à mão** em dois textos (`veredito.tsx`, `conferencia.tsx`),
  duplicando o que vive em `teto/tabelas.ts`. Quando a tabela de 2027 entrar, a tela mente.
  Derivar de `VIGENCIAS` — o aviso `DATA_SUSPEITA` já faz isso e serve de modelo.
- **Borda do `<textarea>` da divergência em `neutral-400`** (~2,5:1), abaixo do critério de
  3:1 que a própria spec adotou para controle de formulário. Botões e dropzone passam.
- **`role="alert"` no bloco de avisos** deveria ser `role="region"` com `aria-labelledby`:
  com dez avisos, um leitor de tela dispara tudo de uma vez e o bloco deixa de ser landmark.
- **A conferência não mostra a contribuição paga do recolhimento próprio**, só o salário de
  contribuição (que é a base do teto, e é coluna do CNIS — o rótulo "lido do extrato" está
  correto). A contribuição paga é o dado mais forte do produto e ficaria bem ao lado.
- **Fonte de R$ 0,00 no caso `BASE_AUSENTE`** aparece sem explicação na linha; a explicação
  está no bloco de avisos, na outra tela.
- **`<details open>` controlado sem `onToggle`**: "Fechar os anos" fecha também o ano que o
  professor abriu à mão, porque o estado React não sabe o que ele abriu.
- **Asserções condicionais no teste ponta a ponta**: com a fixture atual, `anos` é vazio e o
  `if` guarda a única asserção útil. Se a fixture mudar, o teste passa a não afirmar nada.
- **Sem error boundary**: `formatarCentavos` lança `RangeError` em entrada não inteira
  (decisão correta na biblioteca), mas em runtime isso derrubaria a árvore e o professor
  perderia o extrato lido, em vez de ver uma mensagem. Um boundary em `TelasDoResultado`
  cumpriria "falhar aberto" na borda.
- **`achados` sem fallback para `tipo` desconhecido**, ao contrário do cuidado que a §6.5
  tomou com avisos. Hoje o motor emite um tipo só, então falha fechado sem consequência.

## Indicadores do INSS (26/11/2026)

Fora de ciclo, a partir de um defeito visto na tela: o bloco de avisos dizia "o INSS marcou
pendência" sobre `IREC-MEI` e `IREC-LC123`, que **não são pendência** — são o regime de
recolhimento, e `teto/cascata.ts` os lê para derivar a alíquota (5% e 11%). A tela avisava
sobre exatamente o dado que o motor entendeu e usou, em 400 caracteres de `competência:
código` repetidos mês a mês.

### O que mudou

- **A legenda vem do próprio extrato.** `src/lib/cnis/legenda.ts` lê a seção "Legenda de
  Indicadores" da última página, numa passada separada da máquina de estados dos vínculos.
  Isso dispensa dicionário nosso: a legenda é sempre completa para aquele documento, é
  escrita pelo INSS, e não envelhece quando o INSS criar código novo. `CnisExtrato.legenda`
  é `LegendaIndicador[]`, vazia quando o documento não traz a seção — ausência não é erro.
- **A classificação é nossa, por código**, em `apresentacao/indicadores.ts`: `IREC-MEI` e
  `IREC-LC123` são informativos (o motor os consome), o resto da lista é aviso, e código
  fora da lista vira aviso — falhar aberto.
- **Dois blocos na tela.** Os informativos saíram do `BlocoAvisos` para o `BlocoIndicadores`,
  neutro e fechado por padrão.

### Decisões a conhecer antes de mexer

- **A coluna de descrição é medida na primeira descrição lida, não no rótulo do cabeçalho.**
  No extrato de exemplo o rótulo `Descrição` da direita está em x=540 e o texto em x=555;
  confiar no rótulo perdia toda continuação daquela coluna.
- **A legenda termina na primeira linha que não contribui com nada.** É o que impede o aviso
  de autenticidade do rodapé, alguns pixels à esquerda da coluna, de virar continuação da
  descrição do último indicador. Mobília de página (paginação, cabeçalho, filiado) é pulada
  sem encerrar, para a legenda poder atravessar a quebra.
- **`conhecido` no `AvisoExibivel` passou a significar "a tela sabe dizer o que isto é"**:
  é `false` também quando classificamos o código mas o extrato não trouxe legenda. Sem
  descrição, a tela mostra o código cru — que é o que o professor tem para conferir.
- **A gravidade dos avisos de indicador é `media`, inclusive para código desconhecido.** Um
  indicador que não conhecemos pede conferência, mas não é dado perdido, e `alta` ao lado de
  uma tabela descartada apagaria a diferença. Falhar aberto está em aparecer e em mostrar o
  código, não em inflar a gravidade.

### Abertas

- **A lista `AVISOS` em `indicadores.ts` é manual.** Código novo do INSS cai em aviso com a
  descrição da legenda, que é o comportamento certo, mas quem for classificá-lo precisa
  editar a lista. Não há união de tipos que force isso, porque os códigos vêm do PDF.
- **Só um extrato real valida a geometria da legenda.** Os testes sintéticos cobrem coluna
  dupla, continuação de linha, quebra de página e ausência de legenda; não cobrem legenda em
  layout diferente, que é o mesmo risco de validação que a F1 registrou.
- **`PSC-MEN-SM`, `IREC-LC123-SUP`, `PREM-EXT` e `IRE-INSS` estão classificados como aviso
  mas não são interpretados** pelo motor. Continuam valendo as pendências da F2 sobre eles.

## Pesquisa de mercado e processo (01/12/2026)

Fora de ciclo, antes de abrir a F4. Os achados e os trechos literais da IN RFB 2.110/2022, do
Anexo VIII e do roteiro do PER/DCOMP Web estão em
`docs/superpowers/pesquisa-2026-12-01-mercado-processo-anexo-viii.md`. Aqui ficam só as
decisões e as pendências que ela criou.

### Decidido

- **O público deixou de ser "professores do Sinpro-ABC".** Passa a ser qualquer pessoa com mais
  de uma fonte pagadora somando acima do teto. Profissionais da saúde entram explicitamente
  (enfermeiro, médico com plantão e consultório). O requisito nunca foi a profissão; era a
  concomitância. Custo: texto de tela, que hoje fala "professor", e a §9 dos disclaimers. O
  motor não muda.
- **O campo DESTINATÁRIO entra na F4.** Revisa a decisão de 26/11/2026. "Nenhum destinatário"
  era sobre não encaminhar o usuário a sindicato, contador ou advogado; o destinatário do Anexo
  VIII é outra coisa — é o empregador que recebe a declaração, exigido pelo art. 36, § 1º, III.
  Sem ele o documento não cumpre a norma.
- **Dois avisos novos, obrigatórios na tela.** (1) **Estimativa**: o CNIS não traz o valor
  descontado, só a remuneração; o número é calculado, e o PER/DCOMP pede o valor real do
  holerite por fonte pagadora. (2) **Validade**: pelo art. 36, § 2º, a declaração vence ao fim
  do período indicado nela ou ao fim do exercício, o que vier primeiro, e deve ser cancelada se
  o vínculo for rescindido. Declaração esquecida gera desconto a menos, logo débito.

### Abertas

### Teste dos três extratos do Meu INSS (01/12/2026)

O Cesar baixou os três tipos e passou cada um pelo parser. Arquivos na raiz, cobertos pelo
`*.pdf` do `.gitignore`: `extrato-vinc-exemplo.pdf`, `extrato-remune-exemplo.pdf`,
`extrato-civil-exemplo.pdf`. São extratos reais — nunca commitar, e não copiar valores para
documento nenhum.

Os três saem do mesmo gerador (iText), todos paisagem 842x595 com `/Rotate 90`. **A diferença
entre eles é o tipo de relatório, não a época do layout.** Fica registrada aqui uma correção:
chegou a ser escrito que o parser tinha sido construído sobre um extrato de 2016 — está errado,
a data veio da fixture, cujas datas são deslocadas para anonimizar. O extrato real de origem é
de 18/11/2026, e é o próprio `extrato-remune-exemplo.pdf`.

| extrato | páginas | cabeçalhos de vínculo | resultado |
|---|---|---|---|
| Relações Previdenciárias (`vinc`) | 1 | 1 para 5 vínculos | 0 vínculos, 1 aviso enganoso |
| Relações Previdenciárias e Remunerações (`remune`) | 5 | 5, um por vínculo | **5 vínculos, 82 competências, 0 avisos** |
| Extrato Ano Civil (`civil`) | 14 | 0 | **0 vínculos, 0 avisos — silêncio** |

**O extrato que importa passa limpo.** O "com Remunerações" usa um cabeçalho por vínculo com a
tabela de remunerações embaixo, que é o que a F1 assume; naturezas corretas (CLT, CI próprio, CI
prestador). Não há reescrita de parser antes da F4. Ressalva: esse arquivo é a fonte da fixture,
então não é teste independente — prova que o layout continua valendo, não que o parser
generaliza.

**`civil` falha pior que `vinc`.** Classificando as linhas: o Ano Civil não tem **nenhum**
cabeçalho `Seq. | NIT | Código Emp.`, a máquina de estados nunca sai de `inicio`, e as 258
linhas de dados caem no vazio sem que ninguém reclame. Catorze páginas cheias de dados e a tela
diz "nada para avaliar", sem motivo. É o oposto de "falhar aberto". O `vinc` ao menos avisa —
avisa a coisa errada: um cabeçalho e 18 linhas de dados, com os cinco vínculos virando
continuação do primeiro, e os cinco tipos de filiado concatenados numa string que não bate com
nada. A concatenação existe por um motivo legítimo ("Empregado ou Agente" + "Público" em duas
linhas), mas a máquina só sai de `continuacao-vinculo` em cabeçalho de tabela, rótulo de seção,
novo cabeçalho de vínculo ou fim — e o `vinc` não tem nenhum dos quatro.

**O Ano Civil não é lixo.** Tem uma tabela "Valores por Competência" com as colunas
`Competência | Apurada | Bloqueado | Consolidado | Valor | Valor Cedido | Darf | Consolidado |
Mínimo | Indicadores`, e abaixo "Remuneração Apurada" e "Remuneração Bloqueada" quebradas por
`Competência | Fonte da Informação | Empregador | Tipo de Filiado no Vínculo`. Cobre de 11/2019,
o que engloba toda a janela de 2021 a 2026, num formato mais plano que o extrato principal.
**Mas não fecha a lacuna do valor descontado:** nas linhas de vínculo CLT as colunas de
contribuição vêm zeradas; só se preenchem onde houve recolhimento próprio (GPS/DARF). Para o
CLT o valor descontado continua só no holerite, o que mantém de pé o aviso de estimativa e a
pergunta 3 ao advogado.

**Ciclo curto, feito no branch `f1-tipos-de-extrato` (01/12/2026):**

1. **Reconhecer o tipo do extrato e dizer qual baixar — feito.** O tipo sai do título que o
   documento imprime, não da falta de dado: `EXTRATO_ANO_CIVIL` quando há "Extrato Ano Civil",
   `EXTRATO_SEM_REMUNERACOES` quando há "Relações Previdenciárias" sem "Extrato Previdenciário"
   (o completo imprime os dois). Os dois erros carregam a mesma instrução — baixar "Relações
   Previdenciárias e Remunerações" — e `upload-cnis.tsx` já mostra `erro.message` direto na tela.
2. **Nunca terminar em silêncio — feito.** `NENHUM_VINCULO` quando nenhum vínculo foi lido e
   `NENHUMA_COMPETENCIA` quando há vínculos sem nenhum mês. O `Record` exaustivo de
   `apresentacao/avisos.ts` obrigou os dois a ganhar frase de tela antes de compilar.
3. **(Maior, adiável) Ler o Ano Civil de verdade**, como entrada alternativa. Depois da F4.

Verificado nos três PDFs reais: `vinc` e `civil` recusados com a instrução certa, `remune` com
5 vínculos, 82 competências e zero avisos. 327 testes, `tsc`, `eslint` e `build` limpos.

Dois achados de brinde, consertados no mesmo branch:

- **O smoke test do PDF real estava pulando em silêncio** desde o rename dos extratos:
  `text-layer.test.ts` apontava para `extrato-exemplo.pdf`, que não existe mais. `describe.skipIf`
  não reclama de arquivo ausente — é o mesmo defeito que o ciclo conserta no parser, dentro do
  próprio teste. Agora aponta para `extrato-remune-exemplo.pdf` e voltou a rodar.
- **Guarda de regressão sobre os PDFs errados reais**, com o mesmo `skipIf`: `vinc` e `civil`
  precisam ser recusados com a instrução de qual baixar.

- **Art. 49, § 6º não conferido na cascata.** A remuneração do contribuinte individual soma para
  o teto, mas **não** para enquadrar na tabela de faixas do art. 35. Se `cascata.ts` usa a soma
  total para escolher a faixa da camada do CI, há erro de alíquota.
- **Quatro perguntas de direito, enviadas a advogado** (texto em
  `docs/perguntas-ao-advogado.md`): se o pedido do empregado depende de o empregador retificar
  GFIP/DCTFWeb; por que o mercado vai por via judicial se a hipótese é opção pré-listada no
  PER/DCOMP; se a Receita aceita retenção calculada em vez do valor do holerite; e qual modelo
  de parceria não é captação à luz do Provimento 205/2021 e da norma da OAB-RJ. A terceira
  decide se a ferramenta pode gerar o pedido ou só a estimativa.
- **A declaração é por destinatário, não uma só.** A ordem de precedência muda conforme quem
  recebe, e quem recebe não se lista a si mesmo. A F4 precisa resolver quantos documentos gera.
- **Uma competência por PER/DCOMP.** Cinco anos de crédito podem virar até 60 pedidos separados.
  É a dor real do usuário e o lugar onde software ganha de atendimento humano — candidato a
  ciclo próprio depois da F4.
