/**
 * Mindflux Synthesizer Engine
 * Transforms messy brain dumps into Action Cards, Catchy Hooks, Parking Lot items,
 * expandable Mindmap trees, Flowchart steps, and Infographic stats.
 */
(function (global) {
  'use strict';

  // Clearly differentiated pastel color codes divided by project, class & life category
  const DEFAULT_CATEGORY_COLORS = {
    BUILD:   { label: 'School & Study',   hex: '#BAE6FD', accent: '#0284C7', ink: '#111111', combo: 'Bright Sky Blue' },
    CONTENT: { label: 'Games & Crafts',   hex: '#E9D5FF', accent: '#7C3AED', ink: '#111111', combo: 'Electric Lilac' },
    PEOPLE:  { label: 'Friends & Sports', hex: '#FED7AA', accent: '#EA580C', ink: '#111111', combo: 'Apricot Peach' },
    MONEY:   { label: 'Pets & Chores',    hex: '#A7F3D0', accent: '#059669', ink: '#111111', combo: 'Emerald Mint' },
    LIFE:    { label: 'Snacks & Breaks',  hex: '#FEF08A', accent: '#CA8A04', ink: '#111111', combo: 'Butter Lemon' },
    IDEA:    { label: 'Wild Ideas',       hex: '#FBCFE8', accent: '#DB2777', ink: '#111111', combo: 'Bubblegum Pink' },
  };

  const PASTEL_COMBO_PRESETS = [
    {
      id: 'cool-studio',
      name: 'Bold Pastels (Default)',
      colors: {
        BUILD: '#BAE6FD',
        CONTENT: '#E9D5FF',
        PEOPLE: '#FED7AA',
        MONEY: '#A7F3D0',
        LIFE: '#FEF08A',
        IDEA: '#FBCFE8',
      },
    },
    {
      id: 'candy-unicorn',
      name: '🦄 Neon Candy Pop',
      colors: {
        BUILD: '#93C5FD',
        CONTENT: '#D8B4FE',
        PEOPLE: '#FDBA74',
        MONEY: '#6EE7B7',
        LIFE: '#FDE047',
        IDEA: '#F9A8D4',
      },
    },
    {
      id: 'dino-space',
      name: '🦖 Jungle & Galaxy',
      colors: {
        BUILD: '#A5F3FC',
        CONTENT: '#DDD6FE',
        PEOPLE: '#FECACA',
        MONEY: '#BBF7D0',
        LIFE: '#FEF9C3',
        IDEA: '#F5D0FE',
      },
    },
    {
      id: 'mermaid-ice',
      name: '🌊 Crisp High-Contrast',
      colors: {
        BUILD: '#BAE6FD',
        CONTENT: '#E9D5FF',
        PEOPLE: '#FED7AA',
        MONEY: '#99F6E4',
        LIFE: '#ECFCCB',
        IDEA: '#FCE7F3',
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
          .split(/\s+(?:and also|oh and|also gotta|also need to|plus|and then|then also)\s+|,\s+(?=(?:also|then|remind|make|set|add|go|buy|finish|study|read|write|call|email|text|clean|pack|feed|bring)\b)/i)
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
    const out = [];
    let rest = text.trim();
    const pairRx = /^(.{10,}?)(?:,\s*|\s+)and\s+(?:to\s+)?([a-z]+\s+.{4,})$/i;
    for (let i = 0; i < 4; i += 1) {
      const match = rest.match(pairRx);
      if (!match) break;
      const secondPart = match[2].trim();
      const secondFirstWord = secondPart.split(/\s+/)[0].toLowerCase();
      if (!ACTION_VERBS.includes(secondFirstWord) && !/^(?:remind|remember|go|study|practice|prepare|pack|pick|bring)\b/i.test(secondPart)) {
        break;
      }
      out.push(match[1].trim());
      rest = secondPart;
    }
    out.push(rest);
    return out;
  }

  function cleanGrammarAndCase(text) {
    let out = String(text || '').trim().replace(/\s+/g, ' ');
    const quickFixes = [
      [/\bteh\b/gi, 'the'],
      [/\badn\b/gi, 'and'],
      [/\bremidner\b|\bremainder\b/gi, 'reminder'],
      [/\bhomewrk\b|\bhomewrok\b/gi, 'homework'],
      [/\bprioty\b/gi, 'priority'],
      [/\bi\b/g, 'I'],
      [/\bim\b/gi, "I'm"],
      [/\bdont\b/gi, "don't"],
      [/\bcant\b/gi, "can't"],
      [/\bwont\b/gi, "won't"],
      [/\bdidnt\b/gi, "didn't"],
      [/\bdoesnt\b/gi, "doesn't"],
      [/\b(\w+)\s+\1\b/gi, '$1'],
    ];
    for (const [rx, rep] of quickFixes) {
      out = out.replace(rx, rep);
    }
    out = out.replace(/^(?:to|and|so|also|then)\s+/i, '');
    out = out.replace(/[,;:\s]+(?:and|to|at|for|with)?$/i, '');
    out = out.replace(/[.!]+$/g, '').trim();
    if (!out) return '';
    return out.charAt(0).toUpperCase() + out.slice(1);
  }

  function stripActionFluff(text) {
    let out = cleanGrammarAndCase(text);
    const prefixes = [
      /^(?:ok|okay|ugh|oh|wait|hey|man|so|please|plz)[,\s]+/i,
      /^(?:make|create|add|set|put|schedule)\s+(?:a\s+|an\s+)?reminder\s*(?:for|about|to|:)?\s*/i,
      /^(?:remind\s+me)\s*(?:to|about|for|that|:)?\s*/i,
      /^(?:i\s+)?(?:really\s+)?(?:need to|have to|gotta|got to|must|should|want to|wanna|am going to|going to)\s+/i,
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
    return cleanGrammarAndCase(out) || cleanGrammarAndCase(text);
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
    const actionScoreHints = /\b(?:remind|reminder|need to|have to|gotta|got to|must|remember to|don'?t forget|make sure|ping|email|call|text|fix|ship|book|buy|clean|record|message|reply|test|update|sketch|finish|study|practice)\b/i;
    if (actionScoreHints.test(lower)) {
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

  function extractCleanReminderTitle(title, timeCue) {
    let clean = stripActionFluff(title);
    if (timeCue) {
      const escCue = timeCue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const strippedCue = clean
        .replace(new RegExp(`\\s*(?:by|at|on|before|for|until|around)?\\s*\\b${escCue}\\b\\s*`, 'i'), ' ')
        .trim();
      if (strippedCue.length >= 4) clean = strippedCue;
    }
    clean = cleanGrammarAndCase(clean);
    if (clean.length > 72) {
      clean = `${clean.slice(0, 69).trim()}…`;
    }
    return clean;
  }

  function inferSuggestedMinutes(text, timeCue) {
    const lower = text.toLowerCase();
    const clockMatch = (timeCue || lower).match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
    if (clockMatch) {
      let hr = Number(clockMatch[1]) % 12;
      if (clockMatch[3].toLowerCase() === 'pm') hr += 12;
      const min = Number(clockMatch[2] || 0);
      const now = new Date();
      const target = new Date(now);
      target.setHours(hr, min, 0, 0);
      if (lower.includes('tomorrow') || target.getTime() <= now.getTime() + 60000) {
        target.setDate(target.getDate() + 1);
      }
      return Math.max(5, Math.round((target.getTime() - now.getTime()) / 60000));
    }
    const inMinMatch = lower.match(/\bin\s+(\d{1,3})\s*(?:mins?|minutes?)\b/);
    if (inMinMatch) return Math.max(5, Number(inMinMatch[1]));
    const inHrMatch = lower.match(/\bin\s+(\d{1,2})\s*(?:hrs?|hours?)\b/);
    if (inHrMatch) return Math.max(15, Number(inHrMatch[1]) * 60);
    if (lower.includes('tomorrow') || lower.includes('morning')) return 720;
    if (lower.includes('tonight')) return 180;
    return 30;
  }

  function detectTimePlaceThingPrompts(actions) {
    const timeRe = /\b(today|tonight|tomorrow|noon|morning|evening|afternoon|monday|tuesday|wednesday|thursday|friday|saturday|sunday|weekend|next week|in\s+\d+\s*(?:mins?|minutes?|hrs?|hours?)|\d{1,2}(?::\d{2})?\s?(?:am|pm)|before\s+\w+)\b/i;
    const placeRe = /\b(at\s+(?:the\s+)?(?![0-9]{1,2}(?::[0-9]{2})?\s?(?:am|pm)\b|noon\b|midnight\b|night\b)[a-z][a-z0-9\s-]{2,18}|dentist|doctor|gym|office|studio|airport|station|cafe|coffee shop|store|clinic|library|school|home)\b/i;
    const thingRe = /\b(buy|book|bring|pack|pick up|order|tickets?|espresso|groceries|invoice|figma|keys|laptop|photos|chair)\b/i;

    const prompts = [];
    for (const action of actions) {
      const text = `${action.title} ${action.raw}`;
      const timeCue = text.match(timeRe)?.[0] || null;
      const placeCue = text.match(placeRe)?.[0] || null;
      const thingCue = text.match(thingRe)?.[0] || null;

      if (!timeCue && !placeCue && !thingCue && !/\bremind(?:er)?\b/i.test(action.raw)) continue;

      const tags = [];
      const cues = [];
      if (timeCue) { tags.push('TIME'); cues.push(`🕒 ${timeCue}`); }
      if (placeCue) { tags.push('PLACE'); cues.push(`📍 ${placeCue.trim()}`); }
      if (thingCue && tags.length < 2) { tags.push('ITEM'); cues.push(`🎒 ${thingCue}`); }
      if (!tags.length) { tags.push('REMINDER'); cues.push('⏰ Reminder'); }

      const cleanReminderTitle = extractCleanReminderTitle(action.title, timeCue);
      const kindLabel = tags.join(' • ');
      const cueSummary = cues.join(' ');
      let question = '';
      if (timeCue && placeCue) {
        question = `I spotted a time and place (${cueSummary}) for "${cleanReminderTitle}". Want to set a reminder for it?`;
      } else if (timeCue) {
        question = `This has a specific time (${cueSummary}) for "${cleanReminderTitle}". Want to schedule a reminder?`;
      } else if (placeCue) {
        question = `Looks like a trip or location (${cueSummary}) for "${cleanReminderTitle}". Want a reminder or checklist?`;
      } else {
        question = `Want to save a clean reminder for "${cleanReminderTitle}"?`;
      }

      const suggestedMinutes = inferSuggestedMinutes(text, timeCue);

      prompts.push({
        id: uid('ask'),
        actionId: action.id,
        emoji: timeCue ? '⏰' : (placeCue ? '📍' : '🎒'),
        kindLabel,
        detectedCue: cueSummary,
        question,
        originalTitle: cleanReminderTitle,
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
    polishTitle: stripActionFluff,
    uid,
  };
})(window);
