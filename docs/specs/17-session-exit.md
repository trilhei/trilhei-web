# Sair da sessão de revisão

**Tarefa:** [R-02](../tasks.md#app-tela-da-revisão), que mostra a situação. Pedida pela pessoa em 31/12/2026, que escolheu a posição depois de ver as opções na tela. É um ajuste de tela, então segue uma forma curta, sem linha no roadmap.

## Problema

**Quem quer parar no meio de uma sessão precisa procurar a saída.** "End session" é um texto cinza no fim da página, e desce ainda mais quando a explicação aparece. Nenhum documento dizia onde ele fica.

Só mudar o botão para o topo não basta. Em 80 cartões de "Multiple choice", em telas de celular, o topo ficou fora da tela em 51 quando o cartão seguinte abriu.

## O que muda

| | Antes | Depois |
| - | ----- | ------ |
| Lugar | No fim da página | No canto superior direito, ao lado do nome do assunto |
| Aparência | Texto cinza | Botão com contorno |
| Ao rolar a tela | Some | A barra com a seta, o nome e o botão continua no topo |
| Nome do assunto, em telas com menos de 640 px | 24 px | 16 px, e 14 px em telas com menos de 360 px, para caber ao lado do botão sem quebrar palavra, mesmo com uma letra mais larga |
| Nome de um assunto importado muito longo | Inteiro | Até duas linhas durante a sessão. Nas escolhas ele continua inteiro |
| Aviso de que as mudanças não foram salvas | Preso no topo | No começo da página durante a sessão, para não cobrir o botão. Fora dela, continua preso |

Vale para toda sessão: a de um assunto, a de todos os assuntos, a dos cartões do dia e as de "Fill in the blank".

## O que não muda

- O texto do botão e para onde ele leva: as escolhas do assunto ou, na sessão aberta por Today, as tarefas
- A seta "Back", que volta para a tela anterior
- As respostas já dadas continuam salvas, e por isso não há pergunta de confirmação
- A tela das escolhas e a do fim da sessão, que já têm os próprios botões

## Critérios de aceite

**SAIR-01**

1. ENQUANTO há uma sessão em andamento, o sistema DEVE mostrar "End session" no canto superior direito, uma vez só
2. QUANDO a pessoa rola a tela ou passa para outro cartão, o sistema DEVE manter o botão visível, sem cobrir a pergunta que recebe o foco
3. QUANDO a pessoa toca no botão, o sistema DEVE sair na hora e manter as respostas dadas
4. ENQUANTO a pessoa está nas escolhas ou no fim da sessão, o sistema NÃO DEVE mostrar o botão
5. O sistema DEVE mostrar o botão inteiro e o nome do assunto sem palavra quebrada, de 320 px até o computador, nos dois idiomas

## Fora do escopo

- Uma pergunta antes de sair
- Mudar a seta "Back"
- O botão do foco, "End focus", que continua na linha do tempo
