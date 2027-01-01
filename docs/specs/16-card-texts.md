# Textos dos cartões que ainda confundem

**Número:** 16. **Tarefa:** [R-01](../tasks.md#app-textos-dos-cartões), que mostra a situação. Pedida pela pessoa em 31/12/2026. É uma correção de conteúdo, então segue uma forma curta, sem histórias e sem linha no roadmap.

## Problema

**Em 15 cartões prontos, a explicação não ajuda quem errou, ou a frase deixa dúvida sobre a resposta.** Nenhum deles marca como certo o que é errado.

Cada alternativa de um cartão guarda um motivo, no campo `reason`. O mesmo motivo aparece em dois exercícios:

- **"Multiple choice":** ao lado da pergunta e das quatro alternativas
- **"True or false":** só com a frase, do campo `statement`, sem a pergunta e sem as alternativas (decisão 83)

Os motivos foram escritos para o primeiro caso. Lidos só com a frase, alguns falam de outra coisa, dão um conselho ou repetem o que ela disse. Exemplo, no cartão `fs04-q2`:

> Verdadeiro ou falso: um valor `unknown` precisa ter o tipo verificado antes do uso?
>
> Certo. O `any`, ao contrário, desliga a checagem.

A pergunta era sobre o `unknown`, e a pessoa continua sem saber por que ele exige a verificação.

Eles foram achados na leitura das 938 frases, na revisão do [PR 42](https://github.com/trilhei/trilhei-web/pull/42). Outros 12 cartões, com problemas maiores, foram corrigidos nele. Os 15 desta página são os que sobraram.

## O que muda

**Só os 15 textos da [lista](#os-15-textos), em `src/cards/ready/`.** São 13 motivos e 2 frases.

## O que não muda

- O `id`, a pergunta, o texto das alternativas, a resposta certa, o nível, a fonte e a ordem dos cartões. O `id` guarda o progresso da pessoa
- Os outros 650 cartões
- As telas, o código e os testes
- O app anterior, que só recebe correção de erro grave (decisão 64)

## Critérios de aceite

**TEXTO-01**

1. O sistema DEVE ter, nos 15 cartões, os textos de "Trocar por", sem outra diferença nos arquivos
2. QUANDO a pessoa responde em "True or false", o sistema DEVE mostrar um motivo que explica a frase sem a ajuda da pergunta e das alternativas
3. QUANDO a pessoa responde o mesmo cartão em "Multiple choice", o sistema DEVE mostrar um motivo que também explica a alternativa
4. ENQUANTO um cartão tem revisões gravadas, o sistema DEVE manter a data e o passo delas depois da troca

Não há teste novo. O PR diz como cada critério foi conferido: o 1 pelo `git diff`, o 2 e o 3 pela leitura e pela tela, e o 4 porque nenhum `id` mudou.

## Os 15 textos

O texto de "Trocar por" é o final. Ele é copiado como está, com as crases. No JSON, cada aspa dentro do texto é escrita como `\"`.

Os 15 foram postos nos arquivos antes desta página ser escrita, e os testes de `tests/unit/cards` passaram. Depois, a mudança foi desfeita.

### Motivos que não explicam a frase

**1. `fs14-q4`**, em `arquitetura.json`, alternativa certa, campo `reason`

- **Problema:** A frase fala só do cache. O motivo começa pelo fallback, que não está nela, e não diz por que o cache prende a versão antiga.
- **Hoje:** Sem fallback, atualizar uma rota interna dá 404. Com o cache errado, a pessoa fica presa na versão antiga.
- **Trocar por:** Um `index.html` velho no cache aponta para os arquivos antigos. Sem fallback, atualizar uma rota interna dá 404.

**2. `fs19-q3`**, em `arquitetura.json`, alternativa certa, campo `reason`

- **Problema:** "Semântica vem de graça" é vago: não diz o que a pessoa ganha nem o que falta em uma `<div>`.
- **Hoje:** Semântica vem de graça no elemento correto.
- **Trocar por:** O navegador já sabe que é um botão. Em uma `<div>`, foco, teclado e papel precisam ser feitos à mão.

**3. `banco-nulo`**, em `banco.json`, alternativa certa, campo `reason`

- **Problema:** "O resultado é desconhecido" não diz de qual comparação fala, e o fim repete a frase.
- **Hoje:** NULL quer dizer sem valor, e o resultado é desconhecido. O certo é `telefone IS NULL`.
- **Trocar por:** Comparar com NULL dá desconhecido, e o WHERE só traz o que é verdadeiro. Para achar linhas sem valor, use `IS NULL`.

**4. `banco-paginacao`**, em `banco.json`, alternativa certa, campo `reason`

- **Problema:** O motivo ensina a alternativa, mas não diz por que o banco precisa percorrer as linhas.
- **Hoje:** Guardar o último item e pedir os seguintes, com WHERE, evita esse trabalho.
- **Trocar por:** Nada diz ao banco onde está a linha 100.001, então ele conta uma a uma. Filtrar pelo último item visto, com WHERE, evita isso.

**5. `est-conjunto`**, em `estruturas.json`, alternativa certa, campo `reason`

- **Problema:** O O(n) aparece sem dizer de onde vem: a frase fala só do conjunto, e o O(n) é da lista.
- **Hoje:** A conferência passa de O(n) para O(1), em média.
- **Trocar por:** O conjunto calcula onde o item estaria e olha só ali. A lista é percorrida item por item, em O(n).

**6. `fs13-q4`**, em `nextjs.json`, alternativa certa, campo `reason`

- **Problema:** A frase é sobre o `updateTag`, e o motivo explica só o `revalidateTag`.
- **Hoje:** O `revalidateTag(tag, "max")` ainda entrega o dado velho enquanto atualiza.
- **Trocar por:** O `updateTag` expira o dado guardado, e a próxima leitura espera o novo. O `revalidateTag(tag, "max")` ainda entrega o velho enquanto atualiza.

**7. `fs10-q3`**, em `react.json`, alternativa certa, campo `reason`

- **Problema:** É um conselho. Falta dizer por que quem consome renderiza de novo.
- **Hoje:** Por isso não junte tudo num Context só.
- **Trocar por:** O React renderiza de novo cada componente que lê o valor. Por isso, não junte tudo em um Context só.

**8. `fs04-q2`**, em `typescript.json`, alternativa certa, campo `reason`

- **Problema:** A frase é sobre o `unknown`, e o motivo explica só o `any`.
- **Hoje:** O `any`, ao contrário, desliga a checagem.
- **Trocar por:** O `unknown` aceita qualquer valor, e o TypeScript só libera o uso depois da verificação. O `any` desliga a checagem.

**9. `fs09-q5`**, em `typescript.json`, alternativa certa, campo `reason`

- **Problema:** O motivo fala de uma configuração e não diz por que o `import type` some.
- **Hoje:** Com `verbatimModuleSyntax`, é obrigatório para imports só de tipo.
- **Trocar por:** Um tipo só existe durante a checagem. Por isso, o `import type` é apagado quando o JavaScript é gerado.

### Motivos que só repetem a frase

**10. `eng-monolito`**, em `engenharia.json`, alternativa certa, campo `reason`

- **Problema:** O motivo repete a frase, que já diz "uma unidade só" e "bem dividido por dentro".
- **Hoje:** Mudar uma parte exige publicar o conjunto, mesmo que ele esteja bem dividido por dentro.
- **Trocar por:** Os módulos organizam o código, mas rodam juntos no mesmo programa. Mudar um exige publicar todos.

**11. `fs17-q5`**, em `ferramentas.json`, alternativa certa, campo `reason`

- **Problema:** O motivo repete a frase, que já diz "começar do mesmo estado".
- **Hoje:** Cada execução começa do mesmo estado, então o resultado não depende da anterior.
- **Trocar por:** O banco é criado do zero a cada vez, então nada sobra da execução anterior. Os dados reais ficam de fora.

**12. `mat-injetora`**, em `matematica.json`, alternativa certa, campo `reason`

- **Problema:** O motivo repete a definição que está na frase.
- **Hoje:** Entradas diferentes dão saídas diferentes. Um hash curto não garante isso, e a colisão precisa de tratamento.
- **Trocar por:** A função que dobra um número é injetora: só o 3 leva ao 6. Um hash curto não é, e a colisão entre duas entradas precisa de tratamento.

### Textos que dão margem a discussão

**13. `seg-revogar`**, em `seguranca.json`, alternativa certa, campo `statement`

- **Problema:** Nem todo token traz o cargo dentro dele. Quem sabe disso pode responder "falso" com razão.
- **Hoje:** Um token continua com o cargo antigo até vencer, mesmo que a pessoa já o tenha perdido.
- **Trocar por:** Um token que traz o cargo gravado continua com o cargo antigo até vencer, mesmo que a pessoa já o tenha perdido.

**14. `so-executar`**, em `sistemas.json`, alternativa certa, campo `statement`

- **Problema:** "Não basta: falta a permissão" parece dizer que ela sempre falta. O certo é que ela também é necessária.
- **Hoje:** Ser dono de um script não basta para rodá-lo com `./`: falta a permissão de execução.
- **Trocar por:** Ser dono de um script não basta para rodá-lo com `./`: também é preciso ter a permissão de execução.

**15. `fs14-q1`**, em `arquitetura.json`, alternativa falsa "SPA que chama a API", campo `reason`

- **Problema:** O fim "mesmo que por um proxy" é discutível: atrás de um proxy, o navegador não alcança a API diretamente.
- **Hoje:** O navegador fala com a API, mesmo que por um proxy.
- **Trocar por:** Quem chama a API é o próprio navegador, então ela precisa estar ao alcance dele.

## Passo a passo

1. Criar a branch `fix/card-texts` a partir da `main`
2. Trocar os 15 textos. Cada cartão ocupa uma linha do arquivo, e o `id` o localiza
3. Conferir com `git diff --stat`: 11 arquivos, com 15 linhas trocadas
4. Rodar `npx prettier --check src/cards/ready` e `npx vitest run tests/unit/cards tests/integration/pages/review.test.tsx`
5. Rodar a verificação inteira, com os comandos do `CLAUDE.md`
6. Com `npm run dev`, abrir estes dois cartões em "True or false" e em "Multiple choice". A sessão sorteia a ordem, então pode ser preciso passar por outros do tema. O PR não precisa de imagem, porque só o texto muda
   - `fs04-q2`: `/review/typescript`, tema "TypeScript tipos"
   - `so-executar`: `/review/sistemas`, tema "Arquivos e permissões"
7. Abrir o PR e pedir a revisão do segundo agente

**Se um texto de "Hoje" não estiver no arquivo,** outra pessoa já mexeu nele. O agente pula esse cartão, faz os outros e avisa no PR. A tarefa continua "A fazer" até a pessoa decidir o que fazer com ele.

**Se um teste falhar,** o teste não é afrouxado. O agente para e mostra qual regra o texto quebrou.

## Regras de um texto de cartão

Os testes de `tests/unit/cards/ready.test.ts` conferem só uma parte delas. As outras dependem da leitura.

| Regra | O teste confere? |
| ----- | ---------------- |
| A frase tem até 130 caracteres, termina com ponto e é uma afirmação. O app a transforma em pergunta | Sim |
| A frase falsa afirma uma coisa só. Um fato certo com um motivo errado deixa dúvida sobre o que julgar | Em parte, por "porque" e "o motivo" |
| As palavras não entregam a resposta: "pode" e "costuma" não ficam só nas verdadeiras, nem "sempre" e "basta" só nas falsas | Sim |
| O motivo diz por que a frase é verdadeira ou falsa, sem depender da pergunta | Em parte, pela primeira palavra |
| O motivo não repete a frase | Só quando é idêntico |
| O motivo serve nos dois exercícios | Não |

## Fora do escopo

- Procurar outros textos para melhorar. Se o agente notar um, ele anota no PR e não mexe
- Criar cartões, assuntos ou trilhas, que são [limites do app](../product.md#limites-do-app)
- Traduzir os cartões (decisão 69)
