import {
    readUsers,
    saveUser,
    checkLogin,
    updateUserPicture,
    getUserAchievements
} from "./databaseConnection.js";

import { sha256 } from 'js-sha256';

const RANKING_SMALL = document.getElementById("ranking_small");
const RANKING_BIG = document.getElementById("ranking_big");

let sendUser = '';
let users = [];
let currentUser = null;
let currentUserPicture = null;
export let isLogged = false;

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initApp);
} else {
    initApp();
}

async function initApp() {
    try {
        users = await readUsers();
        buildRanking(users, RANKING_SMALL);
        buildRanking(users, RANKING_BIG);
        await restoreSession();
    } catch (error) {
        console.error("Error cargando usuarios:", error);
    }
}


function renderAchievementsInContainer(container, unlockedIds) {
    if (!container) return;

    const unlockedSet = new Set((unlockedIds || []).map(Number));

    for (let id = 1; id <= 5; id++) {
        const img = container.querySelector(`#ach_${id}`);
        if (!img) continue;

        img.src = unlockedSet.has(id)
            ? `public/assets/achievements/ach_${id}.png`
            : "public/assets/achievements/unknown.png";
    }
}

function buildRanking(usersList, ranking) {
    if (!ranking || !Array.isArray(usersList)) return;

    const ARTICLES = ranking.querySelectorAll("article");
    ARTICLES.forEach(article => {
        article.remove();
    });

    usersList.sort((a, b) => {
        if (a.points < b.points) return 1;
        if (a.points > b.points) return -1;
        return 0;
    });

    let i = 1;

    usersList.forEach(user => {
        const ARTICLE = document.createElement('article');

        ARTICLE.classList.add('ranking_user');
        ARTICLE.innerHTML = `<div class="position"><p>${i}</p></div><div class="picture"><img src="public/assets/profile_pictures/${user.picture}"></div><div class="pname"><p>${user.pname}</p></div><div class="points"><p>${user.points}</p></div>`;

        if (i === 1) {
            ARTICLE.classList.add('first');
        } else if (i === 2) {
            ARTICLE.classList.add('second');
        } else if (i === 3) {
            ARTICLE.classList.add('third');
        }

        ranking.append(ARTICLE);
        i++;
    });

    if (usersList.length > 0 && !currentUser) {
        fillRankingUser(usersList[0]);
    }
}

const errorMessages = {
    already_exists: "Aquest compte ja existeix",
    incorrect_password: "La contrasenya no es correcta",
    unexistent_user: "Aquest usuari no existeix",
    empty_inputs: "Els camps están buits",
    long_user: "Nom d'usuari molt llarg 12 càracters màxim."
};

function hashPassword(password) {
    return sha256(password);
}

async function createAccount(username, pass) {
    const MESSAGE = document.getElementById("message");

    if (users.some(user => user.pname === username)) {
        MESSAGE.textContent = errorMessages.already_exists;
        MESSAGE.style.display = "block";
    } else {
        const passHash = hashPassword(pass);
        const saved = await saveUser(username, passHash);
        if (!saved) return;

        users = await readUsers();
        buildRanking(users, RANKING_SMALL);
        buildRanking(users, RANKING_BIG);
        MESSAGE.style.display = "none";

        await callLogin();
    }
}

function callCreateAccount() {
    const MESSAGE = document.getElementById("message");
    const USER_INPUT = document.getElementById("inp_user");
    const PASS_INPUT = document.getElementById("inp_passwd");

    const user = USER_INPUT.value;
    const pass = PASS_INPUT.value;

    if (user.trim() === "" || pass.trim() === "") {
        MESSAGE.textContent = errorMessages.empty_inputs;
        MESSAGE.style.display = "block";
        return;
    } else if (user.trim().length > 12) {
        MESSAGE.textContent = errorMessages.long_user;
        MESSAGE.style.display = "block";
        return;
    }

    createAccount(user, pass);
}

const SINGIN_BUTTON = document.getElementById('btn_signin');
const LOGIN_BUTTON = document.getElementById('btn_login');

SINGIN_BUTTON.addEventListener("click", callCreateAccount);

const menuPanels = {
    btn_inici: 'content',
    btn_perfil: 'profile',
    btn_ranking: 'ranking_page',
    btn_informacio: 'informacio',
    btn_credits: 'credits'
};

async function showPanel(buttonId) {
    if (buttonId === "btn_perfil") {
        if (currentUser == null) {
            return;
        }
    } else if (buttonId === "btn_inici") {
        users = await readUsers();
        buildRanking(users, RANKING_SMALL);
    }

    for (const [btnId, panelId] of Object.entries(menuPanels)) {
        document.getElementById(btnId).classList.remove('active');
        document.getElementById(panelId).classList.remove('active');
    }

    document.getElementById(buttonId).classList.add('active');
    document.getElementById(menuPanels[buttonId]).classList.add('active');
}

for (const buttonId of Object.keys(menuPanels)) {
    document.getElementById(buttonId).addEventListener('click', () => {
        showPanel(buttonId);
    });
}

function showLoginScreen(screenId) {
    document.querySelectorAll('#menu_login .screen').forEach(s => s.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
}

document.getElementById("btn_logout").addEventListener("click", () => {
    currentUser = null;
    currentUserPicture = null;
    localStorage.removeItem("hopequest_user");
    changeProfileState("lock");
    showLoginScreen("login_screen");
    showPanel("btn_inici");

    if (users.length > 0) {
        fillRankingUser(users[0]);
    }

    window.location.reload()
});

function changeProfileState(state) {
    const PROFILE_BUTTON = document.getElementById("btn_perfil");

    if (state === 'unlock') {
        PROFILE_BUTTON.classList.remove('locked');
    } else if (state === 'lock') {
        PROFILE_BUTTON.classList.add('locked');
    }
}

async function fillUserData(user) {
    if (!user) return;

    const RANK = users.findIndex(u => u.pname === user.pname) + 1;

    document.getElementById("session_picture").src = `public/assets/profile_pictures/${user.picture}`;
    document.getElementById("session_name").textContent = user.pname;
    document.getElementById("session_points").textContent = `${user.points} pts`;

    sendUser = user.pname;

    document.getElementById("profile_picture").src = `public/assets/profile_pictures/${user.picture}`;
    document.getElementById("profile_name").textContent = user.pname;
    document.getElementById("profile_points").textContent = `${user.points} pts`;

    currentUserPicture = user.picture.slice(0, -4);
    markSelectedPicture(currentUserPicture);

    const PROFILE_RANK = document.getElementById("profile_rank");
    PROFILE_RANK.textContent = `[#${RANK}]`;

    PROFILE_RANK.classList.remove("first", "second", "third");
    if (RANK === 1) {
        PROFILE_RANK.classList.add("first");
    } else if (RANK === 2) {
        PROFILE_RANK.classList.add("second");
    } else if (RANK === 3) {
        PROFILE_RANK.classList.add("third");
    }

    isLogged = true;
    const unlockedIds = await getUserAchievements(user.iduser);
    renderAchievementsInContainer(document.getElementById("profile_achievements"), unlockedIds);
}

export function getSendUser() {
    return sendUser;
}

async function fillRankingUser(user) {
    if (!user) return;

    document.getElementById("hl_pfp").src = `public/assets/profile_pictures/${user.picture}`;
    document.getElementById("hl_playername").textContent = user.pname;
    document.getElementById("hl_points").textContent = `${user.points} pts`;

    const unlockedIds = await getUserAchievements(user.iduser);
    renderAchievementsInContainer(document.getElementById("hl_achievements"), unlockedIds);
}

async function callLogin() {
    const MESSAGE = document.getElementById("message");
    const USER_INPUT = document.getElementById("inp_user");
    const PASS_INPUT = document.getElementById("inp_passwd");

    const username = USER_INPUT.value;
    const pass = PASS_INPUT.value;

    if (username.trim() === "" || pass.trim() === "") {
        MESSAGE.textContent = errorMessages.empty_inputs;
        MESSAGE.style.display = "block";
        return;
    }

    const user = users.find(u => u.pname === username);
    if (!user) {
        MESSAGE.textContent = errorMessages.unexistent_user;
        MESSAGE.style.display = "block";
        return;
    }

    const passHash = await hashPassword(pass);
    const valid = await checkLogin(username, passHash);
    if (!valid) {
        MESSAGE.textContent = errorMessages.incorrect_password;
        MESSAGE.style.display = "block";
        return;
    }

    currentUser = user;
    localStorage.setItem("hopequest_user", user.iduser);
    changeProfileState("unlock");
    await fillUserData(user);
    await fillRankingUser(user);
    MESSAGE.style.display = "none";
    USER_INPUT.value = "";
    PASS_INPUT.value = "";
    showLoginScreen("session_screen");
}

LOGIN_BUTTON.addEventListener("click", callLogin);

const USER_INPUT = document.getElementById("inp_user");
const PASS_INPUT = document.getElementById("inp_passwd");

function handleLoginEnter(event) {
    if (event.key === "Enter") {
        event.preventDefault();
        callLogin();
    }
}

USER_INPUT.addEventListener("keydown", handleLoginEnter);
PASS_INPUT.addEventListener("keydown", handleLoginEnter);


export async function refreshRanking() {
    setTimeout(async () => {
        users = await readUsers();
        buildRanking(users, RANKING_SMALL);
        buildRanking(users, RANKING_BIG);

        if (currentUser) {
            const updatedMe = users.find(u => u.pname === currentUser.pname);
            if (updatedMe) currentUser = updatedMe;

            await fillUserData(currentUser);
            await fillRankingUser(currentUser);
        } else if (users.length > 0) {
            await fillRankingUser(users[0]);
        }

        console.log("Updated ranking");
    }, 500);

}

setInterval(refreshRanking, 5 * 60 * 1000);

const profilePicture = document.getElementById("profile_picture");
const profileSettings = document.getElementById("profile_settings");
const confirmSettings = document.getElementById("btn_change");
const closeSettings = document.getElementById("btn_cancel");
const allPictures = document.getElementById("profile_pictures");
const rankingUsers = document.getElementById("ranking_big");

let newCurrentUserPicture = null;

function openProfileSettings() {
    newCurrentUserPicture = currentUserPicture;
    markSelectedPicture(currentUserPicture);
    profileSettings.style.display = "flex";
}

function closeProfileSettings() {
    newCurrentUserPicture = currentUserPicture;
    markSelectedPicture(currentUserPicture);
    profileSettings.style.display = "none";
}

async function saveProfileSettings() {
    if (!currentUser || !newCurrentUserPicture) return;

    if (newCurrentUserPicture === currentUserPicture) {
        closeProfileSettings();
        return;
    }

    const newPictureFile = `${newCurrentUserPicture}.png`;
    const updated = await updateUserPicture(currentUser.pname, newPictureFile);

    if (updated) {
        currentUser.picture = newPictureFile;
        currentUserPicture = newCurrentUserPicture;

        await fillUserData(currentUser);
        await fillRankingUser(currentUser);
        profileSettings.style.display = "none";
    }
}

allPictures.addEventListener('click', (event) => {
    if (event.target.tagName === 'IMG') {
        newCurrentUserPicture = event.target.id;
        markSelectedPicture(newCurrentUserPicture);
    }
});

profilePicture.addEventListener("click", openProfileSettings);
closeSettings.addEventListener("click", closeProfileSettings);
confirmSettings.addEventListener("click", saveProfileSettings);

function markSelectedPicture(pictureId) {
    document.querySelectorAll('#profile_pictures img').forEach(img => {
        img.classList.remove('selected');
    });

    const selectedImg = document.getElementById(pictureId);
    if (selectedImg) {
        selectedImg.classList.add('selected');
    }
}

document.getElementById("btn_ranking").addEventListener("click", () => {
    refreshRanking();
});

rankingUsers.addEventListener('click', async (event) => {
    const article = event.target.closest('article');
    if (!article) return;

    const pname = article.querySelector('.pname p')?.textContent.trim();
    const user = users.find(u => u.pname === pname);

    if (user) {
        await fillRankingUser(user);
    }
});


async function restoreSession() {
    const savedUsername = localStorage.getItem("hopequest_user");
    if (!savedUsername) return;

    const user = users.find(u => String(u.iduser) === savedUsername);
    if (!user) {
        localStorage.removeItem("hopequest_user");
        return;
    }

    currentUser = user;
    changeProfileState("unlock");
    await fillUserData(user);
    await fillRankingUser(user);
    showLoginScreen("session_screen");
}
