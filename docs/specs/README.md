# Especificações

O que foi aprovado antes de cada entrega. Para saber como o app funciona hoje, leia [`docs/product.md`](../product.md). A ordem do que vem está em [`docs/roadmap.md`](../roadmap.md).

| Nº | Especificação | Requisitos | Situação |
| -- | ------------- | ---------- | -------- |
| 8 | [Conta e sincronização](08-account-and-sync.md) | 6 | Aprovada |
| 12 | [Trilhei Web: o app no repositório novo](12-trilhei-web.md) | 7 | Parte 2 concluída. Na parte 1, falta o endereço de teste |
| 14 | [Regras comuns aos dois repositórios](14-engineering-rules.md) | 3 | Aprovada, em uso |
| 15 | [Completar o que falta](15-fill-in-the-blank.md) | 4 | Aprovada em 30/12/2026. Parte 1 na `main` |
| 16 | [Textos dos cartões que ainda confundem](16-card-texts.md) | 1 | Concluída em 31/12/2026, na [R-01](../tasks.md#app-textos-dos-cartões) |
| 17 | [Sair da sessão de revisão](17-session-exit.md) | 1 | Concluída na [R-02](../tasks.md#app-tela-da-revisão) |

A [especificação 13](https://github.com/trilhei/trilhei-api/blob/main/docs/specs/13-trilhei-api.md), sobre o servidor, fica no `trilhei-api`.

**Já entregues:** cada uma é um registro da época, com os nomes antigos do código.

| Nº | Especificação |
| -- | ------------- |
| 1 | [Melhorias do app de tarefas](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/01-task-basics.md) |
| 2 | [Timer persistente e detalhes da tarefa](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/02-persistent-timer.md) |
| 3 | [Direcionar o foco](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/03-daily-focus.md) |
| 4 | [Rotina diária em inglês](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/04-daily-routine.md) |
| 5 | [Sons de foco e avisos da sessão](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/05-focus-sounds.md). Partes 1 e 2. As partes 3 e 4 saíram do plano (decisão 79) |
| 6 | [Apoio ao estudo](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/06-study-support.md) |
| 7 | [Cartões de revisão](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/07-review-cards.md) |
| 9 | [Metas com ritmo diário](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/09-goals.md). Partes 1 a 3. A parte 4 espera o servidor |
| 10 | [Histórico de respostas e tempo esgotado](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/10-answer-history.md) |
| 11 | [Trilhas de conhecimento](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/11-learning-paths.md) |

## Como ler

- **Critérios de aceite** seguem o [EARS](#critérios-e-testes), com palavras fixas.
- **"Confirmado?"** com `s` foi respondido pela pessoa. Com `n`, foi uma escolha do assistente, aceita junto com o texto inteiro e sem confirmação individual.
- **P1, P2 e P3** são a prioridade, e **AC** é o número do critério de aceite.

## Critérios e testes

O critério diz a regra, e o teste mostra um exemplo dela. Os critérios usam o EARS (Easy Approach to Requirements Syntax), e os testes novos usam Dado, Quando, Então.

| Quando a regra vale | Critério |
| ------------------- | -------- |
| Algo acontece | QUANDO [evento], o sistema DEVE [resposta] |
| Enquanto um estado dura | ENQUANTO [estado], o sistema DEVE [resposta] |
| Algo dá errado | SE [problema], ENTÃO o sistema DEVE [resposta] |
| Só onde existe uma condição | NO CASO EM QUE [condição], o sistema DEVE [resposta] |
| Sempre | O sistema DEVE [resposta] |

O plano transforma cada critério em pelo menos um teste. **Dado** é o estado de antes, que o critério diz com ENQUANTO ou NO CASO EM QUE, ou deixa para a história. **Quando** é o evento, ou o problema do SE. **Então** é o que DEVE acontecer. Exemplo, com `WEB-03.4`:

- **Critério:** SE o arquivo é recusado, ENTÃO o sistema DEVE manter o que havia antes e dizer o motivo
- **Dado** um app com 3 tarefas
- **Quando** a pessoa importa um arquivo que não é uma cópia
- **Então** as 3 tarefas continuam lá, e a tela diz que o arquivo não é uma cópia do app

## Perguntas antes da especificação

Uma função nova começa por perguntas a quem pediu. A especificação só é escrita quando não sobra dúvida que mude o que vai ser feito (decisão 56).

- **Uma pergunta por vez**, objetiva, com a resposta recomendada e o motivo. A resposta decide qual é a próxima.
- **Antes de tudo, os limites:** a ideia cabe nos [limites do app](../product.md#limites-do-app)? Se não couber, avise e pare, até uma decisão nova da pessoa.
- **O que o código ou os documentos respondem não é perguntado.** Leia antes.
- **A própria ideia é questionada:** ela resolve o problema? Algo que já existe resolve? Qual é a menor versão?
- **O que aparece na tela é mostrado com conteúdo real**, antes e depois de cada ação. Uma descrição como "mostra uma das alternativas" aceita duas leituras, e um exemplo aceita uma só.

| Assunto | O que precisa ficar claro |
| ------- | ------------------------- |
| Problema | Quem tem, quando acontece e o que faz hoje sem a função |
| Uso | Onde começa, o que a pessoa faz e quando termina |
| Tela | O que aparece em cada momento e o que fica de fora |
| Regras | Limites, valores e o que acontece no erro |
| Bordas | Vazio, primeiro uso, muitos itens e dados antigos |
| Dados | O que é guardado e por quê |
| Fora do escopo | O que não entra agora |
| Sucesso | Como saber que resolveu |

No fim, resuma o que foi entendido e peça a confirmação. As respostas vão para "Premissas e dúvidas". Uma escolha do assistente que muda o que a pessoa vê é perguntada antes da aprovação, e não fica com `n`.

Uma correção dispensa as perguntas quando a regra é clara. Se a regra aceita duas leituras, pergunte e corrija também a especificação.

## Especificação nova

Uma ideia só chega aqui se couber nos [limites do app](../product.md#limites-do-app).

1. Escreva em uma frase o problema que ela resolve e qual é a menor versão que o resolve na tela ([constituição](../constitution.md#simples-na-tela)). Se a frase não sair, a especificação não começa.
2. Crie `NN-short-name.md`, com o próximo número, nome em inglês e texto em português.
3. Inclua problema, objetivos, fora do escopo, premissas, histórias com critérios de aceite, casos de borda e rastreio dos requisitos.
4. Não escreva nome, contato nem detalhe da vida de ninguém: o repositório é público.
5. Depois da aprovação, escreva o [plano](../plans/README.md) e comece o código só com o aceite dele.
6. Quando uma decisão mudar algo já entregue, acrescente uma linha em "O que mudou depois", uma tabela no começo da especificação, sem reescrever o texto antigo. A exceção é um texto ambíguo: corrija o trecho e diga isso na linha. Para as que ficaram no repositório anterior, registre a decisão e atualize o `docs/product.md`.

## Roteiro das perguntas

Vale antes de cada tarefa, também com a especificação aprovada (decisão 86). O agente passa cada regra de negócio por estas linhas e leva à pessoa o que não fechar.

| O que procurar | Pergunta que o agente se faz | Exemplo |
| -------------- | ---------------------------- | ------- |
| Duas leituras | Dois agentes escreveriam o mesmo teste a partir desta frase? | "Vale o mais recente": o que mudou por último no aparelho, ou o que chegou por último ao servidor? |
| Choque entre regras | Outra regra do app diz o contrário? | "Excluída continua excluída" e o Undo de 8 segundos |
| Caso que a regra não previu | O que acontece com nenhum, um, muitos, repetido, antigo ou ao mesmo tempo? | Dois aparelhos contam um foco cada na mesma tarefa |
| Dado da pessoa | Alguma leitura da regra perde, repete ou mostra um dado a quem não devia? | Entrar na conta em um aparelho que já tem tarefas |
| O que a pessoa vê | Em que tela aparece, com quais palavras, e o que ela faz em seguida? | A mensagem depois de excluir a conta |
| Erro | O que a pessoa vê se falhar no meio, e o que ela pode fazer? | A internet cai durante o envio |
| Ainda vale | O app mudou desde a aprovação? A regra ainda resolve o problema? | Uma regra escrita antes de existir a tarefa de estudo |

A pergunta leva à pessoa uma situação, e não um termo técnico:

- **Ruim:** "Qual a estratégia de resolução de conflito de `pomodorosDone`?"
- **Boa:** "Você faz um foco no celular e outro no computador, os dois sem internet, na mesma tarefa. Quando voltarem, ela deve mostrar 2 focos? Eu recomendo que sim, porque os dois aconteceram. Se valesse só o último, um sumiria da conta."

A resposta entra em "Premissas e dúvidas" da especificação, com `s` em "Confirmado?". Se ela muda um critério de aceite, o critério muda no mesmo PR, e a data entra em "O que mudou depois". Se contraria uma decisão, entra uma decisão nova.
