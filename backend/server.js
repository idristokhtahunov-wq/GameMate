
require("dotenv").config();

const express = require("express");
const path = require("path");
const db = require("./database");
const authRoutes = require("./routes/auth");

const app = express();
const PORT = process.env.PORT || 3000;

// Ограничиваем размер JSON-запроса
app.use(express.json({ limit: "10kb" }));

app.use("/api/auth", authRoutes);

app.use(express.static(
    path.join(__dirname, "../frontend")
));

app.get("/api/health", (req, res) => {
    res.json({
        status: "ok",
        message: "GameMate server is running"
    });
});

// Локальный запуск
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`GameMate запущен: http://localhost:${PORT}`);
    });
}

module.exports = app;
