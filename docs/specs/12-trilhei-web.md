# Trilhei Web: o app no repositório novo

**Situação:** rascunho
**Aprovação:** pendente. Já foram escolhidos o nome (decisão 57), os repositórios (58), o TypeScript (62), a verificação automática (63) e a convivência com o app atual (64)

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
| 2. Formatos e regras | Os arquivos sem React de `tasks`, `metas`, `pomodoro` e `focos`. Depois, os de `cards`, `backup`, `sons`, `tema` e `pwa` | 43 arquivos, 2.646 linhas | Definem os dados que todo o resto usa e que o servidor vai receber |
| 3. Estado | Os providers, os contextos e os hooks de cada área | 16 arquivos, 750 linhas | Ligam as regras à tela |
| 4. Componentes | `src/components/` | 63 arquivos, 3.684 linhas | Recebem os tipos prontos das etapas anteriores |
| 5. Páginas e rotas | `src/pages/`, `router`, `AppProviders` e `main` | 13 arquivos, 1.059 linhas | Juntam tudo |
| 6. Testes e ferramentas | `tests/`, `pwa/plugin.js` e as configurações do Vite, do Playwright e do Tailwind | 117 arquivos de teste | Até aqui eles ficam iguais, e por isso provam que o app não mudou |

- **Por camada:** `tasks` e `metas` usam as regras uma da outra, então converter uma pasta inteira por vez deixaria tipos faltando. Pelas camadas, só `DesfazerProvider` usa algo de uma etapa posterior.
- **Tamanho do PR:** cada etapa tem um ou mais PRs. A 2 é dividida nos dois grupos da tabela, e a 4 e a 6, por área.
- **Só a conversão:** o PR não muda regra, nome nem visual. Um erro achado no caminho vira um PR separado, com teste.
- **Durante a passagem:** JavaScript e TypeScript convivem, e os dois passam pelos mesmos testes.
- **O que continua em JavaScript:** `public/tema.js` e `pwa/sw.js`, que chegam ao navegador sem compilação, e `postcss.config.js`, que pediria mais uma biblioteca.

## Premissas e dúvidas

| Premissa / decisão | Escolha | Razão | Confirmado? |
| ------------------ | ------- | ----- | ----------- |
| Repositório atual | Fica no ar durante a construção | Serve de cópia de segurança e de comparação | s |
| Dono dos repositórios | Uma organização, com os dois públicos | Decisão 58 | s |
| TypeScript | Estrito, em todo o código e em etapas, começando pela base | Decisão 62 | s |
| Ponto de partida | O código atual, com o histórico de commits | Traz os 993 testes e os 187 de navegador, que mostram se algo mudou | s |
| Autoria no histórico novo | Só o e-mail privado do GitHub | O repositório nasce público | s |
| Funções novas durante a construção | Esperam a parte 3 | Mantém os dois apps comparáveis | n |
| TypeScript antes da troca de endereço | Sim | Um erro da conversão aparece sem afetar os dados em uso | n |
| Endereço definitivo | Domínio próprio | Os dados ficam presos ao endereço, e um `vercel.app` [não vai para o CloudFront](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/CNAMEs.html). Assim eles são levados uma vez só | n |
| Tempo de convivência depois da troca | 30 dias de uso sem problema | Cobre um ciclo de metas e de revisões longas | n |
| Repositório atual depois de arquivado | Público ou privado, decidido na parte 4 | Só faz diferença quando ele deixar de ser usado | n |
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

### P1: Nome, endereço e dados

**História**: Como pessoa que usa o app todo dia, quero passar para o Trilhei uma vez só e encontrar tudo lá.

**Critérios de aceite**:

1. O sistema DEVE mostrar "Trilhei" no título, no app instalado e nas mensagens
2. QUANDO um arquivo exportado pelo app atual é importado o sistema DEVE aceitá-lo, mesmo com o identificador antigo, `gerenciador-de-tarefas`
3. QUANDO a importação termina o sistema DEVE ter as mesmas tarefas, focos, metas, cartões, revisões, respostas e preferências
4. SE a importação falha o sistema DEVE manter o que havia antes e dizer o motivo
5. O sistema DEVE manter o app atual no ar, sem mudança, até o fim da convivência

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

## Rastreio dos requisitos

| Requisito | História | Parte | Situação |
| --------- | -------- | ----- | -------- |
| WEB-01 | P1: O mesmo app, em um repositório novo | 1 | Pendente |
| WEB-02 | P1: Tipos nas regras e nos dados | 2 | Pendente |
| WEB-03 | P1: Nome, endereço e dados | 3 | Pendente |
| WEB-04 | P2: Encerrar o repositório atual | 4 | Pendente |

## Critérios de sucesso

- O arquivo exportado depois da passagem é igual ao de antes
- 30 dias de uso no endereço novo sem precisar voltar ao antigo
- Todo o código em TypeScript, fora as três exceções, sem teste apagado nem afrouxado
