// B64-01 e B64-02: o conteúdo da central de ajuda. É texto fixo do CRM, escrito aqui mesmo:
// para mudar um artigo, mude este arquivo. Este arquivo não importa nada, de propósito,
// para poder ser lido por qualquer tela ou teste.
//
// Como escrever: frases curtas, um passo por ação, o nome do botão entre aspas como
// aparece na tela.

/** B64-02: o print de um passo. O arquivo de imagem fica em `public/ajuda/prints/`. */
export interface PrintDeAjuda {
  /** Nome do arquivo de imagem, único na central. Ex.: "responder-conversa-1.png". */
  arquivo: string
  /** O que o print deve mostrar. Aparece no espaço reservado e descreve a imagem para leitor de tela. */
  descricao: string
  /** Texto curto mostrado embaixo do print. */
  legenda: string
}

export interface PassoDeAjuda {
  /** O que a pessoa faz neste passo. */
  texto: string
  /** Dica curta, mostrada em destaque logo abaixo do passo. */
  dica?: string
  /** Print mostrado logo abaixo do passo. Enquanto o arquivo não existe, aparece o espaço reservado. */
  print?: PrintDeAjuda
}

export interface ArtigoDeAjuda {
  /** O fim do endereço do artigo: /ajuda/<slug>. Nunca se repete. */
  slug: string
  /** O `id` do tema a que o artigo pertence. */
  tema: string
  titulo: string
  /** Uma linha, mostrada na página inicial da central. */
  resumo: string
  /** Frase que abre o artigo e diz o que a pessoa vai aprender. */
  abertura: string
  passos: PassoDeAjuda[]
}

export interface TemaDeAjuda {
  id: string
  nome: string
  descricao: string
}

export const TEMAS_DE_AJUDA: TemaDeAjuda[] = [
  {
    id: "primeiros-passos",
    nome: "Primeiros passos",
    descricao: "Para quem está entrando no CRM agora.",
  },
  {
    id: "chat",
    nome: "Atendimento no WhatsApp (Chat)",
    descricao: "Como conversar com os clientes pelo Chat.",
  },
  {
    id: "pipeline",
    nome: "Leads no funil (Pipeline)",
    descricao: "Como acompanhar cada lead, da primeira conversa até a venda.",
  },
  {
    id: "contatos",
    nome: "Contatos",
    descricao: "Onde ficam os dados de cada cliente.",
  },
]

export const ARTIGOS_DE_AJUDA: ArtigoDeAjuda[] = [
  // ───────── Primeiros passos ─────────
  {
    slug: "conhecendo-o-menu",
    tema: "primeiros-passos",
    titulo: "Conhecendo o CRM: o que é cada item do menu",
    resumo: "Um passeio rápido pelo menu, para você saber onde fica cada coisa.",
    abertura:
      "O menu fica do lado esquerdo da tela. É por ele que você chega a todas as partes do CRM. Veja o que cada item faz.",
    passos: [
      {
        texto:
          "Olhe o menu do lado esquerdo. No celular, toque no botão de menu, no alto da tela, para ele abrir.",
        dica: "No computador, o botão no alto do menu recolhe e expande o menu. Recolhido, ele mostra só os ícones.",
        print: {
          arquivo: "conhecendo-o-menu-1.png",
          descricao: "A tela do CRM no computador, com o menu aberto do lado esquerdo e todos os itens à vista.",
          legenda: "O menu fica do lado esquerdo da tela.",
        },
      },
      {
        texto:
          "“Dashboard” mostra os números do seu trabalho: conversas, vendas e como está o atendimento.",
      },
      {
        texto:
          "“Pipeline” é o funil de vendas. Cada lead é um cartão, e cada coluna é uma etapa da venda.",
      },
      {
        texto: "“Chat” é onde você conversa com os clientes pelo WhatsApp.",
      },
      {
        texto: "“Contatos” guarda a lista de clientes e a ficha de cada um.",
      },
      {
        texto:
          "“Pedidos” mostra os pedidos feitos pelo catálogo da loja. “Relatórios” traz os resultados por período.",
      },
      {
        texto:
          "Em “Rotina” ficam a “Agenda”, com os seus lembretes, e os “Alertas”, que avisam o que precisa de atenção.",
      },
      {
        texto:
          "No pé do menu ficam a “Central de ajuda” e o seu nome. Clique no seu nome para abrir o seu perfil, trocar o tema ou sair.",
        dica: "O menu muda conforme o seu cargo. Se um item não aparece para você, é porque ele é só do Admin ou do Gerente da sua empresa.",
        print: {
          arquivo: "conhecendo-o-menu-2.png",
          descricao: "O pé do menu, com o item “Central de ajuda” e o nome do usuário logo abaixo.",
          legenda: "No pé do menu: a central de ajuda e o seu nome.",
        },
      },
    ],
  },
  {
    slug: "seu-perfil",
    tema: "primeiros-passos",
    titulo: "Seu perfil: nome, senha e tema claro ou escuro",
    resumo: "Como mudar o seu nome, trocar a senha e escolher o tema da tela.",
    abertura:
      "No seu perfil você acerta o seu nome e troca a sua senha. O tema claro ou escuro você escolhe direto no menu do usuário.",
    passos: [
      {
        texto: "Clique no seu nome, no pé do menu. No celular, toque na bolinha com as suas iniciais, no alto da tela.",
      },
      {
        texto: "Para mudar a aparência, escolha “Claro” ou “Escuro” em “Tema”. A tela muda na hora.",
        print: {
          arquivo: "seu-perfil-1.png",
          descricao: "O menu do usuário aberto, mostrando “Tema” com as opções “Claro” e “Escuro”, “Meu perfil” e “Sair”.",
          legenda: "O menu que abre ao clicar no seu nome.",
        },
      },
      {
        texto: "Para ver os seus dados, clique em “Meu perfil”.",
      },
      {
        texto: "Em “Dados do perfil”, corrija o seu nome e clique em “Salvar”.",
        dica: "É esse nome que os seus colegas veem nas conversas e nos cartões atribuídos a você.",
        print: {
          arquivo: "seu-perfil-2.png",
          descricao: "A página “Meu perfil”, com “Dados do perfil” (nome e e-mail) e “Segurança” (troca de senha).",
          legenda: "A página do seu perfil.",
        },
      },
      {
        texto:
          "Para trocar a senha, vá até “Segurança”. Digite a senha atual, a nova senha e a nova senha de novo. Depois clique em “Alterar senha”.",
      },
      {
        texto: "Para sair do CRM, clique em “Sair”, no menu do usuário ou no fim da página do perfil.",
      },
    ],
  },

  // ───────── Chat ─────────
  {
    slug: "responder-conversa",
    tema: "chat",
    titulo: "Como responder uma conversa",
    resumo: "Abrir uma conversa, responder o cliente e encerrar o atendimento.",
    abertura:
      "Toda mensagem que chega no WhatsApp da empresa aparece no Chat. Veja como abrir uma conversa, responder e encerrar.",
    passos: [
      {
        texto: "No menu, clique em “Chat”. Do lado esquerdo fica a caixa de entrada, com a lista de conversas.",
      },
      {
        texto:
          "Clique na conversa que você quer atender. As mensagens abrem do lado direito. Para achar uma conversa, use o campo “Buscar conversa...”.",
        dica: "No campo “Mostrar”, você escolhe ver só as suas conversas, as do seu time ou todas, e também filtra por status.",
        print: {
          arquivo: "responder-conversa-1.png",
          descricao: "A tela do Chat, com a caixa de entrada à esquerda e uma conversa aberta à direita.",
          legenda: "A caixa de entrada à esquerda e a conversa à direita.",
        },
      },
      {
        texto:
          "Escreva a resposta no campo “Digite uma mensagem...” e aperte Enter para enviar. Para pular uma linha sem enviar, use Shift + Enter.",
        print: {
          arquivo: "responder-conversa-2.png",
          descricao: "A parte de baixo da conversa, com uma resposta digitada no campo “Digite uma mensagem...”.",
          legenda: "O campo onde você escreve a resposta.",
        },
      },
      {
        texto:
          "Veja o status da conversa no alto: “Em espera” é a que ninguém assumiu ainda, “Em atendimento” é a que já tem responsável e “Resolvida” é a que foi encerrada.",
      },
      {
        texto:
          "Para passar a conversa para um colega, clique nos três pontinhos, no alto à direita, e escolha “Transferir”. Se a conversa ainda está em espera, a opção é “Atribuir”.",
      },
      {
        texto: "Quando terminar o atendimento, clique nos três pontinhos e escolha “Resolver”.",
        dica: "Se o cliente voltar a falar, a conversa pode ser reaberta pelo mesmo menu, em “Reabrir”.",
        print: {
          arquivo: "responder-conversa-3.png",
          descricao: "O menu dos três pontinhos aberto em uma conversa em atendimento, mostrando “Etiquetas”, “Transferir” e “Resolver”.",
          legenda: "O menu dos três pontinhos, no alto da conversa.",
        },
      },
      {
        texto:
          "Para anotar algo que só a equipe vê, clique no botão “Nota interna”, ao lado do campo de mensagem, e escreva. O cliente não recebe a nota.",
      },
    ],
  },
  {
    slug: "enviar-foto-audio-arquivo",
    tema: "chat",
    titulo: "Como enviar foto, áudio e arquivo",
    resumo: "Mandar imagem, vídeo, documento e áudio gravado na hora.",
    abertura:
      "Além de texto, você pode enviar foto, vídeo, documento e áudio pelo Chat. Tudo sai pelo WhatsApp da empresa.",
    passos: [
      {
        texto: "Abra a conversa do cliente no “Chat”.",
      },
      {
        texto: "Clique no botão de anexar (o clipe), ao lado do campo de mensagem.",
      },
      {
        texto:
          "Escolha o tipo: “Imagem” para foto, “Documento” para PDF, planilha e outros arquivos, ou “Vídeo”.",
        print: {
          arquivo: "enviar-foto-audio-arquivo-1.png",
          descricao: "O menu de anexar aberto, com as opções “Imagem”, “Documento” e “Vídeo”.",
          legenda: "As opções do botão de anexar.",
        },
      },
      {
        texto: "Selecione o arquivo no seu computador ou celular. Ele é enviado assim que você escolhe.",
        dica: "Cada arquivo pode ter até 4 MB. Se for maior, o CRM avisa. Nesse caso, reduza o arquivo ou envie em partes.",
      },
      {
        texto:
          "Para mandar um áudio, clique no microfone (“Gravar áudio”) e fale. Na primeira vez, o navegador pede permissão para usar o microfone: aceite.",
        print: {
          arquivo: "enviar-foto-audio-arquivo-2.png",
          descricao: "O campo de mensagem durante a gravação de um áudio, com os botões “Cancelar gravação” e “Enviar áudio”.",
          legenda: "A gravação de um áudio em andamento.",
        },
      },
      {
        texto:
          "Quando terminar de falar, clique em “Enviar áudio”. Se desistir, clique em “Cancelar gravação” e nada é enviado.",
      },
    ],
  },
  {
    slug: "mensagens-rapidas",
    tema: "chat",
    titulo: "Como usar mensagens rápidas",
    resumo: "Respostas prontas para não digitar a mesma coisa toda vez.",
    abertura:
      "Mensagem rápida é um texto pronto, como a saudação ou as formas de pagamento. Você escolhe na lista e ele entra no campo de mensagem.",
    passos: [
      {
        texto: "Abra a conversa do cliente no “Chat”.",
      },
      {
        texto: "Clique no botão “Mensagens rápidas”, ao lado do campo de mensagem.",
      },
      {
        texto:
          "Procure a mensagem na lista. Se a lista for grande, digite uma palavra em “Buscar mensagem rápida...”.",
        print: {
          arquivo: "mensagens-rapidas-1.png",
          descricao: "A lista de mensagens rápidas aberta sobre o campo de mensagem, com o campo “Buscar mensagem rápida...”.",
          legenda: "A lista de mensagens rápidas.",
        },
      },
      {
        texto: "Clique na mensagem. O texto aparece no campo de mensagem, e você ainda pode mudar o que quiser.",
      },
      {
        texto: "Aperte Enter para enviar.",
        dica: "Quem cria e edita as mensagens rápidas é o Admin da empresa, em “Configurações”, no item “Mensagens Rápidas”. Se faltar uma mensagem, peça a ele.",
      },
    ],
  },
  {
    slug: "etiquetas",
    tema: "chat",
    titulo: "Como usar etiquetas",
    resumo: "Marcar as conversas com etiquetas e filtrar a caixa de entrada por elas.",
    abertura:
      "Etiqueta é uma marca colorida que você põe na conversa, como “Aguardando pagamento”. Ela ajuda a separar e a achar as conversas depois.",
    passos: [
      {
        texto: "Abra a conversa no “Chat”.",
      },
      {
        texto: "Clique nos três pontinhos, no alto à direita, e passe o mouse em “Etiquetas”.",
        print: {
          arquivo: "etiquetas-1.png",
          descricao: "O menu dos três pontinhos aberto, com a lista de “Etiquetas” e uma etiqueta marcada.",
          legenda: "As etiquetas da conversa, no menu dos três pontinhos.",
        },
      },
      {
        texto:
          "Clique na etiqueta que você quer pôr. Ela fica marcada com um sinal de certo. Uma conversa pode ter mais de uma etiqueta.",
      },
      {
        texto: "Para tirar uma etiqueta, clique nela de novo, no mesmo menu.",
      },
      {
        texto:
          "Para ver só as conversas de uma etiqueta, clique em “Etiquetas”, na caixa de entrada, e escolha a etiqueta.",
        dica: "Etiqueta e tag são coisas diferentes. A etiqueta marca a conversa. A tag fica no contato e vale para sempre.",
        print: {
          arquivo: "etiquetas-2.png",
          descricao: "A caixa de entrada com o filtro “Etiquetas” aberto e uma etiqueta escolhida.",
          legenda: "A caixa de entrada filtrada por uma etiqueta.",
        },
      },
      {
        texto:
          "Se a etiqueta que você precisa não existe, peça ao Admin da empresa. Ele cria em “Configurações”, no item “Etiquetas”.",
      },
    ],
  },

  // ───────── Pipeline ─────────
  {
    slug: "funil-e-etapas",
    tema: "pipeline",
    titulo: "Entendendo o funil e as etapas",
    resumo: "O que é o Pipeline, o que é um cartão e o que significa cada coluna.",
    abertura:
      "O Pipeline mostra em que ponto da venda cada cliente está. Cada cliente é um cartão, e cada coluna é uma etapa.",
    passos: [
      {
        texto: "No menu, clique em “Pipeline”.",
      },
      {
        texto:
          "No alto ficam os funis. “Entrada” é para quem ainda não comprou. “Recompra” é para quem já é cliente. Clique no nome para trocar de funil.",
        print: {
          arquivo: "funil-e-etapas-1.png",
          descricao: "O Pipeline no funil de Entrada, com as colunas das etapas e alguns cartões.",
          legenda: "O funil de Entrada: cada coluna é uma etapa.",
        },
      },
      {
        texto:
          "No funil de Entrada, as colunas são as etapas da venda: “Lead”, “Sondagem”, “Catálogo Enviado”, “Follow do Catálogo”, “Negociação”, “Nutrição”, “Ganho” e “Perdido”.",
        dica: "Lead é o contato que chegou e ainda não comprou. Ganho é quem fechou a compra. Perdido é quem desistiu.",
      },
      {
        texto:
          "Cada cartão mostra o nome do contato, a cidade e quem é o atendente responsável.",
      },
      {
        texto:
          "Clique em um cartão para abrir o painel dele. Lá você vê a etapa, há quanto tempo ele está nela, o histórico e as notas.",
        print: {
          arquivo: "funil-e-etapas-2.png",
          descricao: "O painel de um cartão aberto, mostrando a etapa, o tempo na etapa, o histórico e as notas.",
          legenda: "O painel que abre ao clicar em um cartão.",
        },
      },
      {
        texto:
          "Para ir direto à conversa do lead, clique no ícone de balão, no canto do cartão.",
      },
      {
        texto: "Para achar um lead pelo nome, use o campo “Buscar lead...”, no alto do funil.",
      },
    ],
  },
  {
    slug: "mover-lead-de-etapa",
    tema: "pipeline",
    titulo: "Como mover um lead de etapa",
    resumo: "Arrastar o cartão para a etapa certa, ou mover pelo painel do cartão.",
    abertura:
      "Conforme a conversa avança, mova o cartão para a etapa certa. Assim todo mundo sabe em que ponto está cada venda.",
    passos: [
      {
        texto: "Abra o “Pipeline” e ache o cartão do lead.",
      },
      {
        texto:
          "Clique no cartão, segure e arraste até a coluna da nova etapa. Solte, e o cartão fica lá.",
      },
      {
        texto:
          "Enquanto você arrasta, aparecem atalhos na parte de baixo da tela para as etapas finais, como “Ganho” e “Perdido”. Solte o cartão em cima de um deles para mover direto, sem rolar a tela.",
        dica: "O atalho “Excluir lead” tira o cartão do funil. O CRM pede confirmação antes de excluir.",
        print: {
          arquivo: "mover-lead-de-etapa-1.png",
          descricao: "Um cartão sendo arrastado no Pipeline, com os atalhos “Ganho”, “Perdido” e “Excluir lead” na parte de baixo da tela.",
          legenda: "Os atalhos que aparecem enquanto você arrasta o cartão.",
        },
      },
      {
        texto:
          "Outro jeito: clique no cartão para abrir o painel, clique em “Mover para etapa...” e escolha a etapa na lista.",
        dica: "No celular, mover pelo painel do cartão é mais fácil do que arrastar.",
        print: {
          arquivo: "mover-lead-de-etapa-2.png",
          descricao: "O painel do cartão com a lista “Mover para etapa...” aberta.",
          legenda: "Mover o lead pelo painel do cartão.",
        },
      },
      {
        texto: "Confira no “Histórico”, dentro do painel do cartão, por quais etapas o lead já passou.",
      },
    ],
  },
  {
    slug: "agendar-lembrete",
    tema: "pipeline",
    titulo: "Como agendar um lembrete para um lead",
    resumo: "Marcar um dia para voltar a falar com o cliente, sem depender da memória.",
    abertura:
      "Combinou de retornar para o cliente na semana que vem? Agende uma tarefa no cartão dele. No dia marcado, ela aparece na sua Agenda.",
    passos: [
      {
        texto: "No “Pipeline”, clique no cartão do lead para abrir o painel.",
      },
      {
        texto: "Clique em “Agendar tarefa”.",
        print: {
          arquivo: "agendar-lembrete-1.png",
          descricao: "O painel do cartão com o botão “Agendar tarefa” em destaque.",
          legenda: "O botão “Agendar tarefa”, no painel do cartão.",
        },
      },
      {
        texto: "Escolha a “Data”. Se quiser, preencha também a “Hora”.",
      },
      {
        texto: "Em “Nota”, escreva o que você precisa fazer. Por exemplo: “Retomar negociação do pedido mínimo”.",
        print: {
          arquivo: "agendar-lembrete-2.png",
          descricao: "A janela “Agendar tarefa” preenchida, com a data, a hora e a nota.",
          legenda: "A janela de agendar tarefa.",
        },
      },
      {
        texto: "Clique em “Agendar”. O painel confirma que a tarefa foi agendada.",
      },
      {
        texto: "Para ver todos os seus lembretes, clique em “Agenda”, no menu.",
        dica: "O número ao lado de “Agenda”, no menu, mostra quantos lembretes seus estão atrasados.",
      },
    ],
  },

  // ───────── Contatos ─────────
  {
    slug: "encontrar-contato",
    tema: "contatos",
    titulo: "Como encontrar um contato",
    resumo: "Buscar por nome ou número, filtrar a lista e abrir a ficha do cliente.",
    abertura:
      "Todos os clientes da empresa ficam em “Contatos”. Veja como achar um deles e abrir a ficha.",
    passos: [
      {
        texto: "No menu, clique em “Contatos”.",
      },
      {
        texto: "Digite o nome ou o número do WhatsApp em “Buscar por nome ou número...”. A lista mostra só quem combina.",
        print: {
          arquivo: "encontrar-contato-1.png",
          descricao: "A lista de Contatos com um nome digitado no campo “Buscar por nome ou número...”.",
          legenda: "A busca na lista de contatos.",
        },
      },
      {
        texto:
          "Para ver um grupo de contatos, use os botões de classificação, acima da lista: “Lead”, “Ativo”, “Em Risco”, “Inativo”, “Perdido” e “Sem histórico”.",
      },
      {
        texto: "Para filtrar por outros dados, como cidade ou tag, clique em “Filtrar” e monte o filtro.",
      },
      {
        texto:
          "Clique na linha do contato para abrir a ficha. Lá ficam os dados, as tags, as observações, o cartão dele no Pipeline e o histórico de compras.",
        dica: "Dentro de uma conversa do Chat, clicar no nome do cliente abre um resumo da ficha, sem sair da conversa.",
        print: {
          arquivo: "encontrar-contato-2.png",
          descricao: "A ficha de um contato, com os dados, as tags, as observações e o histórico de compras.",
          legenda: "A ficha do contato.",
        },
      },
    ],
  },
  {
    slug: "cadastrar-e-editar-contato",
    tema: "contatos",
    titulo: "Como cadastrar e editar um contato",
    resumo: "Criar um contato novo, corrigir os dados e usar tags e observações.",
    abertura:
      "Quem manda mensagem para o WhatsApp da empresa vira contato sozinho. Você também pode cadastrar à mão e completar os dados na ficha.",
    passos: [
      {
        texto: "No menu, clique em “Contatos” e depois em “Novo contato”.",
        dica: "O botão “Novo contato” aparece para o Admin e o Gerente. Se você é Atendente e precisa cadastrar alguém, peça a um deles.",
      },
      {
        texto:
          "Preencha o “Nome” e o “WhatsApp”, com DDD. “Tipo”, “Cidade” e os outros campos são opcionais.",
        print: {
          arquivo: "cadastrar-e-editar-contato-1.png",
          descricao: "A janela “Novo contato” preenchida com nome e WhatsApp.",
          legenda: "A janela de cadastro de um contato novo.",
        },
      },
      {
        texto: "Clique em “Salvar”. O contato entra na lista.",
      },
      {
        texto:
          "Para corrigir os dados depois, abra a ficha do contato, clique em “Editar”, em “Dados do contato”, mude o que precisa e salve.",
      },
      {
        texto:
          "Para marcar o contato com uma tag, digite a palavra em “Nova tag (sem espaços)” e clique em “Adicionar”.",
        dica: "Use tags para o que vale sempre para aquele cliente, como “atacado” ou “vip”. Depois dá para filtrar a lista por tag.",
        print: {
          arquivo: "cadastrar-e-editar-contato-2.png",
          descricao: "A ficha do contato na parte das “Tags” e das “Observações”.",
          legenda: "Tags e observações na ficha do contato.",
        },
      },
      {
        texto:
          "Em “Observações”, anote o que a equipe precisa saber sobre o cliente. O cliente não vê essas anotações.",
      },
    ],
  },
]
