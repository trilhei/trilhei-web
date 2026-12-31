# Plano: conta

**Objetivo:** criar a conta por convite, entrar, sair, encerrar sessões, exportar e excluir. O servidor fica pronto e testado no computador, sem esperar a hospedagem.

**Especificação:** [8, parte 3](../specs/08-account-and-sync.md#entregas) (CONTA-03, CONTA-04 e CONTA-06)

**Situação:** aguardando a aprovação da pessoa. Nenhum código começa antes dela

## O que muda para a pessoa

| O quê | Mudança |
| ----- | ------- |
| App em uso | Nenhuma até a C-03. Depois dela, a conta aparece só no site de teste, até a sincronização existir |
| Dados | Nenhum dado real. Os testes usam contas inventadas, no PostgreSQL do Docker |
| Custo | Zero |
| Bibliotecas | No servidor: `pwdlib` com Argon2, `pyotp` e `cryptography`, já na especificação 8, e `time-machine`, só nos testes. No app, nenhuma |

## Pontos a aprovar

| Nº | Ponto | Recomendação | Por quê |
| -- | ----- | ------------ | ------- |
| 1 | Ordem | O servidor da conta é construído agora, com o banco do Docker. Publicar espera a S-02 e a S-05. A P-07 passa a ser exigida na C-06, quando entram dados reais | Nada na regra de conta depende da Vercel nem do Neon. O que depende é o cookie passar pelo app, e a S-03 confere isso |
| 2 | Onde a conta aparece | Só no site de teste, até a C-06 | Uma conta que ainda não sincroniza pareceria quebrada |
| 3 | Tela de entrar que cobre as tarefas, e um espaço para cada conta (critérios 12 a 15 de "Entrar e sair") | Passam da C-03 para a C-06 | Eles protegem as tarefas da conta, que só existem com a sincronização |
| 4 | Código do autenticador | O campo aparece para todos, como opcional | Se ele só aparecesse depois da senha certa, a tela diria a um invasor que a senha está certa |
| 5 | Erros seguidos | A espera também vale para um e-mail sem conta. Ela começa em 1 minuto e dobra até 15 | Se só contas de verdade tivessem espera, daria para descobrir quem tem conta |
| 6 | Trocar a senha | Só pelo link gerado por comando, também para a pessoa responsável | A especificação não pede uma tela para isso, e o link já resolve |
| 7 | Conta da pessoa responsável | Um comando a cria sem senha e mostra o link para escolher uma | A senha nunca passa pelo terminal |
| 8 | Ligar o autenticador | A tela mostra a chave em texto e um link que abre o aplicativo no celular, sem QR code | O QR code pede uma biblioteca a mais. No computador, a pessoa digita 32 caracteres uma vez |
| 9 | E-mail | Só se confere o formato. Nenhuma mensagem é enviada | O convite já foi entregue pela pessoa responsável, que sabe para quem mandou |

## Como funciona

### Tabelas

| Tabela | O que guarda | Observação |
| ------ | ------------ | ---------- |
| `accounts` | E-mail em minúsculas, papel (`owner` ou `guest`), hash da senha, chave cifrada do autenticador, último código usado, datas do aceite e da idade | Um índice permite uma só conta `owner`. A senha vazia existe só até o primeiro link ser usado |
| `sessions` | Hash do identificador, criação, último uso, nome do navegador e se ainda falta o autenticador | O nome é curto, como "Chrome on Android". O cabeçalho inteiro não é guardado |
| `links` | Tipo (`invitation` ou `password`), hash, validade, uso e, no de senha, a conta | O link inteiro só aparece no terminal, uma vez |
| `login_attempts` | Hash do e-mail, erros seguidos e fim da espera | Vale também para e-mail sem conta. A linha sai no login certo ou depois de um dia |

As linhas ligadas a uma conta somem com ela, por regra do próprio banco.

### Endereços

Todos em `/api/v1`.

| Método e endereço | O que faz | Sem sessão? |
| ----------------- | --------- | ----------- |
| `POST /links/check` | Diz se um link ainda vale, e o tipo dele | Sim |
| `POST /accounts` | Cria a conta com o convite, o aceite e a confirmação de idade | Sim |
| `PUT /password` | Troca a senha com o link e encerra todas as sessões | Sim |
| `POST /sessions` | Entra | Sim |
| `GET /sessions` | Lista as sessões abertas e marca a atual | Não |
| `DELETE /sessions/current`, `/sessions/{session_id}` e `/sessions` | Sai, encerra uma ou encerra todas | Não |
| `GET /account` | E-mail, papel e se o autenticador está ligado | Não |
| `POST /account/authenticator` e `PUT /account/authenticator` | Cria a chave, e a liga com um código certo | Não |
| `GET /account/export` | Tudo o que o servidor guarda da conta | Não |
| `POST /account/deletion` | Exclui, com a senha e o código de quem ligou o autenticador | Não |

O link leva o código depois do `#`, como em `/invite#...`. O navegador não envia essa parte ao servidor, então ela não entra nos registros da hospedagem. O app a manda no corpo do pedido.

### Regras que evitam erro

- **O erro de senha precisa ser gravado antes da resposta.** Hoje um erro desfaz tudo o que o pedido gravou, e a contagem voltaria a zero. O serviço grava a contagem e só depois recusa
- **Um link só vale uma vez, mesmo com dois pedidos juntos.** A marca de uso é uma única instrução no banco, que só acha um link ainda livre. O código do autenticador usa a mesma ideia
- **E-mail sem conta demora o mesmo que senha errada.** O servidor confere uma senha falsa, para o tempo não dizer qual dos dois falhou
- **O Argon2id roda fora da fila principal,** com 19 MiB e 2 voltas, [o mínimo da OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). No ensaio, cada conferência levou cerca de 70 ms. Na fila principal, ela pararia os outros pedidos
- **O último uso da sessão é gravado no máximo uma vez por hora,** para uma leitura não virar sempre uma gravação
- **O limite de 10 conta convidados e convites ainda válidos,** com uma trava, para dois comandos juntos não passarem dele
- **Um pedido que grava só entra vindo do app.** Vale `Sec-Fetch-Site: same-origin`. Sem ele, o `Origin` precisa ser o endereço do app. Sem os dois, 403

### Configuração nova

| Nome | Para quê |
| ---- | -------- |
| `APP_URL` | Montar os links e conferir o `Origin` |
| `AUTHENTICATOR_SECRET` | Cifrar a chave do autenticador. No mínimo 32 caracteres. O valor de exemplo é recusado em produção |

Sem uma delas, o servidor não inicia e diz qual falta.

## Tarefas

```mermaid
flowchart LR
  C01(["C-01 Aprovar"]) --> A["C-02a Convite e conta"] --> B["C-02b Entrar e sair"]
  B --> C["C-02c Autenticador"] --> D["C-02d Senha nova"] --> E["C-02e Exportar e excluir"]
  E --> P["Publicar"] --> T["C-03 Telas"]
  S(["S-02 e S-05"]) --> P
```

Cada tarefa é uma branch e um PR. As cinco primeiras são no `trilhei-api`, uma por vez. Em todas, o teste vem antes do código, e o nome dele leva o número do critério. O `openapi.json` acompanha cada uma.

### C-02a: convite e conta

- **Branch:** `feat/invitations`
- **Arquivos:** `src/auth/` (novo), `src/config.py`, `src/api.py`, `src/main.py`, `migrations/versions/`, `migrations/env.py`, `pyproject.toml`, `uv.lock`, `compose.yaml`, `.env.example`, `tests/auth/`, `openapi.json` e `docs/`

- [ ] *Dado* um banco vazio, *quando* `poe create-owner --email` roda, *então* a conta existe sem senha e o link aparece uma vez. *Quando* roda de novo, *então* ele recusa
- [ ] CONTA-06.1 e 6. *Quando* `poe create-invitation` roda, *então* o link vale 7 dias, e o banco só tem o hash
- [ ] CONTA-06.2. *Dado* um convite vencido, um usado e um inventado, *quando* cada um é aberto, *então* as três respostas são iguais, fora o código do pedido
- [ ] CONTA-06.3. *Dado* 10 entre convidados e convites válidos, *quando* outro é pedido, *então* o comando recusa. Dois comandos juntos não passam de 10
- [ ] CONTA-06.4. *Dado* um pedido sem o aceite ou sem a confirmação de idade, *quando* ele chega, *então* a resposta é 422, e o convite continua valendo
- [ ] *Dado* dois pedidos juntos com o mesmo convite, *quando* chegam, *então* só uma conta nasce
- [ ] *Dado* um e-mail que já tem conta, *quando* o convite é usado, *então* a resposta é 409, e o convite continua valendo
- [ ] Senha de 15 a 128 caracteres. Uma senha comum ou igual ao e-mail é recusada com o motivo
- [ ] *Dado* um pedido vindo de outro site, ou sem dizer de onde vem, *quando* ele tenta gravar, *então* a resposta é 403

### C-02b: entrar e sair

- **Branch:** `feat/sessions`
- **Arquivos:** `src/auth/`, `migrations/versions/`, `tests/auth/`, `openapi.json` e `docs/`

- [ ] CONTA-03.1. *Dado* e-mail e senha certos, *quando* a pessoa entra, *então* a resposta traz o cookie `__Host-session`, com `Secure`, `HttpOnly`, `SameSite=Strict` e `Path=/`
- [ ] CONTA-03.2. *Dado* e-mail sem conta, senha errada ou código errado, *quando* a pessoa tenta, *então* as três respostas são o mesmo 401
- [ ] CONTA-03.3. *Dado* 5 erros seguidos, *quando* vem outra tentativa, *então* a resposta é 429, com o tempo de espera, mesmo com a senha certa. A espera dobra a cada erro novo, de 1 até 15 minutos, e o login certo a zera. Vale para e-mail com e sem conta
- [ ] CONTA-03.4. *Dado* uma conta em espera, *quando* uma sessão já aberta faz um pedido, *então* ela funciona
- [ ] CONTA-03.5. *Dado* uma conta com sessão, *quando* as tabelas são lidas, *então* não há senha nem identificador, só os hashes
- [ ] CONTA-03.6. *Dado* um cookie copiado, *quando* a pessoa sai e ele é usado, *então* a resposta é 401
- [ ] CONTA-03.7. *Quando* ela encerra todas, *então* nenhum cookie anterior funciona
- [ ] CONTA-03.11. *Dado* 7 dias sem uso, ou 30 dias de vida, *quando* o cookie é usado, *então* a resposta é 401, e a linha sai do banco
- [ ] *Dado* a sessão de outra conta, *quando* a pessoa tenta encerrá-la, *então* a resposta é 404

### C-02c: autenticador

- **Branch:** `feat/authenticator`
- **Arquivos:** os da C-02b, mais `src/config.py`, `.env.example` e `compose.yaml`

- [ ] *Dado* uma chave nova, *quando* a pessoa manda o código certo, *então* o autenticador liga. *Dado* um código errado, *então* ele continua desligado
- [ ] CONTA-03.9. *Dado* um código já usado, *quando* ele chega de novo, *então* é recusado, também com dois pedidos juntos
- [ ] CONTA-03.10. *Dado* a pessoa responsável sem autenticador, *quando* ela entra, *então* a sessão só serve para ligá-lo, por 10 minutos, e qualquer outro endereço responde 403
- [ ] *Dado* a tabela lida direto, *quando* se procura a chave, *então* ela está cifrada
- [ ] *Quando* `poe disable-authenticator --email` roda, *então* ele desliga e todas as sessões da conta terminam

### C-02d: senha nova

- **Branch:** `feat/password-link`
- **Arquivos:** os da C-02b

- [ ] CONTA-06.5. *Quando* `poe create-password-link --email` roda, *então* o link vale 1 hora e uma vez, e um link anterior da mesma conta deixa de valer
- [ ] CONTA-03.8. *Quando* a senha muda, *então* todas as sessões terminam, a espera acaba, e a senha antiga não entra
- [ ] *Dado* um convite, *quando* ele é usado para trocar senha, *então* a resposta é a de um link inválido, e o contrário também

### C-02e: exportar, excluir e conferência

- **Branch:** `feat/account-data`
- **Arquivos:** os da C-02b, mais o `README.md`

- [ ] CONTA-04.1. *Quando* a pessoa exporta, *então* recebe a conta e as sessões, sem hash, senha nem chave
- [ ] CONTA-04.2 e 3. *Dado* a senha errada, *quando* ela pede para excluir, *então* nada muda. *Dado* a certa, *então* nenhuma tabela tem linha da conta
- [ ] Um teste lê as tabelas do banco e falha se uma tabela ligada à conta ficar fora da exportação ou da exclusão. As tabelas da C-05 entram nele sozinhas
- [ ] Duas contas: um teste passa por todos os endereços do `openapi.json`, e a segunda nunca alcança algo da primeira
- [ ] *Dado* todos os testes da conta, *quando* os registros são lidos, *então* não há e-mail, senha, código, link nem cookie
- [ ] `poe check` inteiro, e o caminho completo com o contêiner de verdade: convite, conta, entrar, exportar e excluir

### C-03: telas

- **Repositório:** `trilhei-web`, na branch `feat/account-screens`
- **Pré-requisitos:** C-02e, S-05 e L-10
- **Antes do código:** as telas são mostradas com conteúdo real, nos dois idiomas, e a pessoa aprova

| Tela | O que tem |
| ---- | --------- |
| Convite | Aviso de privacidade, e-mail, senha, confirmação de 18 anos e botão de criar |
| Entrar | E-mail, senha e código opcional. Um erro só: "Email, password or code is wrong." |
| Senha nova | Senha e botão. Depois, volta para a de entrar |
| Conta, no menu da engrenagem | E-mail, autenticador, aparelhos conectados, sair, sair de todos, exportar e excluir |

- [ ] CONTA-04.4. *Quando* a conta é excluída, *então* as tarefas do aparelho continuam
- [ ] As telas em 320 px, pelo teclado, nos dois idiomas, e com o servidor fora do ar: o app segue abrindo, e a tela da conta diz que não deu
- [ ] Sem `VITE_TEST_SITE`, nenhum caminho leva à conta

## O que não entra

- **Limite geral de pedidos por conta:** vai para a C-05, onde há volume. No login, a espera por e-mail já limita
- **Número da conta excluída, guardado por 30 dias:** vai para a C-07, que cria as cópias onde ele é usado
- **Data da última sincronização:** vai para a C-05

## O que espera a hospedagem

| O quê | Tarefa |
| ----- | ------ |
| O cookie `__Host-session` atravessar o app nos dois sentidos, e `Sec-Fetch-Site` chegar ao servidor | S-03 |
| Recusar quem chama o servidor sem passar pelo app | S-04 |
| Tempo do Argon2id e do primeiro pedido na máquina da Vercel | S-02 |
| Rodar os comandos no banco de produção | Depois da S-02 |

Se o cookie não atravessar, a regra de conta continua servindo. Muda só como o app e a API ficam no mesmo endereço, e a especificação 13 já prevê a saída.

## O que não dá para testar aqui

- O Safari recusa cookie `Secure` em `http://localhost`. No iPhone, a conta só pode ser vista no endereço publicado
- O tempo igual para e-mail com e sem conta é medido com folga, porque a máquina de teste varia
