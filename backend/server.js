
require("dotenv").config();

const express = require("express");
const path = require("path");
const db = require("./database");
const authRoutes = require("./routes/auth");
const lobbyRoutes = require("./routes/lobbies");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "10kb" }));

app.use("/api/auth", authRoutes);
app.use("/api/lobbies", lobbyRoutes);

app.use(express.static(path.join(__dirname, "../frontend")));

app.get("/api/health", async (req, res) => {
    try {
        await db.ready;
        await db.query("SELECT 1");
        res.json({ status: "ok", message: "GameMate server is running" });
    } catch {
        res.status(500).json({ status: "error" });
    }
});

if (require.main === module) {
    db.ready.then(() => {
        app.listen(PORT, () => {
            console.log(`GameMate запущен: http://localhost:${PORT}`);
        });
    }).catch(error => {
        console.error("Ошибка запуска:", error);
        process.exit(1);
    });
}

module.exports = app;

