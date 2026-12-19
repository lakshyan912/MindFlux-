/**
 * MINDFLUX HOME PAGE & REAL AUTHENTICATION MODULE
 * - Interactive landing experience with live preview toy & feature showcase
 * - Supports REAL Google Sign-In & Sign-Up via:
 *     1) Google Identity Services (GIS OAuth2 Popup -> Google userinfo)
 *     2) Firebase Authentication (GoogleAuthProvider + Email/Password + Reset)
 *     3) Local SHA-256 Email Sign Up & Sign In fallback when no cloud auth is connected
 * - Smooth transition between Home Page (`#homePageView`) and Work Page (`#workPageView`)
 */
(function (global) {
  'use strict';

  const SESSION_KEY = 'mindflux_auth_session_v1';
  const USERS_KEY = 'mindflux_local_users_v1';

  let firebaseLoaderPromise = null;
  let firebaseAuthInstance = null;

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

  function loadExternalScript(src) {
    return new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[src="${src}"]`);
      if (existing) {
        resolve();
        return;
      }
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error(`Failed to load ${src}`));
      document.head.appendChild(s);
    });
  }

  async function ensureFirebaseAuth(cfg) {
    if (!cfg.firebaseApiKey || !cfg.firebaseAuthDomain) return null;
    if (firebaseAuthInstance) return firebaseAuthInstance;
    if (!firebaseLoaderPromise) {
      firebaseLoaderPromise = (async () => {
        await loadExternalScript('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
        await loadExternalScript('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth-compat.js');
        if (!global.firebase) throw new Error('Firebase SDK unavailable');
        if (!global.firebase.apps.length) {
          global.firebase.initializeApp({
            apiKey: cfg.firebaseApiKey,
            authDomain: cfg.firebaseAuthDomain,
            databaseURL: cfg.firebaseDbUrl || undefined,
          });
        }
        firebaseAuthInstance = global.firebase.auth();
        return firebaseAuthInstance;
      })();
    }
    return firebaseLoaderPromise;
  }

  function initHomeAndAuth(onSessionChange) {
    const homeView = document.getElementById('homePageView');
    const workView = document.getElementById('workPageView');
    const authCardHeading = document.getElementById('authCardHeading');
    const authTabs = document.querySelectorAll('[data-auth-tab]');
    const authForm = document.getElementById('homeAuthForm');
    const nameRow = document.getElementById('authNameRow');
    const nameInput = document.getElementById('authNameInput');
    const emailInput = document.getElementById('authEmailInput');
    const passInput = document.getElementById('authPasswordInput');
    const confirmRow = document.getElementById('authConfirmRow');
    const confirmInput = document.getElementById('authConfirmInput');
    const togglePassBtn = document.getElementById('authTogglePassBtn');
    const submitBtn = document.getElementById('authSubmitBtn');
    const errorBox = document.getElementById('authErrorBox');
    const googleBtn = document.getElementById('googleSignInBtn');
    const googleBtnText = document.getElementById('googleBtnText');
    const guestBtn = document.getElementById('guestExploreBtn');
    const forgotBtn = document.getElementById('authForgotBtn');
    const returnWorkBtn = document.getElementById('homeReturnWorkBtn');

    // Google Setup / OAuth Modal elements
    const googleModal = document.getElementById('googleAccountModal');
    const googleModalClose = document.getElementById('closeGoogleModalBtn');
    const gisOriginCode = document.getElementById('gisOriginCode');
    const gisRealConfigForm = document.getElementById('googleRealConfigForm');
    const gisClientIdInput = document.getElementById('gisClientIdInput');
    const gisFirebaseKeyInput = document.getElementById('gisFirebaseKeyInput');
    const gisFirebaseDomainInput = document.getElementById('gisFirebaseDomainInput');
    const gisSetupErrorBox = document.getElementById('gisSetupErrorBox');
    const googleSwitchSignupBtn = document.getElementById('googleSwitchSignupBtn');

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

    function showGisError(msg) {
      if (!gisSetupErrorBox) return;
      if (!msg) {
        gisSetupErrorBox.classList.add('hidden');
        gisSetupErrorBox.textContent = '';
        return;
      }
      gisSetupErrorBox.textContent = msg;
      gisSetupErrorBox.classList.remove('hidden');
    }

    function setAuthMode(mode) {
      authMode = mode === 'signup' ? 'signup' : 'signin';
      const isSignup = authMode === 'signup';
      authTabs.forEach((b) => b.classList.toggle('active', b.dataset.authTab === authMode));
      if (authCardHeading) {
        authCardHeading.textContent = isSignup ? 'Create Your MindFlux Account' : 'Sign In to Start Building';
      }
      if (googleBtnText) {
        googleBtnText.textContent = isSignup ? 'Sign up with Google' : 'Sign in with Google';
      }
      if (nameRow) nameRow.classList.toggle('hidden', !isSignup);
      if (confirmRow) confirmRow.classList.toggle('hidden', !isSignup);
      if (submitBtn) {
        submitBtn.textContent = isSignup ? '✨ CREATE ACCOUNT & LAUNCH' : '🚀 SIGN IN TO WORKSPACE';
      }
      showAuthError('');
    }

    function applyPageVisibility(showHomeExplicitly = false) {
      const signedIn = Boolean(session);
      const showHome = !signedIn || showHomeExplicitly;

      if (homeView) homeView.classList.toggle('hidden', !showHome);
      if (workView) workView.classList.toggle('hidden', showHome);
      if (returnWorkBtn) returnWorkBtn.classList.toggle('hidden', !signedIn);
      if (topUserLabel) {
        if (signedIn && session.picture) {
          topUserLabel.innerHTML = `<img class="top-user-avatar" src="${escapeHtml(session.picture)}" alt="" /> ${escapeHtml(session.name)}`;
        } else {
          topUserLabel.textContent = signedIn ? `${session.avatar || '🌟'} ${session.name}` : '👤 Guest';
        }
      }
      if (typeof onSessionChange === 'function') onSessionChange(session, !showHome);
    }

    function completeSignIn(user) {
      session = {
        name: String(user.name || 'Creator').trim(),
        email: String(user.email || '').trim().toLowerCase(),
        provider: user.provider || 'email',
        avatar: user.avatar || '🚀',
        picture: user.picture || '',
        signedInAt: Date.now(),
      };
      saveSession(session);
      showAuthError('');
      showGisError('');
      if (googleModal) googleModal.classList.add('hidden');
      if (global.MindfluxAudio) global.MindfluxAudio.playVictory();
      applyPageVisibility(false);
    }

    async function launchRealGoogleOAuth(cfgOverride) {
      const cfg = cfgOverride || (global.MindfluxCloud ? global.MindfluxCloud.getCloudConfig() : {});

      // 1. Firebase GoogleAuthProvider (real Google popup + persistent Firebase auth)
      if (cfg.firebaseApiKey && cfg.firebaseAuthDomain) {
        try {
          const auth = await ensureFirebaseAuth(cfg);
          const provider = new global.firebase.auth.GoogleAuthProvider();
          provider.setCustomParameters({ prompt: 'select_account' });
          const cred = await auth.signInWithPopup(provider);
          const u = cred.user;
          completeSignIn({
            name: u.displayName || (u.email ? u.email.split('@')[0] : 'Google Creator'),
            email: u.email || 'google-user@mindflux.local',
            provider: 'firebase-google',
            avatar: '🔵',
            picture: u.photoURL || '',
          });
          return true;
        } catch (err) {
          const msg = err?.message || 'Firebase Google sign-in cancelled or domain not authorized.';
          showAuthError(msg);
          showGisError(msg);
          return false;
        }
      }

      // 2. Google Identity Services OAuth2 Popup (real Google account picker -> /oauth2/v3/userinfo)
      if (cfg.googleClientId) {
        if (!global.google?.accounts?.oauth2) {
          const waitMsg = 'Google Sign-In library is still loading — try again in a second or check ad-blocker settings.';
          showAuthError(waitMsg);
          showGisError(waitMsg);
          return false;
        }
        try {
          const tokenClient = global.google.accounts.oauth2.initTokenClient({
            client_id: cfg.googleClientId,
            scope: 'openid email profile',
            prompt: 'select_account',
            callback: async (tokenResponse) => {
              if (!tokenResponse || tokenResponse.error || !tokenResponse.access_token) {
                const msg = tokenResponse?.error_description || tokenResponse?.error || 'Google Sign-In was cancelled.';
                showAuthError(msg);
                showGisError(msg);
                return;
              }
              try {
                const profileResp = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                  headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
                });
                const profile = await profileResp.json();
                completeSignIn({
                  name: profile.name || profile.given_name || (profile.email ? profile.email.split('@')[0] : 'Google Creator'),
                  email: profile.email || 'google@mindflux.local',
                  provider: 'google-oauth',
                  avatar: '🔵',
                  picture: profile.picture || '',
                });
              } catch (_) {
                showAuthError('Signed in with Google, but failed to fetch your Google profile info.');
              }
            },
          });
          tokenClient.requestAccessToken();
          return true;
        } catch (err) {
          const msg = err?.message || 'Could not launch Google OAuth popup. Check Authorized JavaScript Origins.';
          showAuthError(msg);
          showGisError(msg);
          return false;
        }
      }

      return false;
    }

    function openGoogleConfigModal() {
      const cfg = global.MindfluxCloud ? global.MindfluxCloud.getCloudConfig() : {};
      if (gisOriginCode) {
        gisOriginCode.textContent = global.location?.origin || 'https://lakshyan912.github.io';
      }
      if (gisClientIdInput) gisClientIdInput.value = cfg.googleClientId || '';
      if (gisFirebaseKeyInput) gisFirebaseKeyInput.value = cfg.firebaseApiKey || '';
      if (gisFirebaseDomainInput) gisFirebaseDomainInput.value = cfg.firebaseAuthDomain || '';
      showGisError('');
      googleModal?.classList.remove('hidden');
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
      btn.addEventListener('click', () => setAuthMode(btn.dataset.authTab));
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
      const confirmPw = String(confirmInput?.value || '');
      const fullName = String(nameInput?.value || '').trim();

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showAuthError('Please enter a valid email address.');
        return;
      }
      if (password.length < 6) {
        showAuthError('Password must be at least 6 characters.');
        return;
      }
      if (authMode === 'signup') {
        if (!fullName) {
          showAuthError('Please enter your full name to create your account.');
          return;
        }
        if (password !== confirmPw) {
          showAuthError('Passwords do not match — please re-enter your confirmation password.');
          return;
        }
      }

      const cfg = global.MindfluxCloud ? global.MindfluxCloud.getCloudConfig() : {};

      // Real Firebase Email/Password Auth if configured
      if (cfg.firebaseApiKey && cfg.firebaseAuthDomain) {
        try {
          const auth = await ensureFirebaseAuth(cfg);
          if (authMode === 'signup') {
            const cred = await auth.createUserWithEmailAndPassword(email, password);
            if (cred.user && fullName) await cred.user.updateProfile({ displayName: fullName });
            completeSignIn({ name: fullName, email, provider: 'firebase-email', avatar: '🌟' });
          } else {
            const cred = await auth.signInWithEmailAndPassword(email, password);
            const u = cred.user;
            completeSignIn({
              name: u.displayName || email.split('@')[0],
              email: u.email || email,
              provider: 'firebase-email',
              avatar: '🚀',
            });
          }
          return;
        } catch (err) {
          showAuthError(err?.message || 'Authentication failed.');
          return;
        }
      }

      // Local SHA-256 account fallback
      const users = loadUsers();
      const pwHash = await hashSecret(password);

      if (authMode === 'signup') {
        if (users[email]) {
          showAuthError('An account with this email already exists — click Sign In above!');
          return;
        }
        users[email] = { name: fullName, email, pwHash, avatar: '🌟', createdAt: Date.now() };
        saveUsers(users);
        completeSignIn({ name: fullName, email, provider: 'email', avatar: '🌟' });
      } else {
        const existing = users[email];
        if (!existing) {
          showAuthError('No account found for that email — click ✨ Sign Up to create one!');
          return;
        }
        if (existing.pwHash !== pwHash) {
          showAuthError('Incorrect password for that account.');
          return;
        }
        completeSignIn({ name: existing.name, email, provider: 'email', avatar: existing.avatar || '🚀' });
      }
    });

    forgotBtn?.addEventListener('click', async () => {
      const email = String(emailInput?.value || '').trim().toLowerCase();
      if (!email) {
        showAuthError('Enter your email above first, then click Forgot Password.');
        return;
      }
      const cfg = global.MindfluxCloud ? global.MindfluxCloud.getCloudConfig() : {};
      if (cfg.firebaseApiKey && cfg.firebaseAuthDomain) {
        try {
          const auth = await ensureFirebaseAuth(cfg);
          await auth.sendPasswordResetEmail(email);
          showAuthError(`Password reset email sent to ${email}!`);
          return;
        } catch (err) {
          showAuthError(err?.message || 'Could not send reset email.');
          return;
        }
      }
      const users = loadUsers();
      if (users[email]) {
        delete users[email];
        saveUsers(users);
        setAuthMode('signup');
        showAuthError('Local password cleared! Enter your name and a new password in Sign Up.');
      } else {
        showAuthError('No account found for that email — use ✨ Sign Up to register.');
      }
    });

    googleBtn?.addEventListener('click', async () => {
      if (global.MindfluxAudio) global.MindfluxAudio.playClick();
      const cfg = global.MindfluxCloud ? global.MindfluxCloud.getCloudConfig() : {};
      if (cfg.googleClientId || (cfg.firebaseApiKey && cfg.firebaseAuthDomain)) {
        await launchRealGoogleOAuth(cfg);
      } else {
        openGoogleConfigModal();
      }
    });

    gisRealConfigForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const cid = String(gisClientIdInput?.value || '').trim();
      const fKey = String(gisFirebaseKeyInput?.value || '').trim();
      const fDom = String(gisFirebaseDomainInput?.value || '').trim();
      if (!cid && (!fKey || !fDom)) {
        showGisError('Enter either a Google OAuth Client ID OR both Firebase API Key + Auth Domain.');
        return;
      }
      if (global.MindfluxCloud) {
        const updated = global.MindfluxCloud.saveCloudConfig({
          googleClientId: cid,
          firebaseApiKey: fKey,
          firebaseAuthDomain: fDom,
        });
        await launchRealGoogleOAuth(updated);
      }
    });

    googleSwitchSignupBtn?.addEventListener('click', () => {
      googleModal?.classList.add('hidden');
      setAuthMode('signup');
      nameInput?.focus();
    });

    googleModalClose?.addEventListener('click', () => googleModal?.classList.add('hidden'));
    googleModal?.addEventListener('click', (e) => {
      if (e.target === googleModal) googleModal.classList.add('hidden');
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
      if (firebaseAuthInstance) {
        firebaseAuthInstance.signOut().catch(() => {});
      }
      if (global.google?.accounts?.id) {
        try { global.google.accounts.id.disableAutoSelect(); } catch (_) {}
      }
      session = null;
      saveSession(null);
      setAuthMode('signin');
      applyPageVisibility(true);
    });

    setAuthMode('signin');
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
