/* =========================================
   1. DOM CONFIGURATION & STATE
   ========================================= */
const dom = {
    // Auth
    authView: document.getElementById('auth-view'),
    appView: document.getElementById('app-view'),
    loginForm: document.getElementById('login-form'),
    signupForm: document.getElementById('signup-form'),
    toggleBtn: document.getElementById('toggle-auth-btn'),
    authError: document.getElementById('auth-error'),
    authTitle: document.getElementById('auth-title'),
    authSubtitle: document.getElementById('auth-subtitle'),

    // Nav & Theme
    themeToggle: document.getElementById('theme-toggle'), // Checkbox
    userDisplay: document.getElementById('user-display-name'),
    userAvatar: document.getElementById('current-user-avatar'),
    logoutBtn: document.getElementById('logout-btn'),

    // Feed Inputs
    postContent: document.getElementById('post-content'),
    postImage: document.getElementById('post-image-url'),
    submitBtn: document.getElementById('post-submit-btn'),

    // Feed Feed & Tools
    feedContainer: document.getElementById('feed-container'),
    search: document.getElementById('search-input'),
    sort: document.getElementById('sort-select'),

    // Modal
    modal: document.getElementById('edit-modal'),
    editContent: document.getElementById('edit-content'),
    editImage: document.getElementById('edit-image-url'),
    saveEdit: document.getElementById('save-edit-btn'),
    cancelEdit: document.getElementById('cancel-edit-btn')
};

let state = {
    isLoginMode: true,
    editPostId: null
};

/* =========================================
   2. INITIALIZATION
   ========================================= */
document.addEventListener('DOMContentLoaded', () => {
    // 1. Boot
    checkSession();
    initTheme();

    // 2. Auth Events
    if (dom.toggleBtn) dom.toggleBtn.addEventListener('click', toggleAuthScreen);
    if (dom.loginForm) dom.loginForm.addEventListener('submit', handleLogin);
    if (dom.signupForm) dom.signupForm.addEventListener('submit', handleSignup);
    if (dom.logoutBtn) dom.logoutBtn.addEventListener('click', handleLogout);

    // 3. Feed Events
    if (dom.submitBtn) dom.submitBtn.addEventListener('click', createPost);
    if (dom.feedContainer) dom.feedContainer.addEventListener('click', handleFeedActions);
    if (dom.search) dom.search.addEventListener('input', renderFeed);
    if (dom.sort) dom.sort.addEventListener('change', renderFeed);

    // 4. Theme Toggle (Checkbox change)
    if (dom.themeToggle) dom.themeToggle.addEventListener('change', toggleTheme);

    // 5. Modal Events
    if (dom.cancelEdit) dom.cancelEdit.addEventListener('click', closeModal);
    if (dom.saveEdit) dom.saveEdit.addEventListener('click', saveEditedPost);
});

/* =========================================
   3. THEME ENGINE (Slide Toggle)
   ========================================= */
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    if (dom.themeToggle) dom.themeToggle.checked = (savedTheme === 'dark');
}

function toggleTheme(e) {
    const newTheme = e.target.checked ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
}

/* =========================================
   4. AUTHENTICATION LOGIC
   ========================================= */
function checkSession() {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    if (user) loadApp(user);
    else loadAuth();
}

function loadApp(user) {
    dom.authView.classList.add('hidden');
    dom.appView.classList.remove('hidden');

    dom.userDisplay.textContent = user.name.split(' ')[0];
    dom.userAvatar.textContent = getInitials(user.name);
    dom.userAvatar.style.backgroundColor = getColor(user.email);

    renderFeed();
}

function loadAuth() {
    dom.appView.classList.add('hidden');
    dom.authView.classList.remove('hidden');
}

function toggleAuthScreen() {
    state.isLoginMode = !state.isLoginMode;
    dom.authError.classList.add('hidden');

    if (state.isLoginMode) {
        dom.loginForm.classList.remove('hidden');
        dom.signupForm.classList.add('hidden');
        dom.toggleBtn.textContent = "New here? Create an account";
        dom.authTitle.textContent = "Welcome back";
        dom.authSubtitle.textContent = "Enter your credentials to access your workspace.";
    } else {
        dom.loginForm.classList.add('hidden');
        dom.signupForm.classList.remove('hidden');
        dom.toggleBtn.textContent = "Already have an account? Sign in";
        dom.authTitle.textContent = "Create Account";
        dom.authSubtitle.textContent = "Join your team and start sharing updates.";
    }
}

function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    const users = JSON.parse(localStorage.getItem('users')) || [];
    const user = users.find(u => u.email === email && u.password === password);

    if (user) {
        localStorage.setItem('currentUser', JSON.stringify(user));
        dom.loginForm.reset();
        loadApp(user);
    } else {
        showError("Invalid credentials. Please try again.");
    }
}

function handleSignup(e) {
    e.preventDefault();
    const name = document.getElementById('signup-name').value;
    const email = document.getElementById('signup-email').value;
    const password = document.getElementById('signup-password').value;
    const users = JSON.parse(localStorage.getItem('users')) || [];

    if (users.find(u => u.email === email)) {
        showError("An account with this email already exists.");
        return;
    }

    const newUser = { name, email, password };
    users.push(newUser);
    localStorage.setItem('users', JSON.stringify(users));
    localStorage.setItem('currentUser', JSON.stringify(newUser));
    dom.signupForm.reset();
    loadApp(newUser);
}

function handleLogout() {
    localStorage.removeItem('currentUser');
    location.reload();
}

function showError(msg) {
    dom.authError.textContent = msg;
    dom.authError.classList.remove('hidden');
}

/* =========================================
   5. FEED LOGIC (CRUD & RENDER)
   ========================================= */
function getPosts() { return JSON.parse(localStorage.getItem('posts')) || []; }
function savePosts(posts) { localStorage.setItem('posts', JSON.stringify(posts)); }

function createPost() {
    const content = dom.postContent.value.trim();
    const imgUrl = dom.postImage.value.trim();

    if (!content && !imgUrl) return;

    const user = JSON.parse(localStorage.getItem('currentUser'));
    const posts = getPosts();

    const newPost = {
        id: Date.now(),
        userId: user.email,
        author: user.name,
        content: content,
        img: imgUrl,
        date: new Date().toISOString(),
        reactions: {}
    };

    posts.unshift(newPost);
    savePosts(posts);

    dom.postContent.value = '';
    dom.postImage.value = '';
    renderFeed();
}

function renderFeed() {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    let posts = getPosts();

    // Filter
    const term = dom.search.value.toLowerCase();
    if (term) posts = posts.filter(p => p.content.toLowerCase().includes(term) || p.author.toLowerCase().includes(term));

    // Sort
    const sort = dom.sort.value;
    posts.sort((a, b) => {
        if (sort === 'latest') return new Date(b.date) - new Date(a.date);
        if (sort === 'oldest') return new Date(a.date) - new Date(b.date);
        if (sort === 'most-liked') return (Object.keys(b.reactions || {}).length) - (Object.keys(a.reactions || {}).length);
    });

    dom.feedContainer.innerHTML = '';

    if (posts.length === 0) {
        dom.feedContainer.innerHTML = `
            <div style="text-align:center; padding: 3rem 1rem; color: var(--text-secondary);">
                <i class="ri-chat-1-line" style="font-size: 2rem; margin-bottom: 1rem; display:block; opacity:0.5;"></i>
                <p>No posts found. Share something new!</p>
            </div>`;
        return;
    }

    posts.forEach(post => {
        const isOwner = user.email === post.userId;
        const myReaction = post.reactions ? post.reactions[user.email] : null;

        const counts = { 'like': 0, 'love': 0, 'rocket': 0 };
        if (post.reactions) Object.values(post.reactions).forEach(r => { if (counts[r] !== undefined) counts[r]++ });

        // Determine Icon Classes (Fill vs Line)
        const likeIcon = myReaction === 'like' ? 'ri-thumb-up-fill' : 'ri-thumb-up-line';
        const loveIcon = myReaction === 'love' ? 'ri-heart-fill' : 'ri-heart-line';
        const rocketIcon = myReaction === 'rocket' ? 'ri-rocket-fill' : 'ri-rocket-line';

        const html = `
        <article class="post-card fade-up" data-id="${post.id}">
            <div class="post-header">
                <div class="post-meta">
                    <div class="avatar-md" style="background:${getColor(post.userId)}">${getInitials(post.author)}</div>
                    <div>
                        <div class="author-name">${escapeHtml(post.author)}</div>
                        <div class="post-time">${timeAgo(post.date)}</div>
                    </div>
                </div>
                ${isOwner ? `
                <div class="post-options" style="display:flex; gap:0.5rem">
                    <button class="btn-icon edit-btn" title="Edit"><i class="ri-pencil-line"></i></button>
                    <button class="btn-icon delete-btn" title="Delete"><i class="ri-delete-bin-line"></i></button>
                </div>` : ''}
            </div>
            <div class="post-body">
                ${escapeHtml(post.content)}
                ${post.img ? `<img src="${escapeHtml(post.img)}" class="post-image" onerror="this.style.display='none'">` : ''}
            </div>
            <div class="post-footer">
                <button class="reaction-pill ${myReaction === 'like' ? 'active' : ''}" data-emoji="like">
                    <i class="${likeIcon}"></i> <span class="count">${counts['like'] || ''}</span>
                </button>
                <button class="reaction-pill ${myReaction === 'love' ? 'active' : ''}" data-emoji="love">
                    <i class="${loveIcon}"></i> <span class="count">${counts['love'] || ''}</span>
                </button>
                <button class="reaction-pill ${myReaction === 'rocket' ? 'active' : ''}" data-emoji="rocket">
                    <i class="${rocketIcon}"></i> <span class="count">${counts['rocket'] || ''}</span>
                </button>
            </div>
        </article>`;
        dom.feedContainer.insertAdjacentHTML('beforeend', html);
    });
}

/* =========================================
   6. ACTIONS (Delete, Edit, React)
   ========================================= */
function handleFeedActions(e) {
    const card = e.target.closest('.post-card');
    if (!card) return;
    const postId = parseInt(card.dataset.id);

    // A. DELETE
    if (e.target.closest('.delete-btn')) {
        if (confirm("Delete this post?")) {
            savePosts(getPosts().filter(p => p.id !== postId));
            renderFeed();
        }
    }
    // B. EDIT
    if (e.target.closest('.edit-btn')) {
        const post = getPosts().find(p => p.id === postId);
        if (post) {
            state.editPostId = postId;
            dom.editContent.value = post.content;
            dom.editImage.value = post.img || '';
            dom.modal.classList.remove('hidden');
        }
    }
    // C. REACT
    if (e.target.closest('.reaction-pill')) {
        const type = e.target.closest('.reaction-pill').dataset.emoji;
        toggleReaction(postId, type);
    }
}

function toggleReaction(postId, type) {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    const posts = getPosts();
    const post = posts.find(p => p.id === postId);

    if (post) {
        if (!post.reactions) post.reactions = {};
        // Toggle logic: if same clicked, remove. else set.
        if (post.reactions[user.email] === type) delete post.reactions[user.email];
        else post.reactions[user.email] = type;

        savePosts(posts);
        renderFeed();
    }
}

function closeModal() { dom.modal.classList.add('hidden'); state.editPostId = null; }

function saveEditedPost() {
    if (!state.editPostId) return;
    let posts = getPosts();
    const idx = posts.findIndex(p => p.id === state.editPostId);
    if (idx > -1) {
        posts[idx].content = dom.editContent.value.trim();
        posts[idx].img = dom.editImage.value.trim();
        savePosts(posts);
        renderFeed();
        closeModal();
    }
}

/* =========================================
   7. UTILITIES
   ========================================= */
function escapeHtml(text) {
    if (!text) return '';
    return text.replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' })[m]);
}
function getInitials(name) {
    return name ? name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'U';
}
function getColor(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
    return `hsl(${hash % 360}, 60%, 45%)`;
}
function timeAgo(dateStr) {
    const seconds = Math.floor((new Date() - new Date(dateStr)) / 1000);
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + "y ago";
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + "mo ago";
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + "d ago";
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + "h ago";
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + "m ago";
    return "Just now";
}