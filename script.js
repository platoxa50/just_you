const STORAGE_KEY = 'just_you_v2';
const DEFAULT_AVATAR = 'https://ui-avatars.com/api/?background=1f2937&color=fff&name=';

const state = loadState();

const usersEl = document.getElementById('users');
const postsEl = document.getElementById('posts');
const activeUserCardEl = document.getElementById('activeUserCard');

const usernameEl = document.getElementById('username');
const iconEl = document.getElementById('icon');
const postContentEl = document.getElementById('postContent');
const searchEl = document.getElementById('searchInput');

document.getElementById('addUserBtn').addEventListener('click', addUser);
document.getElementById('addPostBtn').addEventListener('click', addPost);
searchEl.addEventListener('input', renderPosts);

function loadState() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) return JSON.parse(raw);
    } catch (error) {
        console.error('Ошибка чтения данных:', error);
    }

    const demoUser = {
        id: crypto.randomUUID(),
        name: 'Гость',
        avatar: `${DEFAULT_AVATAR}${encodeURIComponent('Гость')}`
    };

    return {
        users: [demoUser],
        currentUserId: demoUser.id,
        posts: []
    };
}

function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function getCurrentUser() {
    return state.users.find((u) => u.id === state.currentUserId) || state.users[0];
}

function addUser() {
    const name = usernameEl.value.trim();
    const avatar = iconEl.value.trim();

    if (!name) {
        alert('Введите имя пользователя.');
        return;
    }

    const alreadyExists = state.users.some((u) => u.name.toLowerCase() === name.toLowerCase());
    if (alreadyExists) {
        alert('Пользователь с таким именем уже существует.');
        return;
    }

    const user = {
        id: crypto.randomUUID(),
        name,
        avatar: avatar || `${DEFAULT_AVATAR}${encodeURIComponent(name)}`
    };

    state.users.push(user);
    state.currentUserId = user.id;

    usernameEl.value = '';
    iconEl.value = '';

    saveState();
    renderAll();
}

function selectUser(userId) {
    state.currentUserId = userId;
    saveState();
    renderAll();
}

function deleteUser(userId) {
    if (state.users.length === 1) {
        alert('Нельзя удалить единственного пользователя.');
        return;
    }

    state.users = state.users.filter((u) => u.id !== userId);
    state.posts = state.posts.filter((post) => post.userId !== userId);

    if (state.currentUserId === userId) {
        state.currentUserId = state.users[0]?.id;
    }

    saveState();
    renderAll();
}

function addPost() {
    const content = postContentEl.value.trim();
    const currentUser = getCurrentUser();

    if (!content) {
        alert('Введите текст поста.');
        return;
    }

    if (!currentUser) {
        alert('Сначала создайте профиль.');
        return;
    }

    state.posts.unshift({
        id: crypto.randomUUID(),
        userId: currentUser.id,
        content,
        createdAt: new Date().toISOString(),
        likedBy: [],
        comments: []
    });

    postContentEl.value = '';
    saveState();
    renderPosts();
}

function toggleLike(postId) {
    const currentUser = getCurrentUser();
    const post = state.posts.find((p) => p.id === postId);
    if (!post || !currentUser) return;

    if (post.likedBy.includes(currentUser.id)) {
        post.likedBy = post.likedBy.filter((id) => id !== currentUser.id);
    } else {
        post.likedBy.push(currentUser.id);
    }

    saveState();
    renderPosts();
}

function addComment(postId, text) {
    const currentUser = getCurrentUser();
    const post = state.posts.find((p) => p.id === postId);
    if (!post || !currentUser || !text.trim()) return;

    post.comments.push({
        id: crypto.randomUUID(),
        userId: currentUser.id,
        text: text.trim(),
        createdAt: new Date().toISOString()
    });

    saveState();
    renderPosts();
}

function formatDate(dateIso) {
    return new Intl.DateTimeFormat('ru-RU', {
        dateStyle: 'short',
        timeStyle: 'short'
    }).format(new Date(dateIso));
}

function renderUsers() {
    const currentUser = getCurrentUser();

    activeUserCardEl.innerHTML = currentUser
        ? `<div class="user-info"><img class="avatar" src="${currentUser.avatar}" alt="${currentUser.name}"><div><strong>${currentUser.name}</strong><div class="muted">Активный профиль</div></div></div>`
        : '<div class="muted">Нет активного пользователя</div>';

    usersEl.innerHTML = state.users.map((user) => `
        <div class="user-item">
            <div class="user-info">
                <img class="avatar" src="${user.avatar}" alt="${user.name}">
                <div>
                    <strong>${user.name}</strong>
                    <div class="muted">${state.currentUserId === user.id ? 'Сейчас пишет' : 'Профиль'}</div>
                </div>
            </div>
            <div class="post-actions">
                <button class="ghost" data-action="select-user" data-user-id="${user.id}">Выбрать</button>
                <button class="danger" data-action="delete-user" data-user-id="${user.id}">Удалить</button>
            </div>
        </div>
    `).join('');

    usersEl.querySelectorAll('[data-action="select-user"]').forEach((btn) => {
        btn.addEventListener('click', () => selectUser(btn.dataset.userId));
    });

    usersEl.querySelectorAll('[data-action="delete-user"]').forEach((btn) => {
        btn.addEventListener('click', () => deleteUser(btn.dataset.userId));
    });
}

function renderPosts() {
    const query = searchEl.value.trim().toLowerCase();
    const currentUser = getCurrentUser();

    const filtered = state.posts.filter((post) => {
        const author = state.users.find((u) => u.id === post.userId);
        const text = `${author?.name || ''} ${post.content}`.toLowerCase();
        return text.includes(query);
    });

    if (filtered.length === 0) {
        postsEl.innerHTML = '<div class="empty">Пока пусто. Напишите первый пост ✨</div>';
        return;
    }

    postsEl.innerHTML = filtered.map((post) => {
        const author = state.users.find((u) => u.id === post.userId);
        const liked = currentUser ? post.likedBy.includes(currentUser.id) : false;

        const comments = post.comments.map((comment) => {
            const commentAuthor = state.users.find((u) => u.id === comment.userId);
            return `<div class="comment"><strong>${commentAuthor?.name || 'Пользователь'}:</strong> ${comment.text} <span class="muted">• ${formatDate(comment.createdAt)}</span></div>`;
        }).join('');

        return `
            <article class="post">
                <div class="post-head">
                    <img class="avatar" src="${author?.avatar || DEFAULT_AVATAR}" alt="${author?.name || 'Пользователь'}">
                    <div>
                        <strong>${author?.name || 'Пользователь удалён'}</strong>
                        <div class="muted">${formatDate(post.createdAt)}</div>
                    </div>
                </div>
                <p class="post-content">${post.content}</p>
                <div class="post-actions">
                    <button data-action="like-post" data-post-id="${post.id}">${liked ? '💙 Убрать лайк' : '❤️ Лайк'}</button>
                    <span class="muted">${post.likedBy.length} лайков</span>
                </div>
                <div class="comments">${comments || '<div class="muted">Комментариев нет</div>'}</div>
                <form class="comment-box" data-action="comment-form" data-post-id="${post.id}">
                    <input type="text" name="comment" placeholder="Написать комментарий...">
                    <button type="submit" class="ghost">Отправить</button>
                </form>
            </article>
        `;
    }).join('');

    postsEl.querySelectorAll('[data-action="like-post"]').forEach((btn) => {
        btn.addEventListener('click', () => toggleLike(btn.dataset.postId));
    });

    postsEl.querySelectorAll('[data-action="comment-form"]').forEach((form) => {
        form.addEventListener('submit', (event) => {
            event.preventDefault();
            const input = form.querySelector('input[name="comment"]');
            addComment(form.dataset.postId, input.value);
            input.value = '';
        });
    });
}

function renderAll() {
    renderUsers();
    renderPosts();
}

renderAll();
