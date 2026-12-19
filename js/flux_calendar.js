/**
 * MINDFLUX CALENDAR & TODAY / THIS WEEK SCHEDULE ORGANIZER
 * - Organizes Sticky Notes, Big Notes, Hero Board Missions & Reminders across dates
 * - Clearly differentiates every card by Category Pastel + Bold Accent + Importance Level
 * - Powers both the compact Today / This Week panel beside the Playground and the full interactive Calendar tab
 * - Purely built into MindFlux (zero Google Calendar or Apple Calendar integrations)
 */
(function (global) {
  'use strict';

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function dateKeyFromDate(d) {
    const dt = d instanceof Date ? d : new Date(d);
    if (Number.isNaN(dt.getTime())) return todayKey();
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function todayKey() {
    return dateKeyFromDate(new Date());
  }

  function addDaysKey(baseKey, offsetDays) {
    const [y, m, d] = (baseKey || todayKey()).split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    dt.setDate(dt.getDate() + offsetDays);
    return dateKeyFromDate(dt);
  }

  function formatPrettyDate(key) {
    const [y, m, d] = (key || todayKey()).split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    const tk = todayKey();
    if (key === tk) return '☀️ Today';
    if (key === addDaysKey(tk, 1)) return '🌅 Tomorrow';
    return dt.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  }

  function importanceMeta(imp) {
    if (imp === 'high') return { label: '🔥 HIGH', color: '#DC2626', bg: '#FEE2E2', rank: 3 };
    if (imp === 'medium') return { label: '🎯 MEDIUM', color: '#2563EB', bg: '#DBEAFE', rank: 2 };
    return { label: '📌 STICKY', color: '#059669', bg: '#D1FAE5', rank: 1 };
  }

  function initCalendarModule(adapter) {
    const modal = document.getElementById('calendarModal');
    const openBtns = document.querySelectorAll('[data-open-ecosystem="calendar"]');
    const closeBtn = document.getElementById('closeCalendarBtn');
    const navCountEl = document.getElementById('calendarNavCount');
    const monthLabelEl = document.getElementById('calMonthLabel');
    const gridEl = document.getElementById('calMonthGrid');
    const dayInspectorEl = document.getElementById('calDayInspector');
    const prevMonthBtn = document.getElementById('calPrevMonthBtn');
    const nextMonthBtn = document.getElementById('calNextMonthBtn');
    const todayMonthBtn = document.getElementById('calTodayBtn');
    const autoScheduleBtn = document.getElementById('calAutoScheduleBtn');
    const agendaListEl = document.getElementById('todayWeekList');
    const agendaTitleEl = document.getElementById('todayWeekSummary');
    const agendaModeBtns = document.querySelectorAll('[data-agenda-mode]');
    const agendaCalBtn = document.getElementById('openFullCalendarBtn');
    const agendaAutoPlanBtn = document.getElementById('agendaAutoPlanBtn');

    let viewYear = new Date().getFullYear();
    let viewMonth = new Date().getMonth(); // 0..11
    let selectedDateKey = todayKey();
    let agendaMode = 'today'; // 'today' | 'week'
    let filterImp = 'ALL';

    function getItems() {
      return adapter ? adapter.collectWorkItems() : [];
    }

    function autoScheduleAll() {
      if (!adapter) return 0;
      const changed = adapter.autoScheduleAllWork(todayKey(), addDaysKey);
      renderAll();
      return changed;
    }

    function renderCompactAgenda() {
      if (!agendaListEl) return;
      const all = getItems();
      const tk = todayKey();
      const weekEnd = addDaysKey(tk, 6);

      const list = all.filter((it) => {
        const d = it.dateKey || tk;
        if (agendaMode === 'today') return d === tk;
        return d >= tk && d <= weekEnd;
      }).sort((a, b) => Number(a.done) - Number(b.done) || importanceMeta(b.importance).rank - importanceMeta(a.importance).rank || (a.dateKey || '').localeCompare(b.dateKey || ''));

      const openCount = list.filter((x) => !x.done).length;
      if (agendaTitleEl) {
        agendaTitleEl.textContent = agendaMode === 'today'
          ? `☀️ ${openCount} open for Today`
          : `🗓️ ${openCount} across Next 7 Days`;
      }

      if (!list.length) {
        agendaListEl.innerHTML = `
          <div class="agenda-empty-fun">
            <div style="font-size:1.7rem;">🌈</div>
            <strong>${agendaMode === 'today' ? 'Today’s schedule is open!' : 'Week schedule is clear!'}</strong>
            <span>Tap <strong>✨ AUTO-PLAN</strong> or add stickies/missions to fill your schedule.</span>
          </div>
        `;
        return;
      }

      agendaListEl.innerHTML = list.slice(0, 7).map((it) => {
        const imp = importanceMeta(it.importance);
        return `
          <article class="agenda-task-row ${it.done ? 'is-done' : ''}" style="background:${escapeHtml(it.bgHex)}; border-left:6px solid ${escapeHtml(it.accentHex)};">
            <button type="button" class="mini-btn agenda-check" data-sched-toggle="${escapeHtml(it.kind)}:${escapeHtml(it.id)}" title="Toggle complete">${it.done ? '✓' : '○'}</button>
            <div class="agenda-task-main">
              <div class="agenda-task-title">${escapeHtml(it.emoji)} ${escapeHtml(it.title)}</div>
              <div class="agenda-task-meta">
                <span class="agenda-imp-pill" style="background:${imp.bg}; color:${imp.color}; border-color:${imp.color};">${imp.label}</span>
                <span class="agenda-cat-pill" style="border-color:${escapeHtml(it.accentHex)};">${escapeHtml(it.catLabel)}</span>
                <span class="agenda-date-chip">${escapeHtml(formatPrettyDate(it.dateKey))}</span>
              </div>
            </div>
            <button type="button" class="mini-btn" data-sched-nextday="${escapeHtml(it.kind)}:${escapeHtml(it.id)}" title="Move to next day">➡️ +1d</button>
          </article>
        `;
      }).join('');

      agendaListEl.querySelectorAll('[data-sched-toggle]').forEach((b) => {
        b.addEventListener('click', () => {
          const [kind, id] = b.dataset.schedToggle.split(':');
          adapter.toggleItemDone(kind, id);
          renderAll();
        });
      });

      agendaListEl.querySelectorAll('[data-sched-nextday]').forEach((b) => {
        b.addEventListener('click', () => {
          const [kind, id] = b.dataset.schedNextday.split(':');
          const curItem = all.find((x) => x.kind === kind && x.id === id);
          const nextKey = addDaysKey(curItem?.dateKey || tk, 1);
          adapter.setItemSchedule(kind, id, nextKey, curItem?.importance);
          renderAll();
        });
      });
    }

    function renderDayInspector(items) {
      if (!dayInspectorEl) return;
      const dayItems = items
        .filter((it) => it.dateKey === selectedDateKey)
        .filter((it) => filterImp === 'ALL' || it.importance === filterImp)
        .sort((a, b) => Number(a.done) - Number(b.done) || importanceMeta(b.importance).rank - importanceMeta(a.importance).rank);

      const dtLabel = formatPrettyDate(selectedDateKey);
      dayInspectorEl.innerHTML = `
        <div class="cal-inspector-head">
          <div>
            <span class="step-stamp">DAY PLANNER</span>
            <h3>${escapeHtml(dtLabel)} (${escapeHtml(selectedDateKey)})</h3>
          </div>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button type="button" class="mini-btn ${filterImp === 'ALL' ? 'active' : ''}" data-cal-imp="ALL">All</button>
            <button type="button" class="mini-btn ${filterImp === 'high' ? 'active' : ''}" data-cal-imp="high">🔥 High</button>
            <button type="button" class="mini-btn ${filterImp === 'medium' ? 'active' : ''}" data-cal-imp="medium">🎯 Med</button>
            <button type="button" class="mini-btn ${filterImp === 'low' ? 'active' : ''}" data-cal-imp="low">📌 Sticky</button>
          </div>
        </div>

        <form id="calQuickAddForm" class="cal-quick-add">
          <input id="calQuickAddInput" class="ask-prompt-input" type="text" placeholder="Add new sticky or big goal directly to ${escapeHtml(dtLabel)}..." required />
          <select id="calQuickCatSelect" class="select-brutal">
            <option value="BUILD">🏫 School &amp; Study</option>
            <option value="CONTENT">🎨 Games &amp; Crafts</option>
            <option value="PEOPLE">🤝 Friends &amp; Sports</option>
            <option value="MONEY">🐶 Pets &amp; Chores</option>
            <option value="LIFE">🧃 Snacks &amp; Breaks</option>
            <option value="IDEA">🌟 Wild Ideas</option>
          </select>
          <select id="calQuickImpSelect" class="select-brutal">
            <option value="high">🔥 High (Big Note)</option>
            <option value="medium" selected>🎯 Medium</option>
            <option value="low">📌 Small Sticky</option>
          </select>
          <button type="submit" class="btn btn-lime btn-xs">+ ADD TO DAY</button>
        </form>

        <div class="cal-day-cards">
          ${dayItems.length ? dayItems.map((it) => {
            const imp = importanceMeta(it.importance);
            return `
              <article class="cal-day-card ${it.done ? 'is-done' : ''}" style="background:${escapeHtml(it.bgHex)}; border-left:7px solid ${escapeHtml(it.accentHex)};">
                <div class="cal-day-card-top">
                  <span class="agenda-imp-pill" style="background:${imp.bg}; color:${imp.color}; border-color:${imp.color};">${imp.label}</span>
                  <span class="agenda-cat-pill" style="border-color:${escapeHtml(it.accentHex)};">${escapeHtml(it.catLabel)}</span>
                  <span class="mono-meta">${escapeHtml(it.kind.toUpperCase())}</span>
                </div>
                <div class="cal-day-card-body">
                  <button type="button" class="mini-btn" data-cal-toggle="${escapeHtml(it.kind)}:${escapeHtml(it.id)}">${it.done ? '✓' : '○'}</button>
                  <strong>${escapeHtml(it.emoji)} ${escapeHtml(it.title)}</strong>
                </div>
                <div class="cal-day-card-controls">
                  <label class="mono-meta" style="font-size:0.7rem;">Move:
                    <input type="date" class="cal-inline-date" value="${escapeHtml(it.dateKey)}" data-cal-move="${escapeHtml(it.kind)}:${escapeHtml(it.id)}" />
                  </label>
                  <button type="button" class="mini-btn" data-cal-boost="${escapeHtml(it.kind)}:${escapeHtml(it.id)}">⬆ Priority</button>
                </div>
              </article>
            `;
          }).join('') : '<div class="empty-mini">🌟 Nothing scheduled on this day yet — add a task above or click ✨ Auto-Schedule All!</div>'}
        </div>
      `;

      dayInspectorEl.querySelectorAll('[data-cal-imp]').forEach((b) => {
        b.addEventListener('click', () => {
          filterImp = b.dataset.calImp;
          renderFullCalendar();
        });
      });

      document.getElementById('calQuickAddForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = document.getElementById('calQuickAddInput')?.value.trim();
        const cat = document.getElementById('calQuickCatSelect')?.value || 'BUILD';
        const imp = document.getElementById('calQuickImpSelect')?.value || 'medium';
        if (!title) return;
        adapter.createScheduledNote({ title, categoryId: cat, importance: imp, dateKey: selectedDateKey });
        renderAll();
      });

      dayInspectorEl.querySelectorAll('[data-cal-toggle]').forEach((b) => {
        b.addEventListener('click', () => {
          const [kind, id] = b.dataset.calToggle.split(':');
          adapter.toggleItemDone(kind, id);
          renderAll();
        });
      });

      dayInspectorEl.querySelectorAll('[data-cal-move]').forEach((inp) => {
        inp.addEventListener('change', () => {
          const [kind, id] = inp.dataset.calMove.split(':');
          if (inp.value) {
            adapter.setItemSchedule(kind, id, inp.value, null);
            selectedDateKey = inp.value;
            renderAll();
          }
        });
      });

      dayInspectorEl.querySelectorAll('[data-cal-boost]').forEach((b) => {
        b.addEventListener('click', () => {
          const [kind, id] = b.dataset.calBoost.split(':');
          const cur = items.find((x) => x.kind === kind && x.id === id);
          const nextImp = cur?.importance === 'low' ? 'medium' : (cur?.importance === 'medium' ? 'high' : 'low');
          adapter.setItemSchedule(kind, id, cur?.dateKey || selectedDateKey, nextImp);
          renderAll();
        });
      });
    }

    function renderFullCalendar() {
      if (!gridEl || !monthLabelEl) return;
      const items = getItems();
      const firstOfMonth = new Date(viewYear, viewMonth, 1);
      const startWeekday = firstOfMonth.getDay(); // 0=Sun..6=Sat
      const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
      const tk = todayKey();

      monthLabelEl.textContent = firstOfMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

      const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      let html = weekdays.map((w) => `<div class="cal-weekday">${w}</div>`).join('');

      for (let blank = 0; blank < startWeekday; blank += 1) {
        html += '<div class="cal-day-cell is-blank"></div>';
      }

      for (let d = 1; d <= daysInMonth; d += 1) {
        const key = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const dayItems = items
          .filter((it) => it.dateKey === key)
          .sort((a, b) => importanceMeta(b.importance).rank - importanceMeta(a.importance).rank);
        const topEmoji = dayItems[0]?.emoji || '';
        const isToday = key === tk;
        const isSelected = key === selectedDateKey;

        html += `
          <button type="button" class="cal-day-cell ${isToday ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''}" data-cal-day="${key}">
            <div class="cal-cell-head">
              <span class="cal-cell-num">${d}</span>
              <span class="cal-cell-emoji">${topEmoji ? escapeHtml(topEmoji) : (isToday ? '☀️' : '')}</span>
            </div>
            <div class="cal-cell-pills">
              ${dayItems.slice(0, 3).map((it) => `
                <span class="cal-mini-chip ${it.done ? 'is-done' : ''}" style="background:${escapeHtml(it.bgHex)}; border-left:4px solid ${escapeHtml(it.accentHex)};">
                  ${it.importance === 'high' ? '🔥' : (it.importance === 'medium' ? '🎯' : '📌')} ${escapeHtml(it.title.slice(0, 14))}
                </span>
              `).join('')}
              ${dayItems.length > 3 ? `<span class="cal-more-tag">+${dayItems.length - 3} more</span>` : ''}
            </div>
          </button>
        `;
      }

      gridEl.innerHTML = html;
      gridEl.querySelectorAll('[data-cal-day]').forEach((cell) => {
        cell.addEventListener('click', () => {
          selectedDateKey = cell.dataset.calDay;
          renderFullCalendar();
        });
      });

      renderDayInspector(items);
    }

    function renderAll() {
      const items = getItems();
      if (navCountEl) navCountEl.textContent = String(items.length);
      renderCompactAgenda();
      renderFullCalendar();
    }

    function openModal() {
      renderAll();
      if (modal) modal.classList.remove('hidden');
      if (global.MindfluxAudio) global.MindfluxAudio.playClick();
    }

    function closeModal() {
      if (modal) modal.classList.add('hidden');
    }

    agendaModeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        agendaMode = btn.dataset.agendaMode || 'today';
        agendaModeBtns.forEach((b) => b.classList.toggle('active', b === btn));
        renderCompactAgenda();
      });
    });

    openBtns.forEach((btn) => btn.addEventListener('click', openModal));
    agendaCalBtn?.addEventListener('click', openModal);
    closeBtn?.addEventListener('click', closeModal);
    modal?.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

    agendaAutoPlanBtn?.addEventListener('click', () => {
      const n = autoScheduleAll();
      if (global.MindfluxAudio) global.MindfluxAudio.playVictory();
      if (global.MindfluxAppBridge) global.MindfluxAppBridge.showToast(`✨ Scheduled ${n} project & work item(s) across upcoming dates!`);
    });

    autoScheduleBtn?.addEventListener('click', () => {
      const n = autoScheduleAll();
      if (global.MindfluxAudio) global.MindfluxAudio.playVictory();
      if (global.MindfluxAppBridge) global.MindfluxAppBridge.showToast(`✨ Auto-scheduled ${n} item(s) cleanly across the calendar!`);
    });

    prevMonthBtn?.addEventListener('click', () => {
      viewMonth -= 1;
      if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
      renderFullCalendar();
    });

    nextMonthBtn?.addEventListener('click', () => {
      viewMonth += 1;
      if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
      renderFullCalendar();
    });

    todayMonthBtn?.addEventListener('click', () => {
      const now = new Date();
      viewYear = now.getFullYear();
      viewMonth = now.getMonth();
      selectedDateKey = todayKey();
      renderFullCalendar();
    });

    renderAll();

    return {
      renderAll,
      openModal,
      closeModal,
      autoScheduleAll,
      selectDate: (k) => { selectedDateKey = k; renderFullCalendar(); },
    };
  }

  global.MindfluxCalendar = { init: initCalendarModule, todayKey, addDaysKey, formatPrettyDate };
})(window);
