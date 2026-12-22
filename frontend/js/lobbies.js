
document.addEventListener("DOMContentLoaded", () => {
    const list = document.getElementById("lobbiesList");
    const modal = document.getElementById("createLobbyModal");
    const openButton = document.getElementById("openCreateLobby");
    const closeButton = document.getElementById("closeCreateLobby");
    const form = document.getElementById("createLobbyForm");
    const message = document.getElementById("lobbyMessage");

    if (!list) return;

    function getUsername() {
        return localStorage.getItem("username") ||
            localStorage.getItem("currentUsername") ||
            "Гость";
    }

    async function loadLobbies(game = "all") {
        try {
            const url = game === "all"
                ? "/api/lobbies"
                : `/api/lobbies?game=${encodeURIComponent(game)}`;

            const response = await fetch(url);
            const lobbies = await response.json();

            if (!response.ok) throw new Error("Не удалось загрузить комнаты");

            list.innerHTML = "";

            if (!lobbies.length) {
                list.innerHTML = "<p>Пока нет игровых комнат.</p>";
                return;
            }

            lobbies.forEach(lobby => {
                const card = document.createElement("div");
                card.className = "lobby-card";

                const players = Number(lobby.players_count || 0);
                const maxPlayers = Number(lobby.max_players || 5);

                card.innerHTML = `
                    <h3>${escapeHTML(lobby.title)}</h3>
                    <p>Игра: ${escapeHTML(lobby.game)}</p>
                    <p>Ранг: ${escapeHTML(lobby.rank || "Любой")}</p>
                    <p>Игроки: ${players}/${maxPlayers}</p>
                    <button class="join-lobby" data-id="${lobby.id}">
                        Присоединиться
                    </button>
                `;

                list.appendChild(card);
            });
        } catch (error) {
            list.innerHTML = "<p>Ошибка загрузки комнат.</p>";
            console.error(error);
        }
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }

    if (openButton && modal) {
        openButton.addEventListener("click", () => {
            modal.style.display = "flex";
        });
    }

    if (closeButton && modal) {
        closeButton.addEventListener("click", () => {
            modal.style.display = "none";
        });
    }

    if (form) {
        form.addEventListener("submit", async event => {
            event.preventDefault();

            const data = {
                title: document.getElementById("lobbyTitle").value.trim(),
                game: document.getElementById("lobbyGame").value,
                rank: document.getElementById("lobbyRank").value,
                maxPlayers: Number(document.getElementById("lobbyMaxPlayers").value),
                creator: getUsername()
            };

            try {
                const response = await fetch("/api/lobbies", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(data)
                });

                const result = await response.json();

                if (!response.ok) {
                    message.textContent = result.message || "Ошибка создания";
                    return;
                }

                message.textContent = "Комната создана!";
                form.reset();
                modal.style.display = "none";
                loadLobbies();
            } catch (error) {
                message.textContent = "Ошибка соединения с сервером";
            }
        });
    }

    list.addEventListener("click", async event => {
        const button = event.target.closest(".join-lobby");
        if (!button) return;

        try {
            const response = await fetch(`/api/lobbies/${button.dataset.id}/join`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username: getUsername() })
            });

            const result = await response.json();
            alert(result.message);

            if (response.ok) loadLobbies();
        } catch (error) {
            alert("Ошибка соединения с сервером");
        }
    });

    document.querySelectorAll(".filter-btn").forEach(button => {
        button.addEventListener("click", () => {
            loadLobbies(button.dataset.game || "all");
        });
    });

    loadLobbies();
});
