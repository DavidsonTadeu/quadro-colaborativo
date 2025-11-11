let socket;
let corAtual;
let espessuraAtual;
let corFundo = 30; // O fundo cinza escuro
let corBorracha = '#1E1E1E'; // Cor hexadecimal do fundo (R:30, G:30, B:30)
let podeDesenhar = false; // Trava para evitar o bug do slider

// Função de p5.js: Roda UMA VEZ no início
function setup() {
    createCanvas(windowWidth, windowHeight);
    background(corFundo); // Define o fundo cinza escuro

    // 1. Define os valores iniciais
    corAtual = '#ECF0F1'; // Branco
    espessuraAtual = 4;   // Padrão (igual ao value="4" do slider)

    // 2. Conecta ao servidor
    socket = io();

    // --- LÓGICA DAS SALAS ---
    // 3. Pega o "caminho" da URL (ex: "/", ou "/sala/design")
    let caminho = window.location.pathname;
    let nomeDaSala;

    // 4. Decide o nome da sala
    if (caminho.startsWith('/sala/')) {
        // Se a URL for /sala/algo, pega o "algo"
        nomeDaSala = caminho.split('/')[2];
    } else {
        // Se for a página principal, entra na sala "principal"
        nomeDaSala = 'principal';
    }
    
    // 5. Avisa o servidor em qual sala queremos entrar
    socket.emit('entrar-na-sala', nomeDaSala);
    console.log(`Entrando na sala: ${nomeDaSala}`);
    // --- FIM DA LÓGICA DAS SALAS ---

    // 6. Configura os botões e o slider
    configurarControles();

    // 7. Ouve por eventos do servidor
    
    // Ouve pelo histórico (agora o servidor manda o da sala correta)
    socket.on('historico-completo', (historico) => {
        console.log("Recebendo histórico...");
        redesenharTudo(historico);
    });

    // Ouve por novos desenhos (em tempo real)
    socket.on('desenho-remoto', (item) => {
        // 'item' é o objeto { idDono, dados, visivel }
        // Um desenho novo é sempre visível, então apenas o desenhamos
        desenharRemoto(item.dados); 
    });
    
    // Ouve pelo evento de limpar
    socket.on('limpar-remoto', () => {
        limparTela();
    });

    // Ouve pelo evento de redesenho total (Undo/Redo Pessoal)
    socket.on('redraw-total', (historico) => {
        console.log("Redesenhando tudo (undo/redo)...");
        redesenharTudo(historico);
    });
}

// Roda UMA VEZ quando o mouse é pressionado
function mousePressed() {
    // Verifica se o mouse está "fora" da área da paleta
    // (60 pixels do topo é uma área segura para a paleta)
    if (mouseY > 60) {
        podeDesenhar = true;
    }
    // Se o clique for na paleta (mouseY <= 60),
    // 'podeDesenhar' continua 'false' e o mouseDragged não vai desenhar.
}

// Roda UMA VEZ quando o mouse é solto
function mouseReleased() {
    podeDesenhar = false; // Desativa a trava ao soltar o mouse
}

// Função de p5.js: Roda quando o mouse é arrastado
function mouseDragged() {
    // Só executa o desenho se a trava estiver ativa
    if (!podeDesenhar) {
        return;
    }
    
    // 1. Desenha localmente
    stroke(corAtual); 
    strokeWeight(espessuraAtual);
    line(pmouseX, pmouseY, mouseX, mouseY);

    // 2. Envia os dados para o servidor
    let dados = {
        x_anterior: pmouseX,
        y_anterior: pmouseY,
        x_atual: mouseX,
        y_atual: mouseY,
        cor: corAtual,
        espessura: espessuraAtual
    };
    
    // O servidor vai adicionar o 'idDono' e 'visivel'
    socket.emit('desenho-local', dados);
}

// Função para desenhar o que os OUTROS usuários (ou o histórico) fizeram
function desenharRemoto(dados) {
    stroke(dados.cor);
    strokeWeight(dados.espessura);
    line(dados.x_anterior, dados.y_anterior, dados.x_atual, dados.y_atual);
}

// Função para limpar a tela
function limparTela() {
    background(corFundo); // Apenas redesenha o fundo
}

// Função de redesenho (para histórico, undo/redo)
function redesenharTudo(historico) {
    limparTela(); // Limpa o canvas
    // Loop e desenha CADA item *visível* do histórico
    for (let item of historico) {
        if (item.visivel) {
            // Passa o objeto 'dados' aninhado para a função de desenhar
            desenharRemoto(item.dados);
        }
    }
}

// Função de p5.js: Roda UMA VEZ quando uma tecla é pressionada
function keyPressed() {
    
    // Tecla 'E' (Borracha)
    if (key === 'e' || key === 'E') {
        corAtual = corBorracha; // Apenas muda a cor
    }

    // Tecla 'L' (Limpar)
    if (key === 'l' || key === 'L') {
        limparTela(); // Limpa localmente
        socket.emit('limpar-tela'); // Avisa o servidor
    }
    
    // Atalhos Undo/Redo (Ctrl+Z / Ctrl+Y)
    if (keyIsDown(CONTROL) || keyIsDown(COMMAND)) {
        if (key === 'z' || key === 'Z') {
            socket.emit('undo');
        }
        if (key === 'y' || key === 'Y') {
            socket.emit('redo');
        }
    }
}

// Organiza a configuração dos botões e slider
function configurarControles() {
    
    // Botões de cor (só mudam a cor)
    select('#cor-vermelha').mousePressed(() => {
        corAtual = '#E74C3C';
    });
    select('#cor-verde').mousePressed(() => {
        corAtual = '#2ECC71';
    });
    select('#cor-azul').mousePressed(() => {
        corAtual = '#3498DB';
    });
    select('#cor-branca').mousePressed(() => {
        corAtual = '#ECF0F1';
    });

    // Botão Borracha (só muda a cor)
    select('#borracha-btn').mousePressed(() => {
        corAtual = corBorracha;
    });
    
    // Botão Limpar
    select('#limpar-btn').mousePressed(() => {
        limparTela(); 
        socket.emit('limpar-tela');
    });

    // Slider de Espessura
    select('#slider-espessura').input(function() {
        espessuraAtual = this.value();
    });
    
    // Botões Undo/Redo
    select('#undo-btn').mousePressed(() => {
        socket.emit('undo');
    });
    
    select('#redo-btn').mousePressed(() => {
        socket.emit('redo');
    });
}

// Função de p5.js: Roda quando a janela muda de tamanho
function windowResized() {
    resizeCanvas(windowWidth, windowHeight);
    
    // Redesenha o fundo
    limparTela();
    
    // Pede o histórico de novo ao servidor
    // O servidor vai enviar o 'historico-completo' da sala correta
    socket.emit('pedir-historico-redimensionar'); 
}