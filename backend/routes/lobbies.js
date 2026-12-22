
const express = require("express");
const router = express.Router();
const db = require("../database");

router.use((req, res, next) => {
    db.ready.then(() => next()).catch(next);
});

// Получить список комнат
router.get("/", async (req, res) => {
    try {
        const { game } = req.query;

        let query = `
            SELECT
                l.*,
                COUNT(lm.id)::int AS players_count
            FROM lobbies l
            LEFT JOIN lobby_members lm ON lm.lobby_id = l.id
            WHERE l.status = 'open'
        `;

        const values = [];

        if (game && game !== "all") {
            values.push(game);
            query += ` AND l.game = $1`;
        }

        query += ` GROUP BY l.id ORDER BY l.created_at DESC`;

        const result = await db.query(query, values);
        res.json(result.rows);
    } catch (error) {
        console.error("Ошибка загрузки комнат:", error);
        res.status(500).json({ message: "Ошибка сервера" });
    }
});

// Создать комнату
router.post("/", async (req, res) => {
    const { title, game, rank, maxPlayers, creator } = req.body;

    if (!title || !game || !creator) {
        return res.status(400).json({ message: "Заполни все обязательные поля" });
    }

   const client = await db.connect();

    try {
        await client.query("BEGIN");

        const result = await client.query(
            `INSERT INTO lobbies
            (title, game, rank, max_players, creator, status)
            VALUES ($1, $2, $3, $4, $5, 'open')
            RETURNING *`,
            [title, game, rank || "Любой", maxPlayers || 5, creator]
        );

        await client.query(
            `INSERT INTO lobby_members (lobby_id, username)
            VALUES ($1, $2)`,
            [result.rows[0].id, creator]
        );

        await client.query("COMMIT");

        res.status(201).json({
            message: "Комната создана!",
            lobby: result.rows[0]
        });
    } catch (error) {
        await client.query("ROLLBACK");
        console.error("Ошибка создания комнаты:", error);
        res.status(500).json({ message: "Не удалось создать комнату" });
    } finally {
        client.release();
    }
});

// Присоединиться к комнате
router.post("/:id/join", async (req, res) => {
    const { username } = req.body;
    const lobbyId = req.params.id;

    if (!username) {
        return res.status(400).json({ message: "Укажи имя пользователя" });
    }

    try {
        const lobbyResult = await db.query(
            "SELECT * FROM lobbies WHERE id = $1 AND status = 'open'",
            [lobbyId]
        );

        if (lobbyResult.rows.length === 0) {
            return res.status(404).json({ message: "Комната не найдена" });
        }

        const lobby = lobbyResult.rows[0];

        const members = await db.query(
            "SELECT * FROM lobby_members WHERE lobby_id = $1",
            [lobbyId]
        );

        if (members.rows.some(member => member.username === username)) {
            return res.status(400).json({ message: "Ты уже в этой комнате" });
        }

        if (members.rows.length >= lobby.max_players) {
            return res.status(400).json({ message: "Комната заполнена" });
        }

        await db.query(
            "INSERT INTO lobby_members (lobby_id, username) VALUES ($1, $2)",
            [lobbyId, username]
        );

        res.json({ message: "Ты присоединился к комнате!" });
    } catch (error) {
        console.error("Ошибка присоединения:", error);
        res.status(500).json({ message: "Ошибка сервера" });
    }
});

module.exports = router;
