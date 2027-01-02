# Plano

Para onde o app vai e em que ordem. O que ele faz hoje está em [`product.md`](product.md), e o detalhe de cada item, nas [especificações](specs/README.md).

## Direção

**Objetivo:** organizar as tarefas e os estudos de quem aprende por cursos e ferramentas gratuitas: dividir as metas pelos dias, focar em uma tarefa por vez e fortalecer a base com revisão e exercícios.

Até onde o app vai está em [Limites do app](product.md#limites-do-app). Um item novo só entra nesta lista se couber neles.

| Momento | Pergunta que o app responde | Situação |
| ------- | --------------------------- | -------- |
| Escolher | Em que eu coloco minha energia agora? | No ar |
| Focar | Como eu me mantenho nisso e descanso bem? | Timer, ruídos, avisos e mensagens no ar |
| Aprender | Como eu não esqueço o que estudei? | Cartões prontos, progresso por tema, tarefa de estudo, metas e trilhas no ar |

## Ordem das entregas

As tarefas de cada entrega, com o que uma precisa da outra, estão em [`tasks.md`](tasks.md). O app e o servidor podem ter uma entrega aberta cada um (decisão 80). Função nova espera o Trilhei estar em uso no endereço novo, fora os dois idiomas. Até lá, o app anterior só recebe correção de erro grave (decisão 64).

Os números seguem a lista original, e aqui só fica o que não terminou. O que já está no ar, os itens 1 a 9, 14 a 18 e 23 a 28, está em [`product.md`](product.md). Os itens 19 e 20, chuva, mar e música, saíram do plano (decisão 79). O item 10, verificação automática e `main` protegida, faz parte do 29.

| Nº | Entrega | Especificação | Situação |
| -- | ------- | ------------- | -------- |
| 29 | O mesmo app em `trilhei-web` | [12, parte 1](specs/12-trilhei-web.md) | Na `main`. Falta o endereço de teste |
| 30 | TypeScript e nomes em inglês em todo o código, da base para a tela | [12, parte 2](specs/12-trilhei-web.md#ordem-do-typescript) | Na `main` desde 30/12/2026 |
| 11 | Base do servidor, em `trilhei-api` | [13](https://github.com/trilhei/trilhei-api/blob/main/docs/specs/13-trilhei-api.md) | Parte 1 na `main` desde 30/12/2026. Faltam a publicação e o contrato |
| 33 | Inglês e português na tela | [12, parte 3](specs/12-trilhei-web.md#dois-idiomas) | Na `main` desde 31/12/2026 ([plano](plans/two-languages.md), decisão 69). Falta a leitura dos textos no endereço de teste, a P-05 |
| 31 | Nome, endereço gratuito e passagem dos dados | [12, parte 4](specs/12-trilhei-web.md) | A atualização e a passagem dos dados estão na `main`. Faltam o nome e o dia da troca ([plano](plans/name-and-address.md)) |
| 12 | Entrar na conta por convite | [8, parte 3](specs/08-account-and-sync.md) | [Plano](plans/account.md) aprovado em 31/12/2026. O servidor da conta está pronto, na `main` do `trilhei-api` e desligado (decisão 84). As telas esperam a 11 |
| 13 | Sincronizar tarefas e focos, com cópia diária | [8, parte 4](specs/08-account-and-sync.md) | Depois da 12. O plano (C-04) pode começar já, e o servidor dela (C-05) só espera o plano |
| 34 | Abrir para os convidados | [8, parte 5](specs/08-account-and-sync.md#antes-do-primeiro-convidado) | Depois da 13 e da conferência jurídica |
| 35 | Sincronizar metas, e depois cartões e revisões | [8, partes 6 e 7](specs/08-account-and-sync.md) | Depois da 13 |
| 32 | Encerrar o repositório anterior | [12, parte 5](specs/12-trilhei-web.md) | Depois da convivência (decisão 64) |
| 21 | Servidor na AWS | Sem especificação | Depois de 30 dias de sincronização sem problema (decisão 71) |
| 36 | Domínio próprio e app no CloudFront | Sem especificação | Quando virar produto (decisão 65) |
| 37 | Criar cartões de um texto com IA | Sem especificação | Depois da 35 (decisão 75) |
| 38 | Perguntar à IA sobre um cartão | Sem especificação | Só se a 37 for usada |
| 39 | Gráfico do que a pessoa ainda lembra | Sem especificação | Depois da 35. Usa o histórico de respostas |
| 22 | Aviso das metas com o app fechado | [9, parte 4](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/specs/09-goals.md) | Ainda não foi decidido se entra. Exige uma mudança na constituição |
| 40 | Ligar ao Outlook e ao Teams, para cuidar das tarefas e receber avisos | Sem especificação | Depois da 35 (decisão 79). Precisa da permissão da pessoa em cada serviço |
| 41 | Conteúdo de estudo também em inglês | Sem especificação | Ideia. Por enquanto, as questões ficam só em português (decisão 69) |
| 42 | Completar o que falta em um comando, com peças e digitando | [15](specs/15-fill-in-the-blank.md) | Aprovada em 30/12/2026. Parte 1, Git e Docker, na `main` (decisão 78) |
| 43 | MCP, para usar o Trilhei a partir de um agente de IA | Sem especificação | Depois da 35 (decisão 79) |

**Falta testar do que está no ar:** o ruído do foco com a tela do celular apagada.

**Ordem do que vem agora:** 29 e 31, no app, com a 12 e depois a 11 ao lado, no servidor. Em seguida, as telas da 12, a 13, a 34 e a 35.

## O que decide se uma ideia entra

1. Qual problema ela resolve, em uma frase?
2. Ela cabe nos [limites do app](product.md#limites-do-app) e ajuda a escolher, a focar ou a aprender?
3. O que já existe não resolve?
4. O problema aparece na rotina, e não só uma vez?
5. Cabe sem encher a tela?
6. A pessoa termina e volta para a atividade, sem nada que a segure no app?
7. Funciona sem enviar dado para fora do aparelho?

As perguntas 5 e 6 seguem a seção ["Simples na tela"](constitution.md#simples-na-tela) da constituição.

Um problema que não cabe em uma frase, ou uma resposta "não", deixa a ideia de fora ou pede uma decisão nova em [`decisions.md`](decisions.md).
