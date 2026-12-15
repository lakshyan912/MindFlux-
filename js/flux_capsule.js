/**
 * 1. FLUX CAPSULE — Digital Time Capsule (Lavender Theme #E3D5FF)
 * - Save ideas, notes, images & projects with custom future unlock date/time
 * - Live ticking countdown timers (`Dd Hh Mm Ss`)
 * - Semantic similarity connection detector linking new Brain Dumps to past capsules
 * - Interactive burst/lid-pop reveal animation on unlock
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'mindflux_capsules_v1';
  const STOP = new Set([
    'the', 'and', 'for', 'with', 'this', 'that', 'from', 'into', 'your', 'have',
    'will', 'make', 'about', 'future', 'capsule', 'note', 'idea', 'ideas', 'project',
  ]);

  function uid() {
    return `cap_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function tokenize(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !STOP.has(w));
  }

  function loadCapsules() {
    try {
      const arr = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function saveCapsules(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }

  function formatCountdown(targetIso) {
    const diff = new Date(targetIso).getTime() - Date.now();
    if (diff <= 0) return { unlocked: true, label: '✨ READY TO OPEN!' };
    const totalSec = Math.floor(diff / 1000);
    const d = Math.floor(totalSec / 86400);
    const h = Math.floor((totalSec % 86400) / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    const label = d > 0 ? `${d}d ${h}h ${m}m ${s}s` : `${h}h ${m}m ${s}s`;
    return { unlocked: false, label };
  }

  function findCapsuleConnections(rawText, capsules) {
    const queryTokens = new Set(tokenize(rawText));
    if (queryTokens.size < 1 || !Array.isArray(capsules) || !capsules.length) return [];

    const scored = [];
    for (const cap of capsules) {
      const corpus = `${cap.title} ${cap.body} ${cap.futureNote}`;
      const capTokens = new Set(tokenize(corpus));
      const shared = [];
      for (const tok of queryTokens) {
        if (capTokens.has(tok)) shared.push(tok);
      }
      if (shared.length > 0) {
        const unionSize = new Set([...queryTokens, ...capTokens]).size || 1;
        const score = shared.length / Math.sqrt(unionSize);
        scored.push({ capsule: cap, shared: shared.slice(0, 4), score });
      }
    }
    return scored.sort((a, b) => b.score - a.score).slice(0, 2);
  }

  function initCapsuleModule() {
    const modal = document.getElementById('capsuleModal');
    const openBtns = document.querySelectorAll('[data-open-ecosystem="capsule"]');
    const closeBtn = document.getElementById('closeCapsuleBtn');
    const form = document.getElementById('capsuleCreateForm');
    const titleInput = document.getElementById('capsuleTitleInput');
    const bodyInput = document.getElementById('capsuleBodyInput');
    const futureNoteInput = document.getElementById('capsuleFutureNoteInput');
    const openAtInput = document.getElementById('capsuleOpenAtInput');
    const imageInput = document.getElementById('capsuleImageInput');
    const imagePreviewLabel = document.getElementById('capsuleImageName');
    const listEl = document.getElementById('capsuleList');
    const revealBox = document.getElementById('capsuleRevealStage');
    const navCount = document.getElementById('capsuleNavCount');
    const suggestStrip = document.getElementById('capsuleSuggestionBanner');

    if (!modal || !form || !listEl) return null;

    let capsules = loadCapsules();
    let stagedImage = null;
    let tickTimer = null;

    function defaultOpenValue(days = 7) {
      const dt = new Date(Date.now() + days * 86400000);
      const pad = (n) => String(n).padStart(2, '0');
      return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
    }

    function updateNavBadge() {
      const ready = capsules.filter((c) => !c.opened && new Date(c.openAt).getTime() <= Date.now()).length;
      if (navCount) {
        navCount.textContent = ready > 0 ? `${ready} READY` : String(capsules.length);
      }
    }

    function checkConnectionsForText(text) {
      if (!suggestStrip) return;
      const matches = findCapsuleConnections(text, capsules);
      if (!matches.length) {
        suggestStrip.classList.add('hidden');
        suggestStrip.innerHTML = '';
        return;
      }
      const top = matches[0];
      const cd = formatCountdown(top.capsule.openAt);
      const kwList = top.shared.map((w) => `#${w}`).join(' ');
      suggestStrip.classList.remove('hidden');
      suggestStrip.innerHTML = `
        <div class="eco-suggest-row">
          <span>🪐 <strong>Capsule Link Found (${escapeHtml(kwList)}):</strong> "${escapeHtml(top.capsule.title)}" (${escapeHtml(cd.label)})</span>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button type="button" class="mini-btn" id="capSuggestOpenBtn">🔓 Inspect / Open</button>
            <button type="button" class="mini-btn" id="capSuggestMergeBtn">🔀 Merge Into Brain Dump</button>
          </div>
        </div>
      `;
      document.getElementById('capSuggestOpenBtn')?.addEventListener('click', () => {
        openModal();
        if (cd.unlocked || top.capsule.opened) triggerReveal(top.capsule.id);
      });
      document.getElementById('capSuggestMergeBtn')?.addEventListener('click', () => {
        const dump = document.getElementById('dumpInput');
        if (dump) {
          const mergeText = `${dump.value.trim()}\n[From Capsule "${top.capsule.title}"]: ${top.capsule.body}`.trim();
          dump.value = mergeText;
          dump.dispatchEvent(new Event('input', { bubbles: true }));
          if (global.MindfluxAppBridge?.recordActivity) {
            global.MindfluxAppBridge.recordActivity('capsule_merged', top.capsule.title);
          }
        }
      });
    }

    async function triggerReveal(id) {
      const cap = capsules.find((c) => c.id === id);
      if (!cap || !revealBox) return;
      const wasLocked = new Date(cap.openAt).getTime() > Date.now();
      if (wasLocked) return;

      const firstOpen = !cap.opened;
      cap.opened = true;
      cap.openedAt = cap.openedAt || new Date().toISOString();
      saveCapsules(capsules);
      updateNavBadge();
      renderList();

      let mediaUrl = '';
      if (cap.mediaId && global.MindfluxCloud) {
        const rec = await global.MindfluxCloud.getMedia(cap.mediaId);
        if (rec) mediaUrl = rec.dataUrl;
      }

      if (global.MindfluxAudio) global.MindfluxAudio.playVictory();
      if (firstOpen && global.MindfluxAppBridge) {
        global.MindfluxAppBridge.awardXp(15, `Opened Time Capsule: ${cap.title}`);
        global.MindfluxAppBridge.recordActivity('capsule_opened', cap.title);
      }

      revealBox.classList.remove('hidden');
      revealBox.classList.remove('capsule-pop-anim');
      void revealBox.offsetWidth;
      revealBox.classList.add('capsule-pop-anim');

      revealBox.innerHTML = `
        <div class="capsule-reveal-card">
          <div class="capsule-reveal-badge">✨ TIME CAPSULE UNLOCKED! ${firstOpen ? '+15 XP' : ''}</div>
          <h3>🪐 ${escapeHtml(cap.title)}</h3>
          <p class="capsule-reveal-meta">Sealed ${new Date(cap.createdAt).toLocaleDateString()} • Unlocked for today</p>
          <div class="capsule-reveal-body">${escapeHtml(cap.body).replace(/\n/g, '<br>')}</div>
          ${cap.futureNote ? `<div class="capsule-future-letter"><strong>💌 Note to Future You:</strong><br>${escapeHtml(cap.futureNote)}</div>` : ''}
          ${mediaUrl ? `<img class="capsule-reveal-img" src="${mediaUrl}" alt="Capsule attachment" />` : ''}
          <div class="capsule-reveal-actions">
            <button type="button" class="btn btn-lime btn-xs" id="capSendPlaygroundBtn">⚡ Send to Playground</button>
            <button type="button" class="btn btn-yellow btn-xs" id="capPinDeskBtn">📌 Pin to Desk</button>
            <button type="button" class="btn btn-cream btn-xs" id="capCloseRevealBtn">✓ Done</button>
          </div>
        </div>
      `;

      document.getElementById('capCloseRevealBtn')?.addEventListener('click', () => {
        revealBox.classList.add('hidden');
      });
      document.getElementById('capSendPlaygroundBtn')?.addEventListener('click', () => {
        if (global.MindfluxAppBridge) {
          global.MindfluxAppBridge.fluxText(`${cap.title}\n${cap.body}`);
          closeModal();
        }
      });
      document.getElementById('capPinDeskBtn')?.addEventListener('click', () => {
        if (global.MindfluxAppBridge) {
          global.MindfluxAppBridge.addNote(`${cap.title}: ${cap.body}`, true);
        }
      });
    }

    function renderList() {
      updateNavBadge();
      if (!capsules.length) {
        listEl.innerHTML = '<div class="empty-mini">No time capsules sealed yet — seal an idea, photo, or note to your future self above!</div>';
        return;
      }

      listEl.innerHTML = capsules.map((cap) => {
        const cd = formatCountdown(cap.openAt);
        const canOpen = cd.unlocked || cap.opened;
        return `
          <article class="eco-item-card capsule-item ${canOpen ? 'ready' : 'locked'}">
            <div class="eco-item-top">
              <strong>🪐 ${escapeHtml(cap.title)}</strong>
              <span class="eco-countdown-pill" data-cap-countdown="${cap.id}">${cap.opened ? '🔓 OPENED' : cd.label}</span>
            </div>
            <p class="eco-item-sub">${canOpen ? escapeHtml(cap.body.slice(0, 120)) : '🔒 Sealed until ' + new Date(cap.openAt).toLocaleString()}</p>
            <div class="eco-item-actions">
              ${canOpen
                ? `<button type="button" class="btn btn-lime btn-xs" data-cap-open="${cap.id}">✨ ${cap.opened ? 'VIEW CAPSULE' : 'OPEN CAPSULE!'}</button>`
                : `<button type="button" class="mini-btn" disabled>⏳ Locked</button>`}
              <button type="button" class="mini-btn mini-btn-danger" data-cap-del="${cap.id}" title="Delete capsule">✕</button>
            </div>
          </article>
        `;
      }).join('');

      listEl.querySelectorAll('[data-cap-open]').forEach((btn) => {
        btn.addEventListener('click', () => triggerReveal(btn.dataset.capOpen));
      });
      listEl.querySelectorAll('[data-cap-del]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const target = capsules.find((c) => c.id === btn.dataset.capDel);
          if (target?.mediaId && global.MindfluxCloud) {
            await global.MindfluxCloud.deleteMedia(target.mediaId);
          }
          capsules = capsules.filter((c) => c.id !== btn.dataset.capDel);
          saveCapsules(capsules);
          renderList();
        });
      });
    }

    function refreshCountdownsOnly() {
      updateNavBadge();
      if (modal.classList.contains('hidden')) return;
      let stateChanged = false;
      listEl.querySelectorAll('[data-cap-countdown]').forEach((badge) => {
        const cap = capsules.find((c) => c.id === badge.dataset.capCountdown);
        if (!cap || cap.opened) return;
        const cd = formatCountdown(cap.openAt);
        const prev = badge.textContent;
        badge.textContent = cd.label;
        if (cd.unlocked && prev !== '✨ READY TO OPEN!') stateChanged = true;
      });
      if (stateChanged) renderList();
    }

    function openModal() {
      if (openAtInput && !openAtInput.value) openAtInput.value = defaultOpenValue(7);
      renderList();
      modal.classList.remove('hidden');
      if (global.MindfluxAudio) global.MindfluxAudio.playClick();
    }

    function closeModal() {
      modal.classList.add('hidden');
    }

    modal.querySelectorAll('[data-cap-quick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const secs = Number(btn.dataset.capQuick || 604800);
        const target = new Date(Date.now() + secs * 1000);
        const pad = (n) => String(n).padStart(2, '0');
        if (openAtInput) {
          openAtInput.value = `${target.getFullYear()}-${pad(target.getMonth() + 1)}-${pad(target.getDate())}T${pad(target.getHours())}:${pad(target.getMinutes())}`;
        }
        // Keep exact target milliseconds on dataset for ultra-short demo countdowns like 5s
        form.dataset.exactOpenIso = target.toISOString();
      });
    });

    if (openAtInput) {
      openAtInput.addEventListener('change', () => {
        delete form.dataset.exactOpenIso;
      });
    }

    if (imageInput) {
      imageInput.addEventListener('change', async () => {
        const f = imageInput.files?.[0];
        if (!f || !global.MindfluxCloud) return;
        const rawUrl = await global.MindfluxCloud.fileToDataUrl(f);
        const compressed = await global.MindfluxCloud.compressImageDataUrl(rawUrl, 1024, 0.8);
        stagedImage = { name: f.name, mimeType: 'image/jpeg', dataUrl: compressed.dataUrl, size: f.size };
        if (imagePreviewLabel) imagePreviewLabel.textContent = `🖼️ ${f.name}`;
      });
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = titleInput?.value.trim() || '';
      const body = bodyInput?.value.trim() || '';
      if (!title || !body) return;

      const openIso = form.dataset.exactOpenIso
        || (openAtInput?.value ? new Date(openAtInput.value).toISOString() : new Date(Date.now() + 7 * 86400000).toISOString());
      delete form.dataset.exactOpenIso;

      let mediaId = null;
      if (stagedImage && global.MindfluxCloud) {
        const saved = await global.MindfluxCloud.saveMedia(stagedImage);
        mediaId = saved.id;
      }

      const rec = {
        id: uid(),
        title,
        body,
        futureNote: futureNoteInput?.value.trim() || '',
        openAt: openIso,
        createdAt: new Date().toISOString(),
        opened: false,
        openedAt: null,
        mediaId,
      };
      capsules.unshift(rec);
      saveCapsules(capsules);
      stagedImage = null;
      if (imageInput) imageInput.value = '';
      if (imagePreviewLabel) imagePreviewLabel.textContent = 'Optional image / sketch';
      form.reset();
      if (openAtInput) openAtInput.value = defaultOpenValue(7);

      if (global.MindfluxAudio) global.MindfluxAudio.playPop();
      if (global.MindfluxAppBridge) {
        global.MindfluxAppBridge.awardXp(10, `Sealed Time Capsule: ${title}`);
        global.MindfluxAppBridge.recordActivity('capsule_created', title);
      }
      renderList();
    });

    openBtns.forEach((b) => b.addEventListener('click', openModal));
    closeBtn?.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

    tickTimer = setInterval(refreshCountdownsOnly, 1000);
    updateNavBadge();

    return {
      openModal,
      closeModal,
      checkConnectionsForText,
      getStats: () => ({
        total: capsules.length,
        opened: capsules.filter((c) => c.opened).length,
        ready: capsules.filter((c) => !c.opened && new Date(c.openAt).getTime() <= Date.now()).length,
        items: capsules,
      }),
    };
  }

  global.MindfluxCapsule = { init: initCapsuleModule };
})(window);
