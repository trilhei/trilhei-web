# Plano: inglês e português na tela

**Objetivo:** o app abre no idioma do aparelho, a pessoa troca no menu, e nada mais muda.

**Especificação:** [12, parte 3](../specs/12-trilhei-web.md#dois-idiomas) (UC-06 e WEB-06) e decisão 69

**Situação:** aprovado e concluído em 31/12/2026. A leitura dos textos no endereço de teste é a P-05

**Divisão:** dez tarefas, com seis que podem ser feitas por agentes ao mesmo tempo. O lugar delas no projeto está em [`docs/tasks.md`](../tasks.md)

**Arquitetura:** a área `language` guarda a escolha e entrega os textos, com um arquivo por área em cada idioma. Um componente lê os textos de um hook, e uma regra os recebe por parâmetro, como já recebe a hora. O build junta os de cada idioma em um só, e apenas o do idioma em uso é baixado antes da primeira tela.

**Bibliotecas novas:** nenhuma. O navegador formata as datas, e o TypeScript acusa a tradução que falta.

## O tamanho do trabalho

Um script contou 561 textos em 92 arquivos de `src/`. O pacote principal tem 179,32 KB comprimidos, e o limite é 180 KB. Por isso os textos precisam sair dele, e o português não pode entrar nele.

## Pontos aprovados

Os cinco primeiros completam ou mudam o texto da especificação, que é corrigida na L-01.

1. **Plural sem o `Intl`.** Para ele, zero em português é singular: "0 tarefa". O app usa o singular só para 1, nos dois idiomas. As datas continuam com o `Intl`.
2. **Datas sem ponto em português:** "Qua, 23 de dez". O navegador escreve "qua., 23 de dez.", e o ponto não cabe na coluna dos dias do resumo.
3. **O que o app escreve dentro dos dados fica no idioma do momento.** São dois casos: "Review: " no título de uma tarefa de revisão e o nome da trilha na meta que a segue. A pessoa pode editar os dois, então eles são tratados como texto dela. Uma revisão de outra revisão reconhece os dois prefixos e não os soma.
4. **Os testes de navegador completos rodam em inglês, e os caminhos principais, também em português.** Repetir todos dobraria a espera de cada PR para conferir as mesmas regras. As telas em português também passam pelos testes de largura e de contraste.
5. **Um arquivo de textos por área, em cada idioma.** A especificação diz "um arquivo por idioma". Com ele, seis agentes editariam as mesmas linhas. Separado, cada um escreve no seu, e todos cabem no limite de 250 linhas.
6. **O leitor de tela passa a dizer o nome da tarefa arrastada.** Hoje a biblioteca de arrastar diz o código interno dela, em inglês. Como esses avisos precisam ser escritos de novo, eles saem certos nos dois idiomas.
7. **Agentes ao mesmo tempo (decisão 80).** Muda a regra de uma entrega por vez: tarefas que não editam os mesmos arquivos podem correr juntas, até três no app, e o servidor pode ter uma entrega aberta ao lado.

O nome "Task Manager" e o arquivo `manifest.webmanifest` ficam como estão. Os dois mudam na [parte 4](../specs/12-trilhei-web.md#entregas), com o nome novo.

## Nomes na tela

A L-01 leva a coluna em português ao [glossário](../specs/14-engineering-rules.md#glossário).

| Em inglês | Em português | Em inglês | Em português |
| --------- | ------------ | --------- | ------------ |
| Tasks | Tarefas | Review | Revisão |
| Goals | Metas | Card | Cartão |
| Summary | Resumo | Topic | Assunto |
| Today | Hoje | Theme | Tema |
| Later | Depois | Path | Trilha |
| Done today | Concluídas hoje | Fill in the blank | Complete o que falta |
| Overdue | Atrasada | True or false | Verdadeiro ou falso |
| Due today | Para hoje | Multiple choice | Múltipla escolha |
| Step | Etapa | Flashcards | Flashcards |
| Module | Módulo | I forgot, I knew it | Esqueci, Eu sabia |
| Pace | Ritmo | Beginner, Intermediate, Advanced | Iniciante, Intermediário, Avançado |
| Focus | Foco | Learning, Solid | Aprendendo, Firme |
| Short break, Long break | Pausa curta, Pausa longa | Settings | Configurações |
| Start, Pause, Resume | Começar, Pausar, Continuar | Colors | Cores |

Os textos em português são curtos, dizem o que a pessoa pode fazer e servem para qualquer pessoa: "Hora de focar" no lugar de "Pronto para focar".

## Regras de todas as tarefas

- O texto em inglês não muda, fora os avisos de arrastar. O resultado esperado dos testes que já existem não muda, e são eles que provam isso. O teste de uma regra que passa a receber `t` muda só a chamada.
- Cada texto entra nos dois idiomas no mesmo commit. A verificação de tipos não aceita um sem o outro.
- Uma frase é um texto inteiro, com os valores dentro. Pedaços colados na tela não funcionam quando a ordem das palavras muda.
- O conteúdo de estudo não muda e continua marcado com `lang="pt-BR"`.
- Mensagem de `console` e erro de uso de um hook ficam em inglês, porque são para quem desenvolve.
- Um erro antigo achado no caminho vira um PR próprio.
- O teste dos textos soltos não acusa uma palavra minúscula passada a uma função, como em `count(n, 'step')`. Antes de apagar a lista, procure também por esses casos nos arquivos da tarefa.
- Da L-02 à L-08, nenhuma tarefa edita `docs/`, fora a própria linha em `tasks.md`, nem `tests/helpers/`, `tests/integration/`, `tests/e2e/` ou o arquivo de textos de outra área. Se um texto comum faltar em `common.ts`, a tarefa o escreve no próprio arquivo.
- Até a L-09, o app abre sempre em inglês. Assim, a `main` nunca mostra uma tela pela metade.

## Peças novas

| Arquivo | O que faz |
| ------- | --------- |
| `src/language/en/` | Um arquivo por área: `common`, `tasks`, `focus`, `goals`, `review`, `sessions` e `settings`. O `index.ts` os junta em `en`, com o tipo `Texts = typeof en`. Um texto com valor é uma função, como `cards(n: number): string` |
| `src/language/pt/` | Os mesmos arquivos, com `pt: Texts` |
| `src/language/languages.ts` | `LANGUAGES`, com `id`, `name`, `lang` e `locale`; o tipo `Language = 'en' \| 'pt'`; `normalizeLanguage(value: unknown, device: string): Language` |
| `src/language/storage.ts` | `loadLanguage`, `saveLanguage` e `loadTexts(language): Promise<Texts>`, que baixa só um arquivo. Camada de armazenamento |
| `src/language/LanguageProvider.tsx` e `languageContext.ts` | `useLanguage()`, com `language`, `t`, `locale` (para as funções de `lib/dates.ts`), `failed` e `changeLanguage` |
| `src/lib/dates.ts` | As datas, que recebem o `locale`. `capitalized(text)` põe a maiúscula em um título, porque dias e meses são minúsculos em português |
| `src/components/StartFailure.tsx` | A tela de quando os textos não chegam na primeira visita, com um botão para tentar de novo |
| `src/components/LanguagePicker.tsx` | As duas opções no menu |

A chave nova é `language`, com `"en"` ou `"pt"`. Ela fica fora da cópia exportada, como o tema de cores.

## Tarefas

```mermaid
flowchart LR
  L01["L-01 Base"] --> L02["L-02 Nomes da revisão"] & L03["L-03 Tarefas"] & L04["L-04 Foco"] & L05["L-05 Metas"] & L08["L-08 Menu e avisos"]
  L02 --> L06["L-06 Revisão"] & L07["L-07 Sessões"]
  L03 & L04 & L05 & L06 & L07 & L08 --> L09["L-09 Escolha"] --> L10["L-10 Testes em português"]
```

Cada tarefa é um PR, em uma branch criada da `main` depois que os pré-requisitos entraram nela. O número de textos vem da contagem do começo, sem as mensagens para quem desenvolve.

### L-01: base e datas

- **Objetivo:** deixar pronta a peça que todas as outras usam, sem mudar a tela
- **Pré-requisitos:** P-01
- **Branch:** `feat/language-base`
- **Arquivos:** `src/language/`, `src/main.tsx`, `src/lib/dates.ts`, `src/lib/fileError.ts`, `tests/helpers/`, `tests/unit/config/`, `tests/unit/lib/`, `tests/unit/language/`, `playwright.config.ts` e `docs/`. Nos testes de componente que não usam o `renderApp`, só o import do `render`
- **Entrega para as outras:** `useLanguage()`, os arquivos de texto de cada área, `common.ts` preenchido, `loose-texts/` e o `render` dos testes com o idioma

- [x] Corrigir a especificação 12 com os pontos aprovados, pôr os nomes no glossário da 14 e registrar a decisão no próximo número livre
- [x] WEB-06.1. *Dado* um aparelho sem escolha gravada, *quando* o idioma dele é `pt-BR`, `pt-PT` ou `PT`, *então* o resultado é português; com `en-GB`, `es-ES` ou vazio, é inglês
- [x] *Dado* um valor gravado que não é `en` nem `pt`, ou que não é JSON, *quando* o app abre, *então* vale o idioma do aparelho
- [x] `main.tsx` baixa os textos antes da primeira tela. Por enquanto, sempre em inglês
- [x] As funções de `lib/dates.ts` recebem o `locale`, com inglês como padrão até a L-09, para nenhuma tela precisar mudar nesta tarefa. *Dado* 23/12/2026, *quando* a data aparece em inglês, *então* ela é "Wed, Dec 23", igual a hoje; em português, "qua, 23 de dez". Um título começa com maiúscula
- [x] `weekdays(locale)` devolve os dias curtos, a partir de domingo. Hoje eles estão escritos em `dates.ts` e em mais quatro arquivos, que a L-04 (`SummaryPage`) e a L-05 (`Calendar`, `PacePicker` e `pace.ts`) trocam, cada um na ordem que já usa
- [x] `dateAndTime(iso, locale)` devolve só a data e a hora: "Jan 5, 9:07 AM" em inglês e "5 de jan, 09:07" em português. `formatCreatedAt` continua até a L-09
- [x] `src/lib/fileError.ts` tem `class FileError extends Error`, com `code: string`, para a L-07 e a L-08
- [x] `tests/unit/config/language.test.ts` deixa de conferir os valores em `src/language/pt/`. Ele procura palavras do formato antigo, como "foco" e "metas", que ali são texto da tela. Os nomes de campo continuam conferidos
- [x] `common.ts` recebe os textos usados em mais de uma área: Today, Review, Goals, Step, Steps, Your cards, Completed (uma tarefa ou meta, e o título de uma lista), In progress, Start, Pause, Paused, Resume, Off, Save, Cancel, Undo, Import, minutos, etapa feita, apagar etapa e arquivo acima de 5 MB
- [x] Teste dos textos soltos. *Dado* o código de `src/`, *quando* um arquivo fora de `src/language/` tem texto direto na tela, em `aria-label`, `title`, `placeholder` ou `alt`, ou uma frase entre aspas, *então* o teste falha com o arquivo e o texto. O que falta traduzir fica em `tests/unit/config/loose-texts/`, com um arquivo por tarefa, e cada tarefa apaga o seu. A mensagem de um `FileError` não conta, porque a tela escolhe a frase pelo `code`. Ela é escrita dentro do `new FileError(...)`
- [x] `tests/helpers/` ganha um `render` com o idioma, usado pelos testes que montam um componente sem o app inteiro
- [x] A porta do Playwright vem de `E2E_PORT`, com 4181 como padrão. Hoje, com dois agentes na mesma máquina, os testes de um usariam o app do outro
- [x] WEB-06.3. Prova em uma cópia descartável: sem um texto em português, `npm run types` falha com o nome dele

### L-02: nomes da revisão

- **Objetivo:** dar os nomes de assuntos, níveis e situações nos dois idiomas às tarefas L-06 e L-07
- **Pré-requisitos:** L-01
- **Branch:** `feat/language-review-names`
- **Arquivos:** `src/cards/catalog.ts`, `common.ts` nos dois idiomas e `tests/unit/cards/catalog.test.ts`, que é novo
- **Entrega para as outras:** `topicName(id: string, language: Language = 'en')` e, em `common.ts`, `levels`, `statuses`, `cards(n)` e `blanks(n)`

- [x] *Dado* o assunto `banco`, *quando* o nome dele é pedido, *então* é "Databases" em inglês e "Bancos de dados" em português
- [x] `TOPICS` mantém `id` e `name`, em inglês, e ganha `namePt`. Quem já usa a lista não muda
- [x] `labels.ts` fica como está. A L-06 e a L-07 passam a usar os textos de `common.ts`, e a L-09 apaga de `labels.ts` o que sobrou

### L-03: tarefas

- **Objetivo:** tirar das telas os 83 textos de tarefas
- **Pré-requisitos:** L-01
- **Branch:** `feat/language-tasks`
- **Arquivos:** `src/tasks/`, `TaskPage`, `HomePage` e, em `src/components/`, `AddTask`, `CompleteCircle`, `DueDateField`, `PriorityDot`, `PrioritySelect`, `ReviewDialog`, `SortableItem`, `SortableList`, `SubtaskList`, `TaskCard`, `TaskDescription`, `TaskSection`, `Tasks` e `TitleEditor`; `tasks.ts` nos dois idiomas; `tests/unit/tasks/`

- [x] *Dado* uma tarefa "Review: Docker" ou "Revisão: Docker", *quando* a pessoa marca outra revisão, *então* o título novo tem um prefixo só, no idioma em uso
- [x] `TaskPage` usa `dateAndTime`, e "Created" vai para `tasks.ts`
- [x] *Dado* um leitor de tela, *quando* a pessoa pega, move e solta uma tarefa ou etapa, *então* ouve o nome dela e a posição, sem código interno

### L-04: foco e resumo

- **Objetivo:** tirar das telas os 93 textos do foco e do resumo
- **Pré-requisitos:** L-01
- **Branch:** `feat/language-focus`
- **Arquivos:** `src/pomodoro/`, `src/focuses/`, `src/sounds/`, `SummaryPage`, `components/review/ReviewFocus` e, em `src/components/`, `BackgroundNoise`, `EstimateStepper`, `FocusLength`, `InProgress` e `PomodoroTimer`; `focus.ts` nos dois idiomas; `tests/unit/pomodoro/`, `tests/unit/focuses/` e `tests/unit/sounds/`

- [x] *Dado* um foco feito na revisão, gravado com o título "Review", *quando* o resumo o mostra em português, *então* aparece "Revisão". A tela decide pelo `taskId`
- [x] *Dado* um foco rodando, *quando* o idioma muda e ele termina, *então* o aviso e o título da aba saem no idioma novo

### L-05: metas e calendário

- **Objetivo:** tirar das telas os 109 textos das metas
- **Pré-requisitos:** L-01
- **Branch:** `feat/language-goals`
- **Arquivos:** `src/goals/`, `src/components/goals/`, `GoalsPage`, `GoalPage` e `CalendarPage`; `goals.ts` nos dois idiomas; `tests/unit/goals/`

- [x] Em `readList`, cada item de `errors` passa a ter `code` e os números. `listError(error, t)` escreve a frase, e o teste dela confere as mesmas frases de hoje

### L-06: revisão e trilhas

- **Objetivo:** tirar das telas os 66 textos de escolher o que revisar
- **Pré-requisitos:** L-02
- **Branch:** `feat/language-review`
- **Arquivos:** `src/cards/`, menos `catalog.ts` e `import.ts`; `ReviewPage`, `PathPage` e, em `src/components/review/`, `CardsLoading`, `Catalog`, `DailyBlanks`, `DailyReview`, `DueRows`, `FollowPath`, `MissingBasics`, `PathConcepts`, `Progress`, `ReviewRow`, `ReviewStart`, `Themes` e `TopicStudy`; `review.ts` nos dois idiomas; `tests/unit/cards/`, menos `import.test.ts` e `catalog.test.ts`

- [x] `CardsLoading` continua recebendo `what="cards"` ou `what="exercises"` como código, porque a L-07 também o usa, e escolhe a frase inteira em `review.ts`
- [x] As trilhas guardam o nome nos dois idiomas, em `paths.json`. Os ids não mudam
- [x] *Dado* o app em português, *quando* a pessoa segue uma trilha, *então* a meta recebe o nome em português

### L-07: sessões, exercícios e importação

- **Objetivo:** tirar das telas os 81 textos de responder e de importar cartões
- **Pré-requisitos:** L-02
- **Branch:** `feat/language-sessions`
- **Arquivos:** `src/exercises/`, `src/cards/import.ts`, `CardsPage` e, em `src/components/review/`, `AnswerComparison`, `CardSession`, `ExerciseLine`, `ExerciseQuestion`, `ExerciseSession`, `ExerciseSpaces`, `ExerciseStudy`, `Explanations`, `ImportCards`, `NotSaved`, `Result`, `SessionCard`, `SessionEnd`, `SessionProgressBar`, `SourceLink` e `TimeBar`; `sessions.ts` nos dois idiomas; `tests/unit/exercises/` e `tests/unit/cards/import.test.ts`

- [x] `readCardsFile` continua lançando o erro com a mensagem de hoje, agora como `FileError` com `code`, e `ImportCards` escreve a frase pelo `code`. O aviso de que os cartões do app não carregaram segue a mesma regra
- [x] *Dado* um arquivo com o assunto "Databases" ou "Bancos de dados", *quando* ele é importado, *então* os cartões entram no mesmo assunto do app
- [x] *Dado* um cartão sem id, já importado com um assunto em português, *quando* o mesmo arquivo é importado de novo, *então* nada se repete
- [x] WEB-06.5. *Dado* o app em inglês, *quando* uma sessão de cartões ou de exercícios abre, *então* o conteúdo de estudo está em português e marcado com `lang="pt-BR"`

### L-08: menu, cópia, avisos e "About"

- **Objetivo:** tirar das telas os 60 textos do que fica em volta das áreas
- **Pré-requisitos:** L-01
- **Branch:** `feat/language-settings`
- **Arquivos:** `src/backup/`, `src/theme/`, `src/pwa/`, `AboutPage` e, em `src/components/`, `AppBar`, `ColorPicker`, `NewVersionNotice`, `NotSavedNotice`, `PageHeader`, `SettingsMenu`, `TestSiteNotice` e `YourData`; `settings.ts` nos dois idiomas; `tests/unit/backup/`, `tests/unit/theme/` e `tests/unit/pwa/`

- [x] `readBackup` continua lançando o erro com a mensagem de hoje, agora como `FileError` com `code`, e `YourData` escreve a frase pelo `code`

### L-09: escolha do idioma

- **Objetivo:** ligar o português
- **Pré-requisitos:** L-03, L-04, L-05, L-06, L-07 e L-08
- **Branch:** `feat/language-menu`
- **Arquivos:** `src/language/`, `src/components/LanguagePicker.tsx`, `src/components/SettingsMenu.tsx`, `src/main.tsx`, `src/lib/dates.ts`, `src/cards/catalog.ts`, `src/components/review/labels.ts`, `tests/unit/lib/`, `tests/unit/config/`, `tests/e2e/`, `docs/` e a tela que a verificação de tipos acusar

- [x] Tirar o inglês como padrão das datas e de `topicName`. A verificação de tipos acusa a tela que esqueceu de passar o idioma
- [x] Apagar `formatCreatedAt` e os textos que sobraram em `labels.ts`. O teste do "Created" passa a conferir a mesma frase, montada com `dateAndTime`
- [x] A pasta `loose-texts/` está vazia e sai do repositório
- [x] WEB-06.1. O app abre no idioma do aparelho
- [x] WEB-06.2 e UC-06. *Dado* o app em português com um foco rodando, *quando* a pessoa toca em "English", *então* a tela muda sem recarregar, o tempo continua, o menu fica aberto, e a próxima abertura é em inglês
- [x] WEB-06.4. *Quando* o idioma muda, *então* o `lang` da página passa a `en` ou `pt-BR`, e datas, plurais e textos para leitor de tela mudam juntos
- [x] WEB-06.6. *Dado* tarefas, metas e cartões escritos pela pessoa, *quando* o idioma muda, *então* o que está gravado continua igual, byte por byte
- [x] WEB-06.7. *Dado* o app já visitado e sem internet, *quando* a pessoa troca o idioma, *então* a tela muda
- [x] *Dado* que o arquivo do outro idioma não chegou, *quando* a pessoa o escolhe, *então* o idioma atual fica, a escolha não é gravada, e o menu avisa que não deu
- [x] *Dado* dois toques seguidos, *quando* os arquivos chegam fora de ordem, *então* vale o último toque
- [x] *Dado* duas abas, *quando* o idioma muda em uma, *então* a outra acompanha
- [x] Atualizar `product.md`, `architecture.md`, `guidelines.md` e `constitution.md` (princípio 8)

### L-10: testes em português e conferência final

- **Objetivo:** provar que as telas funcionam nos dois idiomas
- **Pré-requisitos:** L-09
- **Branch:** `test/language-browser`
- **Arquivos:** `tests/e2e/`, `docs/roadmap.md`, `docs/tasks.md`, este plano e `CLAUDE.md`. Um erro de tela achado aqui é corrigido no mesmo PR

- [x] As telas do teste `language.spec.ts`, em português, sem nenhum texto em inglês, e os caminhos de `journeys.spec.ts`
- [x] Testes de largura e contraste em português, em 320 px. Eles também falham quando uma palavra quebra no meio
- [x] A [conferência no fim](#conferência-no-fim), item por item
- [x] A situação da entrega nos documentos

## Casos fáceis de esquecer

| Caso | Esperado | Tarefa |
| ---- | -------- | ------ |
| Em 320 px, "Metas", "Calendário" e "Nova meta" não cabem em uma linha | Os botões descem para a linha de baixo | L-05 |
| Em 320 px, "Adicionar uma tarefa" é cortado no campo | O convite em português é "Nova tarefa" | L-03 |
| `[lang="pt-BR"]` também encontra a própria página em português | O teste procura só dentro de `body`. Senão, ele esconde tudo e passa sem conferir nada | L-10 |
| Texto passado para minúsculas no meio da frase, como "Atrasada, dias úteis" | Cada idioma tem a própria frase | L-03 |
| Um aviso com "Undo" está na tela quando o idioma muda | Ele termina no idioma em que apareceu | L-09 |
| Tradução automática do navegador | Sem oferta quando a página já está no idioma da pessoa, porque o `lang` está certo | L-09 |

## Conferência no fim

| O quê | Como |
| ----- | ---- |
| Comportamento | Todos os testes de hoje, sem mudança no resultado esperado |
| Tela em inglês | As mesmas telas, em celular e computador, iguais às de antes, fora o menu |
| Tela em português | As mesmas telas, conferidas uma a uma em 320 e 390 px |
| Peso | Pacote principal de até 180 KB comprimidos, com os textos fora dele |
| Não testado aqui | Um leitor de tela de verdade e um Android de verdade |

A leitura dos textos em português, no endereço de teste, é a tarefa P-05 de [`docs/tasks.md`](../tasks.md). Ela vem depois da L-10. O que a pessoa pedir para mudar entra em um PR próprio.

## O que fica para depois

- Conteúdo de estudo em inglês (item 41 do [roadmap](../roadmap.md))
- Nome do app, endereço e nome do arquivo exportado (parte 4)
- Um terceiro idioma está fora do que foi decidido e pediria uma decisão nova

## Testado antes de escrever

Em uma cópia descartável, em 31/12/2026, com o menu e a barra de navegação já nos dois idiomas:

- Tirar um texto de `pt.ts` fez a verificação de tipos falhar com o nome dele
- `pt-BR` e `pt-PT` abriram em português, e `en-GB`, `es-ES` e `fr-FR`, em inglês
- Sem internet e com um foco rodando, a troca levou 82 ms, sem recarregar e sem mexer no tempo
- Outra aba acompanhou a troca, e a escolha valeu ao reabrir
- O pacote principal foi a 179,90 KB, ainda com quase todos os textos dentro. Os 466 textos sem repetição somam 3,7 KB comprimidos, então ele deve cair para perto de 177 KB. Esse último número é uma estimativa
- Dez telas com os textos em português, em 320 e 390 px. Nenhuma passou da largura, e as fotos mostraram os dois casos de 320 px da tabela acima. O teste de largura atual não os pegou
- Um script leu os imports: cada arquivo com texto tem uma tarefa só, e nenhuma tarefa da L-03 à L-08 usa uma frase montada por outra
