
const request = require("supertest");
const app = require("../backend/server");
const db = require("../backend/database");

const user1 = `test_${Date.now()}`;
const user2 = `test_boundary_${Date.now()}`;

beforeAll(async () => {
    await db.ready;
});

afterAll(async () => {
    await db.ready.catch(() => {});

    await db.query(
        "DELETE FROM users WHERE username IN ($1, $2)",
        [user1, user2]
    );

    await db.end();
});

describe("GameMate — регистрация", () => {
    test("1. Успешная регистрация", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                username: user1,
                password: "GameMate123"
            });

        expect(response.status).toBe(201);
        expect(response.body.userId).toBeDefined();
    });

    test("2. Пароль ровно 8 символов", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                username: user2,
                password: "Pass1234"
            });

        expect(response.status).toBe(201);
    });

    test("3. Пустое имя пользователя", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                username: "",
                password: "GameMate123"
            });

        expect(response.status).toBe(400);
    });

    test("4. Слишком короткий пароль", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                username: "short_test",
                password: "123"
            });

        expect(response.status).toBe(400);
    });

    test("5. Числовое имя пользователя", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                username: 67892,
                password: "GameMate123"
            });

        expect(response.status).toBe(400);
    });
});
