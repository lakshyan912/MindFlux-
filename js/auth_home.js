/**
 * MINDFLUX HOME PAGE & AUTHENTICATION MODULE
 * - Interactive landing experience showcasing everything users achieve with MindFlux
 * - Live interactive Mini-Playground toy preview right on the Home Page
 * - Standard Sign In / Sign Up (Continue with Google picker/Firebase, Email + Password, Guest Explorer)
 * - Smooth transition between Home Page (`#homePageView`) and Work Page (`#workPageView`)
 */
(function (global) {
  'use strict';

  const SESSION_KEY = 'mindflux_auth_session_v1';
  const USERS_KEY = 'mindflux_local_users_v1';

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  async function hashSecret(str) {
    try {
      if (global.crypto?.subtle) {
        const buf = new TextEncoder().encode(`mf_salt_${str}`);
        const digest = await global.crypto.subtle.digest('SHA-256', buf);
        return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
      }
    } catch (_) {}
    let h = 0;
    for (let i = 0; i < str.length; i += 1) h = ((h << 5) - h + str.charCodeAt(i)) | 0;
    return `fallback_${h}`;
  }

  function loadSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.email ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  function saveSession(user) {
    if (!user) {
      localStorage.removeItem(SESSION_KEY);
      return;
    }
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    if (global.MindfluxCloud) {
      const cfg = global.MindfluxCloud.getCloudConfig();
      global.MindfluxCloud.saveCloudConfig({ ...cfg, memberName: user.name || cfg.memberName });
    }
  }

  function loadUsers() {
    try {
      const obj = JSON.parse(localStorage.getItem(USERS_KEY) || '{}');
      return obj && typeof obj === 'object' ? obj : {};
    } catch (_) {
      return {};
    }
  }

  function saveUsers(map) {
    localStorage.setItem(USERS_KEY, JSON.stringify(map));
  }

  function initHomeAndAuth(onSessionChange) {
    const homeView = document.getElementById('homePageView');
    const workView = document.getElementById('workPageView');
    const authTabs = document.querySelectorAll('[data-auth-tab]');
    const authForm = document.getElementById('homeAuthForm');
    const nameRow = document.getElementById('authNameRow');
    const nameInput = document.getElementById('authNameInput');
    const emailInput = document.getElementById('authEmailInput');
    const passInput = document.getElementById('authPasswordInput');
    const togglePassBtn = document.getElementById('authTogglePassBtn');
    const submitBtn = document.getElementById('authSubmitBtn');
    const errorBox = document.getElementById('authErrorBox');
    const googleBtn = document.getElementById('googleSignInBtn');
    const guestBtn = document.getElementById('guestExploreBtn');
    const forgotBtn = document.getElementById('authForgotBtn');
    const googleModal = document.getElementById('googleAccountModal');
    const googleModalClose = document.getElementById('closeGoogleModalBtn');
    const googlePickBtns = document.querySelectorAll('[data-google-preset]');
    const googleCustomForm = document.getElementById('googleCustomForm');
    const googleCustomEmail = document.getElementById('googleCustomEmail');
    const googleCustomName = document.getElementById('googleCustomName');
    const returnWorkBtn = document.getElementById('homeReturnWorkBtn');

    // Topbar nav elements in Work Page
    const topUserLabel = document.getElementById('topUserBadge');
    const goHomeBtn = document.getElementById('goHomeBtn');
    const signOutBtn = document.getElementById('signOutBtn');

    // Interactive Home Demo Toy elements
    const demoChips = document.querySelectorAll('[data-home-demo]');
    const demoInput = document.getElementById('homeDemoInput');
    const demoRunBtn = document.getElementById('homeDemoRunBtn');
    const demoResultEl = document.getElementById('homeDemoResult');

    let authMode = 'signin'; // 'signin' | 'signup'
    let session = loadSession();

    // Auto-allow direct invite URL `?room=` seamlessly as signed-in or guest session
    const params = new URLSearchParams(global.location.search || '');
    if (params.get('room') && !session) {
      session = { name: 'Team Guest', email: 'guest@mindflux.local', provider: 'invite', avatar: '🤝' };
      saveSession(session);
    }

    function showAuthError(msg) {
      if (!errorBox) return;
      if (!msg) {
        errorBox.classList.add('hidden');
        errorBox.textContent = '';
        return;
      }
      errorBox.textContent = msg;
      errorBox.classList.remove('hidden');
    }

    function applyPageVisibility(showHomeExplicitly = false) {
      const signedIn = Boolean(session);
      const showHome = !signedIn || showHomeExplicitly;

      if (homeView) homeView.classList.toggle('hidden', !showHome);
      if (workView) workView.classList.toggle('hidden', showHome);
      if (returnWorkBtn) returnWorkBtn.classList.toggle('hidden', !signedIn);
      if (topUserLabel) {
        topUserLabel.textContent = signedIn ? `${session.avatar || '🌟'} ${session.name}` : '👤 Guest';
      }
      if (typeof onSessionChange === 'function') onSessionChange(session, !showHome);
    }

    function completeSignIn(user) {
      session = {
        name: String(user.name || 'Creator').trim(),
        email: String(user.email || '').trim().toLowerCase(),
        provider: user.provider || 'email',
        avatar: user.avatar || '🚀',
        signedInAt: Date.now(),
      };
      saveSession(session);
      showAuthError('');
      if (googleModal) googleModal.classList.add('hidden');
      if (global.MindfluxAudio) global.MindfluxAudio.playVictory();
      applyPageVisibility(false);
    }

    function renderHomeDemo(rawText) {
      if (!demoResultEl) return;
      const engine = global.MindfluxEngine;
      const synth = engine ? engine.synthesize(rawText) : { actions: [] };
      const items = (synth.actions || []).slice(0, 3);
      if (!items.length) {
        demoResultEl.innerHTML = '<div class="empty-mini">Click a spark pill or type an idea to watch MindFlux color-code and schedule it!</div>';
        return;
      }
      const colors = engine ? engine.DEFAULT_CATEGORY_COLORS : {};
      const dayLabels = ['☀️ Today', '🌅 Tomorrow', '📅 Day +2'];
      demoResultEl.innerHTML = items.map((act, idx) => {
        const meta = colors[act.theme?.id] || colors.IDEA || { hex: '#BAE6FD', accent: '#0284C7', label: 'Project' };
        return `
          <div class="home-demo-card" style="background:${meta.hex}; border-left:6px solid ${meta.accent};">
            <div class="eco-item-top">
              <strong>${escapeHtml(act.emoji)} ${escapeHtml(act.title)}</strong>
              <span class="badge-brutal">${dayLabels[idx % dayLabels.length]}</span>
            </div>
            <span class="mono-meta">${escapeHtml(meta.label)} • ${escapeHtml(act.badge)}</span>
          </div>
        `;
      }).join('');
    }

    demoChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const val = chip.dataset.homeDemo || '';
        if (demoInput) demoInput.value = val;
        if (global.MindfluxAudio) global.MindfluxAudio.playPop();
        renderHomeDemo(val);
      });
    });

    demoRunBtn?.addEventListener('click', () => {
      if (global.MindfluxAudio) global.MindfluxAudio.playPress();
      renderHomeDemo(demoInput?.value || 'Build volcano model at 4pm and practice flashcards');
    });

    authTabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        authMode = btn.dataset.authTab || 'signin';
        authTabs.forEach((b) => b.classList.toggle('active', b === btn));
        if (nameRow) nameRow.classList.toggle('hidden', authMode !== 'signup');
        if (submitBtn) submitBtn.textContent = authMode === 'signup' ? '✨ CREATE MINDFLUX ACCOUNT' : '🚀 SIGN IN TO WORKSPACE';
        showAuthError('');
      });
    });

    togglePassBtn?.addEventListener('click', () => {
      if (!passInput) return;
      const isPw = passInput.type === 'password';
      passInput.type = isPw ? 'text' : 'password';
      togglePassBtn.textContent = isPw ? '🙈' : '👁️';
    });

    authForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = String(emailInput?.value || '').trim().toLowerCase();
      const password = String(passInput?.value || '');
      const fullName = String(nameInput?.value || '').trim();

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showAuthError('Please enter a valid email address.');
        return;
      }
      if (password.length < 4) {
        showAuthError('Password must be at least 4 characters.');
        return;
      }

      const users = loadUsers();
      const pwHash = await hashSecret(password);

      if (authMode === 'signup') {
        if (!fullName) {
          showAuthError('Please enter your name to create your workspace.');
          return;
        }
        if (users[email]) {
          showAuthError('That email already has an account — switch to Sign In or use another email.');
          return;
        }
        users[email] = { name: fullName, email, pwHash, avatar: '🌟', createdAt: Date.now() };
        saveUsers(users);
        completeSignIn({ name: fullName, email, provider: 'email', avatar: '🌟' });
      } else {
        const existing = users[email];
        if (existing && existing.pwHash !== pwHash) {
          showAuthError('Incorrect password for that account.');
          return;
        }
        const chosenName = existing ? existing.name : email.split('@')[0];
        if (!existing) {
          users[email] = { name: chosenName, email, pwHash, avatar: '🚀', createdAt: Date.now() };
          saveUsers(users);
        }
        completeSignIn({ name: chosenName, email, provider: 'email', avatar: existing?.avatar || '🚀' });
      }
    });

    forgotBtn?.addEventListener('click', () => {
      const email = String(emailInput?.value || '').trim().toLowerCase();
      if (!email) {
        showAuthError('Enter your email above first, then click Forgot Password to reset.');
        return;
      }
      const users = loadUsers();
      if (users[email]) {
        delete users[email];
        saveUsers(users);
        showAuthError('Password reset! Enter a new password above and click Sign In.');
      } else {
        showAuthError('No locked local password for that email — just enter a password to sign in!');
      }
    });

    googleBtn?.addEventListener('click', () => {
      if (global.MindfluxAudio) global.MindfluxAudio.playClick();
      if (googleModal) googleModal.classList.remove('hidden');
    });

    googleModalClose?.addEventListener('click', () => googleModal?.classList.add('hidden'));
    googleModal?.addEventListener('click', (e) => {
      if (e.target === googleModal) googleModal.classList.add('hidden');
    });

    googlePickBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        completeSignIn({
          name: btn.dataset.googleName || 'Google User',
          email: btn.dataset.googlePreset || 'student@gmail.com',
          provider: 'google',
          avatar: '🔵',
        });
      });
    });

    googleCustomForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const gEmail = String(googleCustomEmail?.value || '').trim().toLowerCase();
      const gName = String(googleCustomName?.value || '').trim() || gEmail.split('@')[0];
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(gEmail)) return;
      completeSignIn({ name: gName, email: gEmail, provider: 'google', avatar: '🔵' });
    });

    guestBtn?.addEventListener('click', () => {
      completeSignIn({ name: 'Explorer', email: 'explorer@mindflux.local', provider: 'guest', avatar: '⚡' });
    });

    goHomeBtn?.addEventListener('click', () => {
      if (global.MindfluxAudio) global.MindfluxAudio.playClick();
      applyPageVisibility(true);
    });

    returnWorkBtn?.addEventListener('click', () => {
      if (global.MindfluxAudio) global.MindfluxAudio.playClick();
      applyPageVisibility(false);
    });

    signOutBtn?.addEventListener('click', () => {
      if (global.MindfluxAudio) global.MindfluxAudio.playClick();
      session = null;
      saveSession(null);
      applyPageVisibility(true);
    });

    renderHomeDemo('Finish science volcano model at 4pm and write essay outline tomorrow');
    applyPageVisibility(false);

    return {
      getSession: () => session,
      goHome: () => applyPageVisibility(true),
      goWork: () => { if (session) applyPageVisibility(false); },
      signOut: () => { session = null; saveSession(null); applyPageVisibility(true); },
    };
  }

  global.MindfluxAuthHome = { init: initHomeAndAuth, loadSession };
})(window);
