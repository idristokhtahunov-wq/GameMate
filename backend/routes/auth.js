
const express = require("express");
const router = express.Router();
const db = require("../database");
const bcrypt = require("bcryptjs");

// Ждём подключения и создания таблиц
router.use((req, res, next) => {
    db.ready.then(() => next()).catch(error => {
        console.error("Ошибка базы:", error);
        res.status(500).json({
            message: "Ошибка подключения к базе данных"
        });
    });
});

// Регистрация
router.post("/register", async (req, res) => {
    const { username, password } = req.body;

    if (
        typeof username !== "string" ||
        typeof password !== "string" ||
        !username.trim() ||
        !password.trim()
    ) {
        return res.status(400).json({ message: "Заполни все поля" });
    }

    if (password.length < 8) {
        return res.status(400).json({
            message: "Пароль должен содержать минимум 8 символов"
        });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);

        const result = await db.query(
            "INSERT INTO users (username, password) VALUES ($1, $2) RETURNING id",
            [username.trim(), hashedPassword]
        );

        res.status(201).json({
            message: "Регистрация успешна!",
            userId: result.rows[0].id
        });
    } catch (error) {
        console.error(error);

        res.status(error.code === "23505" ? 409 : 500).json({
            message: error.code === "23505"
                ? "Такой пользователь уже существует"
                : "Ошибка сервера"
        });
    }
});

// Вход
router.post("/login", async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ message: "Заполни все поля" });
    }

    try {
        const result = await db.query(
            "SELECT * FROM users WHERE username = $1",
            [username]
        );

        const user = result.rows[0];

        if (!user) {
            return res.status(401).json({
                message: "Неверное имя пользователя или пароль"
            });
        }

        const valid = await bcrypt.compare(password, user.password);

        if (!valid) {
            return res.status(401).json({
                message: "Неверное имя пользователя или пароль"
            });
        }

        res.json({
            message: "Вход выполнен успешно!",
            userId: user.id,
            username: user.username
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Ошибка сервера" });
    }
});

// Сохранение профиля
router.post("/profile", async (req, res) => {
    const { username, game, rank } = req.body;

    if (!username || !game || !rank) {
        return res.status(400).json({ message: "Заполни все поля" });
    }

    try {
        const result = await db.query(
            "UPDATE users SET game = $1, rank = $2 WHERE username = $3",
            [game, rank, username]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ message: "Пользователь не найден" });
        }

        res.json({ message: "Профиль сохранён!" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Ошибка сохранения" });
    }
});

// Список игроков
router.get("/players", async (req, res) => {
    try {
        const result = await db.query(
            "SELECT id, username, game, rank FROM users WHERE game IS NOT NULL"
        );

        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Ошибка получения игроков" });
    }
});

// Отправка приглашения
router.post("/invite", async (req, res) => {
    const { sender, receiver } = req.body;

    if (!sender || !receiver) {
        return res.status(400).json({
            message: "Не удалось отправить приглашение"
        });
    }

    try {
        await db.query(
            "INSERT INTO invitations (sender, receiver) VALUES ($1, $2)",
            [sender, receiver]
        );

        res.json({ message: "Приглашение отправлено!" });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Ошибка сохранения приглашения"
        });
    }
});

// Мои приглашения
router.get("/invitations/:username", async (req, res) => {
    try {
        const result = await db.query(
            `SELECT id, sender, created_at, status
             FROM invitations
             WHERE receiver = $1
             ORDER BY id DESC`,
            [req.params.username]
        );

        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Ошибка загрузки приглашений" });
    }
});

// Принятие или отклонение приглашения
router.post("/invitations/:id/status", async (req, res) => {
    const { status, username } = req.body;

    if (!["accepted", "declined"].includes(status) || !username) {
        return res.status(400).json({ message: "Неверные данные" });
    }

    try {
        const result = await db.query(
            `UPDATE invitations
             SET status = $1
             WHERE id = $2 AND receiver = $3 AND status = 'pending'`,
            [status, req.params.id, username]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                message: "Приглашение не найдено"
            });
        }

        res.json({
            message: status === "accepted"
                ? "Приглашение принято!"
                : "Приглашение отклонено!"
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Ошибка обновления приглашения"
        });
    }
});

// Уведомления
router.get("/notifications/:username", async (req, res) => {
    try {
        const result = await db.query(
            `SELECT id, receiver, status, created_at
             FROM invitations
             WHERE sender = $1
             AND status IN ('accepted', 'declined')
             ORDER BY id DESC`,
            [req.params.username]
        );

        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Ошибка загрузки уведомлений"
        });
    }
});

// Отправка сообщения
router.post("/messages", async (req, res) => {
    const { sender, receiver, message } = req.body;

    if (!sender || !receiver || !message) {
        return res.status(400).json({ message: "Заполни все поля" });
    }

    try {
        await db.query(
            "INSERT INTO messages (sender, receiver, message) VALUES ($1, $2, $3)",
            [sender, receiver, message]
        );

        res.json({ message: "Сообщение отправлено!" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Ошибка отправки сообщения" });
    }
});

// Переписка
router.get("/messages/:user1/:user2", async (req, res) => {
    const { user1, user2 } = req.params;

    try {
        const result = await db.query(
            `SELECT * FROM messages
             WHERE (sender = $1 AND receiver = $2)
             OR (sender = $2 AND receiver = $1)
             ORDER BY id ASC`,
            [user1, user2]
        );

        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Ошибка загрузки сообщений" });
    }
});

// Добавление в избранное
router.post("/favorites", async (req, res) => {
    const { username, favorite_username } = req.body;

    if (!username || !favorite_username) {
        return res.status(400).json({ message: "Не указаны пользователи" });
    }

    if (username === favorite_username) {
        return res.status(400).json({
            message: "Нельзя добавить себя в избранное"
        });
    }

    try {
        await db.query(
            `INSERT INTO favorites (username, favorite_username)
             VALUES ($1, $2)`,
            [username, favorite_username]
        );

        res.json({ message: "Игрок добавлен в избранное!" });
    } catch (error) {
        console.error(error);

        res.status(error.code === "23505" ? 409 : 500).json({
            message: error.code === "23505"
                ? "Игрок уже в избранном"
                : "Ошибка добавления"
        });
    }
});

// Получение избранного
router.get("/favorites/:username", async (req, res) => {
    try {
        const result = await db.query(
            "SELECT favorite_username FROM favorites WHERE username = $1",
            [req.params.username]
        );

        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Ошибка загрузки избранного" });
    }
});

// Удаление из избранного
router.delete("/favorites", async (req, res) => {
    const { username, favorite_username } = req.body;

    if (!username || !favorite_username) {
        return res.status(400).json({ message: "Не указаны пользователи" });
    }

    try {
        await db.query(
            `DELETE FROM favorites
             WHERE username = $1 AND favorite_username = $2`,
            [username, favorite_username]
        );

        res.json({ message: "Игрок удалён из избранного!" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Ошибка удаления" });
    }
});

// Удаление своей карточки из поиска игроков
router.delete("/players/me", async (req, res) => {
    const { username } = req.body;

    if (!username) {
        return res.status(400).json({
            message: "Не удалось определить пользователя"
        });
    }

    try {
        const result = await db.query(
            "UPDATE users SET game = NULL, rank = NULL WHERE username = $1",
            [username]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                message: "Пользователь не найден"
            });
        }

        res.json({
            message: "Твоя карточка удалена из поиска!"
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Ошибка удаления карточки"
        });
    }
});

module.exports = router;
