# Plano

Para onde o app vai e em que ordem. O que ele faz hoje está em [`product.md`](product.md), e o detalhe de cada item, nas [especificações](specs/README.md).

## Direção

**Objetivo:** ser uma ferramenta de apoio aos estudos e às tarefas do dia a dia.

O app começou como um gerenciador de tarefas. Ele passa a cuidar de três momentos:

| Momento | Pergunta que o app responde | Situação |
| ------- | --------------------------- | -------- |
| Escolher | Em que eu coloco minha energia agora? | No ar |
| Focar | Como eu me mantenho nisso e descanso bem? | Timer, ruídos, avisos e mensagens no ar |
| Aprender | Como eu não esqueço o que estudei? | Cartões prontos, progresso por tema, tarefa de estudo, metas e trilhas no ar |

## Ordem das entregas

Uma entrega por vez, cada uma com branch própria. Função nova espera o Trilhei estar em uso no endereço novo, fora os dois idiomas, e até lá o app atual só recebe correção de erro grave (decisão 64). As da revisão e das metas foram publicadas juntas em 30/12/2026 (decisão 40).

| Nº | Entrega | Especificação | Situação |
| -- | ------- | ------------- | -------- |
| 1 | Ruídos com volume no foco | [5, parte 1](specs/05-focus-sounds.md) | No ar. Falta testar com a tela do celular apagada |
| 2 | Cartões prontos de redes, níveis e sessão de revisão | [7, parte 1](specs/07-review-cards.md) | No ar |
| 3 | Metas, módulos e etapas | [9, parte 1](specs/09-goals.md) | No ar |
| 4 | Ritmo diário das metas em Today | [9, parte 2](specs/09-goals.md) | No ar |
| 5 | Tempo por questão | [7, parte 2](specs/07-review-cards.md) | No ar |
| 6 | Calendário das metas | [9, parte 3](specs/09-goals.md) | No ar |
| 7 | Importar os próprios cartões | [7, parte 3](specs/07-review-cards.md) | No ar |
| 8 | Mais fundamentos, um assunto por vez | [7](specs/07-review-cards.md) | No ar |
| 9 | Avisos de início e de reta final | [5, parte 2](specs/05-focus-sounds.md) | No ar |
| 10 | Verificação automática e proteção do repositório | [8, parte 1](specs/08-account-and-sync.md) | CI escrita, falta rodar no GitHub e proteger a `main` |
| 11 | Base do servidor, em `trilhei-api` | [13](specs/13-trilhei-api.md) | Aprovada. Começa depois dos formatos em TypeScript |
| 12 | Entrar na conta por convite | [8, parte 3](specs/08-account-and-sync.md) | Depois da 11 e da 31 (decisão 65) |
| 13 | Sincronizar tarefas e focos, com cópia diária | [8, parte 4](specs/08-account-and-sync.md) | Depois da 12 |
| 14 | Progresso por tema | [7, parte 4](specs/07-review-cards.md) | No ar |
| 15 | Cartões do dia em Today | [7, parte 5](specs/07-review-cards.md) | No ar |
| 16 | Mensagens no foco e na pausa | [6, parte 1](specs/06-study-support.md) | No ar |
| 17 | Tarefa de estudo e convite para lembrar | [6, parte 2](specs/06-study-support.md) | No ar |
| 18 | Revisão espaçada de tarefas sem cartões | [6, parte 3](specs/06-study-support.md) | No ar |
| 19 | Chuva e mar | [5, parte 3](specs/05-focus-sounds.md) | Só se os ruídos forem usados |
| 20 | Música instrumental | [5, parte 4](specs/05-focus-sounds.md) | Só se os ruídos forem usados |
| 21 | Servidor na AWS | Sem especificação | Depois de 30 dias de sincronização sem problema (decisão 71) |
| 22 | Aviso das metas com o app fechado | [9, parte 4](specs/09-goals.md) | Aguarda aprovação e uma mudança na constituição |
| 23 | Tempo esgotado sem perder o progresso | [10, parte 1](specs/10-answer-history.md) | No ar |
| 24 | Histórico de respostas | [10, parte 2](specs/10-answer-history.md) | No ar |
| 25 | Trilha com todos os conceitos abertos | [11, parte 1](specs/11-learning-paths.md) | No ar |
| 26 | Seguir a trilha como uma meta | [11, parte 2](specs/11-learning-paths.md) | No ar |
| 27 | Base que ajuda a entender um conceito | [11, parte 3](specs/11-learning-paths.md) | No ar |
| 28 | Cartões de lógica e matemática | [7, parte 6](specs/07-review-cards.md#lógica-e-matemática) | No ar |
| 29 | O mesmo app em `trilhei-web` | [12, parte 1](specs/12-trilhei-web.md) | [Plano](plans/trilhei-web-setup.md) aprovado em 30/12/2026, em andamento |
| 30 | TypeScript e nomes em inglês em todo o código, da base para a tela | [12, parte 2](specs/12-trilhei-web.md#ordem-do-typescript) | Depois da 29 (decisão 62) |
| 31 | Nome, endereço gratuito e passagem dos dados | [12, parte 4](specs/12-trilhei-web.md) | Depois da 33 |
| 32 | Encerrar o repositório atual | [12, parte 5](specs/12-trilhei-web.md) | Depois da convivência (decisão 64) |
| 33 | Inglês e português na tela | [12, parte 3](specs/12-trilhei-web.md#dois-idiomas) | Depois da 30 (decisão 69) |
| 34 | Abrir para os convidados | [8, parte 5](specs/08-account-and-sync.md#antes-do-primeiro-convidado) | Depois da 13 e da conferência jurídica |
| 35 | Sincronizar metas, e depois cartões e revisões | [8, partes 6 e 7](specs/08-account-and-sync.md) | Depois da 13 |
| 36 | Domínio próprio e app no CloudFront | Sem especificação | Quando virar produto (decisão 65) |
| 37 | Criar cartões de um texto com IA | Sem especificação | Depois da 35 (decisão 75) |
| 38 | Perguntar à IA sobre um cartão | Sem especificação | Só se a 37 for usada |
| 39 | Gráfico do que a pessoa ainda lembra | Sem especificação | Depois da 35. Usa o histórico da 24 |
| 40 | Ler a agenda ao planejar o dia | Sem especificação | Ideia. Precisa de permissão no Google ou no Outlook |
| 41 | Conteúdo de estudo também em inglês | Sem especificação | Ideia. Por enquanto, as questões ficam só em português (decisão 69) |

## O que decide se uma ideia entra

1. Qual problema ela resolve, em uma frase?
2. Ela ajuda a escolher, a focar ou a aprender?
3. O que já existe não resolve?
4. O problema aparece na rotina, e não só uma vez?
5. Cabe sem encher a tela?
6. A pessoa termina e volta para a atividade, sem nada que a segure no app?
7. Funciona sem enviar dado para fora do aparelho?

**Ordem do que vem agora:** 29, 30 até os formatos, 11, o resto da 30, 33, 31, 12, 13, 34 e 35.

As perguntas 5 e 6 seguem a seção ["Simples na tela"](constitution.md#simples-na-tela) da constituição.

Um problema que não cabe em uma frase, ou uma resposta "não", deixa a ideia de fora ou pede uma decisão nova em [`decisions.md`](decisions.md).
