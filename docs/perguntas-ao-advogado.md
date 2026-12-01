# Mensagem para o advogado (pronta para colar no WhatsApp)

> Formato pensado para o zap: sem tabela, sem `#`, com `*negrito*` na sintaxe do próprio
> WhatsApp. São duas mensagens por causa do limite de ~4.000 caracteres. Copiar de
> `--- MENSAGEM 1 ---` até `--- FIM 1 ---`, enviar, e depois a segunda.

---

--- MENSAGEM 1 ---

Estou desenvolvendo uma ferramenta que lê o extrato CNIS e identifica meses em que a
soma das remunerações de múltiplos vínculos passou do teto do INSS, para estimar quanto foi
retido a mais. Tudo roda no navegador do usuário, o PDF não sobe para servidor nenhum [ LGPD ].

Antes de seguir, levantei o processo em fonte primária e queria te mostrar o que entendi e
checar 4 pontos onde não me sinto seguro.

*O que eu entendi do processo*

1) *Prevenção (olha para frente).* O art. 36 da IN RFB 2.110/2022 obriga o segurado com mais
de um vínculo a comunicar mensalmente a cada empregador a remuneração recebida nos outros,
pelo modelo do Anexo VIII. Cada empregador então desconta só sobre a parcela complementar até
o teto (art. 49, § 2º, II, "a"). O § 2º do art. 36 diz que, quando a remuneração mensal já é
igual ou maior que o teto, a declaração pode cobrir várias competências do exercício, mas tem
que ser renovada ao fim do período indicado ou ao fim do exercício, ou cancelada se o contrato
for rescindido.

2) *Recuperação (olha para trás).* É PER/DCOMP Web no e-CAC, tipo de crédito "Contribuição
Previdenciária Indevida ou a Maior". Na aba Justificativa do Pedido, "Contribuição acima do
limite máximo (todas as categorias de segurados)" é uma das opções já listadas pela Receita.
O roteiro oficial da Receita (versão 28/07/2026) diz que *não é possível informar mais de uma
competência no mesmo PER/DCOMP* — então 5 anos de crédito podem virar até 60 pedidos
separados. A aba "Contribuições Descontadas" pede, por fonte pagadora: CNPJ de quem
descontou, remuneração recebida e *valor total da contribuição descontada* (não só a parte
indevida). O prazo é de 5 anos contados da data da retenção (CTN art. 168, I, e SC Cosit
125/2021), e o pagamento sai só em conta ou PIX do próprio contribuinte.

--- FIM 1 ---

--- MENSAGEM 2 ---

*Minhas 4 dúvidas*

1) *O pedido do empregado depende de o empregador retificar a GFIP/DCTFWeb?* A página da
Receita diz que a restituição fica condicionada à retificação da declaração, "exceto quando o
requerente não for responsável pela declaração". Lendo assim, o empregado estaria dispensado,
porque a declaração é do empregador. Isso se confirma na prática, ou a Receita exige a
retificação de qualquer forma e o pedido trava sem a colaboração da empresa?

2) *A via administrativa funciona ou é só teoria?* As empresas que vendem esse serviço
(RevisaPrev, Resolvvi) cobram 30% a 35% e vão por ação judicial, falando em 3 anos ou mais e
RPV. Se o PER/DCOMP resolve, por que ninguém usa? O indeferimento administrativo é a regra
nessa hipótese?

3) *O valor descontado precisa vir do holerite?* O CNIS traz a remuneração por CNPJ, mas não
traz quanto foi descontado de INSS. A Receita aceita a retenção calculada a partir da
remuneração e da tabela de alíquotas da competência, ou o segurado tem que ter o holerite de
cada mês de cada vínculo? Isso define se a ferramenta pode gerar o pedido ou só a estimativa.

4) *Até onde eu posso ir sem virar captação?* Sei do Provimento 205/2021, do entendimento da
OAB/SP de que plataforma que conecta advogado a cliente é captação indevida, e da norma nova
da OAB-RJ (empresa de tecnologia pode ser contratada pelo advogado, desde que não administre a
atividade, não intermedeie clientela e não participe dos resultados econômicos). Estou
pensando em três formatos e queria sua opinião sobre qual é seguro: (a) licença da ferramenta
para escritório usar com os clientes dele, cobrada por uso e nunca por êxito; (b) ferramenta
gratuita para o assinante, que gera o dossiê e leva a quem quiser; (c) convênio com entidade de
classe como benefício aos associados.

Se puder, me diz também se o 13º tem teto próprio no mês do pagamento para esse cálculo, e se
ele entra como competência separada no PER/DCOMP.

Obrigado! Qualquer coisa te mando o print do cálculo de um caso real anonimizado.

--- FIM 2 ---
