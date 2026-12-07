
const sqlite3 = require("sqlite3").verbose();
const path = require("path");

const dbPath = path.join(__dirname, "../database/gamemate.db");

console.log("Путь к базе:", dbPath);

const db = new sqlite3.Database(dbPath, (error) => {
    if (error) {
        console.error("Ошибка базы данных:", error.message);
    } else {
        console.log("GameMate: база данных подключена!");
    }
});

db.serialize(() => {
    // Таблица пользователей
    db.run(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            password TEXT NOT NULL,
            game TEXT,
            rank TEXT
        )
    `);
    

    // Таблица приглашений
    db.run(`
        CREATE TABLE IF NOT EXISTS invitations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            sender TEXT NOT NULL,
            receiver TEXT NOT NULL,
            status TEXT DEFAULT 'pending',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `, (error) => {
        if (error) {
            console.log("Ошибка создания таблицы:", error.message);
            return;
        }

        // Проверяем наличие поля status
        db.all("PRAGMA table_info(invitations)", (error, columns) => {
            if (error) {
                console.log("Ошибка проверки таблицы:", error.message);
                return;
            }

            const hasStatus = columns.some(
                column => column.name === "status"
            );

            if (hasStatus) {
                console.log("Статус приглашений уже есть!");
            } else {
                db.run(
                    "ALTER TABLE invitations ADD COLUMN status TEXT DEFAULT 'pending'",
                    (alterError) => {
                        if (alterError) {
                            console.log("Ошибка добавления status:", alterError.message);
                        } else {
                            console.log("Статус приглашений добавлен!");
                        }
                    }
                );
            }
        });
    });
});
// Таблица сообщений
db.run(`
    CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sender TEXT NOT NULL,
        receiver TEXT NOT NULL,
        message TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`, (error) => {
    if (error) {
        console.log("Ошибка создания таблицы messages:", error.message);
    } else {
        console.log("Таблица messages готова!");
    }
});

// Таблица избранных игроков
db.run(`
    CREATE TABLE IF NOT EXISTS favorites (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL,
        favorite_username TEXT NOT NULL,
        UNIQUE(username, favorite_username)
    )
`, (error) => {
    if (error) {
        console.log("Ошибка создания таблицы favorites:", error.message);
    } else {
        console.log("Таблица favorites готова!");
    }
});
module.exports = db;

