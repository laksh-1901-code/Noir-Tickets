// Shared helpers used by every page: API calls, auth guard, navbar, toasts, socket
const Noir = (() => {
  const KEY = 'noir_token';
  const getToken = () => localStorage.getItem(KEY);
  const setToken = (t) => localStorage.setItem(KEY, t);
  const forever = () => new Promise(() => {}); // stop the page script while we redirect

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => 'Rs. ' + Number(n).toLocaleString('en-IN');
  const when = (d) => new Date(d).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

  async function api(path, method = 'GET', body) {
    const res = await fetch('/api' + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(getToken() ? { Authorization: 'Bearer ' + getToken() } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    let data = {};
    try { data = await res.json(); } catch { /* empty body */ }
    if (!res.ok) { const e = new Error(data.message || 'Request failed'); e.status = res.status; throw e; }
    return data;
  }

  function logout() { localStorage.removeItem(KEY); location.href = '/login.html'; }

  function toast(msg, type = '') {
    let box = document.getElementById('toasts');
    if (!box) { box = document.createElement('div'); box.id = 'toasts'; document.body.appendChild(box); }
    const t = document.createElement('div');
    t.className = 'toast ' + type;
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(() => t.remove(), 5000);
  }

  let sock;
  function socket() { if (!sock) sock = io({ auth: { token: getToken() } }); return sock; }

  function renderNav(user) {
    const here = location.pathname;
    const link = (href, label, match) => `<a href="${href}" class="${match.some((m) => here.endsWith(m)) ? 'active' : ''}">${label}</a>`;
    const nav = document.getElementById('nav');
    nav.className = 'nav';
    nav.innerHTML = `
      <a class="logo" href="/events.html">noir</a>
      <button class="burger" aria-label="Toggle menu">Menu</button>
      <nav class="links">
        ${link('/events.html', 'Events', ['events.html', 'event.html'])}
        ${link('/tickets.html', 'My tickets', ['tickets.html'])}
        ${user.role === 'admin' ? link('/admin.html', 'Admin', ['admin.html']) : ''}
      </nav>
      <div class="who"><span>${esc(user.name)}</span><button class="linkbtn" id="signout">Sign out</button></div>`;
    nav.querySelector('.burger').onclick = () => nav.classList.toggle('open');
    nav.querySelector('#signout').onclick = logout;
  }

  // Page guard: not signed in -> login page. Fills the navbar when OK.
  async function requireLogin({ admin = false } = {}) {
    if (!getToken()) { location.replace('/login.html'); return forever(); }
    let user;
    try { user = (await api('/auth/me')).user; }
    catch { localStorage.removeItem(KEY); location.replace('/login.html'); return forever(); }
    if (admin && user.role !== 'admin') { location.replace('/events.html'); return forever(); }
    renderNav(user);
    return user;
  }

  return { getToken, setToken, esc, money, when, api, toast, socket, requireLogin, logout };
})();
