/**
 * Flux Agent ("FLUX BOT") — Interactive Neo-Brutalist Robot Assistant for MindFlux.
 * Provides live workspace intelligence, safe math solving, study/STEM Q&A,
 * creative brainstorming, and direct desk/sound/board commands.
 */
(function (global) {
  'use strict';

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatInline(text) {
    const safe = escapeHtml(text);
    return safe
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\n/g, '<br>');
  }

  /**
   * Builds a crisp, expressive SVG robot mascot with animated visor eyes,
   * neon-lime antenna orb, headphones, and MF chest badge.
   */
  function buildRobotSvg(className) {
    return `
      <svg class="fluxbot-svg ${className || ''}" viewBox="0 0 88 88" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <!-- Antenna -->
        <line x1="44" y1="12" x2="44" y2="21" stroke="#111111" stroke-width="3.2" stroke-linecap="round"/>
        <circle class="fluxbot-orb" cx="44" cy="10" r="6" fill="#D6FF3E" stroke="#111111" stroke-width="2.6"/>
        <circle cx="42" cy="8.2" r="1.7" fill="#FFFFFF"/>

        <!-- Side Ear-Pods / Headphones -->
        <rect x="6" y="34" width="10" height="22" rx="5" fill="#E3D5FF" stroke="#111111" stroke-width="2.8"/>
        <rect x="72" y="34" width="10" height="22" rx="5" fill="#E3D5FF" stroke="#111111" stroke-width="2.8"/>

        <!-- Helmet / Head -->
        <rect x="14" y="20" width="60" height="46" rx="18" fill="#CFE8FF" stroke="#111111" stroke-width="3.2"/>
        <!-- Helmet Top Gloss -->
        <path d="M26 25.5C34 23.2 54 23.2 62 25.5" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" opacity="0.85"/>

        <!-- Dark Cyber Visor -->
        <rect x="21" y="29" width="46" height="28" rx="11" fill="#111827" stroke="#111111" stroke-width="2.4"/>

        <!-- Glowing Animated Eyes -->
        <g class="fluxbot-eyes">
          <rect class="fluxbot-eye fluxbot-eye-l" x="29" y="36" width="8.5" height="10.5" rx="4.2" fill="#38BDF8"/>
          <rect class="fluxbot-eye fluxbot-eye-r" x="50.5" y="36" width="8.5" height="10.5" rx="4.2" fill="#38BDF8"/>
          <circle cx="31.8" cy="39" r="1.8" fill="#FFFFFF"/>
          <circle cx="53.3" cy="39" r="1.8" fill="#FFFFFF"/>
        </g>

        <!-- Cyber Smile / Equalizer Mouth -->
        <path class="fluxbot-mouth-smile" d="M36 50.5C39.2 53.3 48.8 53.3 52 50.5" stroke="#D6FF3E" stroke-width="2.6" stroke-linecap="round"/>
        <g class="fluxbot-mouth-bars">
          <rect x="35" y="48.5" width="3" height="5" rx="1.5" fill="#D6FF3E"/>
          <rect x="40.5" y="47" width="3" height="7" rx="1.5" fill="#38BDF8"/>
          <rect x="46" y="48" width="3" height="6" rx="1.5" fill="#D6FF3E"/>
          <rect x="51.5" y="49" width="3" height="4.5" rx="1.5" fill="#38BDF8"/>
        </g>

        <!-- Cheek Spark Badges -->
        <circle cx="24" cy="58.5" r="2.2" fill="#FF8DA1"/>
        <circle cx="64" cy="58.5" r="2.2" fill="#FF8DA1"/>

        <!-- Compact Robot Collar / Body -->
        <path d="M27 66H61L65 80C65.4 81.8 64 83.5 62.1 83.5H25.9C24 83.5 22.6 81.8 23 80L27 66Z" fill="#FFFFFF" stroke="#111111" stroke-width="3"/>
        <rect x="36" y="70.5" width="16" height="8.5" rx="4.2" fill="#D6FF3E" stroke="#111111" stroke-width="2"/>
        <circle cx="44" cy="74.8" r="1.8" fill="#111111"/>
      </svg>
    `;
  }

  /**
   * Safe recursive-descent arithmetic evaluator (no eval/Function).
   */
  function safeEvaluateMath(raw) {
    const cleaned = raw
      .toLowerCase()
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/what\s+is|calculate|solve|equals?|=|\?/g, '')
      .trim();

    // Handle "X% of Y"
    const pctMatch = cleaned.match(/^(-?\d+(?:\.\d+)?)\s*%\s*of\s*(-?\d+(?:\.\d+)?)$/);
    if (pctMatch) {
      const pct = Number(pctMatch[1]);
      const base = Number(pctMatch[2]);
      if (Number.isFinite(pct) && Number.isFinite(base)) {
        return { expr: `${pct}% of ${base}`, value: Number(((pct / 100) * base).toFixed(6)) };
      }
    }

    // Handle "sqrt(N)" or "square root of N"
    const sqrtMatch = cleaned.match(/^(?:sqrt|square\s+root\s+of)\s*\(?\s*(\d+(?:\.\d+)?)\s*\)?$/);
    if (sqrtMatch) {
      const n = Number(sqrtMatch[1]);
      if (Number.isFinite(n) && n >= 0) {
        return { expr: `√${n}`, value: Number(Math.sqrt(n).toFixed(6)) };
      }
    }

    if (!/^[0-9+\-*/^().\s]+$/.test(cleaned) || !/\d/.test(cleaned)) return null;

    const tokens = cleaned.match(/\d+(?:\.\d+)?|[+\-*/^()]/g);
    if (!tokens || tokens.length === 0) return null;
    let pos = 0;

    function peek() { return tokens[pos]; }
    function consume() { return tokens[pos++]; }

    function parseExpr() {
      let left = parseTerm();
      while (peek() === '+' || peek() === '-') {
        const op = consume();
        const right = parseTerm();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    }

    function parseTerm() {
      let left = parsePower();
      while (peek() === '*' || peek() === '/') {
        const op = consume();
        const right = parsePower();
        if (op === '/' && right === 0) throw new Error('div0');
        left = op === '*' ? left * right : left / right;
      }
      return left;
    }

    function parsePower() {
      let base = parseFactor();
      if (peek() === '^') {
        consume();
        const exp = parsePower();
        base = Math.pow(base, exp);
      }
      return base;
    }

    function parseFactor() {
      const tok = peek();
      if (tok === '-') {
        consume();
        return -parseFactor();
      }
      if (tok === '+') {
        consume();
        return parseFactor();
      }
      if (tok === '(') {
        consume();
        const val = parseExpr();
        if (peek() !== ')') throw new Error('paren');
        consume();
        return val;
      }
      if (!tok || !/^\d/.test(tok)) throw new Error('syntax');
      consume();
      return Number(tok);
    }

    try {
      const result = parseExpr();
      if (pos !== tokens.length || !Number.isFinite(result)) return null;
      return { expr: cleaned, value: Number(result.toFixed(6)) };
    } catch (_) {
      return null;
    }
  }

  const KNOWLEDGE_BASE = [
    {
      match: /\b(pomodoro|focus|procrastinat|distract|concentrat)\b/i,
      title: 'Focus Power-Up',
      reply:
        'Try the **25-5 Pomodoro Loop**:\n' +
        '1. Pick **one** small sticky or mission card.\n' +
        '2. Set a **10 or 25 min timer** right on your Mission Board.\n' +
        '3. Turn on **White Noise** or **Fire Noise** in Audio Mixer, then reward yourself after the sprint!',
      actions: [
        { label: '🎧 Pick Focus Sound', type: 'openAmbient' },
        { label: '🧘 Meditate 4-4-4', type: 'openBreathe' },
      ],
    },
    {
      match: /\b(feynman|study tip|memoriz|exam|test|quiz|flashcard|learn faster)\b/i,
      title: 'Smart Study Method',
      reply:
        'Use the **Feynman + Active Recall Combo**:\n' +
        '1. Write what you remember on a **Sticky Note** without looking at your book.\n' +
        '2. Switch to the **🃏 CARDS** tab in your board and quiz yourself out loud.\n' +
        '3. Any gap you spot becomes a **🌟 Priority Big Note** to review tonight!',
      actions: [
        { label: '🃏 Open Flashcards', type: 'view', value: 'flashcards' },
        { label: '📌 Pin Study Tip', type: 'sticky', value: 'Active Recall: write 3 key points from memory' },
      ],
    },
    {
      match: /\b(essay|paragraph|writing|thesis|outline|story)\b/i,
      title: 'Writing Blueprint',
      reply:
        'Build an A+ outline in **3 quick blocks**:\n' +
        '• **Hook + Main Claim**: 1 clear sentence saying what your piece proves.\n' +
        '• **3 Proof Pillars**: Each body paragraph = Point + Example + Why it matters.\n' +
        '• **Closer**: Echo your claim in fresh words.\nDrop your topic into the Playground and hit **FLUX IT!** to turn it into a Mindmap!',
      actions: [
        { label: '🗺️ Essay Mindmap', type: 'view', value: 'mindmap' },
        { label: '⚡ Load Essay Template', type: 'flux', value: 'Intro hook and claim\nBody point 1 with example\nBody point 2 with evidence\nStrong conclusion' },
      ],
    },
    {
      match: /\b(photosynthesis|chlorophyll|plant)\b/i,
      title: 'Science Boost: Photosynthesis',
      reply:
        '**Photosynthesis** is how green plants turn sunlight into sugar food:\n' +
        '• **Inputs**: Water (`H₂O`) + Carbon Dioxide (`CO₂`) + Sunlight energy\n' +
        '• **Where**: Inside leaf **chloroplasts** using green **chlorophyll**\n' +
        '• **Outputs**: **Glucose** (energy for the plant) + **Oxygen (`O₂`)** we breathe!',
      actions: [{ label: '📌 Save Study Note', type: 'sticky', value: 'Photosynthesis: Sunlight + H2O + CO2 -> Glucose + O2' }],
    },
    {
      match: /\b(mitochondria|cell|biology|dna|nucleus)\b/i,
      title: 'Biology Quick Guide',
      reply:
        'Think of a living cell like a tiny futuristic city:\n' +
        '• **Nucleus**: Command center holding **DNA** blueprints.\n' +
        '• **Mitochondria**: Power plants making **ATP** energy.\n' +
        '• **Ribosomes**: Protein builders.\n• **Cell Membrane**: Smart security gate controlling what enters & exits.',
      actions: [{ label: '📌 Save Cell Cheat-Sheet', type: 'sticky', value: 'Cell parts: Nucleus (DNA), Mitochondria (ATP energy), Ribosomes (Proteins)' }],
    },
    {
      match: /\b(gravity|newton|force|physics|planet|solar system)\b/i,
      title: 'Physics & Space Boost',
      reply:
        '**Gravity** pulls objects with mass toward each other — more mass = stronger pull, closer distance = stronger pull!\n' +
        'And Newton’s 3 quick rules: objects keep moving until pushed (**1st**), `F = m × a` (**2nd**), and every push creates an equal push back (**3rd**).',
      actions: [{ label: '📌 Save Physics Sticky', type: 'sticky', value: 'Newton Laws: Inertia, F=m*a, Equal & Opposite Reaction' }],
    },
    {
      match: /\b(fraction|algebra|pythagorean|equation|geometry|slope)\b/i,
      title: 'Math Cheat Sheet',
      reply:
        'Handy math shortcuts:\n' +
        '• **Fractions**: Multiply straight across; divide by flipping the 2nd fraction (`Keep · Change · Flip`).\n' +
        '• **Slope**: `m = rise / run = (y₂ - y₁) / (x₂ - x₁)`.\n' +
        '• **Right triangles**: `a² + b² = c²` (`c` is the longest side).\nYou can also ask me any calculation like `15% of 80` or `(18 + 6) / 3`!',
    },
    {
      match: /\b(code|coding|python|javascript|html|css|bug)\b/i,
      title: 'Coding Helper',
      reply:
        'Quick debugging & coding recipe:\n' +
        '1. **Break it down**: Test one small function or step at a time.\n' +
        '2. **Check inputs & types**: Print/log what goes in and what comes out.\n' +
        '3. Use our **🔀 STEPS** flowchart view to map `Input -> Logic -> Output` before writing code!',
      actions: [{ label: '🔀 Open Step Flowchart', type: 'view', value: 'flowchart' }],
    },
  ];

  const THINKING_IDEAS = [
    'Build a 3-card mini science poster using **📊 POSTER** mode',
    'Write tonight’s top 2 homework tasks & mark one **🌟 BIG NOTE**',
    'Try a 10-minute **🔥 Fire Noise** focus sprint for +20 XP',
    'Turn your messiest thought into a **🕸️ MINDMAP** branch',
  ];

  function createAgentController() {
    const root = document.getElementById('fluxAgentRoot');
    const panel = document.getElementById('fluxAgentPanel');
    const launcher = document.getElementById('fluxAgentLauncher');
    const topBtn = document.getElementById('fluxAgentTopBtn');
    const closeBtn = document.getElementById('fluxAgentCloseBtn');
    const clearBtn = document.getElementById('fluxAgentClearBtn');
    const messagesEl = document.getElementById('fluxAgentMessages');
    const chipsEl = document.getElementById('fluxAgentChips');
    const form = document.getElementById('fluxAgentForm');
    const input = document.getElementById('fluxAgentInput');
    const micBtn = document.getElementById('fluxAgentMicBtn');
    const launcherArt = document.getElementById('fluxBotLauncherArt');
    const headerArt = document.getElementById('fluxBotHeaderArt');
    const statusLabel = document.getElementById('fluxBotStatusLabel');

    if (!root || !panel || !launcher || !messagesEl || !form || !input) return;

    if (launcherArt) launcherArt.innerHTML = buildRobotSvg('fluxbot-svg-mini');
    if (headerArt) headerArt.innerHTML = buildRobotSvg('fluxbot-svg-header');

    const QUICK_CHIPS = [
      { label: '📋 My Desk', prompt: 'Summarize my desk and tasks' },
      { label: '🧠 Study Plan', prompt: 'Make me a quick study plan' },
      { label: '💡 3 Ideas', prompt: 'Give me 3 fun ideas to work on' },
      { label: '🔥 Fire Noise', prompt: 'Play fire noise' },
      { label: '🧮 15% of 80?', prompt: 'What is 15% of 80?' },
    ];

    if (chipsEl) {
      chipsEl.innerHTML = QUICK_CHIPS.map(
        (c) => `<button type="button" class="fluxbot-chip" data-chip-prompt="${escapeHtml(c.prompt)}">${escapeHtml(c.label)}</button>`
      ).join('');
      chipsEl.querySelectorAll('[data-chip-prompt]').forEach((btn) => {
        btn.addEventListener('click', () => handleSubmit(btn.dataset.chipPrompt));
      });
    }

    function getBridge() {
      return global.MindfluxAppBridge || null;
    }

    function setMood(mood, label) {
      panel.classList.toggle('is-thinking', mood === 'thinking');
      panel.classList.toggle('is-talking', mood === 'talking');
      launcher.classList.toggle('is-thinking', mood === 'thinking');
      if (statusLabel && label) statusLabel.textContent = label;
    }

    function appendMessage(role, text, actions) {
      const row = document.createElement('div');
      row.className = `fluxbot-msg ${role === 'user' ? 'fluxbot-msg-user' : 'fluxbot-msg-bot'}`;

      if (role !== 'user') {
        const av = document.createElement('div');
        av.className = 'fluxbot-msg-avatar';
        av.innerHTML = buildRobotSvg('fluxbot-svg-tiny');
        row.appendChild(av);
      }

      const bubble = document.createElement('div');
      bubble.className = 'fluxbot-bubble';
      bubble.innerHTML = `<div class="fluxbot-bubble-text">${formatInline(text)}</div>`;

      if (Array.isArray(actions) && actions.length > 0) {
        const actWrap = document.createElement('div');
        actWrap.className = 'fluxbot-actions';
        actions.forEach((act) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'fluxbot-action-btn';
          btn.textContent = act.label;
          btn.addEventListener('click', () => runAgentAction(act));
          actWrap.appendChild(btn);
        });
        bubble.appendChild(actWrap);
      }

      row.appendChild(bubble);
      messagesEl.appendChild(row);
      messagesEl.scrollTop = messagesEl.scrollHeight;
      return row;
    }

    function runAgentAction(act) {
      const bridge = getBridge();
      if (!bridge || !act) return;
      if (global.MindfluxAudio) global.MindfluxAudio.playPop();

      if (act.type === 'sticky') {
        bridge.addNote(act.value, false);
        appendMessage('bot', `📌 Pinned to your desk as a Small Sticky: **${act.value}**`);
      } else if (act.type === 'bignote') {
        bridge.addNote(act.value, true);
        appendMessage('bot', `🌟 Saved as a Priority Big Note: **${act.value}**`);
      } else if (act.type === 'flux') {
        bridge.fluxText(act.value);
        appendMessage('bot', `⚡ Sent to Idea Playground & built a fresh Mission Board!`);
      } else if (act.type === 'ambient') {
        bridge.setAmbientTrack(act.value);
      } else if (act.type === 'openAmbient') {
        bridge.openModal('ambient');
      } else if (act.type === 'openBreathe') {
        bridge.openModal('breathe');
      } else if (act.type === 'openSettings') {
        bridge.openModal('settings');
      } else if (act.type === 'openEco') {
        bridge.openModal(act.value);
      } else if (act.type === 'view') {
        bridge.setView(act.value);
      }
    }

    function buildReply(rawQuery) {
      const q = rawQuery.trim();
      const lower = q.toLowerCase();
      const bridge = getBridge();
      const snap = bridge ? bridge.getSnapshot() : null;

      // 1. Greetings & Identity
      if (/^(hi|hey|hello|yo|sup|howdy|good\s+(morning|afternoon|evening))\b/i.test(q) && q.split(/\s+/).length <= 5) {
        const rankInfo = snap ? ` You're currently **${snap.rank}** with **${snap.xp} XP**.` : '';
        return {
          text: `Beep-boop! Hey there — I'm **Flux Bot**, your study & desk co-pilot.${rankInfo}\nAsk me to summarize your desk, solve math, explain school topics, add sticky notes, or turn on focus sounds!`,
          actions: [
            { label: '📋 Check My Desk', type: 'sticky_noop' },
          ].filter(() => false),
        };
      }

      if (/\b(who are you|what can you do|your name|help me)\b/i.test(lower)) {
        return {
          text:
            `I'm **Flux Bot** 🤖! Here's what I can do right here in MindFlux:\n` +
            `• **Desk & Missions**: Check what's on your desk, reminders & XP\n` +
            `• **Instant Notes**: Say \`add sticky: Read math p.12\` or \`big note: Science project\`\n` +
            `• **Smart Q&A + Math**: Solve calculations (\`15% of 80\`) or explain study topics\n` +
            `• **Mood & Audio**: Say \`play fire noise\`, \`white noise\`, \`relaxing noise\`, \`lofi\`, or \`meditate\``,
          actions: [
            { label: '🎧 Open Sounds', type: 'openAmbient' },
            { label: '🧘 Meditate', type: 'openBreathe' },
          ],
        };
      }

      if (/^(thanks|thank you|thx|cool|awesome|nice)\b/i.test(q) && q.split(/\s+/).length <= 4) {
        return {
          text: 'Anytime! Keep crushing your quests — ping me whenever you want ideas, focus sounds, or study help! ⚡🤖',
        };
      }

      // 2. Direct Add Sticky / Big Note / Reminder commands
      const remindCmd = q.match(/^(?:remind\s+me\s+(?:to\s+)?|add\s+a?\s*reminder\s*(?:to|for)?\s+)(.+)$/i);
      if (remindCmd && bridge && typeof bridge.addReminder === 'function') {
        const cleanRem = global.MindfluxEngine && typeof global.MindfluxEngine.polishTitle === 'function'
          ? global.MindfluxEngine.polishTitle(remindCmd[1].trim())
          : remindCmd[1].trim();
        bridge.addReminder(cleanRem, remindCmd[1].trim());
        return {
          text: `🔔 Set a clean reminder for **"${cleanRem}"**!`,
        };
      }

      const stickyCmd = q.match(/^(?:add|create|make|pin|save)\s+(?:a\s+)?(?:small\s+)?sticky(?:\s+note)?\s*[:\-]?\s+(.+)$/i);
      if (stickyCmd && bridge) {
        const noteText = stickyCmd[1].trim();
        bridge.addNote(noteText, false);
        return {
          text: `📌 Done! Pinned **"${noteText}"** onto your Desk Table as a Sticky Note.`,
        };
      }

      const bigCmd = q.match(/^(?:add|create|make|pin|save)\s+(?:a\s+)?(?:priority\s+|big\s+)(?:priority\s+)?note\s*[:\-]?\s+(.+)$/i);
      if (bigCmd && bridge) {
        const noteText = bigCmd[1].trim();
        bridge.addNote(noteText, true);
        return {
          text: `🌟 Locked in! Added **"${noteText}"** as a Priority Big Note.`,
        };
      }

      // 3. Direct Flux / Board command
      const fluxCmd = q.match(/^(?:flux|build\s+(?:a\s+)?board\s+(?:for|about)|plan)\s+(.+)$/i);
      if (fluxCmd && bridge && !/\bstudy plan\b/i.test(lower)) {
        const topic = fluxCmd[1].trim();
        const res = bridge.fluxText(topic);
        return {
          text: `⚡ Mindfluxed **"${topic}"** into **${res.count} missions**! Check the Missions / Mindmap tabs to explore every step.`,
          actions: [
            { label: '🕸️ View Mindmap', type: 'view', value: 'mindmap' },
            { label: '🔀 View Steps', type: 'view', value: 'flowchart' },
          ],
        };
      }

      // 4. Sound & Focus Audio controls
      const soundMap = [
        { rx: /\b(fire|fireplace|campfire)\b/i, id: 'fire', name: '🔥 Fire Noise' },
        { rx: /\b(white\s*noise)\b/i, id: 'white', name: '🌫️ White Noise' },
        { rx: /\b(relaxing\s*noise|pink\s*noise)\b/i, id: 'pink', name: '🌸 Relaxing Noise' },
        { rx: /\b(rain|raindrops)\b/i, id: 'rain', name: '🌧️ Raindrops' },
        { rx: /\b(ocean|waves|beach)\b/i, id: 'ocean', name: '🏖️ Ocean Waves' },
        { rx: /\b(jungle|forest|chimes|rainforest|birds|trees)\b/i, id: 'forest', name: '🦜 Jungle Sounds' },
        { rx: /\b(lofi|lo-fi|beats|chords)\b/i, id: 'lofi', name: '☕ Lofi Chords' },
        { rx: /\b(stop|pause|mute|turn\s+off|quiet)\s+(?:sound|music|audio|noise)\b/i, id: 'off', name: '🔇 Quiet (Off)' },
      ];
      for (const s of soundMap) {
        if (s.rx.test(lower) && /\b(play|start|turn|switch|set|open|put|want|music|sound|noise|lofi|stop|mute|pause)\b/i.test(lower) || s.rx.test(q.trim()) && q.split(/\s+/).length <= 4) {
          if (bridge) bridge.setAmbientTrack(s.id);
          return {
            text: s.id === 'off'
              ? '🔇 Paused background audio. Click **🎧 Audio Mixer** anytime to restart!'
              : `Switched your focus vibe to **${s.name}**! Want to browse all 9 sounds or adjust volume?`,
            actions: [{ label: '🎧 Open Audio Mixer', type: 'openAmbient' }],
          };
        }
      }

      // 5. UI / Room / Breathe / Ecosystem commands
      if (/\b(time\s*capsule|flux\s*capsule|capsule)\b/i.test(lower)) {
        if (bridge) bridge.openModal('capsule');
        return { text: '🪐 Opening **Flux Capsule** so you can seal or unlock ideas for the future!' };
      }
      if (/\b(vault|trophy|portfolio|certificate|achiev)\b/i.test(lower)) {
        if (bridge) bridge.openModal('vault');
        return { text: '🏆 Opening **Flux Vault** — your achievement portfolio & PDF exporter!' };
      }
      if (/\b(together|collaborat|shared\s*desk|invite\s*friend|teammate)\b/i.test(lower)) {
        if (bridge) bridge.openModal('together');
        return { text: '🤝 Opening **Flux Together** — your live collaborative desk!' };
      }
      if (/\b(replay|wrapped|recap|this\s*week|monthly\s*recap)\b/i.test(lower)) {
        if (bridge) bridge.openModal('replay');
        return { text: '✨ Launching **Flux Replay** — your swipeable creative wrapped recap!' };
      }
      if (/\b(snap|camera|scan\s*(?:photo|notes|board)|take\s*a?\s*photo)\b/i.test(lower)) {
        if (bridge) bridge.openModal('snap');
        return { text: '📸 Opening **Snap & Flux** — snap a whiteboard, page, or sketch!' };
      }
      if (/\b(calendar|schedule|this\s*week|today\s*plan)\b/i.test(lower)) {
        if (bridge) bridge.openModal('calendar');
        return { text: '📅 Opening **Flux Calendar** so you can inspect and organize all dates & projects!' };
      }
      if (/\b(meditate|breathe|breathing|calm down|stressed|anxious)\b/i.test(lower)) {
        if (bridge) bridge.openModal('breathe');
        return {
          text: '🧘 Opening **Meditate Your Mind** (4-4-4 breathing). Three slow breaths resets focus fast!',
        };
      }
      if (/\b(chalkboard)\b/i.test(lower) && /\b(switch|use|set|make|open|board)\b/i.test(lower)) {
        if (bridge) bridge.setBoardStyle('chalkboard');
        return { text: '🟩 Switched your Mission Board to classic **Chalkboard** style!' };
      }
      if (/\b(whiteboard)\b/i.test(lower) && /\b(switch|use|set|make|open|board)\b/i.test(lower)) {
        if (bridge) bridge.setBoardStyle('whiteboard');
        return { text: '⬜ Switched your Mission Board back to crisp **Whiteboard** style!' };
      }
      if (/\b(settings|colors|theme|font|snow|table wood)\b/i.test(lower)) {
        return {
          text: '🎨 You can customize fonts, seasons (snowflakes, petals, autumn leaves), desk wood, and whiteboard/chalkboard styles anytime in **Colors & Room**!',
          actions: [{ label: '🎨 Open Colors & Room', type: 'openSettings' }],
        };
      }

      // 6. Workspace / Desk summary / Tasks / Reminders / Study Plan
      if (/\b(desk|summary|summarize|status|xp|rank|missions|reminders|what do i have|my tasks|my notes|study plan)\b/i.test(lower)) {
        if (snap) {
          const lines = [
            `Here's your live **MindFlux Desk Snapshot**:`,
            `• **Rank**: ${snap.rank} (**${snap.xp} XP**)`,
            `• **Desk**: **${snap.stickiesCount}** Small Stickies · **${snap.bigNotesCount}** Big Notes`,
            `• **Mission Board**: **${snap.missionsDone}/${snap.missionsTotal}** quests completed`,
          ];
          if (snap.pendingReminders.length > 0) {
            lines.push(`• **Next Reminders**: ${snap.pendingReminders.slice(0, 2).map((r) => `⏰ ${r.text}`).join(', ')}`);
          }
          if (/\bstudy plan\b/i.test(lower)) {
            lines.push(
              `\n**Suggested 3-Step Plan:**\n` +
              `1. **Warm-up (5m)**: Knock out ${snap.stickiesCount ? '1 Small Sticky' : '1 quick mini task'} on your desk.\n` +
              `2. **Deep Sprint (15m)**: Tackle ${snap.missionsTotal ? 'your top Mission card' : 'your main homework priority'} with **Fire Noise** on.\n` +
              `3. **Wrap-up (3m)**: Review using **🃏 CARDS** & celebrate!`
            );
          }
          const acts = [{ label: '🎧 Focus Audio', type: 'openAmbient' }];
          if (snap.missionsTotal > 0) acts.push({ label: '🗺️ View Missions', type: 'view', value: 'board' });
          if (snap.stickiesCount === 0) acts.push({ label: '📌 Add First Sticky', type: 'sticky', value: 'Finish my #1 homework mission first' });
          return { text: lines.join('\n'), actions: acts };
        }
      }

      // 7. Creative ideas generator
      if (/\b(idea|ideas|bored|creative|suggest|brainstorm|random)\b/i.test(lower)) {
        const picked = THINKING_IDEAS.slice(0, 3).map((item, idx) => `${idx + 1}. ${item}`).join('\n');
        return {
          text: `Here are **3 fun ideas** to kick off right now:\n${picked}`,
          actions: [
            { label: '⚡ Flux Science Project', type: 'flux', value: 'Build a cool volcano or solar system model\nWrite 3 wow facts on cards\nPractice 2-minute show and tell' },
            { label: '📌 Save Top Idea', type: 'sticky', value: 'Build a 3-card mini science or art poster' },
          ],
        };
      }

      // 8. Safe Math Calculator
      const mathAns = safeEvaluateMath(q);
      if (mathAns) {
        return {
          text: `🧮 \`${mathAns.expr}\` = **${mathAns.value}**`,
          actions: [{ label: '📌 Save Answer', type: 'sticky', value: `${mathAns.expr} = ${mathAns.value}` }],
        };
      }

      // 9. Knowledge base Q&A
      for (const entry of KNOWLEDGE_BASE) {
        if (entry.match.test(q)) {
          return { text: `**${entry.title}**\n${entry.reply}`, actions: entry.actions };
        }
      }

      // 10. General intelligent fallback: break user's question/topic down using MindfluxEngine!
      if (global.MindfluxEngine && typeof global.MindfluxEngine.synthesize === 'function') {
        const synth = global.MindfluxEngine.synthesize(q);
        const topSteps = (synth.actions || []).slice(0, 3).map((a, i) => `${i + 1}. **${a.title}**`).join('\n');
        const cleanTopic = q.length > 64 ? `${q.slice(0, 61)}...` : q;
        return {
          text:
            `Here’s how I’d break down **"${cleanTopic}"**:\n` +
            `${topSteps || '1. Start with the easiest small piece\n2. Draft your main idea in 5 minutes\n3. Review & level it up'}\n\n` +
            `Want me to launch this straight into a full **Mission Board + Mindmap** or save it as a desk note?`,
          actions: [
            { label: '⚡ Flux to Board', type: 'flux', value: q },
            { label: '📌 Save Sticky', type: 'sticky', value: cleanTopic },
            { label: '🌟 Big Note', type: 'bignote', value: cleanTopic },
          ],
        };
      }

      return {
        text: `Got it! You can save **"${q}"** to your desk or ask me about math, study tips, or focus sounds anytime!`,
        actions: [{ label: '📌 Save Sticky', type: 'sticky', value: q }],
      };
    }

    function openPanel() {
      panel.classList.remove('hidden');
      launcher.classList.add('is-open');
      if (topBtn) topBtn.classList.add('active');
      if (global.MindfluxAudio) global.MindfluxAudio.playPop();
      setTimeout(() => input.focus(), 40);
    }

    function closePanel() {
      panel.classList.add('hidden');
      launcher.classList.remove('is-open');
      if (topBtn) topBtn.classList.remove('active');
      if (global.MindfluxAudio) global.MindfluxAudio.playClick();
    }

    function togglePanel() {
      if (panel.classList.contains('hidden')) openPanel();
      else closePanel();
    }

    function resetConversation() {
      messagesEl.innerHTML = '';
      appendMessage(
        'bot',
        'Beep-boop! I’m **Flux Bot** 🤖 — your robot study & desk assistant!\nAsk me a question, solve math, get study tips, switch sounds (`play fire noise`), or turn ideas into sticky notes.',
        [
          { label: '🎧 Focus Audio', type: 'openAmbient' },
          { label: '🧘 Meditate', type: 'openBreathe' },
        ]
      );
      setMood('idle', 'ONLINE · READY TO HELP');
    }

    let replyTimer = null;
    function handleSubmit(textOverride) {
      const raw = typeof textOverride === 'string' ? textOverride : input.value;
      const clean = String(raw || '').trim();
      if (!clean) {
        input.focus();
        return;
      }

      if (typeof textOverride !== 'string') {
        input.value = '';
      }
      if (panel.classList.contains('hidden')) openPanel();

      appendMessage('user', clean);
      if (global.MindfluxAudio) global.MindfluxAudio.playClick();
      setMood('thinking', 'THINKING...');

      if (replyTimer) clearTimeout(replyTimer);
      replyTimer = setTimeout(() => {
        const res = buildReply(clean);
        setMood('talking', 'ANSWERING...');
        appendMessage('bot', res.text, res.actions);
        if (global.MindfluxAudio) global.MindfluxAudio.playPop();
        setTimeout(() => {
          setMood('idle', 'ONLINE · READY TO HELP');
        }, 900);
      }, 260);
    }

    launcher.addEventListener('click', togglePanel);
    if (topBtn) topBtn.addEventListener('click', togglePanel);
    if (closeBtn) closeBtn.addEventListener('click', closePanel);
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        if (global.MindfluxAudio) global.MindfluxAudio.playClick();
        resetConversation();
      });
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      handleSubmit();
    });

    if (micBtn) {
      const SpeechRec = global.SpeechRecognition || global.webkitSpeechRecognition;
      if (!SpeechRec) {
        micBtn.addEventListener('click', () => {
          appendMessage('bot', '🎙️ Microphone voice input requires Chrome, Safari, or Edge speech support.');
        });
      } else {
        const rec = new SpeechRec();
        rec.continuous = false;
        rec.interimResults = false;
        rec.lang = 'en-US';
        let listening = false;
        const resetMic = () => {
          listening = false;
          micBtn.classList.remove('is-recording');
          micBtn.textContent = '🎙️';
          setMood('idle', 'ONLINE · READY TO HELP');
        };
        rec.onresult = (ev) => {
          let spoken = '';
          for (let i = ev.resultIndex; i < ev.results.length; i += 1) {
            if (ev.results[i].isFinal) spoken += ev.results[i][0].transcript + ' ';
          }
          if (spoken.trim()) {
            input.value = spoken.trim();
            resetMic();
            handleSubmit(spoken.trim());
          }
        };
        rec.onerror = () => resetMic();
        rec.onend = () => resetMic();
        micBtn.addEventListener('click', () => {
          if (global.MindfluxAudio) global.MindfluxAudio.playClick();
          if (listening) { rec.stop(); return; }
          try {
            rec.start();
            listening = true;
            micBtn.classList.add('is-recording');
            micBtn.textContent = '⏹';
            setMood('thinking', 'LISTENING...');
          } catch (_) {
            resetMic();
          }
        });
      }
    }

    if (global.MindfluxAutoCorrect) {
      global.MindfluxAutoCorrect.attach(input, {
        isEnabled: () => {
          const bridge = getBridge();
          return bridge ? bridge.isAutoCorrectEnabled() : true;
        },
        onCorrected: (from, to) => {
          const bridge = getBridge();
          if (bridge) bridge.onAutoCorrected(from, to);
        },
      });
    }

    resetConversation();

    return { openPanel, closePanel, togglePanel, ask: handleSubmit };
  }

  function initWhenReady() {
    global.MindfluxFluxAgent = createAgentController();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initWhenReady);
  } else {
    initWhenReady();
  }
})(window);
