
require("dotenv").config();
const { Pool } = require("pg");

const db = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
});

async function fix() {
    try {
        await db.query(`
            ALTER TABLE lobbies
            ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'open'
        `);

        console.log("УСПЕХ! Столбец status добавлен.");
    } catch (error) {
        console.log("ОШИБКА:", error.message);
    } finally {
        await db.end();
    }
}

fix();
