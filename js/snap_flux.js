/**
 * 5. SNAP & FLUX — Turn Anything Into Action (Sky Blue Theme #CFE8FF)
 * - Camera & Image Upload right beside Brain Dump input
 * - Preserves original images in IndexedDB alongside editable extracted notes
 * - Uses Gemini Multimodal AI when configured, plus native TextDetector & Canvas scan fallback
 * - Converts into Editable Notes, Mind Maps, Flashcards, Infographics, To-Do Lists & Project Plans
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'mindflux_snaps_v1';

  function uid() {
    return `snap_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function loadSnaps() {
    try {
      const arr = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function saveSnaps(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }

  async function inspectImageMetrics(dataUrl) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = async () => {
        const w = img.naturalWidth || img.width || 1;
        const h = img.naturalHeight || img.height || 1;
        let avgLum = 180;
        let isDarkBoard = false;

        try {
          const c = document.createElement('canvas');
          c.width = 64;
          c.height = 64;
          const ctx = c.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, 64, 64);
            const px = ctx.getImageData(0, 0, 64, 64).data;
            let lumSum = 0;
            for (let i = 0; i < px.length; i += 4) {
              lumSum += 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
            }
            avgLum = Math.round(lumSum / (px.length / 4));
            isDarkBoard = avgLum < 95;
          }
        } catch (_) {}

        let detectedLines = [];
        if (typeof global.TextDetector === 'function') {
          try {
            const detector = new global.TextDetector();
            const blocks = await detector.detect(img);
            detectedLines = blocks
              .map((b) => String(b.rawValue || '').trim())
              .filter(Boolean)
              .slice(0, 12);
          } catch (_) {}
        }

        resolve({ width: w, height: h, avgLum, isDarkBoard, detectedLines });
      };
      img.onerror = () => resolve({ width: 0, height: 0, avgLum: 180, isDarkBoard: false, detectedLines: [] });
      img.src = dataUrl;
    });
  }

  async function extractContentFromImage(dataUrl, sourceName, kindHint) {
    const aiPrompt =
      `You are MindFlux Snap & Flux multimodal study assistant. Inspect this image (${kindHint || 'notes/board/diagram/sketch'}).\n` +
      `Return plain text in this exact format:\nTITLE: <concise 3-7 word title>\nLINE: <key point, step, or concept 1>\nLINE: <key point, step, or concept 2>\nLINE: <key point, step, or concept 3>\n` +
      `Only output clear, factual study notes and actionable items visible or implied by the image.`;

    if (global.MindfluxCloud) {
      const aiRes = await global.MindfluxCloud.callGeminiMultimodal({ prompt: aiPrompt, imageDataUrl: dataUrl });
      if (aiRes.ok && aiRes.text) {
        const titleLine = aiRes.text.match(/TITLE:\s*(.+)/i)?.[1]?.trim() || 'Captured Study Notes';
        const lines = aiRes.text
          .split('\n')
          .filter((l) => /^LINE:/i.test(l.trim()))
          .map((l) => l.replace(/^LINE:\s*/i, '').trim())
          .filter(Boolean);
        return {
          mode: aiRes.mode,
          title: titleLine,
          lines: lines.length ? lines : aiRes.text.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 6),
        };
      }
    }

    const metrics = await inspectImageMetrics(dataUrl);
    if (metrics.detectedLines.length > 0) {
      return {
        mode: 'text_detector',
        title: metrics.detectedLines[0].slice(0, 56),
        lines: metrics.detectedLines,
      };
    }

    const cleanName = String(sourceName || 'Study Snap').replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
    const inferredKind = metrics.isDarkBoard ? 'Classroom Chalkboard / Dark Slide' : (kindHint || 'Captured Notes & Visual');
    return {
      mode: 'local_scan',
      title: cleanName ? `${cleanName} (${metrics.width}x${metrics.height})` : `${inferredKind}`,
      lines: [
        `Main topic from ${inferredKind} (${metrics.width}×${metrics.height}px)`,
        'Key concept or definition from the captured image',
        'Practice task or next action step to complete',
      ],
    };
  }

  function initSnapModule() {
    const modal = document.getElementById('snapModal');
    const openBtns = document.querySelectorAll('[data-open-ecosystem="snap"]');
    const cameraTriggerBtn = document.getElementById('snapCameraTriggerBtn');
    const closeBtn = document.getElementById('closeSnapBtn');
    const fileInput = document.getElementById('snapFileInput');
    const cameraToggleBtn = document.getElementById('snapStartCameraBtn');
    const captureBtn = document.getElementById('snapCaptureFrameBtn');
    const videoEl = document.getElementById('snapVideoPreview');
    const cameraBox = document.getElementById('snapCameraBox');
    const previewImg = document.getElementById('snapOriginalImg');
    const statusBadge = document.getElementById('snapModeBadge');
    const kindSelect = document.getElementById('snapKindSelect');
    const titleInput = document.getElementById('snapExtractedTitle');
    const linesInput = document.getElementById('snapExtractedLines');
    const reAnalyzeBtn = document.getElementById('snapReanalyzeBtn');
    const convertBtns = document.querySelectorAll('[data-snap-convert]');
    const historyList = document.getElementById('snapHistoryList');
    const navCount = document.getElementById('snapNavCount');

    if (!modal || !titleInput || !linesInput) return null;

    let snaps = loadSnaps();
    let activeSnap = null;
    let stream = null;

    function updateNavBadge() {
      if (navCount) navCount.textContent = String(snaps.length);
    }

    function stopCameraStream() {
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
        stream = null;
      }
      if (videoEl) videoEl.srcObject = null;
      if (cameraBox) cameraBox.classList.add('hidden');
    }

    async function handleNewImageDataUrl(dataUrl, filename) {
      if (!dataUrl || !global.MindfluxCloud) return;
      const compressed = await global.MindfluxCloud.compressImageDataUrl(dataUrl, 1280, 0.84);
      const savedMedia = await global.MindfluxCloud.saveMedia({
        name: filename || `snap-${Date.now()}.jpg`,
        mimeType: 'image/jpeg',
        dataUrl: compressed.dataUrl,
        size: compressed.dataUrl.length,
      });

      if (previewImg) {
        previewImg.src = compressed.dataUrl;
        previewImg.classList.remove('hidden');
      }
      if (statusBadge) statusBadge.textContent = '🔍 ANALYZING IMAGE...';

      const extracted = await extractContentFromImage(compressed.dataUrl, filename, kindSelect?.value);
      titleInput.value = extracted.title;
      linesInput.value = extracted.lines.join('\n');

      if (statusBadge) {
        statusBadge.textContent = extracted.mode === 'gemini' || extracted.mode === 'proxy'
          ? '🤖 GEMINI MULTIMODAL READY (EDITABLE)'
          : (extracted.mode === 'text_detector'
            ? '🔤 ON-DEVICE TEXT DETECTED (EDITABLE)'
            : '✏️ IMAGE SAVED — REVIEW & EDIT NOTES');
      }

      activeSnap = {
        id: uid(),
        mediaId: savedMedia.id,
        dataUrl: compressed.dataUrl,
        kind: kindSelect?.value || 'Handwritten Notes',
        title: titleInput.value,
        lines: linesInput.value,
        createdAt: new Date().toISOString(),
      };

      snaps.unshift({
        id: activeSnap.id,
        mediaId: activeSnap.mediaId,
        kind: activeSnap.kind,
        title: activeSnap.title,
        lines: activeSnap.lines,
        createdAt: activeSnap.createdAt,
      });
      saveSnaps(snaps);
      renderHistory();
      if (global.MindfluxAudio) global.MindfluxAudio.playPop();
      if (global.MindfluxAppBridge) {
        global.MindfluxAppBridge.recordActivity('snap_captured', activeSnap.title);
      }
    }

    function syncActiveEdits() {
      if (!activeSnap) return;
      activeSnap.title = titleInput.value.trim() || 'Captured Study Notes';
      activeSnap.lines = linesInput.value.trim();
      const stored = snaps.find((s) => s.id === activeSnap.id);
      if (stored) {
        stored.title = activeSnap.title;
        stored.lines = activeSnap.lines;
        stored.kind = kindSelect?.value || stored.kind;
        saveSnaps(snaps);
      }
    }

    function convertActiveSnap(target) {
      syncActiveEdits();
      const title = titleInput.value.trim() || 'Captured Notes';
      const rawLines = linesInput.value.trim();
      if (!rawLines) {
        if (global.MindfluxAppBridge) global.MindfluxAppBridge.showToast('📸 Capture or add extracted notes first!');
        return;
      }
      const combined = `${title}\n${rawLines}`;
      const bridge = global.MindfluxAppBridge;
      if (!bridge) return;

      if (target === 'note') {
        bridge.addNote(combined, true);
        bridge.awardXp(15, `Snap & Flux -> Desk Note: ${title}`);
        bridge.showToast('📌 Saved editable note to Desk (+15 XP)!');
      } else if (target === 'mindmap') {
        bridge.fluxText(combined);
        bridge.setView('mindmap');
        bridge.awardXp(15, `Snap & Flux -> Mindmap: ${title}`);
        closeModal();
      } else if (target === 'flashcards') {
        bridge.fluxText(combined);
        bridge.setView('flashcards');
        bridge.awardXp(15, `Snap & Flux -> Flashcards: ${title}`);
        closeModal();
      } else if (target === 'infographic') {
        bridge.fluxText(combined);
        bridge.setView('infographic');
        bridge.awardXp(15, `Snap & Flux -> Infographic: ${title}`);
        closeModal();
      } else if (target === 'todos') {
        bridge.fluxText(rawLines);
        bridge.setView('board');
        bridge.awardXp(15, `Snap & Flux -> To-Do List: ${title}`);
        closeModal();
      } else if (target === 'plan') {
        bridge.fluxText(combined);
        bridge.setView('flowchart');
        bridge.awardXp(15, `Snap & Flux -> Project Plan: ${title}`);
        closeModal();
      }
      bridge.recordActivity('snap_converted', `${title} -> ${target}`);
    }

    async function renderHistory() {
      updateNavBadge();
      if (!historyList) return;
      if (!snaps.length) {
        historyList.innerHTML = '<div class="empty-mini">No captured snaps yet — snap a whiteboard, textbook page, or sketch!</div>';
        return;
      }
      historyList.innerHTML = snaps.slice(0, 6).map((s) => `
        <button type="button" class="mini-btn" data-snap-load="${s.id}">🖼️ ${escapeHtml(s.title.slice(0, 26))}</button>
      `).join('');
      historyList.querySelectorAll('[data-snap-load]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const item = snaps.find((x) => x.id === btn.dataset.snapLoad);
          if (!item) return;
          const media = item.mediaId && global.MindfluxCloud ? await global.MindfluxCloud.getMedia(item.mediaId) : null;
          activeSnap = { ...item, dataUrl: media?.dataUrl || '' };
          if (previewImg) {
            if (activeSnap.dataUrl) {
              previewImg.src = activeSnap.dataUrl;
              previewImg.classList.remove('hidden');
            } else {
              previewImg.classList.add('hidden');
            }
          }
          titleInput.value = item.title;
          linesInput.value = item.lines;
          if (kindSelect && item.kind) kindSelect.value = item.kind;
        });
      });
    }

    async function startLiveCamera() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (fileInput) fileInput.click();
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
        if (videoEl) videoEl.srcObject = stream;
        if (cameraBox) cameraBox.classList.remove('hidden');
      } catch (_) {
        if (global.MindfluxAppBridge) global.MindfluxAppBridge.showToast('📷 Camera blocked or unavailable — pick an image file instead!');
        if (fileInput) fileInput.click();
      }
    }

    captureBtn?.addEventListener('click', () => {
      if (!videoEl || !videoEl.videoWidth) return;
      const canvas = document.createElement('canvas');
      canvas.width = videoEl.videoWidth;
      canvas.height = videoEl.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoEl, 0, 0);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        stopCameraStream();
        handleNewImageDataUrl(dataUrl, `camera-${Date.now()}.jpg`);
      }
    });

    cameraToggleBtn?.addEventListener('click', () => {
      if (stream) stopCameraStream();
      else startLiveCamera();
    });

    fileInput?.addEventListener('change', async () => {
      const f = fileInput.files?.[0];
      if (!f || !global.MindfluxCloud) return;
      const rawUrl = await global.MindfluxCloud.fileToDataUrl(f);
      await handleNewImageDataUrl(rawUrl, f.name);
      fileInput.value = '';
    });

    reAnalyzeBtn?.addEventListener('click', async () => {
      if (!activeSnap?.dataUrl) return;
      if (statusBadge) statusBadge.textContent = '🔍 RE-SCANNING...';
      const extracted = await extractContentFromImage(activeSnap.dataUrl, activeSnap.title, kindSelect?.value);
      titleInput.value = extracted.title;
      linesInput.value = extracted.lines.join('\n');
      syncActiveEdits();
      if (statusBadge) statusBadge.textContent = '✅ UPDATED (EDITABLE)';
    });

    convertBtns.forEach((btn) => {
      btn.addEventListener('click', () => convertActiveSnap(btn.dataset.snapConvert));
    });

    titleInput.addEventListener('input', syncActiveEdits);
    linesInput.addEventListener('input', syncActiveEdits);

    function openModal(startCam = false) {
      renderHistory();
      modal.classList.remove('hidden');
      if (global.MindfluxAudio) global.MindfluxAudio.playClick();
      if (startCam) startLiveCamera();
    }

    function closeModal() {
      stopCameraStream();
      modal.classList.add('hidden');
    }

    openBtns.forEach((b) => b.addEventListener('click', () => openModal(false)));
    cameraTriggerBtn?.addEventListener('click', () => openModal(true));
    closeBtn?.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

    updateNavBadge();

    return {
      openModal,
      closeModal,
      handleNewImageDataUrl,
      getStats: () => ({ total: snaps.length }),
    };
  }

  global.MindfluxSnap = { init: initSnapModule, inspectImageMetrics, extractContentFromImage };
})(window);
