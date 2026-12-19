(function () {
  'use strict';

  const STORAGE_KEY = 'mindflux_studio_v4';
  const SPRINT_SECONDS = 15 * 60;

  const Engine = window.MindfluxEngine;
  const AudioFX = window.MindfluxAudio;

  const FONT_OPTIONS = [
    { id: 'fredoka', label: '🎈 Rounded Studio' },
    { id: 'space', label: '🚀 Explorer Bold' },
    { id: 'mono', label: '🤖 Robot Code' },
    { id: 'clean', label: '✨ Super Clean' },
  ];

  const BG_OPTIONS = [
    { id: 'glacier', label: '🧊 Sky Blue Room', swatch: '#dff0ff' },
    { id: 'lilac', label: '🦄 Unicorn Cloud', swatch: '#ede8fe' },
    { id: 'mint-matcha', label: '🦖 Dino Mint', swatch: '#e0f9ed' },
    { id: 'cream', label: '🍯 Sunny Butter', swatch: '#fbf4e4' },
    { id: 'rose-frost', label: '🍓 Berry Pink', swatch: '#fdeaf2' },
    { id: 'midnight', label: '🌌 Space Night', swatch: '#131620' },
  ];

  const TABLE_OPTIONS = [
    { id: 'warm-oak', label: '🪵 Maple Treehouse', swatch: '#e8cfa9' },
    { id: 'glacier-glass', label: '🧊 Ice Cream Desk', swatch: '#d6ecfe' },
    { id: 'frost-matte', label: '☁️ Cloud White', swatch: '#f7f9fc' },
    { id: 'sage-studio', label: '🌿 Meadow Green', swatch: '#cde7da' },
    { id: 'obsidian', label: '🚀 Space Slate', swatch: '#262b38' },
  ];

  const BOARD_OPTIONS = [
    { id: 'whiteboard', label: '⬜ Classroom Whiteboard', swatch: '#fcfeff' },
    { id: 'chalkboard', label: '🟩 School Chalkboard', swatch: '#1c3a2d' },
    { id: 'obsidian-board', label: '🌌 Galaxy Neon Board', swatch: '#161b26' },
    { id: 'cork-board', label: '🟫 Cork Pinboard', swatch: '#d9b07d' },
    { id: 'frost-board', label: '🧊 Frost Crystal', swatch: '#e4f2fe' },
  ];

  const AMBIENT_TRACKS = [
    { id: 'off', icon: '🔇', label: 'Off (Quiet)', desc: 'Pause background audio' },
    { id: 'lofi', icon: '☕', label: 'Lofi Chords', desc: 'Dreamy synth & vinyl' },
    { id: 'fire', icon: '🔥', label: 'Fire Noise', desc: 'Warm crackling campfire' },
    { id: 'white', icon: '🌫️', label: 'White Noise', desc: 'Crisp smooth focus wash' },
    { id: 'pink', icon: '🌸', label: 'Relaxing Noise', desc: 'Soft warm pink hush' },
    { id: 'rain', icon: '🌧️', label: 'Raindrops', desc: 'Cozy window rain' },
    { id: 'ocean', icon: '🏖️', label: 'Ocean Waves', desc: 'Gentle rolling tides' },
    { id: 'forest', icon: '🦜', label: 'Jungle Sounds', desc: 'Tropical birds & rainforest' },
  ];

  const SEASON_OPTIONS = [
    { id: 'auto', label: '🗓️ Auto Season' },
    { id: 'winter', label: '❄️ Snowflakes' },
    { id: 'spring', label: '🌸 Flower Petals' },
    { id: 'summer', label: '☀️ Sunny Sparkles' },
    { id: 'fall', label: '🍂 Autumn Leaves' },
    { id: 'off', label: '🚫 Off' },
  ];

  const SIP_QUIPS = [
    '🧃 Juice box power-up! Pick one fun mission and go!',
    '🧃 Slurp! Hydration +10 brainpower activated!',
    '🧃 Refreshing! Sticky notes are cheering for you!',
    '🧃 Cool break complete — ready to level up!',
  ];

  function defaultColorsMap() {
    const map = {};
    Object.entries(Engine.DEFAULT_CATEGORY_COLORS).forEach(([k, v]) => {
      map[k] = v.hex;
    });
    return map;
  }

  const MOODS = [
    { label: '⚡ MEGA ENERGY', tip: 'Zoom into one fast <5 minute mission right now!' },
    { label: '🦄 CHILL MODE', tip: 'Super calm — awesome vibe for drawing Mindmaps & stickies.' },
    { label: '☁️ DAYDREAMING', tip: 'Try 🧘 Meditate Mind or type 1 sentence & hit FLUX IT!' },
    { label: '🚀 SUPER FOCUSED', tip: 'Mission mode ON! Set a timer and earn XP!' },
  ];

  const state = {
    rawText: '',
    pressCount: 0,
    sips: 0,
    xp: 0,
    moodIdx: 0,
    flashcardIdx: 0,
    flashcardFlipped: false,
    soundEnabled: true,
    viewMode: 'board', // 'board' | 'canvas' | 'mindmap' | 'flowchart' | 'infographic'
    activeTheme: 'ALL',
    activeStampTool: 'NONE',
    settings: {
      font: 'fredoka',
      bg: 'glacier',
      table: 'warm-oak',
      board: 'whiteboard',
      season: 'auto',
      autoCorrect: true,
      ambientTrack: 'off',
      ambientVol: 45,
      categoryColors: defaultColorsMap(),
    },
    result: null,
    reminders: [],
    onboardingDone: false,
    onboardingStep: 0,
    expandedTextIds: new Set(),
    deskExpanded: false,
    boardExpanded: false,
    fluxSaveMode: 'board', // 'board' | 'sticky' | 'priority'
    deskSearch: '',
    deskFilter: 'ALL',
    stickies: [],
    deskPositions: {},
    zCounter: 10,
    activityLog: [],
    timer: {
      duration: SPRINT_SECONDS,
      remaining: SPRINT_SECONDS,
      running: false,
      intervalId: null,
    },
  };

  let capsuleApi = null;
  let vaultApi = null;
  let togetherApi = null;
  let replayApi = null;
  let snapApi = null;
  let calendarApi = null;
  let authHomeApi = null;

  function recordActivity(kind, label) {
    if (!Array.isArray(state.activityLog)) state.activityLog = [];
    state.activityLog.unshift({
      kind: String(kind || 'event'),
      label: String(label || '').slice(0, 80),
      at: Date.now(),
    });
    if (state.activityLog.length > 400) state.activityLog.length = 400;
  }

  const el = {
    seasonCanvas: document.getElementById('seasonCanvas'),
    inputSeasonCap: document.getElementById('inputSeasonCap'),
    dumpInput: document.getElementById('dumpInput'),
    pressBtn: document.getElementById('pressBtn'),
    pressConsole: document.querySelector('.press-console'),
    clearInputBtn: document.getElementById('clearInputBtn'),
    voiceBtn: document.getElementById('voiceBtn'),
    charMeta: document.getElementById('charMeta'),
    rankLabel: document.getElementById('rankLabel'),
    xpValue: document.getElementById('xpValue'),
    clarityValue: document.getElementById('clarityValue'),
    twistBtn: document.getElementById('twistBtn'),
    moodBtn: document.getElementById('moodBtn'),
    breatheBtn: document.getElementById('breatheBtn'),
    breatheModal: document.getElementById('breatheModal'),
    closeBreatheBtn: document.getElementById('closeBreatheBtn'),
    breatheOrb: document.getElementById('breatheOrb'),
    breatheIcon: document.getElementById('breatheIcon'),
    breatheLabel: document.getElementById('breatheLabel'),
    coffeeBtn: document.getElementById('coffeeBtn'),
    sipCount: document.getElementById('sipCount'),
    ambientBtn: document.getElementById('ambientBtn'),
    ambientModal: document.getElementById('ambientModal'),
    closeAmbientBtn: document.getElementById('closeAmbientBtn'),
    ambientOptionsGrid: document.getElementById('ambientOptionsGrid'),
    ambientVolumeSlider: document.getElementById('ambientVolumeSlider'),
    ambientVolumePct: document.getElementById('ambientVolumePct'),
    ambientNextBtn: document.getElementById('ambientNextBtn'),
    settingsBtn: document.getElementById('settingsBtn'),
    exportMdBtn: document.getElementById('exportMdBtn'),
    colorLegendStrip: document.getElementById('colorLegendStrip'),
    emptyState: document.getElementById('emptyState'),
    askPromptSection: document.getElementById('askPromptSection'),
    priorityCountBadge: document.getElementById('priorityCountBadge'),
    notesGroupSection: document.getElementById('notesGroupSection'),
    boardWorkspacePane: document.getElementById('boardWorkspacePane'),
    expandBoardBtn: document.getElementById('expandBoardBtn'),
    copyAllDeskBtn: document.getElementById('copyAllDeskBtn'),
    copySprintBtn: document.getElementById('copySprintBtn'),
    funSparkBtn: document.getElementById('funSparkBtn'),
    funSparkHeaderBtn: document.getElementById('funSparkHeaderBtn'),
    expandDeskBtn: document.getElementById('expandDeskBtn'),
    deskExpandedToolbar: document.getElementById('deskExpandedToolbar'),
    deskSearchInput: document.getElementById('deskSearchInput'),
    deskMiniTimerBtn: document.getElementById('deskMiniTimerBtn'),
    clearDoneDeskBtn: document.getElementById('clearDoneDeskBtn'),
    deskFilterRow: document.getElementById('deskFilterRow'),
    openTableSettingsBtn: document.getElementById('openTableSettingsBtn'),
    addSmallStickyBtn: document.getElementById('addSmallStickyBtn'),
    addBigNoteBtn: document.getElementById('addBigNoteBtn'),
    noteComposerForm: document.getElementById('noteComposerForm'),
    modeSmallStickyBtn: document.getElementById('modeSmallStickyBtn'),
    modeBigNoteBtn: document.getElementById('modeBigNoteBtn'),
    noteTitleInput: document.getElementById('noteTitleInput'),
    noteBodyInput: document.getElementById('noteBodyInput'),
    noteCategorySelect: document.getElementById('noteCategorySelect'),
    noteSubmitBtn: document.getElementById('noteSubmitBtn'),
    priorityStickiesList: document.getElementById('priorityStickiesList'),
    regularNotesList: document.getElementById('regularNotesList'),
    sprintSection: document.getElementById('sprintSection'),
    sprintBadge: document.getElementById('sprintBadge'),
    sprintTitle: document.getElementById('sprintTitle'),
    sprintReason: document.getElementById('sprintReason'),
    timerDisplay: document.getElementById('timerDisplay'),
    timerToggleBtn: document.getElementById('timerToggleBtn'),
    sprintDoneBtn: document.getElementById('sprintDoneBtn'),
    timerProgressBar: document.getElementById('timerProgressBar'),
    themeBar: document.getElementById('themeBar'),
    themePills: document.getElementById('themePills'),
    keywordChips: document.getElementById('keywordChips'),
    boardView: document.getElementById('boardView'),
    canvasView: document.getElementById('canvasView'),
    mindmapView: document.getElementById('mindmapView'),
    flowchartView: document.getElementById('flowchartView'),
    flashcardsView: document.getElementById('flashcardsView'),
    infographicView: document.getElementById('infographicView'),
    actionsList: document.getElementById('actionsList'),
    hooksList: document.getElementById('hooksList'),
    parkingList: document.getElementById('parkingList'),
    actionCount: document.getElementById('actionCount'),
    hookCount: document.getElementById('hookCount'),
    parkingCount: document.getElementById('parkingCount'),
    actionProgress: document.getElementById('actionProgress'),
    quickActionForm: document.getElementById('quickActionForm'),
    quickActionInput: document.getElementById('quickActionInput'),
    remixHooksBtn: document.getElementById('remixHooksBtn'),
    stickerDesk: document.getElementById('stickerDesk'),
    stampKit: document.getElementById('stampKit'),
    stickyCategorySelect: document.getElementById('stickyCategorySelect'),
    addStickyBtn: document.getElementById('addStickyBtn'),
    tidyCanvasBtn: document.getElementById('tidyCanvasBtn'),
    mindmapSurface: document.getElementById('mindmapSurface'),
    mindmapSvg: document.getElementById('mindmapSvg'),
    mindmapNodesLayer: document.getElementById('mindmapNodesLayer'),
    addMindNodeBtn: document.getElementById('addMindNodeBtn'),
    reorgMindmapBtn: document.getElementById('reorgMindmapBtn'),
    flowchartTrack: document.getElementById('flowchartTrack'),
    copyMermaidBtn: document.getElementById('copyMermaidBtn'),
    addFlowStepBtn: document.getElementById('addFlowStepBtn'),
    resetFlowBtn: document.getElementById('resetFlowBtn'),
    flashcardCounter: document.getElementById('flashcardCounter'),
    flashcardStage: document.getElementById('flashcardStage'),
    fcPrevBtn: document.getElementById('fcPrevBtn'),
    fcGotItBtn: document.getElementById('fcGotItBtn'),
    fcNextBtn: document.getElementById('fcNextBtn'),
    infographicPoster: document.getElementById('infographicPoster'),
    copyInfographicBtn: document.getElementById('copyInfographicBtn'),
    printInfographicBtn: document.getElementById('printInfographicBtn'),
    settingsModal: document.getElementById('settingsModal'),
    closeSettingsBtn: document.getElementById('closeSettingsBtn'),
    fontOptions: document.getElementById('fontOptions'),
    bgOptions: document.getElementById('bgOptions'),
    tableOptions: document.getElementById('tableOptions'),
    boardOptions: document.getElementById('boardOptions'),
    openBoardSettingsBtn: document.getElementById('openBoardSettingsBtn'),
    remindersCount: document.getElementById('remindersCount'),
    clearDoneRemindersBtn: document.getElementById('clearDoneRemindersBtn'),
    toggleReminderFormBtn: document.getElementById('toggleReminderFormBtn'),
    reminderComposerForm: document.getElementById('reminderComposerForm'),
    remTitleInput: document.getElementById('remTitleInput'),
    remNoteInput: document.getElementById('remNoteInput'),
    remDateTimeInput: document.getElementById('remDateTimeInput'),
    remindersList: document.getElementById('remindersList'),
    seasonOptions: document.getElementById('seasonOptions'),
    pastelPresetStrip: document.getElementById('pastelPresetStrip'),
    categoryColorEditor: document.getElementById('categoryColorEditor'),
    resetColorsBtn: document.getElementById('resetColorsBtn'),
    soundToggleBtn: document.getElementById('soundToggleBtn'),
    autoCorrectToggleBtn: document.getElementById('autoCorrectToggleBtn'),
    openGuideBtn: document.getElementById('openGuideBtn'),
    helpGuideBtn: document.getElementById('helpGuideBtn'),
    replayGuideBtn: document.getElementById('replayGuideBtn'),
    onboardingModal: document.getElementById('onboardingModal'),
    onboardBadge: document.getElementById('onboardBadge'),
    onboardEmoji: document.getElementById('onboardEmoji'),
    onboardTitle: document.getElementById('onboardTitle'),
    onboardSummary: document.getElementById('onboardSummary'),
    onboardDemoBox: document.getElementById('onboardDemoBox'),
    onboardPhaseBadge: document.getElementById('onboardPhaseBadge'),
    onboardRetypeBtn: document.getElementById('onboardRetypeBtn'),
    onboardTypedPreview: document.getElementById('onboardTypedPreview'),
    onboardPriorityChips: document.getElementById('onboardPriorityChips'),
    onboardHighlights: document.getElementById('onboardHighlights'),
    onboardAcYesBtn: document.getElementById('onboardAcYesBtn'),
    onboardAcNoBtn: document.getElementById('onboardAcNoBtn'),
    onboardDots: document.getElementById('onboardDots'),
    onboardOpenSettingsBtn: document.getElementById('onboardOpenSettingsBtn'),
    onboardBackBtn: document.getElementById('onboardBackBtn'),
    onboardNextBtn: document.getElementById('onboardNextBtn'),
    skipOnboardingBtn: document.getElementById('skipOnboardingBtn'),
    showcasePill: document.getElementById('showcasePill'),
    showcaseLabel: document.getElementById('showcaseLabel'),
    skipShowcaseBtn: document.getElementById('skipShowcaseBtn'),
    confettiLayer: document.getElementById('confettiLayer'),
    toast: document.getElementById('toast'),
  };

  let toastTimer = null;
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('show'), 2300);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normKey(str) {
    return String(str || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }

  function getCategoryColor(catId) {
    return state.settings.categoryColors[catId]
      || Engine.DEFAULT_CATEGORY_COLORS[catId]?.hex
      || '#FBCFE8';
  }

  function getCategoryAccent(catId) {
    return Engine.DEFAULT_CATEGORY_COLORS[catId]?.accent || '#DB2777';
  }

  function getCategoryLabel(catId) {
    return Engine.DEFAULT_CATEGORY_COLORS[catId]?.label || 'Wildcard';
  }

  function getRankTitle(xp) {
    if (xp < 40) return '🥚 SPARK HATCHLING';
    if (xp < 100) return '🛸 IDEA EXPLORER';
    if (xp < 200) return '🦖 DINO BRAINIAC';
    return '👑 SUPER INVENTOR';
  }

  let isShowcaseRunning = false;

  function saveState() {
    if (isShowcaseRunning) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        rawText: state.rawText,
        pressCount: state.pressCount,
        sips: state.sips,
        xp: state.xp,
        soundEnabled: state.soundEnabled,
        viewMode: state.viewMode,
        activeTheme: state.activeTheme,
        settings: state.settings,
        result: state.result,
        reminders: state.reminders,
        stickies: state.stickies,
        onboardingDone: state.onboardingDone,
        deskPositions: state.deskPositions,
        activityLog: (state.activityLog || []).slice(0, 400),
      }));
    } catch (_) {}
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      state.rawText = saved.rawText || '';
      state.pressCount = Number(saved.pressCount) || 0;
      state.sips = Number(saved.sips) || 0;
      state.xp = Number(saved.xp) || 0;
      state.soundEnabled = saved.soundEnabled !== undefined ? Boolean(saved.soundEnabled) : true;
      state.viewMode = saved.viewMode === 'calendar' ? 'board' : (saved.viewMode || 'board');
      state.activeTheme = saved.activeTheme || 'ALL';
      if (saved.settings) {
        const validBgs = new Set(BG_OPTIONS.map((b) => b.id));
        const validTables = new Set(TABLE_OPTIONS.map((t) => t.id));
        const validBoards = new Set(BOARD_OPTIONS.map((b) => b.id));
        const legacyColors = { BUILD: '#CFE8FF', CONTENT: '#E3D5FF', PEOPLE: '#D4E4FF', MONEY: '#D9F9EC', LIFE: '#D8F6D0', IDEA: '#EAEAF8' };
        const loadedCols = saved.settings.categoryColors || {};
        const migratedCols = { ...defaultColorsMap() };
        Object.keys(migratedCols).forEach((k) => {
          if (loadedCols[k] && loadedCols[k].toUpperCase() !== legacyColors[k]) {
            migratedCols[k] = loadedCols[k];
          }
        });
        state.settings = {
          font: saved.settings.font || 'fredoka',
          bg: validBgs.has(saved.settings.bg) ? saved.settings.bg : 'glacier',
          table: validTables.has(saved.settings.table) ? saved.settings.table : 'warm-oak',
          board: validBoards.has(saved.settings.board) ? saved.settings.board : 'whiteboard',
          season: saved.settings.season || 'auto',
          autoCorrect: saved.settings.autoCorrect !== undefined ? Boolean(saved.settings.autoCorrect) : true,
          ambientTrack: saved.settings.ambientTrack || 'off',
          ambientVol: Number(saved.settings.ambientVol) || 45,
          categoryColors: migratedCols,
        };
      }
      state.result = saved.result || null;
      if (Array.isArray(saved.reminders)) {
        state.reminders = saved.reminders;
      }
      if (Array.isArray(saved.stickies)) {
        state.stickies = saved.stickies;
      }
      state.onboardingDone = Boolean(saved.onboardingDone);
      state.deskPositions = saved.deskPositions || {};
      if (Array.isArray(saved.activityLog)) {
        state.activityLog = saved.activityLog;
      }
    } catch (_) {}
  }

  function resolveSeason() {
    if (state.settings.season !== 'auto') return state.settings.season;
    const month = new Date().getMonth() + 1;
    if (month === 12 || month <= 2) return 'winter';
    if (month <= 5) return 'spring';
    if (month <= 8) return 'summer';
    return 'fall';
  }

  // SEASONAL CANVAS & SEARCH/INPUT CAP
  const particles = Array.from({ length: 34 }, (_, i) => ({
    x: (i * 0.091) % 1,
    y: (i * 0.137) % 1,
    size: 3.5 + (i % 5) * 1.4,
    speed: 0.45 + (i % 4) * 0.25,
    phase: i * 0.7,
    tint: i % 3,
  }));

  function renderSeasonCap() {
    const active = resolveSeason();
    if (active === 'off') {
      el.inputSeasonCap.innerHTML = '';
      return;
    }
    if (active === 'winter') {
      el.inputSeasonCap.innerHTML = `
        <svg class="snow-cap-svg" viewBox="0 0 800 22" preserveAspectRatio="none">
          <path d="M8,18 Q95,2 185,11 Q300,0 410,10 Q545,1 670,12 Q745,4 792,18 Q650,21 400,19 Q160,21 8,18 Z"
            fill="#ffffff" stroke="#111111" stroke-width="3" stroke-linejoin="round" />
        </svg>`;
      return;
    }
    const icons = active === 'spring'
      ? ['🌸', '🌱', '🌸']
      : active === 'summer'
        ? ['☀️', '✨', '🌴']
        : ['🍂', '🍁', '🍂'];
    el.inputSeasonCap.innerHTML = `<div class="season-cap-icons">${icons.map((ic) => `<span>${ic}</span>`).join('')}</div>`;
  }

  function startSeasonAnimation() {
    const canvas = el.seasonCanvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = 260;
    }
    resize();
    window.addEventListener('resize', resize);

    function tick(now) {
      const t = now * 0.001;
      const active = resolveSeason();
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (active !== 'off') {
        for (const p of particles) {
          const py = ((p.y + t * p.speed * 0.12) % 1) * (canvas.height + 16) - 8;
          const px = p.x * canvas.width + Math.sin(t * 1.2 + p.phase) * 14;

          ctx.save();
          if (active === 'winter') {
            ctx.fillStyle = 'rgba(255,255,255,0.92)';
            ctx.strokeStyle = 'rgba(17,17,17,0.22)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(px, py, p.size * 0.55, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else if (active === 'spring') {
            ctx.fillStyle = p.tint === 0 ? 'rgba(255,180,214,0.88)' : 'rgba(255,214,232,0.88)';
            ctx.beginPath();
            ctx.ellipse(px, py, p.size * 0.75, p.size * 0.42, t + p.phase, 0, Math.PI * 2);
            ctx.fill();
          } else if (active === 'summer') {
            ctx.fillStyle = p.tint === 0 ? 'rgba(255,212,38,0.85)' : 'rgba(217,255,66,0.75)';
            ctx.beginPath();
            ctx.arc(px, py, p.size * 0.45, 0, Math.PI * 2);
            ctx.fill();
          } else if (active === 'fall') {
            ctx.fillStyle = ['#f97316', '#eab308', '#dc2626'][p.tint];
            ctx.translate(px, py);
            ctx.rotate(t + p.phase);
            ctx.fillRect(-p.size * 0.6, -p.size * 0.35, p.size * 1.2, p.size * 0.7);
          }
          ctx.restore();
        }
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function applyAutoCorrect() {
    const enabled = state.settings.autoCorrect !== false;
    const fields = [
      el.dumpInput,
      el.quickActionInput,
      el.noteTitleInput,
      el.noteBodyInput,
      el.remTitleInput,
      el.remNoteInput,
      document.getElementById('capsuleTitleInput'),
      document.getElementById('capsuleBodyInput'),
      document.getElementById('capsuleFutureNoteInput'),
      document.getElementById('vaultTitleInput'),
      document.getElementById('vaultLessonInput'),
      document.getElementById('togetherNoteInput'),
      document.getElementById('snapExtractedTitle'),
      document.getElementById('snapExtractedLines'),
    ].filter(Boolean);

    fields.forEach((field) => {
      field.spellcheck = enabled;
      field.setAttribute('spellcheck', enabled ? 'true' : 'false');
      field.setAttribute('autocorrect', enabled ? 'on' : 'off');
      field.setAttribute('autocapitalize', enabled ? 'sentences' : 'off');
      if (window.MindfluxAutoCorrect) {
        window.MindfluxAutoCorrect.attach(field, {
          isEnabled: () => state.settings.autoCorrect !== false,
          onCorrected: (from, to) => {
            if (from.toLowerCase() !== to.toLowerCase()) {
              showToast(`✍️ Auto-corrected "${from}" → "${to}"`);
            }
          },
        });
      }
    });

    if (el.onboardAcYesBtn) el.onboardAcYesBtn.classList.toggle('active', enabled);
    if (el.onboardAcNoBtn) el.onboardAcNoBtn.classList.toggle('active', !enabled);
    if (el.autoCorrectToggleBtn) {
      el.autoCorrectToggleBtn.textContent = enabled ? '✍️ AUTO-CORRECT: ON' : '✍️ AUTO-CORRECT: OFF';
      el.autoCorrectToggleBtn.className = enabled ? 'btn btn-lime btn-sm' : 'btn btn-cream btn-sm';
    }
  }

  function renderAmbientModal() {
    if (!el.ambientOptionsGrid) return;
    const activeTrack = AudioFX.ambientActive ? AudioFX.ambientTrack : 'off';
    el.ambientOptionsGrid.innerHTML = AMBIENT_TRACKS.map((t) => `
      <button type="button" class="ambient-card ${activeTrack === t.id ? 'active' : ''}" data-ambient-track="${t.id}">
        <span class="ambient-card-icon">${t.icon}</span>
        <span class="ambient-card-title">${escapeHtml(t.label)}</span>
        <span class="ambient-card-sub">${escapeHtml(t.desc)}</span>
      </button>
    `).join('');

    el.ambientOptionsGrid.querySelectorAll('[data-ambient-track]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const trackId = btn.dataset.ambientTrack;
        const volNorm = (Number(state.settings.ambientVol) || 45) / 100;
        const playing = AudioFX.setAmbientTrack(trackId, volNorm);
        state.settings.ambientTrack = playing ? trackId : 'off';
        saveState();
        updateAmbientButton();
        renderAmbientModal();
        const chosen = AMBIENT_TRACKS.find((x) => x.id === trackId);
        showToast(playing ? `${chosen.icon} ${chosen.label} playing!` : '🔇 Focus sound paused');
      });
    });

    if (el.ambientVolumeSlider) {
      el.ambientVolumeSlider.value = String(state.settings.ambientVol || 45);
    }
    if (el.ambientVolumePct) {
      el.ambientVolumePct.textContent = `${state.settings.ambientVol || 45}%`;
    }
  }

  function updateAmbientButton() {
    if (!el.ambientBtn) return;
    const playing = AudioFX.ambientActive && AudioFX.ambientTrack !== 'off';
    const meta = AMBIENT_TRACKS.find((t) => t.id === AudioFX.ambientTrack);
    el.ambientBtn.classList.toggle('btn-ambient-on', playing);
    el.ambientBtn.textContent = playing && meta ? `${meta.icon} ${meta.label.toUpperCase()} ▾` : '🎧 LOFI & SOUNDS ▾';
  }

  function applyAppearance() {
    document.body.dataset.font = state.settings.font;
    document.body.dataset.bg = state.settings.bg;
    document.body.dataset.table = state.settings.table || 'warm-oak';
    document.body.dataset.board = state.settings.board || 'whiteboard';
    applyAutoCorrect();
    updateAmbientButton();
    if (el.openTableSettingsBtn) {
      const tbl = TABLE_OPTIONS.find((t) => t.id === (state.settings.table || 'warm-oak')) || TABLE_OPTIONS[0];
      el.openTableSettingsBtn.textContent = `${tbl.label.toUpperCase()} • CHANGE`;
    }
    if (el.openBoardSettingsBtn) {
      const brd = BOARD_OPTIONS.find((b) => b.id === (state.settings.board || 'whiteboard')) || BOARD_OPTIONS[0];
      el.openBoardSettingsBtn.textContent = `${brd.label.toUpperCase()} • CHANGE`;
    }
    AudioFX.setEnabled(state.soundEnabled);
    renderSeasonCap();
    renderColorLegend();
  }

  function renderColorLegend() {
    el.colorLegendStrip.innerHTML = Object.entries(Engine.DEFAULT_CATEGORY_COLORS)
      .map(([catId, meta]) => {
        const hex = getCategoryColor(catId);
        const accent = getCategoryAccent(catId);
        return `<span class="legend-chip" style="background:${escapeHtml(hex)}; border-left:5px solid ${escapeHtml(accent)};">
          <span class="legend-swatch" style="background:${escapeHtml(accent)}"></span>
          ${escapeHtml(meta.label.split(' ')[0])}
        </span>`;
      })
      .join('');
  }

  function updateWordCounter() {
    const text = el.dumpInput.value.trim();
    const words = text ? text.split(/\s+/).length : 0;
    el.charMeta.textContent = `${words} ${words === 1 ? 'word' : 'words'}`;
  }

  function copyText(text, toastMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showToast(toastMsg || 'Copied!'),
        () => fallbackCopy(text, toastMsg)
      );
    } else {
      fallbackCopy(text, toastMsg);
    }
  }

  function fallbackCopy(text, toastMsg) {
    const tmp = document.createElement('textarea');
    tmp.value = text;
    document.body.appendChild(tmp);
    tmp.select();
    document.execCommand('copy');
    tmp.remove();
    showToast(toastMsg || 'Copied!');
  }

  function launchConfetti(count = 28) {
    const colors = ['#d9ff42', '#cfe8ff', '#e3d5ff', '#d9f9ec', '#ffd426'];
    for (let i = 0; i < count; i += 1) {
      const piece = document.createElement('div');
      piece.className = 'confetti-piece';
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.top = '-14px';
      piece.style.backgroundColor = colors[i % colors.length];
      piece.style.animationDelay = `${Math.random() * 0.25}s`;
      el.confettiLayer.appendChild(piece);
      setTimeout(() => piece.remove(), 1700);
    }
  }

  function runPress() {
    const text = el.dumpInput.value.trim();
    if (!text) {
      showToast('Drop a few messy thoughts first!');
      el.dumpInput.focus();
      return;
    }

    AudioFX.playPress();
    el.pressBtn.classList.add('pressing');
    el.pressConsole.classList.remove('slam');
    void el.pressConsole.offsetWidth;
    el.pressConsole.classList.add('slam');
    setTimeout(() => el.pressBtn.classList.remove('pressing'), 180);

    state.rawText = text;
    state.result = Engine.synthesize(text);
    state.pressCount += 1;
    state.xp += 10;
    recordActivity('press', text.split('\n')[0]);
    if (capsuleApi && typeof capsuleApi.checkConnectionsForText === 'function') {
      capsuleApi.checkConnectionsForText(text);
    }
    state.activeTheme = 'ALL';
    state.deskPositions = {};

    resetTimer();
    if (state.fluxSaveMode === 'sticky') {
      const topAct = state.result.actions[0];
      const title = (topAct && topAct.title) || text.split('\n')[0];
      const catId = (topAct && topAct.theme && topAct.theme.id) || 'IDEA';
      const k = normKey(title);
      if (k && state.stickies.some((s) => !s.isBigNote && normKey(s.text) === k)) {
        saveState();
        renderAll();
        showToast('⚡ Fluxed board (sticky already on desk — no duplicate)');
        return;
      }
      state.stickies.unshift({
        id: Engine.uid('desk'),
        emoji: Engine.smartEmoji(title, catId),
        categoryId: catId,
        text: title,
        body: '',
        stamp: null,
        isPriority: false,
        isBigNote: false,
        done: false,
      });
      state.xp += 5;
      saveState();
      renderAll();
      showToast(`⚡ Fluxed + pinned Small Sticky (+15 XP)`);
      return;
    }
    if (state.fluxSaveMode === 'priority') {
      const topAct = state.result.actions[0];
      const title = (topAct && topAct.title) || text.split('\n')[0];
      const bodyLines = state.result.actions.slice(1, 4).map((a) => `• ${a.title}`).join('\n');
      const catId = (topAct && topAct.theme && topAct.theme.id) || 'BUILD';
      const k = normKey(title);
      if (k && state.stickies.some((s) => Boolean(s.isBigNote) && normKey(s.text) === k)) {
        saveState();
        renderAll();
        showToast('⚡ Fluxed board (priority note already on desk — no duplicate)');
        return;
      }
      state.stickies.unshift({
        id: Engine.uid('desk'),
        emoji: '🔥',
        categoryId: catId,
        text: title,
        body: bodyLines || text,
        stamp: null,
        isPriority: true,
        isBigNote: true,
        done: false,
      });
      state.xp += 5;
      saveState();
      renderAll();
      showToast(`⚡ Fluxed + saved Priority Big Note (+15 XP)`);
      return;
    }
    saveState();
    renderAll();
    showToast(`⚡ Mindfluxed ${state.result.stats.fragments} ideas (+10 XP)`);
  }

  // TIMER
  function formatClock(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function renderTimer() {
    const clock = formatClock(state.timer.remaining);
    el.timerDisplay.textContent = clock;
    const pct = Math.max(0, (state.timer.remaining / Math.max(1, state.timer.duration)) * 100);
    el.timerProgressBar.style.width = `${pct}%`;
    el.timerToggleBtn.textContent = state.timer.running ? '⏸ PAUSE' : '▶ START';
    if (el.deskMiniTimerBtn) {
      el.deskMiniTimerBtn.textContent = `⏱️ ${clock} ${state.timer.running ? '⏸ PAUSE' : '▶ START'}`;
      el.deskMiniTimerBtn.className = state.timer.running ? 'btn btn-lime btn-xs' : 'btn btn-cream btn-xs';
    }
    document.querySelectorAll('.timer-preset-btn').forEach((btn) => {
      const active = Number(btn.dataset.mins) * 60 === state.timer.duration;
      btn.style.background = active ? 'var(--yellow)' : 'var(--surface)';
    });
  }

  function resetTimer() {
    clearInterval(state.timer.intervalId);
    state.timer.intervalId = null;
    state.timer.running = false;
    state.timer.remaining = state.timer.duration;
    renderTimer();
  }

  function setSprintMinutes(mins) {
    AudioFX.playClick();
    state.timer.duration = mins * 60;
    resetTimer();
  }

  function toggleTimer() {
    AudioFX.playClick();
    if (state.timer.running) {
      clearInterval(state.timer.intervalId);
      state.timer.intervalId = null;
      state.timer.running = false;
      renderTimer();
      return;
    }
    state.timer.running = true;
    renderTimer();
    state.timer.intervalId = setInterval(() => {
      state.timer.remaining -= 1;
      if (state.timer.remaining <= 0) {
        state.timer.remaining = 0;
        clearInterval(state.timer.intervalId);
        state.timer.intervalId = null;
        state.timer.running = false;
        AudioFX.playVictory();
        launchConfetti(26);
        state.xp += 20;
        saveState();
        renderTopStats();
        showToast('🏆 Sprint complete! +20 XP');
      }
      renderTimer();
    }, 1000);
  }

  function triggerSparkBooster() {
    if (!state.result) {
      showToast('Flux a dump first to add a Spark Twist!');
      return;
    }
    AudioFX.playPop();
    const twist = Engine.mintSparkBooster(state.result);
    const newAction = {
      id: Engine.uid('act'),
      emoji: twist.emoji,
      title: twist.text,
      raw: twist.text,
      theme: {
        id: twist.categoryId,
        emoji: Engine.smartEmoji(twist.text, twist.categoryId),
        label: getCategoryLabel(twist.categoryId),
        color: 'lilac',
      },
      badge: 'SPARK TWIST',
      tone: 'lavender',
      sprintScore: 88,
      done: false,
      stamp: null,
      branches: [],
    };
    state.result.actions.unshift(newAction);
    state.result.mindmapNodes.push({
      id: `mm_${newAction.id}`,
      parentId: 'root',
      kind: 'SPARK',
      categoryId: twist.categoryId,
      title: `${twist.emoji} ${twist.text}`,
      x: 24,
      y: 175,
    });
    reorganizeMindmap(true);
    state.xp += 5;
    saveState();
    renderAll();
    showToast(`${twist.emoji} Spark Twist added (+5 XP)!`);
  }

  // EXPANDING IDEAS INTO SUB-BRANCHES
  function expandItem(kind, id) {
    if (!state.result) return;
    const list = kind === 'action' ? state.result.actions : state.result.hooks;
    const item = list.find((x) => x.id === id);
    if (!item) return;

    AudioFX.playPop();
    if (!Array.isArray(item.branches)) item.branches = [];
    if (item.branches.length > 0) {
      item.branches = []; // Toggle collapse
      saveState();
      renderAll();
      return;
    }

    const catId = item.theme ? item.theme.id : 'IDEA';
    item.branches = Engine.expandIdea(item.title, catId);

    // Also mirror expanded branches into Mindmap nodes!
    if (!Array.isArray(state.result.mindmapNodes)) {
      state.result.mindmapNodes = Engine.buildMindmap(state.result);
    }
    const parentNodeId = `mm_${item.id}`;
    let parentNode = state.result.mindmapNodes.find((n) => n.id === parentNodeId);
    if (!parentNode) {
      parentNode = {
        id: parentNodeId,
        parentId: 'root',
        kind: kind.toUpperCase(),
        categoryId: catId,
        title: item.title,
        x: 260,
        y: 220,
      };
      state.result.mindmapNodes.push(parentNode);
    }
    item.branches.forEach((br, idx) => {
      state.result.mindmapNodes.push({
        id: `mm_${br.id}`,
        parentId: parentNode.id,
        kind: br.label,
        categoryId: br.categoryId,
        title: br.text,
        x: parentNode.x,
        y: parentNode.y + 135 + idx * 125,
      });
    });
    reorganizeMindmap(true);

    saveState();
    renderAll();
    showToast('🌿 Expanded into 3 sub-branches (synced to Mindmap)!');
  }

  function toggleActionDone(actionId) {
    if (!state.result) return;
    const item = state.result.actions.find((a) => a.id === actionId);
    if (!item) return;
    item.done = !item.done;

    if (item.done) {
      state.xp += 15;
      recordActivity('mission_done', item.title);
      AudioFX.playPop();
      if (state.result.actions.length > 0 && state.result.actions.every((a) => a.done)) {
        AudioFX.playVictory();
        launchConfetti(34);
        showToast('🚀 ALL ACTIONS CLEARED! +15 XP');
        if (vaultApi) vaultApi.suggestSaveCompleted(item.title);
      } else {
        showToast('✅ +15 XP!');
      }
    } else {
      AudioFX.playClick();
    }

    if (state.result.microSprint && state.result.microSprint.actionId === actionId && item.done) {
      const nextOpen = state.result.actions.find((a) => !a.done);
      if (nextOpen) {
        state.result.microSprint = {
          actionId: nextOpen.id,
          title: nextOpen.title,
          badge: nextOpen.badge,
          reason: 'Next open step queued automatically!',
        };
      }
    }
    saveState();
    renderAll();
  }

  function promoteActionToSprint(actionId) {
    if (!state.result) return;
    const item = state.result.actions.find((a) => a.id === actionId);
    if (!item) return;
    AudioFX.playStamp();
    state.result.microSprint = {
      actionId: item.id,
      title: item.title,
      badge: item.badge,
      reason: 'Pinned by you as #1 focus right now.',
    };
    saveState();
    renderAll();
    showToast('⚡ Pinned to Micro-Sprint!');
  }

  function deleteAction(actionId) {
    if (!state.result) return;
    AudioFX.playClick();
    state.result.actions = state.result.actions.filter((a) => a.id !== actionId);
    saveState();
    renderAll();
  }

  function toggleHookStamp(hookId) {
    if (!state.result) return;
    const hook = state.result.hooks.find((h) => h.id === hookId);
    if (!hook) return;
    hook.stamped = !hook.stamped;
    AudioFX.playStamp();
    saveState();
    renderAll();
  }

  function remixHooks() {
    if (!state.result) return;
    AudioFX.playPop();
    const kws = state.result.keywords;
    const a = kws[0] || 'work';
    const b = kws[1] || 'chaos';
    const c = kws[2] || 'clarity';

    const templates = [
      { tag: 'SPICY CONTRARIAN', title: `Stop treating ${a} like a checklist — treat it like a ${b} filter.`, subline: 'Remixed contrarian opener.', color: 'coral' },
      { tag: 'MICRO-STORY', title: `What changed when I ditched ${b} and focused only on ${a} for 15 minutes.`, subline: 'Remixed case-study hook.', color: 'yellow' },
      { tag: 'BOLD PROMISE', title: `Turn raw ${a} ramble into ${c} before your tea cools down.`, subline: 'Remixed benefit-first pitch.', color: 'lime' },
    ];
    const pick = templates[Math.floor(Math.random() * templates.length)];
    state.result.hooks.unshift({
      id: Engine.uid('hook'),
      ...pick,
      theme: { id: 'CONTENT', label: 'Content & Hooks', color: 'lilac' },
      stamped: false,
      branches: [],
    });
    state.result.hooks = state.result.hooks.slice(0, 7);
    saveState();
    renderAll();
    showToast('🎲 Fresh hook minted!');
  }

  function promoteParkingToAction(parkId) {
    if (!state.result) return;
    const idx = state.result.parking.findIndex((p) => p.id === parkId);
    if (idx === -1) return;
    const [parked] = state.result.parking.splice(idx, 1);
    AudioFX.playPop();
    state.result.actions.unshift({
      id: Engine.uid('act'),
      title: `Resolve: ${parked.title.replace(/\?+$/, '')}`,
      raw: parked.title,
      theme: parked.theme,
      badge: 'NEXT UP',
      tone: 'yellow',
      sprintScore: 75,
      done: false,
      stamp: null,
      branches: [],
    });
    saveState();
    renderAll();
    showToast('→ Promoted to Action Card!');
  }

  function removeParking(parkId) {
    if (!state.result) return;
    AudioFX.playClick();
    state.result.parking = state.result.parking.filter((p) => p.id !== parkId);
    saveState();
    renderAll();
  }

  // TOP & THEME RENDERING
  function renderTopStats() {
    el.rankLabel.textContent = getRankTitle(state.xp);
    el.xpValue.textContent = `${state.xp} XP`;
    el.moodBtn.textContent = MOODS[state.moodIdx % MOODS.length].label;
    el.clarityValue.textContent = state.result ? `${state.result.stats.clarityScore}%` : '--%';
    el.sipCount.textContent = String(state.sips);
    el.soundToggleBtn.textContent = state.soundEnabled ? '🔊 SFX: ON' : '🔇 SFX: OFF';

    document.querySelectorAll('.view-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === state.viewMode);
    });
  }

  function renderThemes() {
    if (!state.result || !state.result.themes.length) {
      el.themeBar.classList.add('hidden');
      return;
    }
    el.themeBar.classList.remove('hidden');
    const totalItems = state.result.actions.length + state.result.parking.length;

    let pillsHtml = `<button type="button" class="theme-filter-btn ${state.activeTheme === 'ALL' ? 'active' : ''}" data-theme="ALL">ALL (${totalItems})</button>`;
    state.result.themes.forEach((t) => {
      const active = state.activeTheme === t.id ? 'active' : '';
      pillsHtml += `<button type="button" class="theme-filter-btn ${active}" data-theme="${escapeHtml(t.id)}">${escapeHtml(t.label)} (${t.count})</button>`;
    });

    el.themePills.innerHTML = pillsHtml;
    el.themePills.querySelectorAll('.theme-filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioFX.playClick();
        state.activeTheme = btn.dataset.theme;
        saveState();
        renderAll();
      });
    });

    el.keywordChips.innerHTML = state.result.keywords
      .map((kw) => `<span class="keyword-chip">#${escapeHtml(kw)}</span>`)
      .join('');
  }

  function renderSprint() {
    if (!state.result || !state.result.microSprint) {
      el.sprintSection.classList.add('hidden');
      return;
    }
    el.sprintSection.classList.remove('hidden');
    el.sprintBadge.textContent = state.result.microSprint.badge;
    el.sprintTitle.textContent = state.result.microSprint.title;
    el.sprintReason.textContent = state.result.microSprint.reason;
    renderTimer();
  }

  function matchesTheme(item) {
    if (state.activeTheme === 'ALL') return true;
    return item.theme && item.theme.id === state.activeTheme;
  }

  function renderBranchesTray(branches, actionId) {
    if (!branches || !branches.length) return '';
    return `<div class="branches-tray">
      ${branches.map((br) => `
        <div class="branch-leaf">
          <span class="branch-tag">${escapeHtml(br.emoji || '🌿')} ${escapeHtml(br.label)}</span>
          <span style="flex:1">${escapeHtml(br.text)}</span>
        </div>
      `).join('')}
      ${actionId ? `
        <form class="quick-add-form" data-custom-branch-form="${actionId}" style="margin-top:4px">
          <input type="text" placeholder="+ Add your own branch..." maxlength="110" />
          <button class="mini-btn" type="submit">+</button>
        </form>
      ` : ''}
    </div>`;
  }

  // VIEW 1: BOARD
  function renderBoard() {
    const res = state.result;
    const filteredActions = res.actions.filter(matchesTheme);
    const filteredParking = res.parking.filter(matchesTheme);

    const doneCount = res.actions.filter((a) => a.done).length;
    el.actionCount.textContent = String(filteredActions.length);
    el.hookCount.textContent = String(res.hooks.length);
    el.parkingCount.textContent = String(filteredParking.length);
    el.actionProgress.textContent = `${doneCount}/${res.actions.length} done`;

    if (!filteredActions.length) {
      el.actionsList.innerHTML = '<div class="col-empty-note">No actions in this filter — add one above!</div>';
    } else {
      el.actionsList.innerHTML = filteredActions
        .map((a, idx) => {
          const catBg = getCategoryColor(a.theme.id);
          const catAcc = getCategoryAccent(a.theme.id);
          const dateBadge = a.scheduledDate ? `📅 ${a.scheduledDate}` : '☀️ Unscheduled';
          const isLong = (a.title || '').length > 56 || (a.title || '').includes('\n');
          const isTextOpen = state.expandedTextIds.has(`act:${a.id}`);
          return `
          <article class="synth-card ${a.done ? 'is-done' : ''}" style="background:${escapeHtml(catBg)}; border-left:7px solid ${escapeHtml(catAcc)}; animation-delay:${idx * 0.025}s">
            ${a.done ? '<span class="stamp-mark">DONE!</span>' : ''}
            <div class="card-top-row">
              <div class="card-badges">
                <span class="badge-brutal badge-${escapeHtml(a.tone)}">${escapeHtml(a.badge)}</span>
                <span class="badge-brutal" style="background:#ffffff; border-color:${escapeHtml(catAcc)}; color:${escapeHtml(catAcc)};">${escapeHtml(a.theme.label)}</span>
                <span class="badge-brutal">${escapeHtml(dateBadge)}</span>
              </div>
            </div>
            <div class="card-main-row">
              <button type="button" class="check-box-btn" data-action="toggle" data-id="${a.id}" aria-label="Toggle done">${a.done ? '✓' : ''}</button>
              <p class="card-text ${isLong && !isTextOpen ? 'clamp-2' : ''}">${escapeHtml(a.emoji || '⚡')} ${escapeHtml(a.title)}</p>
            </div>
            ${renderBranchesTray(a.branches, a.id)}
            <div class="card-actions-bar">
              <div class="card-action-group">
                ${isLong ? `<button type="button" class="mini-btn" data-expand-text="act:${a.id}">${isTextOpen ? '▴ LESS' : '⤢ EXPAND'}</button>` : ''}
                <button type="button" class="mini-btn" data-action="expand" data-id="${a.id}">🌿 ${a.branches?.length ? 'HIDE' : 'STEPS'}</button>
                <button type="button" class="mini-btn" data-action="edit" data-id="${a.id}">✏️</button>
                <button type="button" class="mini-btn" data-action="sprint" data-id="${a.id}">⚡ SPRINT</button>
                <button type="button" class="mini-btn" data-action="copy" data-id="${a.id}">COPY</button>
              </div>
              <button type="button" class="mini-btn" data-action="delete" data-id="${a.id}">✕</button>
            </div>
          </article>`;
        })
        .join('');
    }

    if (!res.hooks.length) {
      el.hooksList.innerHTML = '<div class="col-empty-note">Hit 🎲 REMIX to mint catchy hooks!</div>';
    } else {
      el.hooksList.innerHTML = res.hooks
        .map((h, idx) => {
          const catId = h.theme ? h.theme.id : 'CONTENT';
          const catBg = getCategoryColor(catId);
          const isLong = (h.title || '').length > 56 || (h.subline || '').length > 68 || (h.title || '').includes('\n');
          const isTextOpen = state.expandedTextIds.has(`hook:${h.id}`);
          return `
          <article class="synth-card" style="background:${escapeHtml(catBg)}; animation-delay:${idx * 0.03}s">
            ${h.stamped ? '<span class="stamp-mark">KEEPER ★</span>' : ''}
            <div class="card-top-row">
              <span class="badge-brutal badge-${escapeHtml(h.color)}">${escapeHtml(h.tag)}</span>
            </div>
            <p class="card-text ${isLong && !isTextOpen ? 'clamp-2' : ''}">“${escapeHtml(h.title)}”</p>
            <p class="card-subline ${isLong && !isTextOpen ? 'clamp-2' : ''}">${escapeHtml(h.subline)}</p>
            ${renderBranchesTray(h.branches)}
            <div class="card-actions-bar">
              <div class="card-action-group">
                ${isLong ? `<button type="button" class="mini-btn" data-expand-text="hook:${h.id}">${isTextOpen ? '▴ LESS' : '⤢ EXPAND'}</button>` : ''}
                <button type="button" class="mini-btn" data-hook-action="expand" data-id="${h.id}">🌿 ${h.branches?.length ? 'HIDE' : 'ANGLES'}</button>
                <button type="button" class="mini-btn" data-hook-action="copy" data-id="${h.id}">📋 COPY</button>
                <button type="button" class="mini-btn ${h.stamped ? 'is-stamped' : ''}" data-hook-action="stamp" data-id="${h.id}">★ KEEPER</button>
              </div>
            </div>
          </article>`;
        })
        .join('');
    }

    if (!filteredParking.length) {
      el.parkingList.innerHTML = '<div class="col-empty-note">Zero open fog — everything is clear!</div>';
    } else {
      el.parkingList.innerHTML = filteredParking
        .map((p, idx) => {
          const catBg = getCategoryColor(p.theme.id);
          const isLong = (p.title || '').length > 56 || (p.title || '').includes('\n');
          const isTextOpen = state.expandedTextIds.has(`park:${p.id}`);
          return `
          <article class="synth-card" style="background:${escapeHtml(catBg)}; animation-delay:${idx * 0.03}s">
            <div class="card-top-row">
              <div class="card-badges">
                <span class="badge-brutal badge-lavender">${escapeHtml(p.tag)}</span>
                <span class="badge-brutal">${escapeHtml(p.theme.label)}</span>
              </div>
            </div>
            <p class="card-text ${isLong && !isTextOpen ? 'clamp-2' : ''}">${escapeHtml(p.emoji || '🫧')} ${escapeHtml(p.title)}</p>
            <div class="card-actions-bar">
              ${isLong ? `<button type="button" class="mini-btn" data-expand-text="park:${p.id}">${isTextOpen ? '▴ LESS' : '⤢ EXPAND'}</button>` : ''}
              <button type="button" class="mini-btn" data-park-action="promote" data-id="${p.id}">→ MAKE ACTION</button>
              <button type="button" class="mini-btn" data-park-action="copy" data-id="${p.id}">📋 COPY</button>
              <button type="button" class="mini-btn" data-park-action="remove" data-id="${p.id}">DISMISS</button>
            </div>
          </article>`;
        })
        .join('');
    }

    document.querySelectorAll('#boardView [data-expand-text]').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioFX.playPop();
        const key = btn.dataset.expandText;
        if (state.expandedTextIds.has(key)) state.expandedTextIds.delete(key);
        else state.expandedTextIds.add(key);
        renderBoard();
      });
    });

    el.actionsList.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const { id, action } = btn.dataset;
        if (action === 'toggle') toggleActionDone(id);
        if (action === 'expand') expandItem('action', id);
        if (action === 'edit') {
          const item = state.result.actions.find((a) => a.id === id);
          if (!item) return;
          const next = window.prompt('Edit action title:', item.title);
          if (next && next.trim()) {
            AudioFX.playClick();
            item.title = next.trim();
            item.emoji = Engine.smartEmoji(item.title, item.theme.id);
            saveState();
            renderAll();
          }
        }
        if (action === 'sprint') promoteActionToSprint(id);
        if (action === 'delete') deleteAction(id);
        if (action === 'copy') {
          const item = state.result.actions.find((a) => a.id === id);
          if (item) copyText(item.title, 'Action copied!');
        }
      });
    });

    el.actionsList.querySelectorAll('[data-custom-branch-form]').forEach((form) => {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = form.querySelector('input');
        const txt = input ? input.value.trim() : '';
        if (!txt) return;
        const item = state.result.actions.find((a) => a.id === form.dataset.customBranchForm);
        if (!item) return;
        AudioFX.playPop();
        const catId = item.theme ? item.theme.id : 'IDEA';
        item.branches.push({
          id: Engine.uid('br'),
          emoji: Engine.smartEmoji(txt, catId),
          label: 'CUSTOM',
          text: txt,
          categoryId: catId,
        });
        state.xp += 5;
        saveState();
        renderAll();
        showToast('🌿 Custom branch added (+5 XP)!');
      });
    });

    el.hooksList.querySelectorAll('[data-hook-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const { id, hookAction } = btn.dataset;
        if (hookAction === 'expand') expandItem('hook', id);
        if (hookAction === 'stamp') toggleHookStamp(id);
        if (hookAction === 'copy') {
          const hook = state.result.hooks.find((h) => h.id === id);
          if (hook) copyText(hook.title, 'Hook copied!');
        }
      });
    });

    el.parkingList.querySelectorAll('[data-park-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const { id, parkAction } = btn.dataset;
        if (parkAction === 'promote') promoteParkingToAction(id);
        if (parkAction === 'copy') {
          const item = state.result.parking.find((p) => p.id === id);
          if (item) copyText(item.title, '📋 Fog question copied!');
        }
        if (parkAction === 'remove') removeParking(id);
      });
    });
  }

  // VIEW 2: VIRTUAL STUDY DESK (STRAIGHT & NON-OVERFLOWING TIDY DESK + STAMPS + COLOR CODES)
  function makeCardDraggable(cardEl, id, onStampCallback) {
    let dragging = false;
    let startX = 0, startY = 0, origX = 0, origY = 0;

    cardEl.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, textarea, input, select')) return;

      // If a desk stamp tool is active, stamp the card on click instead of dragging!
      if (state.activeStampTool !== 'NONE') {
        onStampCallback(state.activeStampTool);
        return;
      }

      dragging = true;
      cardEl.setPointerCapture(e.pointerId);
      cardEl.classList.add('dragging');
      state.zCounter += 1;
      cardEl.style.zIndex = String(state.zCounter);

      startX = e.clientX;
      startY = e.clientY;
      origX = parseFloat(cardEl.style.left) || 0;
      origY = parseFloat(cardEl.style.top) || 0;
      AudioFX.playClick();
    });

    cardEl.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const deskW = el.stickerDesk.clientWidth || 900;
      const cardW = cardEl.offsetWidth || 264;
      const maxX = Math.max(12, deskW - cardW - 14);
      const nx = Math.min(maxX, Math.max(12, origX + (e.clientX - startX)));
      const ny = Math.max(12, origY + (e.clientY - startY));
      cardEl.style.left = `${nx}px`;
      cardEl.style.top = `${ny}px`;
    });

    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      cardEl.classList.remove('dragging');
      if (cardEl.hasPointerCapture(e.pointerId)) cardEl.releasePointerCapture(e.pointerId);
      const pos = state.deskPositions[id] || { tilt: 0, z: state.zCounter };
      pos.x = parseFloat(cardEl.style.left) || 16;
      pos.y = parseFloat(cardEl.style.top) || 16;
      pos.z = state.zCounter;
      state.deskPositions[id] = pos;
      saveState();
    }

    cardEl.addEventListener('pointerup', endDrag);
    cardEl.addEventListener('pointercancel', endDrag);
  }

  function renderCanvas() {
    const res = state.result;
    el.stickerDesk.innerHTML = '';

    const items = [
      ...res.actions.map((a) => ({
        id: a.id, kind: 'ACTION', catId: a.theme.id, badge: a.badge, title: a.title, done: a.done, stamp: a.stamp,
      })),
      ...res.hooks.map((h) => ({
        id: h.id, kind: 'HOOK', catId: h.theme ? h.theme.id : 'CONTENT', badge: h.tag, title: `“${h.title}”`, stamp: h.stamped ? '★ KEEPER' : null,
      })),
      ...res.parking.map((p) => ({
        id: p.id, kind: 'PARKING', catId: p.theme.id, badge: p.tag, title: p.title, stamp: null,
      })),
    ];

    const deskW = el.stickerDesk.clientWidth || 920;
    const pad = 16;
    const gap = 16;
    const cols = Math.max(1, Math.floor((deskW - pad * 2 + gap) / (264 + gap)));
    const cardWidth = cols === 1
      ? Math.max(220, deskW - pad * 2)
      : Math.min(280, Math.floor((deskW - pad * 2 - gap * (cols - 1)) / cols));

    const colHeights = new Array(cols).fill(pad);
    let maxBottom = 520;

    items.forEach((item, idx) => {
      const hasSaved = Boolean(state.deskPositions[item.id]);
      const col = idx % cols;
      const pos = hasSaved
        ? state.deskPositions[item.id]
        : {
            x: pad + col * (cardWidth + gap),
            y: colHeights[col],
            tilt: 0, // Straight & crisp by default!
            z: 10 + idx,
          };

      const clampedX = Math.min(Math.max(pad, pos.x), Math.max(pad, deskW - cardWidth - pad));
      const bgHex = getCategoryColor(item.catId);

      const card = document.createElement('div');
      card.className = `desk-card ${item.done ? 'is-done' : ''}`;
      card.style.width = `${cardWidth}px`;
      card.style.background = bgHex;
      card.style.left = `${clampedX}px`;
      card.style.top = `${pos.y}px`;
      card.style.transform = `rotate(${pos.tilt || 0}deg)`;
      card.style.zIndex = String(pos.z || 10);

      card.innerHTML = `
        <div class="desk-pin"></div>
        ${item.stamp ? `<span class="stamp-mark">${escapeHtml(item.stamp)}</span>` : ''}
        <div class="card-top-row">
          <span class="badge-brutal">${escapeHtml(item.badge)}</span>
          <span class="mono-meta">${escapeHtml(getCategoryLabel(item.catId).split(' ')[0])} • ${escapeHtml(bgHex.toUpperCase())}</span>
        </div>
        <p class="desk-card-title">${escapeHtml(item.title)}</p>
        <div class="card-actions-bar">
          ${item.kind === 'ACTION'
            ? `<button type="button" class="mini-btn" data-desk-toggle="${item.id}">${item.done ? '✓ DONE' : '○ DONE'}</button>`
            : ''
          }
          <button type="button" class="mini-btn" data-desk-copy="${item.id}">📋 COPY</button>
          <span class="mono-meta">${escapeHtml(item.kind)}</span>
        </div>
      `;

      const toggleBtn = card.querySelector('[data-desk-toggle]');
      if (toggleBtn) toggleBtn.addEventListener('click', () => toggleActionDone(item.id));
      const copyBtn = card.querySelector('[data-desk-copy]');
      if (copyBtn) copyBtn.addEventListener('click', () => copyText(item.title.replace(/^“|”$/g, ''), 'Copied!'));

      makeCardDraggable(card, item.id, (stampText) => {
        AudioFX.playStamp();
        const act = state.result.actions.find((a) => a.id === item.id);
        if (act) {
          act.stamp = act.stamp === stampText ? null : stampText;
        }
        saveState();
        renderCanvas();
      });

      el.stickerDesk.appendChild(card);

      const h = card.offsetHeight || 165;
      if (!hasSaved) {
        pos.x = clampedX;
        colHeights[col] += h + gap;
        state.deskPositions[item.id] = pos;
      }
      maxBottom = Math.max(maxBottom, pos.y + h + 26);
    });

    // Stickies
    state.stickies.forEach((sticky, sIdx) => {
      const idx = items.length + sIdx;
      const col = idx % cols;
      const hasSaved = Boolean(state.deskPositions[sticky.id]);
      const pos = hasSaved
        ? state.deskPositions[sticky.id]
        : {
            x: pad + col * (cardWidth + gap),
            y: colHeights[col],
            tilt: 0,
            z: 15 + sIdx,
          };
      const clampedX = Math.min(Math.max(pad, pos.x), Math.max(pad, deskW - cardWidth - pad));
      const bgHex = getCategoryColor(sticky.categoryId || 'IDEA');

      const card = document.createElement('div');
      card.className = 'desk-card';
      card.style.width = `${cardWidth}px`;
      card.style.background = bgHex;
      card.style.left = `${clampedX}px`;
      card.style.top = `${pos.y}px`;
      card.style.transform = `rotate(${pos.tilt || 0}deg)`;
      card.style.zIndex = String(pos.z || 15);

      card.innerHTML = `
        <div class="desk-pin"></div>
        ${sticky.stamp ? `<span class="stamp-mark">${escapeHtml(sticky.stamp)}</span>` : ''}
        <div class="card-top-row">
          <span class="badge-brutal">${escapeHtml(getCategoryLabel(sticky.categoryId || 'IDEA'))}</span>
          <div style="display:flex; gap:4px;">
            <button type="button" class="mini-btn" data-copy-sticky="${sticky.id}">📋</button>
            <button type="button" class="mini-btn" data-prio-sticky="${sticky.id}">${sticky.isPriority ? '🔥' : '☆'}</button>
            <button type="button" class="mini-btn" data-del-sticky="${sticky.id}">✕</button>
          </div>
        </div>
        <textarea class="desk-sticky-input" rows="3" placeholder="Jot a study note...">${escapeHtml(sticky.text)}</textarea>
      `;

      const textarea = card.querySelector('.desk-sticky-input');
      textarea.addEventListener('input', () => {
        sticky.text = textarea.value;
        saveState();
      });
      card.querySelector('[data-copy-sticky]').addEventListener('click', () => {
        copyText([sticky.text, sticky.body].filter(Boolean).join('\n'), '📋 Sticky copied!');
      });
      card.querySelector('[data-prio-sticky]').addEventListener('click', () => {
        AudioFX.playPop();
        sticky.isPriority = !sticky.isPriority;
        saveState();
        renderAll();
        showToast(sticky.isPriority ? '🔥 Pinned to Priority Stickies!' : 'Unpinned from Priority');
      });
      card.querySelector('[data-del-sticky]').addEventListener('click', () => {
        AudioFX.playClick();
        state.stickies = state.stickies.filter((s) => s.id !== sticky.id);
        saveState();
        renderAll();
      });

      makeCardDraggable(card, sticky.id, (stampText) => {
        AudioFX.playStamp();
        sticky.stamp = sticky.stamp === stampText ? null : stampText;
        saveState();
        renderCanvas();
      });

      el.stickerDesk.appendChild(card);

      const h = card.offsetHeight || 165;
      if (!hasSaved) {
        pos.x = clampedX;
        colHeights[col] += h + gap;
        state.deskPositions[sticky.id] = pos;
      }
      maxBottom = Math.max(maxBottom, pos.y + h + 26);
    });

    el.stickerDesk.style.minHeight = `${maxBottom}px`;
  }

  function tidyDesk() {
    AudioFX.playPop();
    state.deskPositions = {}; // Resets to straight 0deg, crisp bounded grid
    saveState();
    renderCanvas();
    showToast('▦ Desk tidied — straight, crisp & zero overflow!');
  }

  function addStickyNote() {
    AudioFX.playPop();
    const id = Engine.uid('sticky');
    const categoryId = el.stickyCategorySelect.value || 'IDEA';
    state.stickies.unshift({ id, categoryId, text: '', stamp: null });
    state.deskPositions = {}; // Snap straight into formation
    saveState();
    renderCanvas();
    showToast(`Added ${getCategoryLabel(categoryId)} sticky (${getCategoryColor(categoryId)})!`);
  }

  // VIEW 3: INTERACTIVE MINDMAP
  function drawMindmapEdges(nodes) {
    let maxW = 980;
    let maxH = 620;
    nodes.forEach((n) => {
      maxW = Math.max(maxW, n.x + 260);
      maxH = Math.max(maxH, n.y + 180);
    });
    el.mindmapNodesLayer.style.width = `${maxW}px`;
    el.mindmapNodesLayer.style.height = `${maxH}px`;
    el.mindmapSvg.setAttribute('width', String(maxW));
    el.mindmapSvg.setAttribute('height', String(maxH));

    const byId = new Map(nodes.map((n) => [n.id, n]));
    const strokeColor = state.settings.bg === 'midnight' ? '#d9ff42' : '#111111';

    let paths = '';
    nodes.forEach((node) => {
      if (!node.parentId) return;
      const parent = byId.get(node.parentId);
      if (!parent) return;
      const x1 = parent.x + (parent.id === 'root' ? 122 : 110);
      const y1 = parent.y + 48;
      const x2 = node.x + 110;
      const y2 = node.y + 36;
      const midY = (y1 + y2) / 2;
      paths += `<path d="M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}" fill="none" stroke="${strokeColor}" stroke-width="3" stroke-linecap="round" />`;
    });
    el.mindmapSvg.innerHTML = paths;
  }

  function renderMindmap() {
    const res = state.result;
    if (!Array.isArray(res.mindmapNodes) || !res.mindmapNodes.length) {
      res.mindmapNodes = Engine.buildMindmap(res);
    }
    const nodes = res.mindmapNodes;
    el.mindmapNodesLayer.innerHTML = '';

    const branchParents = nodes.filter((n) => n.id === 'root' || n.kind === 'BRANCH');

    nodes.forEach((node) => {
      const nodeEl = document.createElement('div');
      nodeEl.className = `mind-node ${node.id === 'root' ? 'is-root' : ''}`;
      nodeEl.style.left = `${node.x}px`;
      nodeEl.style.top = `${node.y}px`;
      if (node.id !== 'root') {
        nodeEl.style.background = getCategoryColor(node.categoryId);
      }

      nodeEl.innerHTML = `
        <div class="card-top-row" style="margin-bottom:4px">
          <span class="badge-brutal">${escapeHtml(node.kind)}</span>
          ${node.id !== 'root' ? `<button type="button" class="mini-btn" data-mm-del="${node.id}">✕</button>` : ''}
        </div>
        <p class="mind-node-title">${escapeHtml(node.title)}</p>
        <div class="mind-node-actions">
          <button type="button" class="mini-btn" data-mm-expand="${node.id}">🌿 EXPAND</button>
          ${node.id !== 'root' && branchParents.length > 1
            ? `<button type="button" class="mini-btn" data-mm-reparent="${node.id}" title="Move branch to next parent">🔀 MOVE</button>`
            : ''
          }
        </div>
      `;

      // Drag mindmap node
      let dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
      nodeEl.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) return;
        dragging = true;
        nodeEl.setPointerCapture(e.pointerId);
        sx = e.clientX;
        sy = e.clientY;
        ox = node.x;
        oy = node.y;
        AudioFX.playClick();
      });
      nodeEl.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        node.x = Math.max(16, ox + (e.clientX - sx));
        node.y = Math.max(16, oy + (e.clientY - sy));
        nodeEl.style.left = `${node.x}px`;
        nodeEl.style.top = `${node.y}px`;
        drawMindmapEdges(nodes);
      });
      const finish = (e) => {
        if (!dragging) return;
        dragging = false;
        if (nodeEl.hasPointerCapture(e.pointerId)) nodeEl.releasePointerCapture(e.pointerId);
        saveState();
      };
      nodeEl.addEventListener('pointerup', finish);
      nodeEl.addEventListener('pointercancel', finish);

      nodeEl.querySelector('[data-mm-expand]')?.addEventListener('click', () => {
        AudioFX.playPop();
        const children = Engine.expandIdea(node.title, node.categoryId);
        children.slice(0, 2).forEach((ch, i) => {
          nodes.push({
            id: Engine.uid('mm'),
            parentId: node.id,
            kind: ch.label,
            categoryId: ch.categoryId,
            title: ch.text,
            x: Math.max(20, node.x - 95 + i * 210),
            y: node.y + 135,
          });
        });
        saveState();
        renderMindmap();
        showToast('🌿 Sprouted new Mindmap branches!');
      });

      nodeEl.querySelector('[data-mm-reparent]')?.addEventListener('click', () => {
        AudioFX.playPop();
        const candidates = branchParents.filter((p) => p.id !== node.id);
        const curIdx = candidates.findIndex((p) => p.id === node.parentId);
        const nextParent = candidates[(curIdx + 1) % candidates.length];
        if (nextParent) {
          node.parentId = nextParent.id;
          if (nextParent.id !== 'root') node.categoryId = nextParent.categoryId;
          saveState();
          renderMindmap();
          showToast(`🔀 Reorganized under "${nextParent.title}"`);
        }
      });

      nodeEl.querySelector('[data-mm-del]')?.addEventListener('click', () => {
        AudioFX.playClick();
        res.mindmapNodes = nodes.filter((n) => n.id !== node.id && n.parentId !== node.id);
        saveState();
        renderMindmap();
      });

      el.mindmapNodesLayer.appendChild(nodeEl);
    });

    drawMindmapEdges(nodes);
  }

  function reorganizeMindmap(silent = false) {
    if (!state.result) return;
    if (!silent) AudioFX.playPop();
    const nodes = state.result.mindmapNodes || [];
    const level1 = nodes.filter((n) => n.parentId === 'root');
    const colWidth = 248;
    const totalW = Math.max(1, level1.length) * colWidth;

    const root = nodes.find((n) => n.id === 'root');
    if (root) {
      root.x = Math.max(24, Math.round(totalW / 2 - 122));
      root.y = 24;
    }

    level1.forEach((n, i) => {
      n.x = 24 + i * colWidth;
      n.y = 175;
      let curY = 315;
      const kids = nodes.filter((k) => k.parentId === n.id);
      kids.forEach((kid) => {
        kid.x = n.x;
        kid.y = curY;
        const estH = 120 + Math.ceil((kid.title || '').length / 26) * 20;
        curY += Math.max(178, estH + 26);
        const grandKids = nodes.filter((g) => g.parentId === kid.id);
        grandKids.forEach((gk) => {
          gk.x = n.x + 18;
          gk.y = curY;
          const gkH = 120 + Math.ceil((gk.title || '').length / 26) * 20;
          curY += Math.max(175, gkH + 24);
        });
      });
    });

    saveState();
    if (state.viewMode === 'mindmap') renderMindmap();
    if (!silent) showToast('↻ Mindmap branches reorganized cleanly!');
  }

  // VIEW 4: FLOWCHART BUILDER
  function renderFlowchart() {
    const res = state.result;
    if (!Array.isArray(res.flowchartSteps) || !res.flowchartSteps.length) {
      res.flowchartSteps = Engine.buildFlowchart(res);
    }

    el.flowchartTrack.innerHTML = res.flowchartSteps
      .map((step, idx) => {
        const bg = getCategoryColor(step.categoryId);
        const shapeClass = step.shape === 'pill'
          ? 'flow-shape-pill'
          : step.shape === 'decision'
            ? 'flow-shape-decision'
            : 'flow-shape-step';

        return `
          <div class="flow-node ${shapeClass}" style="background:${escapeHtml(bg)}">
            <div class="card-top-row" style="margin-bottom:2px">
              <span class="badge-brutal">${escapeHtml(step.role)}</span>
              <span class="mono-meta">${escapeHtml(getCategoryLabel(step.categoryId))}</span>
            </div>
            <p class="card-text">${escapeHtml(step.title)}</p>
            <div class="card-actions-bar">
              <div class="card-action-group">
                <button type="button" class="mini-btn" data-flow-shape="${step.id}">◇ SHAPE</button>
                ${idx > 0 ? `<button type="button" class="mini-btn" data-flow-up="${idx}">↑</button>` : ''}
                ${idx < res.flowchartSteps.length - 1 ? `<button type="button" class="mini-btn" data-flow-down="${idx}">↓</button>` : ''}
              </div>
              <button type="button" class="mini-btn" data-flow-del="${step.id}">✕</button>
            </div>
          </div>
          ${idx < res.flowchartSteps.length - 1 ? '<div class="flow-arrow">↓</div>' : ''}
        `;
      })
      .join('');

    el.flowchartTrack.querySelectorAll('[data-flow-shape]').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioFX.playClick();
        const s = res.flowchartSteps.find((x) => x.id === btn.dataset.flowShape);
        if (!s) return;
        const order = ['step', 'decision', 'pill'];
        s.shape = order[(order.indexOf(s.shape) + 1) % order.length];
        saveState();
        renderFlowchart();
      });
    });

    el.flowchartTrack.querySelectorAll('[data-flow-up]').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioFX.playClick();
        const idx = Number(btn.dataset.flowUp);
        [res.flowchartSteps[idx - 1], res.flowchartSteps[idx]] = [res.flowchartSteps[idx], res.flowchartSteps[idx - 1]];
        saveState();
        renderFlowchart();
      });
    });

    el.flowchartTrack.querySelectorAll('[data-flow-down]').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioFX.playClick();
        const idx = Number(btn.dataset.flowDown);
        [res.flowchartSteps[idx + 1], res.flowchartSteps[idx]] = [res.flowchartSteps[idx], res.flowchartSteps[idx + 1]];
        saveState();
        renderFlowchart();
      });
    });

    el.flowchartTrack.querySelectorAll('[data-flow-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioFX.playClick();
        res.flowchartSteps = res.flowchartSteps.filter((x) => x.id !== btn.dataset.flowDel);
        saveState();
        renderFlowchart();
      });
    });
  }

  // VIEW 5: INFOGRAPHIC POSTER
  function renderInfographic() {
    const res = state.result;
    const doneCount = res.actions.filter((a) => a.done).length;
    const topHook = res.hooks[0] ? res.hooks[0].title : 'Turn messy ideas into clear motion.';
    const maxThemeCount = Math.max(1, ...res.themes.map((t) => t.count));

    el.infographicPoster.innerHTML = `
      <div class="info-hero">
        <div>
          <span class="step-stamp">MINDFLUX SNAPSHOT</span>
          <h2>${escapeHtml((res.keywords[0] || 'Idea').toUpperCase())} BRIEFING POSTER</h2>
        </div>
        <span class="badge-brutal badge-lime">${res.stats.clarityScore}% SIGNAL CLARITY</span>
      </div>

      <div class="info-kpi-row">
        <div class="info-kpi" style="background:${escapeHtml(getCategoryColor('BUILD'))}">
          <div class="info-kpi-num">${res.actions.length}</div>
          <div class="info-kpi-label">MINI MISSIONS</div>
        </div>
        <div class="info-kpi" style="background:${escapeHtml(getCategoryColor('CONTENT'))}">
          <div class="info-kpi-num">${res.hooks.length}</div>
          <div class="info-kpi-label">COOL TITLES</div>
        </div>
        <div class="info-kpi" style="background:${escapeHtml(getCategoryColor('MONEY'))}">
          <div class="info-kpi-num">${res.stats.quickWins}</div>
          <div class="info-kpi-label">QUICK WINS (&lt;5M)</div>
        </div>
        <div class="info-kpi" style="background:${escapeHtml(getCategoryColor('LIFE'))}">
          <div class="info-kpi-num">${doneCount}/${res.actions.length}</div>
          <div class="info-kpi-label">COMPLETED</div>
        </div>
      </div>

      <div class="info-bento-grid">
        <div class="info-panel">
          <h3>CATEGORY LOAD &amp; COLOR CODES</h3>
          ${res.themes.map((t) => {
            const pct = Math.round((t.count / maxThemeCount) * 100);
            const hex = getCategoryColor(t.id);
            return `
              <div class="info-bar-row">
                <div class="info-bar-head">
                  <span>${escapeHtml(t.label)} (${escapeHtml(hex.toUpperCase())})</span>
                  <span>${t.count} items</span>
                </div>
                <div class="info-bar-track">
                  <div class="info-bar-fill" style="width:${pct}%; background:${escapeHtml(hex)}"></div>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <div class="info-panel" style="background:${escapeHtml(getCategoryColor('CONTENT'))}">
          <h3>HEADLINE SPOTLIGHT</h3>
          <p style="font-size:1.22rem; font-weight:700; line-height:1.3; margin:8px 0 12px;">“${escapeHtml(topHook)}”</p>
          <div style="display:flex; flex-wrap:wrap; gap:6px;">
            ${res.keywords.map((kw) => `<span class="badge-brutal">#${escapeHtml(kw)}</span>`).join('')}
          </div>
        </div>
      </div>

      <div class="info-panel">
        <h3>EXECUTION ROADMAP</h3>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:10px;">
          ${res.actions.slice(0, 4).map((a, i) => `
            <div style="border:2px solid #111; border-radius:8px; padding:10px; background:${escapeHtml(getCategoryColor(a.theme.id))}">
              <div style="font-family:var(--font-mono); font-size:0.68rem; font-weight:700;">STEP 0${i + 1} • ${escapeHtml(a.badge)}</div>
              <div style="font-weight:700; margin-top:4px;">${escapeHtml(a.title)}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  // SETTINGS MODAL RENDERING
  function renderSettingsModal() {
    el.fontOptions.innerHTML = FONT_OPTIONS.map((f) => `
      <button type="button" class="opt-btn ${state.settings.font === f.id ? 'active' : ''}" data-font-opt="${f.id}">
        ${escapeHtml(f.label)}
      </button>
    `).join('');
    el.fontOptions.querySelectorAll('[data-font-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioFX.playClick();
        state.settings.font = btn.dataset.fontOpt;
        applyAppearance();
        saveState();
        renderSettingsModal();
      });
    });

    el.bgOptions.innerHTML = BG_OPTIONS.map((b) => `
      <button type="button" class="opt-btn ${state.settings.bg === b.id ? 'active' : ''}" data-bg-opt="${b.id}">
        <span class="legend-swatch" style="background:${b.swatch}; width:16px; height:16px;"></span>
        ${escapeHtml(b.label)}
      </button>
    `).join('');
    el.bgOptions.querySelectorAll('[data-bg-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioFX.playClick();
        state.settings.bg = btn.dataset.bgOpt;
        applyAppearance();
        saveState();
        renderSettingsModal();
        if (state.result && state.viewMode === 'mindmap') renderMindmap();
      });
    });

    if (el.tableOptions) {
      el.tableOptions.innerHTML = TABLE_OPTIONS.map((t) => `
        <button type="button" class="opt-btn ${state.settings.table === t.id ? 'active' : ''}" data-table-opt="${t.id}">
          <span class="legend-swatch" style="background:${t.swatch}; width:16px; height:16px;"></span>
          ${escapeHtml(t.label)}
        </button>
      `).join('');
      el.tableOptions.querySelectorAll('[data-table-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          AudioFX.playClick();
          state.settings.table = btn.dataset.tableOpt;
          applyAppearance();
          saveState();
          renderSettingsModal();
        });
      });
    }

    if (el.boardOptions) {
      el.boardOptions.innerHTML = BOARD_OPTIONS.map((b) => `
        <button type="button" class="opt-btn ${state.settings.board === b.id ? 'active' : ''}" data-board-opt="${b.id}">
          <span class="legend-swatch" style="background:${b.swatch}; width:16px; height:16px;"></span>
          ${escapeHtml(b.label)}
        </button>
      `).join('');
      el.boardOptions.querySelectorAll('[data-board-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          AudioFX.playPop();
          state.settings.board = btn.dataset.boardOpt;
          applyAppearance();
          saveState();
          renderSettingsModal();
        });
      });
    }

    el.seasonOptions.innerHTML = SEASON_OPTIONS.map((s) => `
      <button type="button" class="opt-btn ${state.settings.season === s.id ? 'active' : ''}" data-season-opt="${s.id}">
        ${escapeHtml(s.label)}
      </button>
    `).join('');
    el.seasonOptions.querySelectorAll('[data-season-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioFX.playPop();
        state.settings.season = btn.dataset.seasonOpt;
        applyAppearance();
        saveState();
        renderSettingsModal();
      });
    });

    el.pastelPresetStrip.innerHTML = Engine.PASTEL_COMBO_PRESETS.map((preset) => `
      <button type="button" class="preset-pill" data-pastel-preset="${preset.id}">
        🎨 ${escapeHtml(preset.name)}
      </button>
    `).join('');
    el.pastelPresetStrip.querySelectorAll('[data-pastel-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioFX.playPop();
        const found = Engine.PASTEL_COMBO_PRESETS.find((p) => p.id === btn.dataset.pastelPreset);
        if (!found) return;
        state.settings.categoryColors = { ...found.colors };
        applyAppearance();
        saveState();
        renderSettingsModal();
        renderAll();
        showToast(`Applied "${found.name}" sticky combo!`);
      });
    });

    el.categoryColorEditor.innerHTML = Object.entries(Engine.DEFAULT_CATEGORY_COLORS)
      .map(([catId, meta]) => {
        const currentHex = getCategoryColor(catId);
        return `
          <div class="cat-color-row">
            <div class="cat-color-top">
              <span>${escapeHtml(meta.label)}</span>
              <span class="mono-meta">${escapeHtml(meta.combo)}</span>
            </div>
            <div class="cat-color-controls">
              <input type="color" class="cat-color-picker" data-cat-picker="${catId}" value="${escapeHtml(currentHex)}" />
              <input type="text" class="cat-hex-input" data-cat-hex="${catId}" value="${escapeHtml(currentHex.toUpperCase())}" maxlength="7" />
            </div>
          </div>
        `;
      })
      .join('');

    el.categoryColorEditor.querySelectorAll('[data-cat-picker]').forEach((picker) => {
      picker.addEventListener('input', () => {
        const catId = picker.dataset.catPicker;
        state.settings.categoryColors[catId] = picker.value;
        const hexInput = el.categoryColorEditor.querySelector(`[data-cat-hex="${catId}"]`);
        if (hexInput) hexInput.value = picker.value.toUpperCase();
        applyAppearance();
        saveState();
        renderAll();
      });
    });

    el.categoryColorEditor.querySelectorAll('[data-cat-hex]').forEach((input) => {
      input.addEventListener('change', () => {
        const catId = input.dataset.catHex;
        const val = input.value.trim();
        if (/^#[0-9a-fA-F]{6}$/.test(val)) {
          state.settings.categoryColors[catId] = val;
          const picker = el.categoryColorEditor.querySelector(`[data-cat-picker="${catId}"]`);
          if (picker) picker.value = val;
          applyAppearance();
          saveState();
          renderAll();
        } else {
          input.value = getCategoryColor(catId).toUpperCase();
          showToast('Enter a valid 6-digit hex like #CFE8FF');
        }
      });
    });
  }

  // VIEW 5: STUDY FLASHCARDS & BREATHE 4-4-4
  function buildFlashcardDeck() {
    if (!state.result) return [];
    const deck = [];
    state.result.hooks.forEach((h) => {
      deck.push({
        emoji: h.emoji || '🪝',
        catId: h.theme ? h.theme.id : 'CONTENT',
        frontTag: `🪝 ${h.tag}`,
        frontText: `“${h.title}”`,
        backTag: '💡 WHY IT WORKS',
        backText: h.subline,
      });
    });
    state.result.actions.forEach((a) => {
      deck.push({
        emoji: a.emoji || '⚡',
        catId: a.theme.id,
        frontTag: `⚡ NEXT MOVE • ${a.theme.label}`,
        frontText: a.title,
        backTag: '🛠️ EXECUTION NOTE',
        backText: a.branches?.[0]?.text || `Effort: ${a.badge}`,
      });
    });
    return deck;
  }

  function renderFlashcards() {
    const deck = buildFlashcardDeck();
    if (!deck.length) {
      el.flashcardCounter.textContent = '0 / 0';
      el.flashcardStage.innerHTML = '<div class="col-empty-note">Flux a dump first to build study flashcards!</div>';
      return;
    }
    const idx = ((state.flashcardIdx % deck.length) + deck.length) % deck.length;
    const card = deck[idx];
    el.flashcardCounter.textContent = `${idx + 1} / ${deck.length}`;
    const bg = state.flashcardFlipped ? '#ffffff' : getCategoryColor(card.catId);

    el.flashcardStage.innerHTML = `
      <div id="activeFlashcard" class="flashcard-3d" style="background:${escapeHtml(bg)}">
        <div class="card-top-row">
          <span class="badge-brutal">${escapeHtml(state.flashcardFlipped ? card.backTag : card.frontTag)}</span>
          <span style="font-size:1.35rem">${escapeHtml(state.flashcardFlipped ? '💡' : card.emoji)}</span>
        </div>
        <div class="flashcard-body">${escapeHtml(state.flashcardFlipped ? card.backText : card.frontText)}</div>
        <div class="mono-meta" style="text-align:center">${state.flashcardFlipped ? 'TAP TO FLIP BACK ↺' : 'TAP TO FLIP ↻'}</div>
      </div>
    `;
    document.getElementById('activeFlashcard')?.addEventListener('click', () => {
      AudioFX.playClick();
      state.flashcardFlipped = !state.flashcardFlipped;
      renderFlashcards();
    });
  }

  let breatheInterval = null;
  function startBreatheCycle() {
    let step = 0;
    const phases = [
      { icon: '🫧', label: 'INHALE SLOWLY', bg: '#cfe8ff', scale: 'scale(1.08)' },
      { icon: '✨', label: 'HOLD STEADY', bg: '#e3d5ff', scale: 'scale(1.08)' },
      { icon: '🍃', label: 'EXHALE & RESET', bg: '#d9f9ec', scale: 'scale(0.68)' },
    ];
    function applyPhase() {
      const p = phases[step % phases.length];
      el.breatheIcon.textContent = p.icon;
      el.breatheLabel.textContent = p.label;
      el.breatheOrb.style.background = p.bg;
      el.breatheOrb.style.transform = p.scale;
      step += 1;
    }
    applyPhase();
    clearInterval(breatheInterval);
    breatheInterval = setInterval(applyPhase, 4000);
  }

  function toLocalDatetimeValue(d) {
    const dt = d instanceof Date ? d : new Date(d);
    const pad = (n) => String(n).padStart(2, '0');
    return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
  }

  function formatExactDateTime(isoOrDate) {
    const dt = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
    if (Number.isNaN(dt.getTime())) return 'Scheduled';
    return dt.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  function addReminderRecord({ emoji = '⏰', title, note = '', dueAt }) {
    const cleanTitle = String(title || '').trim();
    if (!cleanTitle) return { added: false, duplicate: false };
    const dueIso = dueAt instanceof Date ? dueAt.toISOString() : new Date(dueAt || Date.now() + 3600000).toISOString();
    const normTitle = cleanTitle.toLowerCase();
    const duplicate = state.reminders.some((r) => !r.done && r.title.trim().toLowerCase() === normTitle);
    if (duplicate) return { added: false, duplicate: true };
    const rem = {
      id: Engine.uid('rem'),
      emoji,
      title: cleanTitle,
      note: String(note || '').trim(),
      dueAt: dueIso,
      done: false,
    };
    state.reminders.unshift(rem);
    const ms = Math.max(5000, new Date(dueIso).getTime() - Date.now());
    if (ms <= 24 * 60 * 60 * 1000) {
      setTimeout(() => {
        const stillActive = state.reminders.find((x) => x.id === rem.id && !x.done);
        if (!stillActive) return;
        AudioFX.playVictory();
        const body = rem.note ? `${rem.title} — ${rem.note}` : rem.title;
        showToast(`🔔 Reminder (${formatExactDateTime(rem.dueAt)}): ${body}`);
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification(`${rem.emoji} Mindflux Reminder`, { body });
        }
      }, ms);
    }
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
    return { added: true, duplicate: false, reminder: rem };
  }

  function scheduleWebReminder(promptObj, exactDate, note) {
    const targetDate = exactDate instanceof Date && !Number.isNaN(exactDate.getTime())
      ? exactDate
      : new Date(Date.now() + Math.max(5, promptObj.suggestedMinutes || 30) * 60000);
    const formatted = formatExactDateTime(targetDate);

    if (note) {
      const act = state.result?.actions.find((a) => a.id === promptObj.actionId);
      if (act) act.title = `${act.title} (${note})`;
    }

    addReminderRecord({
      emoji: promptObj.emoji || '⏰',
      title: promptObj.originalTitle,
      note,
      dueAt: targetDate,
    });

    promptObj.resolved = true;
    state.xp += 5;
    saveState();
    renderAll();
    showToast(`🔔 Reminder set for ${formatted} (+5 XP)!`);
  }

  function renderAskPrompts() {
    const prompts = (state.result?.checkPrompts || []).filter((p) => !p.resolved);
    if (!prompts.length) {
      el.askPromptSection.classList.add('hidden');
      el.askPromptSection.innerHTML = '';
      return;
    }

    const cur = prompts[0];
    const defaultDate = new Date(Date.now() + (cur.suggestedMinutes || 30) * 60000);
    el.askPromptSection.classList.remove('hidden');
    el.askPromptSection.innerHTML = `
      <div class="ask-prompt-top">
        <div style="display:flex; flex-wrap:wrap; gap:6px;">
          <span class="badge-brutal badge-cobalt">${escapeHtml(cur.emoji)} MINDFLUX ASKS (${prompts.length} LEFT)</span>
          <span class="badge-brutal badge-yellow">${escapeHtml(cur.kindLabel)}</span>
        </div>
        <button id="askSkipBtn" type="button" class="mini-btn">SKIP →</button>
      </div>
      <p class="ask-prompt-question">${escapeHtml(cur.question)}</p>
      <div class="ask-datetime-row">
        <label class="ask-datetime-label" for="askTitleInput">🔔 REMINDER TITLE:</label>
        <input id="askTitleInput" class="ask-prompt-input" type="text" value="${escapeHtml(cur.originalTitle)}" maxlength="90" />
      </div>
      <div class="ask-datetime-row">
        <label class="ask-datetime-label" for="askDateTimeInput">🗓️ EXACT DATE &amp; TIME:</label>
        <input id="askDateTimeInput" class="ask-prompt-input ask-datetime-input" type="datetime-local" value="${toLocalDatetimeValue(defaultDate)}" />
        <div class="ask-quick-pills">
          <button type="button" class="mini-btn" data-quick-mins="15">+15m</button>
          <button type="button" class="mini-btn" data-quick-mins="60">+1h</button>
          <button type="button" class="mini-btn" data-quick-mins="180">+3h</button>
          <button type="button" class="mini-btn" data-quick-tomorrow="1">Tomorrow 9a</button>
        </div>
      </div>
      <input id="askDetailInput" class="ask-prompt-input" type="text" placeholder="Optional: exact address, link, or extra detail..." maxlength="120" />
      <div class="ask-prompt-actions">
        <button id="askRemindBtn" type="button" class="btn btn-lime btn-xs">🔔 SET EXACT REMINDER</button>
        <button id="askSprintBtn" type="button" class="btn btn-yellow btn-xs">⚡ SPRINT NOW</button>
        <button id="askKeepBtn" type="button" class="btn btn-cream btn-xs">✓ KEEP</button>
      </div>
    `;

    const dateInput = document.getElementById('askDateTimeInput');
    const titleInput = document.getElementById('askTitleInput');
    const getCleanTitle = () => (titleInput?.value.trim() || cur.originalTitle);
    const getNote = () => document.getElementById('askDetailInput')?.value.trim() || '';
    const getTargetDate = () => {
      const val = dateInput?.value;
      const parsed = val ? new Date(val) : null;
      if (parsed && !Number.isNaN(parsed.getTime())) return parsed;
      return new Date(Date.now() + (cur.suggestedMinutes || 30) * 60000);
    };

    el.askPromptSection.querySelectorAll('[data-quick-mins]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mins = Number(btn.dataset.quickMins || 30);
        if (dateInput) dateInput.value = toLocalDatetimeValue(new Date(Date.now() + mins * 60000));
        AudioFX.playClick();
      });
    });

    el.askPromptSection.querySelector('[data-quick-tomorrow]')?.addEventListener('click', () => {
      const tmrw = new Date();
      tmrw.setDate(tmrw.getDate() + 1);
      tmrw.setHours(9, 0, 0, 0);
      if (dateInput) dateInput.value = toLocalDatetimeValue(tmrw);
      AudioFX.playClick();
    });

    document.getElementById('askSkipBtn')?.addEventListener('click', () => {
      AudioFX.playClick();
      cur.resolved = true;
      saveState();
      renderAll();
    });

    document.getElementById('askRemindBtn')?.addEventListener('click', () => {
      AudioFX.playPop();
      cur.originalTitle = getCleanTitle();
      scheduleWebReminder(cur, getTargetDate(), getNote());
    });

    document.getElementById('askSprintBtn')?.addEventListener('click', () => {
      const note = getNote();
      if (note) {
        const act = state.result?.actions.find((a) => a.id === cur.actionId);
        if (act) act.title = `${act.title} (${note})`;
      }
      cur.resolved = true;
      promoteActionToSprint(cur.actionId);
    });

    document.getElementById('askKeepBtn')?.addEventListener('click', () => {
      AudioFX.playClick();
      const note = getNote();
      if (note) {
        const act = state.result?.actions.find((a) => a.id === cur.actionId);
        if (act) act.title = `${act.title} (${note})`;
      }
      cur.resolved = true;
      saveState();
      renderAll();
      if (note) showToast('📌 Details saved to card!');
    });
  }

  function renderReminders() {
    if (!el.remindersList || !el.remindersCount) return;

    const doneCount = state.reminders.filter((r) => r.done).length;
    const activeCount = state.reminders.length - doneCount;
    el.remindersCount.textContent = `${activeCount} ACTIVE`;

    if (el.clearDoneRemindersBtn) {
      el.clearDoneRemindersBtn.classList.toggle('hidden', doneCount === 0);
      el.clearDoneRemindersBtn.textContent = `🧹 REMOVE DONE (${doneCount})`;
      el.clearDoneRemindersBtn.disabled = doneCount === 0;
      el.clearDoneRemindersBtn.style.opacity = doneCount === 0 ? '0.45' : '1';
    }

    if (el.remDateTimeInput && !el.remDateTimeInput.value) {
      el.remDateTimeInput.value = toLocalDatetimeValue(new Date(Date.now() + 60 * 60000));
    }

    if (!state.reminders.length) {
      el.remindersList.innerHTML = '<div class="empty-mini">No reminders yet — add one with exact date &amp; time or let MINDFLUX ASKS catch time-sensitive tasks!</div>';
      return;
    }

    el.remindersList.innerHTML = state.reminders.map((rem) => {
      const exactText = formatExactDateTime(rem.dueAt);
      const isPast = !rem.done && new Date(rem.dueAt).getTime() < Date.now();
      return `
        <article class="reminder-card ${rem.done ? 'done' : ''}" data-rem-id="${rem.id}">
          <button type="button" class="reminder-check-btn ${rem.done ? 'checked' : ''}" data-rem-toggle="${rem.id}" aria-label="Toggle reminder done">
            ${rem.done ? '✓' : '○'}
          </button>
          <div class="reminder-body">
            <div class="reminder-title-row">
              <span class="reminder-title">${escapeHtml(rem.emoji || '⏰')} ${escapeHtml(rem.title)}</span>
              <span class="reminder-time-badge ${isPast ? 'overdue' : ''}">🗓️ ${escapeHtml(exactText)}</span>
            </div>
            ${rem.note ? `<div class="reminder-note">${escapeHtml(rem.note)}</div>` : ''}
          </div>
          <div class="reminder-actions">
            <button type="button" class="mini-btn" data-rem-copy="${rem.id}" title="Copy reminder">📋</button>
            <button type="button" class="mini-btn mini-btn-danger" data-rem-del="${rem.id}" title="Remove reminder">✕</button>
          </div>
        </article>
      `;
    }).join('');

    el.remindersList.querySelectorAll('[data-rem-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rem = state.reminders.find((r) => r.id === btn.dataset.remToggle);
        if (!rem) return;
        rem.done = !rem.done;
        AudioFX.playPop();
        if (rem.done) state.xp += 10;
        saveState();
        renderAll();
      });
    });

    el.remindersList.querySelectorAll('[data-rem-copy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rem = state.reminders.find((r) => r.id === btn.dataset.remCopy);
        if (!rem) return;
        copyText(`${rem.emoji || '⏰'} ${rem.title} — ${formatExactDateTime(rem.dueAt)}${rem.note ? ` (${rem.note})` : ''}`, '📋 Reminder copied!');
      });
    });

    el.remindersList.querySelectorAll('[data-rem-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioFX.playClick();
        state.reminders = state.reminders.filter((r) => r.id !== btn.dataset.remDel);
        saveState();
        renderAll();
      });
    });
  }

  let composerIsBigNote = false;

  function setComposerMode(big) {
    composerIsBigNote = Boolean(big);
    if (el.modeSmallStickyBtn) {
      el.modeSmallStickyBtn.className = composerIsBigNote ? 'btn btn-cream btn-xs' : 'btn btn-lime btn-xs';
    }
    if (el.modeBigNoteBtn) {
      el.modeBigNoteBtn.className = composerIsBigNote ? 'btn btn-coral btn-xs' : 'btn btn-cream btn-xs';
    }
    if (el.noteBodyInput) {
      el.noteBodyInput.classList.toggle('hidden', !composerIsBigNote);
    }
    if (el.noteTitleInput) {
      el.noteTitleInput.placeholder = composerIsBigNote ? 'Important note headline...' : 'Short sticky note...';
    }
    if (el.noteSubmitBtn) {
      el.noteSubmitBtn.textContent = composerIsBigNote ? 'SAVE BIG NOTE' : 'STICK TO DESK';
    }
  }

  function renderNotesGroup() {
    const q = (state.deskSearch || '').trim().toLowerCase();
    const filteredAll = state.stickies.filter((s) => {
      const catOk = !state.deskExpanded || state.deskFilter === 'ALL' || (s.categoryId || 'IDEA') === state.deskFilter;
      const txtOk = !state.deskExpanded || !q || (s.text || '').toLowerCase().includes(q) || (s.body || '').toLowerCase().includes(q);
      return catOk && txtOk;
    });

    const bigNotes = filteredAll.filter((s) => Boolean(s.isBigNote || s.isPriority));
    const smallStickies = filteredAll.filter((s) => !s.isBigNote && !s.isPriority);
    const doneCount = state.stickies.filter((s) => s.done).length;

    el.priorityCountBadge.textContent = `🔥 ${bigNotes.length} BIG NOTES`;
    document.body.style.overflow = (state.deskExpanded || state.boardExpanded) ? 'hidden' : '';
    if (el.notesGroupSection) {
      el.notesGroupSection.classList.toggle('desk-expanded', Boolean(state.deskExpanded));
    }

    const expandSvg = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px; margin-right:4px;"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>';
    const unexpandSvg = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px; margin-right:4px;"><polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="10" y1="14" x2="3" y2="21"/></svg>';

    if (el.boardWorkspacePane) {
      el.boardWorkspacePane.classList.toggle('board-expanded', Boolean(state.boardExpanded));
    }
    if (el.expandBoardBtn) {
      el.expandBoardBtn.innerHTML = state.boardExpanded ? `${unexpandSvg} UNEXPAND BOARD` : `${expandSvg} EXPAND BOARD`;
      el.expandBoardBtn.className = state.boardExpanded ? 'btn btn-lime btn-sm' : 'btn btn-yellow btn-sm';
    }

    if (el.expandDeskBtn) {
      el.expandDeskBtn.innerHTML = state.deskExpanded ? `${unexpandSvg} UNEXPAND DESK` : `${expandSvg} EXPAND DESK`;
      el.expandDeskBtn.className = state.deskExpanded ? 'btn btn-lime btn-xs' : 'btn btn-yellow btn-xs';
    }

    if (el.deskExpandedToolbar) {
      el.deskExpandedToolbar.classList.toggle('hidden', !state.deskExpanded);
      if (el.clearDoneDeskBtn) {
        el.clearDoneDeskBtn.classList.toggle('hidden', doneCount === 0);
        el.clearDoneDeskBtn.textContent = `🧹 CLEAR DONE (${doneCount})`;
      }
      if (el.deskFilterRow) {
        const cats = [['ALL', '🌈 ALL'], ...Object.entries(Engine.DEFAULT_CATEGORY_COLORS).map(([k, v]) => [k, v.label.split(' ')[0]])];
        el.deskFilterRow.innerHTML = cats.map(([id, label]) => {
          const active = state.deskFilter === id;
          const bg = id === 'ALL' ? '#ffffff' : getCategoryColor(id);
          return `<button type="button" class="mini-btn" data-desk-cat-filter="${id}" style="background:${active ? '#111111' : escapeHtml(bg)}; color:${active ? 'var(--lime)' : '#111111'};">${escapeHtml(label)}</button>`;
        }).join('');
        el.deskFilterRow.querySelectorAll('[data-desk-cat-filter]').forEach((btn) => {
          btn.addEventListener('click', () => {
            AudioFX.playClick();
            state.deskFilter = btn.dataset.deskCatFilter;
            renderNotesGroup();
          });
        });
      }
    }

    const bigNoteHtml = (s) => {
      const isLong = (s.text || '').length > 48 || (s.body || '').length > 68 || (s.body || '').includes('\n');
      const isOpen = Boolean(state.deskExpanded) || state.expandedTextIds.has(`note:${s.id}`);
      const contentBody = (isLong && !isOpen)
        ? `
          <p class="long-note-preview-title clamp-2">${escapeHtml(s.text || 'Untitled Priority Note')}</p>
          ${s.body ? `<p class="long-note-preview-body clamp-2">${escapeHtml(s.body)}</p>` : ''}
        `
        : `
          <textarea class="desk-sticky-input" rows="2" data-desk-sticky-edit="${s.id}" placeholder="Important headline...">${escapeHtml(s.text || '')}</textarea>
          <textarea class="big-note-body-input" rows="2" data-desk-body-edit="${s.id}" placeholder="Details, formulas, deadlines...">${escapeHtml(s.body || '')}</textarea>
        `;
      const bgCol = getCategoryColor(s.categoryId || 'IDEA');
      const accCol = getCategoryAccent(s.categoryId || 'IDEA');
      return `
      <article class="study-note-card ${s.done ? 'done-card' : ''}" style="background:${escapeHtml(bgCol)}; border-left:7px solid ${escapeHtml(accCol)};">
        <div class="card-top-row" style="margin-bottom:4px">
          <div style="display:flex; align-items:center; gap:5px;">
            <button type="button" class="mini-btn" data-desk-done="${s.id}" style="background:${s.done ? 'var(--lime)' : '#ffffff'}">${s.done ? '✓' : '○'}</button>
            <span class="badge-brutal badge-coral">🔥 IMPORTANT</span>
          </div>
          <span class="badge-brutal" style="background:#ffffff; color:${escapeHtml(accCol)}; border-color:${escapeHtml(accCol)};">${escapeHtml(getCategoryLabel(s.categoryId || 'IDEA').split(' ')[0])}${s.scheduledDate ? ` · 📅 ${escapeHtml(s.scheduledDate)}` : ''}</span>
        </div>
        ${contentBody}
        <div class="card-actions-bar" style="margin-top:4px; padding-top:6px;">
          <div class="card-action-group">
            ${(isLong && !state.deskExpanded) ? `<button type="button" class="mini-btn" data-note-expand="note:${s.id}">${isOpen ? '▴ LESS' : '⤢ EXPAND'}</button>` : ''}
            <button type="button" class="mini-btn" data-note-toggle="${s.id}">📌 STICKY</button>
            <button type="button" class="mini-btn" data-note-flux="${s.id}">⚡ FLUX</button>
            <button type="button" class="mini-btn" data-note-copy="${s.id}">📋</button>
          </div>
          <button type="button" class="mini-btn" data-note-del="${s.id}">✕</button>
        </div>
      </article>
      `;
    };

    el.priorityStickiesList.innerHTML = bigNotes.length
      ? bigNotes.map(bigNoteHtml).join('')
      : '<div class="col-empty-note">Tap 📄 + BIG NOTE above to create a large important note.</div>';

    const tilts = ['-2deg', '1.6deg', '-1.1deg', '2.1deg'];
    if (!state.deskExpanded) {
      el.regularNotesList.className = '';
      if (!smallStickies.length) {
        el.regularNotesList.innerHTML = '<div class="col-empty-note">Tap 📌 + SMALL STICKY above to stick quick square post-its here.</div>';
      } else {
        const thumbs = smallStickies.map((s, idx) => `
          <button type="button" class="compact-sticky-thumb ${s.done ? 'done-card' : ''}" data-quick-expand="true" style="background:${escapeHtml(getCategoryColor(s.categoryId || 'IDEA'))}; transform:rotate(${tilts[idx % tilts.length]});">
            <div style="display:flex; justify-content:space-between; width:100%; font-size:0.7rem;">
              <span>${s.done ? '✅' : escapeHtml(s.emoji || '📌')}</span>
              <span class="mono-meta" style="font-size:0.6rem;">${escapeHtml(getCategoryColor(s.categoryId || 'IDEA').toUpperCase())}</span>
            </div>
            <div class="compact-sticky-thumb-title">${escapeHtml(s.text || 'Sticky note')}</div>
          </button>
        `).join('');
        el.regularNotesList.innerHTML = `
          <div class="compact-stickies-row">${thumbs}</div>
          <button type="button" class="btn btn-yellow btn-xs" data-quick-expand="true" style="margin-top:12px; width:100%; background:#111111; color:var(--lime);">
            ${expandSvg} EXPAND DESK TO SEE &amp; EDIT ALL ${smallStickies.length} SMALL STICKIES
          </button>
        `;
      }
    } else {
      el.regularNotesList.className = 'real-stickies-grid';
      el.regularNotesList.innerHTML = smallStickies.length
        ? smallStickies.map((s, idx) => `
            <article class="real-sticky-note ${s.done ? 'done-card' : ''}" style="background:${escapeHtml(getCategoryColor(s.categoryId || 'IDEA'))}; border-left:7px solid ${escapeHtml(getCategoryAccent(s.categoryId || 'IDEA'))}; transform:rotate(${tilts[idx % tilts.length]});">
              <div class="card-top-row" style="margin-bottom:2px">
                <div style="display:flex; align-items:center; gap:4px;">
                  <button type="button" class="mini-btn" data-desk-done="${s.id}" style="background:${s.done ? 'var(--lime)' : '#ffffff'}">${s.done ? '✓' : '○'}</button>
                  <span class="mono-meta" style="font-weight:700;">${escapeHtml(s.emoji || '📌')} ${escapeHtml(getCategoryLabel(s.categoryId || 'IDEA').split(' ')[0])}</span>
                </div>
                <button type="button" class="mini-btn" data-note-del="${s.id}">✕</button>
              </div>
              <textarea class="desk-sticky-input" rows="3" data-desk-sticky-edit="${s.id}" placeholder="Jot sticky note...">${escapeHtml(s.text || '')}</textarea>
              <div class="card-actions-bar" style="margin-top:2px; padding-top:5px; padding-right:16px;">
                <button type="button" class="mini-btn" data-note-toggle="${s.id}">📄 BIG</button>
                <button type="button" class="mini-btn" data-note-flux="${s.id}">⚡ FLUX</button>
                <button type="button" class="mini-btn" data-note-copy="${s.id}">📋</button>
              </div>
            </article>
          `).join('')
        : '<div class="col-empty-note">Tap 📌 + SMALL STICKY above to stick square post-its onto your expanded table.</div>';
    }

    document.querySelectorAll('[data-quick-expand]').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioFX.playPop();
        state.deskExpanded = true;
        renderAll();
      });
    });

    document.querySelectorAll('[data-desk-done]').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioFX.playPop();
        const item = state.stickies.find((s) => s.id === btn.dataset.deskDone);
        if (!item) return;
        item.done = !item.done;
        if (item.done) {
          state.xp += 4;
          recordActivity('desk_done', item.text || 'Note');
          if ((item.isBigNote || item.isPriority) && vaultApi && item.text) {
            vaultApi.suggestSaveCompleted(item.text);
          }
        }
        saveState();
        renderAll();
        showToast(item.done ? '✅ Checked off (+4 XP)!' : 'Reopened desk item');
      });
    });

    document.querySelectorAll('[data-note-copy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = state.stickies.find((s) => s.id === btn.dataset.noteCopy);
        if (!item) return;
        copyText([item.text, item.body].filter(Boolean).join('\n'), '📋 Note copied!');
      });
    });

    document.querySelectorAll('[data-desk-sticky-edit]').forEach((ta) => {
      ta.addEventListener('input', () => {
        const item = state.stickies.find((s) => s.id === ta.dataset.deskStickyEdit);
        if (!item) return;
        item.text = ta.value;
        saveState();
      });
    });

    document.querySelectorAll('[data-desk-body-edit]').forEach((ta) => {
      ta.addEventListener('input', () => {
        const item = state.stickies.find((s) => s.id === ta.dataset.deskBodyEdit);
        if (!item) return;
        item.body = ta.value;
        saveState();
      });
    });

    document.querySelectorAll('[data-note-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioFX.playPop();
        const item = state.stickies.find((s) => s.id === btn.dataset.noteToggle);
        if (!item) return;
        const nextBig = !(item.isBigNote || item.isPriority);
        item.isBigNote = nextBig;
        item.isPriority = nextBig;
        item.emoji = nextBig ? '🔥' : '📌';
        saveState();
        renderAll();
      });
    });

    document.querySelectorAll('[data-note-flux]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = state.stickies.find((s) => s.id === btn.dataset.noteFlux);
        if (!item) return;
        const combined = [item.text, item.body].filter((t) => t && t.trim()).join('\n');
        if (!combined) return;
        state.deskExpanded = false;
        el.dumpInput.value = combined;
        updateWordCounter();
        runPress();
      });
    });

    document.querySelectorAll('[data-note-expand]').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioFX.playPop();
        const key = btn.dataset.noteExpand;
        if (state.expandedTextIds.has(key)) state.expandedTextIds.delete(key);
        else state.expandedTextIds.add(key);
        renderNotesGroup();
      });
    });

    document.querySelectorAll('[data-note-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioFX.playClick();
        state.stickies = state.stickies.filter((s) => s.id !== btn.dataset.noteDel);
        saveState();
        renderAll();
      });
    });
  }

  function renderAll() {
    renderTopStats();
    applyAppearance();
    renderNotesGroup();
    renderReminders();

    const views = [el.boardView, el.canvasView, el.mindmapView, el.flowchartView, el.flashcardsView, el.infographicView].filter(Boolean);
    views.forEach((v) => v.classList.add('hidden'));

    document.querySelectorAll('.view-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === state.viewMode);
    });

    if (!state.result) {
      el.emptyState.classList.remove('hidden');
      el.askPromptSection.classList.add('hidden');
      el.sprintSection.classList.add('hidden');
      el.themeBar.classList.add('hidden');
      if (calendarApi) calendarApi.renderAll();
      return;
    }

    el.emptyState.classList.add('hidden');
    renderAskPrompts();
    renderSprint();
    renderThemes();

    if (state.viewMode === 'board') {
      el.boardView.classList.remove('hidden');
      renderBoard();
    } else if (state.viewMode === 'canvas') {
      el.canvasView.classList.remove('hidden');
      renderCanvas();
    } else if (state.viewMode === 'mindmap') {
      el.mindmapView.classList.remove('hidden');
      renderMindmap();
    } else if (state.viewMode === 'flowchart') {
      el.flowchartView.classList.remove('hidden');
      renderFlowchart();
    } else if (state.viewMode === 'flashcards') {
      el.flashcardsView.classList.remove('hidden');
      renderFlashcards();
    } else if (state.viewMode === 'infographic') {
      el.infographicView.classList.remove('hidden');
      renderInfographic();
    }
    if (calendarApi) calendarApi.renderAll();
  }

  function setupVoiceInput() {
    if (!el.voiceBtn) return;
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      el.voiceBtn.addEventListener('click', () => showToast('🎙️ Mic needs Chrome, Safari, or Edge speech support.'));
      return;
    }
    const recognition = new SpeechRec();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = 'en-US';
    let recording = false;

    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        if (event.results[i].isFinal) transcript += event.results[i][0].transcript + ' ';
      }
      if (transcript.trim() && el.dumpInput) {
        const sep = el.dumpInput.value && !el.dumpInput.value.endsWith('\n') ? '\n' : '';
        el.dumpInput.value += sep + transcript.trim();
        state.rawText = el.dumpInput.value;
        updateWordCounter();
      }
    };
    recognition.onerror = (event) => {
      recording = false;
      el.voiceBtn.classList.remove('btn-recording');
      el.voiceBtn.textContent = '🎙️ TALK TO TYPE';
      if (event.error === 'not-allowed') {
        showToast('🎙️ Allow microphone permission in your browser to dictate.');
      } else if (event.error && event.error !== 'aborted') {
        showToast(`🎙️ Mic stopped (${event.error})`);
      }
    };
    recognition.onend = () => {
      recording = false;
      el.voiceBtn.classList.remove('btn-recording');
      el.voiceBtn.textContent = '🎙️ TALK TO TYPE';
    };
    el.voiceBtn.addEventListener('click', () => {
      AudioFX.playClick();
      if (recording) { recognition.stop(); return; }
      try {
        recognition.start();
        recording = true;
        el.voiceBtn.classList.add('btn-recording');
        el.voiceBtn.textContent = '⏹ STOP MIC';
        showToast('🎙️ Listening — speak your ideas!');
      } catch (_) {
        showToast('🎙️ Could not start microphone.');
      }
    });
  }

  function exportMarkdown() {
    AudioFX.playClick();
    const lines = ['# ⚡ Mindflux Desk & Studio Copy', ''];
    const bigs = state.stickies.filter((s) => s.isBigNote || s.isPriority);
    const smalls = state.stickies.filter((s) => !s.isBigNote && !s.isPriority);
    if (bigs.length) {
      lines.push('## Important Big Notes');
      bigs.forEach((b) => lines.push(`- [${b.done ? 'x' : ' '}] ${b.text}${b.body ? ` — ${b.body}` : ''}`));
      lines.push('');
    }
    if (smalls.length) {
      lines.push('## Small Sticky Notes');
      smalls.forEach((s) => lines.push(`- [${s.done ? 'x' : ' '}] ${s.text}`));
      lines.push('');
    }
    if (state.result) {
      if (state.result.microSprint) lines.push(`**#1 Next Move:** ${state.result.microSprint.title}`, '');
      lines.push('## Action Cards');
      state.result.actions.forEach((a) => lines.push(`- [${a.done ? 'x' : ' '}] ${a.title} *(${a.theme.label})*`));
      lines.push('', '## Catchy Hooks');
      state.result.hooks.forEach((h) => lines.push(`- **${h.tag}:** "${h.title}"`));
      if (state.result.parking?.length) {
        lines.push('', '## Questions & Fog');
        state.result.parking.forEach((p) => lines.push(`- ${p.title}`));
      }
      if (state.result.flowchartSteps?.length) {
        lines.push('', '## Flowchart Steps');
        state.result.flowchartSteps.forEach((s, i) => lines.push(`${i + 1}. [${s.role}] ${s.title}`));
      }
    }
    const out = lines.join('\n').trim();
    if (!out || out === '# ⚡ Mindflux Desk & Studio Copy') {
      showToast('Add a sticky or flux a dump first!');
      return;
    }
    copyText(out, '📋 Copied all boards & notes!');
  }

  function bindEvents() {
    el.dumpInput.addEventListener('input', () => {
      state.rawText = el.dumpInput.value;
      updateWordCounter();
      saveState();
    });
    el.dumpInput.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        runPress();
      }
    });

    el.pressBtn.addEventListener('click', runPress);
    el.clearInputBtn.addEventListener('click', () => {
      AudioFX.playClick();
      el.dumpInput.value = '';
      state.rawText = '';
      state.result = null;
      resetTimer();
      updateWordCounter();
      saveState();
      renderAll();
    });

    document.querySelectorAll('.view-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioFX.playClick();
        state.viewMode = btn.dataset.view;
        saveState();
        renderAll();
      });
    });

    if (el.openTableSettingsBtn) {
      el.openTableSettingsBtn.addEventListener('click', () => {
        AudioFX.playClick();
        renderSettingsModal();
        el.settingsModal.classList.remove('hidden');
      });
    }

    if (el.openBoardSettingsBtn) {
      el.openBoardSettingsBtn.addEventListener('click', () => {
        AudioFX.playClick();
        renderSettingsModal();
        el.settingsModal.classList.remove('hidden');
      });
    }

    if (el.toggleReminderFormBtn && el.reminderComposerForm) {
      el.toggleReminderFormBtn.addEventListener('click', () => {
        AudioFX.playClick();
        el.reminderComposerForm.classList.toggle('hidden');
        if (!el.reminderComposerForm.classList.contains('hidden') && el.remDateTimeInput && !el.remDateTimeInput.value) {
          el.remDateTimeInput.value = toLocalDatetimeValue(new Date(Date.now() + 60 * 60000));
        }
      });
    }

    if (el.reminderComposerForm) {
      el.reminderComposerForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = el.remTitleInput?.value.trim() || '';
        const note = el.remNoteInput?.value.trim() || '';
        const dtVal = el.remDateTimeInput?.value;
        const dueAt = dtVal ? new Date(dtVal) : new Date(Date.now() + 60 * 60000);
        const res = addReminderRecord({ emoji: '⏰', title, note, dueAt });
        if (res.duplicate) {
          showToast('🛑 Already in your active reminders — no duplicates!');
          return;
        }
        if (!res.added) return;
        AudioFX.playPop();
        if (el.remTitleInput) el.remTitleInput.value = '';
        if (el.remNoteInput) el.remNoteInput.value = '';
        el.reminderComposerForm.classList.add('hidden');
        state.xp += 5;
        saveState();
        renderAll();
        showToast(`🔔 Reminder set for ${formatExactDateTime(dueAt)} (+5 XP)!`);
      });
    }

    if (el.clearDoneRemindersBtn) {
      el.clearDoneRemindersBtn.addEventListener('click', () => {
        const doneCount = state.reminders.filter((r) => r.done).length;
        if (!doneCount) return;
        AudioFX.playClick();
        state.reminders = state.reminders.filter((r) => !r.done);
        saveState();
        renderAll();
        showToast(`🧹 Removed ${doneCount} completed reminder${doneCount === 1 ? '' : 's'}!`);
      });
    }

    if (el.expandBoardBtn) {
      el.expandBoardBtn.addEventListener('click', () => {
        AudioFX.playPop();
        state.boardExpanded = !state.boardExpanded;
        renderAll();
      });
    }

    if (el.copyAllDeskBtn) {
      el.copyAllDeskBtn.addEventListener('click', () => {
        const all = state.stickies.map((s) => `${s.isBigNote ? '[IMPORTANT]' : '[STICKY]'} ${s.text}${s.body ? ` — ${s.body}` : ''}`).join('\n');
        if (!all) { showToast('Nothing on desk yet!'); return; }
        copyText(all, '📋 Copied all stickies & notes!');
      });
    }

    if (el.copySprintBtn) {
      el.copySprintBtn.addEventListener('click', () => {
        if (state.result?.microSprint) copyText(state.result.microSprint.title, '📋 Sprint task copied!');
      });
    }

    const triggerSpark = () => {
      const sparks = [
        '🦖 Dino Challenge: Draw or sketch your idea like a comic book cover!',
        '🚀 Astronaut Quest: Pick ONE tiny sticky and beat it in 3 minutes!',
        '🎨 Rainbow Mix: Combine two ideas into a cool invention!',
        '🏆 High-Five Mission: Teach what you learned to someone else in 30 seconds!',
      ];
      const pick = sparks[Math.floor(Math.random() * sparks.length)];
      AudioFX.playPop();
      launchConfetti(28);
      state.xp += 5;
      saveState();
      renderTopStats();
      showToast(`${pick} (+5 XP)`);
    };

    if (el.funSparkBtn) el.funSparkBtn.addEventListener('click', triggerSpark);
    if (el.funSparkHeaderBtn) el.funSparkHeaderBtn.addEventListener('click', triggerSpark);
    if (el.openGuideBtn) el.openGuideBtn.addEventListener('click', () => { AudioFX.playPop(); openOnboarding(0); });
    if (el.helpGuideBtn) el.helpGuideBtn.addEventListener('click', () => { AudioFX.playPop(); openOnboarding(0); });
    if (el.onboardRetypeBtn) el.onboardRetypeBtn.addEventListener('click', () => { AudioFX.playPop(); startWebDemoTypewriter(); });
    if (el.replayGuideBtn) el.replayGuideBtn.addEventListener('click', () => {
      AudioFX.playPop();
      el.settingsModal.classList.add('hidden');
      openOnboarding(0);
    });
    if (el.skipOnboardingBtn) el.skipOnboardingBtn.addEventListener('click', () => { AudioFX.playClick(); finishOnboarding(false); });
    if (el.skipShowcaseBtn) el.skipShowcaseBtn.addEventListener('click', stopWebShowcase);
    if (el.onboardAcYesBtn) el.onboardAcYesBtn.addEventListener('click', () => {
      AudioFX.playPop();
      state.settings.autoCorrect = true;
      applyAutoCorrect();
      saveState();
      showToast('✍️ Auto-Correct & Spellcheck turned ON!');
    });
    if (el.onboardAcNoBtn) el.onboardAcNoBtn.addEventListener('click', () => {
      AudioFX.playClick();
      state.settings.autoCorrect = false;
      applyAutoCorrect();
      saveState();
      showToast('✍️ Auto-Correct & Spellcheck turned OFF.');
    });
    if (el.autoCorrectToggleBtn) el.autoCorrectToggleBtn.addEventListener('click', () => {
      AudioFX.playClick();
      state.settings.autoCorrect = !(state.settings.autoCorrect !== false);
      applyAutoCorrect();
      saveState();
      showToast(state.settings.autoCorrect ? '✍️ Auto-Correct: ON' : '✍️ Auto-Correct: OFF');
    });
    if (el.onboardBackBtn) el.onboardBackBtn.addEventListener('click', () => {
      AudioFX.playClick();
      state.onboardingStep = Math.max(0, state.onboardingStep - 1);
      renderOnboardingModal();
    });
    if (el.onboardNextBtn) el.onboardNextBtn.addEventListener('click', () => {
      if (state.onboardingStep < ONBOARDING_STEPS.length - 1) {
        AudioFX.playPop();
        state.onboardingStep += 1;
        renderOnboardingModal();
      } else {
        AudioFX.playVictory();
        finishOnboarding(true);
      }
    });
    if (el.onboardOpenSettingsBtn) el.onboardOpenSettingsBtn.addEventListener('click', () => {
      AudioFX.playPop();
      finishOnboarding(false);
      renderSettingsModal();
      el.settingsModal.classList.remove('hidden');
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && (state.deskExpanded || state.boardExpanded)) {
        state.deskExpanded = false;
        state.boardExpanded = false;
        renderAll();
      }
    });

    if (el.expandDeskBtn) {
      el.expandDeskBtn.addEventListener('click', () => {
        AudioFX.playPop();
        state.deskExpanded = !state.deskExpanded;
        renderAll();
      });
    }

    document.querySelectorAll('[data-flux-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioFX.playClick();
        state.fluxSaveMode = btn.dataset.fluxTarget || 'board';
        document.querySelectorAll('[data-flux-target]').forEach((b) => {
          b.classList.toggle('active', b.dataset.fluxTarget === state.fluxSaveMode);
        });
      });
    });

    if (el.deskSearchInput) {
      el.deskSearchInput.addEventListener('input', () => {
        state.deskSearch = el.deskSearchInput.value;
        renderNotesGroup();
      });
    }

    if (el.deskMiniTimerBtn) {
      el.deskMiniTimerBtn.addEventListener('click', () => {
        el.timerToggleBtn.click();
      });
    }

    if (el.clearDoneDeskBtn) {
      el.clearDoneDeskBtn.addEventListener('click', () => {
        AudioFX.playPop();
        const before = state.stickies.length;
        state.stickies = state.stickies.filter((s) => !s.done);
        const removed = before - state.stickies.length;
        saveState();
        renderAll();
        if (removed > 0) showToast(`🧹 Swept ${removed} completed item(s) off desk!`);
      });
    }

    if (el.addSmallStickyBtn) {
      el.addSmallStickyBtn.addEventListener('click', () => {
        AudioFX.playClick();
        const wasHidden = el.noteComposerForm.classList.contains('hidden');
        if (!wasHidden && !composerIsBigNote) {
          el.noteComposerForm.classList.add('hidden');
        } else {
          setComposerMode(false);
          el.noteComposerForm.classList.remove('hidden');
          el.noteTitleInput.focus();
        }
      });
    }

    if (el.addBigNoteBtn) {
      el.addBigNoteBtn.addEventListener('click', () => {
        AudioFX.playClick();
        const wasHidden = el.noteComposerForm.classList.contains('hidden');
        if (!wasHidden && composerIsBigNote) {
          el.noteComposerForm.classList.add('hidden');
        } else {
          setComposerMode(true);
          el.noteComposerForm.classList.remove('hidden');
          el.noteTitleInput.focus();
        }
      });
    }

    if (el.modeSmallStickyBtn) {
      el.modeSmallStickyBtn.addEventListener('click', () => {
        AudioFX.playClick();
        setComposerMode(false);
      });
    }
    if (el.modeBigNoteBtn) {
      el.modeBigNoteBtn.addEventListener('click', () => {
        AudioFX.playClick();
        setComposerMode(true);
      });
    }

    el.noteComposerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = el.noteTitleInput.value.trim();
      const body = composerIsBigNote && el.noteBodyInput ? el.noteBodyInput.value.trim() : '';
      if (!text && !body) return;
      const catId = el.noteCategorySelect.value || 'IDEA';
      const isBig = composerIsBigNote;
      const finalText = text || body;
      const k = normKey(finalText);
      if (k && state.stickies.some((s) => Boolean(s.isBigNote) === Boolean(isBig) && normKey(s.text) === k)) {
        AudioFX.playClick();
        showToast('⚠️ Already on your desk — no duplicates!');
        return;
      }
      AudioFX.playPop();
      state.stickies.unshift({
        id: Engine.uid('desk'),
        emoji: isBig ? '🔥' : Engine.smartEmoji(finalText, catId),
        categoryId: catId,
        text: finalText,
        body: isBig ? body : '',
        stamp: null,
        isPriority: isBig,
        isBigNote: isBig,
        done: false,
      });
      state.deskPositions = {};
      state.xp += 5;
      el.noteTitleInput.value = '';
      if (el.noteBodyInput) el.noteBodyInput.value = '';
      el.noteComposerForm.classList.add('hidden');
      saveState();
      renderAll();
      showToast(isBig ? '📄 Big important note added (+5 XP)!' : '📌 Small sticky stuck to desk (+5 XP)!');
    });

    el.twistBtn.addEventListener('click', triggerSparkBooster);
    el.moodBtn.addEventListener('click', () => {
      AudioFX.playClick();
      state.moodIdx = (state.moodIdx + 1) % MOODS.length;
      renderTopStats();
      showToast(`${MOODS[state.moodIdx].label}: ${MOODS[state.moodIdx].tip}`);
    });
    el.breatheBtn.addEventListener('click', () => {
      AudioFX.playClick();
      el.breatheModal.classList.remove('hidden');
      startBreatheCycle();
    });
    el.closeBreatheBtn.addEventListener('click', () => {
      AudioFX.playClick();
      clearInterval(breatheInterval);
      el.breatheModal.classList.add('hidden');
    });
    el.fcPrevBtn.addEventListener('click', () => {
      AudioFX.playClick();
      state.flashcardIdx -= 1;
      state.flashcardFlipped = false;
      renderFlashcards();
    });
    el.fcNextBtn.addEventListener('click', () => {
      AudioFX.playClick();
      state.flashcardIdx += 1;
      state.flashcardFlipped = false;
      renderFlashcards();
    });
    el.fcGotItBtn.addEventListener('click', () => {
      AudioFX.playPop();
      state.xp += 10;
      state.flashcardIdx += 1;
      state.flashcardFlipped = false;
      saveState();
      renderTopStats();
      renderFlashcards();
      showToast('✅ Mastered card! +10 XP');
    });
    el.copyMermaidBtn.addEventListener('click', () => {
      if (!state.result?.flowchartSteps?.length) return;
      const lines = ['flowchart TD'];
      state.result.flowchartSteps.forEach((s, i) => {
        const clean = s.title.replace(/["[\](){}]/g, '');
        const node = s.shape === 'pill' ? `N${i}(["${clean}"])` : s.shape === 'decision' ? `N${i}{"${clean}"}` : `N${i}["${clean}"]`;
        lines.push(`  ${node}`);
        if (i > 0) lines.push(`  N${i - 1} --> N${i}`);
      });
      copyText(lines.join('\n'), '📊 Mermaid flowchart copied!');
    });

    el.coffeeBtn.addEventListener('click', () => {
      AudioFX.playPop();
      state.sips += 1;
      state.xp += 2;
      saveState();
      el.sipCount.textContent = String(state.sips);
      renderTopStats();
      showToast(SIP_QUIPS[state.sips % SIP_QUIPS.length]);
    });

    el.ambientBtn.addEventListener('click', () => {
      AudioFX.playClick();
      renderAmbientModal();
      if (el.ambientModal) el.ambientModal.classList.remove('hidden');
    });
    if (el.closeAmbientBtn) {
      el.closeAmbientBtn.addEventListener('click', () => {
        AudioFX.playClick();
        el.ambientModal.classList.add('hidden');
      });
    }
    if (el.ambientModal) {
      el.ambientModal.addEventListener('click', (e) => {
        if (e.target === el.ambientModal) el.ambientModal.classList.add('hidden');
      });
    }
    if (el.ambientVolumeSlider) {
      el.ambientVolumeSlider.addEventListener('input', () => {
        const val = Number(el.ambientVolumeSlider.value) || 45;
        state.settings.ambientVol = val;
        if (el.ambientVolumePct) el.ambientVolumePct.textContent = `${val}%`;
        AudioFX.setAmbientVolume(val / 100);
        saveState();
      });
    }
    if (el.ambientNextBtn) {
      el.ambientNextBtn.addEventListener('click', () => {
        AudioFX.playClick();
        const playable = AMBIENT_TRACKS.filter((t) => t.id !== 'off');
        const curIdx = playable.findIndex((t) => t.id === (AudioFX.ambientActive ? AudioFX.ambientTrack : ''));
        const next = playable[(curIdx + 1) % playable.length];
        const volNorm = (Number(state.settings.ambientVol) || 45) / 100;
        const playing = AudioFX.setAmbientTrack(next.id, volNorm);
        state.settings.ambientTrack = playing ? next.id : 'off';
        saveState();
        updateAmbientButton();
        renderAmbientModal();
        showToast(playing ? `${next.icon} ${next.label} playing!` : '🔇 Focus sound paused');
      });
    }

    el.settingsBtn.addEventListener('click', () => {
      AudioFX.playClick();
      renderSettingsModal();
      el.settingsModal.classList.remove('hidden');
    });
    el.colorLegendStrip.addEventListener('click', () => {
      AudioFX.playClick();
      renderSettingsModal();
      el.settingsModal.classList.remove('hidden');
    });
    el.closeSettingsBtn.addEventListener('click', () => {
      AudioFX.playClick();
      el.settingsModal.classList.add('hidden');
    });
    el.settingsModal.addEventListener('click', (e) => {
      if (e.target === el.settingsModal) el.settingsModal.classList.add('hidden');
    });
    el.resetColorsBtn.addEventListener('click', () => {
      AudioFX.playPop();
      state.settings.categoryColors = defaultColorsMap();
      applyAppearance();
      saveState();
      renderSettingsModal();
      renderAll();
      showToast('↺ Restored cool-toned category defaults');
    });

    el.soundToggleBtn.addEventListener('click', () => {
      state.soundEnabled = !state.soundEnabled;
      AudioFX.setEnabled(state.soundEnabled);
      if (state.soundEnabled) AudioFX.playPop();
      saveState();
      renderTopStats();
    });

    el.exportMdBtn.addEventListener('click', exportMarkdown);
    el.timerToggleBtn.addEventListener('click', toggleTimer);
    document.querySelectorAll('.timer-preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => setSprintMinutes(Number(btn.dataset.mins)));
    });
    el.sprintDoneBtn.addEventListener('click', () => {
      if (state.result?.microSprint) {
        resetTimer();
        toggleActionDone(state.result.microSprint.actionId);
      }
    });

    el.quickActionForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = el.quickActionInput.value.trim();
      if (!val || !state.result) return;
      const k = normKey(val);
      if (k && state.result.actions.some((a) => normKey(a.title) === k)) {
        AudioFX.playClick();
        showToast('⚠️ Action already on board — no duplicates!');
        return;
      }
      AudioFX.playPop();
      state.result.actions.unshift({
        id: Engine.uid('act'),
        emoji: Engine.smartEmoji(val, 'IDEA'),
        title: val.charAt(0).toUpperCase() + val.slice(1),
        raw: val,
        theme: { id: 'IDEA', emoji: '🔮', label: 'Wildcard', color: 'frost' },
        badge: 'QUICK ADD',
        tone: 'lime',
        sprintScore: 85,
        done: false,
        stamp: null,
        branches: [],
      });
      el.quickActionInput.value = '';
      saveState();
      renderAll();
    });

    el.remixHooksBtn.addEventListener('click', remixHooks);
    el.addStickyBtn.addEventListener('click', addStickyNote);
    el.tidyCanvasBtn.addEventListener('click', tidyDesk);

    el.stampKit.querySelectorAll('.stamp-tool-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioFX.playClick();
        state.activeStampTool = btn.dataset.stamp;
        el.stampKit.querySelectorAll('.stamp-tool-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        if (state.activeStampTool !== 'NONE') {
          showToast(`Tap any desk card to stamp "${state.activeStampTool}"!`);
        }
      });
    });

    el.addMindNodeBtn.addEventListener('click', () => {
      if (!state.result) return;
      AudioFX.playPop();
      const text = window.prompt('New branch idea:', 'Explore a bold angle');
      if (!text || !text.trim()) return;
      if (state.result.mindmapNodes.some((n) => normKey(n.title) === normKey(text))) {
        showToast('⚠️ Mindmap branch already exists!');
        return;
      }
      state.result.mindmapNodes.push({
        id: Engine.uid('mm'),
        parentId: 'root',
        kind: 'BRANCH',
        categoryId: 'IDEA',
        title: text.trim(),
        x: 160 + Math.floor(Math.random() * 480),
        y: 220,
      });
      saveState();
      renderMindmap();
    });
    el.reorgMindmapBtn.addEventListener('click', () => reorganizeMindmap(false));

    el.addFlowStepBtn.addEventListener('click', () => {
      if (!state.result) return;
      AudioFX.playPop();
      const text = window.prompt('Flowchart step:', 'Verify output with user');
      if (!text || !text.trim()) return;
      if (state.result.flowchartSteps.some((s) => normKey(s.title) === normKey(text))) {
        showToast('⚠️ Flow step already exists!');
        return;
      }
      state.result.flowchartSteps.splice(Math.max(1, state.result.flowchartSteps.length - 1), 0, {
        id: Engine.uid('flow'),
        shape: 'step',
        role: 'CUSTOM STEP',
        categoryId: 'BUILD',
        title: text.trim(),
      });
      saveState();
      renderFlowchart();
    });

    el.resetFlowBtn.addEventListener('click', () => {
      if (!state.result) return;
      AudioFX.playPop();
      state.result.flowchartSteps = Engine.buildFlowchart(state.result);
      saveState();
      renderFlowchart();
      showToast('↺ Rebuilt flowchart from brain dump!');
    });

    el.copyInfographicBtn.addEventListener('click', exportMarkdown);
    el.printInfographicBtn.addEventListener('click', () => window.print());
  }

  const ONBOARDING_DEMO_PROMPT = [
    '🌱 LOW PRIORITY → Sticky Note: Feed puppy & organize desk',
    '⭐ MEDIUM PRIORITY → Big Note: Build science volcano poster Friday',
    '🔥 HIGH PRIORITY → Hero Board: Finish math workbook pages at 5pm',
  ].join('\n');

  let demoTypingTimer = null;
  let demoHoldTimer = null;
  let stashedDumpBeforeDemo = null;

  function setDemoPhaseBadge(text) {
    if (el.onboardPhaseBadge) el.onboardPhaseBadge.textContent = text;
  }

  function syncDemoPreview(text) {
    if (el.onboardTypedPreview) {
      el.onboardTypedPreview.textContent = text ? `${text}▌` : 'Clean blank slate — click ↺ REPLAY or continue...';
    }
    const lineCount = String(text || '').split('\n').filter((l) => l.trim().length > 0).length;
    if (el.onboardPriorityChips) {
      el.onboardPriorityChips.querySelectorAll('[data-prio-chip]').forEach((chip) => {
        const req = Number(chip.dataset.prioChip || 99);
        chip.classList.toggle('active', lineCount >= req || !text);
      });
    }
  }

  function clearDemoTimers() {
    if (demoTypingTimer) { clearInterval(demoTypingTimer); demoTypingTimer = null; }
    if (demoHoldTimer) { clearTimeout(demoHoldTimer); demoHoldTimer = null; }
  }

  function startWebDemoTypewriter() {
    clearDemoTimers();
    const curVal = el.dumpInput?.value || '';
    if (stashedDumpBeforeDemo === null && curVal && !ONBOARDING_DEMO_PROMPT.startsWith(curVal)) {
      stashedDumpBeforeDemo = curVal;
    }
    let idx = 0;
    setDemoPhaseBadge('TYPING DEMO...');
    if (el.dumpInput) el.dumpInput.value = '';
    updateWordCounter();
    syncDemoPreview('');

    demoTypingTimer = setInterval(() => {
      idx = Math.min(ONBOARDING_DEMO_PROMPT.length, idx + 3);
      const slice = ONBOARDING_DEMO_PROMPT.slice(0, idx);
      if (el.dumpInput) el.dumpInput.value = slice;
      updateWordCounter();
      syncDemoPreview(slice);
      if (idx >= ONBOARDING_DEMO_PROMPT.length) {
        clearInterval(demoTypingTimer);
        demoTypingTimer = null;
        setDemoPhaseBadge('HOLDING PREVIEW...');
        demoHoldTimer = setTimeout(() => {
          setDemoPhaseBadge('BACKSPACE CLEARING...');
          demoTypingTimer = setInterval(() => {
            const val = el.dumpInput?.value || '';
            if (!val.length) {
              clearDemoTimers();
              const restore = stashedDumpBeforeDemo !== null ? stashedDumpBeforeDemo : '';
              stashedDumpBeforeDemo = null;
              if (el.dumpInput) el.dumpInput.value = restore;
              state.rawText = restore;
              updateWordCounter();
              syncDemoPreview('');
              setDemoPhaseBadge('CLEAN SLATE READY');
              return;
            }
            const next = val.slice(0, Math.max(0, val.length - 3));
            if (el.dumpInput) el.dumpInput.value = next;
            updateWordCounter();
            syncDemoPreview(next);
          }, 16);
        }, 2200);
      }
    }, 22);
  }

  function eraseWebDemoBackwards() {
    clearDemoTimers();
    const restoreVal = stashedDumpBeforeDemo !== null ? stashedDumpBeforeDemo : '';
    stashedDumpBeforeDemo = null;
    const curVal = el.dumpInput?.value || '';
    const isDemoText = curVal && (ONBOARDING_DEMO_PROMPT.startsWith(curVal) || curVal === ONBOARDING_DEMO_PROMPT);
    if (!isDemoText) {
      if (restoreVal && el.dumpInput) el.dumpInput.value = restoreVal;
      state.rawText = el.dumpInput?.value || '';
      updateWordCounter();
      syncDemoPreview('');
      setDemoPhaseBadge('CLEAN SLATE READY');
      saveState();
      return;
    }

    setDemoPhaseBadge('BACKSPACE CLEARING...');
    demoTypingTimer = setInterval(() => {
      const val = el.dumpInput?.value || '';
      if (!val.length) {
        clearDemoTimers();
        if (el.dumpInput) el.dumpInput.value = restoreVal;
        state.rawText = restoreVal;
        updateWordCounter();
        syncDemoPreview('');
        setDemoPhaseBadge('CLEAN SLATE READY');
        saveState();
        showToast('⚡ Let\'s Flux It! Blank studio ready.');
        return;
      }
      const next = val.slice(0, Math.max(0, val.length - 4));
      if (el.dumpInput) el.dumpInput.value = next;
      updateWordCounter();
      syncDemoPreview(next);
    }, 15);
  }

  const ONBOARDING_STEPS = [
    {
      badge: '01 / 04 · PRIORITY POWER-UPS',
      emoji: '⚡',
      accent: '#D9FF42',
      title: 'Turn Big Ideas Into Fun Quests!',
      summary: 'Mindflux sorts your ideas by how urgent they are: Low Priority becomes a Sticky Note, Medium Priority becomes a Big Note, and High Priority lands on your Hero Quest Board!',
      highlights: [],
    },
    {
      badge: '02 / 04 · STICKIES & BIG NOTES',
      emoji: '📌',
      accent: '#CFE8FF',
      title: 'Neat Cards That Never Get Messy!',
      summary: 'Short notes show up right away, while super long ideas cut off cleanly at two lines with an Expand button only on long ones so your desk stays easy to read.',
      highlights: [
        'Quick reminders stick to mini squares until you click Expand Desk.',
        'Big goals live on 2-column Big Notes with color codes for School, Games, Pets & Friends!'
      ],
    },
    {
      badge: '03 / 04 · DESIGN YOUR ROOM',
      emoji: '🎨',
      accent: '#E3D5FF',
      title: 'Pick Chalkboards, Desk Woods & Colors',
      summary: 'Tap 🎨 COLORS & ROOM (top right) or the tray under your board to swap between Whiteboard, School Chalkboard, or Galaxy Neon, plus snowy winters & favorite pastel colors!',
      highlights: [
        'Try ⬜ Classroom Whiteboard, 🟩 School Chalkboard, or 🌌 Galaxy Neon Board.',
        'Tap ? in the top bar anytime to replay this walkthrough!'
      ],
    },
    {
      badge: '04 / 04 · TIMERS & MINI GAMES',
      emoji: '🚀',
      accent: '#D9F9EC',
      title: 'Never Forget Chores, Sports or Homework!',
      summary: 'Mention a time or place (like "soccer at 5pm") and Mindflux sets an exact timer reminder with 🧹 REMOVE DONE cleanup. Hit LETS FLUX IT to watch all 3 demo tiers in action!',
      highlights: [
        'Explore Missions, Mindmap, Step Path, Flash Cards, and Posters!',
        'Watch Low, Medium, and High examples play live & backwards-erase clean!'
      ],
    },
  ];

  function renderOnboardingModal() {
    if (!el.onboardingModal) return;
    const step = ONBOARDING_STEPS[state.onboardingStep] || ONBOARDING_STEPS[0];
    el.onboardBadge.textContent = step.badge;
    el.onboardBadge.style.background = step.accent;
    el.onboardBadge.style.color = '#111111';
    el.onboardBadge.style.border = '1.8px solid #111111';
    el.onboardEmoji.textContent = step.emoji;
    el.onboardEmoji.style.background = step.accent;
    el.onboardTitle.textContent = step.title;
    el.onboardSummary.textContent = step.summary;
    const isDemoStep = state.onboardingStep === 0;
    if (el.onboardDemoBox) el.onboardDemoBox.classList.toggle('hidden', !isDemoStep);
    if (el.onboardHighlights) {
      el.onboardHighlights.classList.toggle('hidden', isDemoStep);
      el.onboardHighlights.innerHTML = step.highlights.map((h) => `<div>✦ ${escapeHtml(h)}</div>`).join('');
    }
    el.onboardDots.innerHTML = ONBOARDING_STEPS.map((_, idx) => `<span class="onboard-dot ${idx === state.onboardingStep ? 'active' : ''}" data-onboard-dot="${idx}"></span>`).join('');
    el.onboardDots.querySelectorAll('[data-onboard-dot]').forEach((dot) => {
      dot.addEventListener('click', () => {
        AudioFX.playClick();
        state.onboardingStep = Number(dot.dataset.onboardDot || 0);
        renderOnboardingModal();
      });
    });
    if (el.onboardBackBtn) el.onboardBackBtn.classList.toggle('hidden', state.onboardingStep === 0);
    if (el.onboardOpenSettingsBtn) el.onboardOpenSettingsBtn.classList.toggle('hidden', state.onboardingStep !== 2);
    if (el.onboardNextBtn) {
      el.onboardNextBtn.textContent = state.onboardingStep === ONBOARDING_STEPS.length - 1 ? '⚡ LETS FLUX IT' : 'NEXT STEP →';
    }
    applyAutoCorrect();
  }

  function openOnboarding(stepIdx = 0) {
    if (!el.onboardingModal) return;
    state.onboardingStep = stepIdx;
    renderOnboardingModal();
    el.onboardingModal.classList.remove('hidden');
    startWebDemoTypewriter();
  }

  let showcaseCancelToken = 0;
  let stashedResultBeforeShowcase = undefined;

  const sleepMs = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function stopWebShowcase() {
    showcaseCancelToken += 1;
    isShowcaseRunning = false;
    state.stickies = state.stickies.filter((s) => s.id !== 'demo_showcase_item');
    if (stashedResultBeforeShowcase !== undefined) {
      state.result = stashedResultBeforeShowcase;
      stashedResultBeforeShowcase = undefined;
    }
    const restoreVal = stashedDumpBeforeDemo !== null ? stashedDumpBeforeDemo : '';
    stashedDumpBeforeDemo = null;
    if (el.dumpInput) el.dumpInput.value = restoreVal;
    state.rawText = restoreVal;
    updateWordCounter();
    if (el.showcasePill) el.showcasePill.classList.add('hidden');
    saveState();
    renderAll();
    showToast('⚡ Blank studio ready!');
  }

  async function runWebPostTutorialShowcase() {
    clearDemoTimers();
    showcaseCancelToken += 1;
    const token = showcaseCancelToken;
    isShowcaseRunning = true;

    const restoreRaw = stashedDumpBeforeDemo !== null ? stashedDumpBeforeDemo : '';
    stashedDumpBeforeDemo = null;
    if (stashedResultBeforeShowcase === undefined) {
      stashedResultBeforeShowcase = state.result;
    }
    const restoreResult = stashedResultBeforeShowcase;

    state.stickies = state.stickies.filter((s) => s.id !== 'demo_showcase_item');
    if (el.dumpInput) el.dumpInput.value = '';
    updateWordCounter();

    const tiers = [
      {
        label: '🎬 DEMO 1/3 · 🌱 LOW PRIORITY → STICKY NOTE',
        text: '🌱 LOW PRIORITY: Feed puppy & organize desk',
        mode: 'sticky',
        title: 'Feed puppy & organize desk',
        catId: 'MONEY',
      },
      {
        label: '🎬 DEMO 2/3 · ⭐ MEDIUM PRIORITY → BIG NOTE',
        text: '⭐ MEDIUM PRIORITY: Build science volcano poster Friday',
        mode: 'bignote',
        title: 'Build science volcano poster Friday',
        catId: 'BUILD',
      },
      {
        label: '🎬 DEMO 3/3 · 🔥 HIGH PRIORITY → HERO BOARD',
        text: '🔥 HIGH PRIORITY: Finish math workbook pages at 5pm',
        mode: 'board',
        title: 'Finish math workbook pages at 5pm',
        catId: 'BUILD',
      },
    ];

    if (el.showcasePill) el.showcasePill.classList.remove('hidden');

    for (const tier of tiers) {
      if (showcaseCancelToken !== token) return;
      if (el.showcaseLabel) el.showcaseLabel.textContent = tier.label;

      // 1. Forward typewriter into Brain Dump input
      for (let i = 3; i <= tier.text.length; i += 3) {
        if (showcaseCancelToken !== token) return;
        if (el.dumpInput) el.dumpInput.value = tier.text.slice(0, i);
        updateWordCounter();
        await sleepMs(22);
      }
      if (showcaseCancelToken !== token) return;
      if (el.dumpInput) el.dumpInput.value = tier.text;
      updateWordCounter();

      // 2. Materialize onto Sticky / Big Note / Studio Board
      AudioFX.playPop();
      if (tier.mode === 'sticky') {
        state.stickies.unshift({
          id: 'demo_showcase_item', emoji: '🍵', categoryId: tier.catId,
          text: tier.title, body: '', stamp: null, isPriority: false, isBigNote: false, done: false,
        });
        renderNotesGroup();
      } else if (tier.mode === 'bignote') {
        state.stickies.unshift({
          id: 'demo_showcase_item', emoji: '⚡', categoryId: tier.catId,
          text: tier.title, body: 'Medium tasks appear as ruled 2-column Big Notes.',
          stamp: null, isPriority: true, isBigNote: true, done: false,
        });
        renderNotesGroup();
      } else {
        const synth = Engine.synthesize(tier.title);
        if (!synth.actions.length) {
          const fallbackAction = {
            id: 'demo_board_action',
            emoji: '🔥',
            title: tier.title,
            tone: 'coral',
            badge: 'HIGH PRIORITY',
            theme: { id: 'BUILD', label: '🛠️ Build & Ship' },
            done: false,
            branches: [],
          };
          synth.actions = [fallbackAction];
          synth.microSprint = fallbackAction;
        }
        state.result = synth;
        renderAll();
      }

      // 3. Hold visibly so user sees each tier land & hold briefly
      await sleepMs(1050);
      if (showcaseCancelToken !== token) return;

      // 4. Backwards typewriter erase + clean removal
      while (el.dumpInput && el.dumpInput.value.length > 0) {
        if (showcaseCancelToken !== token) return;
        const cur = el.dumpInput.value;
        el.dumpInput.value = cur.slice(0, Math.max(0, cur.length - 4));
        updateWordCounter();
        await sleepMs(16);
      }
      state.stickies = state.stickies.filter((s) => s.id !== 'demo_showcase_item');
      if (tier.mode === 'board') {
        state.result = restoreResult;
      }
      renderAll();
      await sleepMs(160);
    }

    if (showcaseCancelToken !== token) return;
    isShowcaseRunning = false;
    state.stickies = state.stickies.filter((s) => s.id !== 'demo_showcase_item');
    state.result = restoreResult;
    stashedResultBeforeShowcase = undefined;
    if (el.dumpInput) el.dumpInput.value = restoreRaw;
    state.rawText = restoreRaw;
    updateWordCounter();
    if (el.showcasePill) el.showcasePill.classList.add('hidden');
    saveState();
    renderAll();
    AudioFX.playVictory();
    showToast('⚡ Low, Medium & High demoed & cleared!');
  }

  function finishOnboarding(runShowcase = false) {
    if (!el.onboardingModal) return;
    state.onboardingDone = true;
    el.onboardingModal.classList.add('hidden');
    if (runShowcase) {
      saveState();
      runWebPostTutorialShowcase();
    } else {
      saveState();
      eraseWebDemoBackwards();
    }
  }

  function exposeAgentBridge() {
    window.MindfluxAppBridge = {
      getSnapshot() {
        const actions = (state.result && state.result.actions) || [];
        const stickiesCount = state.stickies.filter((s) => !s.isBigNote).length;
        const bigNotesCount = state.stickies.filter((s) => Boolean(s.isBigNote)).length;
        const doneStickiesCount = state.stickies.filter((s) => s.done).length;
        const pendingReminders = (state.reminders || []).filter((r) => !r.done);
        const doneRemindersCount = (state.reminders || []).filter((r) => r.done).length;
        return {
          xp: state.xp,
          rank: getRankTitle(state.xp),
          stickiesCount,
          bigNotesCount,
          doneStickiesCount,
          missionsTotal: actions.length,
          missionsDone: actions.filter((a) => a.done).length,
          pendingReminders,
          doneRemindersCount,
          unfinishedMissions: actions.filter((a) => !a.done).map((a) => a.title),
          topKeywords: (state.result && state.result.keywords) || [],
          activityLog: state.activityLog || [],
          ambientTrack: state.settings.ambientTrack || 'off',
        };
      },
      isAutoCorrectEnabled() {
        return state.settings.autoCorrect !== false;
      },
      onAutoCorrected(from, to) {
        showToast(`✍️ Auto-corrected "${from}" → "${to}"`);
      },
      awardXp(points, label) {
        const val = Number(points) || 0;
        if (val > 0) state.xp += val;
        if (label) showToast(`⭐ +${val} XP — ${label}`);
        saveState();
        renderTopStats();
      },
      recordActivity(kind, label) {
        recordActivity(kind, label);
        saveState();
      },
      showToast(msg) {
        showToast(msg);
      },
      copyText(text, msg) {
        copyText(text, msg);
      },
      addReminder(cleanTitle, rawHint) {
        const res = addReminderRecord({
          emoji: '🔔',
          title: cleanTitle,
          note: '',
          dueAt: new Date(Date.now() + 60 * 60000),
        });
        if (res.added) {
          recordActivity('reminder_added', cleanTitle);
          state.xp += 5;
          saveState();
          renderAll();
        }
        return res;
      },
      addNote(rawText, isBig) {
        const clean = String(rawText || '').trim();
        if (!clean) return;
        const title = clean.split('\n')[0].trim();
        const catId = 'IDEA';
        const k = normKey(title);
        if (k && state.stickies.some((s) => Boolean(s.isBigNote) === Boolean(isBig) && normKey(s.text) === k)) {
          showToast('Note already on desk (no duplicate)');
          return;
        }
        state.stickies.unshift({
          id: Engine.uid('desk'),
          emoji: isBig ? '🔥' : Engine.smartEmoji(title, catId),
          categoryId: isBig ? 'BUILD' : catId,
          text: title,
          body: isBig ? clean : '',
          stamp: null,
          isPriority: Boolean(isBig),
          isBigNote: Boolean(isBig),
          done: false,
        });
        recordActivity('sticky', title);
        state.xp += 5;
        saveState();
        renderAll();
      },
      fluxText(rawText) {
        const clean = String(rawText || '').trim();
        if (!clean || !el.dumpInput) return { count: 0 };
        el.dumpInput.value = clean;
        updateWordCounter();
        state.fluxSaveMode = 'board';
        runPress();
        return { count: (state.result && state.result.actions ? state.result.actions.length : 0) };
      },
      setAmbientTrack(trackId) {
        const volNorm = (Number(state.settings.ambientVol) || 45) / 100;
        const playing = AudioFX.setAmbientTrack(trackId, volNorm);
        state.settings.ambientTrack = playing ? trackId : 'off';
        saveState();
        updateAmbientButton();
        renderAmbientModal();
        const chosen = AMBIENT_TRACKS.find((x) => x.id === trackId);
        showToast(playing && chosen ? `${chosen.icon} ${chosen.label} playing!` : '🔇 Focus sound paused');
      },
      setBoardStyle(boardId) {
        state.settings.board = boardId === 'chalkboard' ? 'chalkboard' : 'whiteboard';
        saveState();
        applyAppearance();
      },
      setView(viewName) {
        state.viewMode = viewName || 'board';
        saveState();
        renderAll();
      },
      openModal(kind) {
        if (kind === 'breathe' && el.breatheBtn) el.breatheBtn.click();
        else if (kind === 'ambient' && el.ambientBtn) el.ambientBtn.click();
        else if (kind === 'settings' && el.settingsBtn) el.settingsBtn.click();
        else if (kind === 'capsule' && capsuleApi) capsuleApi.openModal();
        else if (kind === 'vault' && vaultApi) vaultApi.openModal('');
        else if (kind === 'together' && togetherApi) togetherApi.openModal();
        else if (kind === 'replay' && replayApi) replayApi.openModal();
        else if (kind === 'snap' && snapApi) snapApi.openModal(false);
        else if (kind === 'calendar' && calendarApi) calendarApi.openModal();
      },
    };
  }

  function setupCloudModal() {
    const openBtn = document.getElementById('cloudSetupBtn');
    const modal = document.getElementById('cloudSetupModal');
    const closeBtn = document.getElementById('closeCloudSetupBtn');
    const form = document.getElementById('cloudSetupForm');
    const memberIn = document.getElementById('cloudMemberInput');
    const googleCidIn = document.getElementById('cloudGoogleClientIdInput');
    const fbKeyIn = document.getElementById('cloudFirebaseKeyInput');
    const fbDomIn = document.getElementById('cloudFirebaseDomainInput');
    const fbIn = document.getElementById('cloudFirebaseInput');
    const proxyIn = document.getElementById('cloudProxyInput');
    const keyIn = document.getElementById('cloudGeminiKeyInput');
    if (!openBtn || !modal || !form || !window.MindfluxCloud) return;

    openBtn.addEventListener('click', () => {
      const cfg = window.MindfluxCloud.getCloudConfig();
      if (memberIn) memberIn.value = cfg.memberName || 'Explorer';
      if (googleCidIn) googleCidIn.value = cfg.googleClientId || '';
      if (fbKeyIn) fbKeyIn.value = cfg.firebaseApiKey || '';
      if (fbDomIn) fbDomIn.value = cfg.firebaseAuthDomain || '';
      if (fbIn) fbIn.value = cfg.firebaseDbUrl || '';
      if (proxyIn) proxyIn.value = cfg.aiProxyUrl || '';
      if (keyIn) keyIn.value = cfg.sessionGeminiKey || '';
      modal.classList.remove('hidden');
      AudioFX.playClick();
    });
    closeBtn?.addEventListener('click', () => modal.classList.add('hidden'));
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.add('hidden'); });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      window.MindfluxCloud.saveCloudConfig({
        memberName: memberIn?.value,
        googleClientId: googleCidIn?.value,
        firebaseApiKey: fbKeyIn?.value,
        firebaseAuthDomain: fbDomIn?.value,
        firebaseDbUrl: fbIn?.value,
        aiProxyUrl: proxyIn?.value,
        sessionGeminiKey: keyIn?.value,
      });
      modal.classList.add('hidden');
      AudioFX.playPop();
      showToast('☁️ Cloud, Auth & AI preferences saved safely!');
    });
  }

  function buildCalendarAdapter() {
    const tk = window.MindfluxCalendar ? window.MindfluxCalendar.todayKey() : new Date().toISOString().slice(0, 10);
    return {
      collectWorkItems() {
        const out = [];
        state.stickies.forEach((s) => {
          const cat = s.categoryId || 'IDEA';
          const imp = (s.isBigNote || s.isPriority) ? 'high' : (s.importance || 'low');
          out.push({
            id: s.id,
            kind: (s.isBigNote || s.isPriority) ? 'big' : 'sticky',
            title: s.text || 'Untitled Sticky',
            categoryId: cat,
            catLabel: getCategoryLabel(cat).split(' ')[0],
            bgHex: getCategoryColor(cat),
            accentHex: getCategoryAccent(cat),
            importance: imp,
            dateKey: s.scheduledDate || tk,
            emoji: s.emoji || (s.isBigNote ? '🔥' : '📌'),
            done: Boolean(s.done),
          });
        });
        ((state.result && state.result.actions) || []).forEach((a) => {
          const cat = a.theme?.id || 'BUILD';
          const imp = a.importance || (a.sprintScore >= 85 ? 'high' : 'medium');
          out.push({
            id: a.id,
            kind: 'mission',
            title: a.title,
            categoryId: cat,
            catLabel: getCategoryLabel(cat).split(' ')[0],
            bgHex: getCategoryColor(cat),
            accentHex: getCategoryAccent(cat),
            importance: imp,
            dateKey: a.scheduledDate || tk,
            emoji: a.emoji || '⚡',
            done: Boolean(a.done),
          });
        });
        (state.reminders || []).forEach((r) => {
          const dKey = r.dueAt ? new Date(r.dueAt).toISOString().slice(0, 10) : tk;
          out.push({
            id: r.id,
            kind: 'reminder',
            title: r.title,
            categoryId: 'BUILD',
            catLabel: 'Reminder',
            bgHex: '#FEF08A',
            accentHex: '#CA8A04',
            importance: 'high',
            dateKey: dKey,
            emoji: r.emoji || '⏰',
            done: Boolean(r.done),
          });
        });
        return out;
      },
      autoScheduleAllWork(today, addDays) {
        let count = 0;
        let slot = 0;
        const nextKey = () => {
          const dayOffset = Math.floor(slot / 2) % 7;
          slot += 1;
          return addDays(today, dayOffset);
        };
        state.stickies.forEach((s) => {
          if (!s.done && !s.scheduledDate) {
            s.scheduledDate = nextKey();
            count += 1;
          }
        });
        ((state.result && state.result.actions) || []).forEach((a) => {
          if (!a.done && !a.scheduledDate) {
            a.scheduledDate = nextKey();
            count += 1;
          }
        });
        saveState();
        renderAll();
        return count;
      },
      toggleItemDone(kind, id) {
        if (kind === 'mission') {
          toggleActionDone(id);
          return;
        }
        if (kind === 'reminder') {
          const r = state.reminders.find((x) => x.id === id);
          if (r) { r.done = !r.done; saveState(); renderAll(); }
          return;
        }
        const s = state.stickies.find((x) => x.id === id);
        if (s) {
          s.done = !s.done;
          if (s.done) { state.xp += 4; recordActivity('desk_done', s.text); }
          saveState();
          renderAll();
        }
      },
      setItemSchedule(kind, id, dateKey, importance) {
        if (kind === 'mission') {
          const a = state.result?.actions?.find((x) => x.id === id);
          if (a) {
            if (dateKey) a.scheduledDate = dateKey;
            if (importance) a.importance = importance;
          }
        } else if (kind === 'reminder') {
          const r = state.reminders.find((x) => x.id === id);
          if (r && dateKey) r.dueAt = `${dateKey}T12:00:00`;
        } else {
          const s = state.stickies.find((x) => x.id === id);
          if (s) {
            if (dateKey) s.scheduledDate = dateKey;
            if (importance) {
              s.importance = importance;
              s.isBigNote = importance === 'high';
              s.isPriority = importance === 'high';
            }
          }
        }
        saveState();
        renderAll();
      },
      createScheduledNote({ title, categoryId, importance, dateKey }) {
        const isHigh = importance === 'high';
        state.stickies.unshift({
          id: Engine.uid('desk'),
          emoji: isHigh ? '🔥' : Engine.smartEmoji(title, categoryId),
          categoryId: categoryId || 'BUILD',
          text: title,
          body: '',
          stamp: null,
          importance: importance || 'medium',
          isPriority: isHigh,
          isBigNote: isHigh,
          scheduledDate: dateKey,
          done: false,
        });
        state.xp += 6;
        recordActivity('sticky', title);
        saveState();
        renderAll();
        showToast(`📅 Added "${title}" to ${dateKey}!`);
      },
    };
  }

  function init() {
    loadState();
    bindEvents();
    setupVoiceInput();
    startSeasonAnimation();
    el.dumpInput.value = state.rawText;
    updateWordCounter();
    exposeAgentBridge();
    if (window.MindfluxCapsule) capsuleApi = window.MindfluxCapsule.init();
    if (window.MindfluxVault) vaultApi = window.MindfluxVault.init();
    if (window.MindfluxTogether) togetherApi = window.MindfluxTogether.init();
    if (window.MindfluxReplay) replayApi = window.MindfluxReplay.init();
    if (window.MindfluxSnap) snapApi = window.MindfluxSnap.init();
    if (window.MindfluxCalendar) calendarApi = window.MindfluxCalendar.init(buildCalendarAdapter());
    renderAll();
    setupCloudModal();
    applyAutoCorrect();

    let capMatchTimer = null;
    if (el.dumpInput && capsuleApi) {
      el.dumpInput.addEventListener('input', () => {
        clearTimeout(capMatchTimer);
        capMatchTimer = setTimeout(() => {
          capsuleApi.checkConnectionsForText(el.dumpInput.value);
        }, 280);
      });
    }

    if (window.MindfluxAuthHome) {
      authHomeApi = window.MindfluxAuthHome.init((session, isWorkVisible) => {
        if (isWorkVisible && !state.onboardingDone) {
          openOnboarding(0);
        }
      });
    } else if (!state.onboardingDone) {
      openOnboarding(0);
    }
  }

  init();
})();
