const { neon } = require('@netlify/neon');

exports.handler = async (event) => {
    // 1. Liga ao Neon usando a variável que o Netlify criou automaticamente
    const sql = neon(process.env.NETLIFY_DATABASE_URL);

    try {
        // --- LÓGICA PARA REGISTAR PONTO (POST) ---
        if (event.httpMethod === 'POST') {
            const { nome, tipo, dataISO, hora, dataTexto } = JSON.parse(event.body);
            
            // Insere os dados na tabela 'registos_ponto'
            await sql`
                INSERT INTO registos_ponto (nome, tipo, data_iso, hora, data_texto)
                VALUES (${nome}, ${tipo}, ${dataISO}, ${hora}, ${dataTexto})
            `;
            
            return { 
                statusCode: 200, 
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ message: "Sucesso" }) 
            };
        }

        // --- LÓGICA PARA LER PONTOS (GET) ---
        if (event.httpMethod === 'GET') {
            // Se houver uma data no link (?data=2026-03-19), usa essa. Se não, usa a de hoje.
            const dataFiltro = event.queryStringParameters.data || new Date().toISOString().split('T')[0];
            
            // Vai buscar os nomes, tipos e horas (formatadas) da base de dados
            const rows = await sql`
                SELECT 
                    nome, 
                    tipo, 
                    TO_CHAR(hora, 'HH24:MI:SS') as hora, 
                    data_iso, 
                    data_texto 
                FROM registos_ponto 
                WHERE data_iso = ${dataFiltro}
                ORDER BY criado_em ASC
            `;
            
            return { 
                statusCode: 200, 
                headers: { 
                    "Content-Type": "application/json",
                    "Access-Control-Allow-Origin": "*" 
                },
                body: JSON.stringify(rows) 
            };
        }

        // Caso tentem usar outro método (PUT, DELETE, etc)
        return { statusCode: 405, body: "Método Não Permitido" };

    } catch (error) {
        console.error("Erro na função:", error);
        return { 
            statusCode: 500, 
            body: JSON.stringify({ error: error.message }) 
        };
    }
};