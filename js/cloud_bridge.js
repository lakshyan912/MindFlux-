/**
 * MindFlux Persistent Media Store (IndexedDB), Broadcast Sync, and Optional Cloud/AI Bridge.
 * - Keeps all media (photos, certificates, presentations, videos) cleanly in IndexedDB.
 * - Supports optional Firebase Realtime DB REST sync + Gemini Multimodal API via
 *   user-configured endpoint or session-only token (zero API keys shipped in source code).
 */
(function (global) {
  'use strict';

  const DB_NAME = 'MindfluxEcosystemMedia_v1';
  const DB_VERSION = 1;
  const STORE_NAME = 'media_blobs';
  const CLOUD_CFG_KEY = 'mindflux_cloud_config_v1';
  const GEMINI_SESSION_KEY = 'mindflux_gemini_session_token';

  let dbPromise = null;
  const memoryFallback = new Map();

  function openMediaDB() {
    if (dbPromise) return dbPromise;
    if (!global.indexedDB) return Promise.resolve(null);
    dbPromise = new Promise((resolve) => {
      try {
        const req = global.indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
    return dbPromise;
  }

  async function saveMedia({ id, name, mimeType, dataUrl, size }) {
    const rec = {
      id: id || `media_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: String(name || 'attachment'),
      mimeType: String(mimeType || 'application/octet-stream'),
      dataUrl: String(dataUrl || ''),
      size: Number(size || 0),
      createdAt: new Date().toISOString(),
    };
    memoryFallback.set(rec.id, rec);
    const db = await openMediaDB();
    if (!db) return rec;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(rec);
        tx.oncomplete = () => resolve(rec);
        tx.onerror = () => resolve(rec);
      } catch (_) {
        resolve(rec);
      }
    });
  }

  async function getMedia(id) {
    if (!id) return null;
    if (memoryFallback.has(id)) return memoryFallback.get(id);
    const db = await openMediaDB();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(id);
        req.onsuccess = () => {
          if (req.result) memoryFallback.set(id, req.result);
          resolve(req.result || null);
        };
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  }

  async function deleteMedia(id) {
    if (!id) return;
    memoryFallback.delete(id);
    const db = await openMediaDB();
    if (!db) return;
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
    } catch (_) {}
  }

  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('File read failed'));
      reader.readAsDataURL(file);
    });
  }

  function compressImageDataUrl(dataUrl, maxDim = 1280, quality = 0.82) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round((img.width || 1) * scale));
        const h = Math.max(1, Math.round((img.height || 1) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          try {
            resolve({ dataUrl: canvas.toDataURL('image/jpeg', quality), width: img.width, height: img.height });
            return;
          } catch (_) {}
        }
        resolve({ dataUrl, width: img.width, height: img.height });
      };
      img.onerror = () => resolve({ dataUrl, width: 0, height: 0 });
      img.src = dataUrl;
    });
  }

  function getCloudConfig() {
    try {
      const parsed = JSON.parse(localStorage.getItem(CLOUD_CFG_KEY) || '{}');
      return {
        firebaseDbUrl: String(parsed.firebaseDbUrl || '').trim().replace(/\/+$/, ''),
        firebaseApiKey: String(parsed.firebaseApiKey || '').trim(),
        firebaseAuthDomain: String(parsed.firebaseAuthDomain || '').trim(),
        googleClientId: String(parsed.googleClientId || '').trim(),
        aiProxyUrl: String(parsed.aiProxyUrl || '').trim(),
        memberName: String(parsed.memberName || 'Explorer').trim().slice(0, 28) || 'Explorer',
        sessionGeminiKey: String(sessionStorage.getItem(GEMINI_SESSION_KEY) || '').trim(),
      };
    } catch (_) {
      return {
        firebaseDbUrl: '',
        firebaseApiKey: '',
        firebaseAuthDomain: '',
        googleClientId: '',
        aiProxyUrl: '',
        memberName: 'Explorer',
        sessionGeminiKey: '',
      };
    }
  }

  function saveCloudConfig({
    firebaseDbUrl,
    firebaseApiKey,
    firebaseAuthDomain,
    googleClientId,
    aiProxyUrl,
    memberName,
    sessionGeminiKey,
  }) {
    const prev = getCloudConfig();
    const clean = {
      firebaseDbUrl: firebaseDbUrl !== undefined ? String(firebaseDbUrl || '').trim().replace(/\/+$/, '') : prev.firebaseDbUrl,
      firebaseApiKey: firebaseApiKey !== undefined ? String(firebaseApiKey || '').trim() : prev.firebaseApiKey,
      firebaseAuthDomain: firebaseAuthDomain !== undefined ? String(firebaseAuthDomain || '').trim() : prev.firebaseAuthDomain,
      googleClientId: googleClientId !== undefined ? String(googleClientId || '').trim() : prev.googleClientId,
      aiProxyUrl: aiProxyUrl !== undefined ? String(aiProxyUrl || '').trim() : prev.aiProxyUrl,
      memberName: memberName !== undefined ? (String(memberName || 'Explorer').trim().slice(0, 28) || 'Explorer') : prev.memberName,
    };
    localStorage.setItem(CLOUD_CFG_KEY, JSON.stringify(clean));
    if (sessionGeminiKey !== undefined) {
      const trimmed = String(sessionGeminiKey || '').trim();
      if (trimmed) sessionStorage.setItem(GEMINI_SESSION_KEY, trimmed);
      else sessionStorage.removeItem(GEMINI_SESSION_KEY);
    }
    return getCloudConfig();
  }

  async function firebaseRoomPut(roomCode, payload) {
    const cfg = getCloudConfig();
    if (!cfg.firebaseDbUrl || !roomCode) return false;
    const safeRoom = encodeURIComponent(roomCode.replace(/[^A-Za-z0-9_-]/g, ''));
    try {
      const resp = await fetch(`${cfg.firebaseDbUrl}/mindflux_rooms/${safeRoom}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return resp.ok;
    } catch (_) {
      return false;
    }
  }

  async function firebaseRoomGet(roomCode) {
    const cfg = getCloudConfig();
    if (!cfg.firebaseDbUrl || !roomCode) return null;
    const safeRoom = encodeURIComponent(roomCode.replace(/[^A-Za-z0-9_-]/g, ''));
    try {
      const resp = await fetch(`${cfg.firebaseDbUrl}/mindflux_rooms/${safeRoom}.json`);
      if (!resp.ok) return null;
      return await resp.json();
    } catch (_) {
      return null;
    }
  }

  async function callGeminiMultimodal({ prompt, imageDataUrl }) {
    const cfg = getCloudConfig();
    if (!cfg.aiProxyUrl && !cfg.sessionGeminiKey) {
      return { ok: false, reason: 'no_endpoint' };
    }

    const base64Match = String(imageDataUrl || '').match(/^data:([^;]+);base64,(.+)$/);
    if (!base64Match) return { ok: false, reason: 'invalid_image' };
    const [, mimeType, b64] = base64Match;

    try {
      if (cfg.aiProxyUrl) {
        const resp = await fetch(cfg.aiProxyUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt, mimeType, imageBase64: b64 }),
        });
        if (!resp.ok) return { ok: false, reason: `proxy_${resp.status}` };
        const json = await resp.json();
        return { ok: true, text: String(json.text || json.summary || '').trim(), mode: 'proxy' };
      }

      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(cfg.sessionGeminiKey)}`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mimeType, data: b64 } },
            ],
          }],
        }),
      });
      if (!resp.ok) return { ok: false, reason: `gemini_${resp.status}` };
      const data = await resp.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      return { ok: Boolean(text.trim()), text: text.trim(), mode: 'gemini' };
    } catch (_) {
      return { ok: false, reason: 'network_error' };
    }
  }

  global.MindfluxCloud = {
    saveMedia,
    getMedia,
    deleteMedia,
    fileToDataUrl,
    compressImageDataUrl,
    getCloudConfig,
    saveCloudConfig,
    firebaseRoomPut,
    firebaseRoomGet,
    callGeminiMultimodal,
  };
})(window);
