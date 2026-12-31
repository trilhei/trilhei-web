# Plano: completar o que falta, parte 1

**Objetivo:** o formato "Fill in the blank" completo, com peças e digitação, a linha em Today e os 20 exercícios de Git e Docker.

**Especificação:** [15](../specs/15-fill-in-the-blank.md) (LACUNA-01 a LACUNA-04)

**Situação:** aprovado em 30/12/2026. Em construção

**Arquitetura:** os exercícios ficam em arquivos próprios, fora do catálogo de cartões, e assim nenhuma conta de cartão os vê. As datas e as respostas usam as mesmas funções dos cartões, por id. Nenhuma biblioteca nova.

## O que se reaproveita

| O quê | De onde |
| ----- | ------- |
| Próxima data | `answer` e `status`, em `src/cards/schedule.ts` |
| Gravação da data e da resposta | `useReviews` |
| Fila, erro que volta no fim e contagem | `src/cards/sessionProgress.ts`, que passa a aceitar cartão ou exercício |
| Sorteio | `shuffle`, em `src/cards/session.ts` |

O formato `fill-blank` entra só na lista de formatos das respostas. A lista dos formatos dos cartões não muda, e por isso ele não pode virar o formato guardado nas preferências.

## Tarefas

### Tarefa 1: regras e conteúdo

**Arquivos:** `src/exercises/model.ts`, `src/exercises/catalog.ts`, `src/exercises/ready/git.json`, `src/exercises/ready/docker.json`, `src/cards/answers.ts`

- [ ] *Dado* a resposta `-p 8080:80`, *quando* a pessoa digita `--publish   8080:80`, *então* conta como certa. O mesmo com travessão no lugar dos dois hifens e com aspas curvas
- [ ] *Dado* `-c`, *quando* ela digita `-C`, *então* conta como diferente. Com `ignoreCase`, conta como certa
- [ ] *Dado* um intervalo de 1 ou 3 dias, *então* a forma é peças. De 7 dias em diante, digitar
- [ ] *Dado* 12 exercícios, *então* a sessão traz 10: os vencidos, depois os novos, depois o treino
- [ ] A verificação falha com exercício incompleto, id repetido, fonte sem `https` ou peça errada igual a uma certa
- [ ] Uma resposta com o formato `fill-blank` é guardada e volta igual depois de exportar e importar

### Tarefa 2: tela do exercício

**Arquivos:** `src/components/review/ExerciseSession.tsx`, `ExerciseQuestion.tsx`, `ExerciseLine.tsx`

- [ ] Peças: tocar preenche o próximo espaço, "Clear" esvazia, e "Check" sem todos os espaços pede para completar sem gravar nada
- [ ] Digitar: Enter confere, e o campo vazio pede a resposta
- [ ] Resposta diferente: nada é gravado antes de "I missed it" ou "Just a typo"
- [ ] "Show answer" conta como erro nas duas formas
- [ ] O exercício errado volta no fim da sessão com peças, e a data não muda de novo

### Tarefa 3: entrada pela revisão e por Today

**Arquivos:** `TopicStudy.tsx`, `ReviewStart.tsx`, `ReviewRow.tsx`, `Tasks.tsx`, `HomePage.tsx`, `ReviewPage.tsx`

- [ ] *Dado* o assunto Git, *quando* a pessoa escolhe "Fill in the blank", *então* tema, nível, quantidade e tempo somem. Em Networks, a escolha não aparece
- [ ] *Dado* 2 cartões e 1 exercício vencidos, *então* Today mostra "Review 2 cards" e "Fill in 1 blank", e cada linha abre só o que promete
- [ ] Assunto escondido e exercício novo ficam fora de Today

### Tarefa 4: fechamento

- [ ] Teste de navegador das histórias, em celular e computador, com a tela em 320 px sem rolagem lateral
- [ ] `docs/product.md` e `docs/architecture.md` com o formato novo
- [ ] Tipos, lint, formatação, testes, build e testes de navegador

## O que depende da pessoa

- Ler os 20 exercícios e dizer se algum soa estranho
- Digitar em um celular de verdade: o teste automático não usa o teclado do aparelho
