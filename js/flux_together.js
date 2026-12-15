/**
 * 3. FLUX TOGETHER — Collaborative Desks (Mint Green Theme #D9F9EC)
 * - Create or join shared desks via secure crypto room code & invite link (`?room=...`)
 * - Real-time sync across tabs (`BroadcastChannel`) + optional Firebase Realtime DB sync
 * - Shared Brain Dumps, Sticky Notes (edit, upvote, comment, assign owner, toggle done), progress tracker
 * - `"🤝 FLUX TOGETHER"` synthesizes every member's input into organized notes, mind map & team project plan
 */
(function (global) {
  'use strict';

  const ROOM_STORAGE_PREFIX = 'mindflux_together_room_v1_';
  const ACTIVE_ROOM_KEY = 'mindflux_active_room_code_v1';
  const MEMBER_KEY = 'mindflux_together_member_v1';
  const CHANNEL_NAME = 'mindflux_together_sync_v1';

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function secureRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const bytes = new Uint8Array(8);
    if (global.crypto && global.crypto.getRandomValues) {
      global.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < 8; i += 1) bytes[i] = Math.floor(Math.random() * 256);
    }
    const part = Array.from(bytes, (b) => chars[b % chars.length]).join('');
    return `FLUX-${part.slice(0, 4)}-${part.slice(4, 8)}`;
  }

  function sanitizeRoomCode(raw) {
    return String(raw || '').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 24);
  }

  function loadMember() {
    try {
      const m = JSON.parse(localStorage.getItem(MEMBER_KEY) || '{}');
      return {
        name: String(m.name || 'You').trim().slice(0, 24) || 'You',
        avatar: String(m.avatar || '🦊'),
      };
    } catch (_) {
      return { name: 'You', avatar: '🦊' };
    }
  }

  function saveMember(m) {
    localStorage.setItem(MEMBER_KEY, JSON.stringify(m));
  }

  function createEmptyRoom(code, host) {
    return {
      code,
      title: `Shared Study Desk (${code})`,
      updatedAt: Date.now(),
      members: [{ name: host.name, avatar: host.avatar, joinedAt: Date.now() }],
      stickies: [
        {
          id: `ts_${Date.now()}`,
          text: 'Drop ideas, edit together, vote 👍, or hit FLUX TOGETHER!',
          author: host.name,
          authorAvatar: host.avatar,
          assignee: host.name,
          votes: 1,
          voters: [host.name],
          done: false,
          comments: [],
          createdAt: Date.now(),
        },
      ],
      dumps: [],
      combinedPlan: null,
    };
  }

  function loadRoom(code, host) {
    try {
      const raw = localStorage.getItem(ROOM_STORAGE_PREFIX + code);
      if (!raw) {
        const fresh = createEmptyRoom(code, host);
        localStorage.setItem(ROOM_STORAGE_PREFIX + code, JSON.stringify(fresh));
        return fresh;
      }
      return JSON.parse(raw);
    } catch (_) {
      return createEmptyRoom(code, host);
    }
  }

  function initTogetherModule() {
    const modal = document.getElementById('togetherModal');
    const openBtns = document.querySelectorAll('[data-open-ecosystem="together"]');
    const closeBtn = document.getElementById('closeTogetherBtn');
    const memberNameInput = document.getElementById('togetherMemberInput');
    const roomCodeBadge = document.getElementById('togetherRoomBadge');
    const joinInput = document.getElementById('togetherJoinInput');
    const joinBtn = document.getElementById('togetherJoinBtn');
    const newRoomBtn = document.getElementById('togetherNewRoomBtn');
    const copyInviteBtn = document.getElementById('togetherCopyInviteBtn');
    const membersStrip = document.getElementById('togetherMembersStrip');
    const progressText = document.getElementById('togetherProgressText');
    const progressFill = document.getElementById('togetherProgressFill');
    const noteForm = document.getElementById('togetherAddForm');
    const noteInput = document.getElementById('togetherNoteInput');
    const assignInput = document.getElementById('togetherAssignInput');
    const stickiesEl = document.getElementById('togetherStickiesGrid');
    const fluxTogetherBtn = document.getElementById('fluxTogetherActionBtn');
    const planOutputEl = document.getElementById('togetherCombinedOutput');
    const navBadge = document.getElementById('togetherNavCount');

    if (!modal || !stickiesEl || !noteForm) return null;

    let member = loadMember();
    if (memberNameInput) memberNameInput.value = member.name;

    // Check URL `?room=` invitation first
    const params = new URLSearchParams(global.location.search || '');
    const inviteRoom = sanitizeRoomCode(params.get('room'));
    let roomCode = inviteRoom || sanitizeRoomCode(localStorage.getItem(ACTIVE_ROOM_KEY)) || secureRoomCode();
    localStorage.setItem(ACTIVE_ROOM_KEY, roomCode);
    let room = loadRoom(roomCode, member);

    const bc = typeof global.BroadcastChannel === 'function' ? new global.BroadcastChannel(CHANNEL_NAME) : null;
    let pollTimer = null;

    function ensureMemberRegistered() {
      if (!Array.isArray(room.members)) room.members = [];
      if (!room.members.some((m) => m.name.toLowerCase() === member.name.toLowerCase())) {
        room.members.push({ name: member.name, avatar: member.avatar, joinedAt: Date.now() });
      }
    }

    async function persistAndBroadcast() {
      room.updatedAt = Date.now();
      ensureMemberRegistered();
      localStorage.setItem(ROOM_STORAGE_PREFIX + roomCode, JSON.stringify(room));
      localStorage.setItem(ACTIVE_ROOM_KEY, roomCode);
      if (bc) {
        try { bc.postMessage({ type: 'room_update', roomCode, room }); } catch (_) {}
      }
      if (global.MindfluxCloud) {
        global.MindfluxCloud.firebaseRoomPut(roomCode, room);
      }
      updateNavBadge();
    }

    function updateNavBadge() {
      if (navBadge) {
        const count = (room.stickies || []).length;
        navBadge.textContent = count > 0 ? `${count} LIVE` : 'SYNC';
      }
    }

    function renderCombinedPlan() {
      if (!planOutputEl) return;
      const plan = room.combinedPlan;
      if (!plan) {
        planOutputEl.classList.add('hidden');
        planOutputEl.innerHTML = '';
        return;
      }
      planOutputEl.classList.remove('hidden');
      planOutputEl.innerHTML = `
        <div class="together-plan-card">
          <div class="eco-item-top">
            <strong>🤝 FLUX TOGETHER — TEAM SYNTHESIS</strong>
            <button type="button" class="btn btn-lime btn-xs" id="togetherLoadMainBtn">⚡ Load Into Main Mindmap &amp; Board</button>
          </div>
          <p class="eco-item-sub">${escapeHtml(plan.summary)}</p>
          <div class="together-plan-cols">
            <div>
              <strong>📋 Actionable Team Plan</strong>
              <ul class="together-plan-list">
                ${plan.steps.map((st) => `<li>${escapeHtml(st)}</li>`).join('')}
              </ul>
            </div>
            <div>
              <strong>🕸️ Shared Mindmap Branches</strong>
              <div class="together-branch-pills">
                ${plan.branches.map((b) => `<span class="badge-brutal">${escapeHtml(b)}</span>`).join('')}
              </div>
            </div>
          </div>
        </div>
      `;
      document.getElementById('togetherLoadMainBtn')?.addEventListener('click', () => {
        if (global.MindfluxAppBridge) {
          global.MindfluxAppBridge.fluxText(plan.rawCombined);
          global.MindfluxAppBridge.setView('mindmap');
          closeModal();
        }
      });
    }

    function renderRoom() {
      ensureMemberRegistered();
      if (roomCodeBadge) roomCodeBadge.textContent = roomCode;
      if (membersStrip) {
        membersStrip.innerHTML = room.members
          .map((m) => `<span class="together-member-pill">${escapeHtml(m.avatar)} ${escapeHtml(m.name)}</span>`)
          .join('');
      }

      const items = room.stickies || [];
      const doneCount = items.filter((i) => i.done).length;
      const pct = items.length ? Math.round((doneCount / items.length) * 100) : 0;
      if (progressText) progressText.textContent = `${doneCount}/${items.length} team items complete (${pct}%)`;
      if (progressFill) progressFill.style.width = `${pct}%`;

      stickiesEl.innerHTML = items.map((item) => {
        const voted = (item.voters || []).includes(member.name);
        const comments = item.comments || [];
        return `
          <article class="eco-item-card together-sticky ${item.done ? 'done' : ''}" data-tid="${item.id}">
            <div class="eco-item-top">
              <span class="together-author-tag">${escapeHtml(item.authorAvatar || '👤')} ${escapeHtml(item.author)} ${item.assignee ? `→ 🎯 ${escapeHtml(item.assignee)}` : ''}</span>
              <div style="display:flex; gap:4px;">
                <button type="button" class="mini-btn ${item.done ? 'active' : ''}" data-tdone="${item.id}" title="Toggle complete">${item.done ? '✓ DONE' : '○ TODO'}</button>
                <button type="button" class="mini-btn" data-tedit="${item.id}" title="Edit sticky">✎</button>
                <button type="button" class="mini-btn mini-btn-danger" data-tdel="${item.id}" title="Remove">✕</button>
              </div>
            </div>
            <p class="together-sticky-text">${escapeHtml(item.text)}</p>
            <div class="together-sticky-foot">
              <button type="button" class="mini-btn ${voted ? 'active' : ''}" data-tvote="${item.id}">👍 ${item.votes || 0}</button>
              <button type="button" class="mini-btn" data-tcomment="${item.id}">💬 ${comments.length}</button>
            </div>
            ${comments.length ? `<div class="together-comments">${comments.map((c) => `<div><strong>${escapeHtml(c.author)}:</strong> ${escapeHtml(c.text)}</div>`).join('')}</div>` : ''}
          </article>
        `;
      }).join('');

      stickiesEl.querySelectorAll('[data-tdone]').forEach((b) => {
        b.addEventListener('click', () => {
          const it = room.stickies.find((s) => s.id === b.dataset.tdone);
          if (!it) return;
          it.done = !it.done;
          if (it.done && global.MindfluxAppBridge) {
            global.MindfluxAppBridge.awardXp(8, `Team task completed: ${it.text}`);
          }
          persistAndBroadcast();
          renderRoom();
        });
      });

      stickiesEl.querySelectorAll('[data-tvote]').forEach((b) => {
        b.addEventListener('click', () => {
          const it = room.stickies.find((s) => s.id === b.dataset.tvote);
          if (!it) return;
          it.voters = it.voters || [];
          const idx = it.voters.indexOf(member.name);
          if (idx >= 0) {
            it.voters.splice(idx, 1);
          } else {
            it.voters.push(member.name);
          }
          it.votes = it.voters.length;
          persistAndBroadcast();
          renderRoom();
        });
      });

      stickiesEl.querySelectorAll('[data-tedit]').forEach((b) => {
        b.addEventListener('click', () => {
          const it = room.stickies.find((s) => s.id === b.dataset.tedit);
          if (!it) return;
          const next = global.prompt('Edit collaborative sticky note:', it.text);
          if (next && next.trim()) {
            it.text = next.trim();
            persistAndBroadcast();
            renderRoom();
          }
        });
      });

      stickiesEl.querySelectorAll('[data-tcomment]').forEach((b) => {
        b.addEventListener('click', () => {
          const it = room.stickies.find((s) => s.id === b.dataset.tcomment);
          if (!it) return;
          const reply = global.prompt(`Add comment as ${member.name}:`);
          if (reply && reply.trim()) {
            it.comments = it.comments || [];
            it.comments.push({ author: member.name, text: reply.trim(), at: Date.now() });
            persistAndBroadcast();
            renderRoom();
          }
        });
      });

      stickiesEl.querySelectorAll('[data-tdel]').forEach((b) => {
        b.addEventListener('click', () => {
          room.stickies = room.stickies.filter((s) => s.id !== b.dataset.tdel);
          persistAndBroadcast();
          renderRoom();
        });
      });

      renderCombinedPlan();
      updateNavBadge();
    }

    function runFluxTogetherSynthesis() {
      const items = room.stickies || [];
      if (!items.length) return;
      const combinedLines = items.map((s) => `${s.text} (@${s.author})`).join('\n');
      const engine = global.MindfluxEngine;
      const synth = engine ? engine.synthesize(combinedLines) : { actions: [], keywords: [] };

      const steps = items
        .slice()
        .sort((a, b) => (b.votes || 0) - (a.votes || 0))
        .map((it, idx) => `${idx + 1}. ${it.text} — by ${it.author}${it.assignee ? ` (Assigned: ${it.assignee})` : ''} [👍 ${it.votes || 0}]`);

      const branches = (synth.actions || []).slice(0, 5).map((a) => `${a.emoji} ${a.title}`);
      room.combinedPlan = {
        summary: `Combined ${items.length} contributions from ${room.members.length} collaborator(s) while keeping each member's credit intact.`,
        steps,
        branches: branches.length ? branches : items.slice(0, 4).map((i) => i.text.slice(0, 28)),
        rawCombined: items.map((s) => `${s.text} [by ${s.author}]`).join('\n'),
        createdAt: Date.now(),
      };

      persistAndBroadcast();
      renderCombinedPlan();
      if (global.MindfluxAudio) global.MindfluxAudio.playVictory();
      if (global.MindfluxAppBridge) {
        global.MindfluxAppBridge.awardXp(20, `Flux Together synthesis in ${roomCode}`);
        global.MindfluxAppBridge.recordActivity('together_fluxed', roomCode);
      }
    }

    function switchToRoom(code) {
      const clean = sanitizeRoomCode(code);
      if (!clean) return;
      roomCode = clean;
      room = loadRoom(roomCode, member);
      persistAndBroadcast();
      renderRoom();
    }

    if (bc) {
      bc.addEventListener('message', (ev) => {
        const msg = ev.data;
        if (msg && msg.type === 'room_update' && msg.roomCode === roomCode && msg.room) {
          room = msg.room;
          localStorage.setItem(ROOM_STORAGE_PREFIX + roomCode, JSON.stringify(room));
          if (!modal.classList.contains('hidden')) renderRoom();
          else updateNavBadge();
        }
      });
    }

    // Cross-tab fallback via storage event
    global.addEventListener('storage', (ev) => {
      if (ev.key === ROOM_STORAGE_PREFIX + roomCode && ev.newValue) {
        try {
          room = JSON.parse(ev.newValue);
          if (!modal.classList.contains('hidden')) renderRoom();
          else updateNavBadge();
        } catch (_) {}
      }
    });

    if (memberNameInput) {
      memberNameInput.addEventListener('change', () => {
        const next = memberNameInput.value.trim().slice(0, 24) || 'You';
        member.name = next;
        saveMember(member);
        ensureMemberRegistered();
        persistAndBroadcast();
        renderRoom();
      });
    }

    noteForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = noteInput?.value.trim() || '';
      if (!text) return;
      room.stickies.unshift({
        id: `ts_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        text,
        author: member.name,
        authorAvatar: member.avatar,
        assignee: assignInput?.value.trim() || '',
        votes: 1,
        voters: [member.name],
        done: false,
        comments: [],
        createdAt: Date.now(),
      });
      if (noteInput) noteInput.value = '';
      if (assignInput) assignInput.value = '';
      if (global.MindfluxAudio) global.MindfluxAudio.playPop();
      if (global.MindfluxAppBridge) {
        global.MindfluxAppBridge.awardXp(8, `Added team sticky in ${roomCode}`);
        global.MindfluxAppBridge.recordActivity('together_note', text);
      }
      persistAndBroadcast();
      renderRoom();
    });

    joinBtn?.addEventListener('click', () => {
      const target = joinInput?.value.trim();
      if (target) switchToRoom(target);
    });

    newRoomBtn?.addEventListener('click', () => {
      switchToRoom(secureRoomCode());
    });

    copyInviteBtn?.addEventListener('click', () => {
      const base = `${global.location.origin}${global.location.pathname}`;
      const inviteUrl = `${base}?room=${encodeURIComponent(roomCode)}`;
      if (global.MindfluxAppBridge) {
        global.MindfluxAppBridge.copyText(inviteUrl, `🔗 Copied team invite link for ${roomCode}!`);
      }
    });

    fluxTogetherBtn?.addEventListener('click', runFluxTogetherSynthesis);

    async function pollFirebaseIfConfigured() {
      if (!global.MindfluxCloud) return;
      const cfg = global.MindfluxCloud.getCloudConfig();
      if (!cfg.firebaseDbUrl) return;
      const remote = await global.MindfluxCloud.firebaseRoomGet(roomCode);
      if (remote && remote.updatedAt && remote.updatedAt > (room.updatedAt || 0)) {
        room = remote;
        localStorage.setItem(ROOM_STORAGE_PREFIX + roomCode, JSON.stringify(room));
        renderRoom();
      }
    }

    function openModal() {
      renderRoom();
      modal.classList.remove('hidden');
      if (global.MindfluxAudio) global.MindfluxAudio.playClick();
      pollFirebaseIfConfigured();
      if (pollTimer) clearInterval(pollTimer);
      pollTimer = setInterval(pollFirebaseIfConfigured, 4000);
    }

    function closeModal() {
      modal.classList.add('hidden');
      if (pollTimer) {
        clearInterval(pollTimer);
        pollTimer = null;
      }
    }

    openBtns.forEach((b) => b.addEventListener('click', openModal));
    closeBtn?.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

    updateNavBadge();
    if (inviteRoom) {
      setTimeout(() => openModal(), 350);
    }

    return {
      openModal,
      closeModal,
      getStats: () => ({
        roomCode,
        membersCount: (room.members || []).length,
        stickiesCount: (room.stickies || []).length,
      }),
    };
  }

  global.MindfluxTogether = { init: initTogetherModule };
})(window);
