# Trilhei Web: o app no repositório novo

**Situação:** rascunho
**Aprovação:** pendente. Já foram escolhidos o nome (decisão 57), os repositórios (58), o TypeScript (62), a verificação automática (63) e a convivência com o app atual (64). As regras de trabalho e de código estão na [especificação 14](14-engineering-rules.md)

## Problema

O app cresceu em um repositório de curso, com nome e endereço provisórios. Trocar tudo no lugar, com dados em uso, deixaria a pessoa sem uma versão boa para voltar se algo desse errado.

**Menor versão que resolve:** um repositório novo com o mesmo app, construído em passos, enquanto o atual continua no ar.

## Objetivos

- Ter o app em `trilhei-web`, com nome, histórico, verificação e documentos próprios
- Conferir o app novo contra o atual antes de confiar dados a ele
- Levar os dados uma vez só, sem perder nenhum
- Ter TypeScript nas regras e nos formatos antes de o servidor existir

## Fora do escopo

| Item | Por que ficou de fora |
| ---- | --------------------- |
| Função nova ou mudança de visual | Com o mesmo comportamento, qualquer diferença entre os dois apps é um erro |
| Conta e sincronização | Ficam na [especificação 8](08-account-and-sync.md) |
| Servidor | Fica na [especificação 13](13-trilhei-api.md) |
| CloudFront e S3 | Vêm depois do servidor na AWS (decisão 60) |

## O que acontece com o repositório atual

Nada se perde. Ele muda de papel em três momentos (decisão 64):

| Momento | `curso_react_yt` e o endereço atual | `trilhei-web` |
| ------- | ----------------------------------- | ------------- |
| Construção (partes 1 e 2) | No ar, com os dados da pessoa. É a versão em uso | Em um endereço de teste, só com dados de exemplo |
| Troca (parte 3) | No ar, como cópia de segurança | No endereço definitivo, com os dados levados por Export e Import |
| Depois (parte 4) | Arquivado: dá para ler, e nada muda | A única versão que evolui |

**Durante a construção, o app atual só recebe correção** de erro que perde dado ou impede o uso, e a mesma correção entra no novo. Uma função feita nos dois lugares custaria o dobro e atrapalharia a comparação.

## Quem participa

| Quem | O que faz |
| ---- | --------- |
| Pessoa que usa | Trabalha no app atual durante a construção e faz a passagem dos dados |
| Pessoa responsável | Aprova cada parte, cria a organização, compra o domínio e pede cada merge |
| Agente | Escreve testes, código e documentos dentro do plano aprovado |

## Casos de uso

### UC-01: Conferir o app novo contra o atual

- **Quem:** pessoa responsável
- **Começa quando:** uma parte termina e está no endereço de teste
- **Caminho principal:** 1. Exporta um arquivo do app atual. 2. Importa no endereço de teste, em uma janela anônima. 3. Passa pelas telas nos dois, lado a lado. 4. Exporta do novo e compara os arquivos
- **Se der errado:** uma diferença vira um erro registrado com o passo e o que se esperava, e a parte não é aceita
- **Termina quando:** os arquivos são iguais e nenhuma diferença ficou aberta

### UC-02: Passar os dados para o endereço definitivo

- **Quem:** pessoa que usa, uma vez em cada aparelho
- **Começa quando:** a parte 3 está no ar
- **Caminho principal:** 1. Termina o foco em andamento. 2. Exporta do app atual. 3. Abre o Trilhei e importa. 4. Confere a prévia com as quantidades. 5. Confirma com "Replace", porque o app está vazio. 6. Instala o novo
- **Se o arquivo não for aceito:** nada muda no app novo, a mensagem diz o motivo, e o atual continua em uso
- **Se já houver dados no novo:** a pessoa escolhe entre "Merge" e "Replace", como hoje
- **Termina quando:** as quantidades batem e o app novo está instalado

### UC-03: Voltar para o app antigo

- **Quem:** pessoa que usa
- **Começa quando:** um problema grave aparece durante a convivência
- **Caminho principal:** 1. Exporta do Trilhei. 2. Importa no app antigo com "Merge", que só acrescenta o que falta, ou com "Replace", que deixa a lista igual à do Trilhei. 3. Segue no antigo até a correção
- **Termina quando:** o que foi feito no Trilhei aparece no app antigo

### UC-04: Corrigir um erro grave durante a construção

- **Quem:** agente, a pedido da pessoa responsável
- **Começa quando:** um erro perde dado ou impede o uso do app atual
- **Caminho principal:** 1. Escreve no app atual um teste que reproduz o erro. 2. Corrige e publica. 3. Leva o mesmo teste e a mesma correção para o `trilhei-web`, com o link do primeiro PR
- **Se o erro não existe no novo:** só o teste é levado
- **Termina quando:** o teste passa nos dois

### UC-05: Converter uma etapa para TypeScript

- **Quem:** agente
- **Começa quando:** a etapa anterior está na `main`
- **Caminho principal:** 1. Confirma que todos os testes passam. 2. Troca a extensão e escreve os tipos. 3. Roda tipos, testes e build. 4. Abre o PR com o tamanho do pacote antes e depois
- **Se um teste quebra:** a conversão está errada e é corrigida. O teste não muda
- **Se aparece um erro antigo:** ele é anotado e vira um PR separado
- **Termina quando:** nenhum arquivo da etapa está em JavaScript, e os testes são os mesmos

## Entregas

| Parte | O que entra | Dados reais? |
| ----- | ----------- | ------------ |
| 1 | Repositório na organização, com o código atual, a verificação, a `main` protegida e um endereço de teste | Não |
| 2 | TypeScript em todo o código, da base para a tela | Não |
| 3 | Nome, ícone e endereço definitivos, e a passagem dos dados | Sim |
| 4 | Encerramento do repositório atual | Sim, no app novo |

### Ordem do TypeScript

No fim, o código inteiro está em TypeScript: o app, os testes e a configuração. A conversão vai da base para a tela, e cada etapa usa só tipos que já existem.

| Etapa | O que é convertido | Tamanho em `src/` | Por que nesta posição |
| ----- | ------------------ | ----------------- | --------------------- |
| 1. Base | Configuração do TypeScript, `src/lib/` e `src/hooks/` | 4 arquivos, 116 linhas | Não dependem de nada. Servem para acertar a verificação |
| 2. Formatos e regras | Os arquivos sem React de `tasks`, `metas`, `pomodoro` e `focos`, com `cards/revisao.js`, que `tasks` usa. Depois, os de `cards`, `backup`, `sons`, `tema` e `pwa` | 43 arquivos, 2.646 linhas | Definem os dados que todo o resto usa e que o servidor vai receber |
| 3. Estado | Os providers, os contextos e os hooks de cada área | 16 arquivos, 750 linhas | Ligam as regras à tela |
| 4. Componentes | `src/components/` | 63 arquivos, 3.684 linhas | Recebem os tipos prontos das etapas anteriores |
| 5. Páginas e rotas | `src/pages/`, `router`, `AppProviders` e `main` | 13 arquivos, 1.059 linhas | Juntam tudo |
| 6. Testes e ferramentas | `tests/`, `pwa/plugin.js` e as configurações do Vite, do Playwright e do Tailwind | 117 arquivos de teste | Até aqui eles ficam iguais, e por isso provam que o app não mudou |
| 7. Camadas | Os 15 imports que furam as camadas: 13 em telas, que passam a usar um hook, e 2 em regras, que ficam sem o armazenamento | 11 arquivos | Precisa dos tipos prontos, para a mudança ser segura |

- **Por camada:** `tasks` e `metas` usam as regras uma da outra, então converter uma pasta inteira por vez deixaria tipos faltando. Pelas camadas, só `DesfazerProvider` usa algo de uma etapa posterior.
- **Tamanho do PR:** cada etapa tem um ou mais PRs. A 2 é dividida nos dois grupos da tabela, e a 4 e a 6, por área.
- **Só a conversão, nas etapas 1 a 6:** o PR não muda regra, nome nem visual. Um erro achado no caminho vira um PR separado, com teste.
- **Durante a passagem:** JavaScript e TypeScript convivem, e os dois passam pelos mesmos testes.
- **O que continua em JavaScript:** `public/tema.js` e `pwa/sw.js`, que chegam ao navegador sem compilação, e `postcss.config.js`, que pediria mais uma biblioteca.

## Arquitetura do app

Cada camada importa só as de baixo. Uma regra não sabe que existe React, e uma tela não sabe onde o dado é guardado.

| Camada | Onde | Pode importar | Não pode |
| ------ | ---- | ------------- | -------- |
| Página | `src/pages/`, `router` | Componentes, estado e regras | Armazenamento |
| Componente | `src/components/` | Outros componentes, estado e regras | Armazenamento e página |
| Estado | Providers, contextos e hooks de cada área | Regras, armazenamento e base | Página. Componente, só o `DesfazerProvider` |
| Armazenamento e navegador | `storage` de cada área, e os arquivos que falam com o navegador: `alertas.js`, `tocador.js` e `aviso.js` | Regras e base | React |
| Regra | Os outros arquivos de cada área | Outras regras e base | React, armazenamento, navegador e rede. A hora chega por parâmetro |
| Base | `src/lib/`, `src/hooks/` | Só a própria base | Qualquer área |

- **Conferido por teste:** um teste lê os imports e recusa os proibidos. Ele começa com a lista dos 15 casos atuais, que só pode diminuir e termina vazia na etapa 7
- **Áreas:** `tasks`, `metas`, `focos`, `pomodoro`, `cards`, `sons`, `tema` e `backup`. Uma área nova pede decisão registrada
- **Sem preparar o que não existe:** nenhuma camada de rede entra antes da [especificação 8](08-account-and-sync.md)
- **Chaves do aparelho:** as mesmas de hoje, com os mesmos formatos. Mudar uma delas pede especificação

## Requisitos de qualidade

| Qualidade | Limite | Como conferir |
| --------- | ------ | ------------- |
| Peso | Pacote principal de até 180 KB comprimidos. Hoje são 174,81 KB | Build na verificação |
| Uso sem internet | O app abre e grava depois da primeira visita | Teste de navegador |
| Acessibilidade | Contraste de 4,5 para 1, botão de 40 px, tudo pelo teclado e a partir de 320 px | `visual.spec.js` e teste por papel e nome |
| Privacidade | Nenhuma requisição para outro endereço | Teste de navegador e CSP |
| Segurança | Os mesmos cabeçalhos de hoje, ou mais fechados | Teste do `vercel.json` |
| Navegadores | Chrome, Edge e Safari, na versão atual e na anterior, em computador e celular | Playwright, e um iPhone de verdade antes da parte 3 |

## Premissas e dúvidas

| Premissa / decisão | Escolha | Razão | Confirmado? |
| ------------------ | ------- | ----- | ----------- |
| Repositório atual | Fica no ar durante a construção | Serve de cópia de segurança e de comparação | s |
| Dono dos repositórios | Uma organização, com os dois públicos | Decisão 58 | s |
| TypeScript | Estrito, em todo o código e em etapas, começando pela base | Decisão 62 | s |
| Ponto de partida | O código atual, com o histórico de commits | Traz os 993 testes e os 187 de navegador, que mostram se algo mudou | s |
| Autoria no histórico novo | Só o e-mail privado do GitHub | O repositório nasce público | s |
| Funções novas durante a construção | Esperam a parte 3 | Mantém os dois apps comparáveis | s |
| TypeScript antes da troca de endereço | Sim | Um erro da conversão aparece sem afetar os dados em uso | n |
| Endereço definitivo | Domínio próprio | Os dados ficam presos ao endereço, e um `vercel.app` [não vai para o CloudFront](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/CNAMEs.html). Assim eles são levados uma vez só | n |
| Tempo de convivência depois da troca | 30 dias de uso sem problema | Cobre um ciclo de metas e de revisões longas | n |
| Repositório atual depois de arquivado | Público ou privado, decidido na parte 4 | Só faz diferença quando ele deixar de ser usado | n |
| Nomes no código durante a conversão | Continuam em português | Trocar nome e tipo no mesmo PR esconde erro | n |
| Ícone e cores | Os de hoje, com o nome novo | O pedido foi trocar o nome | n |
| Nome curto no celular | "Trilhei" | Cabe embaixo do ícone | n |
| Nome do arquivo exportado | `trilhei-AAAA-MM-DD.json` | Separa os arquivos dos dois apps | n |
| Identificador dentro do arquivo | Continua `gerenciador-de-tarefas` até o fim da convivência | O app antigo recusa outro valor, e a volta deixaria de funcionar | n |
| Ferramenta de formatação | Escolhida no começo da parte 2 | Entra no mesmo PR da configuração, para o código mudar de forma uma vez só | n |

As linhas com `n` são perguntadas uma por vez antes da aprovação.

## Histórias de usuário

### P1: O mesmo app, em um repositório novo

**História**: Como pessoa responsável pelo projeto, quero o app em um repositório próprio e protegido para evoluir sem arriscar a versão em uso.

**Critérios de aceite**:

1. O sistema DEVE ter em `trilhei-web` o mesmo código e os mesmos testes do repositório atual, com todos passando
2. O sistema DEVE mostrar no histórico só autoria com o e-mail privado do GitHub
3. QUANDO um PR é aberto o sistema DEVE rodar lint, testes, build e navegador
4. SE um dos jobs falha o sistema DEVE impedir o merge na `main`
5. O sistema DEVE recusar push direto e push forçado na `main`
6. SE um segredo aparece em um commit o sistema DEVE recusar o push
7. ENQUANTO o endereço é de teste o sistema DEVE pedir aos buscadores que não o listem

**Teste independente**: um PR com um teste quebrado de propósito não pode ser mesclado, e o app atual continua abrindo com os dados.

### P1: Tipos nas regras e nos dados

**História**: Como pessoa que mantém o app, quero que um formato errado apareça no editor para não descobrir o erro com os dados da pessoa.

**Critérios de aceite**:

1. QUANDO um PR é aberto o sistema DEVE conferir os tipos com `tsc --noEmit`
2. O sistema DEVE usar o modo estrito, e cada `any` DEVE ter o motivo escrito ao lado
3. QUANDO um dado é lido do aparelho ou de um arquivo o sistema DEVE continuar passando pelas funções `normalizar`
4. QUANDO uma etapa é convertida o sistema DEVE passar nos mesmos testes, sem mudar o que eles conferem
5. O sistema DEVE manter o pacote principal com no máximo 180 KB comprimidos
6. QUANDO a etapa 6 termina o sistema DEVE recusar arquivo JavaScript novo fora das três exceções da [ordem](#ordem-do-typescript)

**Teste independente**: trocar o tipo de um campo de tarefa em uma cópia faz a verificação falhar.

### P1: Camadas limpas

**História**: Como pessoa que mantém o app, quero que cada camada tenha um papel para mudar a origem dos dados sem mexer nas telas.

**Critérios de aceite**:

1. SE um arquivo importa uma camada proibida o sistema DEVE falhar na verificação, com o nome dos dois arquivos
2. O sistema DEVE aceitar só as exceções da lista, e um PR DEVE apenas diminuí-la
3. QUANDO a etapa 7 termina o sistema DEVE ter a lista de exceções vazia, fora o `DesfazerProvider`
4. QUANDO a etapa 7 termina o sistema DEVE passar nos mesmos testes de navegador

**Teste independente**: em uma cópia, importar `storage` em um componente faz a verificação falhar.

### P1: Nome, endereço e dados

**História**: Como pessoa que usa o app todo dia, quero passar para o Trilhei uma vez só e encontrar tudo lá.

**Critérios de aceite**:

1. O sistema DEVE mostrar "Trilhei" no título, no app instalado e nas mensagens, sem "Task Manager" em nenhuma tela
2. QUANDO um arquivo exportado pelo app atual é importado o sistema DEVE aceitá-lo, mesmo com o identificador antigo, `gerenciador-de-tarefas`
3. QUANDO a importação termina o sistema DEVE ter as mesmas tarefas, focos, metas, cartões, revisões, respostas e preferências
4. SE o arquivo é recusado o sistema DEVE manter o que havia antes e dizer o motivo
5. O sistema DEVE manter o app atual no ar, sem mudança, até o fim da convivência
6. QUANDO um arquivo exportado pelo Trilhei é importado no app atual o sistema DEVE aceitá-lo, durante toda a convivência
7. QUANDO o app é aberto pela primeira vez no endereço novo, sem dados, o sistema DEVE mostrar como trazer os dados do app antigo
8. SE falta espaço para uma parte do arquivo o sistema DEVE dizer o que entrou e o que ficou de fora, e aceitar o mesmo arquivo de novo
9. QUANDO a pessoa importa ou começa a usar o app o sistema DEVE deixar de mostrar esse aviso

**Teste independente**: exportar do app atual, importar no novo e exportar de novo gera um arquivo igual, fora a data da exportação.

### P2: Encerrar o repositório atual

**História**: Como pessoa responsável pelo projeto, quero uma versão só para manter, sem perder a história de como ela começou.

**Critérios de aceite**:

1. QUANDO a convivência termina sem problema em aberto o sistema DEVE ter um aviso no README antigo com o link do novo
2. O sistema DEVE deixar o repositório antigo arquivado, sem apagá-lo
3. SE a pessoa abre o endereço antigo o sistema DEVE mostrar o app com os dados daquele endereço e o caminho para o novo

**Teste independente**: abrir o endereço antigo em um aparelho que não fez a passagem ainda permite exportar.

## Como os dois apps são comparados

| O que | Como |
| ----- | ---- |
| Comportamento | Os mesmos testes, unitários e de navegador, passam nos dois |
| Dados | O mesmo arquivo é importado nos dois, e os arquivos exportados saem iguais |
| Tela | Conferência lado a lado, em tamanho de celular e de computador |
| Peso | Tamanho do pacote principal, medido no build |

## Casos de borda

- O tema de cores, o ruído escolhido e o timer em andamento [ficam fora da cópia](../architecture.md#dados-no-localstorage). A pessoa escolhe tema e ruído de novo e faz a passagem sem foco em andamento
- SE a pessoa usa o app em dois aparelhos o sistema DEVE exigir a passagem em cada um, porque os dados ainda não sincronizam
- SE a pessoa continua usando o endereço antigo depois da passagem o sistema DEVE permitir importar de novo com "Merge"
- O app instalado no celular aponta para o endereço antigo. A pessoa instala o novo e remove o antigo só depois de conferir os dados

- SE o arquivo exportado passa de 5 MB o sistema DEVE recusá-lo com o motivo, como hoje, e a passagem DEVE ser resolvida antes da troca
- SE a pessoa abre o endereço de teste o sistema DEVE avisar que os dados de lá podem ser apagados

## Varredura do que costuma ficar implícito

| Dimensão | Resposta |
| -------- | -------- |
| Validação da entrada | `normalizar` em toda leitura (WEB-02.3, WEB-03.2) |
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
| Os dois apps se afastam | Sem função nova, e correção levada para os dois |
| A conversão muda uma regra | Os testes não mudam até a etapa 6 |
| A construção não termina e os dois ficam pela metade | Cada etapa vai para a `main` pronta, e o app atual serve enquanto isso |

## Rastreio dos requisitos

| Requisito | História | Parte | Situação |
| --------- | -------- | ----- | -------- |
| WEB-01 | P1: O mesmo app, em um repositório novo | 1 | Pendente |
| WEB-02 | P1: Tipos nas regras e nos dados | 2 | Pendente |
| WEB-03 | P1: Nome, endereço e dados | 3 | Pendente |
| WEB-04 | P2: Encerrar o repositório atual | 4 | Pendente |
| WEB-05 | P1: Camadas limpas | 2 | Pendente |

## Critérios de sucesso

- O arquivo exportado depois da passagem é igual ao de antes
- 30 dias de uso no endereço novo sem precisar voltar ao antigo
- A lista de exceções das camadas vazia, fora o `DesfazerProvider`
- Todo o código em TypeScript, fora as três exceções, sem teste apagado nem afrouxado
