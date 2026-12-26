// ==================== State ====================
const state = {
  token: localStorage.getItem('pp_token') || null,
  user: JSON.parse(localStorage.getItem('pp_user') || 'null'),
  page: 1,
  totalPages: 1,
  query: '',
  kategori: ''
};

// ==================== Helper ====================
function $(sel) { return document.querySelector(sel); }
function $all(sel) { return Array.from(document.querySelectorAll(sel)); }

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (state.token) headers['Authorization'] = 'Bearer ' + state.token;

  let res;
  try {
    res = await fetch('/api' + path, { ...options, headers });
  } catch (e) {
    throw new Error('Tidak dapat terhubung ke server.');
  }

  let body = null;
  try { body = await res.json(); } catch (e) { body = null; }

  if (!res.ok) {
    const msg = (body && (body.message || body.error)) || `Terjadi kesalahan (${res.status}).`;
    throw new Error(msg);
  }
  return body;
}

function toast(message, type = 'info') {
  const container = $('#toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

// ==================== Cover buku ====================
const COVERS = [
  ['#0ea5e9', '#2563eb'],
  ['#10b981', '#059669'],
  ['#f59e0b', '#d97706'],
  ['#8b5cf6', '#6d28d9'],
  ['#ec4899', '#db2777'],
  ['#ef4444', '#b91c1c'],
  ['#14b8a6', '#0f766e'],
  ['#6366f1', '#4338ca']
];
function coverFor(id) { return COVERS[(id || 0) % COVERS.length]; }

// ==================== UI: Auth ====================
function updateAuthUI() {
  const guest = $('#guest-actions');
  const user = $('#user-actions');
  if (state.token && state.user) {
    guest.classList.add('hidden');
    user.classList.remove('hidden');
    $('#user-name').textContent = state.user.nama || state.user.email;
  } else {
    guest.classList.remove('hidden');
    user.classList.add('hidden');
  }
}

function saveSession(data, token) {
  state.token = token;
  state.user = data;
  localStorage.setItem('pp_token', token);
  localStorage.setItem('pp_user', JSON.stringify(data));
  updateAuthUI();
}

function logout() {
  state.token = null;
  state.user = null;
  localStorage.removeItem('pp_token');
  localStorage.removeItem('pp_user');
  updateAuthUI();
  toast('Anda telah keluar.');
}

// ==================== Buku ====================
async function loadStats() {
  try {
    const buku = await api('/buku?limit=1');
    $('#stat-buku').textContent = buku.pagination?.total ?? 0;
  } catch (e) { /* biarkan kosong */ }

  try {
    const kategori = await api('/buku/kategori');
    const validKategori = (kategori || []).filter((k) => k && k.kategori);
    $('#stat-kategori').textContent = validKategori.length;
  } catch (e) { /* biarkan kosong */ }

  try {
    const tersedia = await api('/buku?tersedia=1&limit=1');
    $('#stat-tersedia').textContent = tersedia.pagination?.total ?? 0;
  } catch (e) { /* biarkan kosong */ }
}

async function loadKategori() {
  const chips = $('#chips');
  chips.innerHTML = '';
  const semua = document.createElement('button');
  semua.className = 'chip' + (state.kategori === '' ? ' active' : '');
  semua.textContent = 'Semua';
  semua.addEventListener('click', () => {
    state.kategori = '';
    state.page = 1;
    loadKategori();
    loadBuku();
  });
  chips.appendChild(semua);

  try {
    const kategori = await api('/buku/kategori');
    (kategori || []).forEach((k) => {
      if (!k || !k.kategori) return;
      const chip = document.createElement('button');
      chip.className = 'chip' + (state.kategori === k.kategori ? ' active' : '');
      chip.textContent = `${k.kategori}`;
      chip.addEventListener('click', () => {
        state.kategori = k.kategori;
        state.page = 1;
        loadKategori();
        loadBuku();
      });
      chips.appendChild(chip);
    });
  } catch (e) { /* kategori gagal dimuat, tidak fatal */ }
}

function bookCard(b) {
  const [c1, c2] = coverFor(b.id);
  const stokTersedia = b.stok > 0;
  const initial = escapeHtml((b.judul || '?').trim().charAt(0).toUpperCase());

  return `
    <article class="book-card">
      <div class="book-cover" style="background:linear-gradient(135deg, ${c1}, ${c2})">
        <span class="cover-kategori">${escapeHtml(b.kategori || 'Umum')}</span>
        ${initial}
      </div>
      <div class="book-body">
        <div class="book-judul">${escapeHtml(b.judul)}</div>
        <div class="book-meta">
          <span>✍️ ${escapeHtml(b.penulis || 'Penulis tidak diketahui')}</span>
          ${b.penerbit ? `<span>🏢 ${escapeHtml(b.penerbit)}</span>` : ''}
          ${b.tahun_terbit ? `<span>📅 ${escapeHtml(b.tahun_terbit)}</span>` : ''}
        </div>
        <div class="book-footer">
          <span class="badge ${stokTersedia ? 'badge-tersedia' : 'badge-habis'}">
            ${stokTersedia ? `Tersedia · ${b.stok}` : 'Habis'}
          </span>
          <button class="btn btn-primary btn-pinjam" data-id="${b.id}" ${stokTersedia ? '' : 'disabled'}>
            ${stokTersedia ? 'Pinjam' : 'Habis'}
          </button>
        </div>
      </div>
    </article>`;
}

async function loadBuku() {
  const grid = $('#book-grid');
  const empty = $('#empty-state');
  const notice = $('#notice');
  const pagination = $('#pagination');
  notice.classList.add('hidden');

  grid.innerHTML = '<div class="empty-state"><p>Memuat buku…</p></div>';

  const params = new URLSearchParams({ page: state.page, limit: 12 });
  if (state.query) params.set('q', state.query);
  if (state.kategori) params.set('kategori', state.kategori);

  try {
    const res = await api('/buku?' + params.toString());
    const books = res.data || [];
    state.totalPages = res.pagination?.totalPages || 1;

    if (books.length === 0) {
      grid.innerHTML = '';
      empty.classList.remove('hidden');
    } else {
      empty.classList.add('hidden');
      grid.innerHTML = books.map(bookCard).join('');
    }

    renderPagination();
  } catch (e) {
    grid.innerHTML = '';
    notice.textContent = 'Gagal memuat data: ' + e.message;
    notice.classList.remove('hidden');
    pagination.innerHTML = '';
  }
}

function renderPagination() {
  const pagination = $('#pagination');
  if (state.totalPages <= 1) {
    pagination.innerHTML = '';
    return;
  }
  pagination.innerHTML = `
    <button class="btn btn-ghost" id="prev-page" ${state.page <= 1 ? 'disabled' : ''}>‹ Sebelumnya</button>
    <span class="pagination-info">Hal ${state.page} dari ${state.totalPages}</span>
    <button class="btn btn-ghost" id="next-page" ${state.page >= state.totalPages ? 'disabled' : ''}>Berikutnya ›</button>
  `;

  $('#prev-page')?.addEventListener('click', () => { if (state.page > 1) { state.page--; loadBuku(); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
  $('#next-page')?.addEventListener('click', () => { if (state.page < state.totalPages) { state.page++; loadBuku(); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
}

// ==================== Pinjam ====================
async function pinjamBuku(bukuId) {
  if (!state.token) {
    toast('Silakan masuk terlebih dahulu untuk meminjam buku.', 'error');
    openAuthModal('login');
    return;
  }

  try {
    const res = await api('/peminjaman', {
      method: 'POST',
      body: JSON.stringify({ items: [{ bukuId, jumlah: 1 }], lamaHari: 7 })
    });
    toast('Buku berhasil dipinjam! 🎉', 'success');
    await loadBuku();
  } catch (e) {
    toast(e.message, 'error');
  }
}

// ==================== Riwayat ====================
function statusBadge(status) {
  const map = {
    DIPINJAM: ['badge-status-dipinjam', 'Dipinjam'],
    DIKEMBALIKAN: ['badge-status-dikembalikan', 'Dikembalikan'],
    TERLAMBAT: ['badge-status-terlambat', 'Terlambat']
  };
  const [cls, label] = map[status] || ['badge-status-dipinjam', status];
  return `<span class="badge ${cls}">${label}</span>`;
}

function formatTanggal(d) {
  if (!d) return '—';
  const date = new Date(d);
  if (isNaN(date)) return d;
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatRupiah(n) {
  return 'Rp' + Number(n || 0).toLocaleString('id-ID');
}

async function openRiwayat() {
  if (!state.token) {
    toast('Silakan masuk terlebih dahulu.', 'error');
    openAuthModal('login');
    return;
  }

  const modal = $('#riwayat-modal');
  const list = $('#riwayat-list');
  modal.classList.remove('hidden');
  list.innerHTML = '<div class="riwayat-empty">Memuat riwayat…</div>';

  try {
    const res = await api('/peminjaman?limit=50');
    const items = res.data || [];

    if (items.length === 0) {
      list.innerHTML = '<div class="riwayat-empty">Belum ada riwayat peminjaman.</div>';
      return;
    }

    list.innerHTML = items.map((p) => {
      const judul = (p.detailPeminjaman || [])
        .map((d) => `${escapeHtml(d.buku?.judul || '?')} (${d.jumlah}x)`)
        .join(', ');

      return `
        <div class="riwayat-item" data-id="${p.id}">
          <div class="riwayat-top">
            <div class="riwayat-buku">📖 ${judul}</div>
            ${statusBadge(p.status)}
          </div>
          <div class="riwayat-tanggal">
            Pinjam: ${formatTanggal(p.tanggal_pinjam)} · Jatuh tempo: ${formatTanggal(p.tanggal_jatuh_tempo)}
            ${p.tanggal_kembali ? ` · Kembali: ${formatTanggal(p.tanggal_kembali)}` : ''}
          </div>
          <div class="riwayat-bottom">
            ${p.denda > 0 ? `<span class="riwayat-denda">Denda: ${formatRupiah(p.denda)}</span>` : '<span></span>'}
            ${p.status === 'DIPINJAM' ? `<button class="btn btn-ghost btn-kembalikan" data-id="${p.id}">Kembalikan</button>` : ''}
          </div>
        </div>`;
    }).join('');

    $all('.btn-kembalikan').forEach((btn) => {
      btn.addEventListener('click', () => kembalikan(Number(btn.dataset.id)));
    });
  } catch (e) {
    list.innerHTML = `<div class="riwayat-empty">Gagal memuat riwayat: ${escapeHtml(e.message)}</div>`;
  }
}

async function kembalikan(id) {
  try {
    const res = await api(`/peminjaman/${id}/kembali`, { method: 'POST' });
    toast(res.message || 'Buku berhasil dikembalikan.', 'success');
    await openRiwayat();
  } catch (e) {
    toast(e.message, 'error');
  }
}

// ==================== Auth modal ====================
function openAuthModal(tab = 'login') {
  $('#auth-modal').classList.remove('hidden');
  switchTab(tab);
}

function switchTab(tab) {
  $all('.modal-tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === tab));
  $('#login-form').classList.toggle('hidden', tab !== 'login');
  $('#register-form').classList.toggle('hidden', tab !== 'register');
  $('#login-msg').textContent = '';
  $('#register-msg').textContent = '';
}

// ==================== Chatbot ====================
let chatOpen = false;

function appendMsg(text, who) {
  const box = $('#chat-messages');
  const el = document.createElement('div');
  el.className = `msg ${who}`;
  el.textContent = text;
  box.appendChild(el);
  box.scrollTop = box.scrollHeight;
  return el;
}

function toggleChat() {
  chatOpen = !chatOpen;
  $('#chat-panel').classList.toggle('hidden', !chatOpen);
  if (chatOpen) {
    $('#chat-text').focus();
    if ($('#chat-messages').children.length === 0) {
      appendMsg('Halo! 👋 Saya asisten perpustakaan. Tanyakan apa saja tentang buku, cara meminjam, atau aturan denda.', 'bot');
    }
  }
}

async function sendChat(message) {
  if (!message.trim()) return;
  appendMsg(message.trim(), 'user');
  $('#chat-text').value = '';
  $('#chat-send').disabled = true;

  const typing = appendMsg('Mengetik…', 'bot typing');

  try {
    const res = await api('/chatbot', {
      method: 'POST',
      body: JSON.stringify({ message: message.trim() })
    });
    typing.remove();
    appendMsg(res.reply || '(tidak ada balasan)', 'bot');
  } catch (e) {
    typing.remove();
    appendMsg('Maaf, terjadi kesalahan: ' + e.message, 'bot');
  } finally {
    $('#chat-send').disabled = false;
  }
}

// ==================== Events ====================
function bindEvents() {
  // Navbar auth
  $('#btn-login').addEventListener('click', () => openAuthModal('login'));
  $('#btn-register').addEventListener('click', () => openAuthModal('register'));
  $('#btn-logout').addEventListener('click', logout);
  $('#btn-riwayat').addEventListener('click', openRiwayat);

  // Search (debounce)
  let searchTimer;
  $('#search-input').addEventListener('input', (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.query = e.target.value.trim();
      state.page = 1;
      loadBuku();
    }, 350);
  });

  // Empty-state reset
  $('#btn-reset').addEventListener('click', () => {
    $('#search-input').value = '';
    state.query = '';
    state.kategori = '';
    state.page = 1;
    loadKategori();
    loadBuku();
  });

  // Book grid (delegation for pinjam buttons)
  $('#book-grid').addEventListener('click', (e) => {
    const btn = e.target.closest('.btn-pinjam');
    if (btn && btn.dataset.id) pinjamBuku(Number(btn.dataset.id));
  });

  // Modal close (overlay click + close buttons)
  $all('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => $('#' + btn.dataset.close).classList.add('hidden'));
  });
  $all('.modal-overlay').forEach((overlay) => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.classList.add('hidden');
    });
  });

  // Auth tabs
  $all('.modal-tab').forEach((tab) => {
    tab.addEventListener('click', () => switchTab(tab.dataset.tab));
  });

  // Login form
  $('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = $('#login-msg');
    msg.textContent = '';
    msg.className = 'form-msg';
    const email = e.target.email.value.trim();
    const password = e.target.password.value;

    try {
      const res = await api('/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      msg.textContent = res.message || 'Login berhasil.';
      msg.className = 'form-msg success';
      saveSession(res.data, res.token);
      setTimeout(() => $('#auth-modal').classList.add('hidden'), 600);
      toast('Selamat datang, ' + (res.data.nama || res.data.email) + '!', 'success');
    } catch (err) {
      msg.textContent = err.message;
      msg.className = 'form-msg error';
    }
  });

  // Register form
  $('#register-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = $('#register-msg');
    msg.textContent = '';
    msg.className = 'form-msg';
    const nama = e.target.nama.value.trim();
    const email = e.target.email.value.trim();
    const password = e.target.password.value;

    try {
      const res = await api('/register', {
        method: 'POST',
        body: JSON.stringify({ nama, email, password })
      });
      msg.textContent = 'Registrasi berhasil. Silakan masuk.';
      msg.className = 'form-msg success';
      e.target.reset();
      setTimeout(() => switchTab('login'), 900);
    } catch (err) {
      msg.textContent = err.message;
      msg.className = 'form-msg error';
    }
  });

  // Chatbot
  $('#chat-fab').addEventListener('click', toggleChat);
  $('#chat-close').addEventListener('click', toggleChat);
  $('#chat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    sendChat($('#chat-text').value);
  });
}

// ==================== Init ====================
function init() {
  updateAuthUI();
  bindEvents();
  loadStats();
  loadKategori();
  loadBuku();
}

document.addEventListener('DOMContentLoaded', init);
