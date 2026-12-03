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
    id: "whatsapp",
    nome: "Conectar o WhatsApp",
    descricao: "Como ligar o número da empresa ao CRM e qual tipo de conexão escolher.",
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
  {
    id: "rotina",
    nome: "Rotina: Agenda, Alertas e Dashboard",
    descricao: "O que olhar todo dia para não esquecer nenhum cliente.",
  },
  {
    id: "envios",
    nome: "Campanhas e automações",
    descricao: "Como enviar para muitos contatos e deixar o CRM trabalhar sozinho.",
  },
  {
    id: "equipe",
    nome: "Equipe e ajustes",
    descricao: "Para o Admin: usuários, etiquetas e mensagens rápidas.",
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

  // ───────── Conectar o WhatsApp ─────────
  {
    slug: "tipos-de-conexao",
    tema: "whatsapp",
    titulo: "Os dois tipos de conexão: API Oficial e Canal direto",
    resumo: "Entenda a diferença entre os dois jeitos de ligar o seu número ao CRM e escolha o melhor para a sua empresa.",
    abertura:
      "Para atender pelo CRM, a empresa precisa conectar um número de WhatsApp. Existem dois jeitos de fazer isso, e cada número da empresa pode usar um jeito diferente. Só o Admin conecta números.",
    passos: [
      {
        texto:
          "No menu, clique em “WhatsApp”, em Configurações, e depois em “Conectar número”. A tela mostra os dois tipos, lado a lado.",
        print: {
          arquivo: "tipos-de-conexao-1.png",
          descricao: "A tela “Conectar um número”, com os cartões “API Oficial da Meta” e “Canal direto (QR Code)” lado a lado.",
          legenda: "Os dois tipos de conexão.",
        },
      },
      {
        texto:
          "“API Oficial da Meta” é o caminho aprovado pela Meta, a dona do WhatsApp. Não há risco de o número ser banido por usar o CRM. Em troca, leva de dias a semanas para ficar pronto, porque exige conta comercial verificada e aprovação do número.",
      },
      {
        texto:
          "Na API Oficial, você só começa uma conversa com um template, que é uma mensagem aprovada antes pela Meta. Depois que o cliente responde, você escreve o que quiser. A Meta cobra por conversa.",
        dica: "Se o cliente escreveu primeiro, você responde normalmente, sem template.",
      },
      {
        texto:
          "“Canal direto (QR Code)” conecta em minutos: você lê um QR Code com o celular, como no WhatsApp Web. Não precisa de aprovação nem de template, e qualquer texto pode ser enviado.",
      },
      {
        texto:
          "O Canal direto não passa pela Meta e funciona fora dos Termos de Serviço do WhatsApp. Por isso o número pode ser bloqueado pelo WhatsApp, e esse risco é da sua empresa. O risco é maior em disparo em massa e em mensagem para quem não conhece a empresa.",
        dica: "Antes da primeira conexão pelo Canal direto, o CRM mostra um termo de responsabilidade. Sem aceitar o termo, o CRM não conecta.",
      },
      {
        texto:
          "Escolha a API Oficial se o número é o principal da empresa e você não pode correr o risco de perdê-lo, ou se vai fazer muitas campanhas.",
      },
      {
        texto:
          "Escolha o Canal direto se você precisa começar hoje, quer mandar mensagem sem depender de template e aceita o risco de bloqueio do número.",
      },
      {
        texto:
          "Depois de escolher, siga o passo a passo do tipo escolhido: “Como conectar o número pela API Oficial da Meta” ou “Como conectar o número pelo Canal direto (QR Code)”.",
      },
    ],
  },
  {
    slug: "conectar-api-oficial",
    tema: "whatsapp",
    titulo: "Como conectar o número pela API Oficial da Meta",
    resumo: "O passo a passo para ligar o número da empresa pelo caminho oficial da Meta.",
    abertura:
      "Pela API Oficial, a conexão é feita em uma janela da própria Meta, com a sua conta do Facebook. Reserve de 10 a 15 minutos e deixe o celular do número por perto. Só o Admin faz esta conexão.",
    passos: [
      {
        texto:
          "No menu, clique em “WhatsApp”, em Configurações, e depois em “Conectar número”.",
      },
      {
        texto:
          "Clique no cartão “API Oficial da Meta” e depois em “Continuar”.",
      },
      {
        texto:
          "Na tela “Conecte o WhatsApp Business”, clique em “Continuar com o Facebook”.",
        print: {
          arquivo: "conectar-api-oficial-1.png",
          descricao: "A tela “Conecte o WhatsApp Business”, com o botão azul “Continuar com o Facebook”.",
          legenda: "O começo da conexão pela API Oficial.",
        },
      },
      {
        texto:
          "Leia a tela “Antes de conectar”. Ela explica o que muda no celular quando o número já está em uso no WhatsApp Business: os aparelhos conectados, como o WhatsApp Web, são desconectados; mensagens temporárias, visualização única e listas de transmissão deixam de funcionar; e os grupos continuam só no celular.",
        dica: "É preciso abrir o WhatsApp Business no celular pelo menos a cada 14 dias. Se passar disso, o número é desconectado do CRM.",
        print: {
          arquivo: "conectar-api-oficial-2.png",
          descricao: "A tela “Antes de conectar”, com a lista do que muda no celular e o botão “Entendi, abrir a janela da Meta”.",
          legenda: "O aviso do que muda no celular.",
        },
      },
      {
        texto:
          "Se quiser que os contatos das conversas antigas virem cartões no funil, marque “Criar cards no Funil de Entrada para os contatos das conversas antigas”.",
      },
      {
        texto:
          "Clique em “Entendi, abrir a janela da Meta”. Abre uma janela da Meta.",
      },
      {
        texto:
          "Na janela da Meta, entre com o Facebook, escolha ou crie a conta do WhatsApp Business e informe o número. Siga até o fim, mantendo o número ativo para receber o código de confirmação.",
      },
      {
        texto:
          "Quando a janela fecha, o CRM termina a configuração sozinho e abre o “Chat”. O número já aparece em “WhatsApp”, com o selo “Conectado”.",
        dica: "Se aparecer “Configuração cancelada ou dados incompletos”, a janela foi fechada antes do fim. Clique de novo no botão e vá até a última tela da Meta.",
      },
      {
        texto:
          "Para começar conversas por este número, crie os seus templates em “Templates”, no menu. A mensagem enviada pelo CRM é cobrada pela Meta; a enviada pelo celular continua gratuita.",
      },
    ],
  },
  {
    slug: "conectar-qr-code",
    tema: "whatsapp",
    titulo: "Como conectar o número pelo Canal direto (QR Code)",
    resumo: "O passo a passo para ligar o número lendo um QR Code com o celular.",
    abertura:
      "Pelo Canal direto, o número conecta em minutos, do mesmo jeito que o WhatsApp Web. Tenha em mãos o celular do número que vai conectar. Só o Admin faz esta conexão.",
    passos: [
      {
        texto:
          "No menu, clique em “WhatsApp”, em Configurações, e depois em “Conectar número”.",
      },
      {
        texto:
          "Clique no cartão “Canal direto (QR Code)”. Aparece um aviso: este canal funciona fora dos Termos de Serviço do WhatsApp e o número pode ser bloqueado.",
        print: {
          arquivo: "conectar-qr-code-1.png",
          descricao: "A tela “Conectar um número” com o cartão “Canal direto (QR Code)” escolhido e o aviso de risco logo abaixo.",
          legenda: "O Canal direto escolhido, com o aviso de risco.",
        },
      },
      {
        texto:
          "Clique em “Continuar”. Na primeira vez, abre o termo de responsabilidade. Leia com calma, marque “Eu li e entendi” e clique em “Aceitar e continuar”.",
        print: {
          arquivo: "conectar-qr-code-2.png",
          descricao: "A janela do termo de responsabilidade do Canal direto, com a caixa “Eu li e entendi” e o botão “Aceitar e continuar”.",
          legenda: "O termo de responsabilidade.",
        },
      },
      {
        texto:
          "O CRM mostra o QR Code na tela “Leia o código no aparelho”.",
        print: {
          arquivo: "conectar-qr-code-3.png",
          descricao: "A tela “Leia o código no aparelho”, com o QR Code, o tempo que falta para expirar e os passos “No celular”.",
          legenda: "O QR Code e os passos no celular.",
        },
      },
      {
        texto:
          "No celular do número, abra o WhatsApp, toque em “Mais opções” e depois em “Aparelhos conectados”.",
      },
      {
        texto:
          "Toque em “Conectar um aparelho” e aponte a câmera para o código na tela do CRM.",
        dica: "O código vale por pouco tempo. Se aparecer “Código expirado”, clique em “Gerar novo código”.",
      },
      {
        texto:
          "Não consegue usar a câmera? Em “Não consegue ler o código?”, informe o número com o código do país (por exemplo, 5511999998888) e clique em “Gerar código”. No celular, toque em “Conectar com número” e digite o código que apareceu no CRM.",
      },
      {
        texto:
          "Espere o selo mudar de “Aguardando leitura” para “Conectado”. Pronto: as mensagens do número passam a chegar no “Chat”.",
      },
    ],
  },
  {
    slug: "cuidar-do-numero",
    tema: "whatsapp",
    titulo: "Desconectar, reconectar ou remover um número",
    resumo: "O que fazer quando o número cai, quando você quer pausar ou quando não vai mais usar.",
    abertura:
      "Todos os números da empresa ficam em “WhatsApp”, no menu, em Configurações. Cada cartão mostra o número, o tipo de conexão (“API Oficial” ou “Canal direto”) e o estado.",
    passos: [
      {
        texto:
          "Abra “WhatsApp”, no menu. Em “Números conectados”, veja o selo de cada número: “Conectado”, “Conectando”, “Aguardando leitura” ou “Desconectado”.",
        print: {
          arquivo: "cuidar-do-numero-1.png",
          descricao: "A lista “Números conectados”, com o cartão de um número do Canal direto, o selo “Conectado” e os botões “Desconectar”, “Encerrar no aparelho” e “Remover”.",
          legenda: "Os números da empresa e o estado de cada um.",
        },
      },
      {
        texto:
          "Para parar de usar um número por um tempo, clique em “Desconectar” e confirme. As conversas e os contatos continuam no CRM. No Canal direto, “Encerrar no aparelho” também desliga a sessão no celular.",
      },
      {
        texto:
          "Para voltar a usar, clique em “Reconectar”.",
        dica: "No Canal direto, se a sessão foi encerrada no celular, o CRM pede a leitura de um QR Code novo. O número continua o mesmo.",
      },
      {
        texto:
          "Para deixar de usar o número de vez, use “Remover”. Ninguém da empresa envia nem recebe mais mensagens por ele no CRM, e as conversas ficam só para consulta.",
        dica: "Quer só dar uma pausa? Use “Desconectar”. Um número removido fica livre, e qualquer empresa pode conectá-lo.",
      },
      {
        texto:
          "Se um número da API Oficial parou de receber mensagens, clique em “Corrigir recebimento de mensagens”, no quadro “API Oficial da Meta”.",
      },
      {
        texto:
          "Quando um número cai ou é bloqueado, o CRM avisa em “Alertas”, no menu.",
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
  // ───────── Rotina ─────────
  {
    slug: "usar-a-agenda",
    tema: "rotina",
    titulo: "Como usar a Agenda",
    resumo: "Veja os seus lembretes do dia e marque o que já foi feito.",
    abertura:
      "A Agenda junta tudo o que você precisa lembrar: os lembretes criados pelas automações e os follow-ups que você mesmo agendou.",
    passos: [
      {
        texto:
          "No menu, clique em “Agenda”. A página “Minha Agenda” mostra os seus lembretes pendentes.",
        print: {
          arquivo: "usar-a-agenda-1.png",
          descricao: "A página “Minha Agenda” com um lembrete pendente e os botões “Conversa”, “Adiar” e “Feito”.",
          legenda: "Os lembretes pendentes na Agenda.",
        },
      },
      {
        texto:
          "Para criar um lembrete, clique em “Novo follow-up”.",
      },
      {
        texto:
          "Em “Contato”, busque o cliente pelo nome ou telefone. Escolha a “Data” e, se quiser, a “Hora”. Em “Nota”, escreva o que precisa fazer.",
        print: {
          arquivo: "usar-a-agenda-2.png",
          descricao: "A janela “Novo follow-up” preenchida com o contato, a data, a hora e a nota.",
          legenda: "Criando um follow-up.",
        },
      },
      {
        texto:
          "Clique em “Agendar”. O lembrete entra na sua Agenda e também aparece em “Para hoje”, no Dashboard, quando chegar o dia.",
      },
      {
        texto:
          "Em cada lembrete, “Conversa” abre o chat do cliente e “Adiar” empurra o lembrete para outro dia. Quando fizer o que estava combinado, clique em “Feito”. Se marcou sem querer, clique em “Desfazer”.",
      },
      {
        texto:
          "Admin e Gerente podem ver os lembretes de todo mundo em “Agenda da equipe”, no alto da página.",
        dica: "Você também agenda um lembrete direto do cartão do lead, no Pipeline, com o botão “Agendar tarefa”.",
      },
    ],
  },
  {
    slug: "entender-os-alertas",
    tema: "rotina",
    titulo: "Como usar a Central de Alertas",
    resumo: "O CRM avisa quando um lead ou cliente fica tempo demais sem atividade.",
    abertura:
      "A Central de Alertas mostra os leads e clientes que passaram do limite de dias sem atividade. Assim ninguém fica esquecido.",
    passos: [
      {
        texto:
          "No menu, clique em “Alertas”. Os alertas aparecem separados por tipo, como “Lead sem resposta”.",
        print: {
          arquivo: "entender-os-alertas-1.png",
          descricao: "A Central de Alertas com um alerta “Lead sem resposta”, mostrando o nome do lead, a etapa e há quantos dias está sem atividade.",
          legenda: "Um alerta de lead sem resposta.",
        },
      },
      {
        texto:
          "Cada alerta mostra o nome, a etapa do funil, há quantos dias está sem atividade e quem é o atendente.",
      },
      {
        texto:
          "Para ver só um tipo, use o filtro “Todos os tipos”. Os tipos são: “Lead sem resposta”, “Cliente sem recompra”, “Cliente em risco” e “Cliente inativo”.",
      },
      {
        texto:
          "Depois de resolver, clique em “Dispensar” para tirar o alerta da lista.",
      },
      {
        texto:
          "Para mudar depois de quantos dias o CRM avisa, clique em “Ajustes” e troque os números em “Ajustes dos alertas”.",
        print: {
          arquivo: "entender-os-alertas-2.png",
          descricao: "A janela “Ajustes dos alertas”, com os campos de dias de cada tipo de alerta.",
          legenda: "Os limites de dias de cada alerta.",
        },
      },
      {
        texto:
          "A Central também avisa quando um número de WhatsApp é desconectado ou bloqueado.",
      },
    ],
  },
  {
    slug: "ler-o-dashboard",
    tema: "rotina",
    titulo: "Como ler o Dashboard",
    resumo: "Os números do dia a dia: vendas, leads novos, funil e quem está esperando resposta.",
    abertura:
      "O Dashboard é a primeira tela do CRM. Ele resume como estão as vendas e o atendimento. O atendente vê só os próprios números; Admin e Gerente veem os da empresa.",
    passos: [
      {
        texto:
          "No menu, clique em “Dashboard”.",
        print: {
          arquivo: "ler-o-dashboard-1.png",
          descricao: "O Dashboard, com os números do alto, o “Funil de Entrada”, o quadro “Para hoje” e a lista “Esperando resposta”.",
          legenda: "A visão geral do Dashboard.",
        },
      },
      {
        texto:
          "No alto ficam os números do período: quanto foi faturado, o ticket médio, os novos leads e a taxa de recompra.",
      },
      {
        texto:
          "Para mudar o período, use o filtro “Últimos 30 dias”. Admin e Gerente também podem escolher um atendente em “Todos os atendentes”.",
      },
      {
        texto:
          "“Funil de Entrada” mostra quantos leads estão em cada etapa. Clique em “Abrir pipeline” para ver os cartões.",
      },
      {
        texto:
          "“Para hoje” mostra os seus lembretes do dia. Clique em “Ver agenda” para ver todos.",
      },
      {
        texto:
          "“Esperando resposta” lista os clientes que escreveram e ainda não tiveram retorno, com o tempo de espera. Clique em “Ir para o chat” para responder.",
        dica: "Comece o dia por “Esperando resposta”: quem espera há mais tempo aparece em vermelho.",
      },
      {
        texto:
          "Admin e Gerente podem comparar os vendedores em “Performance por vendedor”.",
      },
    ],
  },

  // ───────── Campanhas e automações ─────────
  {
    slug: "criar-campanha",
    tema: "envios",
    titulo: "Como criar uma campanha",
    resumo: "Envie a mesma mensagem para vários contatos de uma vez, cada um na sua conversa.",
    abertura:
      "Campanha é um disparo para vários contatos escolhidos por filtro. Cada contato recebe a mensagem individualmente. Só Admin e Gerente criam campanhas, e é preciso ter um número de WhatsApp conectado.",
    passos: [
      {
        texto:
          "No menu, clique em “Campanhas” e depois em “Nova campanha”.",
      },
      {
        texto:
          "Na etapa 1, “Destinatários”, dê um nome à campanha em “Nome da campanha”.",
      },
      {
        texto:
          "Clique em “Filtrar” para escolher quem recebe, por exemplo por cidade, tag ou classificação. Sem filtro, a campanha vai para todos os contatos com WhatsApp válido. A lista abaixo mostra quantos são.",
        print: {
          arquivo: "criar-campanha-1.png",
          descricao: "A etapa 1 de “Nova campanha”, com o nome da campanha, o botão “Filtrar” e a lista de destinatários.",
          legenda: "Escolhendo os destinatários.",
        },
      },
      {
        texto:
          "Clique em “Próximo”. Na etapa da mensagem, escolha o número em “Enviar pelo número” e o “Tipo de mensagem”.",
      },
      {
        texto:
          "Em número da API Oficial, escolha um template aprovado e diga de onde vem cada variável, como o nome do contato. Em número do Canal direto, escreva o texto livre; template só existe na API Oficial.",
        dica: "No Canal direto, disparo em massa aumenta o risco de o WhatsApp bloquear o número. Prefira listas pequenas e de quem já conhece a empresa.",
      },
      {
        texto:
          "Confira o “Preview” e clique em “Próximo”. Em “Quando enviar”, escolha enviar agora ou agendar a “Data” e a “Hora”.",
      },
      {
        texto:
          "Clique em “Confirmar e enviar agora” ou em “Confirmar e agendar”.",
        dica: "Não terminou? Clique em “Salvar como rascunho” e continue depois.",
      },
      {
        texto:
          "Para acompanhar, abra a campanha na lista. O relatório mostra o total enviado, a taxa de entrega, a taxa de leitura e o status de cada destinatário.",
      },
    ],
  },
  {
    slug: "criar-automacao",
    tema: "envios",
    titulo: "Como criar uma automação",
    resumo: "Deixe o CRM responder, organizar e distribuir as conversas sozinho.",
    abertura:
      "Uma automação é um fluxo de blocos. Ela começa em um gatilho (o que faz a automação rodar) e segue por condições e ações que você liga como quiser. Só o Admin cria automações.",
    passos: [
      {
        texto:
          "No menu, clique em “Automações”.",
      },
      {
        texto:
          "O jeito mais fácil de começar é por um modelo pronto: clique em “Modelos”, escolha um e clique em “Usar modelo”. O modelo abre desligado, para você ajustar antes de salvar.",
        print: {
          arquivo: "criar-automacao-1.png",
          descricao: "A janela “Modelos de automação”, com os modelos prontos e o botão “Usar modelo” em cada um.",
          legenda: "Os modelos prontos.",
        },
      },
      {
        texto:
          "Para começar do zero, clique em “Nova automação” e escreva o nome em “Nome da automação”.",
      },
      {
        texto:
          "Clique no bloco “Gatilho” e escolha quando a automação roda, por exemplo quando um card muda de etapa ou quando o contato manda mensagem.",
        print: {
          arquivo: "criar-automacao-2.png",
          descricao: "O editor de automação, com o bloco “Gatilho” no meio da tela e os botões “Adicionar bloco”, “Testar com um contato”, “Salvar” e “Salvar e ativar” no alto.",
          legenda: "O editor, com o bloco do gatilho.",
        },
      },
      {
        texto:
          "Clique no “+” embaixo do gatilho para escolher o próximo bloco. Pode ser uma ação (como enviar mensagem, pôr etiqueta ou criar lembrete na Agenda), uma “Condição (sim / não)” ou uma espera.",
      },
      {
        texto:
          "Na condição, o fluxo se divide em dois caminhos: um para quando ela vale (sim) e outro para quando não vale (não).",
      },
      {
        texto:
          "Antes de ligar, clique em “Testar com um contato” para ver o que a automação faria, sem enviar nada.",
      },
      {
        texto:
          "Clique em “Salvar e ativar”. Se quiser guardar sem ligar, clique em “Salvar”.",
        dica: "Em “Histórico”, você vê cada vez que uma automação rodou e o que aconteceu.",
      },
    ],
  },

  // ───────── Equipe e ajustes ─────────
  {
    slug: "adicionar-usuarios",
    tema: "equipe",
    titulo: "Como adicionar usuários e escolher o papel",
    resumo: "Coloque a sua equipe no CRM e diga o que cada pessoa pode fazer.",
    abertura:
      "Cada pessoa da equipe entra no CRM com o próprio e-mail e senha. O papel define o que ela vê. Só o Admin adiciona usuários.",
    passos: [
      {
        texto:
          "No menu, clique em “Usuários”, em Configurações, e depois em “Adicionar usuário”.",
      },
      {
        texto:
          "Preencha o “Nome”, o “E-mail” e uma “Senha temporária” de pelo menos 8 caracteres.",
        print: {
          arquivo: "adicionar-usuarios-1.png",
          descricao: "A janela “Adicionar usuário”, com nome, e-mail, senha temporária, papel e times.",
          legenda: "Adicionando um usuário.",
        },
      },
      {
        texto:
          "Escolha o “Papel”. “Admin” vê e configura tudo. “Gerente” acompanha a equipe, as campanhas e os números de todos. “Atendente” atende e vê só o que é dele.",
      },
      {
        texto:
          "Em “Times”, marque de quais times a pessoa faz parte, como “Entrada” (clientes novos) ou “Recompra” (quem já comprou).",
      },
      {
        texto:
          "Salve e passe o e-mail e a senha temporária para a pessoa.",
        dica: "Peça para ela trocar a senha no primeiro acesso, em “Meu perfil”.",
      },
      {
        texto:
          "Se alguém sair da empresa, clique nos três pontinhos da linha e escolha “Desativar usuário”. A pessoa não entra mais, e o histórico dela continua no CRM. Para voltar, use “Reativar usuário”.",
      },
    ],
  },
  {
    slug: "criar-etiquetas-e-mensagens-rapidas",
    tema: "equipe",
    titulo: "Como criar etiquetas e mensagens rápidas",
    resumo: "Cadastre as etiquetas e as respostas prontas que a equipe usa no Chat.",
    abertura:
      "As etiquetas e as mensagens rápidas que aparecem no Chat são criadas pelo Admin, em Configurações. Depois de criadas, valem para toda a equipe.",
    passos: [
      {
        texto:
          "Para criar uma etiqueta, clique em “Etiquetas”, no menu, e depois em “Nova etiqueta”.",
      },
      {
        texto:
          "Escreva o nome, escolha a cor e salve. A lista mostra em quantas conversas cada etiqueta está.",
        print: {
          arquivo: "criar-etiquetas-e-mensagens-rapidas-1.png",
          descricao: "A página “Etiquetas”, com a lista de etiquetas, a cor de cada uma e o número de conversas.",
          legenda: "As etiquetas da empresa.",
        },
      },
      {
        texto:
          "Para criar uma mensagem rápida, clique em “Mensagens Rápidas”, no menu, e depois em “Nova mensagem”.",
      },
      {
        texto:
          "Escreva o atalho, que é o nome curto da mensagem, e o conteúdo, que é o texto enviado ao cliente. Salve.",
        print: {
          arquivo: "criar-etiquetas-e-mensagens-rapidas-2.png",
          descricao: "A página “Mensagens Rápidas”, com o atalho e o conteúdo de cada mensagem.",
          legenda: "As mensagens rápidas da empresa.",
        },
      },
      {
        texto:
          "Para mudar ou apagar, clique nos três pontinhos da linha.",
        dica: "Comece pelas perguntas que mais se repetem: pedido mínimo, formas de pagamento e prazo de entrega.",
      },
    ],
  },
]
