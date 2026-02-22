/* =====================================================
   auth.js — Authentication Modal, JWT, User State
   ===================================================== */
(() => {
    'use strict';

    const API_BASE = '';

    /* ── DOM ── */
    const authModal = document.getElementById('authModal');
    const authModalClose = document.getElementById('authModalClose');
    const loginBtn = document.getElementById('loginBtn');
    const signupBtn = document.getElementById('signupBtn');
    const loginTabBtn = document.getElementById('loginTabBtn');
    const signupTabBtn = document.getElementById('signupTabBtn');
    const loginForm = document.getElementById('loginForm');
    const signupForm = document.getElementById('signupForm');
    const loginError = document.getElementById('loginError');
    const signupError = document.getElementById('signupError');
    const authButtons = document.getElementById('authButtons');
    const userMenu = document.getElementById('userMenu');
    const logoutBtn = document.getElementById('logoutBtn');
    const historySection = document.getElementById('historySection');
    const historyGrid = document.getElementById('historyGrid');

    /* ── Init ── */
    checkAuth();

    /* ── Modal Open/Close ── */
    loginBtn.addEventListener('click', () => openModal('login'));
    signupBtn.addEventListener('click', () => openModal('signup'));
    authModalClose.addEventListener('click', closeModal);
    authModal.addEventListener('click', (e) => { if (e.target === authModal) closeModal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

    loginTabBtn.addEventListener('click', () => switchTab('login'));
    signupTabBtn.addEventListener('click', () => switchTab('signup'));

    function openModal(tab = 'login') {
        authModal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
        switchTab(tab);
        clearErrors();
    }

    function closeModal() {
        authModal.classList.add('hidden');
        document.body.style.overflow = '';
        clearErrors();
    }

    function switchTab(tab) {
        const isLogin = tab === 'login';
        loginTabBtn.classList.toggle('active', isLogin);
        signupTabBtn.classList.toggle('active', !isLogin);
        loginForm.classList.toggle('hidden', !isLogin);
        signupForm.classList.toggle('hidden', isLogin);
    }

    function clearErrors() {
        loginError.classList.add('hidden');
        signupError.classList.add('hidden');
        loginError.textContent = '';
        signupError.textContent = '';
    }

    /* ── Login ── */
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearErrors();
        const email = document.getElementById('loginEmail').value.trim();
        const password = document.getElementById('loginPassword').value;
        setFormLoading(loginForm, true);

        try {
            const res = await fetch(`${API_BASE}/api/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Login failed.');

            storeToken(data.token);
            updateUIForUser(data.user);
            closeModal();
            showToast('success', 'Welcome back!', `Logged in as ${data.user.email}`);
            loadHistory();
        } catch (err) {
            loginError.textContent = err.message;
            loginError.classList.remove('hidden');
        } finally {
            setFormLoading(loginForm, false);
        }
    });

    /* ── Signup ── */
    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearErrors();
        const email = document.getElementById('signupEmail').value.trim();
        const password = document.getElementById('signupPassword').value;
        setFormLoading(signupForm, true);

        try {
            const res = await fetch(`${API_BASE}/api/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Registration failed.');

            storeToken(data.token);
            updateUIForUser(data.user);
            closeModal();
            showToast('success', 'Account created!', `Welcome, ${data.user.email}`);
            loadHistory();
        } catch (err) {
            signupError.textContent = err.message;
            signupError.classList.remove('hidden');
        } finally {
            setFormLoading(signupForm, false);
        }
    });

    /* ── Logout ── */
    logoutBtn.addEventListener('click', () => {
        localStorage.removeItem('token');
        updateUIForGuest();
        showToast('info', 'Logged out', 'See you next time!');
        historySection.classList.add('hidden');
    });

    /* ── Auth State ── */
    async function checkAuth() {
        const token = localStorage.getItem('token');
        if (!token) { updateUIForGuest(); return; }

        try {
            const res = await fetch(`${API_BASE}/api/auth/me`, {
                headers: { 'Authorization': `Bearer ${token}` },
            });
            if (!res.ok) throw new Error('Unauthorized');
            const data = await res.json();
            updateUIForUser(data.user);
            loadHistory();
        } catch {
            localStorage.removeItem('token');
            updateUIForGuest();
        }
    }

    function updateUIForUser(user) {
        authButtons.classList.add('hidden');
        userMenu.classList.remove('hidden');
    }

    function updateUIForGuest() {
        authButtons.classList.remove('hidden');
        userMenu.classList.add('hidden');
    }

    /* ── Image History ── */
    async function loadHistory() {
        const token = localStorage.getItem('token');
        if (!token) return;

        try {
            const res = await fetch(`${API_BASE}/api/history`, {
                headers: { 'Authorization': `Bearer ${token}` },
            });
            const data = await res.json();
            if (!res.ok) return;

            renderHistory(data.history);
        } catch { /* silent */ }
    }

    function renderHistory(items) {
        if (!items || items.length === 0) {
            historySection.classList.add('hidden');
            return;
        }
        historySection.classList.remove('hidden');
        historyGrid.innerHTML = items.map(item => `
      <div class="history-item">
        <div style="width:100%;height:120px;background:var(--border);display:flex;align-items:center;justify-content:center;color:var(--text-3);font-size:0.75rem;">
          <i class="fa-solid fa-image"></i>
        </div>
        <div class="history-item-info">
          <div class="history-item-name">${escapeHtml(item.original_filename)}</div>
          <div class="history-item-date">${formatDate(item.created_at)}</div>
        </div>
      </div>
    `).join('');
    }

    /* ── Refresh on usage update ── */
    window.addEventListener('usageUpdated', loadHistory);

    /* ── Helpers ── */
    function storeToken(token) {
        localStorage.setItem('token', token);
    }

    function setFormLoading(form, loading) {
        const btn = form.querySelector('button[type="submit"]');
        const text = btn.querySelector('.btn-text');
        const loader = btn.querySelector('.btn-loader');
        btn.disabled = loading;
        text.classList.toggle('hidden', loading);
        loader.classList.toggle('hidden', !loading);
    }

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function formatDate(iso) {
        if (!iso) return '';
        try {
            return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(iso));
        } catch { return iso; }
    }

})();
