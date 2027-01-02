# Planos

A [especificação](../specs/README.md) diz o que o app deve fazer. O plano diz como construir, em que ordem e com quais testes. Nenhum código começa antes da aprovação do plano.

| Plano | Especificação | Situação |
| ----- | ------------- | -------- |
| [Trilhei Web, parte 1](https://github.com/trilhei/trilhei-web/blob/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/plans/trilhei-web-setup.md) | [12](../specs/12-trilhei-web.md) | Em andamento |
| [TypeScript e nomes em inglês](typescript-and-english-names.md) | [12, parte 2](../specs/12-trilhei-web.md#ordem-do-typescript) | Concluído em 30/12/2026 |
| [Inglês e português na tela](two-languages.md) | [12, parte 3](../specs/12-trilhei-web.md#dois-idiomas) | Em andamento |
| [Nome, endereço e passagem dos dados](name-and-address.md) | [12, partes 4 e 5](../specs/12-trilhei-web.md#entregas) | Aprovado em 31/12/2026 |
| [Conta no servidor](account.md) | [8, parte 3](../specs/08-account-and-sync.md#entregas) | Aprovado em 31/12/2026 |
| [Completar o que falta, parte 1](fill-in-the-blank.md) | [15](../specs/15-fill-in-the-blank.md) | Concluído em 30/12/2026 |

Os planos já entregues estão na [pasta original](https://github.com/trilhei/trilhei-web/tree/eb1bf758fe38f38ea43d4d32e4d15453092988d6/docs/plans).

## O que um plano tem

- A especificação que ele implementa, os arquivos que mudam e as tarefas em ordem
- Em cada tarefa, o teste que precisa falhar primeiro, como [Dado, Quando, Então](../specs/README.md#critérios-e-testes), o comando que confere e o que se espera
- O que depende da pessoa, e o que não dá para testar
- Durante a tarefa, só rodam os testes do que mudou. No fim da entrega, roda tudo (decisão 36)
