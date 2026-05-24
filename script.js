const BASE = 'https://jsonplaceholder.typicode.com';

// ── State ──────────────────────────────────────────────────────────────────
const cache = {};
let allPosts = [], allTodos = [], allUsers = [], allAlbums = [];

// ── Fetch helper ───────────────────────────────────────────────────────────
async function api(path) {
  if (cache[path]) return cache[path];
  const res = await fetch(BASE + path);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  cache[path] = await res.json();
  return cache[path];
}

// ── Status bar ─────────────────────────────────────────────────────────────
function setStatus(text, live = true) {
  document.getElementById('status-text').textContent = text;
  const dot = document.querySelector('.dot');
  dot.classList.toggle('pulse', live);
}

// ── Tabs ───────────────────────────────────────────────────────────────────
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(s => s.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
  });
});

// ── Modal ──────────────────────────────────────────────────────────────────
const modal = document.getElementById('modal');
document.getElementById('modal-close').addEventListener('click', () => modal.classList.add('hidden'));
modal.addEventListener('click', e => { if (e.target === modal) modal.classList.add('hidden'); });

function showModal(html) {
  document.getElementById('modal-content').innerHTML = html;
  modal.classList.remove('hidden');
}

// ── POSTS ──────────────────────────────────────────────────────────────────
async function loadPosts() {
  const grid = document.getElementById('posts-grid');
  grid.innerHTML = '<div class="loader">FETCHING POSTS</div>';
  allPosts = await api('/posts');
  renderPosts(allPosts);

  document.getElementById('posts-search').addEventListener('input', e => {
    const q = e.target.value.toLowerCase();
    renderPosts(allPosts.filter(p => p.title.toLowerCase().includes(q) || p.body.toLowerCase().includes(q)));
  });
}

function renderPosts(posts) {
  const grid = document.getElementById('posts-grid');
  if (!posts.length) { grid.innerHTML = '<div class="empty">No posts match your filter.</div>'; return; }
  grid.innerHTML = posts.map(p => `
    <div class="card clickable" data-id="${p.id}" onclick="openPost(${p.id})">
      <div class="card-id">POST #${String(p.id).padStart(3,'0')}</div>
      <div class="card-title">${escHtml(p.title)}</div>
      <div class="card-body">${escHtml(p.body)}</div>
      <div class="card-footer">
        <span class="tag tag-accent">User ${p.userId}</span>
        <span style="font-size:0.65rem;color:var(--text-dim)">click to expand →</span>
      </div>
    </div>
  `).join('');
}

async function openPost(id) {
  const post = allPosts.find(p => p.id === id) || await api(`/posts/${id}`);
  showModal(`
    <div class="modal-post-id">POST #${String(post.id).padStart(3,'0')} &nbsp;·&nbsp; User ${post.userId}</div>
    <div class="modal-post-title">${escHtml(post.title)}</div>
    <div class="modal-post-body">${escHtml(post.body)}</div>
  `);
}

// ── USERS ──────────────────────────────────────────────────────────────────
async function loadUsers() {
  const grid = document.getElementById('users-grid');
  grid.innerHTML = '<div class="loader">FETCHING USERS</div>';
  allUsers = await api('/users');
  grid.innerHTML = allUsers.map(u => `
    <div class="card user-card">
      <div class="user-avatar">${u.name.charAt(0)}</div>
      <div class="user-name">${escHtml(u.name)}</div>
      <div class="user-username">@${u.username}</div>
      <div class="user-detail"><span class="icon">✉</span> ${escHtml(u.email)}</div>
      <div class="user-detail"><span class="icon">🌐</span> ${escHtml(u.website)}</div>
      <div class="user-detail"><span class="icon">📍</span> ${escHtml(u.address.city)}, ${escHtml(u.address.zipcode)}</div>
      <div class="user-detail"><span class="icon">🏢</span> <span class="user-company">${escHtml(u.company.name)}</span></div>
      <div class="card-footer">
        <span class="tag tag-orange">ID ${u.id}</span>
        <span style="font-size:0.65rem;color:var(--text-dim);font-style:italic">${escHtml(u.company.catchPhrase)}</span>
      </div>
    </div>
  `).join('');
}

// ── TODOS ──────────────────────────────────────────────────────────────────
async function loadTodos() {
  const list = document.getElementById('todos-list');
  list.innerHTML = '<div class="loader">FETCHING TODOS</div>';
  allTodos = await api('/todos');
  if (!allUsers.length) allUsers = await api('/users');

  // Populate user filter
  const sel = document.getElementById('todos-user-filter');
  allUsers.forEach(u => {
    const opt = document.createElement('option');
    opt.value = u.id;
    opt.textContent = u.name;
    sel.appendChild(opt);
  });

  renderTodos();

  document.getElementById('todos-show-complete').addEventListener('change', renderTodos);
  document.getElementById('todos-show-incomplete').addEventListener('change', renderTodos);
  document.getElementById('todos-user-filter').addEventListener('change', renderTodos);
}

function renderTodos() {
  const showComplete = document.getElementById('todos-show-complete').checked;
  const showIncomplete = document.getElementById('todos-show-incomplete').checked;
  const userId = document.getElementById('todos-user-filter').value;

  let todos = [...allTodos];
  if (userId) todos = todos.filter(t => t.userId == userId);
  if (showComplete && !showIncomplete) todos = todos.filter(t => t.completed);
  if (showIncomplete && !showComplete) todos = todos.filter(t => !t.completed);

  const done = todos.filter(t => t.completed).length;
  const total = todos.length;
  document.getElementById('todos-stats').innerHTML = `
    <div class="stat"><span class="stat-value">${total}</span><span class="stat-label">total</span></div>
    <div class="stat"><span class="stat-value" style="color:var(--success)">${done}</span><span class="stat-label">done</span></div>
    <div class="stat"><span class="stat-value" style="color:var(--danger)">${total - done}</span><span class="stat-label">pending</span></div>
    <div class="stat"><span class="stat-value">${total ? Math.round(done/total*100) : 0}%</span><span class="stat-label">complete</span></div>
  `;

  const list = document.getElementById('todos-list');
  if (!todos.length) { list.innerHTML = '<div class="empty">No todos match filter.</div>'; return; }
  list.innerHTML = todos.map(t => `
    <li class="todo-item ${t.completed ? 'done' : 'pending'}">
      <span class="todo-check">${t.completed ? '✅' : '⬜'}</span>
      <span class="todo-title">${escHtml(t.title)}</span>
      <span class="todo-user-tag">User ${t.userId}</span>
    </li>
  `).join('');
}

// ── ALBUMS ─────────────────────────────────────────────────────────────────
async function loadAlbums() {
  const grid = document.getElementById('albums-grid');
  grid.innerHTML = '<div class="loader">FETCHING ALBUMS</div>';
  allAlbums = await api('/albums');
  if (!allUsers.length) allUsers = await api('/users');

  grid.innerHTML = allAlbums.map(a => {
    const user = allUsers.find(u => u.id === a.userId);
    return `
      <div class="card album-card clickable" onclick="openAlbum(${a.id}, this)">
        <div class="card-id">ALBUM #${String(a.id).padStart(3,'0')}</div>
        <div class="card-title">${escHtml(a.title)}</div>
        <div class="card-footer">
          <span class="tag tag-green">User: ${user ? escHtml(user.name) : a.userId}</span>
          <span style="font-size:0.65rem;color:var(--text-dim)">view photos →</span>
        </div>
      </div>
    `;
  }).join('');

  document.getElementById('photos-close').addEventListener('click', () => {
    document.getElementById('photos-panel').classList.add('hidden');
  });
}

async function openAlbum(albumId, cardEl) {
  const panel = document.getElementById('photos-panel');
  const album = allAlbums.find(a => a.id === albumId);
  document.getElementById('photos-album-title').textContent = `📷 ${album.title}`;
  panel.classList.remove('hidden');
  panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  const photosGrid = document.getElementById('photos-grid');
  photosGrid.innerHTML = '<div class="loader">LOADING PHOTOS</div>';

  const photos = await api(`/albums/${albumId}/photos`);
  photosGrid.innerHTML = photos.slice(0, 30).map(ph => `
    <div class="photo-thumb">
      <img src="${ph.thumbnailUrl}" alt="${escHtml(ph.title)}" loading="lazy" />
      <div class="photo-title">${escHtml(ph.title)}</div>
    </div>
  `).join('');
}

// ── COMMENTS ───────────────────────────────────────────────────────────────
async function loadComments() {
  if (!allPosts.length) allPosts = await api('/posts');

  const sel = document.getElementById('comments-post-select');
  allPosts.forEach(p => {
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = `#${p.id} — ${p.title.slice(0, 50)}`;
    sel.appendChild(opt);
  });

  sel.addEventListener('change', async () => {
    const postId = sel.value;
    const container = document.getElementById('comments-container');
    if (!postId) { container.innerHTML = ''; return; }
    container.innerHTML = '<div class="loader">LOADING COMMENTS</div>';
    const comments = await api(`/posts/${postId}/comments`);
    container.innerHTML = comments.map(c => `
      <div class="comment-card">
        <div class="comment-name">${escHtml(c.name)}</div>
        <div class="comment-email">✉ ${escHtml(c.email)}</div>
        <div class="comment-body">${escHtml(c.body)}</div>
      </div>
    `).join('');
  });
}

// ── Util ───────────────────────────────────────────────────────────────────
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Boot ───────────────────────────────────────────────────────────────────
(async () => {
  try {
    setStatus('TRANSMITTING...');
    await Promise.all([loadPosts(), loadUsers()]);
    loadTodos();
    loadAlbums();
    loadComments();
    setStatus('SIGNAL ACQUIRED');
  } catch (err) {
    setStatus('ERROR: ' + err.message, false);
    console.error(err);
  }
})();
