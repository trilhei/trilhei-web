# Trilhei Web: o app no repositório novo

**Situação:** parte 2 concluída. Na parte 1, falta o endereço de teste
**Aprovação:** em 30/12/2026 (decisão 76). Já foram escolhidos o nome (decisão 57), os repositórios (58), o TypeScript (62), a verificação automática (63) e a convivência com o app anterior (64). As respostas de 30/12/2026 estão nas decisões 65 a 75. As regras de trabalho e de código estão na [especificação 14](14-engineering-rules.md)

## Problema

O app cresceu em um repositório de curso, com nome e endereço provisórios. Trocar tudo no lugar, com dados em uso, deixaria a pessoa sem uma versão boa para voltar se algo desse errado.

**Menor versão que resolve:** um repositório novo com o mesmo app, construído em passos, enquanto o atual continua no ar.

## Objetivos

- Ter o app em `trilhei-web`, com nome, histórico, verificação e documentos próprios
- Conferir o app novo contra o atual antes de confiar dados a ele
- Levar os dados uma vez só, sem perder nenhum
- Ter TypeScript nas regras e nos formatos antes de o servidor existir
- Usar os mesmos nomes em inglês no código, nos dados e no servidor
- Atender quem lê inglês e quem lê português

## Fora do escopo

| Item | Por que ficou de fora |
| ---- | --------------------- |
| Outra função nova ou mudança de visual | Fora o idioma e a forma de atualizar, qualquer diferença entre os dois apps é um erro |
| Traduzir o conteúdo de estudo | São 665 cartões, e entender a pergunta importa mais que praticar o idioma. Só a interface muda. Questões em inglês podem vir depois, com especificação própria |
| Domínio próprio | Vem quando o Trilhei virar produto (decisão 71) |
| Conta e sincronização | Ficam na [especificação 8](08-account-and-sync.md) |
| Servidor | Fica na [especificação 13](https://github.com/trilhei/trilhei-api/blob/main/docs/specs/13-trilhei-api.md) |
| CloudFront e S3 | O app fica na Vercel até ter domínio próprio (decisão 71) |

## O que acontece com o repositório anterior

Nada se perde. Ele muda de papel em três momentos (decisão 64):

| Momento | `curso_react_yt` e o endereço anterior | `trilhei-web` |
| ------- | ----------------------------------- | ------------- |
| Construção (partes 1 a 3) | No ar, com os dados da pessoa. É a versão em uso | Em um endereço de teste, só com dados de exemplo |
| Troca (parte 4) | No ar, com os dados do dia da troca | No endereço gratuito, com os dados levados por Export e Import |
| Depois (parte 5) | Arquivado: dá para ler, e nada muda | A única versão que evolui |

**Durante a construção, o app anterior só recebe correção** de erro que perde dado ou impede o uso, e a mesma correção entra no novo. Uma função feita nos dois lugares custaria o dobro e atrapalharia a comparação.

**A troca tem só um sentido.** O Trilhei abre os arquivos do app anterior, e o app anterior não abre os do Trilhei, porque os nomes gravados passam para inglês (decisão 70).

## Princípios que mudam

A [constituição](../constitution.md) só muda com aprovação. Estes textos foram aceitos e entram nela com a entrega de cada um (decisão 76):

| Princípio | Antes | Texto aceito |
| --------- | ---- | -------- |
| 4. A pessoa decide | O app só troca de versão com o aceite dela | O app não conclui nem apaga tarefa por conta própria. A versão nova entra sozinha na abertura seguinte, nunca com o app em uso |
| 8. Dois idiomas | O app fala inglês. Conversa, documentos e commits são em português | O app fala inglês e português, e a pessoa escolhe. Os nomes no código, os commits e os nomes de branch são em inglês. Documentos, comentários do código, conversa e descrição do PR são em português (decisão 77) |

O princípio 8 já vale por inteiro, desde a parte 3.

## Quem participa

| Quem | O que faz |
| ---- | --------- |
| Pessoa que usa | Trabalha no app anterior durante a construção e faz a passagem dos dados |
| Pessoa responsável | Aprova cada parte, cria a organização, testa em um celular Android e pede cada merge |
| Agente | Escreve testes, código e documentos dentro do plano aprovado |

## Casos de uso

### UC-01: Conferir o app novo contra o atual

- **Quem:** pessoa responsável
- **Começa quando:** uma parte termina e está no endereço de teste
- **Caminho principal:** 1. Exporta um arquivo do app anterior. 2. Importa no endereço de teste, em uma janela anônima. 3. Passa pelas telas nos dois, lado a lado. 4. Exporta do novo e compara com o primeiro arquivo, já convertido para o formato novo
- **Se der errado:** uma diferença vira um erro registrado com o passo e o que se esperava, e a parte não é aceita
- **Termina quando:** os dados são iguais e nenhuma diferença ficou aberta

### UC-02: Passar os dados para o Trilhei

- **Quem:** pessoa que usa, uma vez em cada aparelho
- **Começa quando:** a parte 4 está no ar
- **Caminho principal:** 1. Termina o foco em andamento. 2. Exporta do app anterior. 3. Abre o Trilhei e importa. 4. Confere a prévia com as quantidades. 5. Confirma com "Import", o único botão do app vazio (decisão 82). 6. Instala o novo
- **Se o arquivo não for aceito:** nada muda no app novo, a mensagem diz o motivo, e o atual continua em uso
- **Se já houver dados no novo:** a pessoa escolhe entre "Merge" e "Replace", como hoje
- **Termina quando:** as quantidades batem e o app novo está instalado

### UC-03: Voltar para a versão anterior

- **Quem:** pessoa responsável
- **Começa quando:** uma versão nova do Trilhei tem um problema grave
- **Caminho principal:** 1. Volta a publicação anterior na hospedagem. 2. Quem abre o app recebe a versão anterior, com os dados do aparelho. 3. A correção entra como uma versão nova
- **Se a versão com problema mudou o formato gravado:** a anterior precisa ler o formato novo. Por isso uma mudança de formato são duas publicações: a primeira aprende a ler, e a segunda passa a gravar
- **Termina quando:** o app abre com todos os dados, e o erro tem um teste

### UC-04: Corrigir um erro grave durante a construção

- **Quem:** agente, a pedido da pessoa responsável
- **Começa quando:** um erro perde dado ou impede o uso do app anterior
- **Caminho principal:** 1. Escreve no app anterior um teste que reproduz o erro. 2. Corrige e publica. 3. Leva o mesmo teste e a mesma correção para o `trilhei-web`, com o link do primeiro PR
- **Se o erro não existe no novo:** só o teste é levado
- **Termina quando:** o teste passa nos dois

### UC-05: Converter uma etapa para TypeScript

- **Quem:** agente
- **Começa quando:** a etapa anterior está na `main`
- **Caminho principal:** 1. Confirma que todos os testes passam. 2. Troca a extensão, escreve os tipos e passa os nomes para inglês, em commits separados. 3. Roda tipos, testes e build. 4. Abre o PR com o tamanho do pacote antes e depois
- **Se um teste quebra:** no teste só mudam nomes, imports e campos gravados. O caso e o resultado esperado continuam iguais, e um resultado diferente é erro da conversão
- **Se aparece um erro antigo:** ele é anotado e vira um PR separado
- **Termina quando:** nenhum arquivo da etapa está em JavaScript, e a quantidade de testes não diminuiu

### UC-06: Trocar o idioma

- **Quem:** pessoa que usa
- **Começa quando:** o app abriu em um idioma que ela não quer
- **Caminho principal:** 1. Abre a engrenagem. 2. Escolhe "English" ou "Português", cada um escrito no próprio idioma. 3. A tela muda na hora
- **Se há um foco rodando:** ele continua, sem perder tempo
- **Termina quando:** a escolha vale também na próxima abertura daquele aparelho

## Entregas

| Parte | O que entra | Dados reais? |
| ----- | ----------- | ------------ |
| 1 | Repositório na organização, com o código atual, a verificação, a `main` protegida e um endereço de teste | Não |
| 2 | TypeScript e nomes em inglês em todo o código e nos dados, da base para a tela | Não |
| 3 | Inglês e português na tela | Não |
| 4 | Nome, endereço gratuito, atualização automática e a passagem dos dados | Sim |
| 5 | Encerramento do repositório anterior | Sim, no app novo |

### Ordem do TypeScript

No fim, o código inteiro está em TypeScript: o app, os testes e a configuração. A conversão vai da base para a tela, e cada etapa usa só tipos que já existem.

| Etapa | O que é convertido | Tamanho em `src/` | Por que nesta posição |
| ----- | ------------------ | ----------------- | --------------------- |
| 1. Base | Configuração do TypeScript, `src/lib/` e `src/hooks/` | 4 arquivos, 116 linhas | Não dependem de nada. Servem para acertar a verificação |
| 2. Formatos e regras | Os arquivos sem React de `tasks`, `metas`, `pomodoro` e `focos`, com `cards/revisao.js`, que `tasks` usa. Depois, os de `cards`, `backup`, `sons`, `tema` e `pwa` | 43 arquivos, 2.646 linhas | Definem os dados que todo o resto usa e que o servidor vai receber |
| 3. Estado | Os providers, os contextos e os hooks de cada área | 16 arquivos, 750 linhas | Ligam as regras à tela |
| 4. Componentes | `src/components/` | 63 arquivos, 3.684 linhas | Recebem os tipos prontos das etapas anteriores |
| 5. Páginas e rotas | `src/pages/`, `router`, `AppProviders` e `main` | 13 arquivos, 1.059 linhas | Juntam tudo |
| 6. Testes e ferramentas | `tests/`, `pwa/plugin.js` e as configurações do Vite, do Playwright e do Tailwind | 117 arquivos de teste | Até aqui eles só trocam nomes, imports e campos, e por isso mostram se o comportamento mudou |
| 7. Camadas | Os 18 imports que furam as camadas: 16 em telas, que passam a usar um hook, e 2 em regras, que deixam de usar o armazenamento | 14 arquivos | Precisa dos tipos prontos, para a mudança ser segura |

- **Por camada:** `tasks` e `metas` usam as regras uma da outra, então converter uma pasta inteira por vez deixaria tipos faltando. Pelas camadas, só `DesfazerProvider` usa algo de uma etapa posterior.
- **Campos gravados depois das telas:** os nomes gravados no aparelho e no arquivo mudam em um PR só, entre as etapas 5 e 6. Uma tela sem tipos leria um campo renomeado como `undefined` e não mostraria nada, sem erro. Até lá, o arquivo exportado é igual ao do app anterior.
- **Tamanho do PR:** cada etapa tem um ou mais PRs. A 2 é dividida nos dois grupos da tabela, e a 4 e a 6, por área.
- **Só tipos e nomes, nas etapas 1 a 6:** o PR não muda regra nem visual. O commit dos tipos vem antes do commit dos nomes, para cada um ser revisado sozinho. Um erro achado no caminho vira um PR separado, com teste.
- **Durante a passagem:** JavaScript e TypeScript convivem, e os dois passam pelos mesmos testes.
- **O que continua em JavaScript:** `public/theme.js` e `pwa/sw.js`, que chegam ao navegador sem compilação, e `postcss.config.js`, que pediria mais uma biblioteca.

### Nomes e formato em inglês

- **De onde vêm:** do [glossário](14-engineering-rules.md#glossário). `meta` vira `goal` no código, no aparelho, no arquivo e no servidor
- **Arquivo do Trilhei:** identificador `trilhei` e `version: 2`. O antigo, `gerenciador-de-tarefas` com `versao: 1`, abre para sempre
- **Um conversor só:** ele recebe o arquivo antigo e devolve o novo, e fica em `backup`. O resto do código não conhece os nomes antigos
- **Como é provado:** antes da etapa 2, o app anterior gera arquivos de exemplo com todos os tipos de dado. Eles ficam em `tests/fixtures/` e nunca são editados
- **Endereços:** `/resumo` vira `/summary`, e `/sobre` vira `/about`
- **Cartões da pessoa:** o arquivo de cartões passa a usar nomes em inglês, e os dois formatos aceitos hoje continuam aceitos
- **Ids que já existem não mudam:** nem os de tarefa, nem os de cartão, assunto e trilha. Mudar um deles separaria o cartão do progresso

### Dois idiomas

- **Como o app escolhe:** português se o idioma do aparelho começa com `pt`, e inglês nos outros casos. A escolha no menu vale mais que o aparelho
- **Onde ficam os textos:** uma pasta por idioma, com um arquivo por área e as mesmas chaves e tipos. Uma tradução que falta quebra a verificação de tipos
- **Sem biblioteca nova:** o navegador já formata as datas com `Intl`. O plural é do app: o singular só vale para 1, nos dois idiomas, porque o `Intl` escreveria "0 tarefa"
- **Datas em português sem ponto:** "Qua, 23 de dez", no lugar de "qua., 23 de dez."
- **O que muda junto:** botões, avisos, mensagens de erro, textos para leitor de tela, títulos das trilhas do app, datas e o idioma da página
- **O que não muda:** o conteúdo de estudo fica em português nos dois idiomas da interface. Isso inclui perguntas, alternativas, frases do verdadeiro ou falso, flashcards, motivos das respostas e explicações de assuntos e temas. O que a pessoa escreveu também fica como está
- **O que o app escreve nos dados:** "Review: " no título de uma tarefa de revisão e o nome da trilha na meta que a segue ficam no idioma do momento em que foram criados
- **Nomes em inglês no código não traduzem conteúdo:** muda o nome do campo, como `pergunta` para `question`, e nunca o texto dentro dele

## Arquitetura do app

Cada camada importa só as de baixo. Uma regra não sabe que existe React, e uma tela não sabe onde o dado é guardado.

| Camada | Onde | Pode importar | Não pode |
| ------ | ---- | ------------- | -------- |
| Página | `src/pages/`, `router` | Componentes, estado e regras | Armazenamento |
| Componente | `src/components/` | Outros componentes, estado e regras | Armazenamento e página |
| Estado | Providers, contextos e hooks de cada área | Regras, armazenamento e base | Página. Componente, só o `UndoProvider` |
| Armazenamento e navegador | `storage` de cada área, e os arquivos que falam com o navegador: `alerts.ts`, `player.ts`, `importEvent.ts` e `update.ts` | Regras e base | React |
| Regra | Os outros arquivos de cada área | Outras regras e base | React, armazenamento, navegador e rede. A hora chega por parâmetro |
| Base | `src/lib/`, `src/hooks/` | Só a própria base | Qualquer área |

- **Conferido por teste:** um teste lê os imports e recusa os proibidos. Ele começa com a lista dos 18 casos encontrados, que só pode diminuir e termina vazia na etapa 7, fora o `UndoProvider`
- **Áreas:** `tasks`, `goals`, `focuses`, `pomodoro`, `cards`, `sounds`, `theme`, `backup` e `language`. Uma área nova pede decisão registrada
- **Sem preparar o que não existe:** nenhuma camada de rede entra antes da [especificação 8](08-account-and-sync.md)
- **Chaves do aparelho:** em inglês, com o formato novo. O endereço é novo, então não há chave antiga para converter. Depois da parte 4, mudar uma delas pede especificação

## Requisitos de qualidade

| Qualidade | Limite | Como conferir |
| --------- | ------ | ------------- |
| Peso | Pacote principal de até 180 KB comprimidos. Conta o que o navegador baixa para abrir a lista de tarefas, sem os textos: os arquivos JavaScript citados no `index.html` do build, no tamanho `gzip` que o Vite mostra. Só o idioma em uso é carregado, e o outro fica guardado para uso sem internet | Build na verificação |
| Idioma | As duas versões cabem na tela a partir de 320 px | Testes de navegador nos dois idiomas |
| Uso sem internet | O app abre e grava depois da primeira visita | Teste de navegador |
| Acessibilidade | Contraste de 4,5 para 1, botão de 40 px, tudo pelo teclado e a partir de 320 px | `visual.spec.ts` e teste por papel e nome |
| Privacidade | Nenhuma requisição para outro endereço | Teste de navegador e CSP |
| Segurança | Os mesmos cabeçalhos de hoje, ou mais fechados | Teste do `vercel.json` |
| Navegadores | Chrome, Edge e Safari, na versão atual e na anterior, em computador e celular | Playwright nos três, e um Android de verdade antes da parte 4. Não há iPhone para testar: o primeiro convidado com um confere a instalação e o uso sem internet, e até lá isso é dito como não testado |

## Premissas e dúvidas

| Premissa / decisão | Escolha | Razão | Confirmado? |
| ------------------ | ------- | ----- | ----------- |
| Repositório anterior | Fica no ar durante a construção | Serve de cópia de segurança e de comparação | s |
| Dono dos repositórios | Uma organização, com os dois públicos | Decisão 58 | s |
| TypeScript | Estrito, em todo o código e em etapas, começando pela base | Decisão 62 | s |
| Ponto de partida | O código atual, com o histórico de commits | Traz os 993 testes e os 187 de navegador, que mostram se algo mudou | s |
| Autoria no histórico novo | Só o e-mail privado do GitHub | O repositório nasce público | s |
| Funções novas durante a construção | Esperam a parte 4, fora os dois idiomas e a atualização automática | Mantém os dois apps comparáveis | s |
| Ordem | TypeScript, depois a tradução, depois a troca de endereço | Um erro da conversão aparece sem afetar os dados em uso, e os textos saem das telas já com tipos | s |
| Endereço | Gratuito, na Vercel. O domínio próprio, `trilhei.app.br`, só quando virar produto | Decisão 71. Um `vercel.app` [não vai para o CloudFront](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/CNAMEs.html), então o app muda de endereço mais uma vez. Até lá os dados já sincronizam | s |
| Nomes no código e no formato gravado | Inglês, trocados junto com o TypeScript | Decisão 70 | s |
| Arquivo do app antigo | Aceito para sempre | Decisão 70 | s |
| Idiomas | Inglês e português, pelo aparelho e com troca no menu | Decisão 69 | s |
| Atualização | A versão nova entra na abertura seguinte | Decisão 72 | s |
| Nome do endereço gratuito | `trilhei.vercel.app` | Não respondia em 30/12/2026, e só fica garantido ao criar o projeto. Se não estiver livre, a pessoa escolhe outro | s |
| Tempo de convivência depois da troca | 30 dias de uso sem problema | Cobre um ciclo de metas e de revisões longas | s |
| Repositório anterior depois de arquivado | Público ou privado, decidido na parte 5 | Só faz diferença quando ele deixar de ser usado | s |
| Ícone e cores | Os de hoje, com o nome novo | O pedido foi trocar o nome | s |
| Nome curto no celular | "Trilhei" | Cabe embaixo do ícone | s |
| Nome do arquivo exportado | `trilhei-AAAA-MM-DD.json` | Separa os arquivos dos dois apps | s |
| Ferramenta de formatação | Prettier, escolhido no [plano da parte 2](../plans/typescript-and-english-names.md) | Entra no mesmo PR da configuração, para o código mudar de forma uma vez só | s |

Tudo o que está nesta tabela foi aceito em 30/12/2026 (decisão 76).

## Histórias de usuário

### P1: O mesmo app, em um repositório novo

**História**: Como pessoa responsável pelo projeto, quero o app em um repositório próprio e protegido para evoluir sem arriscar a versão em uso.

**Critérios de aceite**:

1. O sistema DEVE ter em `trilhei-web` o mesmo código e os mesmos testes do repositório anterior, com todos passando
2. O sistema DEVE mostrar no histórico só autoria com o e-mail privado do GitHub
3. QUANDO um PR é aberto, o sistema DEVE rodar lint, testes, build e navegador
4. SE um dos jobs falha, ENTÃO o sistema DEVE impedir o merge na `main`
5. O sistema DEVE recusar push direto e push forçado na `main`
6. SE um segredo aparece em um commit, ENTÃO o sistema DEVE recusar o push
7. ENQUANTO o endereço é de teste, o sistema DEVE pedir aos buscadores que não o listem
8. ENQUANTO o endereço é de teste, o sistema DEVE avisar em todas as telas que os dados de lá podem ser apagados

**Teste independente**: um PR com um teste quebrado de propósito não pode ser mesclado, e o app anterior continua abrindo com os dados.

### P1: Tipos nas regras e nos dados

**História**: Como pessoa que mantém o app, quero que um formato errado apareça no editor para não descobrir o erro com os dados da pessoa.

**Critérios de aceite**:

1. QUANDO um PR é aberto, o sistema DEVE conferir os tipos com `tsc --noEmit`
2. O sistema DEVE usar o modo estrito, e cada `any` DEVE ter o motivo escrito ao lado
3. QUANDO um dado é lido do aparelho ou de um arquivo, o sistema DEVE continuar passando pelas funções `normalize`
4. QUANDO uma etapa é convertida, o sistema DEVE passar nos mesmos casos de teste, com os mesmos resultados esperados
5. O sistema DEVE manter o pacote principal com no máximo 180 KB comprimidos, medidos como em [Requisitos de qualidade](#requisitos-de-qualidade)
6. QUANDO a etapa 6 termina, o sistema DEVE recusar arquivo JavaScript novo fora das três exceções da [ordem](#ordem-do-typescript)
7. QUANDO um arquivo de exemplo do app antigo é convertido, o sistema DEVE manter todos os itens, ids, datas e textos
8. QUANDO a parte 2 termina, o sistema DEVE ter nomes antigos só no conversor, nas mensagens e nos arquivos de exemplo

**Teste independente**: trocar o tipo de um campo de tarefa em uma cópia faz a verificação falhar.

### P1: Camadas limpas

**História**: Como pessoa que mantém o app, quero que cada camada tenha um papel para mudar a origem dos dados sem mexer nas telas.

**Critérios de aceite**:

1. SE um arquivo importa uma camada proibida, ENTÃO o sistema DEVE falhar na verificação, com o nome dos dois arquivos
2. O sistema DEVE aceitar só as exceções da lista, e um PR DEVE apenas diminuí-la
3. QUANDO a etapa 7 termina, o sistema DEVE ter a lista de exceções vazia, fora o `UndoProvider`
4. QUANDO a etapa 7 termina, o sistema DEVE passar nos mesmos testes de navegador

**Teste independente**: em uma cópia, importar `storage` em um componente faz a verificação falhar.

### P1: O app no meu idioma

**História**: Como pessoa convidada, quero usar o app em português, enquanto outra pessoa o usa em inglês para praticar.

**Critérios de aceite**:

1. QUANDO o app abre pela primeira vez em um aparelho em português, o sistema DEVE mostrar os textos em português, e em inglês nos outros idiomas
2. QUANDO a pessoa troca o idioma, o sistema DEVE mudar a tela sem recarregar e guardar a escolha no aparelho
3. SE falta uma tradução, ENTÃO o sistema DEVE falhar na verificação, com o nome do texto
4. QUANDO o idioma muda, o sistema DEVE mudar também datas, plurais, textos para leitor de tela e o atributo `lang` da página
5. QUANDO a interface está em inglês, o sistema DEVE continuar mostrando em português todo o conteúdo de estudo, marcado com esse idioma para o leitor de tela
6. O sistema DEVE manter os textos da pessoa como ela os escreveu
7. QUANDO a pessoa troca o idioma sem internet, o sistema DEVE mostrar a tela no idioma escolhido

**Teste independente**: os testes de navegador das telas principais passam nos dois idiomas.

### P1: Versão nova sem interromper

**História**: Como pessoa que usa o app todo dia, quero a versão nova sem precisar aceitar nem perder o que estou fazendo.

**Critérios de aceite**:

1. QUANDO há versão nova, o sistema DEVE baixá-la sem mostrar aviso
2. QUANDO a pessoa abre o app depois do download, o sistema DEVE abrir a versão nova, com os mesmos dados
3. ENQUANTO o app está aberto em alguma aba, o sistema DEVE manter a versão em uso nela
4. SE o download falha, ENTÃO o sistema DEVE continuar na versão atual e tentar na abertura seguinte

**Teste independente**: com um foco rodando, publicar uma versão nova não muda a tela. Depois de fechar e abrir, a versão é a nova.

### P1: Nome, endereço e dados

**História**: Como pessoa que usa o app todo dia, quero passar para o Trilhei e encontrar tudo lá.

**Critérios de aceite**:

1. O sistema DEVE mostrar "Trilhei" no título, no app instalado e nas mensagens, sem "Task Manager" em nenhuma tela
2. QUANDO um arquivo exportado pelo app anterior é importado, o sistema DEVE aceitá-lo, mesmo com o identificador antigo, `gerenciador-de-tarefas`
3. QUANDO a importação termina, o sistema DEVE ter as mesmas tarefas, focos, metas, cartões, revisões, respostas e preferências
4. SE o arquivo é recusado, ENTÃO o sistema DEVE manter o que havia antes e dizer o motivo
5. O sistema DEVE manter o app anterior no ar, sem mudança, até o fim da convivência
6. QUANDO o Trilhei publica uma mudança de formato, a versão anterior do Trilhei DEVE conseguir ler o que a nova grava
7. QUANDO o app é aberto pela primeira vez no endereço novo, sem dados, o sistema DEVE mostrar como trazer os dados do app antigo
8. SE falta espaço para uma parte do arquivo, ENTÃO o sistema DEVE dizer o que entrou e o que ficou de fora, e aceitar o mesmo arquivo de novo
9. QUANDO a pessoa importa ou começa a usar o app, o sistema DEVE deixar de mostrar esse aviso

**Teste independente**: exportar do app anterior, importar no novo e exportar de novo gera o mesmo conteúdo do arquivo antigo convertido, fora a data da exportação.

### P2: Encerrar o repositório anterior

**História**: Como pessoa responsável pelo projeto, quero uma versão só para manter, sem perder a história de como ela começou.

**Critérios de aceite**:

1. QUANDO a convivência termina sem problema em aberto, o sistema DEVE ter um aviso no README antigo com o link do novo
2. O sistema DEVE deixar o repositório antigo arquivado, sem apagá-lo
3. QUANDO a pessoa abre o endereço antigo, o sistema DEVE mostrar o app com os dados daquele endereço e o caminho para o novo

**Teste independente**: abrir o endereço antigo em um aparelho que não fez a passagem ainda permite exportar.

## Como os dois apps são comparados

| O que | Como |
| ----- | ---- |
| Comportamento | Os mesmos testes, unitários e de navegador, passam nos dois |
| Dados | O mesmo arquivo é importado nos dois, e o antigo convertido é igual ao novo |
| Tela | Conferência lado a lado, em tamanho de celular e de computador |
| Peso | Tamanho do pacote principal, medido no build |

## Casos de borda

- O tema de cores, o idioma, o ruído escolhido e o timer em andamento [ficam fora da cópia](../architecture.md#dados-no-localstorage). A pessoa escolhe tema e ruído de novo e faz a passagem sem foco em andamento
- QUANDO a pessoa usa o app em dois aparelhos, o sistema DEVE exigir a passagem em cada um, porque os dados ainda não sincronizam
- SE o app fica aberto por dias, ENTÃO o sistema DEVE continuar na versão em uso até ele ser fechado. Se o servidor não a aceitar mais, vale a regra de [versão antiga](08-account-and-sync.md#versão-antiga-do-app)
- ENQUANTO a pessoa continua usando o endereço antigo depois da passagem, o sistema DEVE permitir importar de novo com "Merge"
- O app instalado no celular aponta para o endereço antigo. A pessoa instala o novo e remove o antigo só depois de conferir os dados
- SE o arquivo exportado passa de 5 MB, ENTÃO o sistema DEVE recusá-lo com o motivo, como hoje, e isso DEVE ser resolvido antes da troca

## Varredura do que costuma ficar implícito

| Dimensão | Resposta |
| -------- | -------- |
| Validação da entrada | `normalize` em toda leitura (WEB-02.3, WEB-03.2) |
| Falha no meio | Arquivo recusado não muda nada (WEB-03.4), e falta de espaço diz o que entrou (WEB-03.8) |
| Repetir a mesma ação | Importar o mesmo arquivo com "Merge" não repete nada, como hoje |
| Acesso e limites | Não se aplica: não há conta nem servidor |
| Duas abas | As travas de hoje continuam, com os mesmos testes |
| Ciclo de vida dos dados | Os prazos de hoje continuam. O app antigo guarda os dados dele até a pessoa apagar |
| Registros e medição | Não se aplica: o app não mede uso |
| Serviço de fora | Só a hospedagem. Sem ela, o app instalado continua abrindo |
| Mudança de estado | Os três momentos de cada repositório estão na tabela do começo |
| Dados pessoais | Ficam no aparelho. O arquivo da passagem é da pessoa e não vai para o repositório |

## Riscos

| Risco | O que reduz |
| ----- | ----------- |
| Dado perdido na passagem | App antigo no ar, arquivo guardado e comparação dos dois |
| Um problema grave depois da troca, sem volta para o app antigo | Volta à versão anterior na hospedagem, e formato novo sempre lido antes de ser gravado |
| Nome e tipo trocados na mesma etapa escondem um erro | Commits separados, e testes com os mesmos resultados esperados |
| Os dois apps se afastam | Sem função nova, e correção levada para os dois |
| A conversão muda uma regra | Os casos de teste e os resultados esperados não mudam |
| A construção não termina e os dois ficam pela metade | Cada etapa vai para a `main` pronta, e o app anterior serve enquanto isso |

## Rastreio dos requisitos

| Requisito | História | Parte | Situação |
| --------- | -------- | ----- | -------- |
| WEB-01 | P1: O mesmo app, em um repositório novo | 1 | Na `main`. Falta conferir o endereço de teste |
| WEB-02 | P1: Tipos nas regras e nos dados | 2 | Na `main` |
| WEB-03 | P1: Nome, endereço e dados | 4 | Critérios 2 a 4 e 6 a 9 na `main`. Faltam o nome e a troca |
| WEB-04 | P2: Encerrar o repositório anterior | 5 | Pendente |
| WEB-05 | P1: Camadas limpas | 2 | Na `main` |
| WEB-06 | P1: O app no meu idioma | 3 | Na `main` |
| WEB-07 | P1: Versão nova sem interromper | 4 | Na `main`. Falta ver em um Android de verdade (P-04) |

## Critérios de sucesso

- Os dados depois da passagem são iguais aos de antes
- 30 dias de uso no endereço novo sem perder dado
- A lista de exceções das camadas vazia, fora o `UndoProvider`
- Todo o código em TypeScript, fora as três exceções, sem teste apagado nem afrouxado
