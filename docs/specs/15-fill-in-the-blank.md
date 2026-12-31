# Completar o que falta

**Situação:** aprovada em 30/12/2026 (decisão 78). [Plano da parte 1](../plans/fill-in-the-blank.md)

## Problema

Reconhecer um comando em uma lista é diferente de saber escrevê-lo na hora de usar. Os três formatos de hoje pedem para lembrar uma ideia ou reconhecer uma resposta, e nenhum pede para escrever.

**Menor versão que resolve:** uma linha com uma parte faltando, que a pessoa completa com peças e, depois de dois acertos seguidos, digitando.

## Objetivos

- Treinar a escrita de comandos e de linhas curtas de código usados toda semana
- Começar com ajuda e retirá-la quando a pessoa já acerta
- Usar os intervalos da revisão, sem uma segunda regra de datas

## Fora do escopo

| Item | Por que ficou de fora |
| ---- | --------------------- |
| Rodar o comando ou o código | O app não tem terminal, e conferir a parte que falta já treina a escrita |
| Exercícios de várias linhas, como JavaScript, TypeScript e React | A tela mostra uma linha só. Volta se o exercício for usado |
| Dica enquanto a pessoa digita | Com as peças à vista, digitar vira reconhecer. A ajuda volta no dia seguinte |
| Importar os próprios exercícios | Primeiro se confirma que o formato é usado. Importar cartões continua igual |
| Tempo por questão | Digitar no celular demora mais, e a pressa vira erro de digitação |
| Nível, trilha e "Your progress" | São contas feitas com os cartões. Dez exercícios por assunto não pedem filtro nem mudam o que as trilhas mostram |

## Quem participa

| Quem | O que faz |
| ---- | --------- |
| Pessoa que estuda | Escolhe um assunto, completa a linha e decide se uma resposta diferente foi erro |
| App | Escolhe entre peças e digitação, compara a resposta e marca a próxima data |

## Premissas e dúvidas

| Premissa / decisão | Escolha | Razão | Confirmado? |
| ------------------ | ------- | ----- | ----------- |
| Lugar | Um quarto formato em Review, com tela própria | O que se treina é diferente de virar um cartão | s |
| Duas formas | Peças e digitação no mesmo exercício | Uma prepara para a outra | s |
| Quando digitar | Depois de dois acertos seguidos. Um erro volta para as peças | Um comando nunca visto não é cobrado de memória | s |
| Resposta digitada diferente | O app mostra as duas, e a pessoa escolhe "I missed it" ou "Just a typo" | O app não distingue um dedo errado de um esquecimento | s |
| Não lembrou | Só "Show answer", sem dica. Conta como erro | Uma regra e um botão a menos | s |
| Explicação | Objetiva, de uma ou duas frases, quando a pessoa erra ou pede a resposta | Quem acertou não precisa parar para ler | s |
| Today | Linha própria, separada de "Review N cards" | Os formatos ficam separados, e a digitação pode esperar o computador | s |
| Assuntos | Git e Docker primeiro. Depois Linux, SQL, Python e Redes, com 10 em cada | São os que têm algo para escrever em uma linha | s |
| Nome na tela | "Fill in the blank" | "Complete the command" não serve para SQL e Python | s |
| Peças | As certas e três erradas que façam sentido, em ordem sorteada | Com menos, o acerto por sorte é fácil | s |
| Cópia dos dados | O progresso vai no arquivo exportado, como o dos cartões | A pessoa não perde o que treinou | s |
| "Show answer" com peças | Também aparece | Os dois momentos têm os mesmos botões | n |
| Escolhas antes da sessão | Tema, nível, quantidade e tempo somem com este formato. A sessão traz até 10 | Cada assunto tem só 10 exercícios | n |
| Último formato usado | Este não fica guardado como preferência | "Review N cards" usa o último formato, e ele não serve para cartões | n |
| Erro na sessão | O exercício também se repete no fim dela, com peças | É a regra dos cartões | n |
| Maiúsculas | Só o SQL aceita maiúsculas ou minúsculas | Em `git switch -c`, trocar por `-C` muda o que o comando faz | n |

## Como funciona

| Vez | Forma | Se acertar, volta em |
| --- | ----- | -------------------- |
| 1ª | Peças | 3 dias |
| 2ª | Peças | 7 dias |
| 3ª | Digitar | 15 dias |
| 4ª | Digitar | 30 dias |
| 5ª em diante | Digitar | 60 dias |

Um erro em qualquer vez traz o exercício de volta no dia seguinte, com peças, e a sequência recomeça. São os mesmos passos dos cartões: a digitação começa quando o intervalo já chegou a 7 dias.

### Com peças

```text
Docker · Fill in the blank

Abra o nginx na porta 8080 do seu computador.
Dentro do contêiner, ele atende na porta 80.

$ docker run -d [      ] [      ] nginx

  -v    80:8080    -p    8080:80    --name

[ Check ]   [ Clear ]   [ Show answer ]
```

### Digitando

```text
Docker · Fill in the blank

Acompanhe os registros de um contêiner enquanto eles chegam.

$ docker logs [__________] api

[ Check ]   [ Show answer ]
```

### Depois de responder

| Situação | O que aparece |
| -------- | ------------- |
| Certo | "Correct", a linha completa e "Next" |
| Peças erradas | "Not quite", a linha certa, a explicação, a fonte e "Next" |
| "Show answer" | A linha certa, a explicação, a fonte e "Next" |
| Digitado diferente | As duas respostas, a explicação, a fonte, "I missed it" e "Just a typo" |

```text
Your answer    -a
Answer         -f

-f (de "follow") mantém o comando aberto e mostra cada
registro novo assim que ele chega.

[ I missed it ]     [ Just a typo ]
```

### Em Today

```text
Review 8 cards                                  >
Fill in 3 blanks                                >
```

## Casos de uso

### UC-01: Começar um assunto

- **Quem:** pessoa que estuda
- **Começa quando:** ela abre um assunto que tem exercícios, como Git
- **Caminho principal:** 1. Escolhe "Fill in the blank". 2. Toca em começar. 3. Completa cada linha com peças. 4. Vê o fim da sessão
- **Se sai no meio:** as respostas dadas ficam, e o resto continua como estava
- **Termina quando:** a sessão acaba, e cada exercício respondido tem uma próxima data

### UC-02: Praticar o que venceu

- **Quem:** pessoa que estuda
- **Começa quando:** Today mostra "Fill in 3 blanks"
- **Caminho principal:** 1. Toca na linha. 2. Completa os três, com peças ou digitando. 3. Volta para Today
- **Se há mais de 10 vencidos:** a sessão traz 10, e a linha continua com o que falta
- **Termina quando:** nenhum exercício está vencido, e a linha some

### UC-03: Digitar algo diferente do esperado

- **Quem:** pessoa que estuda
- **Começa quando:** a resposta digitada não é igual a nenhuma das aceitas
- **Caminho principal:** 1. Vê as duas respostas e a explicação. 2. Escolhe "I missed it" ou "Just a typo"
- **Se fecha o app antes de escolher:** nada é gravado, e o exercício continua vencido
- **Termina quando:** a escolha marca a próxima data

## Histórias de usuário

### P1: Completar com peças

**História**: Como pessoa que estuda, quero montar a parte que falta para aprender um comando antes de precisar lembrar dele sozinha.

**Critérios de aceite**:

1. ENQUANTO o exercício é novo ou o intervalo dele é menor que 7 dias, o sistema DEVE mostrar as peças
2. O sistema DEVE mostrar as peças certas e três erradas, em ordem sorteada
3. QUANDO a pessoa toca em uma peça, o sistema DEVE colocá-la no próximo espaço vazio
4. QUANDO a pessoa toca em "Clear", o sistema DEVE esvaziar todos os espaços
5. SE falta preencher um espaço, ENTÃO "Check" DEVE pedir para completar, sem contar erro
6. QUANDO a pessoa acerta, o sistema DEVE mostrar "Correct" e a linha completa, sem a explicação
7. QUANDO a pessoa erra ou toca em "Show answer", o sistema DEVE mostrar a linha certa, a explicação e a fonte

**Teste independente**: um exercício novo é respondido só com toques, e volta em 3 dias.

### P1: Digitar o que já foi treinado

**História**: Como pessoa que estuda, quero escrever de memória o que já acertei com ajuda para conseguir usar o comando no terminal.

**Critérios de aceite**:

1. ENQUANTO o intervalo do exercício é de 7 dias ou mais, o sistema DEVE mostrar o campo de digitar, sem peças
2. O sistema DEVE ignorar espaços no começo, no fim e repetidos
3. O sistema DEVE aceitar cada resposta cadastrada, como `-p 8080:80` e `--publish 8080:80`
4. SE o teclado troca dois hifens por travessão ou aspas retas por curvas, ENTÃO o sistema DEVE comparar como se a troca não tivesse acontecido
5. SE o campo está vazio, ENTÃO "Check" DEVE pedir a resposta, sem contar erro
6. SE a resposta não é igual a nenhuma aceita, ENTÃO o sistema DEVE mostrar as duas e esperar a escolha da pessoa
7. QUANDO a pessoa escolhe "Just a typo", o sistema DEVE contar como acerto
8. QUANDO a pessoa escolhe "I missed it" ou toca em "Show answer", o sistema DEVE contar como erro

**Teste independente**: um exercício com intervalo de 7 dias, respondido com `--publish 8080:80`, volta em 15 dias.

### P1: Voltar na hora certa

**História**: Como pessoa que estuda, quero que o exercício volte quando estou perto de esquecer, sem misturar com os cartões.

**Critérios de aceite**:

1. QUANDO a pessoa acerta, o sistema DEVE marcar a próxima data em 3, 7, 15, 30 ou 60 dias, na ordem
2. QUANDO a pessoa erra, o sistema DEVE marcar a próxima data para o dia seguinte e voltar para as peças
3. O sistema DEVE mudar a data só com a primeira resposta da sessão
4. ENQUANTO há exercício vencido, o sistema DEVE mostrar em Today a linha "Fill in N blanks", com o singular correto
5. O sistema DEVE manter exercício novo fora de Today
6. O sistema DEVE deixar os exercícios fora de "Review N cards", das trilhas, do nível e de "Your progress"
7. QUANDO um assunto é escondido, o sistema DEVE deixar os exercícios dele fora de Today
8. QUANDO a pessoa exporta e importa uma cópia, o sistema DEVE manter as datas dos exercícios

**Teste independente**: com 2 cartões e 1 exercício vencidos, Today mostra "Review 2 cards" e "Fill in 1 blank", e cada linha abre só o que promete.

### P2: Conteúdo em que dá para confiar

**História**: Como pessoa que estuda, quero que todo comando esteja certo e tenha uma fonte para não aprender algo errado.

**Critérios de aceite**:

1. O sistema DEVE falhar na verificação SE um exercício não tem situação, parte que falta, três peças erradas, explicação e fonte com `https`
2. O sistema DEVE falhar na verificação SE uma peça errada é igual a uma peça certa do mesmo exercício
3. O sistema DEVE mostrar a mesma linha em 320 px, sem rolagem lateral

Que nenhuma peça errada forme outra resposta certa não dá para testar por máquina. Cada comando é rodado e conferido na documentação oficial, e o PR diz qual versão foi usada.

**Teste independente**: tirar a fonte de um exercício em uma cópia faz a verificação falhar.

## Primeiros exercícios

A parte que falta está entre colchetes. O sinal `$` aparece só nos comandos de terminal. Ao escrever os arquivos, entraram outras formas certas, como `HEAD~1 --soft`. A lista completa fica em `src/exercises/ready/`.

### Git

| Situação | Linha | Também aceita | Peças erradas |
| -------- | ----- | ------------- | ------------- |
| Criar uma branch e já entrar nela | `git switch [-c] feat/login` | `--create` | `-d`, `-f`, `-t` |
| Ver uma linha por commit no histórico | `git log [--oneline]` | | `--stat`, `--patch`, `--all` |
| Escolher, trecho por trecho, o que entra no commit | `git add [-p]` | `--patch` | `-A`, `-u`, `-n` |
| Ver o que vai entrar no próximo commit | `git diff [--staged]` | `--cached` | `--stat`, `--name-only`, `--check` |
| Tirar um arquivo do próximo commit sem perder o que mudou nele | `git restore [--staged] app.js` | `-S` | `--worktree`, `--source=HEAD`, `--ours` |
| Corrigir a mensagem do último commit, ainda não enviado | `git commit [--amend]` | | `--no-verify`, `--allow-empty`, `--signoff` |
| Desfazer o último commit e manter as mudanças prontas para outro | `git reset [--soft HEAD~1]` | `--soft HEAD~`, `--soft HEAD^` | `--hard`, `--mixed`, `HEAD` |
| Desfazer um commit já enviado, sem apagar o histórico | `git [revert] a1b2c3d` | | `reset`, `restore`, `rebase` |
| Guardar as mudanças para depois, com os arquivos novos | `git stash [-u]` | `--include-untracked`, `push -u` | `-p`, `list`, `pop` |
| Enviar uma branch nova e ligá-la à do GitHub | `git push [-u origin] feat/login` | `--set-upstream origin` | `--force`, `--tags`, `--delete` |

### Docker

| Situação | Linha | Também aceita | Peças erradas |
| -------- | ----- | ------------- | ------------- |
| Abrir o nginx na porta 8080 do computador, com ele atendendo na 80 | `docker run -d [-p 8080:80] nginx` | `--publish 8080:80`, `-p8080:80`, `--publish=8080:80` | `-v`, `80:8080`, `--name` |
| Guardar os dados do Redis em um volume chamado `dados` | `docker run -d [-v dados:/data] redis` | `--volume dados:/data`, `--volume=dados:/data` | `-p`, `/data:dados`, `--name` |
| Apagar o contêiner assim que ele terminar | `docker run [--rm] alpine date` | | `-d`, `--init`, `--name` |
| Listar também os contêineres parados | `docker ps [-a]` | `--all` | `-q`, `-s`, `-n` |
| Acompanhar os registros enquanto eles chegam | `docker logs [-f] api` | `--follow` | `-t`, `--details`, `--tail` |
| Abrir um terminal em um contêiner que está rodando | `docker [exec -it] api sh` | `exec -ti`, `exec -i -t`, `exec -t -i` | `run`, `attach`, `-d` |
| Criar uma imagem com nome a partir da pasta atual | `docker build [-t] minha-api .` | `--tag` | `-f`, `--target`, `--no-cache` |
| Subir os serviços do Compose e liberar o terminal | `docker compose up [-d]` | `--detach` | `--build`, `--watch`, `--no-deps` |
| Reconstruir as imagens ao subir os serviços | `docker compose up [--build]` | | `-d`, `--no-deps`, `--force-recreate` |
| Parar e remover os contêineres do Compose, mantendo os volumes | `docker compose [down]` | | `stop`, `pause`, `restart` |

## Dados

Os exercícios ficam separados dos cartões, em um arquivo por assunto. Assim nenhuma conta de cartão muda por engano. O nome novo no código é `exercise`, e entra no [glossário](14-engineering-rules.md#glossário) junto com a primeira entrega.

| Campo | Valor |
| ----- | ----- |
| `id` | texto único, que começa com `fill-` e nunca muda depois de publicado |
| `topic` | id do assunto, como `docker` |
| `situation` | texto em português: o que a pessoa quer fazer |
| `before`, `after` | texto da linha antes e depois da parte que falta |
| `pieces` | uma a três peças certas, na ordem. Juntas, com um espaço, são a resposta |
| `wrongPieces` | três peças erradas |
| `accepted` | outras respostas certas, ou vazia |
| `terminal` | verdadeiro para mostrar o `$` |
| `ignoreCase` | verdadeiro só no SQL |
| `explanation` | uma ou duas frases |
| `source` | `{ title, url }`, da documentação oficial |

- **Próxima data:** no mesmo lugar da dos cartões, em `cardReviews`, com o `id` do exercício. Não há chave nova no aparelho, e a cópia exportada já leva esse dado.
- **Histórico:** cada resposta que muda a data entra em `reviewAnswers`, com o formato `fill-blank`. O texto digitado não é guardado.

## Casos de borda

- SE a pessoa abre um assunto sem exercícios, ENTÃO o sistema DEVE deixar "Fill in the blank" fora das escolhas
- SE todos os exercícios do assunto já têm data futura, ENTÃO a sessão DEVE avisar que é treino e não mudar as datas, como nos cartões
- SE um exercício é retirado do app, ENTÃO a data guardada dele DEVE ficar sem efeito, e Today não o conta
- SE o app volta para uma versão anterior a esta, ENTÃO as datas DEVEM continuar guardadas. As respostas deste formato saem do histórico, porque aquela versão não o conhece
- O campo de digitar DEVE desligar a correção, a primeira letra maiúscula e o corretor do teclado
- Enter no campo DEVE fazer o mesmo que "Check", e tudo DEVE funcionar só com o teclado
- O resultado DEVE ser lido pelo leitor de tela, e cada espaço vazio DEVE ter um nome
- A situação e a explicação ficam em português, e os botões seguem o idioma do app (decisão 69)

## Entregas

| Parte | O que entra |
| ----- | ----------- |
| 1 | O formato completo, a linha em Today e os 20 exercícios de Git e Docker |
| 2 | Linux, no assunto de sistemas operacionais |
| 3 | SQL, no assunto de banco de dados |
| 4 | Python |
| 5 | Redes |

As partes 2 a 5 só acrescentam conteúdo, e cada lista é mostrada antes de entrar. Se a parte 1 não for usada em quatro semanas, as outras esperam.

## Riscos

| Risco | O que reduz |
| ----- | ----------- |
| Marcar um esquecimento como erro de digitação | A escolha é da pessoa, como em "Flashcards". Nas peças, quem corrige é o app |
| Um comando mudar em uma versão nova da ferramenta | Fonte oficial em cada exercício, e só opções usadas no dia a dia |
| Digitar no celular incomodar | Só a parte que falta é digitada, e a linha separada em Today pode esperar o computador |

## Rastreio dos requisitos

| Requisito | História | Parte | Situação |
| --------- | -------- | ----- | -------- |
| LACUNA-01 | P1: Completar com peças | 1 | Pendente |
| LACUNA-02 | P1: Digitar o que já foi treinado | 1 | Pendente |
| LACUNA-03 | P1: Voltar na hora certa | 1 | Pendente |
| LACUNA-04 | P2: Conteúdo em que dá para confiar | 1 a 5 | Pendente |

## Critérios de sucesso

- Em quatro semanas, a pessoa pratica pelo menos uma vez por semana sem precisar de aviso
- Pelo menos metade dos 20 exercícios chega à forma de digitar
- Nenhuma data de cartão muda por causa dos exercícios
