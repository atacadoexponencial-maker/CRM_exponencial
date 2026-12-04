# Prints da central de ajuda

A central de ajuda (`/ajuda`, série B64) mostra um print abaixo de alguns passos de
cada artigo. Enquanto o arquivo do print não existe, o artigo mostra no lugar um
**espaço reservado**: uma caixa tracejada "Print a adicionar", com o que o print deve
mostrar e o nome do arquivo.

## Como pôr ou trocar um print

1. Abra o artigo na central e veja, na caixa "Print a adicionar", o que o print deve
   mostrar e o **nome do arquivo** (ex.: `responder-conversa-1.png`).
2. Faça o print da tela do CRM.
3. Salve a imagem **com esse nome exato** na pasta `public/ajuda/prints/`.
4. Suba a mudança (commit e pull request). Depois do deploy, a imagem aparece no
   lugar da caixa. O texto do artigo não precisa mudar.

Para **trocar** um print, substitua o arquivo por outro com o mesmo nome.

## Como fazer um bom print

- **Formato:** PNG.
- **Tamanho:** 1600 × 1000 pixels (proporção 16:10) é o ideal. Outra proporção também
  funciona; a imagem aparece inteira, na largura do texto.
- **Peso:** até uns 300 KB por imagem, para a página abrir rápido.
- **Dados:** a central é **pública**: qualquer pessoa na internet abre os artigos e
  os prints, sem login. Use a empresa de teste ("[TESTE] Automações B11"). Nunca
  mostre nome, telefone ou conversa de cliente de verdade.
- **Tema:** claro, para todos os prints ficarem iguais.
- **Recorte:** mostre só a parte da tela de que o passo fala. Quanto menos coisa em
  volta, mais fácil de entender.

## Como saber o que falta

Tudo o que está na tabela abaixo e ainda não tem arquivo em `public/ajuda/prints/`
está faltando. Na central, é todo lugar onde aparece a caixa "Print a adicionar". No
código, `printsQueFaltam(arquivosNaPasta)`, em `src/lib/ajuda/central.ts`, devolve a
mesma lista.

## Prints previstos

| Arquivo | Artigo | Passo | O que o print deve mostrar |
|---|---|---|---|
| `conhecendo-o-menu-1.png` | Conhecendo o CRM: o que é cada item do menu | 1 | A tela do CRM no computador, com o menu aberto do lado esquerdo e todos os itens à vista. |
| `conhecendo-o-menu-2.png` | Conhecendo o CRM: o que é cada item do menu | 8 | O pé do menu, com o item “Central de ajuda” e o nome do usuário logo abaixo. |
| `seu-perfil-1.png` | Seu perfil: nome, senha e tema claro ou escuro | 2 | O menu do usuário aberto, mostrando “Tema” com as opções “Claro” e “Escuro”, “Meu perfil” e “Sair”. |
| `seu-perfil-2.png` | Seu perfil: nome, senha e tema claro ou escuro | 4 | A página “Meu perfil”, com “Dados do perfil” (nome e e-mail) e “Segurança” (troca de senha). |
| `tipos-de-conexao-1.png` | Os dois tipos de conexão: API Oficial e Canal direto | 1 | A tela “Conectar um número”, com os cartões “API Oficial da Meta” e “Canal direto (QR Code)” lado a lado. |
| `conectar-api-oficial-1.png` | Como conectar o número pela API Oficial da Meta | 3 | A tela “Conecte o WhatsApp Business”, com o botão azul “Continuar com o Facebook”. |
| `conectar-api-oficial-2.png` | Como conectar o número pela API Oficial da Meta | 4 | A tela “Antes de conectar”, com a lista do que muda no celular e o botão “Entendi, abrir a janela da Meta”. |
| `conectar-qr-code-1.png` | Como conectar o número pelo Canal direto (QR Code) | 2 | A tela “Conectar um número” com o cartão “Canal direto (QR Code)” escolhido e o aviso de risco logo abaixo. |
| `conectar-qr-code-2.png` | Como conectar o número pelo Canal direto (QR Code) | 3 | A janela do termo de responsabilidade do Canal direto, com a caixa “Eu li e entendi” e o botão “Aceitar e continuar”. |
| `conectar-qr-code-3.png` | Como conectar o número pelo Canal direto (QR Code) | 4 | A tela “Leia o código no aparelho”, com o QR Code, o tempo que falta para expirar e os passos “No celular”. |
| `cuidar-do-numero-1.png` | Desconectar, reconectar ou remover um número | 1 | A lista “Números conectados”, com o cartão de um número do Canal direto, o selo “Conectado” e os botões “Desconectar”, “Encerrar no aparelho” e “Remover”. |
| `responder-conversa-1.png` | Como responder uma conversa | 2 | A tela do Chat, com a caixa de entrada à esquerda e uma conversa aberta à direita. |
| `responder-conversa-2.png` | Como responder uma conversa | 3 | A parte de baixo da conversa, com uma resposta digitada no campo “Digite uma mensagem...”. |
| `responder-conversa-3.png` | Como responder uma conversa | 6 | O menu dos três pontinhos aberto em uma conversa em atendimento, mostrando “Etiquetas”, “Transferir” e “Resolver”. |
| `enviar-foto-audio-arquivo-1.png` | Como enviar foto, áudio e arquivo | 3 | O menu de anexar aberto, com as opções “Imagem”, “Documento” e “Vídeo”. |
| `enviar-foto-audio-arquivo-2.png` | Como enviar foto, áudio e arquivo | 5 | O campo de mensagem durante a gravação de um áudio, com os botões “Cancelar gravação” e “Enviar áudio”. |
| `mensagens-rapidas-1.png` | Como usar mensagens rápidas | 3 | A lista de mensagens rápidas aberta sobre o campo de mensagem, com o campo “Buscar mensagem rápida...”. |
| `etiquetas-1.png` | Como usar etiquetas | 2 | O menu dos três pontinhos aberto, com a lista de “Etiquetas” e uma etiqueta marcada. |
| `etiquetas-2.png` | Como usar etiquetas | 5 | A caixa de entrada com o filtro “Etiquetas” aberto e uma etiqueta escolhida. |
| `funil-e-etapas-1.png` | Entendendo o funil e as etapas | 2 | O Pipeline no funil de Entrada, com as colunas das etapas e alguns cartões. |
| `funil-e-etapas-2.png` | Entendendo o funil e as etapas | 5 | O painel de um cartão aberto, mostrando a etapa, o tempo na etapa, o histórico e as notas. |
| `mover-lead-de-etapa-1.png` | Como mover um lead de etapa | 3 | Um cartão sendo arrastado no Pipeline, com os atalhos “Ganho”, “Perdido” e “Excluir lead” na parte de baixo da tela. |
| `mover-lead-de-etapa-2.png` | Como mover um lead de etapa | 4 | O painel do cartão com a lista “Mover para etapa...” aberta. |
| `agendar-lembrete-1.png` | Como agendar um lembrete para um lead | 2 | O painel do cartão com o botão “Agendar tarefa” em destaque. |
| `agendar-lembrete-2.png` | Como agendar um lembrete para um lead | 4 | A janela “Agendar tarefa” preenchida, com a data, a hora e a nota. |
| `encontrar-contato-1.png` | Como encontrar um contato | 2 | A lista de Contatos com um nome digitado no campo “Buscar por nome ou número...”. |
| `encontrar-contato-2.png` | Como encontrar um contato | 5 | A ficha de um contato, com os dados, as tags, as observações e o histórico de compras. |
| `cadastrar-e-editar-contato-1.png` | Como cadastrar e editar um contato | 2 | A janela “Novo contato” preenchida com nome e WhatsApp. |
| `cadastrar-e-editar-contato-2.png` | Como cadastrar e editar um contato | 5 | A ficha do contato na parte das “Tags” e das “Observações”. |
| `usar-a-agenda-1.png` | Como usar a Agenda | 1 | A página “Minha Agenda” com um lembrete pendente e os botões “Conversa”, “Adiar” e “Feito”. |
| `usar-a-agenda-2.png` | Como usar a Agenda | 3 | A janela “Novo follow-up” preenchida com o contato, a data, a hora e a nota. |
| `entender-os-alertas-1.png` | Como usar a Central de Alertas | 1 | A Central de Alertas com um alerta “Lead sem resposta”, mostrando o nome do lead, a etapa e há quantos dias está sem atividade. |
| `entender-os-alertas-2.png` | Como usar a Central de Alertas | 5 | A janela “Ajustes dos alertas”, com os campos de dias de cada tipo de alerta. |
| `ler-o-dashboard-1.png` | Como ler o Dashboard | 1 | O Dashboard, com os números do alto, o “Funil de Entrada”, o quadro “Para hoje” e a lista “Esperando resposta”. |
| `criar-campanha-1.png` | Como criar uma campanha | 3 | A etapa 1 de “Nova campanha”, com o nome da campanha, o botão “Filtrar” e a lista de destinatários. |
| `criar-automacao-1.png` | Como criar uma automação | 2 | A janela “Modelos de automação”, com os modelos prontos e o botão “Usar modelo” em cada um. |
| `criar-automacao-2.png` | Como criar uma automação | 4 | O editor de automação, com o bloco “Gatilho” no meio da tela e os botões “Adicionar bloco”, “Testar com um contato”, “Salvar” e “Salvar e ativar” no alto. |
| `adicionar-usuarios-1.png` | Como adicionar usuários e escolher o papel | 2 | A janela “Adicionar usuário”, com nome, e-mail, senha temporária, papel e times. |
| `criar-etiquetas-e-mensagens-rapidas-1.png` | Como criar etiquetas e mensagens rápidas | 2 | A página “Etiquetas”, com a lista de etiquetas, a cor de cada uma e o número de conversas. |
| `criar-etiquetas-e-mensagens-rapidas-2.png` | Como criar etiquetas e mensagens rápidas | 4 | A página “Mensagens Rápidas”, com o atalho e o conteúdo de cada mensagem. |

## Como criar um lugar novo de print

Em `src/lib/ajuda/conteudo.ts`, acrescente `print: { arquivo, descricao, legenda }` ao
passo, com um nome de arquivo que ainda não exista, e inclua a linha na tabela acima.
Um teste (`src/test/central-de-ajuda-prints.test.tsx`) confere que a tabela e os
artigos dizem a mesma coisa.
