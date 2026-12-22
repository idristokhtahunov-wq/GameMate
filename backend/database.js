
const { Pool } = require("pg");

if (!process.env.DATABASE_URL) {
    throw new Error("Не задана переменная DATABASE_URL");
}

const db = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
});

db.ready = (async () => {
    await db.query("SELECT 1");

    await db.query(`
        CREATE TABLE IF NOT EXISTS users (
            id SERIAL PRIMARY KEY,
            username TEXT NOT NULL UNIQUE,
            password TEXT NOT NULL,
            game TEXT,
            rank TEXT
        )
    `);

    await db.query(`
        CREATE TABLE IF NOT EXISTS invitations (
            id SERIAL PRIMARY KEY,
            sender TEXT NOT NULL,
            receiver TEXT NOT NULL,
            status TEXT DEFAULT 'pending',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);

    await db.query(`
        CREATE TABLE IF NOT EXISTS messages (
            id SERIAL PRIMARY KEY,
            sender TEXT NOT NULL,
            receiver TEXT NOT NULL,
            message TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);

    await db.query(`
        CREATE TABLE IF NOT EXISTS favorites (
            id SERIAL PRIMARY KEY,
            username TEXT NOT NULL,
            favorite_username TEXT NOT NULL,
            UNIQUE(username, favorite_username)
        )
    `);

    await db.query(`
        CREATE TABLE IF NOT EXISTS lobbies (
            id SERIAL PRIMARY KEY,
            title TEXT NOT NULL,
            game TEXT NOT NULL,
            rank TEXT NOT NULL,
            max_players INTEGER NOT NULL CHECK (max_players BETWEEN 2 AND 10),
            creator TEXT NOT NULL,
            status TEXT DEFAULT 'open',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);

    await db.query(`
        CREATE TABLE IF NOT EXISTS lobby_members (
            id SERIAL PRIMARY KEY,
            lobby_id INTEGER NOT NULL REFERENCES lobbies(id) ON DELETE CASCADE,
            username TEXT NOT NULL,
            joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(lobby_id, username)
        )
    `);

    console.log("GameMate: PostgreSQL подключена!");
})();

db.on("error", (error) => {
    console.error("Ошибка PostgreSQL:", error.message);
});

module.exports = db;
