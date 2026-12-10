/**
 * FileCrate — UI Controller & Workspace Manager
 */
(function () {
  'use strict';

  const CONFIG = window.APP_CONFIG || {
    brandName: 'FileCrate',
    supportUrl: 'https://ko-fi.com/',
    supportLabel: 'Buy Me a Coffee',
    partners: { enabled: false, items: [] }
  };

  const TOOLS_META = {
    merge: {
      id: 'merge',
      title: 'Merge PDF',
      subtitle: 'Combine multiple PDF files in your preferred order.',
      accept: 'application/pdf,.pdf',
      multiple: true
    },
    split: {
      id: 'split',
      title: 'Split & Organize PDF',
      subtitle: 'Select pages, rotate, delete, or split every page into a ZIP.',
      accept: 'application/pdf,.pdf',
      multiple: false
    },
    compress: {
      id: 'compress',
      title: 'Compress PDF',
      subtitle: 'Reduce size of scanned or image-heavy PDFs locally.',
      accept: 'application/pdf,.pdf',
      multiple: false
    },
    watermark: {
      id: 'watermark',
      title: 'Watermark PDF',
      subtitle: 'Add a live-previewed text watermark across every page.',
      accept: 'application/pdf,.pdf',
      multiple: false
    },
    'img-to-pdf': {
      id: 'img-to-pdf',
      title: 'Images → PDF',
      subtitle: 'Combine PNG, JPG, or WebP images into a clean PDF.',
      accept: 'image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp',
      multiple: true
    },
    'pdf-to-img': {
      id: 'pdf-to-img',
      title: 'PDF → Images',
      subtitle: 'Export PDF pages as PNG or JPG images (or ZIP).',
      accept: 'application/pdf,.pdf',
      multiple: false
    }
  };

  const state = {
    activeTool: null,
    theme: localStorage.getItem('filecrate_theme') || localStorage.getItem('localpdf_theme') || 'light',
    busy: false,
    progressText: '',
    error: '',
    result: null,
    resultUrl: null,
    // Tool-specific payloads
    mergeFiles: [], // [{ file, pageCount }]
    splitData: null, // { file, bytes, totalPages, pages, mode: 'single'|'zip', rangeText: '' }
    compressData: { file: null, preset: 'balanced' },
    watermarkData: {
      file: null,
      bytes: null,
      previewInfo: null,
      text: 'CONFIDENTIAL',
      opacity: 0.25,
      fontSize: 44,
      angle: -45,
      color: '#2563eb',
      layout: 'center'
    },
    imgFiles: [], // [File]
    imgOptions: { pageSize: 'a4', margin: '24' },
    pdfToImgData: { file: null, format: 'png', scale: '2' }
  };

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function revokeResultUrl() {
    if (state.resultUrl) {
      URL.revokeObjectURL(state.resultUrl);
      state.resultUrl = null;
    }
  }

  function clearResult() {
    revokeResultUrl();
    state.result = null;
    state.error = '';
    state.progressText = '';
  }

  function applyTheme(theme) {
    state.theme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', state.theme);
    localStorage.setItem('filecrate_theme', state.theme);
  }

  function applyConfigBranding() {
    const brandName = CONFIG.brandName || 'FileCrate';
    document.getElementById('brand-name').textContent = brandName;
    document.getElementById('privacy-brand-inline').textContent = brandName;
    document.getElementById('footer-brand').textContent = brandName;

    const supportUrl = CONFIG.supportUrl || '#support';
    const supportLabel = CONFIG.supportLabel || 'Support';
    const headerBtn = document.getElementById('header-support-btn');
    const footerLink = document.getElementById('footer-support-link');
    if (headerBtn) headerBtn.href = supportUrl;
    if (footerLink) {
      footerLink.href = supportUrl;
      footerLink.textContent = supportLabel;
    }

    const partnersSection = document.getElementById('partners-section');
    const partnersGrid = document.getElementById('partners-grid');
    if (CONFIG.partners?.enabled && Array.isArray(CONFIG.partners.items) && CONFIG.partners.items.length > 0) {
      partnersSection.classList.remove('hidden');
      partnersGrid.innerHTML = CONFIG.partners.items
        .map(
          (item) => `
          <a class="partner-card" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer sponsored">
            <div>
              <span class="partner-tag">${escapeHtml(item.tag)}</span>
              <h3>${escapeHtml(item.title)}</h3>
              <p>${escapeHtml(item.description)}</p>
            </div>
            <span class="partner-cta">${escapeHtml(item.cta)}</span>
          </a>`
        )
        .join('');
    }
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function setResult(resultObj) {
    revokeResultUrl();
    state.result = resultObj;
    state.resultUrl = URL.createObjectURL(resultObj.blob);
    triggerDownload(resultObj.blob, resultObj.filename);
  }

  function selectTool(toolId, updateHash = true) {
    if (!TOOLS_META[toolId]) {
      state.activeTool = null;
      clearResult();
      document.getElementById('workspace-host').classList.add('hidden');
      document.getElementById('hero-section').classList.remove('hidden');
      document.querySelectorAll('.tool-card').forEach((c) => c.classList.remove('active'));
      if (updateHash && window.location.hash !== '#home') {
        history.replaceState(null, '', '#home');
      }
      return;
    }

    state.activeTool = toolId;
    clearResult();
    document.getElementById('hero-section').classList.add('hidden');
    document.querySelectorAll('.tool-card').forEach((card) => {
      card.classList.toggle('active', card.getAttribute('data-tool') === toolId);
    });

    if (updateHash) {
      history.replaceState(null, '', `#${toolId}`);
    }

    renderWorkspace();
    document.getElementById('workspace-host').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function renderResultBanner() {
    if (!state.result) return '';
    const r = state.result;
    let details = `Output size: <strong>${escapeHtml(window.PdfTools.formatBytes(r.size))}</strong> • Processed in ${r.elapsed}s locally`;
    if (typeof r.originalSize === 'number') {
      const diffText =
        r.savedPercent > 0
          ? `${r.savedPercent}% smaller`
          : r.savedPercent === 0
          ? 'same size'
          : `${Math.abs(r.savedPercent)}% larger (original was already tightly optimized)`;
      details = `${escapeHtml(window.PdfTools.formatBytes(r.originalSize))} → <strong>${escapeHtml(
        window.PdfTools.formatBytes(r.size)
      )}</strong> (${diffText}) • ${r.elapsed}s`;
    }

    const previewImagesHtml =
      Array.isArray(r.images) && r.images.length > 0
        ? `<div class="thumb-grid" style="margin-top:16px; max-height:260px;">
            ${r.images
              .map(
                (img, idx) => `
              <div class="thumb-card">
                <div class="thumb-img-wrap">
                  <img src="${img.dataUrl}" alt="Page ${img.pageNumber}" />
                </div>
                <div class="thumb-footer">
                  <span>Page ${img.pageNumber}</span>
                  <button type="button" class="mini-btn btn-dl-single-img" data-img-idx="${idx}">Save</button>
                </div>
              </div>`
              )
              .join('')}
          </div>`
        : '';

    return `
      <div class="result-card">
        <div class="result-top">
          <div>
            <p class="result-title">✓ Ready: ${escapeHtml(r.filename)}</p>
            <p class="result-meta">${details}</p>
          </div>
          <a class="btn btn-primary" href="${state.resultUrl}" download="${escapeHtml(r.filename)}">
            Download Again
          </a>
        </div>
        ${previewImagesHtml}
        <div class="support-strip">
          <span>Saved you time without uploading your files?</span>
          <a class="btn btn-sm btn-support" href="${escapeHtml(CONFIG.supportUrl)}" target="_blank" rel="noopener noreferrer">
            ☕ ${escapeHtml(CONFIG.supportLabel || 'Buy Me a Coffee')}
          </a>
        </div>
      </div>
    `;
  }

  function renderDropzoneHtml({ id, title, subtitle, accept, multiple, compact = false, buttonText = 'Select Files' }) {
    if (compact) {
      return `
        <div class="dropzone dropzone-compact" id="${id}">
          <div>
            <strong>${escapeHtml(title)}</strong>
            <div class="file-sub">${escapeHtml(subtitle)}</div>
          </div>
          <button type="button" class="btn btn-secondary btn-sm dropzone-trigger">${escapeHtml(buttonText)}</button>
          <input type="file" class="hidden dropzone-input" accept="${escapeHtml(accept)}" ${multiple ? 'multiple' : ''} />
        </div>
      `;
    }
    return `
      <div class="dropzone" id="${id}">
        <div class="dropzone-icon" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="17 8 12 3 7 8"/>
            <line x1="12" y1="3" x2="12" y2="15"/>
          </svg>
        </div>
        <h3>${escapeHtml(title)}</h3>
        <p>${escapeHtml(subtitle)}</p>
        <button type="button" class="btn btn-primary dropzone-trigger">${escapeHtml(buttonText)}</button>
        <input type="file" class="hidden dropzone-input" accept="${escapeHtml(accept)}" ${multiple ? 'multiple' : ''} />
      </div>
    `;
  }

  function bindDropzone(containerId, onFiles) {
    const zone = document.getElementById(containerId);
    if (!zone) return;
    const input = zone.querySelector('.dropzone-input');
    const trigger = zone.querySelector('.dropzone-trigger');

    const openPicker = (e) => {
      if (e) e.stopPropagation();
      input.value = '';
      input.click();
    };

    trigger?.addEventListener('click', openPicker);
    zone.addEventListener('click', (e) => {
      if (e.target !== trigger) openPicker();
    });

    input.addEventListener('change', () => {
      if (input.files && input.files.length > 0) {
        onFiles(Array.from(input.files));
      }
    });

    zone.addEventListener('dragover', (e) => {
      e.preventDefault();
      zone.classList.add('drag-over');
    });
    zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
    zone.addEventListener('drop', (e) => {
      e.preventDefault();
      zone.classList.remove('drag-over');
      if (e.dataTransfer?.files?.length) {
        onFiles(Array.from(e.dataTransfer.files));
      }
    });
  }

  function renderWorkspace() {
    const host = document.getElementById('workspace-host');
    const meta = TOOLS_META[state.activeTool];
    if (!meta) {
      host.classList.add('hidden');
      host.innerHTML = '';
      return;
    }

    host.classList.remove('hidden');

    let bodyHtml = '';
    if (state.activeTool === 'merge') bodyHtml = renderMergeBody();
    if (state.activeTool === 'split') bodyHtml = renderSplitBody();
    if (state.activeTool === 'compress') bodyHtml = renderCompressBody();
    if (state.activeTool === 'watermark') bodyHtml = renderWatermarkBody();
    if (state.activeTool === 'img-to-pdf') bodyHtml = renderImgToPdfBody();
    if (state.activeTool === 'pdf-to-img') bodyHtml = renderPdfToImgBody();

    const statusHtml = state.error
      ? `<div class="status-box error">${escapeHtml(state.error)}</div>`
      : state.busy
      ? `<div class="status-box">${escapeHtml(state.progressText || 'Processing locally...')}</div>`
      : '';

    host.innerHTML = `
      <div class="workspace-card">
        <div class="workspace-header">
          <div class="workspace-title-group">
            <div>
              <h2>${escapeHtml(meta.title)}</h2>
              <p>${escapeHtml(meta.subtitle)}</p>
            </div>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-close-workspace">← All Tools</button>
        </div>
        <div class="workspace-body">
          ${bodyHtml}
          ${statusHtml}
          ${renderResultBanner()}
        </div>
      </div>
    `;

    document.getElementById('btn-close-workspace')?.addEventListener('click', () => selectTool(null));
    bindWorkspaceEvents();
  }

  /* ========================================================================
     1. MERGE PDF UI
     ======================================================================== */
  function renderMergeBody() {
    if (state.mergeFiles.length === 0) {
      return renderDropzoneHtml({
        id: 'dz-merge',
        title: 'Drop PDF files here to merge',
        subtitle: 'Select 2 or more PDFs. Everything stays on your device.',
        accept: TOOLS_META.merge.accept,
        multiple: true,
        buttonText: 'Choose PDFs'
      });
    }

    const listHtml = state.mergeFiles
      .map(
        (item, idx) => `
        <div class="file-row">
          <div class="file-meta">
            <span class="file-index">${idx + 1}</span>
            <div style="min-width:0;">
              <div class="file-name">${escapeHtml(item.file.name)}</div>
              <div class="file-sub">${escapeHtml(window.PdfTools.formatBytes(item.file.size))} • ${
          item.pageCount != null ? `${item.pageCount} page${item.pageCount === 1 ? '' : 's'}` : 'Reading...'
        }</div>
            </div>
          </div>
          <div class="file-actions">
            <button type="button" class="mini-btn btn-move-up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''} title="Move up">↑</button>
            <button type="button" class="mini-btn btn-move-down" data-idx="${idx}" ${
          idx === state.mergeFiles.length - 1 ? 'disabled' : ''
        } title="Move down">↓</button>
            <button type="button" class="mini-btn danger btn-remove-file" data-idx="${idx}" title="Remove">✕</button>
          </div>
        </div>`
      )
      .join('');

    return `
      ${renderDropzoneHtml({
        id: 'dz-merge-add',
        title: `${state.mergeFiles.length} PDF${state.mergeFiles.length === 1 ? '' : 's'} queued`,
        subtitle: 'Reorder files below or add more PDFs.',
        accept: TOOLS_META.merge.accept,
        multiple: true,
        compact: true,
        buttonText: '+ Add PDFs'
      })}
      <div class="file-list">${listHtml}</div>
      <div class="action-bar">
        <button type="button" class="btn btn-ghost" id="btn-merge-clear">Clear All</button>
        <button type="button" class="btn btn-primary btn-lg" id="btn-run-merge" ${
          state.mergeFiles.length < 2 || state.busy ? 'disabled' : ''
        }>
          Merge ${state.mergeFiles.length} PDFs
        </button>
      </div>
    `;
  }

  /* ========================================================================
     2. SPLIT & ORGANIZE PDF UI
     ======================================================================== */
  function renderSplitBody() {
    if (!state.splitData) {
      return renderDropzoneHtml({
        id: 'dz-split',
        title: 'Drop a PDF to split, rotate, or delete pages',
        subtitle: 'Preview every page locally and export what you need.',
        accept: TOOLS_META.split.accept,
        multiple: false,
        buttonText: 'Choose PDF'
      });
    }

    const sd = state.splitData;
    const selectedCount = sd.pages.filter((p) => p.selected && !p.deleted).length;

    const thumbsHtml = sd.pages
      .map(
        (p, idx) => `
        <div class="thumb-card ${p.selected && !p.deleted ? 'selected' : ''} ${p.deleted ? 'deleted' : ''}" data-page-idx="${idx}">
          <div class="thumb-img-wrap" style="cursor:pointer;" title="Click to toggle selection">
            <img src="${p.dataUrl}" alt="Page ${p.pageNumber}" style="transform: rotate(${p.rotation}deg);" />
          </div>
          <div class="thumb-footer">
            <span>Pg ${p.pageNumber}</span>
            <div class="thumb-btns">
              <button type="button" class="mini-btn btn-rot-page" data-page-idx="${idx}" title="Rotate 90°">↻</button>
              <button type="button" class="mini-btn danger btn-del-page" data-page-idx="${idx}" title="${
          p.deleted ? 'Restore page' : 'Delete page'
        }">${p.deleted ? '↩' : '✕'}</button>
            </div>
          </div>
        </div>`
      )
      .join('');

    return `
      <div class="thumb-toolbar">
        <div>
          <strong>${escapeHtml(sd.file.name)}</strong>
          <span class="file-sub"> • ${sd.totalPages} pages (${selectedCount} selected)</span>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" class="mini-btn" id="btn-split-all">Select All</button>
          <button type="button" class="mini-btn" id="btn-split-none">Deselect All</button>
          <button type="button" class="mini-btn" id="btn-split-reset">Change File</button>
        </div>
      </div>

      <div class="tool-layout">
        <div>
          <div class="thumb-grid">${thumbsHtml}</div>
        </div>
        <div class="controls-panel">
          <h4>Export Options</h4>
          <div class="field-group">
            <label for="input-page-range">Select by Page Range (optional)</label>
            <input type="text" id="input-page-range" class="input" placeholder="e.g. 1-3, 5" value="${escapeHtml(sd.rangeText)}" />
          </div>
          <div class="field-group">
            <label for="select-split-mode">Output Mode</label>
            <select id="select-split-mode" class="select">
              <option value="single" ${sd.mode === 'single' ? 'selected' : ''}>Combine selected into 1 PDF</option>
              <option value="zip" ${sd.mode === 'zip' ? 'selected' : ''}>Split into individual PDFs (.zip)</option>
            </select>
          </div>
          <button type="button" class="btn btn-primary" style="width:100%;" id="btn-run-split" ${
            selectedCount === 0 || state.busy ? 'disabled' : ''
          }>
            Export ${selectedCount} Page${selectedCount === 1 ? '' : 's'}
          </button>
        </div>
      </div>
    `;
  }

  /* ========================================================================
     3. COMPRESS PDF UI
     ======================================================================== */
  function renderCompressBody() {
    const cd = state.compressData;
    if (!cd.file) {
      return renderDropzoneHtml({
        id: 'dz-compress',
        title: 'Drop a PDF to compress',
        subtitle: 'Best for scanned documents & photo-heavy PDFs. 100% local.',
        accept: TOOLS_META.compress.accept,
        multiple: false,
        buttonText: 'Choose PDF'
      });
    }

    const presets = [
      { id: 'light', title: 'Light', desc: 'Crisp text (1.5x)' },
      { id: 'balanced', title: 'Balanced', desc: 'Best ratio (1.15x)' },
      { id: 'strong', title: 'Strong', desc: 'Smallest file (0.88x)' }
    ];

    return `
      <div class="file-list">
        <div class="file-row">
          <div class="file-meta">
            <span class="file-index">PDF</span>
            <div style="min-width:0;">
              <div class="file-name">${escapeHtml(cd.file.name)}</div>
              <div class="file-sub">Original size: ${escapeHtml(window.PdfTools.formatBytes(cd.file.size))}</div>
            </div>
          </div>
          <button type="button" class="mini-btn" id="btn-compress-reset">Change File</button>
        </div>
      </div>

      <div class="controls-panel">
        <h4>Compression Preset</h4>
        <div class="radio-cards">
          ${presets
            .map(
              (p) => `
            <button type="button" class="radio-card ${cd.preset === p.id ? 'selected' : ''}" data-preset="${p.id}">
              <strong>${p.title}</strong>
              <span>${p.desc}</span>
            </button>`
            )
            .join('')}
        </div>
        <div class="action-bar">
          <span class="file-sub">Note: Pages are rasterized locally for maximum image size savings.</span>
          <button type="button" class="btn btn-primary btn-lg" id="btn-run-compress" ${state.busy ? 'disabled' : ''}>
            Compress PDF
          </button>
        </div>
      </div>
    `;
  }

  /* ========================================================================
     4. WATERMARK PDF UI (WITH LIVE VISUAL PREVIEW)
     ======================================================================== */
  function renderWatermarkBody() {
    const wd = state.watermarkData;
    if (!wd.file) {
      return renderDropzoneHtml({
        id: 'dz-watermark',
        title: 'Drop a PDF to watermark',
        subtitle: 'Preview watermark placement live before exporting.',
        accept: TOOLS_META.watermark.accept,
        multiple: false,
        buttonText: 'Choose PDF'
      });
    }

    return `
      <div class="thumb-toolbar">
        <div>
          <strong>${escapeHtml(wd.file.name)}</strong>
          <span class="file-sub"> • ${wd.previewInfo ? `${wd.previewInfo.totalPages} pages` : 'Loading preview...'}</span>
        </div>
        <button type="button" class="mini-btn" id="btn-wm-reset">Change File</button>
      </div>

      <div class="tool-layout">
        <div class="preview-stage">
          <div class="preview-page-wrap" id="wm-preview-wrap">
            <canvas id="wm-preview-canvas"></canvas>
            <div class="watermark-overlay" id="wm-live-overlay"></div>
          </div>
        </div>

        <div class="controls-panel">
          <h4>Watermark Settings</h4>
          <div class="field-group">
            <label for="wm-text">Watermark Text</label>
            <input type="text" id="wm-text" class="input" value="${escapeHtml(wd.text)}" maxlength="60" />
          </div>
          <div class="field-group">
            <label for="wm-layout">Placement</label>
            <select id="wm-layout" class="select">
              <option value="center" ${wd.layout === 'center' ? 'selected' : ''}>Center Diagonal</option>
              <option value="tiled" ${wd.layout === 'tiled' ? 'selected' : ''}>Tiled Grid</option>
              <option value="footer" ${wd.layout === 'footer' ? 'selected' : ''}>Bottom Footer</option>
            </select>
          </div>
          <div class="field-group">
            <label for="wm-opacity">Opacity</label>
            <div class="range-row">
              <input type="range" id="wm-opacity" min="0.08" max="0.8" step="0.02" value="${wd.opacity}" />
              <span class="range-val" id="wm-opacity-val">${Math.round(wd.opacity * 100)}%</span>
            </div>
          </div>
          <div class="field-group">
            <label for="wm-size">Font Size</label>
            <div class="range-row">
              <input type="range" id="wm-size" min="18" max="84" step="2" value="${wd.fontSize}" />
              <span class="range-val" id="wm-size-val">${wd.fontSize}px</span>
            </div>
          </div>
          <div class="field-group">
            <label for="wm-angle">Rotation Angle</label>
            <div class="range-row">
              <input type="range" id="wm-angle" min="-75" max="75" step="5" value="${wd.angle}" />
              <span class="range-val" id="wm-angle-val">${wd.angle}°</span>
            </div>
          </div>
          <div class="field-group">
            <label for="wm-color">Color</label>
            <input type="color" id="wm-color" class="input" style="height:40px; padding:4px;" value="${escapeHtml(wd.color)}" />
          </div>
          <button type="button" class="btn btn-primary" style="width:100%;" id="btn-run-watermark" ${state.busy ? 'disabled' : ''}>
            Apply Watermark &amp; Download
          </button>
        </div>
      </div>
    `;
  }

  function updateWatermarkOverlayPreview() {
    const overlay = document.getElementById('wm-live-overlay');
    const canvas = document.getElementById('wm-preview-canvas');
    if (!overlay) return;
    const wd = state.watermarkData;
    const scaleFactor =
      canvas && wd.previewInfo && wd.previewInfo.baseWidth ? canvas.clientWidth / wd.previewInfo.baseWidth : 0.65;
    const text = escapeHtml(wd.text || 'CONFIDENTIAL');
    const px = Math.max(10, Math.round(wd.fontSize * scaleFactor));

    if (wd.layout === 'footer') {
      overlay.style.alignItems = 'flex-end';
      overlay.style.paddingBottom = `${Math.max(8, Math.round(20 * scaleFactor))}px`;
      overlay.innerHTML = `<span style="color:${escapeHtml(wd.color)}; opacity:${wd.opacity}; font-weight:700; font-size:${Math.max(
        10,
        Math.round(px * 0.4)
      )}px; font-family:Helvetica,Arial,sans-serif;">${text}</span>`;
      return;
    }

    if (wd.layout === 'tiled') {
      overlay.style.alignItems = 'center';
      overlay.style.paddingBottom = '0';
      const tilePx = Math.max(11, Math.round(px * 0.65));
      const items = Array.from({ length: 6 })
        .map(
          () =>
            `<span style="color:${escapeHtml(wd.color)}; opacity:${wd.opacity}; font-weight:700; font-size:${tilePx}px; transform:rotate(${-wd.angle}deg); white-space:nowrap; font-family:Helvetica,Arial,sans-serif;">${text}</span>`
        )
        .join('');
      overlay.innerHTML = `<div style="display:grid; grid-template-columns:repeat(2,1fr); gap:42px 24px; place-items:center; width:100%;">${items}</div>`;
      return;
    }

    overlay.style.alignItems = 'center';
    overlay.style.paddingBottom = '0';
    overlay.innerHTML = `<span style="color:${escapeHtml(wd.color)}; opacity:${wd.opacity}; font-weight:700; font-size:${px}px; transform:rotate(${-wd.angle}deg); white-space:nowrap; font-family:Helvetica,Arial,sans-serif;">${text}</span>`;
  }

  async function paintWatermarkCanvas() {
    const wd = state.watermarkData;
    const canvas = document.getElementById('wm-preview-canvas');
    if (!canvas || !wd.previewInfo) return;
    const { page, viewport } = wd.previewInfo;
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d');
    await page.render({ canvasContext: ctx, viewport }).promise;
    updateWatermarkOverlayPreview();
  }

  /* ========================================================================
     5. IMAGES -> PDF UI
     ======================================================================== */
  function renderImgToPdfBody() {
    if (state.imgFiles.length === 0) {
      return renderDropzoneHtml({
        id: 'dz-img-pdf',
        title: 'Drop PNG, JPG, or WebP images here',
        subtitle: 'Each image becomes one clean PDF page.',
        accept: TOOLS_META['img-to-pdf'].accept,
        multiple: true,
        buttonText: 'Choose Images'
      });
    }

    const listHtml = state.imgFiles
      .map(
        (f, idx) => `
        <div class="file-row">
          <div class="file-meta">
            <span class="file-index">${idx + 1}</span>
            <div style="min-width:0;">
              <div class="file-name">${escapeHtml(f.name)}</div>
              <div class="file-sub">${escapeHtml(window.PdfTools.formatBytes(f.size))}</div>
            </div>
          </div>
          <div class="file-actions">
            <button type="button" class="mini-btn btn-img-up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''}>↑</button>
            <button type="button" class="mini-btn btn-img-down" data-idx="${idx}" ${
          idx === state.imgFiles.length - 1 ? 'disabled' : ''
        }>↓</button>
            <button type="button" class="mini-btn danger btn-img-rm" data-idx="${idx}">✕</button>
          </div>
        </div>`
      )
      .join('');

    return `
      ${renderDropzoneHtml({
        id: 'dz-img-pdf-add',
        title: `${state.imgFiles.length} image${state.imgFiles.length === 1 ? '' : 's'} ready`,
        subtitle: 'Reorder pages or add more images.',
        accept: TOOLS_META['img-to-pdf'].accept,
        multiple: true,
        compact: true,
        buttonText: '+ Add Images'
      })}
      <div class="tool-layout">
        <div class="file-list" style="margin-bottom:0;">${listHtml}</div>
        <div class="controls-panel">
          <h4>PDF Page Layout</h4>
          <div class="field-group">
            <label for="img-page-size">Page Size</label>
            <select id="img-page-size" class="select">
              <option value="a4" ${state.imgOptions.pageSize === 'a4' ? 'selected' : ''}>A4 (Auto-orient)</option>
              <option value="letter" ${state.imgOptions.pageSize === 'letter' ? 'selected' : ''}>US Letter (Auto-orient)</option>
              <option value="fit" ${state.imgOptions.pageSize === 'fit' ? 'selected' : ''}>Fit to Image Dimensions</option>
            </select>
          </div>
          <div class="field-group">
            <label for="img-margin">Page Margin</label>
            <select id="img-margin" class="select">
              <option value="0" ${state.imgOptions.margin === '0' ? 'selected' : ''}>No Margin</option>
              <option value="24" ${state.imgOptions.margin === '24' ? 'selected' : ''}>Small Margin</option>
              <option value="48" ${state.imgOptions.margin === '48' ? 'selected' : ''}>Wide Margin</option>
            </select>
          </div>
          <button type="button" class="btn btn-primary" style="width:100%;" id="btn-run-img-pdf" ${state.busy ? 'disabled' : ''}>
            Create PDF
          </button>
        </div>
      </div>
    `;
  }

  /* ========================================================================
     6. PDF -> IMAGES UI
     ======================================================================== */
  function renderPdfToImgBody() {
    const p2i = state.pdfToImgData;
    if (!p2i.file) {
      return renderDropzoneHtml({
        id: 'dz-pdf-img',
        title: 'Drop a PDF to export as images',
        subtitle: 'Single-page PDFs download directly; multi-page PDFs bundle into a ZIP.',
        accept: TOOLS_META['pdf-to-img'].accept,
        multiple: false,
        buttonText: 'Choose PDF'
      });
    }

    return `
      <div class="file-list">
        <div class="file-row">
          <div class="file-meta">
            <span class="file-index">PDF</span>
            <div style="min-width:0;">
              <div class="file-name">${escapeHtml(p2i.file.name)}</div>
              <div class="file-sub">${escapeHtml(window.PdfTools.formatBytes(p2i.file.size))}</div>
            </div>
          </div>
          <button type="button" class="mini-btn" id="btn-p2i-reset">Change File</button>
        </div>
      </div>

      <div class="controls-panel">
        <h4>Image Export Settings</h4>
        <div class="tool-layout">
          <div class="field-group">
            <label for="p2i-format">Image Format</label>
            <select id="p2i-format" class="select">
              <option value="png" ${p2i.format === 'png' ? 'selected' : ''}>PNG (Lossless / Sharpest)</option>
              <option value="jpeg" ${p2i.format === 'jpeg' ? 'selected' : ''}>JPG (Smaller file size)</option>
            </select>
          </div>
          <div class="field-group">
            <label for="p2i-scale">Resolution</label>
            <select id="p2i-scale" class="select">
              <option value="1" ${p2i.scale === '1' ? 'selected' : ''}>1x Standard (72 DPI)</option>
              <option value="1.5" ${p2i.scale === '1.5' ? 'selected' : ''}>1.5x Medium</option>
              <option value="2" ${p2i.scale === '2' ? 'selected' : ''}>2x High Resolution</option>
            </select>
          </div>
        </div>
        <button type="button" class="btn btn-primary btn-lg" id="btn-run-p2i" ${state.busy ? 'disabled' : ''}>
          Convert to Images
        </button>
      </div>
    `;
  }

  /* ========================================================================
     EVENT WIRING FOR ACTIVE TOOL WORKSPACE
     ======================================================================== */
  async function runTask(progressInit, workerFn) {
    clearResult();
    state.busy = true;
    state.progressText = progressInit;
    renderWorkspace();
    const start = performance.now();
    try {
      const output = await workerFn((done, total) => {
        state.progressText = `Processing locally (${done} / ${total})...`;
        const box = document.querySelector('.workspace-body .status-box');
        if (box) box.textContent = state.progressText;
      });
      output.elapsed = ((performance.now() - start) / 1000).toFixed(2);
      state.busy = false;
      state.progressText = '';
      setResult(output);
    } catch (err) {
      state.busy = false;
      state.progressText = '';
      state.error = err?.message || 'Could not process this file. Make sure it is not password-protected or corrupted.';
    }
    renderWorkspace();
  }

  function bindWorkspaceEvents() {
    // Individual image save buttons in PDF->Images result grid
    document.querySelectorAll('.btn-dl-single-img').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-img-idx'));
        const item = state.result?.images?.[idx];
        if (item) triggerDownload(item.blob, item.name);
      });
    });

    // 1. MERGE EVENTS
    const handleMergeFiles = async (files) => {
      const pdfs = files.filter((f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'));
      if (!pdfs.length) {
        state.error = 'Please choose valid PDF files.';
        renderWorkspace();
        return;
      }
      clearResult();
      for (const file of pdfs) {
        const entry = { file, pageCount: null };
        state.mergeFiles.push(entry);
        window.PdfTools.getPdfPageCount(file)
          .then((count) => {
            entry.pageCount = count;
            if (state.activeTool === 'merge') renderWorkspace();
          })
          .catch(() => {
            entry.pageCount = '?';
            if (state.activeTool === 'merge') renderWorkspace();
          });
      }
      renderWorkspace();
    };
    bindDropzone('dz-merge', handleMergeFiles);
    bindDropzone('dz-merge-add', handleMergeFiles);

    document.querySelectorAll('.btn-move-up').forEach((b) =>
      b.addEventListener('click', () => {
        const i = Number(b.getAttribute('data-idx'));
        if (i > 0) {
          [state.mergeFiles[i - 1], state.mergeFiles[i]] = [state.mergeFiles[i], state.mergeFiles[i - 1]];
          clearResult();
          renderWorkspace();
        }
      })
    );
    document.querySelectorAll('.btn-move-down').forEach((b) =>
      b.addEventListener('click', () => {
        const i = Number(b.getAttribute('data-idx'));
        if (i < state.mergeFiles.length - 1) {
          [state.mergeFiles[i], state.mergeFiles[i + 1]] = [state.mergeFiles[i + 1], state.mergeFiles[i]];
          clearResult();
          renderWorkspace();
        }
      })
    );
    document.querySelectorAll('.btn-remove-file').forEach((b) =>
      b.addEventListener('click', () => {
        state.mergeFiles.splice(Number(b.getAttribute('data-idx')), 1);
        clearResult();
        renderWorkspace();
      })
    );
    document.getElementById('btn-merge-clear')?.addEventListener('click', () => {
      state.mergeFiles = [];
      clearResult();
      renderWorkspace();
    });
    document.getElementById('btn-run-merge')?.addEventListener('click', () => {
      runTask('Merging PDFs locally...', (onProg) =>
        window.PdfTools.mergePdfs(
          state.mergeFiles.map((x) => x.file),
          onProg
        )
      );
    });

    // 2. SPLIT & ORGANIZE EVENTS
    bindDropzone('dz-split', async (files) => {
      const file = files[0];
      if (!file) return;
      clearResult();
      state.busy = true;
      state.progressText = 'Rendering page thumbnails locally...';
      renderWorkspace();
      try {
        const info = await window.PdfTools.renderPdfThumbnails(file, (done, total) => {
          const box = document.querySelector('.workspace-body .status-box');
          if (box) box.textContent = `Rendering thumbnails (${done} / ${total})...`;
        });
        state.splitData = {
          file,
          bytes: info.bytes,
          totalPages: info.totalPages,
          pages: info.pages,
          mode: 'single',
          rangeText: ''
        };
      } catch (err) {
        state.error = err?.message || 'Unable to read this PDF.';
      }
      state.busy = false;
      state.progressText = '';
      renderWorkspace();
    });

    document.getElementById('btn-split-reset')?.addEventListener('click', () => {
      state.splitData = null;
      clearResult();
      renderWorkspace();
    });
    document.getElementById('btn-split-all')?.addEventListener('click', () => {
      state.splitData.pages.forEach((p) => {
        if (!p.deleted) p.selected = true;
      });
      state.splitData.rangeText = '';
      renderWorkspace();
    });
    document.getElementById('btn-split-none')?.addEventListener('click', () => {
      state.splitData.pages.forEach((p) => (p.selected = false));
      state.splitData.rangeText = '';
      renderWorkspace();
    });

    document.querySelectorAll('.thumb-card .thumb-img-wrap').forEach((wrap) =>
      wrap.addEventListener('click', () => {
        const idx = Number(wrap.closest('.thumb-card').getAttribute('data-page-idx'));
        const p = state.splitData.pages[idx];
        if (!p.deleted) {
          p.selected = !p.selected;
          renderWorkspace();
        }
      })
    );
    document.querySelectorAll('.btn-rot-page').forEach((btn) =>
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(btn.getAttribute('data-page-idx'));
        const p = state.splitData.pages[idx];
        p.rotation = (p.rotation + 90) % 360;
        renderWorkspace();
      })
    );
    document.querySelectorAll('.btn-del-page').forEach((btn) =>
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(btn.getAttribute('data-page-idx'));
        const p = state.splitData.pages[idx];
        p.deleted = !p.deleted;
        if (p.deleted) p.selected = false;
        renderWorkspace();
      })
    );

    document.getElementById('input-page-range')?.addEventListener('input', (e) => {
      const val = e.target.value;
      state.splitData.rangeText = val;
      const chosen = new Set(window.PdfTools.parsePageRanges(val, state.splitData.totalPages));
      state.splitData.pages.forEach((p) => {
        if (!p.deleted) p.selected = chosen.has(p.pageNumber);
      });
      document.querySelectorAll('.thumb-card').forEach((card) => {
        const idx = Number(card.getAttribute('data-page-idx'));
        const p = state.splitData.pages[idx];
        card.classList.toggle('selected', p.selected && !p.deleted);
      });
      const exportBtn = document.getElementById('btn-run-split');
      const count = state.splitData.pages.filter((p) => p.selected && !p.deleted).length;
      if (exportBtn) {
        exportBtn.disabled = count === 0;
        exportBtn.textContent = `Export ${count} Page${count === 1 ? '' : 's'}`;
      }
    });

    document.getElementById('select-split-mode')?.addEventListener('change', (e) => {
      state.splitData.mode = e.target.value;
    });

    document.getElementById('btn-run-split')?.addEventListener('click', () => {
      const sd = state.splitData;
      runTask('Exporting pages locally...', (onProg) =>
        window.PdfTools.splitOrOrganizePdf(sd.bytes, sd.file.name, sd.pages, sd.mode, onProg)
      );
    });

    // 3. COMPRESS EVENTS
    bindDropzone('dz-compress', (files) => {
      if (!files[0]) return;
      state.compressData.file = files[0];
      clearResult();
      renderWorkspace();
    });
    document.getElementById('btn-compress-reset')?.addEventListener('click', () => {
      state.compressData.file = null;
      clearResult();
      renderWorkspace();
    });
    document.querySelectorAll('.radio-card[data-preset]').forEach((btn) =>
      btn.addEventListener('click', () => {
        state.compressData.preset = btn.getAttribute('data-preset');
        renderWorkspace();
      })
    );
    document.getElementById('btn-run-compress')?.addEventListener('click', () => {
      runTask('Compressing pages locally...', (onProg) =>
        window.PdfTools.compressPdf(state.compressData.file, state.compressData.preset, onProg)
      );
    });

    // 4. WATERMARK EVENTS
    bindDropzone('dz-watermark', async (files) => {
      const file = files[0];
      if (!file) return;
      clearResult();
      state.busy = true;
      state.progressText = 'Loading page preview...';
      renderWorkspace();
      try {
        const bytes = await file.arrayBuffer();
        const previewInfo = await window.PdfTools.renderSinglePagePreview(bytes, 1, 440);
        state.watermarkData.file = file;
        state.watermarkData.bytes = bytes;
        state.watermarkData.previewInfo = previewInfo;
      } catch (err) {
        state.error = err?.message || 'Unable to load PDF for watermarking.';
      }
      state.busy = false;
      state.progressText = '';
      renderWorkspace();
    });

    if (state.activeTool === 'watermark' && state.watermarkData.previewInfo) {
      paintWatermarkCanvas();
    }

    document.getElementById('btn-wm-reset')?.addEventListener('click', () => {
      state.watermarkData.file = null;
      state.watermarkData.bytes = null;
      state.watermarkData.previewInfo = null;
      clearResult();
      renderWorkspace();
    });

    document.getElementById('wm-text')?.addEventListener('input', (e) => {
      state.watermarkData.text = e.target.value;
      updateWatermarkOverlayPreview();
    });
    document.getElementById('wm-layout')?.addEventListener('change', (e) => {
      state.watermarkData.layout = e.target.value;
      updateWatermarkOverlayPreview();
    });
    document.getElementById('wm-opacity')?.addEventListener('input', (e) => {
      state.watermarkData.opacity = Number(e.target.value);
      document.getElementById('wm-opacity-val').textContent = `${Math.round(state.watermarkData.opacity * 100)}%`;
      updateWatermarkOverlayPreview();
    });
    document.getElementById('wm-size')?.addEventListener('input', (e) => {
      state.watermarkData.fontSize = Number(e.target.value);
      document.getElementById('wm-size-val').textContent = `${state.watermarkData.fontSize}px`;
      updateWatermarkOverlayPreview();
    });
    document.getElementById('wm-angle')?.addEventListener('input', (e) => {
      state.watermarkData.angle = Number(e.target.value);
      document.getElementById('wm-angle-val').textContent = `${state.watermarkData.angle}°`;
      updateWatermarkOverlayPreview();
    });
    document.getElementById('wm-color')?.addEventListener('input', (e) => {
      state.watermarkData.color = e.target.value;
      updateWatermarkOverlayPreview();
    });
    document.getElementById('btn-run-watermark')?.addEventListener('click', () => {
      const wd = state.watermarkData;
      runTask('Stamping watermark locally...', (onProg) =>
        window.PdfTools.watermarkPdf(wd.bytes, wd.file.name, wd, onProg)
      );
    });

    // 5. IMAGES -> PDF EVENTS
    const handleImages = (files) => {
      const valid = files.filter((f) => f.type.startsWith('image/'));
      if (!valid.length) {
        state.error = 'Please choose PNG, JPG, or WebP images.';
        renderWorkspace();
        return;
      }
      clearResult();
      state.imgFiles.push(...valid);
      renderWorkspace();
    };
    bindDropzone('dz-img-pdf', handleImages);
    bindDropzone('dz-img-pdf-add', handleImages);

    document.querySelectorAll('.btn-img-up').forEach((b) =>
      b.addEventListener('click', () => {
        const i = Number(b.getAttribute('data-idx'));
        if (i > 0) {
          [state.imgFiles[i - 1], state.imgFiles[i]] = [state.imgFiles[i], state.imgFiles[i - 1]];
          clearResult();
          renderWorkspace();
        }
      })
    );
    document.querySelectorAll('.btn-img-down').forEach((b) =>
      b.addEventListener('click', () => {
        const i = Number(b.getAttribute('data-idx'));
        if (i < state.imgFiles.length - 1) {
          [state.imgFiles[i], state.imgFiles[i + 1]] = [state.imgFiles[i + 1], state.imgFiles[i]];
          clearResult();
          renderWorkspace();
        }
      })
    );
    document.querySelectorAll('.btn-img-rm').forEach((b) =>
      b.addEventListener('click', () => {
        state.imgFiles.splice(Number(b.getAttribute('data-idx')), 1);
        clearResult();
        renderWorkspace();
      })
    );
    document.getElementById('img-page-size')?.addEventListener('change', (e) => {
      state.imgOptions.pageSize = e.target.value;
    });
    document.getElementById('img-margin')?.addEventListener('change', (e) => {
      state.imgOptions.margin = e.target.value;
    });
    document.getElementById('btn-run-img-pdf')?.addEventListener('click', () => {
      runTask('Converting images to PDF locally...', (onProg) =>
        window.PdfTools.imagesToPdf(state.imgFiles, state.imgOptions, onProg)
      );
    });

    // 6. PDF -> IMAGES EVENTS
    bindDropzone('dz-pdf-img', (files) => {
      if (!files[0]) return;
      state.pdfToImgData.file = files[0];
      clearResult();
      renderWorkspace();
    });
    document.getElementById('btn-p2i-reset')?.addEventListener('click', () => {
      state.pdfToImgData.file = null;
      clearResult();
      renderWorkspace();
    });
    document.getElementById('p2i-format')?.addEventListener('change', (e) => {
      state.pdfToImgData.format = e.target.value;
    });
    document.getElementById('p2i-scale')?.addEventListener('change', (e) => {
      state.pdfToImgData.scale = e.target.value;
    });
    document.getElementById('btn-run-p2i')?.addEventListener('click', () => {
      runTask('Rendering PDF pages to images...', (onProg) =>
        window.PdfTools.pdfToImages(state.pdfToImgData.file, state.pdfToImgData, onProg)
      );
    });
  }

  /* ========================================================================
     MODALS & INIT
     ======================================================================== */
  function openLegalModal(type) {
    const modal = document.getElementById('legal-modal');
    const title = document.getElementById('modal-title');
    const body = document.getElementById('modal-body');
    const brand = escapeHtml(CONFIG.brandName || 'FileCrate');

    if (type === 'privacy') {
      title.textContent = 'Privacy Policy';
      body.innerHTML = `
        <p><strong>Zero File Uploads:</strong> ${brand} processes all PDF and image files exclusively inside your web browser using client-side JavaScript. Your files are never transmitted to, stored on, or inspected by our servers.</p>
        <p><strong>Local Storage:</strong> We only save your light/dark theme preference in browser <code>localStorage</code>.</p>
        <p><strong>Third-Party Links:</strong> Optional donation or partner links lead to external websites with their own privacy policies.</p>
      `;
    } else {
      title.textContent = 'Terms of Use';
      body.innerHTML = `
        <p>${brand} is provided free of charge, "as-is", without warranty of any kind. Because all processing happens locally in your browser, you remain in full control of your documents at all times.</p>
        <p>Please double-check important documents after merging, compressing, or splitting before deleting your original copies.</p>
      `;
    }
    modal.classList.remove('hidden');
  }

  function closeLegalModal() {
    document.getElementById('legal-modal').classList.add('hidden');
  }

  function init() {
    applyTheme(state.theme);
    applyConfigBranding();

    document.getElementById('btn-theme-toggle')?.addEventListener('click', () => {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    });

    document.getElementById('brand-link')?.addEventListener('click', (e) => {
      e.preventDefault();
      selectTool(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    document.querySelectorAll('.tool-card[data-tool]').forEach((card) => {
      card.addEventListener('click', () => {
        selectTool(card.getAttribute('data-tool'));
      });
    });

    document.getElementById('btn-open-privacy')?.addEventListener('click', () => openLegalModal('privacy'));
    document.getElementById('btn-open-terms')?.addEventListener('click', () => openLegalModal('terms'));
    document.getElementById('btn-close-modal')?.addEventListener('click', closeLegalModal);
    document.getElementById('legal-modal')?.addEventListener('click', (e) => {
      if (e.target.id === 'legal-modal') closeLegalModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeLegalModal();
    });

    const handleHash = () => {
      const hash = window.location.hash.replace('#', '');
      if (TOOLS_META[hash]) {
        selectTool(hash, false);
      } else if (hash === '' || hash === 'home') {
        selectTool(null, false);
      }
    };
    window.addEventListener('hashchange', handleHash);
    handleHash();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
