/**
 * 2. FLUX VAULT — Personal Achievement Portfolio (Butter Yellow Theme #FFF4B8)
 * - Record completed projects, milestones, skills & lessons learned
 * - Attach certificates, photos, presentations (.pdf/.ppt) & videos (.mp4/.webm) in IndexedDB
 * - Interactive Trophy Gallery + Chronological Milestone Timeline + Category Filters
 * - Auto-suggest saving completed projects/big-notes into the Vault
 * - Real pure-JS downloadable PDF 1.4 Portfolio generator (`MindFlux-Portfolio.pdf`)
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'mindflux_vault_v1';

  const CATEGORIES = [
    { id: 'ALL', label: 'All Trophies', icon: '🏆' },
    { id: 'STEM', label: 'Science & STEM', icon: '🔬' },
    { id: 'ART', label: 'Art & Design', icon: '🎨' },
    { id: 'WRITING', label: 'Writing & Reading', icon: '✍️' },
    { id: 'CODING', label: 'Coding & Builds', icon: '💻' },
    { id: 'LIFE', label: 'Sports & Music', icon: '🎵' },
    { id: 'MILESTONE', label: 'Milestone', icon: '⭐' },
  ];

  function uid() {
    return `vlt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function loadVault() {
    try {
      const arr = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function saveVault(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }

  /**
   * Builds a clean, valid single/multi-page PDF 1.4 portfolio document with accurate xref offsets.
   */
  function buildPortfolioPdfBlob(items, summary) {
    const sanitizePdfText = (txt) => String(txt || '')
      .replace(/[^\x20-\x7E]/g, ' ')
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)');

    const wrapLine = (txt, maxLen = 78) => {
      const clean = sanitizePdfText(txt).trim();
      if (!clean) return [''];
      const words = clean.split(/\s+/);
      const out = [];
      let line = '';
      for (const w of words) {
        if ((line + ' ' + w).trim().length > maxLen && line) {
          out.push(line);
          line = w;
        } else {
          line = (line + ' ' + w).trim();
        }
      }
      if (line) out.push(line);
      return out;
    };

    const lines = [
      { text: 'MINDFLUX - FLUX VAULT ACHIEVEMENT PORTFOLIO', size: 16, bold: true },
      { text: `Student: ${summary.memberName || 'Explorer'} | Rank: ${summary.rank || 'Creator'} | XP: ${summary.xp || 0} | Total Trophies: ${items.length}`, size: 10, bold: false },
      { text: `Exported: ${new Date().toLocaleDateString()}`, size: 9, bold: false },
      { text: '--------------------------------------------------------------------------', size: 10, bold: false },
    ];

    if (!items.length) {
      lines.push({ text: 'No achievements recorded yet. Complete a project and save it to your Vault!', size: 11, bold: false });
    } else {
      items.forEach((it, idx) => {
        const cat = CATEGORIES.find((c) => c.id === it.category)?.label || it.category;
        lines.push({ text: `${idx + 1}. ${it.title}  [${cat}]  (${it.completedDate || 'Milestone'})`, size: 12, bold: true });
        if (it.skills?.length) {
          wrapLine(`Skills: ${it.skills.join(', ')}`, 82).forEach((l) => lines.push({ text: l, size: 10, bold: false }));
        }
        if (it.lesson) {
          wrapLine(`Lesson Learned: ${it.lesson}`, 82).forEach((l) => lines.push({ text: l, size: 10, bold: false }));
        }
        if (it.mediaName) {
          lines.push({ text: `Attachment: ${it.mediaName} (${it.mediaKind || 'file'})`, size: 9, bold: false });
        }
        lines.push({ text: '', size: 8, bold: false });
      });
    }

    // Chunk lines across pages (max ~46 lines per US Letter page)
    const pages = [];
    let current = [];
    for (const l of lines) {
      current.push(l);
      if (current.length >= 44) {
        pages.push(current);
        current = [];
      }
    }
    if (current.length || !pages.length) pages.push(current);

    const objects = [];
    const addObj = (body) => {
      objects.push(body);
      return objects.length;
    };

    const catalogId = addObj(''); // placeholder 1
    const pagesId = addObj('');   // placeholder 2
    const fontRegId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
    const fontBoldId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');

    const pageIds = [];
    for (const pgLines of pages) {
      let stream = 'BT\n';
      let y = 745;
      for (const l of pgLines) {
        const fontName = l.bold ? '/F2' : '/F1';
        stream += `${fontName} ${l.size} Tf\n1 0 0 1 48 ${y} Tm\n(${l.text}) Tj\n`;
        y -= (l.size + 5);
      }
      stream += 'ET';
      const contentId = addObj(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
      const pageId = addObj(
        `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 ${fontRegId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentId} 0 R >>`
      );
      pageIds.push(pageId);
    }

    objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
    objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

    let pdf = '%PDF-1.4\n';
    const offsets = [0];
    objects.forEach((body, idx) => {
      offsets.push(pdf.length);
      pdf += `${idx + 1} 0 obj\n${body}\nendobj\n`;
    });
    const xrefStart = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objects.length; i += 1) {
      pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

    return new Blob([pdf], { type: 'application/pdf' });
  }

  function initVaultModule() {
    const modal = document.getElementById('vaultModal');
    const openBtns = document.querySelectorAll('[data-open-ecosystem="vault"]');
    const closeBtn = document.getElementById('closeVaultBtn');
    const form = document.getElementById('vaultCreateForm');
    const titleInput = document.getElementById('vaultTitleInput');
    const catSelect = document.getElementById('vaultCatSelect');
    const skillsInput = document.getElementById('vaultSkillsInput');
    const lessonInput = document.getElementById('vaultLessonInput');
    const dateInput = document.getElementById('vaultDateInput');
    const mediaInput = document.getElementById('vaultMediaInput');
    const mediaNameLabel = document.getElementById('vaultMediaName');
    const filterStrip = document.getElementById('vaultFilterStrip');
    const viewToggleBtns = document.querySelectorAll('[data-vault-view]');
    const contentEl = document.getElementById('vaultContentArea');
    const pdfBtn = document.getElementById('vaultDownloadPdfBtn');
    const navCount = document.getElementById('vaultNavCount');
    const suggestToastHost = document.getElementById('vaultAutoSuggestBar');

    if (!modal || !form || !contentEl) return null;

    let vaultItems = loadVault();
    let activeCat = 'ALL';
    let viewMode = 'gallery'; // 'gallery' | 'timeline'
    let stagedMedia = null;

    function updateNavBadge() {
      if (navCount) navCount.textContent = String(vaultItems.length);
    }

    function renderFilters() {
      if (!filterStrip) return;
      filterStrip.innerHTML = CATEGORIES.map((c) => `
        <button type="button" class="mini-btn ${activeCat === c.id ? 'active' : ''}" data-vcat="${c.id}">
          ${c.icon} ${escapeHtml(c.label)}
        </button>
      `).join('');
      filterStrip.querySelectorAll('[data-vcat]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeCat = btn.dataset.vcat;
          renderFilters();
          renderItems();
        });
      });
    }

    async function renderItems() {
      updateNavBadge();
      const filtered = activeCat === 'ALL'
        ? vaultItems
        : vaultItems.filter((it) => it.category === activeCat);

      if (!filtered.length) {
        contentEl.innerHTML = '<div class="empty-mini">Your trophy vault is ready! Add a completed project, certificate, photo, presentation, or video above.</div>';
        return;
      }

      const sorted = [...filtered].sort((a, b) => new Date(b.completedDate || b.createdAt) - new Date(a.completedDate || a.createdAt));

      if (viewMode === 'timeline') {
        contentEl.innerHTML = `
          <div class="vault-timeline">
            ${sorted.map((it) => {
              const cat = CATEGORIES.find((c) => c.id === it.category) || CATEGORIES[6];
              return `
                <div class="vault-timeline-row">
                  <div class="vault-timeline-dot">${cat.icon}</div>
                  <div class="vault-timeline-card">
                    <div class="eco-item-top">
                      <strong>${escapeHtml(it.title)}</strong>
                      <span class="badge-brutal">${escapeHtml(it.completedDate || 'Recent')}</span>
                    </div>
                    ${it.skills?.length ? `<div class="vault-skill-row">${it.skills.map((s) => `<span class="vault-skill-chip">${escapeHtml(s)}</span>`).join('')}</div>` : ''}
                    ${it.lesson ? `<p class="eco-item-sub">💡 <strong>Lesson Learned:</strong> ${escapeHtml(it.lesson)}</p>` : ''}
                    <div class="vault-media-slot" data-vault-media="${it.id}"></div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `;
      } else {
        contentEl.innerHTML = `
          <div class="vault-gallery-grid">
            ${sorted.map((it) => {
              const cat = CATEGORIES.find((c) => c.id === it.category) || CATEGORIES[6];
              return `
                <article class="eco-item-card vault-trophy-card">
                  <div class="eco-item-top">
                    <span>${cat.icon} <strong>${escapeHtml(it.title)}</strong></span>
                    <button type="button" class="mini-btn mini-btn-danger" data-vdel="${it.id}" title="Remove from Vault">✕</button>
                  </div>
                  <div class="vault-date-meta">🏅 ${escapeHtml(cat.label)} • ${escapeHtml(it.completedDate || 'Achieved')}</div>
                  ${it.skills?.length ? `<div class="vault-skill-row">${it.skills.map((s) => `<span class="vault-skill-chip">${escapeHtml(s)}</span>`).join('')}</div>` : ''}
                  ${it.lesson ? `<p class="eco-item-sub">💡 ${escapeHtml(it.lesson)}</p>` : ''}
                  <div class="vault-media-slot" data-vault-media="${it.id}"></div>
                </article>
              `;
            }).join('')}
          </div>
        `;
      }

      contentEl.querySelectorAll('[data-vdel]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const target = vaultItems.find((v) => v.id === btn.dataset.vdel);
          if (target?.mediaId && global.MindfluxCloud) {
            await global.MindfluxCloud.deleteMedia(target.mediaId);
          }
          vaultItems = vaultItems.filter((v) => v.id !== btn.dataset.vdel);
          saveVault(vaultItems);
          renderItems();
        });
      });

      // Hydrate media previews asynchronously from IndexedDB
      if (global.MindfluxCloud) {
        const slots = contentEl.querySelectorAll('[data-vault-media]');
        for (const slot of slots) {
          const item = vaultItems.find((v) => v.id === slot.dataset.vaultMedia);
          if (!item?.mediaId) continue;
          const rec = await global.MindfluxCloud.getMedia(item.mediaId);
          if (!rec?.dataUrl) continue;
          if (rec.mimeType.startsWith('image/')) {
            slot.innerHTML = `<img class="vault-media-img" src="${rec.dataUrl}" alt="${escapeHtml(rec.name)}" />`;
          } else if (rec.mimeType.startsWith('video/')) {
            slot.innerHTML = `<video class="vault-media-video" src="${rec.dataUrl}" controls playsinline></video>`;
          } else {
            slot.innerHTML = `<a class="btn btn-cream btn-xs" href="${rec.dataUrl}" download="${escapeHtml(rec.name)}">📄 Download ${escapeHtml(rec.name)}</a>`;
          }
        }
      }
    }

    function openModal(prefillTitle = '') {
      if (prefillTitle && titleInput) titleInput.value = prefillTitle;
      if (dateInput && !dateInput.value) dateInput.value = new Date().toISOString().slice(0, 10);
      renderFilters();
      renderItems();
      modal.classList.remove('hidden');
      if (global.MindfluxAudio) global.MindfluxAudio.playClick();
    }

    function closeModal() {
      modal.classList.add('hidden');
    }

    function suggestSaveCompleted(title) {
      const clean = String(title || '').trim();
      if (!clean || !suggestToastHost) return;
      suggestToastHost.classList.remove('hidden');
      suggestToastHost.innerHTML = `
        <div class="eco-suggest-row vault-suggest">
          <span>🏆 <strong>Nice finish!</strong> Save "<em>${escapeHtml(clean.slice(0, 60))}</em>" into your <strong>Flux Vault</strong> portfolio?</span>
          <div style="display:flex; gap:6px;">
            <button type="button" class="btn btn-yellow btn-xs" id="vaultSuggestSaveBtn">🏆 Archive in Vault (+20 XP)</button>
            <button type="button" class="mini-btn" id="vaultSuggestDismissBtn">✕</button>
          </div>
        </div>
      `;
      document.getElementById('vaultSuggestDismissBtn')?.addEventListener('click', () => {
        suggestToastHost.classList.add('hidden');
      });
      document.getElementById('vaultSuggestSaveBtn')?.addEventListener('click', () => {
        suggestToastHost.classList.add('hidden');
        openModal(clean);
      });
    }

    viewToggleBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        viewMode = btn.dataset.vaultView || 'gallery';
        viewToggleBtns.forEach((b) => b.classList.toggle('active', b === btn));
        renderItems();
      });
    });

    if (mediaInput) {
      mediaInput.addEventListener('change', async () => {
        const f = mediaInput.files?.[0];
        if (!f || !global.MindfluxCloud) return;
        const rawUrl = await global.MindfluxCloud.fileToDataUrl(f);
        let finalUrl = rawUrl;
        let finalMime = f.type || 'application/octet-stream';
        if (finalMime.startsWith('image/')) {
          const comp = await global.MindfluxCloud.compressImageDataUrl(rawUrl, 1280, 0.82);
          finalUrl = comp.dataUrl;
          finalMime = 'image/jpeg';
        }
        const mediaKind = finalMime.startsWith('image/')
          ? 'Photo/Cert'
          : (finalMime.startsWith('video/') ? 'Video' : 'Presentation/File');
        stagedMedia = { name: f.name, mimeType: finalMime, dataUrl: finalUrl, size: f.size, mediaKind };
        if (mediaNameLabel) mediaNameLabel.textContent = `📎 ${f.name} (${mediaKind})`;
      });
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = titleInput?.value.trim() || '';
      if (!title) return;
      const skills = (skillsInput?.value || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 8);

      let mediaId = null;
      let mediaName = '';
      let mediaKind = '';
      if (stagedMedia && global.MindfluxCloud) {
        const saved = await global.MindfluxCloud.saveMedia(stagedMedia);
        mediaId = saved.id;
        mediaName = stagedMedia.name;
        mediaKind = stagedMedia.mediaKind;
      }

      const item = {
        id: uid(),
        title,
        category: catSelect?.value || 'MILESTONE',
        skills,
        lesson: lessonInput?.value.trim() || '',
        completedDate: dateInput?.value || new Date().toISOString().slice(0, 10),
        createdAt: new Date().toISOString(),
        mediaId,
        mediaName,
        mediaKind,
      };
      vaultItems.unshift(item);
      saveVault(vaultItems);

      stagedMedia = null;
      form.reset();
      if (dateInput) dateInput.value = new Date().toISOString().slice(0, 10);
      if (mediaNameLabel) mediaNameLabel.textContent = 'Certificate, Photo, Slides, or Video';

      if (global.MindfluxAudio) global.MindfluxAudio.playVictory();
      if (global.MindfluxAppBridge) {
        global.MindfluxAppBridge.awardXp(20, `Saved Achievement to Vault: ${title}`);
        global.MindfluxAppBridge.recordActivity('vault_added', title);
      }
      renderItems();
    });

    if (pdfBtn) {
      pdfBtn.addEventListener('click', () => {
        const snap = global.MindfluxAppBridge?.getSnapshot() || { xp: 0, rank: 'Creator' };
        const cfg = global.MindfluxCloud?.getCloudConfig() || { memberName: 'Explorer' };
        const blob = buildPortfolioPdfBlob(vaultItems, {
          memberName: cfg.memberName,
          rank: snap.rank,
          xp: snap.xp,
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'MindFlux-Portfolio.pdf';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        if (global.MindfluxAudio) global.MindfluxAudio.playPop();
        if (global.MindfluxAppBridge) global.MindfluxAppBridge.showToast('📄 Downloaded MindFlux-Portfolio.pdf!');
      });
    }

    openBtns.forEach((b) => b.addEventListener('click', () => openModal('')));
    closeBtn?.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

    updateNavBadge();

    return {
      openModal,
      closeModal,
      suggestSaveCompleted,
      getStats: () => ({
        total: vaultItems.length,
        items: vaultItems,
      }),
    };
  }

  global.MindfluxVault = { init: initVaultModule, buildPortfolioPdfBlob };
})(window);
