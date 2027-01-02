# Boas práticas

Como escrever código neste projeto. Os limites do que um assistente de IA pode fazer estão no [`AGENTS.md`](../AGENTS.md), e o mapa do código, em [`architecture.md`](architecture.md).

## Onde colocar cada coisa

| O que é | Onde vai |
| ------- | -------- |
| Regra de negócio (contas, datas, validação) | Função pura na pasta do assunto: `src/tasks/`, `src/pomodoro/`, `src/focuses/`, `src/backup/` |
| Mudança na lista de tarefas | Uma ação em `src/tasks/tasksReducer.ts`, exposta por `useTasks` |
| Leitura e gravação no navegador | O `storage.ts` da pasta, entregue às telas por um hook da área |
| Relógio, eventos e efeitos | Provider ou hook |
| Aparência e cliques | Componente em `src/components/`, sem regra de negócio dentro |
| Tela com endereço | `src/pages/`, com a rota em `src/router.tsx` |

## Código

- Função pura recebe o horário por parâmetro. `Date.now()` e `new Date()` sem argumento ficam em providers, hooks e componentes.
- Quem usa o localStorage recebe `storage` por parâmetro, para o teste passar outro.
- Leitura do navegador nunca confia no conteúdo: valida, usa o padrão quando falta algo e não derruba a tela.
- Falha ao gravar tarefas aparece para a pessoa. Nenhum erro some em silêncio quando há risco de perder dados.
- Estado novo é sempre uma cópia. Valor que dá para calcular a partir das tarefas não vira outro estado.
- Efeito que cria intervalo ou escuta evento devolve a limpeza.
- Nomes em inglês, com as palavras do [glossário](specs/14-engineering-rules.md#glossário). O Prettier cuida da forma (`npm run format`).
- Tipo estrito, sem `any`. Uma lista de valores dá o tipo, com `as const`, para os dois nunca discordarem.
- Comentário em português, e só quando explica um motivo que o código não mostra.
- Reaproveite o que existe antes de criar: `Button`, `Input`, `PageHeader`, `SortableList`, `src/lib/dates.ts`.
- Mude só o que a tarefa pede. Melhoria encontrada no caminho é avisada, e vira outro commit ou outra branch.

## Interface e acessibilidade

- Todo texto que aparece na tela, em aviso ou para leitor de tela vem de `src/language/`, nos dois idiomas, com singular e plural corretos. Uma frase é um texto inteiro, com os valores dentro. Os valores salvos ficam em inglês (`high`, `weekly`).
- Datas na tela usam as funções de `src/lib/dates.ts`, com o `locale` de `useLanguage()`, como "Dec 23" e "23 de dez".
- Funciona de 320 px de largura até o computador, sem rolagem lateral.
- Todo botão só com ícone tem `aria-label`, e o ícone tem `aria-hidden="true"`.
- Tudo o que se faz com o mouse também se faz com o teclado, com o foco visível.
- Cores vêm dos nomes de `tailwind.config.ts`, com os valores de cada tema em `src/index.css`: `tinta` nos textos, `cartao` nos blocos, `destaque` no que está escolhido, `sobre` no texto em cima de uma cor, `tomate` para foco e atraso, `folha` para concluído, `ambar` e `ceu` para prioridade média e baixa, e `painel` para o foco em andamento. `white` e cor fixa são proibidas, porque quebram nos temas escuros. Os nomes das cores ficam em português. Texto tem contraste de 4,5 para 1, e botão tem pelo menos 40 px. O teste `visual.spec.ts` confere os dois.
- Quem pede menos movimento no aparelho não vê animação nem transição. Uma regra única no `src/index.css` cuida disso, e o teste `visual.spec.ts` confere.
- A saída de uma atividade que ocupa a tela, como uma sessão de revisão, fica no canto superior direito, com contorno e sempre à vista.
- Cor nunca é a única informação: o ponto de prioridade também tem texto.
- Elemento novo, em qualquer tela, segue a seção ["Simples na tela"](constitution.md#simples-na-tela) da constituição. Na tela principal, ele também precisa ajudar a escolher ou a manter o foco. Uma parte nova do app entra em `AppBar.tsx`, e configuração, no menu da engrenagem.

## Segurança e privacidade

- Texto da pessoa é mostrado pelo React como texto. `dangerouslySetInnerHTML`, `innerHTML` e `eval` são proibidos.
- Nenhum dado sai do aparelho: sem requisição externa, análise de uso, fonte ou script de outro site.
- A CSP do `vercel.json` não é afrouxada para uma função passar. Procure outro caminho.
- Arquivo importado tem limite de tamanho, é validado e passa por `normalize`.
- Senha, token, `.env` e dado pessoal nunca entram em código, teste, commit ou PR.

## Testes

- Título e comentário do teste em português, dizendo o caso. O número do critério entra no título, como `WEB-03.2`.
- O teste vem antes do código e falha pelo motivo certo antes da implementação.
- Correção de bug começa por um teste que reproduz o bug.
- O teste verifica o que a pessoa vê ou o que fica salvo, e não detalhes internos.
- Teste não é apagado, pulado nem afrouxado para passar. Se o comportamento mudou de propósito, o commit explica.
- Teste intermitente é investigado até a causa. Repetir até passar não vale como correção.
- Para checar se um teste protege mesmo, quebre a regra de propósito em uma cópia e veja o teste falhar.
- Texto novo na tela aparece também no `portuguese.spec.ts`, que abre as telas em português em 320 e 390 px e acusa inglês, convite ou botão cortado e palavra quebrada.

## Pronto quando

- [ ] Resolve o problema pedido e respeita ["Simples na tela"](constitution.md#simples-na-tela): nada sobrando e nada que prenda a pessoa
- [ ] Tarefas no formato antigo continuam abrindo
- [ ] No fim da entrega, `npm test`, `npm run types`, `npm run lint`, `npm run format:check` e `npm run build` sem erros, e `npm run test:e2e` se a mudança aparece na tela
- [ ] Os seis jobs da verificação automática passaram no PR
- [ ] Conferido no navegador, em tamanho de computador e de celular
- [ ] Documentação atualizada no mesmo PR
- [ ] O que não foi testado está dito com todas as letras
