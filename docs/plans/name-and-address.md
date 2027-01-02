# Plano: nome, endereço e passagem dos dados

**Objetivo:** o app se chama Trilhei, fica no endereço definitivo com os dados de quem já o usa, e se atualiza sem interromper.

**Especificação:** [12, partes 4 e 5](../specs/12-trilhei-web.md#entregas) (UC-02, UC-03, WEB-03, WEB-04 e WEB-07) e decisões 57, 64, 71 e 72

**Situação:** aprovado em 31/12/2026. A N-02 e a N-04 estão na `main`. Faltam a N-03, a P-07 e a N-05

**Divisão:** quatro tarefas de agente e o dia da troca, que é da pessoa. O lugar delas no projeto está em [`docs/tasks.md`](../tasks.md)

**Bibliotecas novas:** nenhuma.

**Formato dos dados:** não muda. O arquivo exportado continua na versão 2.

## O que o ensaio mostrou

O que era incerto foi montado e testado em uma cópia descartável, em 31/12/2026. Nada desse código entra no projeto: cada tarefa começa pelos testes.

| Pergunta | Resultado |
| -------- | --------- |
| Sem o aviso, a versão nova entra na abertura seguinte? | Sim, no Chromium. Recarregar ou abrir outra aba mantém a versão em uso. Fechar todas e abrir traz a nova, com as tarefas |
| E se o download falha? | O app continua na versão atual e baixa de novo na abertura seguinte |
| E se a hospedagem volta para a versão anterior? | Ela entra pelo mesmo caminho, com as tarefas |
| A importação de hoje traz tudo? | **Não.** Nível, formato, quantidade e tempo da revisão ficam com o padrão, mesmo em um app vazio |
| Sem espaço, o app diz o que ficou de fora? | **Não.** Se os focos não cabem, ele diz "Backup imported." e nada mais. Se as tarefas ou as metas não cabem, diz o mesmo ao lado da faixa "Your last change was not saved" |
| Quando o arquivo passa de 5 MB? | Só com respostas de cartões, perto de 90 por dia durante um ano inteiro |

## Pontos aprovados

1. **O app vazio mostra um bloco para trazer os dados**, embaixo do convite para a primeira tarefa. O texto diz "outro endereço ou aparelho", e não "app anterior". Assim ele também serve para quem troca de celular, e não precisa sair depois da mudança.
2. **No app vazio há um botão só, "Import".** O UC-02 pede "Replace" seguido de uma confirmação. Sem nada para substituir, os dois botões fazem o mesmo, e a pergunta "Are you sure?" assusta à toa. Pelo menu, "Merge" e "Replace" continuam.
3. **As preferências da revisão vêm do arquivo** no app vazio, em um "Replace" e quando o aparelho ainda não tem nenhuma. Só um "Merge" em um app já em uso mantém as do aparelho, como hoje.
4. **As tarefas entram primeiro.** Se elas não cabem, nada entra. Se outra parte não cabe, o app diz qual ficou de fora, e o mesmo arquivo pode ser importado de novo.
5. **A N-03, do nome, fica por último**, depois da N-02 e da N-04, porque muda arquivos das duas. Os textos novos em português estão na tabela abaixo, para a pessoa ler agora.
6. **Depois da troca, o endereço de teste passa a levar ao definitivo.** Os testes seguintes usam o endereço de prévia que a Vercel cria para cada PR, onde o aviso de teste continua.
7. **O teste no Android, a P-04, espera a N-02 e a N-04.** A especificação o pede antes da parte 4, e ele passa para antes do dia da troca. Feito agora, ele terminaria sem ver a versão nova entrar em um celular.
8. **O bloco volta se a pessoa apagar tudo.** O critério 9 de WEB-03 diz que ele some quando ela começa a usar. Quem cria uma tarefa e a exclui volta a ter um app vazio e vê o bloco de novo. Evitar isso pediria guardar mais um dado no aparelho.

## Telas

Texto do bloco no app vazio. Ele aparece só quando não há tarefa, meta, foco, cartão da pessoa nem revisão.

| Momento | Em inglês | Em português |
| ------- | --------- | ------------ |
| Convite | **Already using the app at another address or on another device?** Export your data there, in the settings. Then import the file here. | **Já usa o app em outro endereço ou aparelho?** Lá, exporte seus dados nas configurações. Depois, importe o arquivo aqui. |
| Botão | Choose file | Escolher arquivo |
| Prévia | **This file has:** 13 tasks, 4 goals, 3 cards of your own, 6 reviewed cards, 3 focus sessions | **Este arquivo tem:** 13 tarefas, 4 metas, 3 cartões seus, 6 cartões revisados, 3 focos |
| Botões da prévia | Import, Cancel | Importar, Cancelar |

A prévia mostra um item por linha, sem os que estão em zero. O resultado aparece acima da lista de tarefas, porque embaixo dela fica fora da tela do celular. Os mesmos textos de resultado valem no menu:

| Resultado | Em inglês | Em português |
| --------- | --------- | ------------ |
| Tudo entrou | Backup imported. | Cópia importada. |
| Faltou espaço para uma parte | There was no space for: card reviews, answer history. The rest was imported. Free some space, then import the same file again in the settings, with Merge. | Não houve espaço para: revisões, histórico de respostas. O resto foi importado. Libere espaço e importe o mesmo arquivo de novo nas configurações, com "Juntar". |
| Nada entrou | Not enough space on this device. Nothing was changed. | Falta espaço neste aparelho. Nada foi alterado. |
| Arquivo de outro app | This file is not a Trilhei backup. | Este arquivo não é uma cópia do Trilhei. |

Depois de um Replace, a frase da parte que faltou pede "Replace" ("Substituir"), porque um Merge manteria as metas e os cartões antigos.

Se a L-08 já tiver escolhido outra palavra em português para "Merge" ou outra frase para "Backup imported.", vale a dela.

## Tarefas

```mermaid
flowchart LR
  L10["L-10 Testes em português"] --> N02["N-02 Atualização"] & N04["N-04 Trazer os dados"]
  L10 --> P05(["P-05 Ler os textos"])
  N02 & N04 --> P04(["P-04 Android"])
  N02 & N04 & P05 --> N03["N-03 Nome"]
  N03 & P04 --> P07(["P-07 Dia da troca"])
  P07 --> N05["N-05 Encerrar o anterior"]
```

A N-02 e a N-04 podem ser feitas ao mesmo tempo. O único arquivo em comum é `docs/product.md`, em seções diferentes, e a segunda recebe a `main` antes do merge. Cada tarefa é um PR.

### N-02: versão nova na abertura seguinte

- **Objetivo:** atualizar o app sem aviso e sem mexer em uma tela aberta
- **Pré-requisitos:** N-01 e L-10
- **Branch:** `feat/update-on-next-open`
- **Arquivos:** `src/pwa/`, `src/main.tsx`, `src/AppProviders.tsx`, `src/components/NewVersionNotice.tsx`, `pwa/sw.js`, `tests/unit/pwa/`, `tests/e2e/installable.spec.ts`, o caso do aviso em `tests/unit/backup/screensInPortuguese.test.tsx` (a L-08 o criou depois deste plano) e, em `docs/`, `constitution.md`, `architecture.md` (só a linha de `src/pwa/`) e `product.md` (só a linha "A versão nova só entra")
- **Como funciona:** o navegador já faz o que a decisão 72 pede. A versão baixada espera e entra quando nenhuma aba usa mais a anterior. O trabalho é tirar o que hoje pula essa espera

- [x] WEB-07.1. *Dado* o app aberto com um foco rodando, *quando* uma versão nova termina de baixar, *então* a tela não muda, nenhum aviso aparece e o foco continua
- [x] WEB-07.2. *Dado* uma versão baixada, *quando* todas as abas são fechadas e o app é aberto, *então* a versão é a nova, as tarefas estão lá e só há um cache
- [x] WEB-07.3. *Dado* duas abas abertas e uma versão baixada, *quando* uma é recarregada ou fechada e aberta de novo, *então* as duas continuam na versão em uso
- [x] WEB-07.4. *Dado* um arquivo da versão nova que responde 404, *quando* o app é aberto, *então* ele continua na versão atual. *Quando* o arquivo volta e o app é aberto de novo, *então* a versão nova baixa e entra na abertura depois dessa
- [x] UC-03. *Dado* a versão nova em uso, *quando* a hospedagem volta para a anterior, *então* ela entra na abertura seguinte, com as tarefas
- [x] *Dado* o app que volta para a frente, *quando* a tela fica visível, *então* ele procura uma versão nova, como hoje
- [x] Apagar `NewVersionNotice.tsx`, `useNewVersion.ts`, `applyVersion` e a mensagem `update` do `sw.js`. O registro passa para `main.tsx`, que já pode usar a camada de armazenamento, e não espera o arquivo de textos. Assim, uma falha nele não impede a correção de chegar
- [x] Trocar a primeira frase do princípio 4 da constituição pelo [texto aceito](../specs/12-trilhei-web.md#princípios-que-mudam), manter a do merge na `main` e tirar o 4 do parágrafo que lista as mudanças pendentes

**Testes que saem, com o motivo no commit:** o de "avisa, espera a pessoa e só então troca", os dois de `update.test.ts` e o de `message.test.ts`. Eles conferem o aviso que a decisão 72 tirou. Os cinco testes novos acima ficam no lugar.

**Cuidado no teste de navegador:** `page.waitForFunction` não espera uma função assíncrona, e no ensaio o teste seguiu antes de a versão baixar. Use `expect.poll` para saber se há uma versão esperando.

**Confere:** `npx vitest run tests/unit/pwa tests/unit/config` e `npx playwright test installable`

### N-04: trazer os dados

- **Objetivo:** quem abre o app vazio sabe trazer os dados, e a importação diz a verdade sobre o que entrou
- **Pré-requisitos:** N-01 e L-10
- **Branch:** `feat/bring-your-data`
- **Arquivos:** `src/backup/useBackup.ts`, `src/cards/storage.ts`, `src/components/YourData.tsx`, `src/components/BringData.tsx` (novo), `src/pages/HomePage.tsx`, `settings.ts` nos dois idiomas, `tests/unit/cards/storage.test.ts`, `tests/integration/components/YourData.test.tsx` e `BringData.test.tsx` (novo), `tests/integration/pages/dailyReview.test.tsx`, `tests/e2e/your-data.spec.ts`, `tests/fixtures/backup-v2-full.json` (novo), o `README.md` dessa pasta e, em `docs/`, `product.md`, `decisions.md` e a especificação 12

- [x] WEB-03.7. *Dado* um aparelho sem dados, *quando* o app abre, *então* o bloco com "Choose file" aparece embaixo do convite para a primeira tarefa
- [x] WEB-03.9. *Dado* o bloco na tela, *quando* a pessoa cria uma tarefa ou importa, *então* ele some. *Dado* só uma meta, um foco, um cartão ou uma revisão, *quando* o app abre, *então* ele não aparece
- [x] WEB-03.2 e 3. *Dado* o app vazio e `backup-v1-full.json`, no dia em que foi exportado, *quando* a pessoa importa, *então* tarefas, focos, metas, cartões, revisões, respostas e preferências ficam iguais aos do arquivo convertido, e exportar de novo dá o mesmo conteúdo, fora a data
- [x] *Dado* um aparelho com preferências, *quando* a pessoa escolhe "Merge", *então* as dele continuam, e os assuntos escondidos e os níveis se somam, como hoje. *Quando* escolhe "Replace", *então* valem as do arquivo
- [x] *Dado* um app vazio com preferências gravadas, porque a pessoa só abriu a Revisão, *quando* importa pelo bloco, *então* valem as do arquivo
- [x] *Dado* uma lista de tarefas corrompida, *quando* a pessoa importa pelo bloco, *então* o texto original continua em `tasks_backup`
- [x] WEB-03.4. *Dado* um arquivo recusado, de outro app ou com mais de 5 MB, *quando* ele é escolhido no bloco, *então* o motivo aparece e nada é gravado
- [x] WEB-03.8. Uma vez para cada parte, fora as tarefas: *dado* um aparelho sem espaço para ela, *quando* a pessoa importa, *então* a mensagem diz o nome dela, o resto entra e a parte antiga continua como estava. *Quando* há espaço e o mesmo arquivo é importado de novo, com o botão que a mensagem diz, *então* tudo fica igual ao do arquivo, sem nada repetido
- [x] *Dado* um aparelho sem espaço para as tarefas, *quando* a pessoa importa, *então* nada entra, e a mensagem diz isso
- [x] WEB-03.6. *Dado* `backup-v2-full.json`, *quando* ele é importado e exportado, *então* o texto é igual, fora a data. Um campo novo quebra este teste, e o comentário dele aponta para o UC-03: primeiro uma versão que lê, depois a que grava
- [x] Teste de navegador: importar pelo bloco em 320 e 375 px, sem rolagem lateral, e pelo teclado
- [x] Corrigir na especificação 12 o passo 5 do UC-02 e registrar os pontos aprovados na decisão de próximo número livre

**Como gravar:** `importBackup` calcula a lista nova com os mesmos reducers, grava e só então atualiza a tela. Hoje a tela muda antes, e por isso ele não sabe se coube. O bloco usa o modo "merge", com as preferências do arquivo. O "replace" gravaria a lista vazia por cima de `tasks_backup`.

**Testes que mudam:** só as frases dos casos sem espaço em `YourData.test.tsx`. No ensaio, foram as únicas diferenças. O botão não se chama "Import file" porque os testes de navegador acham o campo do menu pelo nome "Import", e haveria dois.

**Confere:** `npx vitest run tests/unit/cards tests/unit/backup tests/integration` e `npx playwright test your-data journeys stories`

### N-03: o nome "Trilhei"

- **Objetivo:** deixar o app pronto para o endereço definitivo
- **Pré-requisitos:** N-02, N-04 e P-05
- **Branch:** `feat/trilhei-name`
- **Arquivos:** `index.html`, `public/manifest.webmanifest`, `vercel.json`, `src/backup/backup.ts`, `src/language/`, `src/cards/catalog.ts` e `src/cards/paths.json` (só os textos em português da P-05), `README.md`, `AGENTS.md`, os testes que citam o nome antigo ou o do arquivo (`installable.spec.ts`, `language.spec.ts`, `PomodoroTimer.test.tsx`, `YourData.test.tsx`, `backup.test.ts` e `plugin.test.ts`) ou um texto corrigido, `tests/unit/config/` e, em `docs/`, `architecture.md`, `product.md`, `roadmap.md`, `plans/` e o rastreio da especificação 12

- [ ] WEB-03.1. *Dado* o código de `src/`, `public/` e `index.html`, *quando* o teste procura "Task Manager", *então* não acha nenhum
- [ ] *Dado* o app instalado, *quando* o manifesto é lido, *então* `name` e `short_name` são "Trilhei", e `id`, ícones e cores são os de hoje
- [ ] *Dado* o dia 05/01/2027, *quando* a pessoa exporta, *então* o arquivo se chama `trilhei-2027-01-05.json`
- [ ] *Dado* o `vercel.json`, *quando* o pedido chega por `trilhei.vercel.app`, *então* a regra do `X-Robots-Tag` não vale, e nos outros endereços vale. As regras de segurança continuam valendo em todos
- [ ] Corrigir os textos em português que a pessoa apontou na P-05
- [ ] Apagar de `settings.ts` os textos do aviso de versão nova

O `X-Robots-Tag` sai da regra geral e ganha a própria, depois dela, porque `vite.config.ts` lê a primeira:

```json
{
  "source": "/(.*)",
  "missing": [{ "type": "host", "value": "trilhei.vercel.app" }],
  "headers": [{ "key": "X-Robots-Tag", "value": "noindex" }]
}
```

A [documentação](https://vercel.com/docs/project-configuration/vercel-json) aceita `missing` com `host`, mas não mostra um exemplo dele em cabeçalhos. Por isso a P-07 confere no endereço. A Vercel já manda `noindex` nas prévias sozinha.

O aviso de teste não muda no código. Ele depende da variável `VITE_TEST_SITE`, que a pessoa tira da produção na P-07. O README passa a explicar isso.

**Confere:** `npm test`, `npm run build` e `npm run test:e2e`

**Perguntas de negócio já conhecidas:**

| Situação | Recomendação |
| -------- | ------------ |
| A descrição do app instalado é uma só e hoje está em inglês: "Choose where to focus now and work on one task at a time." Com o nome novo, ela continua assim? | Trocar pela frase do [objetivo](../product.md#objetivo), que inclui estudos, e manter em inglês. O manifesto só aceita um idioma |
| No celular, o nome curto de hoje é "Tasks". Ele vira "Trilhei" também? | Sim, como o plano já prevê, para os dois apps não se confundirem no dia da troca |

### P-07: o dia da troca

Quem faz é a pessoa, com um agente guiando e conferindo. O [UC-02](../specs/12-trilhei-web.md#uc-02-passar-os-dados-para-o-trilhei) se repete em cada aparelho.

**Antes do dia**

- [ ] Exportar do app anterior e ver o tamanho do arquivo. Se ele tiver mais de 5 MB, parar aqui: isso vira uma tarefa antes da troca

**Na Vercel, uma vez**

- [ ] Deixar `VITE_TEST_SITE` só em Preview, tornar `trilhei.vercel.app` o endereço principal e fazer o de teste levar a ele
- [ ] Publicar duas vezes. A variável só muda em uma publicação nova, e a segunda garante que [voltar uma versão](https://vercel.com/docs/instant-rollback) não traga de volta o build com o aviso de teste
- [ ] O agente confere: `curl -sI https://trilhei.vercel.app` responde 200, com a CSP e sem `X-Robots-Tag`; uma prévia continua com ele; o endereço de teste redireciona; a página tem o título "Trilhei" e não tem o aviso de teste

**Em cada aparelho, sem pausa entre os passos**

- [ ] Remover o app de teste, se estiver instalado, e apagar os dados daquele endereço. Ele abre do que está guardado no aparelho e não seguiria o redirecionamento
- [ ] No app anterior, terminar o foco em andamento, exportar e guardar o arquivo. Dali em diante, usar só o Trilhei: um "Merge" depois traz tarefas novas, mas não corrige uma que já entrou
- [ ] No iPhone, instalar o Trilhei antes de importar, porque o app instalado e o Safari guardam dados separados
- [ ] Importar pelo bloco. "Backup imported." quer dizer que as sete partes foram gravadas
- [ ] Conferir: escolher o mesmo arquivo em Import, no menu. A prévia deve dizer "0 new to you", e aí é só cancelar. Depois, abrir Goals, Review e Summary
- [ ] Instalar o Trilhei, escolher de novo as cores e o ruído, e remover o app anterior só depois de conferir. Se o navegador oferecer apagar também os dados dele, recusar: eles são a cópia de segurança dos 30 dias

**Se algo der errado:** o app anterior continua no ar, com os dados do dia. Um erro só da versão nova se resolve voltando a publicação na Vercel (UC-03). No plano gratuito ela só volta uma versão, e o que entra na `main` deixa de ir ao ar até a volta ser desfeita no painel. A correção termina com esse passo.

### N-05: encerrar o app anterior

- **Objetivo:** quem abre o endereço antigo acha o novo, e o repositório antigo fica só para leitura
- **Pré-requisitos:** P-07 e 30 dias de uso sem perder dado, até lá sem nenhuma mudança no app anterior (WEB-03.5)
- **Onde:** `curso_react_yt`, com autorização da pessoa em cada passo: o PR, o merge e o arquivamento
- **Branch:** `feat/caminho-para-o-trilhei`, no padrão daquele repositório
- **Arquivos de lá:** `src/AppProviders.jsx`, um componente novo para a faixa, o teste dele, `README.md`, `docs/product.md` e `CLAUDE.md`

- [ ] WEB-04.3. *Dado* o endereço antigo, *quando* qualquer tela abre, *então* uma faixa no alto diz "This app is now Trilhei. Export your data in the settings, then import it there.", com o link, e o resto funciona como antes
- [ ] *Dado* um aparelho que não fez a passagem, *quando* a pessoa exporta depois da mudança, *então* o arquivo abre no Trilhei
- [ ] WEB-04.1. O README começa com o aviso e o link do novo
- [ ] WEB-04.2. Conferir a faixa no ar, e só depois a pessoa arquiva o repositório, sem apagá-lo. Com ele arquivado, nada mais pode ser corrigido nem publicado
- [ ] A pessoa decide se ele continua público, como a especificação deixou para esta parte

**Confere:** `npm test`, `npm run lint`, `npm run build` e `npm run test:e2e`, naquele repositório

## O que depende da pessoa

- Reservar `trilhei.vercel.app` já na P-02, com um redirecionamento temporário (307) para o endereço de teste, como no plano da parte 1. O nome só é garantido depois de criado. Se a Vercel só oferecer o permanente (308), deixar o nome em um projeto vazio: o navegador guarda o permanente, e quem o abrisse antes continuaria indo para o endereço de teste. A documentação lida não diz quais códigos existem
- P-04, P-05, P-07 e as autorizações da N-05

## O que não dá para testar antes

- **Safari do iPhone:** o ensaio rodou só no Chromium. O WebKit não abre nesta máquina, e o do Linux não é o Safari. A troca de versão com o app instalado no iPhone continua sem prova
- **Android de verdade:** tirar o app da tela não garante que ele fechou. Enquanto o sistema o mantiver aberto, a versão antiga continua. A P-04 confere
- **As regras do `vercel.json`:** o teste lê o arquivo. O efeito só aparece no endereço publicado, na P-07
- **Os cuidados por aparelho da P-07**, com o app de teste, o iPhone e a desinstalação, vêm de como os navegadores costumam funcionar. Nenhum foi testado
- **Quem deixa o app aberto por dias** continua na versão em uso até fechar. A especificação já aceita isso
