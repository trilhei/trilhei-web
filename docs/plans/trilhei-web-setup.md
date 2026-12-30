# Plano: o mesmo app em `trilhei-web`

**Objetivo:** ter o app atual em um repositório novo, público e protegido, com um endereço de teste, sem mudar o que ele faz.

**Especificações:** [12, parte 1](../specs/12-trilhei-web.md) (WEB-01 e casos de borda do endereço de teste) e [14](../specs/14-engineering-rules.md) (COM-01 a COM-03)

**Aprovação:** em 30/12/2026

**Arquitetura:** o código vai como está, com o histórico de commits. O que muda é o que fica em volta dele: nome do pacote, verificação em inglês, proteção da `main`, aviso de endereço de teste e documentos em inglês.

**Tecnologia:** a que o projeto já usa. Nenhuma biblioteca nova. A limpeza do histórico usa o próprio Git.

## Regras que valem para todas as tarefas

- Nada muda no app em uso. Os dados da pessoa não vão para o endereço de teste, a não ser que ela mesma os importe para comparar.
- Código, documentos, commits e nomes de branch em inglês. Descrição do PR em português.
- Commit no formato `type(scope): description`, simples e objetivo, com até 72 caracteres.
- Todo commit usa o e-mail privado do GitHub, que termina em `users.noreply.github.com`.
- Cada PR passa pela revisão de um segundo agente, e o merge espera o pedido da pessoa.
- O código que já existe continua em português até a parte 2. Só arquivo novo nasce com nomes em inglês.
- Antes de cada push: `npm test`, `npm run lint` e `npm run build`. Mudança na tela também roda `npm run test:e2e`.

## Antes de começar

| O que | Quem | Por quê |
| ----- | ---- | ------- |
| Verificação do PR 28 passando no GitHub | Agente, com o seu pedido para rodar de novo | Em 30/12/2026 os quatro jobs ficaram mais de uma hora na fila, sem máquina. O repositório novo depende da mesma verificação |
| Merge do PR 28 e, depois, desta branch de documentos | Você pede | Os documentos em inglês apontam para o histórico em português na `main` daqui |
| Criar a organização no GitHub, no plano gratuito | Você | Só você pode criar a conta. O nome sugerido é `trilhei`. Se não estiver livre, use outro e me diga |

## Um risco que decide onde o repositório fica

A documentação da Vercel se contradiz. A página de [limites](https://vercel.com/docs/limits) diz que o plano gratuito não conecta repositório de organização. A página de [Git](https://vercel.com/docs/git) proíbe só o repositório privado e sugere torná-lo público.

A tarefa 5 testa isso. **Se a Vercel recusar,** há duas saídas, e a escolha é sua:

| Saída | Ganho | Preço |
| ----- | ----- | ----- |
| **Passar o repositório para a sua conta pessoal (recomendada)** | Continua público, protegido e com publicação automática. O GitHub mantém PRs e redireciona o endereço | A organização fica para depois, e a decisão 58 muda |
| Publicar pelo GitHub Actions, com uma chave da Vercel | A organização continua | Uma chave a mais para guardar e trocar, e uma publicação própria para manter |

## O que já foi ensaiado

Em 30/12/2026, em uma cópia descartável que não foi publicada:

- Os 208 commits foram mantidos, com as mesmas datas, em 3 segundos
- O estado final dos arquivos ficou idêntico ao de hoje
- Nenhum e-mail fora do padrão sobrou
- Lint e build passaram na cópia, e o pacote principal ficou com 174,91 KB comprimidos
- Os 993 testes de regra e de tela passaram na cópia. Os de navegador não foram rodados nela
- Uma busca por formatos conhecidos de chave e senha não achou nada no histórico
- O primeiro ensaio deixava versões antigas guardadas na pasta, sem ligação com nenhum commit. O script foi corrigido, e a conferência abaixo passou a olhar isso

## Arquivos

| Arquivo em `trilhei-web` | O que muda |
| ------------------------ | ---------- |
| `package.json` e `package-lock.json` | `name` passa a ser `trilhei-web` |
| `.github/workflows/ci.yml` | Nomes dos jobs em inglês: `Lint`, `Tests`, `Build` e `Browser` |
| `vercel.json` | Cabeçalho `X-Robots-Tag: noindex` |
| `src/components/TestSiteNotice.jsx` | Novo. Aviso de que é um endereço de teste |
| `src/AppProviders.jsx` | Mostra o aviso no topo |
| `tests/unit/config/vercel.test.js` | Teste do cabeçalho |
| `tests/integration/components/TestSiteNotice.test.jsx` | Novo |
| `README.md`, `CLAUDE.md`, `AGENTS.md` e `docs/` | Em inglês, só com o que ainda vale |

O script e a lista do que ele padroniza ficam em `.specs/`, que o Git ignora. Ela não entra em nenhum repositório.

## Tarefa 1: cópia com o histórico pronto para ser público

**Entrega:** a pasta `trilhei-web`, ao lado desta, com a `main` limpa e sem ligação com o repositório atual. Nada sai da máquina.

- [ ] Rodar `.specs/trilhei-web/prepare-history.sh . <branch> ../trilhei-web`, que já foi ensaiado. A origem é a `main` daqui. Se o PR 28 e os documentos ainda não estiverem nela, vale a branch `docs/especificacoes-dos-repositorios`, que contém a `main` e os dois. Ele trabalha em uma pasta temporária e recusa uma pasta de destino que já existe
- [ ] O script padroniza autoria e textos. Também troca `#22` por `Nicholasnas/curso_react_yt#22`, para o número não apontar para um PR do repositório novo
- [ ] O script termina com uma branch só, `main`, sem `origin`, e com `user.name` e `user.email` configurados **nessa pasta**. Hoje o e-mail privado vale só para o repositório atual, e uma pasta nova usaria o e-mail geral da máquina
- [ ] Conferir:

| Conferência | Resultado esperado |
| ----------- | ------------------ |
| `git rev-list --count main` | O mesmo número da branch de origem |
| `git rev-parse main^{tree}` nos dois | Iguais |
| `git log --format='%ae%n%ce' \| sort -u` | Só `users.noreply.github.com` e `noreply@github.com`, que é o do botão de merge |
| Versões antigas do mapa, com `git cat-file -e`, e mensagens antigas | Nenhuma existe na pasta |
| Busca por chave ou senha em todo o histórico | Nenhum resultado |
| `npm ci`, `npm test`, `npm run lint` e `npm run build` | Tudo passa |

- [ ] **Parar e mostrar o resultado.** Depois de publicado, o histórico não pode mais ser corrigido sem reescrever

## Tarefa 2: repositório público e protegido

**Entrega:** `trilhei-web` na organização, com a `main` recusando push direto. Atende WEB-01.1, 01.2, 01.5 e 01.6 e COM-02.2 a 02.5.

- [ ] Criar o repositório vazio e público com `gh repo create`, sem README
- [ ] Ligar, antes do primeiro push: varredura de segredos com recusa no push, alerta de biblioteca vulnerável e PR automático de correção
- [ ] Enviar a `main`. É o único push direto da vida do repositório
- [ ] Criar a regra da `main` por `gh api repos/<org>/trilhei-web/rulesets`, com estes valores:

| Regra | Valor |
| ----- | ----- |
| Apagar a branch e push forçado | Recusados |
| Mudança | Só por PR, com zero aprovações obrigatórias, porque só há uma pessoa |
| Comentários de revisão | Precisam estar resolvidos antes do merge |
| Jobs obrigatórios | `Lint`, `Tests`, `Build` e `Browser` |
| Quem pode ignorar a regra | Ninguém |

- [ ] Ligar a opção de apagar a branch depois do merge
- [ ] Conferir: um `git push` direto na `main` com um commit vazio é recusado, e a API mostra a varredura e a recusa de segredos como `enabled`. A recusa não é testada com um segredo de verdade, e o PR diz isso

## Tarefa 3: nome e verificação em inglês

**Entrega:** PR `chore/project-setup`, com os quatro jobs rodando no GitHub. Atende WEB-01.3 e 01.4.

- [ ] Trocar `name` em `package.json` e `package-lock.json`
- [ ] Trocar os nomes dos jobs em `ci.yml` e os comentários para inglês. Os passos, as versões e os tempos continuam iguais
- [ ] Commits: `chore: rename package to trilhei-web` e `ci: name jobs in English`
- [ ] Push e PR. Os quatro jobs passam, inclusive os 11 testes de iPhone, que não rodam nesta máquina
- [ ] Prova da proteção: outra branch, com um teste quebrado de propósito, abre um PR. O GitHub mostra o merge bloqueado. O PR é fechado sem merge
- [ ] Revisão do segundo agente, e pedido de merge

**Se os jobs ficarem na fila sem começar,** a tarefa para aqui. A `main` não aceita merge sem eles, e a proteção não é afrouxada para seguir.

## Tarefa 4: aviso de endereço de teste

**Entrega:** PR `feat/test-site-notice`. Atende WEB-01.7 e o caso de borda "os dados de lá podem ser apagados".

**Interface:** `TestSiteNotice({ testSite = import.meta.env.VITE_TEST_SITE === 'true' })` devolve `null` ou o aviso.

- [ ] Escrever os testes e ver falharem:

```js
// tests/unit/config/vercel.test.js
it('WEB-01.7: asks search engines not to list the test site', () => {
  expect(cabecalho('X-Robots-Tag')).toBe('noindex')
})

// tests/integration/components/TestSiteNotice.test.jsx
it('WEB-01: warns that data on the test site can be deleted', () => {
  render(<TestSiteNotice testSite />)
  expect(screen.getByRole('note')).toHaveTextContent('Test site. What you save here can be deleted.')
})

it('WEB-01: shows nothing outside the test site', () => {
  const { container } = render(<TestSiteNotice testSite={false} />)
  expect(container).toBeEmptyDOMElement()
})
```

- [ ] Acrescentar o cabeçalho na regra `/(.*)` do `vercel.json`
- [ ] Criar o componente com `role="note"`, texto pequeno e centralizado, nas cores `bg-painel` e `text-painel-texto`, que já têm contraste conferido nos quatro temas. Ele não fica preso ao topo e não tem botão
- [ ] Mostrar em `AppProviders`, antes de `AvisoNaoSalvo`
- [ ] Rodar os testes da tarefa, depois os de navegador. Eles rodam sem a variável, então a tela conferida é a mesma de hoje
- [ ] Ver a tela com `VITE_TEST_SITE=true npm run dev`, em 320 px e no computador, nos quatro temas
- [ ] Commit: `feat: warn that this is a test site`. Push, PR, revisão e pedido de merge

O cabeçalho e o aviso saem na parte 4, junto com a troca de endereço.

## Tarefa 5: endereço de teste na Vercel

**Entrega:** o app aberto em um endereço de teste, e `trilhei.vercel.app` reservado. Só depois do merge da tarefa 4, para o primeiro endereço já nascer com o aviso.

| Passo | Quem |
| ----- | ---- |
| Autorizar a Vercel a ler só o repositório `trilhei-web` | Você |
| Importar o projeto com o nome `trilhei-web` e a variável `VITE_TEST_SITE=true` em Production e Preview | Você, comigo guiando |
| Acrescentar `trilhei.vercel.app` ao projeto, redirecionando para o endereço de teste | Você, comigo guiando |
| Conferir cabeçalhos, aviso, rota direta e uso sem internet | Agente |

- **Por que o endereço definitivo só redireciona:** o que é gravado no navegador fica preso ao endereço. Se alguém testasse em `trilhei.vercel.app`, dados de teste apareceriam lá no dia da troca
- **Se a importação for recusada:** vale a seção sobre o risco, acima

- [ ] `curl -sI` no endereço de teste mostra `x-robots-tag: noindex` e a mesma CSP de hoje
- [ ] `curl -sI https://trilhei.vercel.app` responde com redirecionamento
- [ ] Abrir direto `/goals` e `/review` funciona, e o app abre sem internet depois da primeira visita

## Tarefa 6: documentos em inglês

**Entrega:** PR `docs/english-docs`. Atende COM-03.1. Uma sessão nova entende o projeto só com o `trilhei-web`.

| Documento | O que acontece |
| --------- | -------------- |
| `README.md`, `CLAUDE.md`, `AGENTS.md` | Traduzidos, com os comandos, o endereço de teste e as regras de Git novas. `CLAUDE.md` em até 150 linhas |
| `docs/constitution.md` | Traduzida. O princípio 8 já muda na parte do código, dos documentos e dos commits. Os princípios 3, 4 e 6 e a parte da tela no 8 mudam com a entrega de cada um (decisão 76) |
| `docs/product.md`, `docs/architecture.md`, `docs/guidelines.md` | Traduzidos. Dizem o que o código faz hoje |
| `docs/decisions.md` | Só as que valem, com o mesmo número |
| `docs/roadmap.md` | Só o que ainda não foi feito |
| `docs/specs/` | 8, 12 e 14 traduzidas. A 13 vai para o `trilhei-api` |
| `docs/plans/` | Só um índice. Este plano fica aqui, e o da parte 2 nasce lá, em inglês |
| Especificações 1 a 7 e 9 a 11, e os planos delas | Saem da pasta. O índice aponta para elas neste repositório |

- **Decisões que ficam de fora:** 7, 15, 42 e 43, substituídas, e 40 e 52, que só organizaram entregas passadas. Todas as outras vão, inclusive a 13 e a 16, que valem até as partes 4 e 3
- **Decisões que mudam de texto:** a 14 e a 25, para dizer o que a 74 decidiu
- **Glossário:** continua com a coluna do nome em português no código, até a parte 2 terminar

- [ ] Traduzir um documento por commit, como `docs: translate constitution`
- [ ] Conferir links e âncoras, e procurar texto em português que sobrou
- [ ] Mandar para você um resumo em português do que mudou de sentido, se algo mudou
- [ ] Push, PR, revisão do segundo agente e pedido de merge

## Tarefa 7: conferência com o app atual

**Entrega:** a parte 1 aceita. É o [UC-01](../specs/12-trilhei-web.md#uc-01-conferir-o-app-novo-contra-o-atual).

- [ ] O agente usa dados de exemplo, com todos os tipos: exporta do app atual, importa no endereço de teste, exporta de novo e compara. Os arquivos são iguais, fora a data da exportação
- [ ] O agente compara as telas lado a lado, em tamanho de celular e de computador
- [ ] Você abre o endereço de teste no Android, instala, começa um foco e desliga a internet
- [ ] Atualizar a situação nos dois repositórios: entrega 29 no ar

## O que pode dar errado e como a pessoa percebe

| Situação | O que o plano faz |
| -------- | ----------------- |
| O histórico publicado mostra algo que não devia | A tarefa 1 para antes do push, com as buscas à vista |
| Um commit sai com o e-mail errado | O e-mail é configurado na pasta antes do primeiro commit, e conferido antes de cada push |
| A pessoa usa o endereço de teste achando que é o definitivo | Aviso em todas as telas, e o nome definitivo só redireciona |
| Os dois apps instalados se confundem no celular | O nome ainda é "Task Manager" nos dois. O de teste é removido depois da conferência |
| Um buscador lista o endereço de teste | Cabeçalho em todas as páginas, com teste |

## Verificação no fim

| O que | Como |
| ----- | ---- |
| WEB-01.1 a 01.7 | Tabela no último PR, com o teste ou o comando que prova cada critério |
| Mesmos testes | A quantidade da `main` daqui, mais os 3 da tarefa 4 |
| Pacote principal | Até 180 KB comprimidos |
| O que não dá para testar | Um iPhone de verdade, e a recusa de um segredo real |

## O que aprovar este plano autoriza

- Criar a pasta `trilhei-web` ao lado desta e trabalhar nela
- Criar o repositório público na sua organização e enviar a `main` uma vez, **depois** de você ver o resultado da tarefa 1
- Push de branch e abertura de PR no `trilhei-web`, dentro destas tarefas

Continuam só com pedido: cada merge, qualquer push neste repositório, biblioteca nova e o que não está escrito aqui.
