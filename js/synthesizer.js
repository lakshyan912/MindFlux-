/**
 * Mindflux Synthesizer Engine
 * Transforms messy brain dumps into Action Cards, Catchy Hooks, Parking Lot items,
 * expandable Mindmap trees, Flowchart steps, and Infographic stats.
 */
(function (global) {
  'use strict';

  // Cool-toned pastel default color codes divided by kids' project & school category
  const DEFAULT_CATEGORY_COLORS = {
    BUILD:   { label: 'School & Study',   hex: '#CFE8FF', ink: '#111111', combo: 'Ice Sky Blue' },
    CONTENT: { label: 'Games & Crafts',   hex: '#E3D5FF', ink: '#111111', combo: 'Bubblegum Lilac' },
    PEOPLE:  { label: 'Friends & Sports', hex: '#D4E4FF', ink: '#111111', combo: 'Periwinkle Mist' },
    MONEY:   { label: 'Pets & Chores',    hex: '#D9F9EC', ink: '#111111', combo: 'Seafoam Mint' },
    LIFE:    { label: 'Snacks & Breaks',  hex: '#D8F6D0', ink: '#111111', combo: 'Cool Lime' },
    IDEA:    { label: 'Wild Ideas',       hex: '#EAEAF8', ink: '#111111', combo: 'Cloud Lavender' },
  };

  const PASTEL_COMBO_PRESETS = [
    {
      id: 'cool-studio',
      name: 'Cool Playground (Default)',
      colors: {
        BUILD: '#CFE8FF',
        CONTENT: '#E3D5FF',
        PEOPLE: '#D4E4FF',
        MONEY: '#D9F9EC',
        LIFE: '#D8F6D0',
        IDEA: '#EAEAF8',
      },
    },
    {
      id: 'candy-unicorn',
      name: '🦄 Candy Unicorn Pop',
      colors: {
        BUILD: '#C5F4FF',
        CONTENT: '#FFC8DD',
        PEOPLE: '#CDB4DB',
        MONEY: '#D8FF6B',
        LIFE: '#CAFFBF',
        IDEA: '#FEF08A',
      },
    },
    {
      id: 'dino-space',
      name: '🦖 Dino & Space Quest',
      colors: {
        BUILD: '#BDE0FE',
        CONTENT: '#E9D8FD',
        PEOPLE: '#A0C4FF',
        MONEY: '#C6F6D5',
        LIFE: '#D9FF42',
        IDEA: '#FDFFB6',
      },
    },
    {
      id: 'mermaid-ice',
      name: '🌊 Mermaid Ice Pastels',
      colors: {
        BUILD: '#E0F2FE',
        CONTENT: '#F3E8FF',
        PEOPLE: '#E0E7FF',
        MONEY: '#ECFDF5',
        LIFE: '#CCFBF1',
        IDEA: '#FEF9C3',
      },
    },
  ];

  const EMOJI_RULES = [
    { words: ['homework', 'math', 'reading', 'spell', 'spelling', 'quiz', 'test', 'book', 'report', 'class', 'school', 'science', 'study'], emoji: '📚' },
    { words: ['lego', 'minecraft', 'roblox', 'game', 'gaming', 'play', 'puzzle'], emoji: '🎮' },
    { words: ['draw', 'paint', 'art', 'craft', 'sketch', 'comic', 'origami', 'sticker', 'color', 'poster'], emoji: '🎨' },
    { words: ['dog', 'puppy', 'cat', 'kitten', 'pet', 'hamster', 'fish', 'feed'], emoji: '🐶' },
    { words: ['soccer', 'basketball', 'swim', 'bike', 'karate', 'dance', 'practice', 'sport', 'team'], emoji: '⚽' },
    { words: ['birthday', 'party', 'friend', 'friends', 'mom', 'dad', 'brother', 'sister', 'sleepover'], emoji: '🎉' },
    { words: ['rocket', 'space', 'planet', 'mars', 'dino', 'dinosaur', 'volcano', 'robot'], emoji: '🚀' },
    { words: ['juice', 'snack', 'apple', 'lunch', 'pizza', 'ice cream', 'water', 'cookie'], emoji: '🧃' },
    { words: ['clean', 'room', 'bed', 'chore', 'chores', 'backpack', 'trash', 'tidy', 'organize'], emoji: '🧹' },
    { words: ['music', 'piano', 'guitar', 'sing', 'song', 'band'], emoji: '🎵' },
    { words: ['movie', 'video', 'youtube', 'camera', 'photo'], emoji: '🎬' },
    { words: ['allowance', 'piggy', 'save', 'coins', 'buy', 'toy'], emoji: '🪙' },
    { words: ['dentist', 'doctor', 'checkup', 'call'], emoji: '🩺' },
  ];

  const CATEGORY_EMOJI = {
    BUILD: '🏫',
    CONTENT: '🎮',
    PEOPLE: '🤝',
    MONEY: '🐶',
    LIFE: '🧃',
    IDEA: '🌟',
  };

  function smartEmoji(text, fallbackCat) {
    const lower = (text || '').toLowerCase();
    for (const rule of EMOJI_RULES) {
      if (rule.words.some((w) => new RegExp(`\\b${w}\\b`, 'i').test(lower) || lower.includes(w))) {
        return rule.emoji;
      }
    }
    return CATEGORY_EMOJI[fallbackCat] || '✨';
  }

  function mintSparkBooster(result) {
    const kws = result?.keywords || [];
    const a = kws[0] || 'project';
    const b = kws[1] || 'adventure';
    const options = [
      { emoji: '🛸', text: `Space Mode: Imagine your ${a} as an awesome outer-space mission!`, categoryId: 'IDEA' },
      { emoji: '🧩', text: `Turn ${a} and ${b} into a super fun 5-minute mini game!`, categoryId: 'CONTENT' },
      { emoji: '🎨', text: `Draw a quick doodle or funny superhero poster for ${a}!`, categoryId: 'CONTENT' },
      { emoji: '⏱️', text: `Speed Quest: How much of ${a} can you beat before a 5-min timer ends?`, categoryId: 'BUILD' },
      { emoji: '🤝', text: `Teammate Boost: Ask a friend, sibling, or parent to help with ${a}!`, categoryId: 'PEOPLE' },
    ];
    return options[Math.floor(Math.random() * options.length)];
  }

  const THEME_RULES = [
    {
      id: 'BUILD',
      label: 'School & Study',
      color: 'ice',
      words: [
        'homework', 'math', 'science', 'reading', 'spelling', 'project', 'poster',
        'quiz', 'test', 'book', 'report', 'study', 'slides', 'class', 'school',
        'volcano', 'dinosaur', 'space', 'planet', 'robot', 'build', 'finish',
      ],
    },
    {
      id: 'CONTENT',
      label: 'Games & Crafts',
      color: 'lilac',
      words: [
        'lego', 'minecraft', 'roblox', 'game', 'play', 'draw', 'paint', 'comic',
        'craft', 'art', 'music', 'piano', 'guitar', 'story', 'origami', 'sticker',
        'sketch', 'design', 'thumbnail', 'poster',
      ],
    },
    {
      id: 'PEOPLE',
      label: 'Friends & Sports',
      color: 'periwinkle',
      words: [
        'friend', 'friends', 'mom', 'dad', 'brother', 'sister', 'grandma',
        'birthday', 'party', 'soccer', 'basketball', 'swim', 'karate', 'dance',
        'practice', 'team', 'club', 'sleepover', 'playdate', 'ask', 'text',
      ],
    },
    {
      id: 'MONEY',
      label: 'Pets & Chores',
      color: 'seafoam',
      words: [
        'dog', 'puppy', 'cat', 'kitten', 'pet', 'feed', 'clean', 'room', 'bed',
        'backpack', 'chore', 'chores', 'dishes', 'trash', 'piggy', 'save',
        'allowance', 'buy', 'pack', 'tidy',
      ],
    },
    {
      id: 'LIFE',
      label: 'Snacks & Breaks',
      color: 'sage',
      words: [
        'water', 'snack', 'juice', 'apple', 'lunch', 'recess', 'bike', 'park',
        'stretch', 'nap', 'sleep', 'outside', 'breathe', 'rest', 'walk', 'matcha',
      ],
    },
  ];

  const ACTION_VERBS = [
    'fix', 'ship', 'send', 'email', 'mail', 'call', 'text', 'dm', 'ping',
    'message', 'reply', 'write', 'draft', 'build', 'make', 'create', 'sketch',
    'design', 'test', 'check', 'update', 'clean', 'buy', 'book', 'order',
    'record', 'trim', 'edit', 'back up', 'backup', 'reschedule', 'finish',
    'publish', 'post', 'launch', 'ask', 'review', 'prep', 'organize', 'pick',
    'pay', 'upload', 'refactor', 'add', 'remove', 'install', 'setup', 'set up',
  ];

  const QUICK_WIN_VERBS = new Set([
    'email', 'mail', 'call', 'text', 'dm', 'ping', 'message', 'reply',
    'book', 'buy', 'order', 'check', 'clean', 'ask', 'send', 'reschedule',
  ]);

  const STOPWORDS = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'if', 'then', 'so', 'to', 'of',
    'in', 'on', 'at', 'for', 'with', 'from', 'by', 'about', 'into', 'this',
    'that', 'these', 'those', 'it', 'its', 'i', 'me', 'my', 'we', 'our',
    'you', 'your', 'they', 'their', 'is', 'are', 'was', 'were', 'be', 'been',
    'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
    'should', 'can', 'just', 'really', 'very', 'actually', 'right', 'now',
    'need', 'gotta', 'want', 'make', 'thing', 'things', 'stuff', 'something',
    'some', 'more', 'less', 'also', 'plus', 'wait', 'what', 'why', 'how',
    'when', 'where', 'who', 'not', 'no', 'yes', 'ok', 'okay', 'ugh', 'oh',
    'man', 'before', 'after', 'until', 'every', 'never', 'always', 'still',
    'yet', 'maybe', 'feels', 'feel', 'like', 'keep', 'get', 'getting',
    'remember', 'forget', 'tomorrow', 'tonight', 'today', 'morning', 'night',
    'later', 'first', 'second', 'already', 'around', 'pretty', 'super', 'little',
  ]);

  function uid(prefix) {
    return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
  }

  function splitIntoFragments(rawText) {
    if (!rawText || !rawText.trim()) return [];
    const normalized = rawText
      .replace(/\r\n/g, '\n')
      .replace(/[•▪◦‣]/g, '\n')
      .replace(/^\s*[-*+]\s+/gm, '\n')
      .replace(/^\s*\d+[.)]\s+/gm, '\n');

    const lines = normalized.split('\n').map((l) => l.trim()).filter(Boolean);
    const fragments = [];
    const seenFrags = new Set();

    for (const line of lines) {
      const sentenceParts = line
        .split(/(?<=[.!?])\s+|;\s+|\s+—\s+|\s+\|\s+/)
        .map((p) => p.trim())
        .filter(Boolean);

      for (const part of sentenceParts) {
        const pivots = part
          .split(/\s+(?:and also|oh and|also gotta|also need to|plus|and then)\s+/i)
          .map((s) => s.trim())
          .filter(Boolean);

        for (const piece of pivots) {
          const verbSplit = splitPairedActions(piece);
          for (const v of verbSplit) {
            const cleaned = v.replace(/^[,.\s]+|[,.\s]+$/g, '').trim();
            const key = cleaned.toLowerCase().replace(/\s+/g, ' ');
            if (cleaned.length >= 3 && !seenFrags.has(key)) {
              seenFrags.add(key);
              fragments.push(cleaned);
            }
          }
        }
      }
    }
    return fragments;
  }

  function splitPairedActions(text) {
    const match = text.match(/^(.{12,}?)(?:,\s*|\s+)and\s+([a-z]+\s+.{6,})$/i);
    if (!match) return [text];
    const secondFirstWord = match[2].trim().split(/\s+/)[0].toLowerCase();
    if (ACTION_VERBS.includes(secondFirstWord)) {
      return [match[1].trim(), match[2].trim()];
    }
    return [text];
  }

  function stripActionFluff(text) {
    let out = text.trim();
    const prefixes = [
      /^(?:ok|okay|ugh|oh|wait|hey|man|so)[,\s]+/i,
      /^(?:i\s+)?(?:really\s+)?(?:need to|have to|gotta|got to|must|should|want to|wanna)\s+/i,
      /^(?:don'?t forget to|remember to|make sure to|try to)\s+/i,
      /^(?:also|then|next)[,\s]+/i,
    ];
    let changed = true;
    while (changed) {
      changed = false;
      for (const re of prefixes) {
        const next = out.replace(re, '').trim();
        if (next !== out && next.length >= 3) {
          out = next;
          changed = true;
        }
      }
    }
    out = out.replace(/[!]+$/g, '').replace(/\.+$/g, '').trim();
    return out.charAt(0).toUpperCase() + out.slice(1);
  }

  function detectTheme(text) {
    const lower = text.toLowerCase();
    let bestTheme = { id: 'IDEA', label: 'Wildcard', color: 'frost' };
    let bestHits = 0;

    for (const rule of THEME_RULES) {
      let hits = 0;
      for (const word of rule.words) {
        const re = new RegExp(`\\b${word.replace(/\s+/g, '\\s+')}\\b`, 'i');
        if (re.test(lower)) hits += 1;
      }
      if (hits > bestHits) {
        bestHits = hits;
        bestTheme = { id: rule.id, label: rule.label, color: rule.color };
      }
    }
    return bestTheme;
  }

  function classifyFragment(raw) {
    const lower = raw.toLowerCase();
    const cleaned = raw.trim();

    const hasQuestion = /\?$/.test(cleaned) || /^(?:should i|what if|why does|why do|how do|can we|could we|is it)/i.test(lower);
    const hasHookCue = /^(?:hook|idea|angle|headline|pitch|hot take|thesis)\s*:/i.test(lower)
      || /\b(?:what if|nobody wants|nobody talks|everyone hates|instead of|stop\s+[a-z]+ing)\b/i.test(lower)
      || (/why\s+does/i.test(lower) && cleaned.length > 20);
    const hasBlockerOrDoubt = /\b(?:not sure|unsure|maybe|someday|blocked on|stuck on|drowning|scattered|worried|feeling)\b/i.test(lower);

    const colonListMatch = cleaned.match(/^([a-z\s]{3,20}):\s*(.+)$/i);
    if (colonListMatch && !/^(?:hook|idea|angle|headline|pitch|note)\b/i.test(colonListMatch[1])) {
      return { kind: 'action', score: 3, raw: cleaned };
    }

    let actionScore = 0;
    if (/\b(?:need to|have to|gotta|got to|must|remember to|don'?t forget|make sure|ping|email|call|text|fix|ship|book|buy|clean|record|message|reply|test|update|sketch)\b/i.test(lower)) {
      actionScore += 3;
    }
    if (/\b(?:today|tonight|tomorrow|noon|before|friday|saturday|sunday|thursday|5pm|morning|5 minutes)\b/i.test(lower)) {
      actionScore += 2;
    }
    const firstWord = stripActionFluff(cleaned).split(/\s+/)[0].toLowerCase();
    if (ACTION_VERBS.includes(firstWord)) actionScore += 2;

    if (hasHookCue && actionScore < 3) return { kind: 'hook', score: 4, raw: cleaned };
    if (hasBlockerOrDoubt && actionScore <= 2) return { kind: 'parking', score: 3, raw: cleaned };
    if (hasQuestion && actionScore <= 1) return { kind: 'parking', score: 2, raw: cleaned };
    if (actionScore >= 2) return { kind: 'action', score: actionScore, raw: cleaned };
    if (hasQuestion || cleaned.endsWith('?')) return { kind: 'parking', score: 2, raw: cleaned };
    return { kind: 'hook', score: 2, raw: cleaned };
  }

  function scoreActionEffort(title, raw) {
    const lower = `${title} ${raw}`.toLowerCase();
    const firstWord = title.split(/\s+/)[0].toLowerCase();

    const urgent = /\b(?:today|tonight|noon|before|asap|now|5pm|8pm|!!|test|quiz|homework)\b/.test(lower);
    const isQuick = QUICK_WIN_VERBS.has(firstWord)
      || /\b(?:5\s*min|quick|feed|pack|clean|ask|buy|tidy)\b/.test(lower)
      || title.split(/\s+/).length <= 5;

    if (urgent && isQuick) return { badge: '⚡ SUPER FAST • MUST DO', sprintScore: 98, tone: 'coral' };
    if (urgent) return { badge: '🔥 DO TODAY', sprintScore: 90, tone: 'coral' };
    if (isQuick) return { badge: '🌟 QUICK WIN <5M', sprintScore: 84, tone: 'lime' };
    if (/\b(?:build|sketch|draw|paint|read|write|practice|study|finish|project)\b/.test(lower)) {
      return { badge: '🎯 FOCUS QUEST', sprintScore: 70, tone: 'cobalt' };
    }
    return { badge: '✨ NEXT MISSION', sprintScore: 60, tone: 'yellow' };
  }

  function extractKeywords(text, limit = 6) {
    const counts = new Map();
    const tokens = text
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !STOPWORDS.has(w) && !/^\d+$/.test(w));

    for (const token of tokens) {
      counts.set(token, (counts.get(token) || 0) + 1);
    }

    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
      .slice(0, limit)
      .map(([word]) => word);
  }

  function synthesizeCatchyHooks(rawIdeas, actions, keywords, themes) {
    const hooks = [];
    const seen = new Set();

    function pushHook(tag, title, subline, color, theme) {
      const key = title.toLowerCase().slice(0, 48);
      if (seen.has(key)) return;
      seen.add(key);
      hooks.push({
        id: uid('hook'),
        tag,
        title,
        subline,
        color,
        theme: theme || detectTheme(title),
        stamped: false,
        branches: [],
      });
    }

    for (const raw of rawIdeas) {
      const cleaned = raw
        .replace(/^(?:hook|idea|angle|headline|pitch)(?:\s+idea)?\s*:\s*/i, '')
        .replace(/^["“]|["”]$/g, '')
        .trim();
      const cap = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
      const isContrast = /\b(?:nobody|everyone|stop|instead|than|slow|fast|taxes)\b/i.test(cleaned);
      pushHook(
        isContrast ? 'CONTRAST HOOK' : 'SPARK REFINED',
        cap,
        'Distilled straight from your raw thought.',
        isContrast ? 'coral' : 'yellow',
        detectTheme(cleaned)
      );
    }

    const topicA = keywords[0] || 'quest';
    const topicB = keywords[1] || 'adventure';
    const topAction = actions[0] ? actions[0].title : `start ${topicA}`;
    const primaryTheme = themes[0] || { id: 'CONTENT', label: 'Games & Crafts', color: 'lilac' };

    if (keywords.length >= 1) {
      pushHook(
        'AWESOME TITLE',
        `Super ${topicA.charAt(0).toUpperCase() + topicA.slice(1)} + ${topicB.charAt(0).toUpperCase() + topicB.slice(1)} Adventure!`,
        `Fun title built from your "${primaryTheme.label}" ideas.`,
        'lime',
        primaryTheme
      );
    }

    if (actions.length >= 1) {
      pushHook(
        'QUEST STARTER',
        `Step 1 is easy — just ${topAction.charAt(0).toLowerCase() + topAction.slice(1)}!`,
        'Friendly bite-sized starter for your top mission.',
        'cobalt',
        actions[0].theme
      );
    }

    if (keywords.length >= 2 && hooks.length < 4) {
      pushHook(
        'CREATIVE SPIN',
        `What if your ${topicA} was the coolest ${topicB} challenge of the week?`,
        'Cool title idea for a poster, comic, or class project.',
        'lavender',
        { id: 'CONTENT', label: 'Games & Crafts', color: 'lilac' }
      );
    }

    return hooks.slice(0, 6);
  }

  /**
   * Expand any idea text into 3 fun kid-friendly sub-steps (Cool Spin, Mini Build, Buddy Check)
   */
  function expandIdea(seedText, categoryId) {
    const clean = (seedText || 'This idea').replace(/^["“]|["”]$/g, '').trim();
    const kws = extractKeywords(clean, 3);
    const focus = kws[0] || 'idea';

    return [
      {
        id: uid('br'),
        emoji: '🎨',
        label: 'COOL SPIN',
        text: `Give "${focus}" a fun theme, nickname, or comic doodle!`,
        categoryId: categoryId || 'CONTENT',
      },
      {
        id: uid('br'),
        emoji: '🛠️',
        label: '5-MIN START',
        text: `Try a tiny 5-min mini version of "${clean.slice(0, 38)}${clean.length > 38 ? '…' : ''}"`,
        categoryId: categoryId || 'BUILD',
      },
      {
        id: uid('br'),
        emoji: '🏆',
        label: 'BUDDY CHECK',
        text: `Show your idea to a friend, sibling, or parent to level it up!`,
        categoryId: categoryId || 'PEOPLE',
      },
    ];
  }

  /**
   * Build initial Mindmap nodes & edges from synthesis result
   */
  function buildMindmap(result) {
    const topic = result.keywords[0]
      ? `${result.keywords[0].toUpperCase()} STUDIO`
      : 'MINDFLUX CORE';

    const nodes = [
      {
        id: 'root',
        parentId: null,
        kind: 'ROOT',
        categoryId: 'IDEA',
        title: topic,
        x: 420,
        y: 60,
      },
    ];

    const themes = result.themes.length
      ? result.themes
      : [{ id: 'IDEA', label: 'Wildcard' }];

    // Include hooks as a dedicated top-level branch so zero nodes ever collide on initial render
    const branchGroups = themes.map((t) => ({
      id: `theme_${t.id}`,
      categoryId: t.id,
      title: t.label,
      children: [
        ...result.actions.filter((a) => a.theme.id === t.id).map((a) => ({
          id: `mm_${a.id}`,
          kind: 'ACTION',
          title: a.title,
          categoryId: t.id,
        })),
        ...result.parking.filter((p) => p.theme.id === t.id).map((p) => ({
          id: `mm_${p.id}`,
          kind: 'QUESTION',
          title: p.title,
          categoryId: t.id,
        })),
      ],
    }));

    if (result.hooks.length) {
      branchGroups.push({
        id: 'theme_HOOKS',
        categoryId: 'CONTENT',
        title: 'Catchy Hooks',
        children: result.hooks.slice(0, 2).map((h) => ({
          id: `mm_${h.id}`,
          kind: 'HOOK',
          title: h.title,
          categoryId: h.theme ? h.theme.id : 'CONTENT',
        })),
      });
    }

    const colWidth = 248;
    const totalW = branchGroups.length * colWidth;
    const rootX = Math.max(24, Math.round(totalW / 2 - 122));
    nodes[0].x = rootX;
    nodes[0].y = 24;

    branchGroups.forEach((grp, gIdx) => {
      const gx = 24 + gIdx * colWidth;
      nodes.push({
        id: grp.id,
        parentId: 'root',
        kind: 'BRANCH',
        categoryId: grp.categoryId,
        title: grp.title,
        x: gx,
        y: 175,
      });

      grp.children.slice(0, 4).forEach((child, cIdx) => {
        nodes.push({
          id: child.id,
          parentId: grp.id,
          kind: child.kind,
          categoryId: child.categoryId,
          title: child.title,
          x: gx,
          y: 315 + cIdx * 185,
        });
      });
    });

    return nodes;
  }

  /**
   * Build Flowchart process steps from synthesis result
   */
  function buildFlowchart(result) {
    const steps = [];
    const topic = result.keywords[0] || 'brain dump';

    steps.push({
      id: uid('flow'),
      shape: 'pill',
      role: 'TRIGGER',
      categoryId: 'IDEA',
      title: `Raw ${topic} captured`,
    });

    if (result.parking[0]) {
      steps.push({
        id: uid('flow'),
        shape: 'decision',
        role: 'DECISION GATE',
        categoryId: result.parking[0].theme.id,
        title: result.parking[0].title,
      });
    } else {
      steps.push({
        id: uid('flow'),
        shape: 'decision',
        role: 'FILTER',
        categoryId: 'BUILD',
        title: 'Quick win (<5m) or Deep focus?',
      });
    }

    result.actions.slice(0, 4).forEach((a, idx) => {
      steps.push({
        id: uid('flow'),
        shape: 'step',
        role: `STEP 0${idx + 1}`,
        categoryId: a.theme.id,
        title: a.title,
      });
    });

    steps.push({
      id: uid('flow'),
      shape: 'pill',
      role: 'OUTCOME',
      categoryId: 'LIFE',
      title: result.hooks[0] ? `Ship: "${result.hooks[0].title.slice(0, 44)}${result.hooks[0].title.length > 44 ? '…' : ''}"` : 'Clear desk & celebrate win!',
    });

    return steps;
  }

  function detectTimePlaceThingPrompts(actions) {
    const timeRe = /\b(today|tonight|tomorrow|noon|morning|evening|afternoon|monday|tuesday|wednesday|thursday|friday|saturday|sunday|weekend|next week|\d{1,2}(?::\d{2})?\s?(?:am|pm)|before\s+\w+)\b/i;
    const placeRe = /\b(at\s+(?:the\s+)?[a-z0-9]{3,20}|dentist|doctor|gym|office|studio|airport|station|cafe|coffee shop|store|clinic|library|school|home)\b/i;
    const thingRe = /\b(buy|book|bring|pack|pick up|order|tickets?|espresso|groceries|invoice|figma|keys|laptop|photos|chair)\b/i;

    const prompts = [];
    for (const action of actions) {
      const text = `${action.title} ${action.raw}`;
      const timeCue = text.match(timeRe)?.[0] || null;
      const placeCue = text.match(placeRe)?.[0] || null;
      const thingCue = text.match(thingRe)?.[0] || null;

      if (!timeCue && !placeCue && !thingCue) continue;

      const tags = [];
      const cues = [];
      if (timeCue) { tags.push('TIME'); cues.push(`🕒 ${timeCue}`); }
      if (placeCue) { tags.push('PLACE'); cues.push(`📍 ${placeCue}`); }
      if (thingCue && tags.length < 2) { tags.push('ITEM'); cues.push(`🎒 ${thingCue}`); }

      const kindLabel = tags.join(' • ');
      const cueSummary = cues.join('  ');
      let question = '';
      if (timeCue && placeCue) {
        question = `Oooh! I spotted a time & place (${cueSummary}) for "${action.title}". Want me to set a reminder alarm so you don't forget?`;
      } else if (timeCue) {
        question = `This has an exact time (${cueSummary}) — want a reminder countdown on your Quest Board?`;
      } else if (placeCue) {
        question = `Looks like you're going somewhere (${cueSummary}) — want to add what to pack or set a reminder?`;
      } else {
        question = `I spotted something important (${cueSummary}) — want to add a quick note or reminder?`;
      }

      const lower = text.toLowerCase();
      const suggestedMinutes = (lower.includes('tomorrow') || lower.includes('morning')) ? 720 : (lower.includes('tonight') ? 180 : 30);

      prompts.push({
        id: uid('ask'),
        actionId: action.id,
        emoji: timeCue ? '⏰' : (placeCue ? '📍' : '🎒'),
        kindLabel,
        detectedCue: cueSummary,
        question,
        originalTitle: action.title,
        suggestedMinutes,
        resolved: false,
      });
    }
    return prompts.slice(0, 5);
  }

  function synthesize(rawText) {
    const trimmed = (rawText || '').trim();
    if (!trimmed) {
      return {
        actions: [],
        hooks: [],
        parking: [],
        themes: [],
        keywords: [],
        microSprint: null,
        mindmapNodes: [],
        flowchartSteps: [],
        stats: { fragments: 0, clarityScore: 0, quickWins: 0 },
      };
    }

    const fragments = splitIntoFragments(trimmed);
    const actions = [];
    const rawHooks = [];
    const parking = [];
    const themeCounts = new Map();

    for (const frag of fragments) {
      const theme = detectTheme(frag);
      const verdict = classifyFragment(frag);

      if (verdict.kind === 'action' || verdict.kind === 'parking') {
        themeCounts.set(theme.id, {
          ...theme,
          count: (themeCounts.get(theme.id)?.count || 0) + 1,
        });
      }

      if (verdict.kind === 'action') {
        const title = stripActionFluff(frag);
        const effort = scoreActionEffort(title, frag);
        actions.push({
          id: uid('act'),
          emoji: smartEmoji(title, theme.id),
          title,
          raw: frag,
          theme: { ...theme, emoji: CATEGORY_EMOJI[theme.id] || '🔮' },
          badge: effort.badge,
          tone: effort.tone,
          sprintScore: effort.sprintScore,
          done: false,
          stamp: null,
          branches: [],
        });
      } else if (verdict.kind === 'hook') {
        rawHooks.push(frag);
      } else {
        const cleanQ = frag.charAt(0).toUpperCase() + frag.slice(1);
        parking.push({
          id: uid('park'),
          emoji: cleanQ.endsWith('?') ? '🤔' : smartEmoji(cleanQ, theme.id),
          title: cleanQ,
          theme: { ...theme, emoji: CATEGORY_EMOJI[theme.id] || '🔮' },
          tag: cleanQ.endsWith('?') ? 'OPEN QUESTION' : 'PARKING LOT',
          resolved: false,
        });
      }
    }

    actions.sort((a, b) => b.sprintScore - a.sprintScore);

    const themes = [...themeCounts.values()].sort((a, b) => b.count - a.count);
    const keywords = extractKeywords(trimmed, 6);
    const hooks = synthesizeCatchyHooks(rawHooks, actions, keywords, themes);

    const microSprint = actions[0]
      ? {
          actionId: actions[0].id,
          title: actions[0].title,
          badge: actions[0].badge,
          reason: actions[0].sprintScore >= 80
            ? 'Fastest win to break mental logjam right now.'
            : 'Highest-leverage step to unlock everything else.',
        }
      : null;

    const quickWins = actions.filter((a) => a.badge.includes('QUICK WIN')).length;
    const rawWordCount = trimmed.split(/\s+/).length;
    const clarityScore = Math.min(
      99,
      Math.max(42, Math.round(58 + actions.length * 6 + hooks.length * 5 - Math.min(18, rawWordCount / 14)))
    );

    const result = {
      actions,
      hooks,
      parking,
      themes,
      keywords,
      microSprint,
      stats: {
        fragments: fragments.length,
        clarityScore,
        quickWins,
      },
    };

    result.mindmapNodes = buildMindmap(result);
    result.flowchartSteps = buildFlowchart(result);
    result.checkPrompts = detectTimePlaceThingPrompts(actions);

    return result;
  }

  global.MindfluxEngine = {
    DEFAULT_CATEGORY_COLORS,
    PASTEL_COMBO_PRESETS,
    synthesize,
    expandIdea,
    smartEmoji,
    mintSparkBooster,
    buildMindmap,
    buildFlowchart,
    uid,
  };
})(window);
