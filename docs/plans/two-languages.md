# Plano: inglês e português na tela

**Objetivo:** o app abre no idioma do aparelho, a pessoa troca no menu, e nada mais muda.

**Especificação:** [12, parte 3](../specs/12-trilhei-web.md#dois-idiomas) (UC-06 e WEB-06) e decisão 69

**Situação:** aguarda aprovação

**Arquitetura:** a área `language` guarda a escolha e entrega os textos, em um arquivo por idioma. Um componente lê os textos de um hook, e uma regra os recebe por parâmetro, como já recebe a hora. Só o arquivo do idioma em uso é baixado antes da primeira tela.

**Bibliotecas novas:** nenhuma. O navegador formata as datas, e o TypeScript acusa a tradução que falta.

## O tamanho do trabalho

Um script contou 561 textos em 92 arquivos de `src/`. O pacote principal tem 179,32 KB comprimidos, e o limite é 180 KB. Por isso os textos precisam sair dele, e o português não pode entrar nele.

## Pontos para aprovar

Os cinco primeiros completam ou mudam o texto da especificação, que é corrigida na tarefa 1.

1. **Plural sem o `Intl`.** Para ele, zero em português é singular: "0 tarefa". O app usa o singular só para 1, nos dois idiomas. As datas continuam com o `Intl`.
2. **Datas sem ponto em português:** "Qua, 23 de dez". O navegador escreve "qua., 23 de dez.", e o ponto não cabe na coluna dos dias do resumo.
3. **O que o app escreve dentro dos dados fica no idioma do momento.** São dois casos: "Review: " no título de uma tarefa de revisão e o nome da trilha na meta que a segue. A pessoa pode editar os dois, então eles são tratados como texto dela. Uma revisão de outra revisão reconhece os dois prefixos e não os soma.
4. **Os testes de navegador completos rodam em inglês, e os caminhos principais, também em português.** Repetir todos dobraria a espera de cada PR para conferir as mesmas regras. As telas em português também passam pelos testes de largura e de contraste.
5. **O arquivo de textos fica fora do limite de 250 linhas.** Ele é uma lista, e dividi-lo separaria a tradução do original.
6. **O leitor de tela passa a dizer o nome da tarefa arrastada.** Hoje a biblioteca de arrastar diz o código interno dela, em inglês. Como esses avisos precisam ser escritos de novo, eles saem certos nos dois idiomas.

O nome "Task Manager" e o arquivo `manifest.webmanifest` ficam como estão. Os dois mudam na [parte 4](../specs/12-trilhei-web.md#entregas), com o nome novo.

## Nomes na tela

A tarefa 1 leva esta coluna em português ao [glossário](../specs/14-engineering-rules.md#glossário).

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

- O texto em inglês não muda, fora os avisos de arrastar. Os testes que já existem não são editados para passar, e são eles que provam isso.
- Cada texto entra nos dois idiomas no mesmo commit. A verificação de tipos não aceita um sem o outro.
- Uma frase é um texto inteiro, com os valores dentro. Pedaços colados na tela não funcionam quando a ordem das palavras muda.
- O conteúdo de estudo não muda e continua marcado com `lang="pt-BR"`.
- Mensagem de `console` e erro de uso de um hook ficam em inglês, porque são para quem desenvolve.
- Um erro antigo achado no caminho vira um PR próprio.
- Até a tarefa 6, o app abre sempre em inglês. Assim, a `main` nunca mostra uma tela pela metade.

## Peças novas

| Arquivo | O que faz |
| ------- | --------- |
| `src/language/en.ts` | `en` e o tipo `Texts = typeof en`. Um texto com valor é uma função, como `cards(n: number): string` |
| `src/language/pt.ts` | `pt: Texts` |
| `src/language/languages.ts` | `LANGUAGES`, com `id`, `name`, `lang` e `locale`; o tipo `Language = 'en' \| 'pt'`; `normalizeLanguage(value: unknown, device: string): Language` |
| `src/language/storage.ts` | `loadLanguage`, `saveLanguage` e `loadTexts(language): Promise<Texts>`, que baixa só um arquivo. Camada de armazenamento |
| `src/language/LanguageProvider.tsx` e `languageContext.ts` | `useLanguage()`, com `language`, `t`, `failed` e `changeLanguage` |
| `src/components/LanguagePicker.tsx` | As duas opções no menu |

A chave nova é `language`, com `"en"` ou `"pt"`. Ela fica fora da cópia exportada, como o tema de cores.

## Tarefas

Cada linha é um PR, em uma branch criada a partir da anterior. Os merges seguem a mesma ordem.

| Tarefa | Branch |
| ------ | ------ |
| 1. Base e datas | `feat/language-base` |
| 2. Tarefas e foco | `feat/task-texts` |
| 3. Metas e resumo | `feat/goal-texts` |
| 4. Revisão e cartões | `feat/review-texts` |
| 5. Menu, cópia, avisos e "About" | `feat/settings-texts` |
| 6. Escolha do idioma | `feat/language-menu` |

### Tarefa 1: base e datas

**Arquivos:** `src/language/`, `src/main.tsx`, `src/lib/dates.ts`, `tests/helpers/renderApp.tsx`, `tests/unit/config/`, `.oxlintrc.json`, `docs/`

- [ ] Corrigir a especificação 12 com os pontos aprovados, pôr os nomes no glossário da 14 e registrar a decisão no próximo número livre
- [ ] WEB-06.1. *Dado* um aparelho sem escolha gravada, *quando* o idioma dele é `pt-BR`, `pt-PT` ou `PT`, *então* o resultado é português; com `en-GB`, `es-ES` ou vazio, é inglês
- [ ] *Dado* um valor gravado que não é `en` nem `pt`, ou que não é JSON, *quando* o app abre, *então* vale o idioma do aparelho
- [ ] `main.tsx` baixa os textos antes da primeira tela. Nesta tarefa, sempre em inglês
- [ ] As funções de `lib/dates.ts` recebem o `locale`, porque a base não importa nenhuma área. *Dado* 23/12/2026, *quando* a data aparece em inglês, *então* ela é "Wed, Dec 23", igual a hoje; em português, "qua, 23 de dez". Um título começa com maiúscula
- [ ] Teste dos textos soltos. *Dado* o código de `src/`, *quando* um arquivo fora de `src/language/` tem texto direto na tela, em `aria-label`, `title`, `placeholder` ou `alt`, ou uma frase entre aspas, *então* o teste falha com o arquivo e o texto. Ele começa com a lista dos arquivos que faltam, que só diminui e termina vazia na tarefa 5
- [ ] `renderApp` recebe o idioma, com inglês como padrão
- [ ] WEB-06.3. Prova em uma cópia descartável: sem um texto em `pt.ts`, `npm run types` falha com o nome dele

### Tarefas 2 a 5: os textos saem das telas

Em cada uma, os textos vão para os dois arquivos, e as regras que montavam frases passam a receber `t`.

- [ ] **2. Tarefas e foco:** `src/tasks/`, `src/pomodoro/`, `src/focuses/`, `src/sounds/`, as telas de tarefa e o painel do foco
  - [ ] *Dado* uma tarefa "Review: Docker" ou "Revisão: Docker", *quando* a pessoa marca outra revisão, *então* o título novo tem um prefixo só, no idioma em uso
  - [ ] *Dado* um foco feito na revisão, gravado com o título "Review", *quando* o resumo o mostra em português, *então* aparece "Revisão". A tela decide pelo `taskId`
  - [ ] *Dado* um foco rodando, *quando* o idioma muda e ele termina, *então* o aviso e o título da aba saem no idioma novo
  - [ ] *Dado* um leitor de tela, *quando* a pessoa pega, move e solta uma tarefa ou etapa, *então* ouve o nome dela e a posição, sem código interno
- [ ] **3. Metas e resumo:** `src/goals/`, `src/components/goals/`, `GoalsPage`, `GoalPage`, `CalendarPage` e `SummaryPage`
  - [ ] `readList` devolve o tipo do erro e os números, e a tela escreve a frase
- [ ] **4. Revisão e cartões:** `src/cards/`, `src/exercises/`, `src/components/review/`, `ReviewPage`, `PathPage` e `CardsPage`
  - [ ] Assuntos e trilhas guardam o nome nos dois idiomas, em `catalog.ts` e `paths.json`. Os ids não mudam
  - [ ] *Dado* um arquivo com o assunto "Databases" ou "Bancos de dados", *quando* ele é importado, *então* os cartões entram no mesmo assunto do app
  - [ ] *Dado* um cartão sem id, já importado com um assunto em português, *quando* o mesmo arquivo é importado de novo, *então* nada se repete
  - [ ] WEB-06.5. *Dado* o app em inglês, *quando* uma sessão abre, *então* pergunta, alternativas e motivos estão em português e marcados com `lang="pt-BR"`
- [ ] **5. Menu, cópia, avisos e "About":** `src/backup/`, `src/theme/`, `src/pwa/`, `AppBar`, `SettingsMenu`, `YourData`, os avisos do topo e `AboutPage`
  - [ ] `readBackup` e `readCardsFile` devolvem o tipo do erro, e a tela escreve a frase
  - [ ] A lista dos textos soltos termina vazia

### Tarefa 6: escolha do idioma

**Arquivos:** `src/language/`, `src/components/LanguagePicker.tsx`, `src/components/SettingsMenu.tsx`, `src/main.tsx`, `tests/e2e/`, `docs/`

- [ ] WEB-06.1. O app abre no idioma do aparelho
- [ ] WEB-06.2 e UC-06. *Dado* o app em português com um foco rodando, *quando* a pessoa toca em "English", *então* a tela muda sem recarregar, o tempo continua, o menu fica aberto, e a próxima abertura é em inglês
- [ ] WEB-06.4. *Quando* o idioma muda, *então* o `lang` da página passa a `en` ou `pt-BR`, e datas, plurais e textos para leitor de tela mudam juntos
- [ ] WEB-06.6. *Dado* tarefas, metas e cartões escritos pela pessoa, *quando* o idioma muda, *então* o que está gravado continua igual, byte por byte
- [ ] WEB-06.7. *Dado* o app já visitado e sem internet, *quando* a pessoa troca o idioma, *então* a tela muda
- [ ] *Dado* que o arquivo do outro idioma não chegou, *quando* a pessoa o escolhe, *então* o idioma atual fica, a escolha não é gravada, e o menu avisa que não deu
- [ ] *Dado* dois toques seguidos, *quando* os arquivos chegam fora de ordem, *então* vale o último toque
- [ ] *Dado* duas abas, *quando* o idioma muda em uma, *então* a outra acompanha
- [ ] Teste de navegador em português: as telas do teste `language.spec.ts`, sem nenhum texto em inglês, e os caminhos de `journeys.spec.ts`
- [ ] Testes de largura e contraste em português, em 320 px. Eles também falham quando uma palavra quebra no meio
- [ ] Atualizar `product.md`, `architecture.md`, `guidelines.md`, `constitution.md` (princípio 8), `roadmap.md` e `CLAUDE.md`

## Casos fáceis de esquecer

| Caso | Esperado | Tarefa |
| ---- | -------- | ------ |
| Em 320 px, "Metas", "Calendário" e "Nova meta" não cabem em uma linha | Os botões descem para a linha de baixo | 3 |
| Em 320 px, "Adicionar uma tarefa" é cortado no campo | O convite em português é "Nova tarefa" | 2 |
| `[lang="pt-BR"]` também encontra a própria página em português | O teste procura só dentro de `body`. Senão, ele esconde tudo e passa sem conferir nada | 6 |
| Texto passado para minúsculas no meio da frase, como "Atrasada, dias úteis" | Cada idioma tem a própria frase | 2 |
| Um aviso com "Undo" está na tela quando o idioma muda | Ele termina no idioma em que apareceu | 5 |
| Tradução automática do navegador | Sem oferta quando a página já está no idioma da pessoa, porque o `lang` está certo | 6 |

## Conferência no fim

| O quê | Como |
| ----- | ---- |
| Comportamento | Todos os testes de hoje, sem mudança no resultado esperado |
| Tela em inglês | As mesmas telas, em celular e computador, iguais às de antes, fora o menu |
| Tela em português | As mesmas telas, conferidas uma a uma em 320 e 390 px |
| Peso | Pacote principal de até 180 KB comprimidos, com os textos fora dele |
| Leitura do português | A pessoa lê os textos no endereço de teste antes de a parte 3 ser dada como concluída |
| Não testado aqui | Um leitor de tela de verdade e um Android de verdade |

## O que fica para depois

- Conteúdo de estudo em inglês (item 41 do [roadmap](../roadmap.md))
- Nome do app, endereço e nome do arquivo exportado (parte 4)
- Um terceiro idioma, que pediria uma especificação

## Testado antes de escrever

Em uma cópia descartável, em 31/12/2026, com o menu e a barra de navegação já nos dois idiomas:

- Tirar um texto de `pt.ts` fez a verificação de tipos falhar com o nome dele
- `pt-BR` e `pt-PT` abriram em português, e `en-GB`, `es-ES` e `fr-FR`, em inglês
- Sem internet e com um foco rodando, a troca levou 82 ms, sem recarregar e sem mexer no tempo
- Outra aba acompanhou a troca, e a escolha valeu ao reabrir
- O pacote principal foi a 179,90 KB, ainda com quase todos os textos dentro. Os 466 textos sem repetição somam 3,7 KB comprimidos, então ele deve cair para perto de 177 KB. Esse último número é uma estimativa
- Dez telas com os textos em português, em 320 e 390 px. Nenhuma passou da largura, e as fotos mostraram os dois casos de 320 px da tabela acima. O teste de largura atual não os pegou
