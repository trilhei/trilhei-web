# Conta e sincronização

**Situação:** aprovada. A parte 3 começa pelo servidor, desligado, antes da troca de endereço ([plano](../plans/account.md), decisão 84)
**Aprovação:** em 30/12/2026 (decisão 76). Já foram escolhidos Python com FastAPI (decisão 29), os dois repositórios (58), o padrão do servidor (59) e as regras de conta e de sincronização (65 a 68 e 73). A base do servidor está na [especificação 13](https://github.com/trilhei/trilhei-api/blob/main/docs/specs/13-trilhei-api.md)

## Problema

Os dados ficam presos a um aparelho. Quem usa o celular e o computador precisa exportar e importar à mão, e a revisão de cartões perderia o sentido: uma resposta dada no celular não chegaria ao computador. Também não há cópia se o aparelho for perdido.

## Objetivos

- Ver as mesmas tarefas e focos em todos os aparelhos da pessoa. Depois, as metas e os cartões
- Atender a pessoa responsável e até 10 convidados adultos
- Impedir que outra pessoa leia ou altere esses dados
- Continuar usando o app sem internet, sem esperar pelo servidor
- Servir de estudo: cada parte pequena, explicada e com testes que mostram o que ela garante

## Fora do escopo

| Item | Por que ficou de fora |
| ---- | --------------------- |
| Cadastro aberto | Só entra quem tem convite. Abrir ao público pede outra especificação, com proteção contra abuso e revisão jurídica |
| Entrar com Google ou outra rede | Depende de outra empresa, e quem não tem conta lá ficaria de fora |
| Recuperar a senha por e-mail | Exige serviço de e-mail. Com até 10 convidados, a pessoa responsável gera o link |
| Compartilhar tarefa, meta ou cartão entre contas | Cada conta só vê o que é dela (decisão 65) |
| Menores de 18 anos | A lei tem regras próprias para esses dados |
| Dados que nem quem administra consegue ler | Quem esquecesse a senha perderia tudo. O aviso de privacidade diz que há acesso técnico ao banco |
| Tela para ver as versões guardadas de um conflito | A recuperação é feita por comando. Vira tela se for usada |
| Timer em andamento e ruído escolhido em outro aparelho | O foco acontece em um aparelho por vez. O foco concluído sincroniza |
| Aviso com o app fechado | Exige Web Push. Pode vir depois, com especificação própria |
| Dividir em vários serviços | Um servidor só atende, e é mais fácil de entender e manter |
| Chave de IA | Fica só no aparelho, fora da sincronização e do Export (decisão 75) |

## Princípio que muda

A [constituição](../constitution.md) só muda com aprovação. Aceitar esta especificação aceita também este texto. O princípio 6 muda antes, com a [especificação 13](https://github.com/trilhei/trilhei-api/blob/main/docs/specs/13-trilhei-api.md#princípio-que-muda):

| Princípio | Hoje | Proposta |
| --------- | ---- | -------- |
| 3. Os dados são da pessoa | Ficam no aparelho. O app não envia, não mede uso e não carrega nada de outros sites | Sem entrar na conta, nada sai do aparelho. Com a conta, os dados vão só para o servidor do próprio app, e a pessoa pode exportar e excluir tudo. O app não mede uso e não carrega nada de outros sites |

A pergunta 7 do [plano](../roadmap.md) acompanha a mudança: "Funciona sem enviar dado para fora do aparelho, a não ser para a conta da própria pessoa?".

## Quem participa

| Quem | O que faz |
| ---- | --------- |
| Pessoa responsável | Convida, gera link de senha, desliga autenticador perdido e recupera cópia, por comando |
| Convidado | Cria a própria conta com o convite. Não vê nem administra outra conta |
| Pessoa sem conta | Usa o app só no aparelho, como hoje |

## Casos de uso

### UC-01: Convidar alguém

- **Quem:** pessoa responsável e convidado
- **Começa quando:** há menos de 10 convidados, e tudo o que vem [antes do primeiro](#antes-do-primeiro-convidado) está pronto
- **Caminho principal:** 1. A pessoa responsável gera o convite por comando. 2. Envia o link por onde já conversa com o convidado. 3. Ele abre, lê o aviso de privacidade, confirma que tem 18 anos ou mais e cria a senha. 4. Decide se liga o autenticador
- **Se o link venceu ou já foi usado:** o app diz para pedir outro
- **Termina quando:** o convidado entra na conta

### UC-02: Entrar em um segundo aparelho

- **Quem:** pessoa com conta
- **Começa quando:** ela abre o app em outro aparelho
- **Caminho principal:** 1. Entra. 2. As tarefas da conta aparecem
- **Se o aparelho já tem tarefas sem conta:** o app guarda uma cópia, mostra quantas há em cada lado e pergunta: juntar tudo ou usar só as da conta
- **Termina quando:** os dois aparelhos mostram a mesma lista

### UC-03: Sair da conta e emprestar o aparelho

- **Quem:** duas pessoas com conta, no mesmo aparelho
- **Começa quando:** a primeira escolhe sair
- **Caminho principal:** 1. Se falta enviar algo, o app avisa quantas mudanças são. 2. Ela sai, e aparece a tela de entrar. 3. A segunda entra e vê só as tarefas dela
- **Quando a primeira volta:** as tarefas dela continuam no aparelho, com o que faltava enviar
- **Termina quando:** cada uma vê só o que é seu, e nada foi apagado

### UC-04: Esquecer a senha

- **Quem:** convidado e pessoa responsável
- **Começa quando:** o convidado avisa que não consegue entrar
- **Caminho principal:** 1. A pessoa responsável confirma, por outro meio, que é ele pedindo. 2. Gera um link por comando. 3. O convidado cria outra senha, e todas as sessões dele terminam
- **Se ele perdeu o autenticador:** a pessoa responsável o desliga por comando, com a mesma confirmação
- **Termina quando:** ele entra com a senha nova

## Entregas

Cada parte tem branch e PR próprios.

| Parte | O que entra | Dados reais? |
| ----- | ----------- | ------------ |
| 1 | Proteção do repositório anterior: testes a cada PR, `main` protegida e alerta de biblioteca vulnerável | Não |
| 2 | Base do servidor, na [especificação 13](https://github.com/trilhei/trilhei-api/blob/main/docs/specs/13-trilhei-api.md) | Não |
| 3 | Convite, entrar, sair, ver e encerrar sessões, exportar e excluir a conta | Só e-mail e senha da pessoa responsável |
| 4 | Sincronizar tarefas e focos, com a cópia diária | Sim, depois da revisão de segurança |
| 5 | Abrir para os convidados | Sim, quando a [lista](#antes-do-primeiro-convidado) estiver completa |
| 6 | Sincronizar metas | Sim |
| 7 | Sincronizar cartões, revisões e respostas | Sim |

### Antes do primeiro convidado

- [ ] Tarefas e focos sincronizando, com as partes 3 e 4 no ar
- [ ] App em português e inglês
- [ ] Cópia diária funcionando, com um ensaio de recuperação feito
- [ ] Exclusão da conta testada
- [ ] Aviso de privacidade no app, nos dois idiomas, com um contato para pedidos
- [ ] Base legal, contratos com os fornecedores e dados fora do Brasil conferidos por alguém da área jurídica
- [ ] Plano escrito do que fazer se houver um vazamento

A pessoa responsável usa a sincronização desde a parte 4, e não há prazo de espera entre ela e os convidados.

## Premissas e dúvidas

| Premissa / decisão | Escolha | Razão | Confirmado? |
| ------------------ | ------- | ----- | ----------- |
| Linguagem | Python com FastAPI | Validação e documentação da API já vêm prontas. O ganho do Go aparece com muitos acessos ao mesmo tempo | s |
| Repositórios | Dois, públicos e na mesma organização: `trilhei-web` e `trilhei-api` | Decisão 58 | s |
| Padrão do servidor | Monólito modular, com uma pasta por domínio | Decisão 59 | s |
| Banco | PostgreSQL no Neon, em São Paulo | Decisão 61. Tem plano gratuito, dorme sem uso e tem [região no Brasil](https://neon.com/docs/introduction/regions) | s |
| Hospedagem no começo | Vercel, no mesmo endereço do app, em São Paulo | [Um projeto gratuito usa uma região](https://vercel.com/docs/functions/configuring-functions/region.md), e o mesmo endereço evita liberar acesso entre sites | s |
| Mudança para a AWS | Só o servidor, depois de 30 dias de sincronização sem problema. O app fica na Vercel | Decisão 71. O endereço do app não muda | s |
| Quem usa | A pessoa responsável e até 10 convidados adultos | Decisão 65 | s |
| Uso sem conta | Continua igual ao de hoje | Ninguém é obrigado a enviar dados, e o app abre sem servidor | s |
| Criação da conta | Por convite, com um link que vale uma vez | Quem não tem convite não cria conta | s |
| Forma de entrar | E-mail e senha. O aplicativo autenticador é obrigatório para a pessoa responsável e opcional para os convidados | Decisão 66 | s |
| Duração da sessão | 7 dias sem uso, no máximo 30 | Decisão 66 | s |
| Senha esquecida e autenticador perdido | Só pela pessoa responsável, sem códigos de reserva | Decisão 66 | s |
| Sair e sessão vencida | A tela de entrar cobre as tarefas, e nada é apagado do aparelho | Decisão 67 | s |
| Sessão vencida sem internet | O app abre com as tarefas e pede a senha quando a internet voltar | A senha só pode ser conferida no servidor | s |
| Mesma tarefa alterada em dois aparelhos | Junta campo por campo. No mesmo campo vale o mais recente, e o outro valor fica guardado por 30 dias | Decisão 68 | s |
| Tarefa excluída em um aparelho e alterada em outro | Continua excluída, e a versão alterada fica guardada por 30 dias | Decisão 68 | s |
| Custo | Zero, com alerta. A cópia diária pode custar centavos | O plano gratuito do banco [suspende o serviço em vez de cobrar](https://neon.com/faqs/free-plan-limits-and-quotas) | s |
| Medir uso | Só a data da última sincronização de cada conta | Decisão 73 | s |
| Tamanho da senha | 15 caracteres ou mais, sem exigir símbolo | Uma frase longa é mais fácil de lembrar e mais difícil de adivinhar. Vale mais para quem não liga o autenticador | s |
| Validade dos links | Convite por 7 dias, e senha nova por 1 hora | Dá tempo de o convidado abrir, e um link de senha esquecido em uma conversa deixa de valer | s |
| Depois de sair, usar sem conta | A tela de entrar tem essa opção, que abre um espaço separado e vazio | Mantém a conta opcional sem mostrar as tarefas de quem saiu | s |
| Versão antiga do app | O servidor a aceita por 30 dias depois de uma mudança | Cobre quem abre o app pouco | s |

Tudo o que está nesta tabela foi aceito em 30/12/2026 (decisão 76).

## Um ou dois repositórios

A escolha foi pela terceira opção (decisão 58).

| Opção | Ganho | Preço |
| ----- | ----- | ----- |
| Um repositório, um projeto | Uma mudança nas duas partes cabe em um PR | Python e JavaScript dividem as verificações, e o recurso da Vercel que junta os dois [está em beta](https://vercel.com/docs/services) |
| Um repositório, dois projetos | Um PR, com publicações separadas | Um push pode publicar os dois. Pular o que não mudou [depende de workspaces do JavaScript](https://vercel.com/docs/monorepos) |
| **Dois repositórios, mesmo endereço (escolhida)** | Testes, versões e histórico próprios. Só a API muda de lugar na ida para a AWS | Dois PRs, em ordem, quando a mudança atravessa as partes. A API precisa [recusar quem não vem pelo app](https://vercel.com/docs/routing/rewrites) |
| Dois repositórios, dois endereços | A API pode atender outros apps | O navegador trata [cada endereço da Vercel como um site](https://vercel.com/kb/guide/can-i-set-a-cookie-from-my-vercel-project-subdomain-to-vercel-app), e o cookie de login precisaria de regras mais frouxas |

Em qualquer opção o servidor é um serviço só. Na [especificação 13](https://github.com/trilhei/trilhei-api/blob/main/docs/specs/13-trilhei-api.md), um teste confirma que o cookie passa pelo repasse antes de o login ser escrito.

## Histórias de usuário

### P1: Repositório protegido

**História**: Como pessoa responsável pelo projeto, quero que um erro ou uma biblioteca vulnerável seja barrado antes de publicar.

**Critérios de aceite**:

1. QUANDO um PR é aberto ou atualizado, o sistema DEVE rodar lint, testes, build e testes de navegador
2. SE uma verificação falha, ENTÃO o sistema DEVE impedir o merge na `main`
3. O sistema DEVE recusar push direto e push forçado na `main`
4. QUANDO uma biblioteca usada tem falha conhecida, o sistema DEVE abrir um alerta e propor a correção
5. SE um segredo aparece em um commit, ENTÃO o sistema DEVE recusar o push

**Teste independente**: um PR com um teste quebrado de propósito não pode ser mesclado.

### P1: Entrar e sair

**História**: Como pessoa com conta, quero que só eu consiga entrar nela.

**Critérios de aceite**:

1. QUANDO e-mail e senha estão certos, e também o código para quem ligou o autenticador, o sistema DEVE abrir a sessão e mostrar as tarefas
2. SE qualquer um deles está errado, ENTÃO o sistema DEVE responder 401 com o mesmo texto, sem dizer qual
3. SE há 5 erros seguidos na mesma conta, ENTÃO o sistema DEVE responder 429 e dobrar a espera a cada novo erro, até 15 minutos
4. ENQUANTO a conta está em espera, o sistema DEVE manter funcionando as sessões já abertas
5. O sistema DEVE guardar da senha só o resultado do Argon2id e da sessão só o hash do identificador
6. QUANDO a pessoa sai, o sistema DEVE invalidar a sessão no servidor
7. QUANDO a pessoa escolhe "Log out everywhere", o sistema DEVE encerrar todas as sessões
8. QUANDO a senha muda, o sistema DEVE encerrar todas as sessões
9. SE um código do autenticador já foi usado, ENTÃO o sistema DEVE recusá-lo
10. SE a conta da pessoa responsável não tem autenticador, ENTÃO o sistema DEVE exigir que ela o ligue antes de abrir a sessão
11. SE a sessão passa 7 dias sem uso ou completa 30 dias, ENTÃO o sistema DEVE encerrá-la
12. SE a sessão venceu e há internet, ENTÃO o sistema DEVE mostrar a tela de entrar antes das tarefas
13. SE a sessão venceu e não há internet, ENTÃO o sistema DEVE abrir as tarefas com um aviso, e pedir a senha quando a internet voltar
14. QUANDO a pessoa sai, o sistema DEVE cobrir as tarefas com a tela de entrar, sem apagar nada do aparelho
15. QUANDO outra conta entra no mesmo aparelho, o sistema DEVE mostrar só os dados dela

**Teste independente**: copiar o cookie, sair da conta e usar o cookie copiado responde 401.

### P1: Convidar

**História**: Como pessoa responsável, quero escolher quem entra para saber de quem são os dados que guardo.

**Critérios de aceite**:

1. QUANDO um convite é gerado, o sistema DEVE criar um link que vale uma vez, por 7 dias
2. SE o convite venceu, foi usado ou não existe, ENTÃO o sistema DEVE responder com o mesmo texto nos três casos
3. SE já há 10 convidados, ENTÃO o sistema DEVE recusar um convite novo
4. O sistema DEVE mostrar o aviso de privacidade e pedir a confirmação de 18 anos ou mais antes de criar a conta
5. QUANDO um link de senha nova é gerado, o sistema DEVE aceitá-lo uma vez, por 1 hora, e encerrar todas as sessões depois da troca
6. O sistema DEVE guardar de cada link só o hash

**Teste independente**: abrir o mesmo convite pela segunda vez não cria conta.

### P1: Meus dados

**História**: Como pessoa dona dos dados, quero levá-los embora ou apagá-los quando quiser.

**Critérios de aceite**:

1. QUANDO a pessoa exporta, o sistema DEVE entregar tudo o que o servidor guarda dela, sem senha nem sessão
2. QUANDO a pessoa pede para excluir a conta, o sistema DEVE pedir a senha e avisar que não há volta
3. QUANDO a exclusão é confirmada, o sistema DEVE apagar conta, sessões, tarefas, focos e versões guardadas
4. QUANDO a conta é excluída, o sistema DEVE manter as tarefas do aparelho até a pessoa decidir apagá-las

**Teste independente**: depois da exclusão, nenhuma tabela tem linha ligada à conta.

### P1: Sincronizar

**História**: Como pessoa que usa celular e computador, quero encontrar a mesma lista nos dois.

**Critérios de aceite**:

1. QUANDO uma tarefa muda com internet, o sistema DEVE gravar no aparelho na hora e enviar em até 5 segundos
2. ENQUANTO não há internet, o sistema DEVE funcionar como hoje e guardar o que falta enviar
3. QUANDO a internet volta ou o app ganha a tela, o sistema DEVE enviar e buscar as mudanças
4. QUANDO aparelhos mudam tarefas diferentes, o sistema DEVE manter todas as mudanças
5. QUANDO aparelhos mudam campos diferentes da mesma tarefa, o sistema DEVE manter as duas mudanças
6. SE o mesmo envio chega duas vezes, ENTÃO o sistema DEVE gravar uma vez só
7. QUANDO a pessoa entra em um aparelho que já tem tarefas, o sistema DEVE guardar uma cópia local, mostrar quantas há no aparelho e na conta e perguntar entre juntar e usar só as da conta
8. O sistema DEVE sincronizar a ordem da lista sem perder tarefa quando dois aparelhos a mudam
9. SE o envio falha, ENTÃO o sistema DEVE tentar de novo sem travar a tela, e só mostrar o aviso depois de um dia sem conseguir
10. QUANDO a pessoa sai com mudanças não enviadas, o sistema DEVE avisar quantas são e guardá-las para quando ela voltar
11. QUANDO aparelhos mudam o mesmo campo, o sistema DEVE ficar com o valor mais recente e guardar o outro por 30 dias
12. SE uma tarefa foi excluída em um aparelho e alterada em outro, ENTÃO o sistema DEVE mantê-la excluída e guardar a versão alterada por 30 dias
13. QUANDO a mesma ocorrência de uma tarefa que se repete é concluída em dois aparelhos, o sistema DEVE criar uma próxima só
14. QUANDO um foco termina, o sistema DEVE contá-lo uma vez em todos os aparelhos, e DEVE manter um foco em andamento fora dos outros
15. O sistema DEVE mostrar no menu da engrenagem a hora da última sincronização

**Teste independente**: dois navegadores sem internet mudam a mesma lista. Ao reconectar, ficam iguais e nenhuma tarefa some.

## Segurança

O servidor segue o [OWASP ASVS 5.0](https://owasp.org/projects/asvs), nível 2, nos itens que se aplicam. O nível 2 é o indicado para aplicações que guardam dados pessoais.

| Ameaça | Proteção | Como é testada |
| ------ | -------- | -------------- |
| Adivinhar a senha | Senha longa, código do autenticador e [espera que dobra, contada por conta](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) | Seis tentativas erradas, e uma sessão aberta continua valendo |
| Roubar o banco | [Argon2id](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) na senha, hash na sessão e chave do autenticador cifrada | Leitura direta das tabelas depois de criar a conta |
| Roubar a sessão por script | [Cookie `__Host-`, `Secure`, `HttpOnly` e `SameSite=Strict`](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html), e a CSP atual sem afrouxar | O cookie não aparece em `document.cookie` |
| Outro site agir pela pessoa (CSRF) | [Conferir `Sec-Fetch-Site`, com `Origin` como reserva](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) | Pedido vindo de outra origem responde 403 |
| Pegar o link de convite ou de senha | Uso único, prazo curto e só o hash no banco. A pessoa responsável confirma por outro meio quem pediu | Link usado, vencido e inventado recebem a mesma resposta |
| Pegar o aparelho | A tela de entrar cobre as tarefas depois de sair ou de a sessão vencer | Teste de navegador. **O que não protege:** os dados do aparelho não são cifrados, e quem desliga a internet ou sabe abrir o armazenamento do navegador consegue lê-los |
| Ler dados de outra conta | Toda consulta filtra pela conta da sessão | Duas contas de teste: a segunda recebe 404 em cada endereço |
| Injeção no banco | Consultas sempre com parâmetros, e entrada validada com campos e tamanhos fixos | Textos maliciosos ficam guardados como texto |
| Derrubar por excesso | Limite de tamanho e de pedidos por conta | Pedido acima do limite responde 413 ou 429 |
| Vazar nos registros | Registro só com horário, rota, resultado e duração | Busca por e-mail, senha e título nos registros dos testes |
| Biblioteca vulnerável | Versões travadas e verificação a cada PR | Alerta do repositório e auditoria no CI |

**Antes dos dados reais:** análise do código, varredura do OWASP ZAP em um ambiente de teste nosso e revisão da lista do ASVS. Falha alta ou crítica impede a parte 4 de ir ao ar. Nenhum teste garante ausência total de falhas, e o resultado diz o que não foi coberto.

## Dados pessoais e LGPD

A lei [não se aplica ao uso por uma pessoa para fins particulares e não econômicos](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm) (art. 4º, I). Com convidados, o app guarda dados de outras pessoas, e a especificação **trata a lei como aplicável**. A conferência jurídica entra antes do primeiro convite.

| Dado | Para que serve | Até quando |
| ---- | -------------- | ---------- |
| E-mail | Identificar a conta | Até excluir a conta |
| Senha e chave do autenticador, protegidas | Entrar | Até trocar ou excluir a conta |
| Aceite do aviso de privacidade e confirmação de idade, com data | Mostrar que a pessoa foi avisada | Até excluir a conta |
| Data da última sincronização | Saber se a conta está em uso | Até excluir a conta |
| Código calculado do e-mail, erros seguidos e fim da espera | Frear quem tenta adivinhar a senha | Até 1 dia, ou até entrar |
| Sessões: criação, último uso e nome do navegador | Reconhecer e encerrar acessos | Até 30 dias |
| Tarefas | Sincronizar | Até a pessoa excluir |
| Focos | Resumo da semana | 12 meses, como hoje |
| Valor que perdeu um conflito | Recuperar um texto | 30 dias |
| Cópia diária cifrada | Recuperar o banco | 30 dias |
| Número da conta excluída, sem outro dado | Não trazê-la de volta ao recuperar uma cópia | 30 dias |
| Id e data de tarefa excluída, sem o texto | Avisar os outros aparelhos | 12 meses |
| Registros do servidor | Achar erros | O prazo do plano da hospedagem, conferido na parte 2 |

**O aviso de privacidade diz,** em linguagem simples e nos dois idiomas: o que é guardado, por quanto tempo, em quais empresas, que quem administra tem acesso técnico ao banco e como pedir uma cópia ou a exclusão. O contato vem da configuração da hospedagem, e nunca do repositório, que é público.

## Versão antiga do app

O app se atualiza na abertura seguinte (decisão 72), então por algum tempo há duas versões em uso.

- O app manda a versão dele em cada pedido
- Depois de uma mudança de formato, o servidor aceita a versão anterior por 30 dias
- Passado o prazo, a sincronização para, e o app pede para fechar e abrir de novo. Ele continua funcionando no aparelho, e o que falta enviar é enviado depois

## Aviso de erro no servidor

Uma execução agendada no GitHub Actions chama `/api/health` e confere se a cópia do dia foi feita. Se algo falha, o GitHub avisa por e-mail. Nenhum dado de pessoa entra nos registros da execução, que são públicos.

O GitHub [desliga execuções agendadas de um repositório público depois de 60 dias sem atividade](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows). O plano da parte 4 precisa resolver isso, porque sem a execução não há cópia nem aviso.

## Desempenho

- A tela nunca espera o servidor: ela lê e grava no aparelho, e a sincronização roda por trás
- Com 1.000 tarefas, uma sincronização sem mudanças responde em até 300 ms em 95% das vezes, com o servidor já acordado
- Só o que mudou é enviado
- O banco gratuito [dorme depois de 5 minutos parado](https://neon.com/faqs/free-plan-limits-and-quotas). O primeiro acesso demora mais, e a pessoa vê a lista do aparelho enquanto isso

## Ferramentas a aprovar

São as que a conta acrescenta às da [base do servidor](https://github.com/trilhei/trilhei-api/blob/main/docs/specs/13-trilhei-api.md#ferramentas-a-aprovar).

| Ferramenta | Para que serve |
| ---------- | -------------- |
| pwdlib com Argon2 | Guardar a senha |
| pyotp e cryptography | Código do autenticador e proteção da chave dele |
| OWASP ZAP | Varredura da API |

## Casos de borda

- SE o relógio de um aparelho está adiantado, ENTÃO o sistema DEVE limitar a hora da mudança à hora do servidor
- SE um aparelho com versão antiga do app envia um formato antigo, ENTÃO o sistema DEVE aceitá-lo e completar os campos novos
- SE um aparelho com versão antiga recebe um campo que não conhece, ENTÃO o sistema DEVE devolvê-lo sem apagar
- SE a sessão vence com o app aberto, ENTÃO o sistema DEVE guardar o que está sendo escrito antes de mostrar a tela de entrar
- SE há um foco rodando quando a sessão vence, ENTÃO o sistema DEVE esperar o fim do foco para pedir a senha
- SE dois aparelhos sem internet mudam a mesma etapa de uma tarefa, ENTÃO o sistema DEVE tratar cada etapa como um campo
- SE o servidor ou o banco está fora, ENTÃO o sistema DEVE continuar funcionando no aparelho
- SE um aparelho fica mais de 12 meses sem sincronizar, ENTÃO o sistema DEVE tratá-lo como novo e pedir confirmação antes de juntar
- SE a pessoa perde o autenticador, ENTÃO o sistema DEVE permitir desligá-lo só por comando, feito pela pessoa responsável
- QUANDO a pessoa passa para um endereço novo do app, o sistema DEVE pedir para entrar de novo, e só o que ainda não sincroniza precisa de Export e Import
- O sistema DEVE deixar respostas da API fora do cache do service worker

## Cópia de segurança

O plano gratuito do banco volta no tempo [só até 6 horas](https://neon.com/faqs/free-plan-limits-and-quotas). Um erro percebido no dia seguinte já teria chegado a todos os aparelhos.

- **Cópia diária:** cifrada antes de sair da execução e guardada por 30 dias fora do banco, em um armazenamento privado
- **Chave:** a execução só sabe cifrar. A chave que abre a cópia fica com a pessoa responsável, fora do GitHub e da hospedagem
- **Nunca como artefato do GitHub:** o repositório é público, e o artefato poderia ser baixado por outras pessoas
- **Conta excluída:** sai das cópias em até 30 dias. Ao recuperar uma cópia, as contas excluídas depois dela são apagadas de novo, antes de o servidor abrir
- **Ensaio:** antes do primeiro convidado, uma cópia é recuperada em um banco vazio, e o tempo que levou fica escrito

## Rastreio dos requisitos

| Requisito | História | Parte | Situação |
| --------- | -------- | ----- | -------- |
| CONTA-01 | P1: Repositório protegido | 1 | Pendente |
| CONTA-02 | Virou API-01 a API-03, na [especificação 13](https://github.com/trilhei/trilhei-api/blob/main/docs/specs/13-trilhei-api.md) | 2 | Movido |
| CONTA-03 | P1: Entrar e sair | 3 | Pronta na API, faltam as telas |
| CONTA-04 | P1: Meus dados | 3 | Pronta na API, faltam as telas |
| CONTA-05 | P1: Sincronizar | 4 | Pendente |
| CONTA-06 | P1: Convidar | 3 e 5 | Pronta na API, faltam as telas |

## Critérios de sucesso

- Uma semana de uso no celular e no computador sem exportar arquivo e sem perder tarefa
- Todos os itens da tabela de ameaças com teste passando
- Nenhuma falha alta ou crítica em aberto ao publicar
- Custo mensal zero, fora os centavos da cópia

**O Trilhei vira produto** quando, por 3 meses seguidos, a pessoa responsável e pelo menos 3 convidados o usam toda semana, com tudo sincronizado e nenhum dado perdido. Uma vez por semana, ela confere a data da última sincronização de cada conta. Aí entram o domínio próprio, o app no CloudFront e a especificação para abrir ao público (decisão 65).
