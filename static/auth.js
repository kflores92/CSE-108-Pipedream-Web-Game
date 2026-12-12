(function () {
    "use strict";

    var currentUser = null;

    var authGate = document.getElementById("auth-gate");
    var landingPage = document.getElementById("landing-page");
    var gameShell = document.getElementById("game-shell");

    var tabLogin = document.getElementById("tab-login");
    var tabSignup = document.getElementById("tab-signup");
    var formLogin = document.getElementById("form-login");
    var formSignup = document.getElementById("form-signup");
    var authError = document.getElementById("auth-error");

    var welcomeUsername = document.getElementById("welcome-username");
    var statHighestLevel = document.getElementById("stat-highest-level");
    var statHighestScore = document.getElementById("stat-highest-score");

    var btnPlayGame = document.getElementById("btn-play-game");
    var btnLeaderboard = document.getElementById("btn-leaderboard");
    var btnAdminUsers = document.getElementById("btn-admin-users");
    var btnLogout = document.getElementById("btn-logout");

    var modalLeaderboard = document.getElementById("modal-leaderboard");
    var leaderboardBody = document.getElementById("leaderboard-body");
    var modalAdmin = document.getElementById("modal-admin");
    var adminUsersBody = document.getElementById("admin-users-body");

    function ajaxRequest(method, url, payload, callback) {
        var xhr = new XMLHttpRequest();
        xhr.open(method, url, true);
        xhr.setRequestHeader("Content-Type", "application/json");

        xhr.onreadystatechange = function () {
            if (xhr.readyState === 4) {
                var parsed = {};
                try {
                    parsed = JSON.parse(xhr.responseText);
                } catch (e) {
                    parsed = { error: "Unexpected server response." };
                }
                callback(xhr.status, parsed);
            }
        };

        if (payload !== null && payload !== undefined) {
            xhr.send(JSON.stringify(payload));
        } else {
            xhr.send();
        }
    }

    function showError(msg) {
        authError.textContent = msg;
        authError.classList.remove("hidden");
    }

    function clearError() {
        authError.textContent = "";
        authError.classList.add("hidden");
    }

    function createAdminDeleteButton(userId, username) {
        var button = document.createElement("button");
        button.type = "button";
        button.className = "btn btn-danger";
        button.textContent = "Delete";
        button.addEventListener("click", function () {
            if (!window.confirm("Delete user " + username + "? This cannot be undone.")) {
                return;
            }

            ajaxRequest("DELETE", "/api/admin/users/" + encodeURIComponent(userId), null, function (status, data) {
                if (status === 200) {
                    loadAdminUsers();
                } else {
                    window.alert(data.error || "Unable to delete user.");
                }
            });
        });
        return button;
    }

    function switchTab(mode) {
        clearError();
        if (mode === "login") {
            tabLogin.classList.add("active");
            tabSignup.classList.remove("active");
            formLogin.classList.remove("hidden");
            formSignup.classList.add("hidden");
        } else {
            tabSignup.classList.add("active");
            tabLogin.classList.remove("active");
            formSignup.classList.remove("hidden");
            formLogin.classList.add("hidden");
        }
    }

    function renderLandingStats(user) {
        if (!user) {
            return;
        }
        currentUser = user;
        welcomeUsername.textContent = user.username;
        statHighestLevel.textContent = String(user.highest_level);
        statHighestScore.textContent = String(user.highest_score);

        if (user.is_admin) {
            btnAdminUsers.classList.remove("hidden");
        } else {
            btnAdminUsers.classList.add("hidden");
        }
    }

    function showLandingPage() {
        authGate.classList.add("hidden");
        gameShell.classList.add("hidden");
        landingPage.classList.remove("hidden");

        if (window.PipeGame && typeof window.PipeGame.lockForAuth === "function") {
            window.PipeGame.lockForAuth();
        }
    }

    function onAuthenticated(user) {
        renderLandingStats(user);
        showLandingPage();
    }

    function onLoggedOut() {
        currentUser = null;
        landingPage.classList.add("hidden");
        gameShell.classList.add("hidden");
        modalLeaderboard.classList.add("hidden");
        modalAdmin.classList.add("hidden");
        authGate.classList.remove("hidden");
        switchTab("login");

        if (window.PipeGame && typeof window.PipeGame.lockForAuth === "function") {
            window.PipeGame.lockForAuth();
        }
    }

    function loadAdminUsers() {
        adminUsersBody.innerHTML = "<tr><td colspan=\"7\">Loading...</td></tr>";
        modalAdmin.classList.remove("hidden");

        ajaxRequest("GET", "/api/admin/users", null, function (status, data) {
            if (status !== 200 || !data.users) {
                adminUsersBody.innerHTML = "<tr><td colspan=\"7\">Unable to load users.</td></tr>";
                return;
            }

            adminUsersBody.innerHTML = "";
            for (var i = 0; i < data.users.length; i++) {
                var u = data.users[i];
                var tr = document.createElement("tr");

                var tdId = document.createElement("td");
                tdId.textContent = String(u.id);

                var tdName = document.createElement("td");
                tdName.textContent = u.first_name;

                var tdUser = document.createElement("td");
                tdUser.textContent = u.username;

                var tdLevel = document.createElement("td");
                tdLevel.textContent = String(u.highest_level);

                var tdScore = document.createElement("td");
                tdScore.textContent = String(u.highest_score);

                var tdRole = document.createElement("td");
                tdRole.textContent = u.is_admin ? "Admin" : "Player";

                var tdActions = document.createElement("td");
                if (currentUser && u.id === currentUser.id) {
                    tdActions.textContent = "Current user";
                } else {
                    tdActions.appendChild(createAdminDeleteButton(u.id, u.username));
                }

                tr.appendChild(tdId);
                tr.appendChild(tdName);
                tr.appendChild(tdUser);
                tr.appendChild(tdLevel);
                tr.appendChild(tdScore);
                tr.appendChild(tdRole);
                tr.appendChild(tdActions);
                adminUsersBody.appendChild(tr);
            }
        });
    }

    function loadLeaderboard() {
        leaderboardBody.innerHTML = "<tr><td colspan=\"4\">Loading...</td></tr>";
        modalLeaderboard.classList.remove("hidden");

        ajaxRequest("GET", "/api/leaderboard", null, function (status, data) {
            if (status !== 200 || !data.leaderboard) {
                leaderboardBody.innerHTML = "<tr><td colspan=\"4\">Unable to load leaderboard.</td></tr>";
                return;
            }

            leaderboardBody.innerHTML = "";
            if (data.leaderboard.length === 0) {
                leaderboardBody.innerHTML = "<tr><td colspan=\"4\">No users yet.</td></tr>";
                return;
            }

            for (var i = 0; i < data.leaderboard.length; i++) {
                var entry = data.leaderboard[i];
                var row = document.createElement("tr");

                var rankCell = document.createElement("td");
                rankCell.textContent = String(i + 1);

                var usernameCell = document.createElement("td");
                usernameCell.textContent = entry.username;

                var levelCell = document.createElement("td");
                levelCell.textContent = String(entry.highest_level);

                var scoreCell = document.createElement("td");
                scoreCell.textContent = String(entry.highest_score);

                row.appendChild(rankCell);
                row.appendChild(usernameCell);
                row.appendChild(levelCell);
                row.appendChild(scoreCell);
                leaderboardBody.appendChild(row);
            }
        });
    }

    window.AuthUI = {
        showLandingPage: showLandingPage,
        updateStats: function (user) {
            renderLandingStats(user);
        }
    };

    tabLogin.addEventListener("click", function () {
        switchTab("login");
    });

    tabSignup.addEventListener("click", function () {
        switchTab("signup");
    });

    formLogin.addEventListener("submit", function (e) {
        e.preventDefault();
        clearError();

        var username = document.getElementById("login-username").value.trim();
        var password = document.getElementById("login-password").value;

        ajaxRequest("POST", "/api/login", {
            username: username,
            password: password
        }, function (status, data) {
            if (status === 200 && data.user) {
                formLogin.reset();
                onAuthenticated(data.user);
            } else {
                showError(data.error || "Login failed.");
            }
        });
    });

    formSignup.addEventListener("submit", function (e) {
        e.preventDefault();
        clearError();

        var firstName = document.getElementById("signup-firstname").value.trim();
        var username = document.getElementById("signup-username").value.trim();
        var password = document.getElementById("signup-password").value;

        ajaxRequest("POST", "/api/register", {
            first_name: firstName,
            username: username,
            password: password
        }, function (status, data) {
            if (status === 201 && data.user) {
                formSignup.reset();
                onAuthenticated(data.user);
            } else {
                showError(data.error || "Registration failed.");
            }
        });
    });

    btnPlayGame.addEventListener("click", function () {
        if (!currentUser) {
            return;
        }
        landingPage.classList.add("hidden");
        gameShell.classList.remove("hidden");

        if (window.PipeGame && typeof window.PipeGame.unlockAndStart === "function") {
            window.PipeGame.unlockAndStart(currentUser);
        }
    });

    btnLogout.addEventListener("click", function () {
        ajaxRequest("POST", "/api/logout", null, function () {
            onLoggedOut();
        });
    });

    btnLeaderboard.addEventListener("click", loadLeaderboard);
    btnAdminUsers.addEventListener("click", loadAdminUsers);

    var leaderboardCloseBtns = modalLeaderboard.querySelectorAll("[data-close]");
    for (var i = 0; i < leaderboardCloseBtns.length; i++) {
        leaderboardCloseBtns[i].addEventListener("click", function () {
            modalLeaderboard.classList.add("hidden");
        });
    }

    var adminCloseBtns = modalAdmin.querySelectorAll("[data-close]");
    for (var i = 0; i < adminCloseBtns.length; i++) {
        adminCloseBtns[i].addEventListener("click", function () {
            modalAdmin.classList.add("hidden");
        });
    }

    ajaxRequest("GET", "/api/me", null, function (status, data) {
        if (status === 200 && data.logged_in && data.user) {
            onAuthenticated(data.user);
        } else {
            onLoggedOut();
        }
    });
})();