# Trilhei API: a base do servidor

**Situação:** aprovada, ainda não construída
**Aprovação:** em 30/12/2026 (decisão 76). Já foram escolhidos Python com FastAPI (decisão 29), os repositórios (58), o padrão do servidor (59), a Lambda na AWS (60), o Neon (61) e a verificação automática (63). As regras de trabalho e de código estão na [especificação 14](14-engineering-rules.md)

## Problema

A conta e a sincronização precisam de um servidor. Escrever login, banco e publicação ao mesmo tempo misturaria três tipos de erro, e o primeiro deles já envolveria dados da pessoa.

**Menor versão que resolve:** um servidor sem dados pessoais, que sobe no computador, passa pela verificação, responde se está funcionando e tem um contrato com o app.

## Objetivos

- Ter em `trilhei-api` uma base em que cada módulo novo nasce no mesmo formato
- Resolver banco, configuração e publicação antes de existir dado para proteger
- Combinar com o app, por um contrato conferido na verificação, o que cada endereço recebe e devolve
- Rodar do mesmo contêiner no computador, na Vercel e na AWS

## Fora do escopo

| Item | Por que ficou de fora |
| ---- | --------------------- |
| Conta, sessão e sincronização | Ficam na [especificação 8](08-account-and-sync.md), que usa esta base |
| Processos `worker` e `scheduler` | Nenhuma função do app roda em segundo plano. A cópia diária e a conferência do servidor rodam no GitHub Actions. O assunto volta com o aviso de app fechado |
| WebSocket | O app sincroniza ao abrir e ao gravar. Aviso na hora não resolve um problema de hoje |
| Caddy | É um proxy reverso, que recebe o pedido e o repassa à API com HTTPS. A Vercel já faz isso, e no computador o Vite pode repassar `/api`. Volta se o servidor for para uma máquina própria |
| Mudança para a AWS | Tem especificação própria. Aqui entra só o que evita reescrever depois |

## Princípio que muda

A [constituição](../constitution.md) só muda com aprovação. Aceitar esta especificação aceita também este texto:

| Princípio | Hoje | Proposta |
| --------- | ---- | -------- |
| 6. Simples de manter | Sem servidor e sem biblioteca nova que não tenha sido explicada e aprovada | Um servidor só, e nenhuma biblioteca nova sem explicação e aprovação |

O princípio 3, dos dados da pessoa, só muda com a [especificação 8](08-account-and-sync.md). Esta base não recebe dado nenhum.

## Quem participa

| Quem | O que faz |
| ---- | --------- |
| App `trilhei-web` | É o único cliente da API |
| Pessoa responsável | Guarda os segredos, cria as contas nos serviços, aprova cada parte e pede cada merge |
| Agente | Escreve testes, código, migrações e documentos dentro do plano aprovado. Não vê segredo de produção |
| Hospedagem | Chama `/api/health` para saber se o servidor responde |

## Casos de uso

### UC-01: Subir o servidor em um computador novo

- **Quem:** pessoa responsável ou agente
- **Começa quando:** o repositório acaba de ser copiado
- **Caminho principal:** 1. Copia o arquivo de exemplo da configuração. 2. Roda `poe up`. 3. Abre `/api/health`
- **Se falta uma configuração:** o servidor para e diz o nome do que falta
- **Se a porta está em uso:** a pessoa troca a porta na configuração, sem mexer no código
- **Termina quando:** a resposta é 200

### UC-02: Criar um módulo

- **Quem:** agente
- **Começa quando:** a especificação de um domínio tem aceite
- **Caminho principal:** 1. Roda `poe create-module --module <nome>`. 2. Escreve os testes. 3. Preenche os arquivos. 4. Cria a migração, se houver tabela
- **Se o módulo já existe:** o comando recusa e nada muda
- **Termina quando:** os testes passam e o `openapi.json` está atualizado

### UC-03: Mudar o formato do banco

- **Quem:** agente, com aceite da pessoa responsável
- **Começa quando:** um plano aprovado pede uma tabela ou uma coluna
- **Caminho principal:** 1. Cria a migração. 2. A verificação a roda do zero e a partir da versão anterior. 3. Ela roda em produção antes do código novo
- **Se a coluna vai sair ou mudar de nome:** são duas entregas. A primeira acrescenta o novo e mantém o antigo, e a segunda remove o antigo
- **Se a migração falha em produção:** nada fica pela metade, e a versão anterior continua no ar
- **Termina quando:** o código novo está no ar com o formato novo

### UC-04: Mudar um endereço que o app usa

- **Quem:** agente
- **Começa quando:** um plano aprovado muda o contrato
- **Caminho principal:** 1. O servidor passa a aceitar o formato antigo e o novo. 2. O app passa a usar o novo. 3. O servidor deixa de aceitar o antigo
- **Se o app instalado ainda é o antigo:** ele se atualiza na abertura seguinte, e o passo 3 espera 30 dias ([versão antiga](08-account-and-sync.md#versão-antiga-do-app))
- **Termina quando:** só o formato novo existe

### UC-05: Descobrir por que um pedido falhou

- **Quem:** pessoa responsável
- **Começa quando:** o app mostra um erro
- **Caminho principal:** 1. Pega o código do pedido, que vem na resposta. 2. Procura por ele nos registros. 3. Vê a rota, o resultado e a duração
- **Termina quando:** a causa é achada sem que o registro tenha mostrado dado da pessoa

## Entregas

| Parte | O que entra | Dados reais? |
| ----- | ----------- | ------------ |
| 1 | Repositório, estrutura, comandos, contêineres, verificação e documentos | Não |
| 2 | Servidor na Vercel e banco no Neon | Não |
| 3 | Contrato entre o app e o servidor | Não |

O app vem primeiro. A parte 1 começa depois da etapa 2 do TypeScript no [app](12-trilhei-web.md#ordem-do-typescript), quando os formatos já estão definidos e em inglês. Daí em diante os dois se alternam, com uma entrega aberta por vez.

## Premissas e dúvidas

| Premissa / decisão | Escolha | Razão | Confirmado? |
| ------------------ | ------- | ----- | ----------- |
| Estrutura | Monólito modular, com uma pasta por domínio | Decisão 59 | s |
| Repositório | Público, na mesma organização do app | Decisão 58 | s |
| `worker`, `scheduler`, WebSocket e Caddy | Ficam de fora | Nada no app usa | s |
| Docker Compose | Sobe a API e o PostgreSQL no computador | São dois serviços | s |
| Banco e hospedagem | Neon e Vercel, com a Lambda depois | Decisões 60 e 61 | s |
| Publicação na Vercel | Pelo `Dockerfile`, que ela [aceita em beta](https://vercel.com/changelog/deploy-a-container-from-a-plain-dockerfile) | É a mesma imagem que vai para a Lambda. Se o beta falhar, a Vercel também roda FastAPI sem contêiner | s |
| Endereço para o app | O app repassa `/api` ao servidor | O navegador vê um endereço só, e o cookie de login não precisa de regra mais frouxa | s |
| Primeiro módulo | `health` fica em `src/`, sem pasta de domínio | Ele não tem regra nem tabela. O primeiro domínio de verdade é a conta | s |
| Versão do Python | A estável mais nova que todas as bibliotecas aceitam, fixada no projeto | Evita trocar logo depois de começar | s |
| Nomes no contrato | Os mesmos nomes em inglês do app | Decisão 70. Não há conversão entre os dois | s |
| Campos do JSON em `camelCase` | Sim | O app usa os campos como chegam | s |
| Custo | Zero, com alerta antes de qualquer cobrança | Decisão 73 | s |
| Hora de ir para a AWS | Só o servidor, depois de 30 dias de sincronização sem problema | Decisão 71 | s |
| Formato dos erros | RFC 9457, com `code` e `requestId` | É um padrão aberto, e o app decide pelo código, não pelo texto | s |
| Quando a migração roda | Um passo próprio, antes do código novo e com aceite | Uma função que sobe várias vezes ao mesmo tempo rodaria a migração mais de uma vez | s |
| Licença do código | Nenhuma por enquanto | Dá para ler, e reutilizar pede permissão. Vale para os dois repositórios (decisão 74) | s |

Tudo o que está nesta tabela foi aceito em 30/12/2026 (decisão 76).

## Padrão do servidor

Um monólito modular: um código só, dividido por domínio. Cada domínio é uma pasta com os mesmos arquivos (decisão 59).

| Arquivo do módulo | O que fica nele |
| ----------------- | --------------- |
| `router.py` | Endereços HTTP. Sem regra de negócio |
| `schemas.py` | Entrada e saída, em Pydantic |
| `models.py` | Tabelas, em SQLAlchemy |
| `service.py` | Regras de negócio e casos de uso |
| `dependencies.py` | O que o FastAPI injeta com `Depends`, como a conta da sessão |
| `constants.py`, `config.py`, `utils.py` | Constantes, configuração e auxiliares do módulo |
| `exceptions.py` | Erros do domínio |

```
src/
  main.py            create_app() e lifespan
  api.py             junta os routers em /api/v1
  config.py          Settings, lido uma vez
  database.py        engine assíncrono, sessão e get_db()
  models.py          Base, mixins e nomes de constraint
  exceptions.py      erros comuns
  pagination.py      paginação comum
  observability.py   registros
  auth/              conta, na especificação 8
  sync/              sincronização, na especificação 8
tests/               mesma divisão de src/
```

- **Nomes:** arquivos, classes, funções e variáveis em inglês. Classes em `PascalCase`, e enums como `StrEnum`, com valores em `snake_case`. Documentos e comentários também em inglês (decisão 74)
- **Banco:** constraints com sufixo fixo: `_pkey`, `_fkey`, `_key`, `_idx` e `_check`. Comportamento repetido vira mixin, como `TimestampMixin`, `SoftDeleteMixin` e `OptimisticLockMixin`
- **Módulo novo:** criado por `poe create-module --module <nome>`, que gera os arquivos no formato
- **Comandos:** `uv` cuida das bibliotecas, e `poe` roda as tarefas
- **Endereços:** os módulos ficam em `/api/v1`. Só `/api/health` fica fora da versão, porque quem o chama é a hospedagem, e ele não muda com o contrato
- **Processo:** um só, a API
- **Contêineres:** o Docker Compose sobe a API e o PostgreSQL no computador, com `poe up`. A imagem da API é construída do `Dockerfile`, e a do banco vem pronta
- **Desde o primeiro commit:** ruff, mypy e pytest configurados, e um teste passando

## Camadas

| Arquivo | Pode chamar | Não pode |
| ------- | ----------- | -------- |
| `router.py` | `service.py` e `dependencies.py` do próprio módulo | Consultar o banco ou decidir uma regra |
| `service.py` | `models.py`, `utils.py` e o `service.py` de outro módulo | Conhecer HTTP, como código de resposta ou cabeçalho |
| `models.py` | `src/models.py` | Conhecer `schemas.py` ou `service.py` |
| `schemas.py` | Constantes do módulo | Devolver um modelo do banco direto |
| Qualquer módulo | O `service.py` de outro | Importar `models.py` ou `router.py` de outro |

- **Regra pura separada:** uma decisão sem banco, como qual versão vale, fica em uma função que recebe valores e devolve valores. Ela é testada sem contêiner
- **Uma sessão por pedido:** o pedido termina com tudo gravado ou com nada gravado
- **Conferido por teste:** um teste lê os imports e recusa os proibidos

## Convenções da API

| Assunto | Regra |
| ------- | ----- |
| Endereço | Plural e em inglês, como `/api/v1/tasks/{task_id}` |
| Campo no JSON | Inglês, em `camelCase`. No Python, `snake_case`, com a troca feita pelo Pydantic |
| Valor fixo | Inglês, em `snake_case`, igual no app e no servidor. A prioridade é `high`, `medium` ou `low` |
| Identificador | UUID criado no aparelho, para funcionar sem internet |
| Data e hora | ISO 8601 em UTC, com `Z`. Um dia sem hora é `AAAA-MM-DD`, no fuso do aparelho |
| Gravar | `PUT` com o id, para o mesmo envio poder chegar duas vezes |
| Lista | Até 100 itens por página, com um cursor para a próxima |
| Campo desconhecido na entrada | Recusado com 422, fora os casos da [especificação 8](08-account-and-sync.md#casos-de-borda) |
| Tamanho | Corpo de até 1 MB. Acima disso, 413 |
| Versão | Uma quebra cria `/api/v2`. Enquanto o app for o único cliente, os três passos do UC-04 evitam isso |

### Erros

Todos seguem o [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457), com `type`, `title`, `status` e mais dois campos: `code`, que o app usa para decidir, e `requestId`, que acha o registro.

```json
{ "type": "about:blank", "title": "Task not found", "status": 404, "code": "task_not_found", "requestId": "0198..." }
```

| Situação | Resposta |
| -------- | -------- |
| Sem sessão válida | 401 |
| Pedido que não veio pelo app | 403 |
| Não existe, ou é de outra conta | 404, com o mesmo texto nos dois casos |
| Conflito de versão | 409 |
| Formato errado | 422, com o nome do campo e sem repetir o valor |
| Excesso de pedidos | 429, com o tempo de espera |
| Erro inesperado | 500, sem detalhe interno |
| Banco fora | 503 |

## Configuração e ambientes

| Ambiente | Banco | Segredos | Quem usa |
| -------- | ----- | -------- | -------- |
| Computador | PostgreSQL do Compose | Arquivo local, fora do Git | Pessoa responsável e agente |
| Teste | PostgreSQL novo a cada execução | Valores falsos, criados na hora | Verificação |
| Pré-visualização | Banco separado no Neon, sem dado real | Próprios, na hospedagem | Conferência de um PR |
| Produção | Banco de produção no Neon | Próprios, na hospedagem | O app |

- Um segredo não passa de um ambiente para outro
- O usuário do banco usado pela API não é o dono das tabelas: ele lê e grava, e só a migração muda o formato

## Requisitos de qualidade

| Qualidade | Limite | Como conferir |
| --------- | ------ | ------------- |
| Tempo de resposta | `/api/health` em até 300 ms em 95% das vezes, com tudo acordado | Medição na parte 2 |
| Primeiro pedido depois de parado | Medido e escrito na parte 2. O app não espera por ele | Medição na parte 2 |
| Banco que não responde | Desistir em até 10 segundos, com 503 | Teste com o banco parado |
| Registro | Uma linha em JSON por pedido: horário, código do pedido, rota, resultado e duração | Teste que procura corpo, cookie e cabeçalho de acesso no registro e não acha |
| Cabeçalhos | `X-Content-Type-Options`, `Cache-Control: no-store` nas respostas da API e nenhum cabeçalho com a versão do servidor | Teste |

## Testes

| Tipo | O que confere | Banco |
| ---- | ------------- | ----- |
| Unidade | Funções puras | Não usa |
| Integração | Rota, serviço e banco juntos, com uma transação desfeita em cada teste | PostgreSQL de verdade |
| Contrato | O `openapi.json` acompanha o código e não quebra o app | Não usa |
| Migração | Do zero e da versão anterior | PostgreSQL de verdade |
| Imagem | O contêiner sobe e `/api/health` responde | PostgreSQL de verdade |

O banco não é trocado por um falso, e a cobertura aparece no PR como informação.

## Preparação para a AWS

- O servidor DEVE rodar do mesmo contêiner no computador, na Vercel e na AWS
- Endereço do banco e segredos DEVEM chegar por configuração, nunca pelo código
- O banco com dados reais não depende do crédito gratuito: esse plano [termina em seis meses ou quando o crédito acaba](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier-plans.html), e a conta é fechada
- Um alerta de gasto vem antes do primeiro recurso
- **Primeiro só o servidor:** ele passa para a Lambda depois de 30 dias de sincronização sem problema. O app fica na Vercel e troca só o destino de `/api` (decisão 71)
- **O app vai depois:** quando houver domínio próprio, o CloudFront entrega os arquivos do S3 e repassa `/api` (decisão 60)
- Só o que começa com `/api` chama a função. Abrir o app não chama
- O banco não segue essa regra: o RDS [cobra por hora ligado](https://aws.amazon.com/rds/postgresql/pricing/), com ou sem acesso
- Se a função for aberta só para o CloudFront, um envio com corpo [precisa levar o hash dele](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-lambda.html). A forma de ligar os dois é decidida na especificação da mudança
- A mudança tem especificação própria

## A investigar no plano

São fatos sobre os serviços, e não escolhas da pessoa. Cada um é testado com um exemplo pequeno antes de virar código.

| Dúvida | Por que importa | Se não funcionar |
| ------ | --------------- | ---------------- |
| O cookie passa pelo repasse da Vercel nos dois sentidos? | O login depende disso | Um domínio próprio antes da hora, com o app e a API abaixo dele. A pessoa decide |
| O `Dockerfile` na Vercel, em beta, serve para o FastAPI assíncrono? | É a mesma imagem que vai para a Lambda | O modo sem contêiner da Vercel, com a imagem só na AWS |
| Como o servidor recusa quem não veio pelo app? | Critério 6 do contrato | Um segredo entre os dois projetos, trocável sem parar o app |
| A conexão agrupada do Neon funciona com o asyncpg e o SQLAlchemy? | Cada função abre a própria conexão, e o banco tem limite | Conexão direta, com poucas por função |
| O repasse da Vercel também leva o cookie até a Lambda? | O servidor muda antes do app | O servidor fica na Vercel até haver domínio |
| Quanto demora o primeiro pedido com tudo parado? | Define o tempo que o app espera antes de desistir | O app tenta de novo depois, sem mostrar erro |

## Histórias de usuário

### P1: Base que sobe com um comando

**História**: Como pessoa que mantém o servidor, quero uma base pronta e igual em todos os módulos para gastar o tempo na regra.

**Critérios de aceite**:

1. QUANDO `poe up` roda em uma cópia nova o sistema DEVE subir a API e o PostgreSQL, sem passo manual além de copiar o arquivo de exemplo da configuração
2. QUANDO `poe create-module --module <nome>` roda o sistema DEVE criar os nove arquivos do módulo e um teste que passa
3. SE o módulo já existe o sistema DEVE recusar o comando, sem alterar nenhum arquivo
4. O sistema DEVE cumprir as regras da [verificação automática](14-engineering-rules.md#verificação-automática), com todos os jobs da coluna `trilhei-api`
5. SE um módulo importa `models.py` ou `router.py` de outro o sistema DEVE falhar na verificação
6. O sistema DEVE ter no repositório só um arquivo de exemplo da configuração, sem nenhum valor real

**Teste independente**: em uma cópia nova, `poe up` seguido de `/api/health` responde 200.

### P1: Servidor no ar

**História**: Como pessoa que mantém o app, quero publicar o servidor vazio primeiro para resolver a infraestrutura sem arriscar dados.

**Critérios de aceite**:

1. QUANDO `/api/health` é chamado o sistema DEVE responder 200 se o banco responde e 503 se não responde
2. O sistema DEVE manter bancos separados para testes, pré-visualização e produção
3. O sistema DEVE mudar o formato do banco só por migração versionada, testada do zero e a partir da versão anterior
4. SE falta uma configuração obrigatória o sistema DEVE falhar ao iniciar, com o nome do que falta e sem mostrar valores
5. QUANDO um pedido termina o sistema DEVE devolver o código dele no cabeçalho `X-Request-Id` e gravar o mesmo código no registro
6. SE acontece um erro inesperado o sistema DEVE responder 500 no formato de erro, sem detalhe interno
7. ENQUANTO está em produção o sistema DEVE manter fechada a página automática de documentação da API

**Teste independente**: com o banco desligado, `/api/health` responde 503 e o app continua abrindo.

### P1: Contrato com o app

**História**: Como pessoa que mantém os dois repositórios, quero saber no PR que uma mudança do servidor quebra o app.

**Critérios de aceite**:

1. O sistema DEVE guardar o `openapi.json` no repositório do servidor
2. SE o código muda um endereço e o `openapi.json` não acompanha o sistema DEVE falhar na verificação
3. SE a mudança remove ou renomeia algo que já existe o sistema DEVE avisar no PR que ela quebra o contrato
4. QUANDO o app usa a API o sistema DEVE usar tipos gerados desse arquivo
5. QUANDO o app chama `/api` o sistema DEVE repassar ao servidor, com o cookie de teste chegando nos dois sentidos
6. SE um pedido chega ao servidor sem passar pelo app o sistema DEVE recusá-lo

**Teste independente**: renomear um campo da resposta em uma cópia faz falhar a verificação do servidor e a dos tipos do app.

Uma mudança que atravessa os dois repositórios vira dois PRs: primeiro o servidor aceita o formato antigo e o novo, depois o app passa a usar o novo, e só então o antigo sai.

## Ferramentas a aprovar

| Ferramenta | Para que serve |
| ---------- | -------------- |
| FastAPI, Uvicorn, Pydantic e pydantic-settings | Endereços da API, validação da entrada e configuração |
| SQLAlchemy 2.0 assíncrono, Alembic e asyncpg | Consultas, migrações e conexão com o PostgreSQL |
| uv e poethepoet | Bibliotecas travadas e comandos do projeto |
| Docker e Docker Compose | A imagem da API, e a API com o banco no computador |
| pytest, pytest-asyncio, pytest-cov, time-machine, Ruff e mypy | Testes, relógio simulado, lint e tipos |
| pip-audit | Bibliotecas vulneráveis |

Os testes usam um PostgreSQL de verdade, em contêiner, porque um banco diferente do de produção esconderia erros.

## Casos de borda

- SE o banco está dormindo o sistema DEVE esperar por ele até um limite de tempo, em vez de responder erro na primeira tentativa
- SE uma migração falha o sistema DEVE manter a versão anterior no ar
- SE dois PRs criam uma migração ao mesmo tempo o sistema DEVE falhar na verificação do segundo, até ele ser refeito sobre o primeiro
- SE a API recebe um campo com valor fora da lista conhecida o sistema DEVE responder 422 com o nome do campo
- SE o servidor é encerrado no meio de um pedido o sistema DEVE deixar o banco como estava antes dele
- SE a porta do PostgreSQL já está em uso no computador o sistema DEVE permitir trocá-la pela configuração

## Varredura do que costuma ficar implícito

| Dimensão | Resposta |
| -------- | -------- |
| Validação da entrada | Pydantic, com campos e tamanhos fixos (convenções da API) |
| Falha no meio | Uma sessão por pedido: grava tudo ou nada |
| Repetir a mesma ação | `PUT` com id criado no aparelho |
| Acesso e limites | A base só tem `/api/health`, sem dado. Conta e limite por conta ficam na [especificação 8](08-account-and-sync.md) |
| Vários pedidos juntos | Conflito responde 409. A regra de quem vence fica na especificação 8 |
| Ciclo de vida dos dados | Não se aplica: a base não guarda dado da pessoa |
| Registros e medição | Uma linha por pedido, sem conteúdo |
| Serviço de fora | Banco fora responde 503, e o app continua funcionando no aparelho |
| Mudança de estado | Só a do banco, por migração versionada |
| Dados pessoais | Nenhum nesta base. O endereço de internet do pedido não vai para o registro do servidor, e o que a hospedagem guarda é conferido na parte 2 |

## Riscos

| Risco | O que reduz |
| ----- | ----------- |
| O recurso em beta da Vercel muda ou acaba | O servidor não depende dele: a imagem roda em qualquer lugar com contêiner |
| A base cresce sem uso | Só entra o que a tabela de entregas pede. Módulo de domínio espera especificação |
| Segredo em repositório público | Recusa no push, arquivo de exemplo sem valor real e segredos separados por ambiente |
| O plano gratuito muda | Banco e servidor trocam de lugar por configuração |

## Rastreio dos requisitos

| Requisito | História | Parte | Situação |
| --------- | -------- | ----- | -------- |
| API-01 | P1: Base que sobe com um comando | 1 | Pendente |
| API-02 | P1: Servidor no ar | 2 | Pendente |
| API-03 | P1: Contrato com o app | 3 | Pendente |

## Critérios de sucesso

- Uma cópia nova responde em `/api/health` com um comando
- Um módulo novo nasce no formato, sem copiar e colar
- Nenhum segredo no histórico do repositório
- Custo mensal zero
