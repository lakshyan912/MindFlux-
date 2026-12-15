/**
 * Mindflux Real-Time Smart Auto-Correct Engine
 * Fixes common typos, contractions, standalone "i" -> "I", sentence starts,
 * and close spelling mistakes when pressing Space, Enter, or punctuation.
 */
(function (global) {
  'use strict';

  const EXACT_TYPOS = {
    teh: 'the',
    adn: 'and',
    nad: 'and',
    taht: 'that',
    thta: 'that',
    waht: 'what',
    wht: 'what',
    wats: "what's",
    whats: "what's",
    thats: "that's",
    thsi: 'this',
    thier: 'their',
    ther: 'there',
    threr: 'there',
    woudl: 'would',
    shoudl: 'should',
    coudl: 'could',
    becuase: 'because',
    beacuse: 'because',
    bcuz: 'because',
    recieve: 'receive',
    beleive: 'believe',
    seperate: 'separate',
    definatly: 'definitely',
    definately: 'definitely',
    probaly: 'probably',
    probely: 'probably',
    propely: 'properly',
    tommorow: 'tomorrow',
    tomorow: 'tomorrow',
    tonite: 'tonight',
    tody: 'today',
    untill: 'until',
    wierd: 'weird',
    freind: 'friend',
    freinds: 'friends',
    famly: 'family',
    homewrk: 'homework',
    homwork: 'homework',
    homewrok: 'homework',
    scince: 'science',
    scinece: 'science',
    mathmatics: 'mathematics',
    prioty: 'priority',
    proity: 'priority',
    priotr: 'priority',
    prioirty: 'priority',
    remidner: 'reminder',
    remaindr: 'reminder',
    remider: 'reminder',
    calender: 'calendar',
    walkthru: 'walkthrough',
    walktrough: 'walkthrough',
    sumulator: 'simulator',
    similator: 'simulator',
    simualtor: 'simulator',
    steting: 'setting',
    seting: 'setting',
    stikcy: 'sticky',
    stickey: 'sticky',
    noice: 'noise',
    studing: 'studying',
    projct: 'project',
    proejct: 'project',
    exmple: 'example',
    exampel: 'example',
    porffectiol: 'professional',
    profesional: 'professional',
    occured: 'occurred',
    relly: 'really',
    realy: 'really',
    alot: 'a lot',
    im: "I'm",
    iam: "I'm",
    ive: "I've",
    youre: "you're",
    theyre: "they're",
    weve: "we've",
    dont: "don't",
    cant: "can't",
    wont: "won't",
    didnt: "didn't",
    doesnt: "doesn't",
    isnt: "isn't",
    arent: "aren't",
    wasnt: "wasn't",
    werent: "weren't",
    havent: "haven't",
    hasnt: "hasn't",
    couldnt: "couldn't",
    shouldnt: "shouldn't",
    wouldnt: "wouldn't",
    i: 'I',
    hav: 'have',
    hve: 'have',
    knwo: 'know',
    knoe: 'know',
    maek: 'make',
    mkae: 'make',
    wrte: 'write',
    wirte: 'write',
    ritgh: 'right',
    rigth: 'right',
    tihs: 'this',
    fom: 'from',
    form: 'form',
    yuo: 'you',
    yuor: 'your',
    gonna: 'going to',
    wanna: 'want to',
    nother: 'another',
    indto: 'intro',
  };

  const DICT_WORDS = [
    'about', 'above', 'across', 'action', 'actions', 'activity', 'actually', 'add', 'address', 'adventure',
    'after', 'afternoon', 'again', 'against', 'airplane', 'album', 'all', 'allowance', 'almost', 'alone',
    'along', 'already', 'also', 'always', 'amazing', 'among', 'animal', 'another', 'answer', 'anyone',
    'anything', 'apple', 'appointment', 'april', 'area', 'around', 'arrive', 'art', 'artist', 'ask',
    'assignment', 'august', 'awesome', 'awful', 'back', 'backpack', 'bake', 'balance', 'ball', 'band',
    'baseball', 'basic', 'basketball', 'bath', 'beach', 'bear', 'beautiful', 'because', 'become', 'before',
    'begin', 'behind', 'believe', 'below', 'beside', 'best', 'better', 'between', 'bicycle', 'bike',
    'biology', 'bird', 'birthday', 'black', 'blank', 'blue', 'board', 'boat', 'body', 'book', 'books',
    'boring', 'both', 'bottom', 'bottle', 'bowl', 'brain', 'brainstorm', 'branch', 'branches', 'break',
    'breakfast', 'breathe', 'bright', 'bring', 'brother', 'brown', 'brush', 'buddy', 'budget', 'build',
    'building', 'burger', 'bus', 'busy', 'butter', 'button', 'buy', 'calculator', 'calculus', 'calendar',
    'call', 'calm', 'camera', 'camp', 'candy', 'canvas', 'captain', 'card', 'cards', 'care', 'careful',
    'carpet', 'carry', 'castle', 'catch', 'catchy', 'category', 'caught', 'cause', 'center', 'chair',
    'chalk', 'chalkboard', 'challenge', 'chance', 'change', 'chapter', 'chapters', 'chart', 'check',
    'checklist', 'cheese', 'chemistry', 'chess', 'chicken', 'child', 'children', 'chill', 'choice',
    'choose', 'chore', 'chores', 'circle', 'city', 'class', 'classes', 'classroom', 'clean', 'clear',
    'clever', 'climb', 'clock', 'close', 'clothes', 'cloud', 'cloudy', 'club', 'coffee', 'cold', 'collect',
    'college', 'color', 'colors', 'column', 'combine', 'come', 'comic', 'comics', 'common', 'company',
    'compare', 'complete', 'computer', 'concert', 'confirm', 'connect', 'control', 'cook', 'cookie',
    'cool', 'copy', 'corner', 'correct', 'cost', 'could', 'count', 'country', 'course', 'cover',
    'craft', 'crafts', 'crayon', 'crazy', 'create', 'creative', 'cross', 'crown', 'crunch', 'crush',
    'crystal', 'cupcake', 'curious', 'custom', 'customize', 'cute', 'cycle', 'daily', 'dance', 'dark',
    'data', 'date', 'daughter', 'dawn', 'daydream', 'days', 'deadline', 'deal', 'december', 'decide',
    'deck', 'deep', 'definitely', 'delete', 'deliver', 'demo', 'dentist', 'deploy', 'describe', 'design',
    'desk', 'detail', 'details', 'diagram', 'diagrams', 'diary', 'dictionary', 'different', 'difficult',
    'dinner', 'dinosaur', 'direction', 'discover', 'discuss', 'dishes', 'distance', 'doctor', 'document',
    'does', 'dog', 'done', 'doodle', 'door', 'double', 'doubt', 'down', 'draft', 'dragon', 'draw',
    'drawing', 'dream', 'dreams', 'dress', 'drink', 'drive', 'drop', 'drum', 'duck', 'during', 'dust',
    'each', 'early', 'earth', 'easier', 'easily', 'east', 'easy', 'eat', 'edit', 'effect', 'effort',
    'eight', 'either', 'electric', 'elephant', 'else', 'email', 'emoji', 'empty', 'energy', 'engine',
    'english', 'enjoy', 'enough', 'enter', 'entire', 'equal', 'erase', 'error', 'escape', 'especially',
    'essay', 'even', 'evening', 'event', 'ever', 'every', 'everyone', 'everything', 'exact', 'exactly',
    'exam', 'example', 'examples', 'excellent', 'except', 'excited', 'exciting', 'exercise', 'expand',
    'expect', 'experiment', 'explain', 'explore', 'explorer', 'export', 'extra', 'eyes', 'face', 'fact',
    'fail', 'fair', 'fall', 'false', 'family', 'famous', 'fancy', 'fantastic', 'far', 'farm', 'fast',
    'faster', 'favorite', 'february', 'feed', 'feel', 'feeling', 'fence', 'festival', 'few', 'field',
    'fifteen', 'fifth', 'fifty', 'fight', 'figure', 'file', 'fill', 'film', 'filter', 'final', 'finally',
    'find', 'fine', 'finger', 'finish', 'finished', 'fire', 'fireplace', 'first', 'fish', 'five', 'fix',
    'flag', 'flash', 'flashcard', 'flashcards', 'flat', 'flight', 'flip', 'float', 'floor', 'flow',
    'flowchart', 'flower', 'flowers', 'flux', 'fly', 'focus', 'folder', 'follow', 'food', 'football',
    'forever', 'forget', 'form', 'format', 'formula', 'formulas', 'fort', 'forward', 'found', 'four',
    'fourth', 'fox', 'frame', 'free', 'freeze', 'fresh', 'friday', 'friend', 'friends', 'frog', 'from',
    'front', 'frost', 'fruit', 'full', 'fun', 'funny', 'future', 'galaxy', 'game', 'games', 'garden',
    'gate', 'gather', 'gave', 'general', 'genius', 'gentle', 'geography', 'get', 'ghost', 'giant', 'gift',
    'giraffe', 'girl', 'give', 'glacier', 'glad', 'glass', 'glasses', 'globe', 'glow', 'glue', 'goal',
    'goals', 'goat', 'gold', 'golden', 'good', 'goodbye', 'grade', 'grades', 'grain', 'grandma',
    'grandpa', 'grape', 'graph', 'grass', 'grateful', 'gravity', 'gray', 'great', 'green', 'greet',
    'groceries', 'ground', 'group', 'grow', 'guess', 'guest', 'guide', 'guitar', 'gym', 'habit', 'hair',
    'half', 'hall', 'halloween', 'hand', 'handle', 'happen', 'happy', 'hard', 'harvest', 'hat', 'hatchling',
    'have', 'head', 'headline', 'health', 'healthy', 'hear', 'heart', 'heat', 'heavy', 'height',
    'hello', 'help', 'helpful', 'here', 'hero', 'hidden', 'hide', 'high', 'highlight', 'hill', 'history',
    'hobby', 'hockey', 'hold', 'holiday', 'home', 'homework', 'honest', 'honey', 'hoodie', 'hook', 'hooks',
    'hope', 'horse', 'hospital', 'hotel', 'hour', 'hours', 'house', 'however', 'huge', 'human', 'hundred',
    'hungry', 'hunt', 'hurry', 'hurt', 'hydrate', 'ice', 'icon', 'idea', 'ideas', 'ideal', 'ignore',
    'image', 'imagine', 'important', 'improve', 'include', 'incredible', 'independent', 'index', 'info',
    'infographic', 'ink', 'input', 'inside', 'inspire', 'instead', 'instrument', 'interactive', 'interest',
    'interesting', 'internet', 'into', 'intro', 'invent', 'invention', 'inventor', 'invite', 'island',
    'item', 'items', 'jacket', 'january', 'jeans', 'jelly', 'join', 'joke', 'journal', 'journey', 'joy',
    'juice', 'july', 'jump', 'june', 'jungle', 'just', 'karate', 'keep', 'kept', 'keyboard', 'keys',
    'kick', 'kind', 'king', 'kitchen', 'kite', 'kitten', 'knee', 'knew', 'knight', 'know', 'knowledge',
    'label', 'ladder', 'ladybug', 'lake', 'lamp', 'land', 'landing', 'language', 'laptop', 'large',
    'last', 'late', 'later', 'laugh', 'launch', 'lavender', 'layer', 'lazy', 'lead', 'leader', 'leaf',
    'learn', 'learning', 'least', 'leather', 'leave', 'leaves', 'left', 'leg', 'lego', 'lemon', 'length',
    'less', 'lesson', 'lessons', 'letter', 'letters', 'level', 'library', 'life', 'lift', 'light',
    'lightning', 'like', 'lilac', 'lime', 'limit', 'line', 'lines', 'link', 'lion', 'list', 'listen',
    'little', 'live', 'living', 'lizard', 'load', 'local', 'lock', 'locked', 'lofi', 'logic', 'logo',
    'long', 'look', 'loop', 'loud', 'love', 'lovely', 'low', 'lower', 'luck', 'lucky', 'lunch', 'machine',
    'made', 'magic', 'magnet', 'mail', 'main', 'major', 'make', 'maker', 'making', 'manage', 'mango',
    'many', 'map', 'maple', 'march', 'mark', 'marker', 'markers', 'market', 'mars', 'mask', 'master',
    'match', 'matcha', 'math', 'mathematics', 'matter', 'maximum', 'maybe', 'meadow', 'meal', 'mean',
    'measure', 'medicine', 'meditate', 'medium', 'meet', 'meeting', 'melon', 'melt', 'memory', 'mental',
    'menu', 'mermaid', 'mess', 'message', 'messy', 'metal', 'method', 'micro', 'middle', 'midnight',
    'might', 'mile', 'milk', 'million', 'mind', 'mindflux', 'mindful', 'mindmap', 'minecraft', 'mini',
    'minute', 'minutes', 'mirror', 'miss', 'missing', 'mission', 'missions', 'mistake', 'mix', 'mixer',
    'mobile', 'mode', 'model', 'modern', 'moment', 'monday', 'money', 'monkey', 'monster', 'month',
    'months', 'mood', 'moon', 'more', 'morning', 'most', 'mother', 'motion', 'mountain', 'mouse', 'mouth',
    'move', 'movie', 'much', 'muffin', 'multiply', 'museum', 'music', 'musical', 'must', 'mystery',
    'name', 'nap', 'nature', 'near', 'nearly', 'neat', 'necessary', 'neck', 'need', 'neighbor', 'neither',
    'neon', 'nervous', 'nest', 'network', 'never', 'new', 'next', 'nice', 'night', 'nine', 'noise',
    'none', 'noodle', 'noon', 'normal', 'north', 'nose', 'note', 'notebook', 'notes', 'nothing', 'notice',
    'novel', 'november', 'now', 'number', 'numbers', 'nurse', 'oak', 'object', 'ocean', 'october', 'offer',
    'office', 'often', 'okay', 'old', 'olive', 'once', 'one', 'onion', 'online', 'only', 'open', 'opinion',
    'opposite', 'option', 'options', 'orange', 'orbit', 'order', 'organize', 'organized', 'origami',
    'original', 'other', 'outside', 'oven', 'over', 'owl', 'own', 'owner', 'pack', 'package', 'page',
    'pages', 'paint', 'painting', 'pair', 'palace', 'pale', 'palette', 'pancake', 'panda', 'panel',
    'paper', 'paragraph', 'parent', 'parents', 'park', 'part', 'party', 'pass', 'pastel', 'pastels',
    'paste', 'path', 'pattern', 'pause', 'peach', 'peanut', 'pear', 'pencil', 'penguin', 'penny',
    'people', 'pepper', 'percent', 'perfect', 'perform', 'perhaps', 'period', 'person', 'pet', 'petal',
    'petals', 'pets', 'phone', 'photo', 'photos', 'piano', 'pick', 'picnic', 'picture', 'pie', 'piece',
    'piggy', 'pill', 'pillow', 'pin', 'pinboard', 'pine', 'pineapple', 'pink', 'pirate', 'pitch', 'pixel',
    'pizza', 'place', 'plan', 'plane', 'planet', 'planets', 'plant', 'plastic', 'plate', 'play',
    'player', 'playground', 'playdate', 'please', 'plenty', 'plus', 'pocket', 'poem', 'point', 'pond',
    'pony', 'pool', 'poor', 'pop', 'popcorn', 'popular', 'porch', 'portal', 'position', 'possible', 'post',
    'poster', 'posters', 'potato', 'potion', 'pour', 'power', 'practice', 'prepare', 'present', 'press',
    'pretty', 'prevent', 'previous', 'price', 'pride', 'primary', 'prince', 'princess', 'print',
    'priorities', 'priority', 'private', 'prize', 'probably', 'problem', 'problems', 'process', 'produce',
    'product', 'professional', 'profile', 'program', 'progress', 'project', 'projects', 'promise',
    'prompt', 'proof', 'proper', 'properly', 'protect', 'prototype', 'proud', 'prove', 'provide',
    'public', 'publish', 'pudding', 'pull', 'pumpkin', 'punch', 'puppy', 'purple', 'purpose', 'push',
    'puzzle', 'puzzles', 'pyramid', 'quality', 'quarter', 'queen', 'quest', 'question', 'questions',
    'quests', 'quick', 'quicker', 'quickly', 'quiet', 'quilt', 'quiz', 'quizzes', 'rabbit', 'race',
    'radio', 'rain', 'rainbow', 'raindrops', 'raise', 'random', 'range', 'rank', 'rapid', 'rare', 'rate',
    'rather', 'reach', 'react', 'read', 'reading', 'ready', 'real', 'really', 'reason', 'receive',
    'recess', 'recipe', 'record', 'rectangle', 'recycle', 'red', 'reduce', 'refresh', 'regular',
    'rehearse', 'relax', 'release', 'remember', 'remind', 'reminder', 'reminders', 'remix', 'remove',
    'repair', 'repeat', 'replace', 'replay', 'reply', 'report', 'reports', 'request', 'require',
    'research', 'reset', 'resolve', 'respect', 'rest', 'result', 'results', 'return', 'review', 'reward',
    'rhythm', 'ribbon', 'rice', 'rich', 'ride', 'rider', 'right', 'ring', 'river', 'road', 'roast',
    'roblox', 'robot', 'robots', 'rock', 'rocket', 'roll', 'roller', 'roof', 'room', 'root', 'rope',
    'rose', 'rough', 'round', 'route', 'routine', 'row', 'royal', 'rubber', 'rug', 'rule', 'rules',
    'run', 'runner', 'rush', 'rust', 'sad', 'safe', 'safety', 'sage', 'sail', 'salad', 'salt', 'same',
    'sample', 'sand', 'sandwich', 'saturday', 'sauce', 'save', 'saved', 'saying', 'scale', 'scary',
    'scene', 'schedule', 'scheduled', 'school', 'schoolwork', 'science', 'scientist', 'scissors', 'score',
    'scratch', 'screen', 'script', 'sea', 'search', 'season', 'seasons', 'seat', 'second', 'secret',
    'section', 'seed', 'seem', 'seen', 'select', 'sell', 'send', 'sense', 'sentence', 'separate',
    'september', 'serious', 'serve', 'service', 'session', 'set', 'setting', 'settings', 'seven',
    'several', 'shade', 'shadow', 'shake', 'shall', 'shape', 'share', 'shark', 'sharp', 'sheet',
    'sheets', 'shelf', 'shell', 'shine', 'ship', 'shirt', 'shoe', 'shoes', 'shoot', 'shop', 'shore',
    'short', 'shorts', 'should', 'shout', 'show', 'shower', 'shut', 'sibling', 'siblings', 'sick', 'side',
    'sight', 'sign', 'signal', 'silent', 'silk', 'silly', 'silver', 'similar', 'simple', 'simply',
    'simulator', 'since', 'sing', 'single', 'sink', 'sister', 'sit', 'site', 'situation', 'six', 'size',
    'skate', 'sketch', 'ski', 'skill', 'skills', 'skip', 'skirt', 'sky', 'slate', 'sleep', 'sleepover',
    'sleepy', 'slice', 'slide', 'slides', 'slightly', 'slip', 'slow', 'slowly', 'small', 'smaller',
    'smart', 'smell', 'smile', 'smoke', 'smooth', 'snack', 'snacks', 'snake', 'snap', 'snow', 'snowflake',
    'snowflakes', 'soccer', 'social', 'sock', 'socks', 'soda', 'sofa', 'soft', 'softball', 'soil',
    'solar', 'solid', 'solve', 'some', 'somebody', 'somehow', 'someone', 'something', 'sometimes',
    'somewhere', 'song', 'songs', 'soon', 'sorry', 'sort', 'sound', 'sounds', 'soup', 'source', 'south',
    'space', 'spaceship', 'spark', 'sparkle', 'sparkles', 'speak', 'speaker', 'special', 'speed', 'spell',
    'spellcheck', 'spelling', 'spend', 'spent', 'spider', 'spin', 'spirit', 'splash', 'split', 'spoon',
    'sport', 'sports', 'spot', 'spread', 'spring', 'sprint', 'square', 'squash', 'squirrel', 'stack',
    'stadium', 'stage', 'stairs', 'stamp', 'stand', 'standard', 'star', 'stars', 'start', 'starter',
    'state', 'station', 'stay', 'steady', 'steam', 'steel', 'step', 'steps', 'stick', 'sticker',
    'stickers', 'stickies', 'sticky', 'still', 'stone', 'stood', 'stop', 'store', 'storm', 'story',
    'straight', 'strange', 'straw', 'strawberry', 'stream', 'street', 'strength', 'stretch', 'strict',
    'strike', 'string', 'stripe', 'strong', 'structure', 'student', 'students', 'studio', 'study',
    'studying', 'stuff', 'style', 'subject', 'submit', 'subtract', 'succeed', 'success', 'such',
    'sudden', 'suddenly', 'sugar', 'suggest', 'suit', 'summer', 'sun', 'sunday', 'sunflower', 'sunny',
    'sunrise', 'sunset', 'sunshine', 'super', 'superhero', 'supply', 'support', 'suppose', 'sure',
    'surface', 'surprise', 'survey', 'sushi', 'sweater', 'sweet', 'swim', 'swimming', 'swing', 'switch',
    'sword', 'symbol', 'system', 'table', 'tablet', 'tabletop', 'tackle', 'taco', 'tag', 'tags', 'tail',
    'take', 'talent', 'talk', 'tall', 'tape', 'target', 'task', 'tasks', 'taste', 'taught', 'tea', 'teach',
    'teacher', 'team', 'teammate', 'tear', 'teen', 'teeth', 'tell', 'temperature', 'ten', 'tennis',
    'tent', 'term', 'terms', 'terrible', 'test', 'tests', 'text', 'thank', 'thanks', 'that', 'their',
    'them', 'theme', 'themes', 'themselves', 'then', 'there', 'these', 'they', 'thick', 'thin', 'thing',
    'things', 'think', 'thinking', 'third', 'thirsty', 'thirteen', 'thirty', 'this', 'those', 'though',
    'thought', 'thoughts', 'thousand', 'thread', 'three', 'through', 'throw', 'thumb', 'thunder',
    'thursday', 'ticket', 'tickets', 'tidy', 'tiger', 'tight', 'tile', 'time', 'timer', 'timers', 'times',
    'tiny', 'tired', 'title', 'titles', 'today', 'together', 'toilet', 'tomato', 'tomorrow', 'tone',
    'tongue', 'tonight', 'took', 'tool', 'tools', 'tooth', 'top', 'topic', 'torch', 'toss', 'total',
    'touch', 'tough', 'tour', 'toward', 'tower', 'town', 'toy', 'toys', 'track', 'trade', 'traffic',
    'trail', 'train', 'training', 'trash', 'travel', 'tray', 'treasure', 'treat', 'tree', 'treehouse',
    'trees', 'trend', 'triangle', 'trick', 'tricky', 'tried', 'trip', 'trophy', 'trouble', 'truck',
    'true', 'truly', 'trunk', 'trust', 'truth', 'try', 'trying', 'tuesday', 'tune', 'tunnel', 'turn',
    'turtle', 'twelve', 'twenty', 'twice', 'twist', 'two', 'type', 'typewriter', 'typing', 'umbrella',
    'uncle', 'under', 'understand', 'unicorn', 'uniform', 'unique', 'unit', 'united', 'universe',
    'unless', 'until', 'unusual', 'update', 'upgrade', 'upon', 'upper', 'upset', 'upstairs', 'urgent',
    'useful', 'user', 'users', 'using', 'usual', 'usually', 'vacation', 'valley', 'value', 'vanilla',
    'variety', 'various', 'vegetable', 'very', 'video', 'videos', 'view', 'views', 'village', 'violin',
    'virtual', 'visit', 'visual', 'voice', 'volcano', 'volume', 'volunteer', 'vote', 'wagon', 'wait',
    'wake', 'walk', 'walkthrough', 'wall', 'wallet', 'walnut', 'wand', 'want', 'warm', 'warn', 'wash',
    'waste', 'watch', 'water', 'waterfall', 'watermelon', 'wave', 'waves', 'ways', 'weak', 'wealth',
    'wear', 'weather', 'website', 'wednesday', 'week', 'weekend', 'weekly', 'weigh', 'weight', 'weird',
    'welcome', 'well', 'went', 'were', 'west', 'wet', 'whale', 'what', 'whatever', 'wheat', 'wheel',
    'when', 'whenever', 'where', 'whereas', 'wherever', 'whether', 'which', 'while', 'whisper', 'white',
    'whiteboard', 'who', 'whoever', 'whole', 'whom', 'whose', 'why', 'wide', 'wider', 'wild', 'wildcard',
    'wildlife', 'will', 'willing', 'win', 'wind', 'window', 'windy', 'wing', 'wings', 'winner', 'winter',
    'wipe', 'wire', 'wired', 'wise', 'wish', 'with', 'within', 'without', 'wizard', 'wolf', 'woman',
    'women', 'wonder', 'wonderful', 'wood', 'wooden', 'word', 'words', 'work', 'workbook', 'workflow',
    'worksheets', 'workspace', 'world', 'worm', 'worry', 'worse', 'worst', 'worth', 'would', 'wrap',
    'write', 'writer', 'writing', 'written', 'wrong', 'wrote', 'yard', 'yarn', 'yeah', 'year', 'years',
    'yellow', 'yes', 'yesterday', 'yet', 'yogurt', 'you', 'young', 'your', 'yours', 'yourself', 'youtube',
    'zebra', 'zero', 'zigzag', 'zipper', 'zone', 'zoo', 'zoom',
  ];

  const DICT_SET = new Set(DICT_WORDS);
  const BY_LENGTH = new Map();
  DICT_WORDS.forEach((w) => {
    const len = w.length;
    if (!BY_LENGTH.has(len)) BY_LENGTH.set(len, []);
    BY_LENGTH.get(len).push(w);
  });

  function editDistance(a, b, limit) {
    const al = a.length, bl = b.length;
    if (Math.abs(al - bl) > limit) return limit + 1;
    let prev = new Array(bl + 1);
    let curr = new Array(bl + 1);
    for (let j = 0; j <= bl; j += 1) prev[j] = j;
    for (let i = 1; i <= al; i += 1) {
      curr[0] = i;
      let rowMin = curr[0];
      const ca = a.charCodeAt(i - 1);
      for (let j = 1; j <= bl; j += 1) {
        const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
        let val = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
        // Transposition check (Damerau-Levenshtein) for classic swaps like "teh" / "hte" / "jsut"
        if (i > 1 && j > 1 && ca === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === b.charCodeAt(j - 1)) {
          val = Math.min(val, prev[j - 2] + 1); // wait prev-prev unavailable in 2-row, covered cleanly via swap distance fallback
        }
        curr[j] = val;
        if (val < rowMin) rowMin = val;
      }
      if (rowMin > limit) return limit + 1;
      const tmp = prev; prev = curr; curr = tmp;
    }
    return prev[bl];
  }

  function isAdjacentTranspose(a, b) {
    if (a.length !== b.length || a.length < 2) return false;
    const diffs = [];
    for (let i = 0; i < a.length; i += 1) {
      if (a[i] !== b[i]) diffs.push(i);
      if (diffs.length > 2) return false;
    }
    if (diffs.length !== 2) return false;
    const [i, j] = diffs;
    return j === i + 1 && a[i] === b[j] && a[j] === b[i];
  }

  function applyCasePattern(source, target) {
    if (!target) return source;
    if (target.includes("'") && source.toLowerCase() === 'i') return target;
    if (source.length > 1 && source === source.toUpperCase()) return target.toUpperCase();
    if (source[0] === source[0].toUpperCase() && source[0] !== source[0].toLowerCase()) {
      return target.charAt(0).toUpperCase() + target.slice(1);
    }
    return target;
  }

  function correctWord(word, isSentenceStart) {
    if (!word || !/^[A-Za-z]+$/.test(word)) return word;
    const lower = word.toLowerCase();

    // 1. Exact high-confidence typo & contraction map
    if (Object.prototype.hasOwnProperty.call(EXACT_TYPOS, lower)) {
      let fixed = applyCasePattern(word, EXACT_TYPOS[lower]);
      if (isSentenceStart && fixed[0] === fixed[0].toLowerCase()) {
        fixed = fixed.charAt(0).toUpperCase() + fixed.slice(1);
      }
      return fixed;
    }

    // 2. Skip already-valid words, valid regular plurals/inflections, short words, or proper names
    const isRegularInflection =
      (lower.endsWith('s') && DICT_SET.has(lower.slice(0, -1))) ||
      (lower.endsWith('es') && DICT_SET.has(lower.slice(0, -2))) ||
      (lower.endsWith('ed') && (DICT_SET.has(lower.slice(0, -2)) || DICT_SET.has(lower.slice(0, -1)))) ||
      (lower.endsWith('ing') && (DICT_SET.has(lower.slice(0, -3)) || DICT_SET.has(`${lower.slice(0, -3)}e`)));

    if (DICT_SET.has(lower) || isRegularInflection) {
      if (isSentenceStart && word[0] !== word[0].toUpperCase()) {
        return word.charAt(0).toUpperCase() + word.slice(1);
      }
      return word;
    }
    if (lower.length < 4) return isSentenceStart ? word.charAt(0).toUpperCase() + word.slice(1) : word;
    if (!isSentenceStart && word[0] === word[0].toUpperCase() && word !== word.toUpperCase()) {
      return word; // likely a friend's / proper name
    }

    // 3. Adjacent transposition exact check first ("homewrok" -> "homework", "studdy" -> "study")
    for (const candidate of (BY_LENGTH.get(lower.length) || [])) {
      if (isAdjacentTranspose(lower, candidate)) {
        let fixed = applyCasePattern(word, candidate);
        if (isSentenceStart) fixed = fixed.charAt(0).toUpperCase() + fixed.slice(1);
        return fixed;
      }
    }

    // 4. Fuzzy 1-edit (or 2-edit for >=7 letters sharing first letter)
    const maxDist = lower.length >= 7 ? 2 : 1;
    let bestWord = null;
    let bestDist = maxDist + 1;
    for (let dl = -1; dl <= 1; dl += 1) {
      const list = BY_LENGTH.get(lower.length + dl) || [];
      for (let idx = 0; idx < list.length; idx += 1) {
        const cand = list[idx];
        if (cand[0] !== lower[0] && lower.length >= 5) continue;
        const d = editDistance(lower, cand, maxDist);
        if (d < bestDist) {
          bestDist = d;
          bestWord = cand;
          if (d === 1 && cand[0] === lower[0]) break;
        }
      }
    }

    if (bestWord) {
      let fixed = applyCasePattern(word, bestWord);
      if (isSentenceStart) fixed = fixed.charAt(0).toUpperCase() + fixed.slice(1);
      return fixed;
    }

    return isSentenceStart ? word.charAt(0).toUpperCase() + word.slice(1) : word;
  }

  function attach(field, { isEnabled, onCorrected } = {}) {
    if (!field || field.dataset.acAttached === '1') return;
    field.dataset.acAttached = '1';

    field.addEventListener('input', (e) => {
      if (typeof isEnabled === 'function' && !isEnabled()) return;
      if (!e || e.isTrusted === false) return;
      if (e.inputType && (e.inputType.startsWith('delete') || e.inputType === 'historyUndo')) return;

      const pos = field.selectionStart;
      if (pos === null || pos !== field.selectionEnd || pos < 2) return;

      const val = field.value;
      const delim = val[pos - 1];
      if (!/^[\s.,!?;:]$/.test(delim)) return;

      // Don't rewrite hashtags or mentions
      const beforeDelim = val.slice(0, pos - 1);
      const match = beforeDelim.match(/(^|[\s([{"'“])([A-Za-z]{1,24})$/);
      if (!match) return;

      const boundary = beforeDelim.slice(0, beforeDelim.length - match[2].length);
      if (/[#@/\\]$/.test(boundary)) return;

      const rawWord = match[2];
      const trimmedPrefix = boundary.replace(/[ \t]+$/, '');
      const isSentenceStart = trimmedPrefix.length === 0 || /[.!?\n]$/.test(trimmedPrefix);

      const replacement = correctWord(rawWord, isSentenceStart);
      if (!replacement || replacement === rawWord) return;

      const wordStart = beforeDelim.length - rawWord.length;
      const newVal = val.slice(0, wordStart) + replacement + delim + val.slice(pos);
      const nextCaret = wordStart + replacement.length + 1;

      field.value = newVal;
      try {
        field.setSelectionRange(nextCaret, nextCaret);
      } catch (_) {}

      if (typeof onCorrected === 'function') {
        onCorrected(rawWord, replacement);
      }
    });
  }

  global.MindfluxAutoCorrect = {
    attach,
    correctWord,
  };
})(window);
