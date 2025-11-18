const express = require('express');
const mysql = require('mysql2/promise');

const app = express();
const PORT = 3000;

const dbConfig = {
    host: process.env.MYSQL_HOST || 'mysql',
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || 'root',
    database: process.env.MYSQL_DATABASE || 'fullcycle'
};

let pool;

async function connectDB() {
    try {
        pool = mysql.createPool({
            ...dbConfig,
            waitForConnections: true,
            connectionLimit: 10,
            queueLimit: 0
        });

        const connection = await pool.getConnection();
        console.log('Conectado ao MySQL!');
        connection.release();
    } catch (error) {
        console.error('Erro ao conectar ao MySQL:', error.message);
        setTimeout(connectDB, 2000);
    }
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', async (req, res) => {
    try {
        const [rows] = await pool.execute('SELECT name FROM people ORDER BY id');
        const names = rows.map(row => row.name);

        let html = '<h1>Full Cycle Rocks!</h1>\n';
        html += '<form method="POST" action="/" style="margin-bottom: 20px;">\n';
        html += '<input type="text" name="name" placeholder="Digite um nome" required>\n';
        html += '<button type="submit">Adicionar</button>\n';
        html += '</form>\n';
        html += '<ul>\n';

        if (names.length === 0) {
            html += '<li>Nenhum nome cadastrado ainda.</li>\n';
        } else {
            names.forEach(name => {
                html += `<li>${name}</li>\n`;
            });
        }

        html += '</ul>';

        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.send(html);
    } catch (error) {
        console.error('Erro ao buscar nomes:', error);
        res.status(500).send('<h1>Erro ao buscar nomes do banco de dados</h1>');
    }
});

app.post('/', async (req, res) => {
    try {
        const { name } = req.body;

        if (!name || name.trim() === '') {
            return res.status(400).send('<h1>Nome é obrigatório</h1>');
        }

        await pool.execute('INSERT INTO people (name) VALUES (?)', [name.trim()]);

        res.redirect('/');
    } catch (error) {
        console.error('Erro ao inserir nome:', error);
        res.status(500).send('<h1>Erro ao inserir nome no banco de dados</h1>');
    }
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor rodando na porta ${PORT}`);
    connectDB();
});

