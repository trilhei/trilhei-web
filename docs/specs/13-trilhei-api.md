# Trilhei API: a base do servidor

**Situação:** rascunho
**Aprovação:** pendente. Já foram escolhidos Python com FastAPI (decisão 29), os repositórios (58), o padrão do servidor (59), a Lambda na AWS (60), o Neon (61) e a verificação automática (63)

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
| Processos `worker` e `scheduler` | Nenhuma função do app roda em segundo plano ou em hora marcada |
| WebSocket | O app sincroniza ao abrir e ao gravar. Aviso na hora não resolve um problema de hoje |
| Caddy | É um proxy reverso, que recebe o pedido e o repassa à API com HTTPS. A Vercel já faz isso, e no computador o Vite pode repassar `/api`. Volta se o servidor for para uma máquina própria |
| Mudança para a AWS | Tem especificação própria. Aqui entra só o que evita reescrever depois |

## Entregas

| Parte | O que entra | Dados reais? |
| ----- | ----------- | ------------ |
| 1 | Repositório, estrutura, comandos, contêineres, verificação e documentos | Não |
| 2 | Servidor na Vercel e banco no Neon | Não |
| 3 | Contrato entre o app e o servidor | Não |

A parte 1 pode andar junto com o TypeScript do [app](12-trilhei-web.md), porque os dois repositórios não dividem arquivos. A parte 3 espera os tipos do app, na parte 2 de lá.

## Premissas e dúvidas

| Premissa / decisão | Escolha | Razão | Confirmado? |
| ------------------ | ------- | ----- | ----------- |
| Estrutura | Monólito modular, com uma pasta por domínio | Decisão 59 | s |
| Repositório | Público, na mesma organização do app | Decisão 58 | s |
| `worker`, `scheduler`, WebSocket e Caddy | Ficam de fora | Nada no app usa | s |
| Docker Compose | Sobe a API e o PostgreSQL no computador | São dois serviços | s |
| Banco e hospedagem | Neon e Vercel, com a Lambda depois | Decisões 60 e 61 | s |
| Publicação na Vercel | Pelo `Dockerfile`, que ela [aceita em beta](https://vercel.com/changelog/deploy-a-container-from-a-plain-dockerfile) | É a mesma imagem que vai para a Lambda. Se o beta falhar, a Vercel também roda FastAPI sem contêiner | n |
| Endereço para o app | O app repassa `/api` ao servidor | O navegador vê um endereço só, e o cookie de login não precisa de regra mais frouxa | n |
| Primeiro módulo | `health` fica em `src/`, sem pasta de domínio | Ele não tem regra nem tabela. O primeiro domínio de verdade é a conta | n |
| Licença do código | Nenhuma por enquanto | Dá para ler, e reutilizar pede permissão. Vale para os dois repositórios | n |

As linhas com `n` são perguntadas uma por vez antes da aprovação.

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

- **Nomes:** arquivos, classes, funções e variáveis em inglês. Classes em `PascalCase`, e enums como `StrEnum`, com valores em `snake_case`. Documentos e comentários em português
- **Banco:** constraints com sufixo fixo: `_pkey`, `_fkey`, `_key`, `_idx` e `_check`. Comportamento repetido vira mixin, como `TimestampMixin`, `SoftDeleteMixin` e `OptimisticLockMixin`
- **Módulo novo:** criado por `poe create-module --module <nome>`, que gera os arquivos no formato
- **Comandos:** `uv` cuida das bibliotecas, e `poe` roda as tarefas
- **Endereços:** os módulos ficam em `/api/v1`. Só `/api/health` fica fora da versão, porque quem o chama é a hospedagem, e ele não muda com o contrato
- **Processo:** um só, a API
- **Contêineres:** o Docker Compose sobe a API e o PostgreSQL no computador, com `poe up`. A imagem da API é construída do `Dockerfile`, e a do banco vem pronta
- **Desde o primeiro commit:** ruff, mypy e pytest configurados, e um teste passando

## Verificação automática

Roda no GitHub Actions a cada PR, nos dois repositórios (decisão 63). Cada linha é um job separado, para o erro aparecer pelo nome.

| Job | `trilhei-web` | `trilhei-api` |
| --- | ------------- | ------------- |
| Lint | `oxlint` | `ruff check` |
| Formatação | A escolher | `ruff format --check` |
| Tipos | `tsc --noEmit`, com o TypeScript | `mypy` |
| Testes | Vitest | pytest, com um PostgreSQL de verdade |
| Navegador | Playwright, em computador, Android e iPhone (WebKit) | Não se aplica |
| Build | `vite build` | Imagem do `Dockerfile` |
| Segurança | Alerta de biblioteca vulnerável | `pip-audit` e o mesmo alerta |
| Contrato | Tipos gerados do OpenAPI, quando o servidor existir | Aviso se o OpenAPI mudar |

- No app, os jobs de tipos e de formatação entram junto com o TypeScript. Lint, testes, navegador e build estão em `.github/workflows/ci.yml`
- Os dois repositórios são públicos, então a falha de um job impede o merge também no plano gratuito

## Documentos nos dois repositórios

`trilhei-api` nasce com `README.md`, `CLAUDE.md` e a mesma pasta `docs/`: constituição, produto, plano, arquitetura, padrões, decisões, especificações e planos. O que vale para os dois, como o contrato da API, é escrito no repositório do servidor e citado no do app.

## Preparação para a AWS

- O servidor DEVE rodar do mesmo contêiner no computador, na Vercel e na AWS
- Endereço do banco e segredos DEVEM chegar por configuração, nunca pelo código
- O banco com dados reais não depende do crédito gratuito: esse plano [termina em seis meses ou quando o crédito acaba](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier-plans.html), e a conta é fechada
- Um alerta de gasto vem antes do primeiro recurso
- Na AWS, a API roda como função (Lambda), e o CloudFront entrega o app guardado no S3 e repassa `/api` (decisão 60)
- Só o que começa com `/api` chama a função. Abrir o app não chama
- O banco não segue essa regra: o RDS [cobra por hora ligado](https://aws.amazon.com/rds/postgresql/pricing/), com ou sem acesso
- Se a função for aberta só para o CloudFront, um envio com corpo [precisa levar o hash dele](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-lambda.html). A forma de ligar os dois é decidida na especificação da mudança
- A mudança tem especificação própria

## Histórias de usuário

### P1: Base que sobe com um comando

**História**: Como pessoa que mantém o servidor, quero uma base pronta e igual em todos os módulos para gastar o tempo na regra.

**Critérios de aceite**:

1. QUANDO `poe up` roda em uma cópia nova o sistema DEVE subir a API e o PostgreSQL, sem passo manual além de copiar o arquivo de exemplo da configuração
2. QUANDO `poe create-module --module <nome>` roda o sistema DEVE criar os nove arquivos do módulo e um teste que passa
3. SE o módulo já existe o sistema DEVE recusar o comando, sem alterar nenhum arquivo
4. QUANDO um PR é aberto o sistema DEVE rodar lint, formatação, tipos, testes, build e segurança
5. SE um dos jobs falha o sistema DEVE impedir o merge na `main`
6. SE um segredo aparece em um commit o sistema DEVE recusar o push
7. O sistema DEVE ter no repositório só um arquivo de exemplo da configuração, sem nenhum valor real

**Teste independente**: em uma cópia nova, `poe up` seguido de `/api/health` responde 200.

### P1: Servidor no ar

**História**: Como pessoa que mantém o app, quero publicar o servidor vazio primeiro para resolver a infraestrutura sem arriscar dados.

**Critérios de aceite**:

1. QUANDO `/api/health` é chamado o sistema DEVE responder 200 se o banco responde e 503 se não responde
2. O sistema DEVE manter bancos separados para testes, pré-visualização e produção
3. O sistema DEVE mudar o formato do banco só por migração versionada, testada do zero e a partir da versão anterior
4. SE falta uma configuração obrigatória o sistema DEVE falhar ao iniciar, com o nome do que falta e sem mostrar valores
5. ENQUANTO está em produção o sistema DEVE manter fechada a página automática de documentação da API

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
- SE a porta do PostgreSQL já está em uso no computador o sistema DEVE permitir trocá-la pela configuração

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
