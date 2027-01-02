# Fichas das tarefas

O [quadro](tasks.md) diz o que falta, a ordem e a situação. Esta página diz como fazer cada tarefa que faltava em 01/01/2027. A ficha de uma tarefa feita continua aqui, como registro. Leia a seção "Antes de começar" e a ficha da sua tarefa.

Tudo o que um agente precisa está nos dois repositórios, sem depender de uma ferramenta, de uma conversa anterior ou de uma página de fora. Se faltar uma informação, ela é perguntada à pessoa, e a resposta entra aqui.

## Antes de começar

1. **Tenha os dois repositórios, lado a lado:** [`trilhei-web`](https://github.com/trilhei/trilhei-web), o app, e [`trilhei-api`](https://github.com/trilhei/trilhei-api), o servidor. O quadro, as fichas e a maior parte das especificações ficam no primeiro, também para as tarefas do servidor.
2. **Leia o `AGENTS.md` do repositório da tarefa.** Ele vale para qualquer assistente. Depois, leia o que a ficha pedir em "Leia".
3. **Atualize a `main`** e confira no [quadro](tasks.md) se os pré-requisitos estão como "Feita". Se um não estiver, pare e diga qual.
4. **Veja se alguém já começou:** procure a branch da ficha entre as remotas e nos PRs abertos. Se ela existir, pergunte à pessoa antes de continuar ou de criar outra.
5. **Crie a sua pasta:** `git worktree add <pasta> -b <branch> origin/main`. Prepare-a com `npm install`, no app, ou com `cp .env.example .env` e `uv run poe up`, no servidor.
6. **Questione as regras de negócio** antes de escrever código ou plano, com o [roteiro](specs/README.md#roteiro-das-perguntas). Mostre "Entendi assim", faça uma pergunta por vez e espere a confirmação da pessoa. Algumas fichas trazem perguntas já conhecidas. Elas são o começo da lista, e a recomendação ao lado não vale como resposta.

### Para terminar

1. Rode a verificação completa. No app: `npm test`, `npm run types`, `npm run lint`, `npm run format:check`, `npm run build` e, se a tela mudou, `npm run test:e2e`. No servidor: `uv run poe check`. Uma tarefa que só escreve em `docs/` confere os links e o texto.
2. Abra o PR, com o que foi testado e o que não foi.
3. Peça a revisão a um segundo agente, em uma sessão nova e sem esta conversa. Ele pode ser de outra ferramenta. Entregue só a especificação, o plano, a ficha e o PR, com as [regras da revisão](specs/14-engineering-rules.md#revisão-do-segundo-agente).
4. Corrija o que ele achar. O último commit troca a situação no quadro, como diz a [regra 7](tasks.md#como-trabalhar).
5. Peça o merge à pessoa. Só ela autoriza.

### Dois tipos de tarefa

- **De plano** (S-01, S-03, C-04, C-10a e C-11a): só escreve em `docs/`. Testes pequenos ficam em uma cópia descartável, fora da `main`. Ela termina com a aprovação da pessoa, e as [partes de um plano](plans/README.md#o-que-um-plano-tem) são sempre as mesmas. O plano traz a ficha das tarefas seguintes, com arquivos, testes e branch.
- **De construção** (as outras): começa com o plano aprovado. Se a realidade não couber nele, o agente para, explica e propõe a mudança no texto.

## Onde está cada ficha

| Tarefa | Ficha |
| ------ | ----- |
| P-02, P-03 e P-06 | [Nesta página](#tarefas-da-pessoa) |
| P-04 e P-05 | [Nesta página](#tarefas-da-pessoa) |
| P-07, N-03 e N-05 | [Plano do nome e do endereço](plans/name-and-address.md#n-03-o-nome-trilhei) |
| A-01 | [Nesta página](#a-01-conferir-o-endereço-de-teste) |
| S-01 a S-05 | [Nesta página](#s-01-plano-da-publicação) |
| C-02f | [Plano da conta](plans/account.md#c-02f-publicar-no-ambiente-de-teste) |
| C-03 | [Plano da conta](plans/account.md#c-03-telas), com o [primeiro passo](#c-03-telas-da-conta) aqui |
| C-04 a C-11c | [Nesta página](#c-04-plano-da-sincronização-e-da-cópia-diária) |

## Tarefas da pessoa

O agente guia, um passo por vez, e confere o que dá para ver de fora. Ele não cria conta, não aceita termos, não digita senha e não pede para ver um segredo. Um endereço de banco com senha nunca entra em conversa, arquivo, commit ou PR.

### P-02: endereço de teste na Vercel

- [ ] Autorizar a Vercel a ler só o repositório `trilhei-web`
- [ ] Importar o projeto com o nome `trilhei-web`, no plano gratuito, com `VITE_TEST_SITE=true` em Production e Preview
- [ ] Acrescentar `trilhei.vercel.app`, com um redirecionamento temporário (307) para o endereço de teste. Se só houver o permanente (308), deixar o nome em um projeto vazio ([motivo](plans/name-and-address.md#o-que-depende-da-pessoa))
- [ ] Dizer ao agente o endereço de teste. Ele é público e pode ser escrito nos documentos

**Se a Vercel recusar o repositório da organização:** parar. A documentação dela se contradiz sobre isso. As saídas são passar o repositório para a conta pessoal, que é a recomendada e muda a decisão 58, ou publicar pelo GitHub Actions, com uma chave a mais para guardar. A pessoa escolhe.

### P-03: contas do servidor

- [ ] Criar a conta no Neon, no plano gratuito, e um projeto com PostgreSQL 18 na região de São Paulo
- [ ] Criar na Vercel um projeto vazio para o servidor, com o nome `trilhei-api`, no plano gratuito
- [ ] Dizer ao agente só que os dois existem. A S-01 diz onde cada segredo é cadastrado, e a pessoa o cadastra

### P-04: Android de verdade

- [ ] Abrir o endereço de teste, instalar o app, começar um foco e desligar a internet. O foco continua, e as tarefas estão lá
- [ ] Repetir o caminho principal com o leitor de tela ligado: criar uma tarefa, concluir e responder um cartão
- [ ] Depois de uma publicação nova, fechar o app de verdade e abrir de novo. A versão nova entra, sem aviso e sem perder nada
- [ ] Contar ao agente o que não funcionou, com o passo. Ele registra o erro e o corrige em um PR próprio

### P-05: textos em português

- [ ] Trocar o idioma na engrenagem e passar por todas as telas, inclusive as vazias e uma sessão de revisão
- [ ] Anotar cada texto estranho: a tela, o texto de hoje e o que ficaria melhor. A [N-03](plans/name-and-address.md#n-03-o-nome-trilhei) corrige

### P-06: privacidade

- [ ] Escolher o contato que o aviso de privacidade mostra. Ele fica na configuração da hospedagem, e nunca no repositório
- [ ] Pedir a alguém da área jurídica a conferência da base legal, dos contratos com os fornecedores e dos dados fora do Brasil. O ponto de partida é [Dados pessoais e LGPD](specs/08-account-and-sync.md#dados-pessoais-e-lgpd)

## App

### A-01: conferir o endereço de teste

- **Objetivo:** provar que o app publicado se comporta como no computador, e fechar a parte 1
- **Pré-requisito:** P-02, com o endereço informado pela pessoa
- **Repositório e branch:** `trilhei-web`, `docs/test-site-checked`
- **Arquivos:** só `docs/`, `README.md` e a linha do estado no `AGENTS.md`. Um erro no código vira um PR próprio, com um teste que falha antes
- **Leia:** [WEB-01](specs/12-trilhei-web.md#p1-o-mesmo-app-em-um-repositório-novo), o [UC-01](specs/12-trilhei-web.md#uc-01-conferir-o-app-novo-contra-o-atual) e o `vercel.json`

- [ ] WEB-01.7. `curl -sI <endereço>` mostra `X-Robots-Tag: noindex`, e os outros cabeçalhos são os do `vercel.json`, inclusive a CSP
- [ ] `curl -sI <endereço>/sw.js` mostra `max-age=0, must-revalidate`
- [ ] `curl -sI https://trilhei.vercel.app` redireciona para o endereço de teste, se a P-02 pôde criar o redirecionamento
- [ ] WEB-01.8. O aviso de teste aparece em todas as telas de `src/router.tsx`, e cada endereço abre direto, sem 404. Inclua os que levam um id, como `/task/:id`, `/goals/:id`, `/review/:topic` e `/review/path/:pathId`, com os dados importados no item do UC-01
- [ ] Depois da primeira visita, o app abre sem internet, com as tarefas
- [ ] O navegador do computador oferece a instalação, e o app instalado abre. Um agente sem navegador com janela pede essa conferência à pessoa e diz isso no PR
- [ ] UC-01. Em uma janela anônima, com o relógio do navegador fixado em `2026-12-30T12:00:00.000Z`, importar `tests/fixtures/backup-v1-full.json`, exportar e comparar com `tests/fixtures/backup-v2-full.json`, que é o mesmo arquivo convertido. Eles são iguais, fora `exportedAt`. Em outro dia, o ritmo das metas muda `lastDate`, e a diferença não é um erro
- [ ] Escrever o endereço no `README.md` e dizer no [roadmap](roadmap.md) que a parte 1 terminou. A prova de cada item vai para o PR

**Não dá para testar aqui:** Android de verdade, que é a P-04, e iPhone, que ninguém tem para testar.

## Servidor no ar e contrato

As cinco seguem a [especificação 13](https://github.com/trilhei/trilhei-api/blob/main/docs/specs/13-trilhei-api.md), e a conta continua desligada em todas.

### S-01: plano da publicação

- **Objetivo:** saber, com um teste pequeno, se a hospedagem escolhida funciona, e escrever o plano da parte 2
- **Pré-requisito:** P-03
- **Repositório e branch:** `trilhei-api`, `docs/hosting-plan`
- **Arquivos:** `docs/plans/hosting.md` (novo), `docs/plans/README.md` e `docs/roadmap.md`
- **Leia:** na especificação 13, "A investigar no plano", "Configuração e ambientes", "Requisitos de qualidade" e API-02; `Dockerfile`, `src/config.py`, `src/database.py`, `docker/init.sql` e a seção "Banco" de `docs/architecture.md`

O teste usa o projeto vazio da P-03 e um banco sem dado nenhum. A pessoa autoriza a Vercel a ler também o `trilhei-api`, liga o projeto a ele e cadastra os segredos. O teste é a prévia de uma branch descartável, que nunca vai para a `main`, e a pessoa aceita antes do primeiro push.

| O plano responde | Ponto de partida |
| ---------------- | ---------------- |
| O `Dockerfile` roda na Vercel, com o FastAPI assíncrono? | Se não, a especificação 13 já prevê o modo sem contêiner. Conferir na documentação atual se ele ainda é beta |
| A conexão agrupada do Neon funciona com o asyncpg e o SQLAlchemy? | Se não, conexão direta, com poucas por função. Conferir também quantas cada função abre |
| Como nascem os dois usuários do banco? | No computador, `docker/init.sql` cria o `trilhei_api`. No Neon, esse arquivo não roda |
| Como ficam separados os bancos de pré-visualização e de produção? | Um segredo não passa de um ambiente para outro |
| Quem roda a migração, e quando? | Em um passo próprio, antes do código novo e com aceite. `MIGRATION_URL` não chega à API |
| Quais configurações cada ambiente recebe? | `ENVIRONMENT`, `DATABASE_URL` e, só na migração, `MIGRATION_URL`. `ACCOUNTS_ENABLED` fica ausente |
| Como voltar uma versão que deu errado? | A migração anterior continua valendo, porque tirar uma coluna são duas entregas |
| O que a hospedagem guarda nos registros, e por quanto tempo? | A especificação 8 deixou essa conferência para esta parte |
| Quanto demora o primeiro pedido com tudo parado? | Medir mais de uma vez, com a função e o banco dormindo |

- [ ] Cada linha da tabela tem uma resposta, com o que foi medido ou o link da documentação lida
- [ ] O plano traz a ficha da S-02, com arquivos, testes e o que só a pessoa faz
- [ ] O que foi criado para o teste está listado, e a pessoa decide o que apagar
- [ ] O custo continua zero, e o plano diz o que aconteceria ao passar do limite gratuito

**Perguntas de negócio já conhecidas:**

| Situação | Recomendação |
| -------- | ------------ |
| O plano gratuito chega ao limite no meio do mês, e o servidor para até o mês seguinte. Isso é aceitável? | Sim. O app continua nos aparelhos, e pagar pede uma decisão nova |
| Um agente pode publicar na pré-visualização sem pedir a cada vez? | Sim, sem dado real. Produção continua pedindo |

### S-02: publicar o servidor

- **Objetivo:** ter `/api/health` respondendo em um endereço, com um banco para cada ambiente
- **Pré-requisito:** S-01, com o plano aprovado
- **Repositório e branch:** `trilhei-api`, a branch que o plano disser
- **Arquivos:** os do plano, mais `README.md`, `docs/architecture.md`, `docs/roadmap.md` e o rastreio de API-02

- [ ] API-02.1. `/api/health` responde 200 no endereço. Com o banco de pré-visualização inacessível, responde 503 em até 10 segundos
- [ ] API-02.2. Pré-visualização e produção usam bancos diferentes, e uma linha criada em um não aparece no outro
- [ ] API-02.3. A migração roda do zero no Neon, com o usuário dono. Com o usuário da API, criar uma tabela é recusado
- [ ] API-02.4. Sem `DATABASE_URL`, a publicação falha e diz o nome do que falta, sem mostrar valores
- [ ] API-02.5. O `X-Request-Id` da resposta é achado no registro da hospedagem, sem corpo, cookie ou endereço de internet na nossa linha
- [ ] API-02.6. O teste que já existe passa, e um erro 500, se aparecer, não mostra detalhe interno. Nenhum erro é provocado de propósito em produção
- [ ] API-02.7. `/docs`, `/redoc` e `/openapi.json` não abrem em produção
- [ ] Os endereços da conta respondem 404
- [ ] `/api/health` responde em até 300 ms em 95% das vezes, com tudo acordado. O número e o tempo do primeiro pedido ficam escritos em `docs/architecture.md`

### S-03: plano do contrato

- **Objetivo:** provar que o cookie de login atravessa o app, e escrever o plano da parte 3
- **Pré-requisitos:** S-02 e A-01
- **Repositório e branch:** `trilhei-api`, `docs/app-contract-plan`
- **Arquivos:** `docs/plans/app-contract.md` (novo), `docs/plans/README.md` e `docs/roadmap.md`
- **Leia:** API-03 e "A investigar no plano", na especificação 13; [o que espera a hospedagem](plans/account.md#o-que-espera-a-hospedagem); `src/same_origin.py` e `src/auth/cookie.py`, no servidor; `vercel.json`, `vite.config.ts` e `pwa/sw.js`, no app

| O plano responde | Ponto de partida |
| ---------------- | ---------------- |
| Um cookie `__Host-`, `Secure`, `HttpOnly` e `SameSite=Strict` passa pelo repasse da Vercel nos dois sentidos? | Se não, a saída é um domínio próprio antes da hora, e a pessoa decide |
| `Sec-Fetch-Site` e `Origin` chegam ao servidor como o navegador os mandou? | Sem eles, todo pedido que grava responde 403 |
| Como o servidor recusa quem não veio pelo app? | Um segredo entre os dois projetos, que dê para trocar sem parar o app |
| Onde o repasse entra no `vercel.json`? | Antes da regra que devolve o `index.html` para qualquer caminho |
| E no computador? | O Vite pode repassar `/api` para `http://localhost:8000` |
| O service worker deixa as respostas de `/api` fora do cache? | É um caso de borda da especificação 8, e precisa de teste |
| O que avisa no PR que o contrato quebrou? | Comparar o `openapi.json` da branch com o da `main` |
| Como o app gera os tipos, e de qual versão do contrato? | Uma biblioteca nova pede explicação e aceite. O erro sai como `application/problem+json`, e o contrato diz `application/json` |

- [ ] Cada linha da tabela tem uma resposta, com a prova
- [ ] O teste do cookie usou valores inventados, e o que foi publicado para ele saiu do ar
- [ ] O plano traz as fichas da S-04 e da S-05, na ordem em que entram em uso sem parar o app

### S-04: contrato, no servidor

- **Objetivo:** avisar quando uma mudança quebra o app, e recusar quem não vem por ele
- **Pré-requisito:** S-03, com o plano aprovado
- **Repositório e branch:** `trilhei-api`, a branch que o plano disser

- [ ] API-03.3. Um PR que tira ou renomeia um campo recebe o aviso de quebra. Um que só acrescenta não recebe
- [ ] API-03.6. Um pedido direto ao servidor é recusado com 403, e o mesmo pedido pelo app passa
- [ ] `/api/health` continua respondendo à hospedagem, como o plano decidir
- [ ] Trocar o segredo não derruba o app: por um tempo, valem o antigo e o novo

### S-05: contrato, no app

- **Objetivo:** o app chama `/api` no próprio endereço, com os tipos do contrato
- **Pré-requisito:** S-04
- **Repositório e branch:** `trilhei-web`, a branch que o plano disser

- [ ] API-03.4. Os tipos são gerados do `openapi.json`. Renomear um campo em uma cópia faz `npm run types` falhar
- [ ] API-03.5. `/api/health` responde pelo endereço do app, e o cookie de teste chega nos dois sentidos
- [ ] As rotas do app continuam abrindo direto, e a CSP não afrouxa
- [ ] O service worker não guarda resposta de `/api`, com teste
- [ ] Sem servidor e sem internet, o app abre e funciona como hoje

## Conta e sincronização

Todas seguem a [especificação 8](specs/08-account-and-sync.md). Os testes usam contas inventadas. Dados reais só entram depois da C-08. A única exceção é o e-mail e a senha da pessoa responsável, que cria a própria conta [no fim da C-03](plans/account.md#c-03-telas).

### C-03: telas da conta

- **Objetivo:** criar a conta, entrar, sair e cuidar dos próprios dados pela tela, só no site de teste
- **Pré-requisitos:** C-02f e L-10
- **Repositório:** `trilhei-web`

O [plano da conta](plans/account.md#c-03-telas) já diz quais são as telas. Antes do código, o agente:

- [ ] Escreve a ficha completa naquele plano: arquivos, branch, textos nos dois idiomas e um teste para cada critério da linha da C-03 no quadro
- [ ] Mostra cada tela com conteúdo real, em tamanho de celular e de computador, também com erro, com espera e sem internet
- [ ] Propõe os nomes que o [glossário](specs/14-engineering-rules.md#glossário) deixou "A definir na C-03"
- [ ] Espera a aprovação da pessoa

**Não entra:** a tela de entrar que cobre as tarefas e o espaço separado de cada conta. Eles são da C-06.

**Perguntas de negócio já conhecidas:**

| Situação | Recomendação |
| -------- | ------------ |
| Até a sincronização existir, a pessoa entra e a lista continua igual. O que a tela da conta diz? | "Your tasks are still only on this device.", para ela não achar que já há uma cópia |
| A conta foi excluída, e as tarefas continuam no aparelho "até a pessoa decidir apagá-las". Onde ela as apaga? | A tela do fim diz que elas ficaram no aparelho e oferece apagar ali, com confirmação |
| Alguém abre um convite com outra conta aberta no mesmo navegador. O que aparece? | Um aviso de que há uma conta aberta, com a opção de sair dela antes |
| "Log out everywhere" encerra também o aparelho em uso? | Sim, porque o critério diz todas as sessões. O botão avisa antes |

### C-04: plano da sincronização e da cópia diária

- **Objetivo:** decidir como tarefas e focos ficam iguais em todos os aparelhos, e como recuperar o banco
- **Pré-requisito:** C-02e
- **Repositório e branch:** `trilhei-web`, `docs/sync-plan`
- **Arquivos:** `docs/plans/sync.md` (novo), `docs/plans/README.md`, `docs/roadmap.md`, as fichas da C-05 à C-07 nesta página e, se as divisões mudarem, as linhas delas no quadro
- **Leia:** na especificação 8, os casos de uso UC-02 e UC-03, CONTA-05, os critérios 12 a 15 de "Entrar e sair", "Versão antiga do app", "Desempenho", "Casos de borda", "Cópia de segurança" e "Aviso de erro no servidor"; as decisões 65 a 68, 73 e 84; [Dados no localStorage](architecture.md#dados-no-localstorage), `src/tasks/`, `src/focuses/` e `src/backup/`, no app; `docs/architecture.md`, no servidor

O que já se sabe do código de hoje:

- As tarefas são uma lista só, gravada inteira em `tasks`, e a ordem da tela é a ordem dela. Nenhum campo guarda a hora em que mudou
- Excluir uma tarefa a tira da lista, sem deixar rastro
- A tarefa que se repete aponta para a próxima em `nextId`, criada com um UUID novo em cada aparelho
- `focusSessions` guarda o título da tarefa, e os focos da revisão usam `taskId` igual a `review`
- O servidor aceita até 1 MB por pedido, e nenhum módulo usa a conta ainda. `src/auth/service.py` nasce nesse primeiro uso
- As regras da especificação foram aceitas antes de alguém testá-las contra o código. As perguntas no fim desta ficha mostram onde elas se chocam ou não preveem o caso. A resposta da pessoa muda a especificação antes de o plano ser escrito

| O plano responde | O que a especificação já exige |
| ---------------- | ------------------------------ |
| Como o app sabe qual campo mudou, e quando? | Juntar campo por campo, e cada etapa de uma tarefa conta como um campo |
| O que acontece com um relógio adiantado? | A hora da mudança é limitada à do servidor |
| Como a ordem da lista sincroniza? | Nenhuma tarefa se perde quando dois aparelhos a mudam |
| Como a repetição cria uma próxima só? | Critério 13 de CONTA-05 |
| Onde fica a fila do que falta enviar, e o que acontece se o aparelho ficar sem espaço? | Ela sobrevive a fechar o app e a sair da conta |
| Como cada conta tem o próprio espaço no aparelho? | Nada é apagado ao sair, e quem usa sem conta tem um espaço separado |
| Como a passagem dos dados de hoje para esse espaço não perde nada? | Toda leitura passa por `normalizeTask()`, e uma cópia é guardada antes |
| Como o servidor devolve um campo que o aparelho antigo não conhece? | Ele volta sem ser apagado, e a versão anterior vale por 30 dias |
| Por quanto tempo fica o rastro de uma tarefa excluída? | O id e a data, sem o texto, por 12 meses |
| O que acontece com um aparelho parado há mais de 12 meses? | Ele é tratado como novo, e pede confirmação antes de juntar |
| O que acontece se a sessão vence durante a escrita ou durante um foco? | O que está sendo escrito é guardado antes, e o fim do foco é esperado |
| O que um aparelho mostra de uma tarefa com `stepId`, se a meta dela ainda não sincroniza? | As metas só chegam na C-10c. A tarefa não pode quebrar a tela nem perder a ligação |
| Como outro módulo sabe quem é a conta do pedido? | A rota recebe `CurrentSession`, e `tests/test_layers.py` só aceita importar o `service.py` de outro módulo |
| Quais são os endereços, as tabelas, os índices e o tamanho de cada envio? | 1.000 tarefas sem mudança em até 300 ms, em 95% das vezes, e o mesmo envio gravado uma vez só |
| Qual é o limite de pedidos por conta? | Ele ficou para a C-05 no [plano da conta](plans/account.md#pontos-aprovados) |
| Onde fica a cópia cifrada, com qual ferramenta, e quem guarda a chave? | 30 dias, fora do banco, em armazenamento privado, e nunca como artefato do GitHub. A execução só sabe cifrar |
| Como a execução diária continua depois de 60 dias sem atividade no repositório? | Sem ela não há cópia nem aviso |
| Como a execução chama a limpeza? | `src/auth/commands.py` não tem esse comando, e recusa rodar com a conta desligada, como ela fica em produção até a C-08 |
| Como uma conta excluída não volta com uma cópia recuperada? | O número dela fica guardado por 30 dias |

- [ ] Cada linha da tabela tem uma resposta, com o que se ganha e o que se perde
- [ ] Cada critério de CONTA-05, os critérios 12 a 15 de CONTA-03 e cada [caso de borda](specs/08-account-and-sync.md#casos-de-borda) têm pelo menos um teste no plano, como [Dado, Quando, Então](specs/README.md#critérios-e-testes)
- [ ] As telas novas aparecem com conteúdo real nos dois idiomas: juntar ou usar só as da conta, sair com mudanças por enviar, a hora da última sincronização e o aviso depois de um dia sem conseguir
- [ ] Um ensaio descartável junta duas listas mudadas em dois aparelhos, e nenhuma tarefa some
- [ ] O plano diz o custo e explica cada biblioteca ou serviço novo, que dependem de aceite
- [ ] As tarefas da C-05 à C-07 foram confirmadas ou divididas, cada uma com branch, arquivos e testes

**Perguntas de negócio já conhecidas:**

| Situação | Recomendação |
| -------- | ------------ |
| A pessoa exclui uma tarefa no celular e toca em Undo. A exclusão já foi enviada, e a regra diz que excluída continua excluída. O que vale? | O Undo. A exclusão só é enviada depois dos 8 segundos |
| Dois aparelhos sem internet fazem um foco cada na mesma tarefa. Ela mostra 1 ou 2? | 2, porque os dois aconteceram. "Vale o mais recente" não serve para contagem |
| "Mais recente" é o que a pessoa mudou por último, ou o que chegou por último ao servidor? | O que ela mudou por último, com a hora limitada à do servidor |
| Ao juntar, os dois lados têm uma tarefa "Estudar Docker", criadas separadas. Fica uma ou ficam duas? | Ficam as duas. Juntar por título uniria tarefas diferentes |
| Os dois lados têm a mesma tarefa, vinda da mesma cópia importada, com prazos diferentes. Qual vale? | O mais recente, campo por campo. Sem a hora da mudança, o da conta |
| A pessoa escolhe "usar só as da conta". Como ela recupera as que estavam no aparelho? | Elas continuam no espaço sem conta daquele aparelho |
| A tarefa vai para Today no celular. Ela também vai no computador? | Sim. O dia é um só para a pessoa |
| A tarefa diária foi concluída no celular e reaberta no computador. O que acontece com a próxima? | Vale a última ação. A próxima só sai se ninguém mexeu nela, como hoje |
| A tarefa é excluída em um aparelho enquanto o foco dela corre no outro. O foco para? | Não. Ele termina e conta no resumo, e a tarefa continua excluída |
| Os dois aparelhos rodam focos ao mesmo tempo, em tarefas diferentes. Os dois contam? | Sim. "Só uma tarefa roda por vez" vale em cada aparelho |
| A tarefa de uma etapa é concluída no computador, que ainda não tem a meta. A etapa é marcada no celular? | Sim, quando a tarefa chegar lá |
| O servidor perde o banco, e a última cópia é da noite anterior. Perder no servidor até um dia é aceitável? | Sim. Os aparelhos ainda têm os dados e os enviam de novo |

### C-05: juntar mudanças, no servidor

- **Objetivo:** receber e devolver tarefas e focos, sem perder mudança de nenhum aparelho
- **Pré-requisito:** C-04, com o plano aprovado
- **Repositório:** `trilhei-api`, no módulo `src/sync/`, criado por `uv run poe create-module --module sync`

- [ ] CONTA-05, critérios 4 a 6, 8 e 11 a 14, na API
- [ ] Uma segunda conta recebe 404 em cada endereço novo, e `tests/auth/test_every_address.py` passa com eles
- [ ] As tabelas novas entram na exportação e na exclusão da conta, como `test_account_data.py` exige
- [ ] O limite de pedidos responde 429, e a data da última sincronização é gravada
- [ ] Título e descrição de tarefa nunca aparecem no registro
- [ ] O tempo com 1.000 tarefas foi medido

### C-06: enviar e buscar, no app

- **Objetivo:** a mesma lista no celular e no computador, com e sem internet
- **Pré-requisitos:** C-03, C-05 e P-07
- **Repositório:** `trilhei-web`

- [ ] CONTA-05 inteira e CONTA-03, critérios 12 a 15, na tela
- [ ] *Dado* dois navegadores sem internet que mudam a mesma lista, *quando* os dois voltam, *então* ficam iguais e nenhuma tarefa some
- [ ] *Dado* um aparelho com tarefas e sem conta, *quando* o app é atualizado, *então* nada muda e nada é enviado
- [ ] *Dado* o servidor fora do ar, *quando* a pessoa usa o app, *então* nenhuma tela espera por ele
- [ ] O princípio 3 da constituição e a pergunta 7 do roadmap recebem o [texto já aceito](specs/08-account-and-sync.md#princípio-que-muda)

**Perguntas de negócio já conhecidas:**

| Situação | Recomendação |
| -------- | ------------ |
| A pessoa sai da conta com um foco correndo. O que acontece com ele? | O app avisa e espera a escolha: terminar o foco ou sair e descartá-lo |
| Quem usa o app sem conta cria uma agora, com 40 tarefas no aparelho. Elas sobem sozinhas? | Não. Aparece a mesma pergunta de juntar ou usar só as da conta |
| Tema, idioma e ruído acompanham a conta? | Não. A especificação já deixa o ruído de fora, e os outros dois dependem do aparelho |

### C-07: cópia diária

- **Objetivo:** recuperar o banco de qualquer um dos últimos 30 dias, e saber quando o servidor parou
- **Pré-requisitos:** C-04, com o plano aprovado, e S-02, porque ela copia o banco publicado
- **Repositório:** `trilhei-api`

- [ ] A cópia sai cifrada da execução, e quem tem acesso ao GitHub não consegue abri-la
- [ ] Uma cópia é recuperada em um banco vazio, e o tempo fica escrito
- [ ] Uma conta excluída depois da cópia não volta
- [ ] A execução chama `/api/health`, confere a cópia do dia e roda a limpeza de `src/auth/cleanup.py`. Uma falha provocada gera o aviso
- [ ] Nenhum dado de pessoa aparece nos registros da execução, que são públicos

**Da pessoa:** guardar a chave que abre a cópia, fora do GitHub e da hospedagem, e cadastrar os segredos.

**Perguntas de negócio já conhecidas:**

| Situação | Recomendação |
| -------- | ------------ |
| Uma falha na cópia avisa por e-mail. E se a pessoa não vir o aviso por uma semana? | Repetir o aviso a cada dia em que falhar |
| Recuperar uma cópia é um comando que só a pessoa roda? | Sim, porque só ela tem a chave |

### C-08: revisão de segurança

- **Objetivo:** achar falhas antes de existir um dado real no servidor
- **Pré-requisitos:** C-06 e C-07
- **Repositório e branch:** `trilhei-api`, `test/account-security`
- **Arquivos:** `docs/security-review.md` (novo) e os testes que faltarem. Uma correção, no servidor ou no app, é um PR próprio, com um teste que falha antes
- **Onde testa:** o app e o servidor, só no ambiente de teste do projeto. A varredura nunca aponta para a produção nem para endereço de terceiros

- [ ] Cada linha da [tabela de ameaças](specs/08-account-and-sync.md#segurança) tem um teste que passa
- [ ] A lista do OWASP ASVS 5.0, nível 2, foi percorrida, com a resposta de cada item que se aplica
- [ ] O OWASP ZAP rodou com e sem sessão
- [ ] Quem revisa não é quem escreveu o código
- [ ] O resultado diz o que não foi coberto. Uma falha ainda aberta é contada à pessoa, e não descrita em repositório público
- [ ] Sem falha alta ou crítica, a pessoa [liga a conta em produção](plans/account.md#ligar-em-produção)

**Perguntas de negócio já conhecidas:**

| Situação | Recomendação |
| -------- | ------------ |
| Uma falha média fica aberta. Ela impede ligar a conta? | Não impede, mas ganha uma tarefa com prazo, que a pessoa aceita |

### C-09: abrir os convites

- **Objetivo:** receber o primeiro convidado com tudo o que a lei e a especificação pedem
- **Pré-requisitos:** C-08 e P-06
- **Repositório e branch:** `trilhei-web`, `feat/privacy-notice`
- **Arquivos:** os textos do aviso em `src/language/`, a tela do convite feita na C-03, `docs/incident-plan.md` (novo) e a lista da especificação 8

- [ ] Cada item de [Antes do primeiro convidado](specs/08-account-and-sync.md#antes-do-primeiro-convidado) está marcado, com o link da prova
- [ ] O aviso de privacidade está nos dois idiomas e diz o que a [especificação](specs/08-account-and-sync.md#dados-pessoais-e-lgpd) pede. A pessoa aprovou o texto
- [ ] O plano para um vazamento diz quem faz o quê, na ordem, e como avisar cada convidado
- [ ] Um convite inventado percorre o [UC-01](specs/08-account-and-sync.md#uc-01-convidar-alguém) inteiro. O convite de verdade é criado e enviado só pela pessoa

**Perguntas de negócio já conhecidas:**

| Situação | Recomendação |
| -------- | ------------ |
| Um convidado fica um ano sem entrar. A conta continua guardada? | Avisar por fora do app e excluir depois de um prazo escrito no aviso de privacidade. O prazo é escolha da pessoa |
| O texto do aviso muda depois que alguém o aceitou. O que o convidado vê? | O texto novo na próxima entrada, com um novo aceite |
| Um convidado quer sair do app de vez. Quem apaga os dados do aparelho dele? | Ele mesmo, com a instrução na tela |

### C-10: sincronizar metas

- **Objetivo:** as metas ficam iguais em todos os aparelhos
- **Pré-requisito:** C-08
- **Três tarefas, cada uma com um PR:** C-10a, o plano, em `docs/plans/sync-goals.md` do `trilhei-web`, na branch `docs/sync-goals-plan`; C-10b, no `trilhei-api`; e C-10c, no `trilhei-web`

O plano reaproveita as regras da C-04 e responde o que é próprio das metas: etapa concluída em dois aparelhos, módulo que muda de ordem, `lastDate` quando dois aparelhos colocam etapas em Today no mesmo dia, e a ligação entre etapa e tarefa por `stepId`.

- [ ] *Dado* dois aparelhos que concluem etapas diferentes da mesma meta, *quando* sincronizam, *então* as duas ficam concluídas
- [ ] *Dado* o mesmo dia em dois aparelhos, *quando* o ritmo coloca etapas em Today, *então* nenhuma entra duas vezes

**Perguntas de negócio já conhecidas:**

| Situação | Recomendação |
| -------- | ------------ |
| Uma etapa é marcada no celular e desmarcada no computador. Qual vale? | A última ação, como nas tarefas |
| Uma meta é excluída em um aparelho, e uma etapa dela é concluída no outro. A meta volta? | Não. Vale a regra das tarefas, e a versão alterada fica guardada por 30 dias |
| O ritmo é de 1 etapa por dia, e cada aparelho colocou uma diferente em Today, sem internet. Ficam as duas? | Ficam, porque tirar uma apagaria uma escolha já vista. No dia seguinte, o ritmo volta ao normal |

### C-11: sincronizar cartões, revisões e respostas

- **Objetivo:** a revisão continua de onde parou no outro aparelho
- **Pré-requisito:** C-10c
- **Três tarefas, cada uma com um PR:** C-11a, o plano, em `docs/plans/sync-review.md` do `trilhei-web`, na branch `docs/sync-review-plan`; C-11b, no `trilhei-api`; e C-11c, no `trilhei-web`

O plano responde o que é próprio da revisão: o mesmo cartão respondido em dois aparelhos, quais preferências valem em todos, e o tamanho do histórico de 12 meses. Os cartões prontos não são enviados, porque já vêm com o app. Vão só os importados pela pessoa.

- [ ] *Dado* um cartão respondido no celular, *quando* o computador sincroniza, *então* a próxima data é a mesma
- [ ] *Dado* a mesma resposta enviada duas vezes, *quando* ela chega, *então* conta uma vez

**Perguntas de negócio já conhecidas:**

| Situação | Recomendação |
| -------- | ------------ |
| O mesmo cartão é acertado no celular e errado no computador, no mesmo dia. Quando ele volta? | No dia seguinte, porque o erro mostra que ele ainda não está firme. Hoje, ao importar uma cópia, vale a revisão mais recente, e a pessoa decide se isso muda |
| Um assunto é escondido no celular. Ele some também no computador? | Sim. O nível e os assuntos escondidos dizem respeito à pessoa. Formato e quantidade ficam em cada aparelho |
| Um cartão importado é excluído em um aparelho. As respostas dele somem? | Não. O cartão sai de todos, e o histórico continua por 12 meses, como hoje |
