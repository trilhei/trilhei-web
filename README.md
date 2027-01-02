# Trilhei

App de tarefas que ajuda a decidir onde focar agora, a trabalhar em uma coisa por vez e a revisar os estudos. Feito com React 19, TypeScript e Vite, e publicado na Vercel. Não tem servidor: as tarefas ficam no navegador e nunca saem do aparelho.

O nome na tela ainda é "Task Manager". Ele muda junto com o endereço definitivo ([especificação 12](docs/specs/12-trilhei-web.md)).

## O que ele faz

**Escolher o foco**

- Separa a lista em "Today" e "Later" e mostra quanto do dia já foi feito. O que ficou aberto continua em Today no dia seguinte.
- Aceita prazo por data. O que vence no dia ou está atrasado entra em Today sozinho.
- Planeja o dia e reordena tarefas e etapas arrastando, com mouse, toque ou teclado.

**Trabalhar em uma tarefa**

- Título, descrição, etapas, prioridade, estimativa, prazo, repetição e o Pomodoro, com focos de 5 a 30 minutos.
- Ruído de fundo durante o foco (Pink, White ou Brown), gerado no próprio aparelho.
- O timer continua ao trocar de tela e ao recarregar. No fim, toca bipes, envia uma notificação e vibra no Android. Com a tela do celular apagada, o aviso só chega quando a pessoa volta ao app.

**Manter a rotina**

- Repete tarefas todo dia, em dias úteis, toda semana ou todo mês.
- Metas com etapas e ritmo diário, em `/goals`. A etapa do dia aparece em Today.
- O resumo da semana (`/summary`) mostra o tempo de foco e o que foi concluído.

**Lembrar do que estudou**

- `/review` tem 665 cartões prontos, em português, sobre redes, Docker, Git, engenharia de software, banco de dados, nuvem, segurança, linguagens e mais, em três níveis.
- Responde como flashcard, múltipla escolha ou verdadeiro ou falso, sempre com o motivo da resposta.
- Cada cartão volta em 1, 3, 7, 15, 30 e 60 dias, conforme a resposta.

**Proteger os dados**

- "Undo" fica disponível por 8 segundos depois de excluir.
- O menu da engrenagem exporta uma cópia em JSON e a importa, juntando com a lista ou substituindo tudo.

Pode ser instalado na tela de início e abre sem internet depois da primeira visita.

Até onde o app vai está em [Limites do app](docs/product.md#limites-do-app). As regras completas de cada função estão em [`docs/product.md`](docs/product.md), e o que vem a seguir, em [`docs/roadmap.md`](docs/roadmap.md).

## Rodando localmente

Precisa do Node 22 (o arquivo `.nvmrc` fixa a versão).

```bash
nvm use
npm install
npm run dev
```

Para ver o aviso do endereço de teste, rode `VITE_TEST_SITE=true npm run dev`.

## Testes

```bash
npm test
```

Os testes usam Vitest, Testing Library e jsdom, e ficam fora de `src/`:

| Pasta | O que tem |
| ----- | --------- |
| `tests/unit/` | Regras puras e hooks |
| `tests/integration/` | Componentes, páginas e rotas, renderizados como a pessoa vê |
| `tests/helpers/` | Utilitários compartilhados pelos testes |
| `tests/e2e/` | Testes de ponta a ponta com Playwright, em um navegador de verdade |

```bash
npm run test:e2e
```

Os testes de ponta a ponta abrem um navegador contra o build de produção, com os mesmos cabeçalhos de segurança da Vercel. Eles rodam em três perfis: `desktop` (Chrome), `android` (Pixel 7) e `iphone` (Safari/WebKit, toque).

Na primeira vez, baixe os navegadores com `npx playwright install chromium webkit`. No Linux, o WebKit ainda pede pacotes do sistema: `npx playwright install-deps webkit`, que pede a senha de administrador. Com dois agentes na mesma máquina, cada um usa a sua porta, como em `E2E_PORT=4191 npm run test:e2e`. O relatório de uma execução fica em `playwright-report/` (`npx playwright show-report`).

Dentro dos testes, o código do app é importado pelo alias `@/`, que aponta para `src/`.

## Verificação automática

Cada PR passa por seis jobs no GitHub Actions (`.github/workflows/ci.yml`), que rodam ao mesmo tempo. A `main` só aceita um PR quando os obrigatórios passam.

| Job | Comando |
| --- | ------- |
| Types | `npm run types` |
| Format | `npm run format:check` |
| Lint | `npm run lint` |
| Tests | `npm test` |
| Build | `npm run build` |
| Browser | `npm run test:e2e`, nos três perfis |

Quando o job Browser falha, o relatório do Playwright fica na página da execução por 7 dias, em `playwright-report`.

## Publicação

A Vercel publica a cada push na `main`. O `vercel.json` devolve o `index.html` para qualquer caminho, para que abrir `/task/<id>` direto não dê 404; manda revalidar sempre o `sw.js`, para ninguém ficar preso em uma versão antiga; e envia os cabeçalhos de segurança. O `npm run preview` envia os mesmos cabeçalhos, para conferir na máquina.

Enquanto o endereço é de teste, o build recebe `VITE_TEST_SITE=true`, que mostra um aviso em todas as telas, e o cabeçalho `X-Robots-Tag: noindex` mantém o site fora dos buscadores.

## Sugestões e erros

Abra uma [issue](https://github.com/trilhei/trilhei-web/issues/new/choose) e escolha "Suggestion" ou "Bug". A página é pública, então não inclua dados pessoais.

## Documentos

| Arquivo | O que tem |
| ------- | --------- |
| [`docs/constitution.md`](docs/constitution.md) | Princípios do projeto e qual documento vale quando dois discordam |
| [`docs/product.md`](docs/product.md) | Problema que o app resolve, limites do app e regras de cada função |
| [`docs/architecture.md`](docs/architecture.md) | Mapa do código, formato dos dados e armadilhas conhecidas |
| [`docs/guidelines.md`](docs/guidelines.md) | Padrões de código, interface, segurança e testes |
| [`docs/decisions.md`](docs/decisions.md) | Decisões e seus motivos |
| [`docs/roadmap.md`](docs/roadmap.md) | O que vem e em que ordem |
| [`docs/tasks.md`](docs/tasks.md) | As tarefas que faltam, com pré-requisitos e situação |
| [`docs/task-details.md`](docs/task-details.md) | Como fazer cada tarefa que falta |
| [`docs/specs/`](docs/specs/README.md) | O que foi aprovado antes de cada entrega |
| [`AGENTS.md`](AGENTS.md) | Regras de trabalho para qualquer assistente de IA. O `CLAUDE.md` só aponta para ele |
