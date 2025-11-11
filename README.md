🎨 Quadro Branco Colaborativo (Real-time Whiteboard)
Este é um projeto de um quadro branco (whiteboard) colaborativo e em tempo real, construído do zero usando Node.js (com Socket.IO) para o backend e p5.js para o frontend.

O objetivo principal é demonstrar uma arquitetura de eventos complexa, capaz de lidar com múltiplos usuários, salas separadas e gerenciamento de estado avançado (como histórico e undo/redo pessoal) em tempo real.

✨ Funcionalidades Principais
Comunicação em Tempo Real: Desenhos aparecem instantaneamente na tela de todos os usuários conectados.

Salas Múltiplas: O servidor gerencia "salas" separadas. Usuários em .../sala/a não veem os desenhos da .../sala/b.

Persistência de Estado (Histórico): O servidor armazena o histórico de cada sala. Um novo usuário que entra na sala recebe todos os desenhos feitos anteriormente.

Undo/Redo Pessoal (CTRL+Z / CTRL+Y): A funcionalidade mais complexa do projeto. Cada usuário pode desfazer e refazer suas próprias ações sem afetar as ações dos outros. O servidor gerencia o estado de "visibilidade" de cada linha desenhada.

Ferramentas Dinâmicas:

Paleta de Cores.

Borracha (que é, na verdade, desenhar com a cor do fundo).

Slider de Espessura (funciona tanto para desenhar quanto para apagar).

Botão de Limpar Tela (global para a sala).

Controles de Interface: Atalhos de teclado (E para borracha, L para limpar, Ctrl+Z/Y) e correção de bugs de UI (como o "bug do slider").

🏛️ Arquitetura e Fluxo de Dados
Este projeto é dividido em duas partes: um "cérebro" (o servidor) e uma "tela" (o cliente).

1. Backend (O Cérebro - server/index.js)
Tecnologias: Node.js, Express, Socket.IO

Gerenciamento de Salas: Utiliza a funcionalidade socket.join(nomeDaSala) do Socket.IO para isolar a comunicação.

Gerenciamento de Estado (O Ponto Crítico): Em vez de um histórico simples, o servidor mantém um objeto historicosPorSala. Cada histórico de sala é um array de objetos complexos:

JavaScript

{
  idDono: "id_do_socket_do_usuario",
  dados: { cor: "#FFF", espessura: 4, ... },
  visivel: true
}
Lógica de Undo/Redo Pessoal: Quando um usuário emite um undo, o servidor não apaga a linha. Ele encontra a última linha com idDono daquele usuário e visivel: true, e a define como visivel: false. Em seguida, ele envia o histórico inteiro para todos na sala, que devem se redesenhar (o evento redraw-total).

2. Frontend (A Tela - public/sketch.js)
Tecnologias: p5.js, Socket.IO-client, HTML/CSS

Roteamento de Sala: O cliente lê a URL (window.location.pathname) para descobrir em qual sala ele deve entrar e envia essa informação (entrar-na-sala) para o servidor assim que se conecta.

Gerenciamento de Eventos:

socket.emit('desenho-local', ...): Envia os dados do mouse para o servidor.

socket.on('desenho-remoto', ...): Recebe um desenho de outro usuário e o adiciona à tela.

socket.on('redraw-total', ...): Recebe o histórico inteiro (após um Undo/Redo) e redesenha o canvas do zero, respeitando quais linhas estão visivel: true.

Fluxo de um Desenho
Usuário A (em /sala/abc) arrasta o mouse.

Frontend A (sketch.js) captura o evento mouseDragged().

Frontend A emite: socket.emit('desenho-local', { dados_do_desenho }).

Backend (index.js) recebe o evento.

Backend adiciona o idDono e visivel: true aos dados.

Backend salva no historicosPorSala['abc'].

Backend transmite para a sala: socket.broadcast.to('abc').emit('desenho-remoto', { ... }).

Frontend B (que também está na sala abc) recebe o evento desenho-remoto.

Frontend B chama a função desenharRemoto() e a linha aparece.

🛠️ Tecnologias Utilizadas
Backend: Node.js, Express.js, Socket.IO

Frontend: p5.js (para o canvas e desenho), Socket.IO (cliente), HTML5, CSS3

🚀 Como Executar o Projeto
Pré-requisitos
Node.js (que inclui o npm)

Passos
Clone este repositório.

Abra um terminal e navegue até a pasta server:

Bash

cd caminho/para/quadro-colaborativo/server
Instale as dependências do servidor:

Bash

npm install
(Isso irá instalar o express e o socket.io)

Inicie o servidor:

Bash

node index.js
O terminal deve mostrar Servidor rodando na porta 3000.

Testando a Colaboração
Abra um navegador e acesse http://localhost:3000 (isso colocará você na sala "principal").

Para testar as salas:

Abra uma aba em: http://localhost:3000/sala/design

Abra outra aba em: http://localhost:3000/sala/design

Abra uma terceira aba em: http://localhost:3000/sala/dev

Desenhos feitos na sala "design" só aparecerão nas duas primeiras abas. Desenhos na sala "dev" só aparecerão na terceira.