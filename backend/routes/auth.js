const express = require("express");
const router = express.Router();
const db = require("../database");
const bcrypt = require("bcryptjs");

// Регистрация
router.post("/register", async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({
            message: "Заполни все поля"
        });
    }

    if (password.length < 8) {
        return res.status(400).json({
            message: "Пароль должен содержать минимум 8 символов"
        });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);

        db.run(
            "INSERT INTO users (username, password) VALUES (?, ?)",
            [username, hashedPassword],
            function (error) {
                if (error) {
                    return res.status(400).json({
                        message: "Такой пользователь уже существует"
                    });
                }

                res.status(201).json({
                    message: "Регистрация успешна!",
                    userId: this.lastID
                });
            }
        );
    } catch (error) {
        res.status(500).json({
            message: "Ошибка сервера"
        });
    }
});
// Вход в аккаунт
router.post("/login", (req, res) => {
    const { username, password } = req.body;

    db.get(
        "SELECT * FROM users WHERE username = ?",
        [username],
        async (error, user) => {
            if (error) {
                return res.status(500).json({
                    message: "Ошибка сервера"
                });
            }

            if (!user) {
                return res.status(401).json({
                    message: "Пользователь не найден"
                });
            }

            const isPasswordValid = await bcrypt.compare(
                password,
                user.password
            );

            if (!isPasswordValid) {
                return res.status(401).json({
                    message: "Неверный пароль"
                });
            }

            res.json({
                message: "Вход выполнен успешно!",
                userId: user.id,
                username: user.username
            });
        }
    );
});
// Сохранение профиля
router.post("/profile", (req, res) => {
    const { username, game, rank } = req.body;

    if (!username || !game || !rank) {
        return res.status(400).json({
            message: "Заполни все поля"
        });
    }

    db.run(
        "UPDATE users SET game = ?, rank = ? WHERE username = ?",
        [game, rank, username],
        function (error) {
            if (error) {
                return res.status(500).json({
                    message: "Ошибка сохранения"
                });
            }

            res.json({
                message: "Профиль сохранён!"
            });
        }
    );
});
// Получение списка игроков
router.get("/players", (req, res) => {
    db.all(
        "SELECT id, username, game, rank FROM users WHERE game IS NOT NULL",
        [],
        (error, players) => {
            if (error) {
                return res.status(500).json({
                    message: "Ошибка получения игроков"
                });
            }

            res.json(players);
        }
    );
});
// Отправка приглашения
router.post("/invite", (req, res) => {
    const { sender, receiver } = req.body;

    if (!sender || !receiver) {
        return res.status(400).json({
            message: "Не удалось отправить приглашение"
        });
    }

    db.run(
        "INSERT INTO invitations (sender, receiver) VALUES (?, ?)",
        [sender, receiver],
        (error) => {
            if (error) {
                return res.status(500).json({
                    message: "Ошибка сохранения приглашения"
                });
            }

            res.json({
                message: "Приглашение отправлено!"
            });
        }
    );
});
// Получение моих приглашений
router.get("/invitations/:username", (req, res) => {
    const username = req.params.username;

    db.all(
        "SELECT id, sender, created_at, status FROM invitations WHERE receiver = ? ORDER BY id DESC",
        [username],
        (error, invitations) => {
            if (error) {
                console.log("ОШИБКА SQL:", error.message);

                return res.status(500).json({
                    message: error.message
                });
            }

            res.json(invitations);
        }
    );
});
// Принятие или отклонение приглашения
router.post("/invitations/:id/status", (req, res) => {
    const { status, username } = req.body;
    const invitationId = req.params.id;

    if (!["accepted", "declined"].includes(status)) {
        return res.status(400).json({
            message: "Неверный статус"
        });
    }

    if (!username) {
        return res.status(400).json({
            message: "Не указан пользователь"
        });
    }

    db.run(
        `UPDATE invitations
         SET status = ?
         WHERE id = ? AND receiver = ? AND status = 'pending'`,
        [status, invitationId, username],
        function (error) {
            if (error) {
                return res.status(500).json({
                    message: "Ошибка обновления приглашения"
                });
            }

            if (this.changes === 0) {
                return res.status(404).json({
                    message: "Приглашение не найдено"
                });
            }

            res.json({
                message: status === "accepted"
                    ? "Приглашение принято!"
                    : "Приглашение отклонено!"
            });
        }
    );
});
// Получение уведомлений
router.get("/notifications/:username", (req, res) => {
    const username = req.params.username;

    db.all(
        `SELECT id, receiver, status, created_at
         FROM invitations
         WHERE sender = ?
         AND status IN ('accepted', 'declined')
         ORDER BY id DESC`,
        [username],
        (error, notifications) => {
            if (error) {
                console.log("Ошибка уведомлений:", error.message);

                return res.status(500).json({
                    message: "Ошибка загрузки уведомлений"
                });
            }

            res.json(notifications);
        }
    );
});
// Отправка сообщения
router.post("/messages", (req, res) => {
    const { sender, receiver, message } = req.body;

    if (!sender || !receiver || !message) {
        return res.status(400).json({
            message: "Заполни все поля"
        });
    }

    db.run(
        "INSERT INTO messages (sender, receiver, message) VALUES (?, ?, ?)",
        [sender, receiver, message],
        function (error) {
            if (error) {
                return res.status(500).json({
                    message: "Ошибка отправки сообщения"
                });
            }

            res.json({
                message: "Сообщение отправлено!"
            });
        }
    );
});

// Получение переписки
router.get("/messages/:user1/:user2", (req, res) => {
    const { user1, user2 } = req.params;

    db.all(
        `SELECT * FROM messages
         WHERE (sender = ? AND receiver = ?)
         OR (sender = ? AND receiver = ?)
         ORDER BY id ASC`,
        [user1, user2, user2, user1],
        (error, messages) => {
            if (error) {
                return res.status(500).json({
                    message: "Ошибка загрузки сообщений"
                });
            }

            res.json(messages);
        }
    );
});


// Добавление игрока в избранное
router.post("/favorites", (req, res) => {
    const { username, favorite_username } = req.body;

    if (!username || !favorite_username) {
        return res.status(400).json({
            message: "Не указаны пользователи"
        });
    }

    if (username === favorite_username) {
        return res.status(400).json({
            message: "Нельзя добавить себя в избранное"
        });
    }

    db.run(
        `INSERT INTO favorites (username, favorite_username)
         VALUES (?, ?)`,
        [username, favorite_username],
        (error) => {
            if (error) {
                if (error.code === "SQLITE_CONSTRAINT") {
                    return res.status(409).json({
                        message: "Игрок уже в избранном"
                    });
                }

                return res.status(500).json({
                    message: "Ошибка добавления"
                });
            }

            res.json({ message: "Игрок добавлен в избранное!" });
        }
    );
});

// Получение избранных игроков
router.get("/favorites/:username", (req, res) => {
    db.all(
        `SELECT favorite_username FROM favorites
         WHERE username = ?`,
        [req.params.username],
        (error, players) => {
            if (error) {
                return res.status(500).json({
                    message: "Ошибка загрузки избранного"
                });
            }

            res.json(players);
        }
    );
});

// Удаление игрока из избранного
router.delete("/favorites", (req, res) => {
    const { username, favorite_username } = req.body;

    if (!username || !favorite_username) {
        return res.status(400).json({
            message: "Не указаны пользователи"
        });
    }

    db.run(
        `DELETE FROM favorites
         WHERE username = ? AND favorite_username = ?`,
        [username, favorite_username],
        function (error) {
            if (error) {
                return res.status(500).json({
                    message: "Ошибка удаления"
                });
            }

            res.json({ message: "Игрок удалён из избранного!" });
        }
    );
});

module.exports = router;