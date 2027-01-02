# Plano: conta no servidor

**Objetivo:** criar a conta por convite, entrar, sair, encerrar sessões, exportar e excluir. Tudo fica pronto e testado no computador, sem esperar a hospedagem.

**Especificação:** [8, parte 3](../specs/08-account-and-sync.md#entregas) (CONTA-03, CONTA-04 e CONTA-06)

**Situação:** aprovado em 31/12/2026 (decisão 84). A C-02a à C-02e estão na `main` do `trilhei-api` desde 01/01/2027, em [um PR só](https://github.com/trilhei/trilhei-api/pull/11), porque as correções da revisão ficaram na última parte. Faltam a C-02f, que espera a S-05, e a C-03

## O que muda para a pessoa

| O quê | Mudança |
| ----- | ------- |
| App em uso | Nenhuma |
| Dados | Nenhum dado real. Os testes usam contas inventadas, no PostgreSQL do Docker |
| Custo | Zero |
| Bibliotecas no servidor | `pwdlib` com Argon2, `pyotp` e `cryptography`, já na especificação 8, e `time-machine`, só nos testes |

## Pontos aprovados

| Nº | Ponto | O que foi aprovado | Por quê |
| -- | ----- | ------------ | ------- |
| 1 | Ordem. Ajusta as decisões 64 e 65, que deixam a conta para depois da troca de endereço | O servidor da conta é construído agora, desligado. Dados reais continuam esperando a P-07 | Nenhuma regra de conta depende da Vercel nem do Neon |
| 2 | Onde a conta aparece no app | Só no site de teste, até a C-06 | Uma conta que ainda não sincroniza pareceria quebrada |
| 3 | Tela de entrar que cobre as tarefas, e um espaço para cada conta (critérios 12 a 15 de "Entrar e sair") | Passam da C-03 para a C-06 | Eles protegem as tarefas da conta, que só existem com a sincronização |
| 4 | Código do autenticador | O campo aparece para todos, como opcional | Se ele só aparecesse depois da senha certa, a tela diria a um invasor que a senha está certa |
| 5 | Erros seguidos | A espera começa em 1 minuto, dobra até 15 e vale também para e-mail sem conta | Só as contas de verdade terem espera mostraria quem tem conta. **O preço:** quem sabe o e-mail pode errar de propósito e atrasar a entrada. As sessões abertas continuam |
| 6 | Trocar a senha | Só pelo link gerado por comando, também para a pessoa responsável | A especificação não pede tela para isso, e o link já resolve |
| 7 | Conta da pessoa responsável | Um comando a cria sem senha e mostra o link para escolher uma | A senha nunca passa pelo terminal |
| 8 | Ligar o autenticador | A chave aparece em texto, com um link que abre o aplicativo no celular, sem QR code | O QR code pede uma biblioteca a mais. No computador, a pessoa digita 32 caracteres uma vez |
| 9 | Limite de 10 | Conta os convidados e os convites ainda válidos. Um convite perdido libera a vaga em 7 dias. Ele também deixa de valer depois de 5 tentativas com um e-mail que já tem conta | Sem isso, 10 convites abertos passariam do limite, e um convidado poderia descobrir quem tem conta |
| 10 | Senha | De 15 a 128 caracteres. É recusada se for o e-mail ou tiver menos de 5 caracteres diferentes | Com 15 caracteres, uma lista pública de senhas comuns quase não teria o que barrar |
| 11 | Limite geral de pedidos | Vai para a C-05. Aqui há a espera por e-mail e no máximo 4 conferências de senha ao mesmo tempo | Antes da sincronização não há volume. **O preço:** muitos e-mails inventados ainda deixam o login lento |
| 12 | E-mail | Só se confere o formato. Nenhuma mensagem é enviada | O convite foi entregue pela pessoa responsável, que sabe para quem mandou |

## Como funciona

### Tabelas

| Tabela | O que guarda | Regra do banco |
| ------ | ------------ | -------------- |
| `accounts` | E-mail em minúsculas, papel (`owner` ou `guest`), hash da senha, chave cifrada do autenticador, último intervalo de código aceito, datas do aceite e da idade | E-mail único, e uma só conta `owner` |
| `sessions` | Hash do identificador, criação, último uso, nome curto do navegador, como "Chrome on Android", e se só serve para ligar o autenticador | Some com a conta |
| `links` | Tipo (`invitation` ou `password`), hash, validade, uso, recusas e, no de senha, a conta | O de senha some com a conta |
| `login_attempts` | Código calculado do e-mail com o segredo do servidor, erros seguidos e fim da espera | Apagada na exclusão da conta, no login certo ou depois de um dia |

Cada login também apaga o que venceu nas tabelas. A execução diária da C-07 passa a chamar a mesma limpeza, para o prazo valer mesmo sem ninguém entrar.

### Endereços

Todos em `/api/v1`. O servidor cria os ids, porque a conta só nasce com internet.

| Método e endereço | O que faz | Precisa de sessão? |
| ----------------- | --------- | ------------------ |
| `POST /link-checks` | Diz se um link ainda vale, e o tipo dele | Não |
| `POST /accounts` | Cria a conta com o convite, o aceite e a confirmação de idade | Não |
| `POST /password-changes` | Troca a senha com o link e encerra todas as sessões | Não |
| `POST /sessions` | Entra | Não |
| `GET /sessions` | Lista as abertas e marca a atual | Sim |
| `DELETE /sessions/current`, `/sessions/{session_id}` e `/sessions` | Sai, encerra uma ou encerra todas | Sim |
| `GET /accounts/me` | E-mail, papel e se o autenticador está ligado | Sim |
| `POST` e `PUT /accounts/me/authenticator` | Cria a chave, com a senha, e a liga, com um código certo | Sim |
| `GET /accounts/me/export` | O que o servidor guarda da pessoa, sem senha nem sessão | Sim |
| `POST /accounts/me/deletion` | Exclui, com a senha e o código de quem ligou o autenticador | Sim |

O link leva o código depois do `#`, como em `/invite#...`. O navegador não envia essa parte, então ela não entra nos registros da hospedagem. O app a manda no corpo do pedido.

### Regras que evitam erro

- **A tentativa é contada antes de conferir a senha.** Uma única instrução soma e diz se há espera. Assim, vários pedidos juntos não passam de 5 conferências. O acerto apaga a conta de erros. Durante a espera, nada é somado nem conferido
- **As contagens são gravadas antes da resposta.** Hoje um erro desfaz tudo o que o pedido gravou, e elas voltariam a zero. São duas: os erros de login e as recusas de um convite. Na construção surgiu uma terceira, a hora do último uso da sessão: sem ela, dois aparelhos que encerrassem todas as sessões juntos travariam um ao outro. São as únicas exceções a "grava tudo ou nada", e estão em [`architecture.md`](https://github.com/trilhei/trilhei-api/blob/main/docs/architecture.md#o-que-é-gravado-mesmo-quando-o-pedido-falha), no servidor
- **Um link só vale uma vez, mesmo com dois pedidos juntos.** Uma única instrução marca o uso e só acha um link ainda livre
- **O código do autenticador só serve para a frente.** Vale o intervalo atual, o anterior ou o seguinte, desde que seja maior que o último aceito
- **A sessão só nasce se a senha ainda for a mesma.** A conta fica travada nesse instante, para um login em andamento não sobreviver à troca da senha
- **E-mail sem conta, e conta ainda sem senha, demoram o mesmo que senha errada.** O servidor confere uma senha falsa
- **O Argon2id roda fora da fila principal,** com 19 MiB e 2 voltas, [o mínimo da OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). No ensaio, cada conferência levou cerca de 70 ms
- **O último uso da sessão é gravado no máximo uma vez por hora**
- **Um pedido que grava só entra vindo do app.** Vale `Sec-Fetch-Site: same-origin`. Sem ele, o `Origin` precisa ser o endereço do app. Sem os dois, 403

### Configuração

| Nome | Para quê |
| ---- | -------- |
| `ACCOUNTS_ENABLED` | Desligada por padrão. Sem ela, os endereços da conta não existem, e a `main` pode ser publicada sem a conta. A C-02f a liga só no ambiente de teste. Em produção, ela é ligada depois da C-08 |
| `APP_URL` | Montar os links e conferir o `Origin` |
| `APP_SECRET` | Cifrar a chave do autenticador e calcular o código do e-mail. No mínimo 32 caracteres. O valor de exemplo só é aceito no computador e nos testes |

Com a conta ligada e uma das outras faltando, o servidor não inicia e diz qual falta.

### Pastas e comandos

- `src/auth/` tem uma pasta por assunto: `links/`, `accounts/`, `sessions/` e `authenticator/`, cada uma com o próprio `service.py`. As quatro tabelas ficam em um só `src/auth/models.py`, onde a migração e o teste de camadas já as procuram. Outro módulo usa a conta só por `src/auth/service.py`. Nenhum arquivo passa de 250 linhas
- Os comandos ficam em `src/auth/commands.py`, porque `scripts/` não entra na imagem. No computador, há um atalho em `poe`. Eles usam o usuário que só lê e grava

## Tarefas

```mermaid
flowchart LR
  C01(["C-01 Aprovar"]) --> A["C-02a Convite"] --> B["C-02b Entrar e sair"]
  B --> C["C-02c Senha por link"] --> D["C-02d Autenticador"] --> E["C-02e Dados e conferência"]
  E --> F(["C-02f Publicar"]) --> T["C-03 Telas"]
  S(["S-05"]) --> F
  L10["L-10"] --> T
```

As tarefas C-02a a C-02e são no `trilhei-api`, uma por vez, cada uma com uma branch e um PR. Se as contas da P-03 ficarem prontas no meio, a S-01 pode ser escrita entre duas delas, porque um plano não conta como entrega aberta. A S-02 começa depois da C-02e, para o servidor ter uma entrega aberta só (decisão 80).

**Em todas:** o teste vem antes do código, e o nome leva o número do critério. O `openapi.json`, o `README.md` e os documentos do servidor acompanham. Os testes de contagem, de link e de pedidos juntos usam conexões de verdade, porque a sessão comum dos testes esconde o que seria desfeito. Um teste automático lê os registros de cada teste da conta e falha se achar e-mail, senha, código, link ou cookie.

**Arquivos de todas:** `src/auth/`, `migrations/versions/`, `tests/auth/`, `pyproject.toml`, `uv.lock`, `openapi.json`, `README.md` e `docs/`. Cada ficha diz os outros.

### C-02a: convite e criação da conta

- **Branch:** `feat/invitations`
- **Outros arquivos:** `src/config.py`, `src/api.py`, `src/main.py`, `src/exceptions.py`, `scripts/export_openapi.py`, `compose.yaml`, `.env.example`, `tests/conftest.py` e `tests/test_config.py`

- [x] CONTA-06.1 e 6. *Quando* `create-invitation` roda, *então* o link vale 7 dias, e o banco só tem o hash
- [x] CONTA-06.2. *Dado* um convite vencido, um usado e um inventado, *quando* cada um é aberto, *então* as três respostas são iguais, fora o código do pedido
- [x] CONTA-06.3. *Dado* 10 entre convidados e convites válidos, *quando* outro é pedido, *então* o comando recusa. Dois comandos juntos não passam de 10
- [x] CONTA-06.4. *Dado* um pedido sem o aceite ou sem a confirmação de idade, *quando* ele chega, *então* a resposta é 422, e o convite continua valendo
- [x] *Dado* dois pedidos juntos com o mesmo convite, *quando* chegam, *então* só uma conta nasce
- [x] *Dado* um e-mail que já tem conta, *quando* um convite é usado, *então* a resposta é 409. Depois de 5 recusas, o convite deixa de valer, para ninguém o usar para descobrir contas
- [x] *Dado* dois convites com o mesmo e-mail ao mesmo tempo, *quando* são usados, *então* um cria a conta e o outro recebe 409
- [x] *Dado* uma senha fora da regra do ponto 10, *quando* ela chega, *então* a resposta é 422, com o motivo
- [x] *Dado* um pedido vindo de outro site, ou sem dizer de onde vem, *quando* ele tenta gravar, *então* a resposta é 403
- [x] *Dado* a conta desligada, *quando* um endereço dela é chamado, *então* a resposta é 404. *Dado* ela ligada sem `APP_URL` ou `APP_SECRET`, *então* o servidor não inicia. O segredo de exemplo é recusado na pré-visualização e em produção

### C-02b: entrar e sair

- **Branch:** `feat/sessions`
- **Outros arquivos:** `src/exceptions.py`, que passa a levar o tempo de espera, e `tests/conftest.py`, porque o cliente de teste só devolve um cookie `Secure` em `https`

- [x] CONTA-03.1. *Dado* e-mail e senha certos, *quando* a pessoa entra, *então* recebe o cookie `__Host-session`, com `Secure`, `HttpOnly`, `SameSite=Strict`, `Path=/` e 30 dias de validade
- [x] CONTA-03.2. *Dado* e-mail sem conta, conta sem senha ou senha errada, *quando* a pessoa tenta, *então* as respostas são o mesmo 401, e a conferência da senha acontece nos três casos
- [x] CONTA-03.3. *Dado* 5 erros seguidos, *quando* vem outra tentativa, *então* a resposta é 429 com o tempo de espera, mesmo com a senha certa. A espera dobra de 1 até 15 minutos, e o login certo a zera. Vale para e-mail com e sem conta
- [x] *Dado* 20 tentativas juntas com a senha errada, *quando* chegam, *então* no máximo 5 conferem a senha
- [x] CONTA-03.4. *Dado* uma conta em espera, *quando* uma sessão já aberta faz um pedido, *então* ela funciona
- [x] CONTA-03.5. *Dado* uma conta com sessão, *quando* as tabelas são lidas, *então* só há hashes
- [x] CONTA-03.6. *Dado* um cookie copiado, *quando* a pessoa sai e ele é usado, *então* a resposta é 401
- [x] CONTA-03.7. *Quando* ela encerra todas, *então* nenhum cookie anterior funciona
- [x] CONTA-03.11. *Dado* 7 dias sem uso, ou 30 dias de vida, *quando* o cookie é usado, *então* a resposta é 401. A linha sai no próximo login de qualquer conta
- [x] *Dado* dois pedidos na mesma hora, *quando* chegam, *então* o último uso é gravado uma vez
- [x] *Dado* a sessão de outra conta, *quando* a pessoa tenta encerrá-la, *então* a resposta é 404

### C-02c: senha por link

- **Branch:** `feat/password-link`

- [x] *Dado* um banco vazio, *quando* `create-owner` roda, *então* a conta existe sem senha, e o link aparece uma vez. *Quando* roda de novo, *então* ele recusa
- [x] CONTA-06.5. *Quando* `create-password-link` roda, *então* o link vale 1 hora e uma vez, e um link anterior da mesma conta deixa de valer
- [x] CONTA-03.8. *Quando* a senha muda, *então* todas as sessões terminam, a espera acaba, e a senha antiga não entra. Um login que já tinha conferido a senha antiga também não abre sessão
- [x] *Dado* um convite, *quando* ele é usado para trocar a senha, *então* a resposta é a de um link inválido, e o contrário também

### C-02d: autenticador

- **Branch:** `feat/authenticator`

- [x] *Dado* a senha certa, *quando* a pessoa pede uma chave e manda o código certo, *então* o autenticador liga. *Dado* a senha ou o código errado, *então* ele continua desligado, e o erro conta para a espera
- [x] *Dado* um autenticador ligado, *quando* outra chave é pedida, *então* a resposta é 409
- [x] CONTA-03.2. *Dado* a senha certa e o código errado ou vazio, *quando* a pessoa entra, *então* a resposta é o mesmo 401
- [x] CONTA-03.9. *Dado* um código já usado, *quando* ele chega de novo, *então* é recusado, também com dois pedidos juntos e depois de um código mais novo
- [x] CONTA-03.10. *Dado* a pessoa responsável sem autenticador, *quando* ela entra, *então* a sessão só serve para ligá-lo, por 10 minutos, e os outros endereços respondem 403. *Quando* ela o liga, *então* recebe uma sessão nova, e a limitada termina
- [x] *Dado* a tabela lida direto, *quando* se procura a chave, *então* ela está cifrada
- [x] *Quando* `disable-authenticator` roda, *então* ele desliga e todas as sessões da conta terminam

### C-02e: dados e conferência

- **Branch:** `feat/account-data`

- [x] CONTA-04.1. *Quando* a pessoa exporta, *então* recebe e-mail, papel, criação, aceite, idade confirmada e se o autenticador está ligado
- [x] CONTA-04.2 e 3. *Dado* a senha errada, *quando* ela pede para excluir, *então* a conta continua, e o erro conta para a espera. *Dado* a certa, *então* nenhuma tabela tem linha da conta, nem a de erros de login
- [x] Um teste lê as tabelas do banco e falha se uma tabela ligada à conta sobrar depois da exclusão. Cada uma também precisa estar na exportação ou em uma lista curta, com o motivo de ficar fora
- [x] Um teste lê o `openapi.json`. Todo endereço fora da lista dos públicos responde 401 sem cookie, e todo endereço com um id responde 404 a outra conta. Um endereço novo fora das listas falha
- [x] `poe check` inteiro, e o caminho completo com o contêiner de verdade: convite, conta, entrar, exportar e excluir

### C-02f: publicar no ambiente de teste

- **Quem:** a pessoa, com um agente guiando
- **Pré-requisitos:** C-02e e S-05

- [ ] No ambiente de teste, cadastrar `APP_URL` e um `APP_SECRET` novo, ligar `ACCOUNTS_ENABLED` e rodar a migração
- [ ] Com uma conta inventada, conferir por script o cookie, a espera depois de 5 erros e o tempo da resposta
- [ ] No endereço de produção, conferir que os endereços da conta respondem 404

### C-03: telas

A ficha dela é escrita quando a C-02f estiver perto, porque depende do que a S-03 e a S-05 mostrarem. As telas são mostradas antes com conteúdo real, nos dois idiomas, e a pessoa aprova. Já se sabe quais são:

| Tela | O que tem |
| ---- | --------- |
| Convite | Aviso de privacidade, e-mail, senha, confirmação de 18 anos e botão de criar |
| Entrar | E-mail, senha e código opcional. Um texto só para qualquer erro |
| Senha nova | Senha e botão. Depois, volta para a de entrar |
| Autenticador | Chave, link para o aplicativo e código |
| Conta, no menu da engrenagem | E-mail, autenticador, aparelhos conectados, sair, sair de todos, exportar e excluir, com o aviso de que não há volta |

A conta da pessoa responsável é criada no fim da C-03, quando há tela para escolher a senha e ligar o autenticador. O aviso de privacidade usa o contato da P-06. Enquanto ele não existe, a tela de convite fica só no site de teste, sem convidado nenhum.

## Ligar em produção

Vem depois da C-08, com a revisão de segurança sem falha alta ou crítica: cadastrar um `APP_SECRET` próprio, guardá-lo também fora da hospedagem, ligar a conta e, em um PR, tirar `ACCOUNTS_ENABLED` do código. Se o segredo se perder, cada autenticador precisa ser ligado de novo.

## O que espera a hospedagem

| O quê | Tarefa |
| ----- | ------ |
| O cookie atravessar o app nos dois sentidos, e `Sec-Fetch-Site` chegar ao servidor | S-03 |
| Recusar quem chama o servidor sem passar pelo app | S-04 |
| Tempo do Argon2id e do primeiro pedido na máquina da Vercel | C-02f |

Se o cookie não atravessar, as regras da conta continuam servindo. Muda como o app e a API ficam no mesmo endereço, e a especificação 13 já prevê a saída.

## O que não entra

- O número da conta excluída, guardado por 30 dias, vai para a C-07, que cria as cópias onde ele é usado
- A data da última sincronização vai para a C-05

## O que não dá para testar no computador

- O Safari recusa cookie `Secure` em `http://localhost`. No iPhone, a conta só pode ser vista no endereço publicado
- O tempo da resposta para e-mail com e sem conta não é comparado em segundos, porque a máquina de teste varia. O teste confere que a senha é verificada nos dois casos
