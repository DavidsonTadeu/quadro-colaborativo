const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

const PORT = 3000;
const publicPath = path.join(__dirname, '..', 'public');

// --- MUDANÇA 1: ROTEAMENTO ---
// Servimos os arquivos estáticos (como sketch.js)
app.use(express.static(publicPath));

// Servimos o index.html principal
app.get('/', (req, res) => {
    res.sendFile(path.join(publicPath, 'index.html'));
});

// *NOVO*: Rota para as salas
// /sala/qualquer-coisa-aqui
app.get('/sala/:nomeDaSala', (req, res) => {
    // Não importa o nome da sala, servimos o *mesmo* index.html
    // O cliente (p5.js) vai ler a URL e saber o nome da sala
    res.sendFile(path.join(publicPath, 'index.html'));
});

// --- MUDANÇA 2: ARMAZENAMENTO ---
// Em vez de um array, temos um objeto.
// A chave é o nome da sala, o valor é o array de histórico
let historicosPorSala = {};

// 5. Lógica do Socket.IO
io.on('connection', (socket) => {
    console.log(`Um novo usuário se conectou! (ID: ${socket.id})`);

    // --- MUDANÇA 3: ENTRANDO NA SALA ---
    // O cliente vai emitir 'entrar-na-sala' assim que conectar
    socket.on('entrar-na-sala', (nomeDaSala) => {
        
        socket.join(nomeDaSala); // Coloca o socket nesta sala
        socket.sala = nomeDaSala; // Guardamos o nome da sala no socket
        console.log(`Socket ${socket.id} entrou na sala: ${nomeDaSala}`);

        // Se a sala não existir no nosso histórico, cria uma nova
        if (!historicosPorSala[nomeDaSala]) {
            historicosPorSala[nomeDaSala] = [];
        }

        // Envia o histórico *dessa sala* SÓ para quem acabou de conectar
        socket.emit('historico-completo', historicosPorSala[nomeDaSala]);
    });

    // --- MUDANÇA 4: EVENTOS AGORA USAM A SALA ---
    
    // Ouve por novos desenhos
    socket.on('desenho-local', (dadosDoDesenho) => {
        const sala = socket.sala; // Pega a sala do socket
        if (!sala) return; // Se não estiver em uma sala, não faz nada

        const dadosComAutor = {
            idDono: socket.id,
            dados: dadosDoDesenho,
            visivel: true
        };
        
        // Limpa o redo pessoal (igual antes)
        let historico = historicosPorSala[sala];
        for (let i = historico.length - 1; i >= 0; i--) {
            if (historico[i].idDono === socket.id && !historico[i].visivel) {
                historico.splice(i, 1);
            }
        }
        
        historico.push(dadosComAutor);
        
        // Transmite o desenho SÓ para a sala correta
        socket.broadcast.to(sala).emit('desenho-remoto', dadosComAutor);
    });

    // Ouve por "Undo"
    socket.on('undo', () => {
        const sala = socket.sala;
        if (!sala) return;
        let historico = historicosPorSala[sala];
        
        let acaoDesfeita = false;
        for (let i = historico.length - 1; i >= 0; i--) {
            let item = historico[i];
            if (item.idDono === socket.id && item.visivel) {
                item.visivel = false;
                acaoDesfeita = true;
                break;
            }
        }
        
        if (acaoDesfeita) {
            // Manda TODOS da sala redesenharem
            io.to(sala).emit('redraw-total', historico);
        }
    });

    // Ouve por "Redo"
    socket.on('redo', () => {
        const sala = socket.sala;
        if (!sala) return;
        let historico = historicosPorSala[sala];
        
        let acaoRefeita = false;
        for (let i = 0; i < historico.length; i++) {
            let item = historico[i];
            if (item.idDono === socket.id && !item.visivel) {
                item.visivel = true;
                acaoRefeita = true;
                break;
            }
        }
        
        if (acaoRefeita) {
            // Manda TODOS da sala redesenharem
            io.to(sala).emit('redraw-total', historico);
        }
    });

    // Ouve por limpeza
    socket.on('limpar-tela', () => {
        const sala = socket.sala;
        if (!sala) return;
        
        historicosPorSala[sala] = []; // Limpa o histórico SÓ DESSA SALA
        io.to(sala).emit('limpar-remoto');
    });

    // Ouve por pedido de histórico (para redimensionar janela)
    socket.on('pedir-historico-redimensionar', () => {
        const sala = socket.sala;
        if (!sala) return;
        socket.emit('historico-completo', historicosPorSala[sala]);
    });

    socket.on('disconnect', () => {
        console.log(`Usuário desconectado. (ID: ${socket.id})`);
    });
});

server.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
    console.log(`Acesse http://localhost:${PORT} para a sala principal`);
    console.log(`Ou http://localhost:${PORT}/sala/sua-sala para outra sala`);
});