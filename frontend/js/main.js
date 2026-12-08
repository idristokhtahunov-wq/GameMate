
console.log("GameMate успешно запущен!");

// Регистрация
const registerForm = document.getElementById("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const username = document.getElementById("username").value;
        const password = document.getElementById("password").value;
        const message = document.getElementById("message");

        try {
            const response = await fetch("/api/auth/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username, password })
            });

            const data = await response.json();
            message.textContent = data.message;
        } catch (error) {
            message.textContent = "Ошибка соединения с сервером";
        }
    });
}

// Вход
const loginButton = document.getElementById("loginButton");

if (loginButton) {
    loginButton.addEventListener("click", async function () {
        const username = document.getElementById("username").value;
        const password = document.getElementById("password").value;
        const message = document.getElementById("message");

        try {
            const response = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username, password })
            });

            const data = await response.json();
            message.textContent = data.message;

            if (response.ok) {
                localStorage.setItem("username", data.username);
                window.location.href = "profile.html";
            }
        } catch (error) {
            message.textContent = "Ошибка соединения с сервером";
        }
    });
}

// Профиль
const profileName = document.getElementById("profileName");

if (profileName) {
    profileName.textContent =
        localStorage.getItem("username") || "Гость";
}

const logoutButton = document.getElementById("logoutButton");

if (logoutButton) {
    logoutButton.addEventListener("click", function () {
        localStorage.removeItem("username");
        window.location.href = "login.html";
    });
}

// Сохранение профиля
const saveProfileButton = document.getElementById("saveProfile");

if (saveProfileButton) {
    saveProfileButton.addEventListener("click", async function () {
        const game = document.getElementById("profileGame").value;
        const rank = document.getElementById("profileRank").value;
        const username = localStorage.getItem("username");
        const message = document.getElementById("profileMessage");

        if (!game || !rank) {
            message.textContent = "Выбери игру и ранг!";
            return;
        }

        try {
            const response = await fetch("/api/auth/profile", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username, game, rank })
            });

            const data = await response.json();
            message.textContent = data.message;

            if (response.ok) {
                localStorage.setItem("profileGame", game);
                localStorage.setItem("profileRank", rank);
            }
        } catch (error) {
            message.textContent = "Ошибка соединения с сервером";
        }
    });
}

// Загрузка игроков

const playersContainer = document.getElementById("players");
const gameFilter = document.getElementById("game");

if (playersContainer) {
    async function loadPlayers() {
        try {
            const response = await fetch("/api/auth/players");
            const players = await response.json();

            const selectedGame = gameFilter ? gameFilter.value : "";

            const filteredPlayers = selectedGame
                ? players.filter(player => player.game === selectedGame)
                : players;

            playersContainer.innerHTML = "";

            if (filteredPlayers.length === 0) {
                playersContainer.textContent = "Игроков в этой игре пока нет.";
                return;
            }

            filteredPlayers.forEach(function (player) {
                const card = document.createElement("div");
                card.className = "player-card";

                const title = document.createElement("h3");
                title.textContent = player.username;

                const game = document.createElement("p");
                game.className = "game";
                game.textContent = player.game;

                const rank = document.createElement("p");
                rank.textContent = "Ранг: " + (player.rank || "Не указан");

                const button = document.createElement("button");
                button.textContent = "Пригласить";


            
const currentUsername = localStorage.getItem("username");

if (currentUsername === player.username) {
    const deleteButton = document.createElement("button");
    deleteButton.textContent = "Удалить мою карточку";

    deleteButton.addEventListener("click", async function () {
        if (!confirm("Ты действительно хочешь удалить свою карточку из поиска?")) {
            return;
        }

        try {
            const response = await fetch("/api/auth/players/me", {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ username: currentUsername })
            });

            const data = await response.json();
            alert(data.message);

            if (response.ok) {
                loadPlayers();
            }
        } catch (error) {
            alert("Ошибка соединения с сервером.");
        }
    });

    card.appendChild(deleteButton);
}




const favoriteButton = document.createElement("button");
favoriteButton.textContent = "⭐ В избранное";

favoriteButton.addEventListener("click", async function () {
    const username = localStorage.getItem("username");

    if (!username) {
        alert("Сначала войди в аккаунт.");
        return;
    }

    try {
        const response = await fetch("/api/auth/favorites", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                username: username,
                favorite_username: player.username
            })
        });

        const data = await response.json();
        alert(data.message);
    } catch (error) {
        alert("Ошибка соединения с сервером.");
    }
});


                button.addEventListener("click", async function () {
                    const sender = localStorage.getItem("username");

                    if (!sender) {
                        alert("Сначала войди в аккаунт.");
                        return;
                    }

                    try {
                        const response = await fetch("/api/auth/invite", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                                sender: sender,
                                receiver: player.username
                            })
                        });

                        const data = await response.json();
                        alert(data.message);
                    } catch (error) {
                        alert("Ошибка соединения с сервером.");
                    }
                });

                card.append(title, game, rank, button, favoriteButton);
                playersContainer.appendChild(card);
            });
        } catch (error) {
            playersContainer.textContent = "Ошибка загрузки игроков.";
        }
    }

    loadPlayers();

    if (gameFilter) {
        gameFilter.addEventListener("change", loadPlayers);
    }
}


// Обновление статуса приглашения
async function updateInvitation(id, status) {
    const username = localStorage.getItem("username");

    try {
        const response = await fetch(
            "/api/auth/invitations/" + id + "/status",
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status, username })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message);
        }

        alert(result.message);
        location.reload();
    } catch (error) {
        alert("Ошибка: " + error.message);
    }
}

// Загрузка приглашений
const invitationsContainer = document.getElementById("invitations");

if (invitationsContainer) {
    async function loadInvitations() {
        const username = localStorage.getItem("username");

        if (!username) {
            invitationsContainer.textContent = "Сначала войди в аккаунт.";
            return;
        }

        try {
            const response = await fetch(
                "/api/auth/invitations/" + encodeURIComponent(username)
            );

            const invitations = await response.json();

            if (!response.ok) {
                throw new Error("Ошибка загрузки");
            }

            invitationsContainer.innerHTML = "";

            if (invitations.length === 0) {
                invitationsContainer.textContent = "Пока приглашений нет.";
                return;
            }

            invitations.forEach(function (invitation) {
                const card = document.createElement("div");
                card.className = "player-card";

                const title = document.createElement("h3");
                title.textContent = invitation.sender;

                const date = document.createElement("p");
                date.textContent = "Дата: " + invitation.created_at;

                const status = document.createElement("p");

                if (invitation.status === "accepted") {
                    status.textContent = "Приглашение принято";
                } else if (invitation.status === "declined") {
                    status.textContent = "Приглашение отклонено";
                } else {
                    status.textContent = "Ожидает ответа";
                }

                card.append(title, date, status);

                if (invitation.status === "pending") {
                    const acceptButton = document.createElement("button");
                    acceptButton.textContent = "Принять";

                    const declineButton = document.createElement("button");
                    declineButton.textContent = "Отклонить";

                    acceptButton.addEventListener("click", function () {
                        updateInvitation(invitation.id, "accepted");
                    });

                    declineButton.addEventListener("click", function () {
                        updateInvitation(invitation.id, "declined");
                    });

                    card.append(acceptButton, declineButton);
                }

                invitationsContainer.appendChild(card);
            });
        } catch (error) {
            invitationsContainer.textContent = "Ошибка загрузки приглашений.";
        }
    }

    loadInvitations();
}
// Загрузка уведомлений
const notificationsContainer = document.getElementById("notifications");

if (notificationsContainer) {
    async function loadNotifications() {
        const username = localStorage.getItem("username");

        if (!username) {
            notificationsContainer.textContent = "Сначала войди в аккаунт.";
            return;
        }

        try {
            const response = await fetch(
                "/api/auth/notifications/" + encodeURIComponent(username)
            );

            const notifications = await response.json();

            if (!response.ok) {
                throw new Error("Ошибка загрузки");
            }

            notificationsContainer.innerHTML = "";

            if (notifications.length === 0) {
                notificationsContainer.textContent = "Новых уведомлений пока нет.";
                return;
            }

            notifications.forEach(function (notification) {
                const card = document.createElement("div");
                card.className = "player-card";

                const title = document.createElement("h3");
                title.textContent = notification.receiver;

                const message = document.createElement("p");

                message.textContent =
                    notification.status === "accepted"
                        ? "Принял твоё приглашение!"
                        : "Отклонил твоё приглашение.";

                card.append(title, message);
                notificationsContainer.appendChild(card);
            });
        } catch (error) {
            notificationsContainer.textContent = "Ошибка загрузки уведомлений.";
        }
    }

    loadNotifications();
}

// Чат GameMate
const messagesBlock = document.getElementById("messages");
const sendMessageButton = document.getElementById("sendMessage");

if (messagesBlock && sendMessageButton) {
    const currentUser = localStorage.getItem("username");
    const receiverInput = document.getElementById("receiver");
    const messageInput = document.getElementById("messageInput");

    async function loadMessages() {
        const receiver = receiverInput.value.trim();

        if (!receiver || !currentUser) return;

        const response = await fetch(
            `/api/auth/messages/${encodeURIComponent(currentUser)}/${encodeURIComponent(receiver)}`
        );

        const messages = await response.json();

        messagesBlock.innerHTML = "";

        messages.forEach(msg => {
            const item = document.createElement("p");
            item.textContent = msg.message;
            item.className = msg.sender === currentUser
                ? "my-message"
                : "their-message";
            messagesBlock.appendChild(item);
        });
    }

    sendMessageButton.addEventListener("click", async () => {
        const receiver = receiverInput.value.trim();
        const message = messageInput.value.trim();

        if (!receiver || !message || !currentUser) {
            alert("Заполни имя игрока и сообщение");
            return;
        }

        const response = await fetch("/api/auth/messages", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                sender: currentUser,
                receiver,
                message
            })
        });

        if (response.ok) {
            messageInput.value = "";
            loadMessages();
        } else {
            alert("Не удалось отправить сообщение");
        }
    });

    receiverInput.addEventListener("change", loadMessages);
    setInterval(loadMessages, 3000);
}


const favoritesContainer = document.getElementById("favorites");
console.log("ИЗБРАННОЕ: блок запущен");

if (favoritesContainer) {
    async function loadFavorites() {
        const username = localStorage.getItem("username");

        if (!username) {
            favoritesContainer.textContent = "Сначала войди в аккаунт.";
            return;
        }

        try {
            const response = await fetch(
                `/api/auth/favorites/${encodeURIComponent(username)}`
            );

            const favorites = await response.json();

            favoritesContainer.innerHTML = "";

            if (favorites.length === 0) {
                favoritesContainer.textContent = "Избранных игроков пока нет.";
                return;
            }

            favorites.forEach(function (player) {
                const card = document.createElement("div");
                card.className = "player-card";

                const title = document.createElement("h3");
                title.textContent = player.favorite_username;

                const removeButton = document.createElement("button");
                removeButton.textContent = "Удалить из избранного";

                removeButton.addEventListener("click", async function () {
                    const deleteResponse = await fetch("/api/auth/favorites", {
                        method: "DELETE",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            username: username,
                            favorite_username: player.favorite_username
                        })
                    });

                    if (deleteResponse.ok) {
                        loadFavorites();
                    } else {
                        alert("Не удалось удалить игрока.");
                    }
                });

                card.append(title, removeButton);
                favoritesContainer.appendChild(card);
            });
        } catch (error) {
            favoritesContainer.textContent = "Ошибка загрузки избранного.";
        }
    }

    loadFavorites();
}

