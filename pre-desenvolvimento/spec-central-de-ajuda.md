# Spec: Central de ajuda

> série: B64
> estado: aprovada em 02/12/2026

## Visão Geral

Pedido do Seteads em 02/12/2026. Quem usa o CRM não tem onde aprender a usar: hoje
existe só o "?" ao lado de alguns termos, que explica em uma frase (B48-15). A
mudança cria uma **central de ajuda** dentro do CRM, para o usuário final (Admin,
Gerente e Atendente), com textos simples de leitura e prints das telas. Não há vídeo
nesta entrega.

**Mudança de 03/12/2026:** a central é **pública e fica fora do CRM**, com layout
próprio (seção "Central pública, fora do CRM"). O que este texto diz sobre "dentro do
CRM" vale para o conteúdo e para o link do menu, não para onde a central mora.

A pessoa chega à central por um link com ícone no menu do CRM. Lá dentro ela escolhe
um tema, abre um artigo e lê o passo a passo, com um print ao lado de cada passo que
precisa de imagem.

Os prints ainda não existem. Por isso cada lugar de print nasce como um **espaço
reservado**: uma caixa que diz o que o print deve mostrar e qual é o nome do arquivo
esperado. Para pôr ou trocar um print, basta colocar o arquivo de imagem com esse
nome no lugar combinado; o texto do artigo não muda.

**Nada vai para a produção agora.** A entrega é um pull request em rascunho, e a
pessoa olha a central pela prévia da Vercel. O merge só acontece quando ela pedir.

### Alternativas consideradas

| Alternativa | O que é | Por que não foi a escolhida |
|---|---|---|
| A. Central fora do CRM | Um site separado (ou ferramenta pronta de base de conhecimento), com link saindo do CRM. | Outro lugar para manter, outro visual e outro endereço. O pedido é ver a central dentro do CRM, e os artigos são poucos. |
| B. Artigos editados por uma tela, guardados no banco | Um editor em que a equipe escreve e publica os artigos. | Pede tabela, permissão e editor de texto e imagem. É muito para a primeira versão; pode vir depois, se a equipe quiser escrever sem passar por código. |
| **C. Artigos dentro do próprio CRM, escritos junto com o código** (escolhida) | Os artigos são conteúdo fixo do CRM e os prints são arquivos de imagem numa pasta. | É o mais simples, não mexe no banco e aparece inteiro na prévia. |

## Páginas / Módulos

### Entrada para a central (menu do CRM)

**Descrição:** o caminho que leva qualquer usuário logado até a central.

**Componentes:**
- Item "Central de ajuda": link com ícone de interrogação, no pé do menu lateral,
  logo acima do nome do usuário. No celular, fica no mesmo lugar dentro do menu que
  abre pelo botão de menu.

**Comportamentos:**
- Abrir a central: clicar em "Central de ajuda" leva à página inicial da central.
- Ver o item com o menu recolhido: aparece só o ícone, com o nome ao passar o mouse.
- Abrir sem perder o lugar: a central abre em outra aba, e a tela do CRM em que a
  pessoa estava continua aberta (mudança de 03/12/2026).

**Critérios de aceite:**

#### CA-B64-01 — O menu tem o link "Central de ajuda" para todos os cargos · prova: automática

- **Dado** um usuário logado, com cargo Admin, Gerente ou Atendente
- **Quando** ele olha o menu do CRM
- **Então** vê o item "Central de ajuda", e o link dele leva à página inicial da central

#### CA-B64-02 — Com o menu recolhido, o item continua lá, só com o ícone · prova: automática

- **Dado** o menu lateral recolhido
- **Quando** o usuário olha o pé do menu
- **Então** vê o ícone da central de ajuda, que tem o nome "Central de ajuda" e leva à
  página inicial da central


### Página inicial da central

**Descrição:** mostra os temas e os artigos de cada um, e deixa procurar por palavra.

**Componentes:**
- Título "Central de ajuda" e uma frase curta dizendo para que ela serve.
- Campo de busca "Buscar na ajuda".
- Lista de temas. Cada tema tem nome, uma frase de descrição e os artigos dele, cada
  artigo com título e resumo de uma linha.
- Aviso de busca sem resultado.

**Temas e artigos da primeira versão** (suposição SUP-B64-02):

| Tema | Artigos |
|---|---|
| Primeiros passos | Conhecendo o CRM: o que é cada item do menu · Seu perfil: nome, senha e tema claro ou escuro |
| Atendimento no WhatsApp (Chat) | Como responder uma conversa · Como enviar foto, áudio e arquivo · Como usar mensagens rápidas · Como usar etiquetas |
| Leads no funil (Pipeline) | Entendendo o funil e as etapas · Como mover um lead de etapa · Como agendar um lembrete para um lead |
| Contatos | Como encontrar um contato · Como cadastrar e editar um contato |

**Comportamentos:**
- Ver os temas: a página lista todos os temas, na ordem da tabela, com os artigos de
  cada um.
- Abrir um artigo: clicar no título de um artigo abre o artigo.
- Buscar: ao digitar no campo de busca, a lista mostra só os artigos que têm o texto
  digitado no título, no resumo ou no corpo. A busca não liga para maiúscula,
  minúscula nem acento ("etiqueta" acha "Etiquetas"; "audio" acha "áudio").
- Limpar a busca: apagar o texto do campo volta a mostrar todos os temas.
- Busca sem resultado: a página avisa que não achou nada e mostra um botão para
  limpar a busca.

**Critérios de aceite:**

#### CA-B64-04 — A página inicial mostra todos os temas com os artigos · prova: automática

- **Dado** um usuário logado na página inicial da central
- **Quando** a página carrega
- **Então** ele vê os quatro temas da tabela, cada um com a descrição e com o título e
  o resumo de cada artigo, e cada título é um link para o artigo

#### CA-B64-05 — A busca mostra só os artigos que têm a palavra · prova: automática

- **Dado** a página inicial da central
- **Quando** o usuário digita "etiqueta" no campo de busca
- **Então** a lista mostra o artigo "Como usar etiquetas" e deixa de mostrar os artigos
  que não têm essa palavra no título, no resumo nem no corpo

#### CA-B64-06 — A busca não liga para acento nem para maiúscula · prova: automática

- **Dado** a página inicial da central
- **Quando** o usuário digita "AUDIO"
- **Então** a lista mostra o artigo "Como enviar foto, áudio e arquivo"

#### CA-B64-07 — Busca sem resultado avisa e deixa limpar · prova: automática

- **Dado** a página inicial da central
- **Quando** o usuário digita um texto que não existe em nenhum artigo
- **Então** a página mostra "Nenhum artigo encontrado" com o texto buscado e um botão
  "Limpar busca"; ao clicar nele, o campo esvazia e todos os temas voltam

### Página do artigo

**Descrição:** o texto de ajuda de um assunto, em passos curtos, com os prints.

**Componentes:**
- Caminho de volta: "Central de ajuda › [nome do tema]", em que "Central de ajuda" é
  um link para a página inicial.
- Título do artigo e uma frase de abertura dizendo o que a pessoa vai aprender.
- Passos numerados, em frases curtas e linguagem do dia a dia. Dicas e avisos em
  destaque quando houver.
- Prints, cada um logo abaixo do passo a que pertence, com legenda.
- "Outros artigos deste tema": links para os demais artigos do mesmo tema.
- Link "Voltar para a central de ajuda" no fim.

**Comportamentos:**
- Ler o artigo: a pessoa lê o passo a passo de cima para baixo.
- Voltar à central: clicar em "Central de ajuda" no caminho de volta, ou no link do
  fim, leva à página inicial.
- Ir a outro artigo do tema: clicar em um dos "Outros artigos deste tema" abre esse
  artigo.
- Abrir um endereço de artigo que não existe: a página diz que o artigo não foi
  encontrado e oferece o link de volta para a central.
- Entrar sem login: a central e os artigos abrem para qualquer pessoa, sem login
  (mudança de 03/12/2026; ver "Central pública, fora do CRM").

**Critérios de aceite:**

#### CA-B64-08 — O artigo mostra título, abertura, passos e caminho de volta · prova: automática

- **Dado** um usuário logado
- **Quando** ele abre o artigo "Como responder uma conversa"
- **Então** vê o título, a frase de abertura, os passos numerados e o caminho
  "Central de ajuda › Atendimento no WhatsApp (Chat)", em que "Central de ajuda" leva
  à página inicial da central

#### CA-B64-09 — O artigo lista os outros artigos do mesmo tema · prova: automática

- **Dado** o artigo "Como responder uma conversa" aberto
- **Quando** o usuário chega ao fim do texto
- **Então** vê os links dos outros três artigos do tema Chat, não vê link para o
  próprio artigo, e vê o link "Voltar para a central de ajuda"

#### CA-B64-10 — Endereço de artigo que não existe mostra "não encontrado" · prova: automática

- **Dado** um usuário logado
- **Quando** ele abre o endereço de um artigo que não existe
- **Então** a página avisa que o artigo não foi encontrado, em vez de abrir um artigo
  vazio


#### CA-B64-12 — Todo artigo da primeira versão está completo · prova: automática

- **Dado** os onze artigos da tabela de temas
- **Quando** cada um é conferido
- **Então** todos têm título, resumo, frase de abertura e ao menos três passos; nenhum
  endereço de artigo se repete; e todo artigo pertence a um tema que existe

#### CA-B64-13 — Os textos estão fáceis de ler e batem com as telas do CRM · prova: manual

- **Dado** a prévia da Vercel com a central aberta
- **Quando** o Seteads lê os artigos
- **Então** aprova a linguagem e confirma que os passos descrevem as telas como elas
  são (ou aponta o que corrigir)

### Prints e espaços reservados

**Descrição:** onde cada print entra no artigo e como ele é posto ou trocado depois.

**Componentes:**
- Print: a imagem da tela, com legenda embaixo e um texto que descreve a imagem para
  quem usa leitor de tela.
- Espaço reservado: caixa tracejada, do tamanho de um print, que aparece no lugar do
  print enquanto a imagem não existe. Mostra o rótulo "Print a adicionar", a descrição
  do que o print deve mostrar e o nome do arquivo esperado.
- Guia para quem cuida dos prints: um texto curto no repositório explicando onde pôr
  as imagens, como nomear e qual tamanho usar, e a lista dos prints que faltam.

**Comportamentos:**
- Ver o espaço reservado: quando o print de um passo ainda não foi posto, a pessoa vê
  o espaço reservado naquele lugar, e o resto do artigo aparece normalmente.
- Pôr um print: colocar a imagem com o nome esperado na pasta dos prints faz ela
  aparecer no lugar do espaço reservado, sem mexer no texto do artigo.
- Trocar um print: substituir o arquivo por outro com o mesmo nome troca a imagem no
  artigo.
- Ampliar um print: clicar no print abre a imagem em tamanho cheio em outra aba.
- Saber o que falta: a lista de prints que faltam mostra, para cada um, o artigo, o
  nome do arquivo e o que ele deve mostrar.

**Critérios de aceite:**

#### CA-B64-14 — Print que ainda não existe vira espaço reservado com as instruções · prova: automática

- **Dado** um artigo com um print cujo arquivo de imagem ainda não foi posto
- **Quando** o usuário abre o artigo
- **Então** no lugar do print aparece a caixa "Print a adicionar", com a descrição do
  que o print deve mostrar e o nome do arquivo esperado, e nenhuma imagem quebrada

#### CA-B64-15 — Print que existe aparece com legenda e descrição · prova: automática

- **Dado** um artigo com um print cujo arquivo de imagem existe
- **Quando** o usuário abre o artigo
- **Então** vê a imagem com a legenda, a imagem tem texto de descrição, o clique nela
  abre a imagem em outra aba, e o espaço reservado não aparece

#### CA-B64-16 — Cada print tem nome de arquivo único e descrição · prova: automática

- **Dado** todos os prints previstos nos onze artigos
- **Quando** são conferidos
- **Então** nenhum nome de arquivo se repete, todo print tem descrição e legenda, e
  todo artigo tem ao menos um print previsto

#### CA-B64-17 — A lista de prints que faltam bate com os artigos · prova: automática

- **Dado** os prints previstos nos artigos e os arquivos de imagem que já existem
- **Quando** a lista de prints que faltam é gerada
- **Então** ela traz exatamente os prints sem arquivo, cada um com o artigo, o nome do
  arquivo e a descrição

#### CA-B64-18 — O artigo e os espaços dos prints ficam bem no computador e no celular · prova: manual

- **Dado** a prévia da Vercel
- **Quando** o Seteads abre um artigo no computador e no celular
- **Então** aprova o visual dos passos e dos prints: texto legível e espaços reservados
  claros (ou aponta o que corrigir). A central é sempre clara (03/12/2026), então o
  tema escuro saiu desta conferência

### Central pública, fora do CRM

**Descrição:** pedido do Seteads em 03/12/2026, depois de ver a primeira prévia: a
central não fica dentro do CRM (com o menu do CRM em volta e atrás do login). Ela é
uma página pública, com layout próprio de central de ajuda, como é o costume.

**Componentes:**
- Cabeçalho da central: a logo, o nome "Central de ajuda" (que leva à página inicial
  da central) e o botão "Ir para o CRM".
- Faixa de abertura na página inicial: o título e a busca em destaque, no centro.
- Rodapé: o nome do produto e os links da política de privacidade e dos termos.

**Comportamentos:**
- Abrir sem login: qualquer pessoa com o endereço abre a central e os artigos.
- Ir para o CRM: o botão "Ir para o CRM" leva ao CRM (quem não está logado cai no
  login, como sempre).
- Voltar ao início da central: clicar na logo ou em "Central de ajuda", no cabeçalho.
- Abrir pelo CRM: o item "Central de ajuda" do menu do CRM abre a central em outra aba.
- Tema: a central é sempre clara, como as outras páginas públicas, qualquer que seja
  o tema que a pessoa usa no CRM.

**Critérios de aceite:**

#### CA-B64-19 — A central e os artigos abrem sem login · prova: automática

- **Dado** alguém que não está logado
- **Quando** abre o endereço da central, de um artigo ou de um print
- **Então** a página abre, sem ser levado à tela de login

#### CA-B64-20 — A central tem cabeçalho próprio, sem o menu do CRM · prova: automática

- **Dado** a central aberta, na página inicial ou em um artigo
- **Quando** a pessoa olha a página
- **Então** vê o cabeçalho com a logo, "Central de ajuda" (link para a página inicial
  da central) e o botão "Ir para o CRM" (link para o CRM), vê o rodapé com os links da
  política de privacidade e dos termos, e não vê o menu do CRM

#### CA-B64-21 — O item do menu do CRM abre a central em outra aba · prova: automática

- **Dado** um usuário logado no CRM
- **Quando** ele clica em "Central de ajuda", no menu
- **Então** a central abre em outra aba, e a tela do CRM em que ele estava continua aberta

#### CA-B64-22 — O layout da central pública está aprovado · prova: manual

- **Dado** a prévia da Vercel, sem login
- **Quando** o Seteads abre a página inicial e um artigo, no computador e no celular
- **Então** aprova o layout da central pública (ou aponta o que corrigir)

### Critérios retirados

Com a central pública (03/12/2026), dois critérios deixaram de valer. Os códigos não
são reaproveitados:

- O critério "Dentro da central, o item do menu fica destacado" (código CA-B64-03)
  saiu: a central não mostra mais o menu do CRM. No lugar, o item abre em outra aba.
- O critério "Sem login, a central leva ao login" (código CA-B64-11) saiu: a central
  agora abre sem login.

## Fora de escopo

- Vídeos.
- Os prints de verdade: esta entrega traz só os espaços reservados. Os prints entram
  depois, pela pasta combinada.
- Tela para escrever ou editar artigos, e artigos guardados no banco.
- Artigos diferentes por cargo: todos os cargos veem os mesmos artigos.
- Artigos de Configurações, Campanhas, Automações, Catálogo, Agenda, Alertas,
  Relatórios e Dashboard. Ficam para uma próxima leva.
- Trocar o "?" que já existe ao lado dos termos, ou ligá-lo aos artigos.
- Contato com suporte (chat, formulário, WhatsApp) e avaliação "este artigo ajudou?".
- Merge e publicação na produção: só quando o Seteads pedir.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| SUP-B64-01 | A central fica dentro do CRM, só para quem está logado, e todos os cargos veem os mesmos artigos. | invalidada | A central é pública e fica fora do CRM, com layout próprio; todos veem os mesmos artigos. Seteads, 03/12/2026. |
| SUP-B64-02 | A primeira versão tem os quatro temas e os onze artigos da tabela (Primeiros passos, Chat, Pipeline e Contatos). | confirmada | Seteads, 02/12/2026 (aprovou o desenho no chat) |
| SUP-B64-03 | O link fica no pé do menu lateral, acima do nome do usuário, com ícone de interrogação e o texto "Central de ajuda". | confirmada | Seteads, 02/12/2026 (aprovou o desenho no chat) |
| SUP-B64-04 | Os artigos são escritos junto com o código do CRM (alternativa C); para mudar um texto, pede-se a mudança, como em qualquer tela. | confirmada | Seteads, 02/12/2026 (aprovou o desenho no chat) |
| SUP-B64-05 | Os textos dos artigos são escritos a partir das telas como estão hoje no código; o Seteads revisa a linguagem e os passos na prévia (CA-B64-13). | confirmada | Seteads, 02/12/2026 (aprovou o desenho no chat) |
| SUP-B64-06 | A busca é simples: procura a palavra digitada no título, no resumo e no corpo dos artigos, sem ordenar por relevância. | confirmada | Seteads, 02/12/2026 (aprovou o desenho no chat) |

## Perguntas em aberto

Nenhuma.

## Ampliação de 03/12/2026: mais temas e artigos

Pedido do Seteads em 03/12/2026: a central estava curta e não ensinava a conectar o
número nem explicava os dois tipos de conexão. A tabela de temas passa a ter oito temas
e 22 artigos. Onde os critérios CA-B64-04, CA-B64-12 e CA-B64-16 dizem "quatro temas" e
"onze artigos", leia-se "todos os temas e artigos da tabela".

| Tema novo | Artigos |
|---|---|
| Conectar o WhatsApp | Os dois tipos de conexão: API Oficial e Canal direto · Como conectar o número pela API Oficial da Meta · Como conectar o número pelo Canal direto (QR Code) · Desconectar, reconectar ou remover um número |
| Rotina: Agenda, Alertas e Dashboard | Como usar a Agenda · Como usar a Central de Alertas · Como ler o Dashboard |
| Campanhas e automações | Como criar uma campanha · Como criar uma automação |
| Equipe e ajustes | Como adicionar usuários e escolher o papel · Como criar etiquetas e mensagens rápidas |

Fica com espaço reservado só o print `conectar-qr-code-3.png` (a tela do QR Code), que
depende de um número de verdade em pareamento.

Ainda sem artigo, para uma próxima leva: Catálogo e Pedidos, Relatórios, Templates,
Funis personalizados, Campos personalizados, Times, Permissões, dados da Empresa, saúde
e ritmo do número, registrar compra e funil de Recompra.
