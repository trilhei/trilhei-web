# Tarefas

O que falta para o Trilhei, em tarefas que um agente faz sozinho, com qualquer ferramenta. Esta página diz o que fazer, o que precisa estar pronto antes e o que já terminou. As [fichas](task-details.md) dizem como fazer cada tarefa: o que ler, onde mexer, o que provar e quem decide.

As duas páginas, com os planos e as especificações que elas citam, são a única fonte. Um resumo feito fora do repositório só repete o que está aqui, e nenhum agente precisa dele.

## O projeto

**O Trilhei organiza tarefas e estudos em quatro partes: tarefas, metas divididas pelos dias, foco e revisão com exercícios.** As quatro já funcionam. O que falta é o endereço novo, o login e a sincronização.

**Nenhum agente propõe ou constrói algo além disso.** O que ficou de fora, com o motivo, está nos [limites do app](product.md#limites-do-app), e só a pessoa muda um limite. Fora a correção de um erro, o que não está nesta página não é feito.

## Como trabalhar

1. **Uma tarefa, um agente, uma branch e um PR.** Cada agente trabalha na própria pasta, criada com `git worktree add`.
2. **Toda tarefa começa pelas perguntas.** O agente resume as regras de negócio, pergunta o que não fechar e espera a pessoa confirmar, antes de escrever código ou plano ([como](specs/README.md#roteiro-das-perguntas)).
3. **Uma tarefa começa quando todos os pré-requisitos dela estão como "Feita".** Plano é aprovado só pela pessoa.
4. **Cada agente edita só os arquivos da tarefa.** Eles estão na ficha ou no plano aprovado. Uma tarefa que escreve um plano só mexe em `docs/`. A própria linha nesta página vale para todas. Se precisar de outro arquivo, ele para e avisa.
5. **No app, até três tarefas ao mesmo tempo, todas da entrega aberta.** A A-01, as tarefas R e um plano não contam como outra entrega. No servidor, uma tarefa por vez.
6. **Antes do merge, a branch recebe a `main` atual, e a verificação roda de novo.** Duas branches podem passar separadas e falhar juntas.
7. **Depois disso, o último commit troca a situação da tarefa para "Feita", com o número do PR.** Um merge por vez, para duas branches não mudarem esta página juntas. Uma tarefa do servidor é marcada aqui em um PR que muda só a linha dela e a de "O que pode começar agora".

As outras regras, como testes, commits e revisão, são as da [especificação 14](specs/14-engineering-rules.md#o-que-o-agente-pode-fazer).

**Para acompanhar:** a coluna "Situação" mostra o que terminou, e os PRs abertos mostram o que está em andamento.

### Pedido para um agente

Troque só o número da tarefa:

> Faça a tarefa **C-04** de `docs/tasks.md`, no repositório `trilhei/trilhei-web`. Antes, leia o `AGENTS.md`, os limites do app, em `docs/product.md`, e "Antes de começar" e a ficha da tarefa, em `docs/task-details.md`. Se algum pré-requisito não estiver como "Feita", pare e me diga qual. Antes de escrever código ou plano, mostre "Entendi assim", com as regras de negócio e um exemplo de cada uma, e me questione, uma pergunta por vez, sobre tudo o que puder estar errado, faltando ou com duas leituras. Só comece depois que eu confirmar. Edite só os arquivos da tarefa e não acrescente nada que ela não peça. No fim, abra o PR com o que foi testado e o que não foi.

## Mapa

```mermaid
flowchart LR
  P01(["P-01 Aprovar"]) --> L01["L-01 Base"]
  L01 --> L02["L-02 Nomes da revisão"]
  L01 --> L03["L-03 Tarefas"] & L04["L-04 Foco"] & L05["L-05 Metas"] & L08["L-08 Menu e avisos"]
  L02 --> L06["L-06 Revisão"] & L07["L-07 Sessões"]
  L03 & L04 & L05 & L06 & L07 & L08 --> L09["L-09 Escolha do idioma"]
  L09 --> L10["L-10 Testes em português"]
  P01 --> N01["N-01 Plano do endereço"]
  L10 & N01 --> N02["N-02 Atualização"] & N04["N-04 Trazer os dados"]
  L10 & A01 --> P05(["P-05 Ler os textos"])
  A01 & N02 & N04 --> P04(["P-04 Android"])
  N02 & N04 & P05 --> N03["N-03 Nome"]
  N03 & P04 --> P07(["P-07 Dia da troca"])
  P01 & P03(["P-03 Contas"]) --> S01["S-01 Plano da publicação"]
  S01 --> S02["S-02 Publicar"] --> S03["S-03 Plano do contrato"]
  P02(["P-02 Endereço de teste"]) --> A01["A-01 Conferir"] --> S03
  S03 --> S["S-04 e S-05 Contrato"]
  P01 --> C01["C-01 Plano da conta"] --> C02["C-02a a C-02e Conta no servidor"]
  C02 --> C04["C-04 Plano da sincronização"]
  C02 & S --> C2F(["C-02f Publicar"]) --> C03["C-03 Telas da conta"]
  L10 --> C03
  C04 --> C05["C-05 Juntar, no servidor"]
  C04 & S02 --> C07["C-07 Cópia diária"]
  C03 & C05 & P07 --> C06["C-06 Enviar e buscar, no app"]
  C06 & C07 --> C08["C-08 Revisão de segurança"]
  C08 & P06(["P-06 Privacidade"]) --> C09["C-09 Convidados"]
  C08 --> C10["C-10a a C-10c Metas"] --> C11["C-11a a C-11c Cartões e revisões"]
```

Os nós arredondados dependem da pessoa.

**O que pode começar agora:** P-02, P-03 e P-06, com a pessoa, e a C-04, com um agente. As outras esperam uma delas. Quem muda a situação de uma tarefa atualiza esta linha no mesmo commit.

## O que só a pessoa faz

| Tarefa | O que é | Pré-requisitos | O que libera | Situação |
| ------ | ------- | -------------- | ------------ | -------- |
| P-01 | Aprovar esta divisão, a decisão 80 e o [plano dos dois idiomas](plans/two-languages.md) | Nenhum | L-01, N-01, S-01 e C-01 | Feita, PR 24 |
| [P-02](task-details.md#p-02-endereço-de-teste-na-vercel) | Criar na Vercel o projeto de teste do app, com `VITE_TEST_SITE=true`, e [reservar `trilhei.vercel.app`](plans/name-and-address.md#o-que-depende-da-pessoa) | Nenhum | A-01 | A fazer |
| [P-03](task-details.md#p-03-contas-do-servidor) | Criar a conta no Neon e um projeto vazio para o servidor na Vercel, nos planos gratuitos | Nenhum | S-01 | A fazer |
| [P-04](task-details.md#p-04-android-de-verdade) | Usar o app em um Android de verdade, com o leitor de tela ligado em uma das vezes, e ver uma versão nova entrar | A-01, N-02 e N-04 | P-07 | A fazer |
| [P-05](task-details.md#p-05-textos-em-português) | Ler os textos em português no endereço de teste | L-10 e A-01 | N-03 | A fazer |
| [P-06](task-details.md#p-06-privacidade) | Pedir a conferência jurídica e escolher o contato de privacidade | Nenhum | C-09 | A fazer |
| [P-07](plans/name-and-address.md#p-07-o-dia-da-troca) | Pôr o app em `trilhei.vercel.app` e passar os dados, com o [passo a passo](plans/name-and-address.md#p-07-o-dia-da-troca) | N-03 e P-04 | N-05 e C-06 | A fazer |

## App: endereço de teste

Repositório `trilhei-web`, [especificação 12, parte 1](specs/12-trilhei-web.md).

| Tarefa | O que entrega | Pré-requisitos | Pronto quando | Situação |
| ------ | ------------- | -------------- | ------------- | -------- |
| [A-01](task-details.md#a-01-conferir-o-endereço-de-teste) | O endereço de teste conferido: cabeçalhos, uso sem internet, instalação, aviso de teste e pedido para não ser listado | P-02 | Os critérios 7 e 8 de WEB-01 foram vistos no endereço, e o roadmap diz que a parte 1 terminou | A fazer |

## App: textos dos cartões

Repositório `trilhei-web`, [especificação 16](specs/16-card-texts.md). É a correção de um erro de conteúdo, não uma função nova, e por isso pode correr ao lado da entrega aberta.

| Tarefa | O que entrega | Pré-requisitos | Pronto quando | Situação |
| ------ | ------------- | -------------- | ------------- | -------- |
| R-01 | 15 textos de cartões trocados pelos que explicam a resposta: 13 motivos e 2 frases | Nenhum | TEXTO-01 | Feita, PR 44 |

**O problema:** em "True or false", a pessoa lê só a frase e o motivo. Em 13 cartões, o motivo fala de outra coisa, repete a frase ou é discutível. Em outros 2, quem sabe o assunto pode responder dos dois jeitos.

**Ficha da R-01:**

- **Branch:** `fix/card-texts`
- **Arquivos:** só estes 11, em `src/cards/ready/`: `arquitetura`, `banco`, `engenharia`, `estruturas`, `ferramentas`, `matematica`, `nextjs`, `react`, `seguranca`, `sistemas` e `typescript`, todos `.json`. Também a linha da R-01 nesta página
- **Textos:** a [lista](specs/16-card-texts.md#os-15-textos) traz, para cada cartão, o arquivo, o campo, o texto de hoje e o novo. O novo é copiado como está
- **Não muda:** `id`, pergunta, alternativas, resposta certa, código e testes
- **Conferência:** o [passo a passo](specs/16-card-texts.md#passo-a-passo) diz os comandos e o que fazer se algo não bater

## App: tela da revisão

Repositório `trilhei-web`, [especificação 17](specs/17-session-exit.md). É um ajuste de tela, e por isso pode correr ao lado da entrega aberta.

| Tarefa | O que entrega | Pré-requisitos | Pronto quando | Situação |
| ------ | ------------- | -------------- | ------------- | -------- |
| R-02 | "End session" no canto superior direito, sempre à vista durante a sessão | Nenhum | SAIR-01 | Feita, PR 45 |

**Ficha da R-02:**

- **Branch:** `feat/session-exit`
- **Arquivos:** em `src/components/`, `PageHeader`, `Title`, `Button`, `NotSavedNotice` e, em `review/`, as telas de sessão e um cabeçalho novo, `ReviewHeader`; `src/index.css`; os testes de sessão; `product.md` e `guidelines.md`
- **Não muda:** textos, dados salvos, a seta "Back" e o fim da sessão

## App: inglês e português

Repositório `trilhei-web`, [especificação 12, parte 3](specs/12-trilhei-web.md#dois-idiomas). A ficha de cada tarefa, com arquivos e testes, está no [plano](plans/two-languages.md#tarefas).

| Tarefa | O que entrega | Pré-requisitos | Branch | Situação |
| ------ | ------------- | -------------- | ------ | -------- |
| L-01 | A base dos dois idiomas, as datas e o que evita conflito entre as tarefas seguintes | P-01 | `feat/language-base` | Feita, PR 25 |
| L-02 | Nomes de assuntos, níveis e situações da revisão nos dois idiomas | L-01 | `feat/language-review-names` | Feita, PR 27 |
| L-03 | Textos das tarefas | L-01 | `feat/language-tasks` | Feita, PR 30 |
| L-04 | Textos do foco e do resumo | L-01 | `feat/language-focus` | Feita, PR 28 |
| L-05 | Textos das metas e do calendário | L-01 | `feat/language-goals` | Feita, PR 32 |
| L-06 | Textos da revisão e das trilhas | L-02 | `feat/language-review` | Feita, PR 33 |
| L-07 | Textos das sessões, dos exercícios e da importação de cartões | L-02 | `feat/language-sessions` | Feita, PR 34 |
| L-08 | Textos do menu, da cópia, dos avisos e de "About" | L-01 | `feat/language-settings` | Feita, PR 35 |
| L-09 | A escolha do idioma no menu | L-03 a L-08 | `feat/language-menu` | Feita, PR 36 |
| L-10 | Testes de navegador em português e a conferência final | L-09 | `test/language-browser` | Feita, PR 38 |

Com três agentes: L-02, L-03 e L-04 primeiro, depois L-05, L-06 e L-07, e a L-08 na primeira vaga.

## App: nome, endereço e passagem dos dados

Repositório `trilhei-web`, [especificação 12, partes 4 e 5](specs/12-trilhei-web.md#entregas). A ficha de cada tarefa, com arquivos e testes, está no [plano](plans/name-and-address.md#tarefas).

| Tarefa | O que entrega | Pré-requisitos | Pronto quando | Situação |
| ------ | ------------- | -------------- | ------------- | -------- |
| N-01 | O plano da parte 4. Ela só escreve em `docs/plans/` | P-01 | A pessoa aprovou o plano | Feita, PR 26 |
| N-02 | A versão nova entra na abertura seguinte, sem aviso | N-01 e L-10 | WEB-07 | Feita, PR 39 |
| [N-03](plans/name-and-address.md#n-03-o-nome-trilhei) | O nome "Trilhei" na tela, no app instalado e no arquivo exportado, sem o cabeçalho `noindex` no endereço novo | N-02, N-04 e P-05 | WEB-03, critério 1 | A fazer |
| N-04 | O app vazio mostra como trazer os dados do anterior, e a importação diz o que entrou | N-01 e L-10 | WEB-03, critérios 2 a 4 e 6 a 9 | Feita, PR 40 |
| [N-05](plans/name-and-address.md#n-05-encerrar-o-app-anterior) | No app anterior, o caminho para o novo. Depois, o repositório dele arquivado. A pessoa autoriza a mudança lá | P-07 e 30 dias de uso sem problema | WEB-04 | A fazer |

## Servidor: publicação e contrato

Repositório `trilhei-api`, [especificação 13](https://github.com/trilhei/trilhei-api/blob/main/docs/specs/13-trilhei-api.md), partes 2 e 3.

| Tarefa | O que entrega | Pré-requisitos | Pronto quando | Situação |
| ------ | ------------- | -------------- | ------------- | -------- |
| [S-01](task-details.md#s-01-plano-da-publicação) | Um teste pequeno do contêiner na Vercel e da conexão com o Neon, e o plano da parte 2 | P-01 e P-03 | A pessoa aprovou o plano | A fazer |
| [S-02](task-details.md#s-02-publicar-o-servidor) | O servidor publicado, com um banco para cada ambiente | S-01 | API-02 conferido no endereço, e os tempos medidos | A fazer |
| [S-03](task-details.md#s-03-plano-do-contrato) | Um teste do cookie passando pelo app, e o plano da parte 3 | S-02 e A-01 | A pessoa aprovou o plano | A fazer |
| [S-04](task-details.md#s-04-contrato-no-servidor) | No servidor: aviso de quebra do contrato no PR e recusa de quem não vem pelo app | S-03 | API-03, critérios 3 e 6 | A fazer |
| [S-05](task-details.md#s-05-contrato-no-app) | No `trilhei-web`: tipos gerados do contrato e repasse de `/api` | S-04 | API-03, critérios 4 e 5 | A fazer |

## Conta e sincronização

Os dois repositórios, [especificação 8](specs/08-account-and-sync.md#entregas). As divisões da C-05 à C-07 são prévias, e a C-04 as confirma.

| Tarefa | O que entrega | Pré-requisitos | Pronto quando | Situação |
| ------ | ------------- | -------------- | ------------- | -------- |
| C-01 | O [plano da conta](plans/account.md) | P-01 | A pessoa aprovou o plano | Feita, PR 37 |
| C-02a | No servidor: convite, criação da conta e recusa de quem vem de outro site | C-01 | CONTA-06, critérios 1 a 4 e 6, na API | Feita, PR 11 do `trilhei-api` |
| C-02b | No servidor: entrar, sair, sessões e espera depois de erros | C-02a | CONTA-03, critérios 1 a 7 e 11, na API | Feita, PR 11 do `trilhei-api` |
| C-02c | No servidor: senha por link e a conta da pessoa responsável | C-02b | CONTA-03, critério 8, e CONTA-06, critério 5, na API | Feita, PR 11 do `trilhei-api` |
| C-02d | No servidor: autenticador | C-02c | CONTA-03, critérios 2, 9 e 10, na API | Feita, PR 11 do `trilhei-api` |
| C-02e | No servidor: exportar, excluir e a conferência da conta | C-02d | CONTA-04, critérios 1 a 3, na API | Feita, PR 11 do `trilhei-api` |
| [C-02f](plans/account.md#c-02f-publicar-no-ambiente-de-teste) | A conta publicada no ambiente de teste. A pessoa faz, com um agente guiando | C-02e e S-05 | Uma conta inventada entra pelo endereço de teste, e em produção a conta continua desligada | A fazer |
| [C-03](task-details.md#c-03-telas-da-conta) | No app: as telas da conta, com a de criar a conta por convite, só no site de teste | C-02f e L-10 | CONTA-03, critérios 1 a 4 e 6 a 11, CONTA-04, e CONTA-06, critérios 2, 4 e 5, na tela | A fazer |
| [C-04](task-details.md#c-04-plano-da-sincronização-e-da-cópia-diária) | O plano da sincronização e da cópia diária | C-02e | A pessoa aprovou o plano | A fazer |
| [C-05](task-details.md#c-05-juntar-mudanças-no-servidor) | No servidor: juntar mudanças de tarefas e focos | C-04 | CONTA-05, critérios 4 a 6, 8 e 11 a 14, na API | A fazer |
| [C-06](task-details.md#c-06-enviar-e-buscar-no-app) | No app: enviar e buscar, com e sem internet | C-03, C-05 e P-07 | CONTA-05 e CONTA-03, critérios 12 a 15, na tela | A fazer |
| [C-07](task-details.md#c-07-cópia-diária) | A cópia diária cifrada e a execução que confere o servidor e apaga o que venceu | C-04 e S-02 | Uma cópia recuperada em um banco vazio | A fazer |
| [C-08](task-details.md#c-08-revisão-de-segurança) | A [revisão de segurança](specs/08-account-and-sync.md#segurança), antes dos dados reais | C-06 e C-07 | Nenhuma falha alta ou crítica aberta. Só então a conta é [ligada em produção](plans/account.md#ligar-em-produção) | A fazer |
| [C-09](task-details.md#c-09-abrir-os-convites) | Abrir os convites, com o aviso de privacidade nos dois idiomas | C-08 e P-06 | A [lista](specs/08-account-and-sync.md#antes-do-primeiro-convidado) está completa | A fazer |
| [C-10a](task-details.md#c-10-sincronizar-metas) | O plano da sincronização das metas | C-08 | A pessoa aprovou o plano | A fazer |
| [C-10b](task-details.md#c-10-sincronizar-metas) | No servidor: juntar mudanças das metas | C-10a | Os critérios do plano, na API | A fazer |
| [C-10c](task-details.md#c-10-sincronizar-metas) | No app: enviar e buscar as metas | C-10b | As metas ficam iguais em dois aparelhos | A fazer |
| [C-11a](task-details.md#c-11-sincronizar-cartões-revisões-e-respostas) | O plano da sincronização de cartões, revisões e respostas | C-10c | A pessoa aprovou o plano | A fazer |
| [C-11b](task-details.md#c-11-sincronizar-cartões-revisões-e-respostas) | No servidor: juntar cartões, revisões e respostas | C-11a | Os critérios do plano, na API | A fazer |
| [C-11c](task-details.md#c-11-sincronizar-cartões-revisões-e-respostas) | No app: enviar e buscar cartões, revisões e respostas | C-11b | A revisão continua de onde parou no outro aparelho | A fazer |

## O que nenhum agente começa

- **Mais exercícios de completar** (item 42 do [roadmap](roadmap.md)): esperam quatro semanas de uso dos de Git e Docker, até 27/01/2027.
- **Servidor na AWS** (item 21): espera 30 dias de sincronização sem problema.
- **MCP, IA, Outlook e Teams** (itens 37 a 40 e 43): esperam a C-11c. Depois dela, cada um começa por perguntas à pessoa.
- **Itens 22, 36 e 41:** esperam uma decisão da pessoa.
- **O que os [limites do app](product.md#o-que-não-entra) deixam de fora:** não começa.
