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
      subtitle: 'Drag to reorder, select pages, rotate, delete, or split to ZIP.',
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
    },
    sign: {
      id: 'sign',
      title: 'Sign PDF',
      subtitle: 'Draw, type, or upload a signature and drag it anywhere on your PDF.',
      accept: 'application/pdf,.pdf',
      multiple: false
    },
    'page-numbers': {
      id: 'page-numbers',
      title: 'Add Page Numbers',
      subtitle: 'Stamp clean page numbers across your document locally.',
      accept: 'application/pdf,.pdf',
      multiple: false
    },
    'strip-metadata': {
      id: 'strip-metadata',
      title: 'Strip PDF Metadata',
      subtitle: 'Inspect and wipe hidden author, software, and date properties.',
      accept: 'application/pdf,.pdf',
      multiple: false
    },
    'img-compress': {
      id: 'img-compress',
      title: 'Image Compressor (Target KB)',
      subtitle: 'Compress JPG or WebP photos under a specific KB limit locally.',
      accept: 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp',
      multiple: false
    },
    'img-convert': {
      id: 'img-convert',
      title: 'Convert & Resize Images',
      subtitle: 'Batch convert PNG, JPG, and WebP or resize dimensions offline.',
      accept: 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp',
      multiple: true
    },
    'img-exif': {
      id: 'img-exif',
      title: 'Remove Photo EXIF / GPS',
      subtitle: 'Inspect and strip hidden GPS coordinates, camera model, and dates.',
      accept: 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp',
      multiple: false
    },
    'zip-tool': {
      id: 'zip-tool',
      title: 'ZIP Creator & Extractor',
      subtitle: 'Create compressed .zip archives or inspect & extract files locally.',
      accept: '*/*',
      multiple: true
    },
    'qr-generator': {
      id: 'qr-generator',
      title: 'Offline QR Code Generator',
      subtitle: 'Generate sharp PNG & SVG QR codes for URLs, Wi-Fi, or text.',
      accept: '*/*',
      multiple: false
    },
    'data-converter': {
      id: 'data-converter',
      title: 'CSV ↔ JSON & Markdown → PDF',
      subtitle: 'Convert structured data or turn Markdown notes into a formatted PDF.',
      accept: '.csv,.json,.md,.txt',
      multiple: false
    },
    'img-crop': {
      id: 'img-crop',
      title: 'Passport & Photo Cropper',
      subtitle: 'Crop photos to Passport, 1:1, or 16:9 ratios, rotate, and flip locally.',
      accept: 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp',
      multiple: false
    },
    'hash-checker': {
      id: 'hash-checker',
      title: 'SHA-256 File Checker',
      subtitle: 'Compute SHA-256/384/512/1 checksums and verify integrity offline.',
      accept: '*/*',
      multiple: false
    },
    'text-tools': {
      id: 'text-tools',
      title: 'Text Diff, Counter & Base64',
      subtitle: 'Compare text differences, count words/cases, or encode Base64.',
      accept: '.txt,.md,.json,.csv,.log',
      multiple: false
    },
    'img-enhance': {
      id: 'img-enhance',
      title: 'Clear Text & Document Enhancer',
      subtitle: 'Sharpen soft/blurry text photos, remove shadows, and clean scans locally.',
      accept: 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp',
      multiple: false
    },
    'pdf-to-word': {
      id: 'pdf-to-word',
      title: 'PDF → Word (.docx)',
      subtitle: 'Convert text-based PDFs into editable Word (.docx) files locally.',
      accept: 'application/pdf,.pdf',
      multiple: false
    },
    'word-to-pdf': {
      id: 'word-to-pdf',
      title: 'Word (.docx) → PDF',
      subtitle: 'Convert Word (.docx) documents into clean, shareable PDFs offline.',
      accept: '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      multiple: false
    },
    'pdf-to-csv': {
      id: 'pdf-to-csv',
      title: 'PDF → Excel / CSV',
      subtitle: 'Extract PDF table rows and columns into an Excel-ready .csv file.',
      accept: 'application/pdf,.pdf',
      multiple: false
    },
    'pdf-to-text': {
      id: 'pdf-to-text',
      title: 'PDF → Text / Markdown / HTML',
      subtitle: 'Extract clean plain text (.txt), Markdown (.md), or webpage (.html) from PDFs.',
      accept: 'application/pdf,.pdf',
      multiple: false
    },
    'pptx-to-pdf': {
      id: 'pptx-to-pdf',
      title: 'POWERPOINT (.pptx) → PDF',
      subtitle: 'Convert PowerPoint .pptx slide text into widescreen PDF slides locally.',
      accept: '.pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation',
      multiple: false
    },
    'excel-to-pdf': {
      id: 'excel-to-pdf',
      title: 'EXCEL / CSV → PDF',
      subtitle: 'Turn .xlsx or .csv spreadsheets into cleanly formatted PDF tables offline.',
      accept: '.xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      multiple: false
    },
    'html-to-pdf': {
      id: 'html-to-pdf',
      title: 'HTML → PDF',
      subtitle: 'Convert .html files or pasted HTML markup into a clean A4 PDF locally.',
      accept: '.html,.htm,text/html',
      multiple: false
    },
    'pdf-to-pptx': {
      id: 'pdf-to-pptx',
      title: 'PDF → POWERPOINT (.pptx)',
      subtitle: 'Convert every PDF page into a crisp PowerPoint (.pptx) presentation.',
      accept: 'application/pdf,.pdf',
      multiple: false
    },
    'pdf-to-pdfa': {
      id: 'pdf-to-pdfa',
      title: 'PDF → Archival PDF/A',
      subtitle: 'Flatten interactive forms and embed PDF/A-1b XMP & Marked metadata for archiving.',
      accept: 'application/pdf,.pdf',
      multiple: false
    },
    'exam-photo': {
      id: 'exam-photo',
      title: 'Exam & Visa Photo Maker',
      subtitle: 'One-click Passport, US Visa & UPSC/SSC sizing with Name/Date strip & exact KB limit.',
      accept: 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp',
      multiple: false
    },
    redact: {
      id: 'redact',
      title: 'Redact PDF (Permanent Blackout)',
      subtitle: 'Draw boxes over confidential text/IDs and flatten pages so hidden text cannot be copied.',
      accept: 'application/pdf,.pdf',
      multiple: false
    },
    'invoice-generator': {
      id: 'invoice-generator',
      title: 'Invoice & GST Receipt Generator',
      subtitle: 'Create clean freelance, GST (CGST/SGST), or receipt PDFs offline with saved business info.',
      accept: 'image/png,image/jpeg,.png,.jpg,.jpeg',
      multiple: false
    },
    'print-collector': {
      id: 'print-collector',
      title: 'AutoCAD & Print Queue PDF Collector',
      subtitle: 'Collect sheets printed from AutoCAD / FileCrate Desktop Printer, select & reorder pages, and merge into one PDF.',
      accept: 'application/pdf,.pdf',
      multiple: true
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
    pdfToImgData: { file: null, format: 'png', scale: '2' },
    signData: {
      file: null,
      bytes: null,
      currentPage: 1,
      totalPages: 1,
      previewInfo: null,
      mode: 'draw',
      typedText: 'Alex Morgan',
      typedFont: 'Georgia, serif',
      color: '#0f172a',
      sigDataUrl: null,
      sigBytes: null,
      widthPct: 0.28,
      xPct: 0.56,
      yPct: 0.72,
      applyAllPages: false
    },
    pageNumbersData: {
      file: null,
      bytes: null,
      pageCount: 0,
      format: 'slash',
      position: 'bottom-center',
      fontSize: 11,
      startPage: 1,
      color: '#334155'
    },
    metadataData: {
      file: null,
      bytes: null,
      pageCount: 0,
      fields: null
    },
    activeCategory: 'all',
    searchQuery: '',
    imgCompressData: { file: null, targetKb: 100, format: 'image/jpeg', maxWidth: 0 },
    imgConvertData: { files: [], format: 'image/webp', quality: 0.9, resizeMode: 'original', percent: 50, targetWidth: 1200 },
    imgExifData: { file: null, info: null },
    imgCropData: {
      file: null,
      imgEl: null,
      preset: 'passport',
      rotateDeg: 0,
      flipH: false,
      cropX: 0.15,
      cropY: 0.1,
      cropW: 0.7,
      cropH: 0.8,
      format: 'image/jpeg',
      outWidth: 413,
      outHeight: 531
    },
    hashData: {
      file: null,
      hashes: null,
      expected: ''
    },
    textToolData: {
      mode: 'diff',
      diffA: 'Hello FileCrate\nLine two original\nLine three',
      diffB: 'Hello FileCrate\nLine two updated\nLine three\nLine four added',
      diffResult: null,
      counterText: 'FileCrate processes every PDF, photo, and file directly inside your browser.',
      b64Input: 'Hello FileCrate!',
      b64Output: ''
    },
    zipData: {
      mode: 'create',
      createFiles: [],
      archiveName: 'filecrate-bundle',
      extractFile: null,
      entries: []
    },
    qrData: {
      mode: 'text',
      text: 'https://nikhillolage45-source.github.io/Filecrate/',
      wifiSsid: '',
      wifiPass: '',
      wifiSec: 'WPA',
      fgColor: '#0f172a',
      bgColor: '#ffffff',
      ecl: 'M'
    },
    dataConv: {
      mode: 'csv-to-json',
      inputText: 'name,role,city\nAlice,Designer,Mumbai\nBob,Developer,Pune',
      outputText: '',
      mdTitle: 'notes-document'
    },
    imgEnhanceData: {
      file: null,
      imgEl: null,
      scanMode: 'bw',
      sharpen: 1.5,
      contrast: 0.4,
      thresholdBias: 10,
      upscale2x: true,
      format: 'image/png',
      showOriginal: false
    },
    docConvData: {
      pdfToWordFile: null,
      wordToPdfFile: null,
      pdfToCsvFile: null,
      csvGap: 14,
      pdfToTextFile: null,
      textFormat: 'txt',
      pptxToPdfFile: null,
      excelToPdfFile: null,
      htmlInput: '<h1>Sample Report</h1>\n<p>Converted 100% locally in your browser with FileCrate.</p>\n<ul>\n  <li>Zero uploads</li>\n  <li>Instant PDF export</li>\n</ul>',
      htmlTitle: 'webpage-document',
      pdfToPptxFile: null,
      pdfToPdfaFile: null
    },
    examPhotoData: {
      file: null,
      imgEl: null,
      preset: 'passport-in',
      width: 413,
      height: 531,
      targetKb: 50,
      zoom: 1,
      offsetX: 0,
      offsetY: 0,
      stampEnabled: false,
      candidateName: '',
      photoDate: '',
      format: 'image/jpeg'
    },
    redactData: {
      file: null,
      bytes: null,
      totalPages: 0,
      currentPage: 1,
      previewInfo: null,
      boxesByPage: {},
      color: '#000000'
    },
    invoiceData: (() => {
      const today = new Date().toISOString().slice(0, 10);
      const due = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
      let saved = {};
      try {
        saved = JSON.parse(localStorage.getItem('filecrate_invoice_profile') || '{}');
      } catch {
        saved = {};
      }
      return {
        docType: saved.docType || 'TAX INVOICE',
        currency: saved.currency || 'INR',
        invoiceNumber: 'INV-2026-001',
        issueDate: today,
        dueDate: due,
        fromName: saved.fromName || '',
        fromDetails: saved.fromDetails || '',
        fromGstin: saved.fromGstin || '',
        logoDataUrl: saved.logoDataUrl || '',
        toName: '',
        toDetails: '',
        toGstin: '',
        items: [
          { description: 'Web Design & Development Services', qty: 1, rate: 5000 }
        ],
        discountPct: 0,
        taxPct: saved.taxPct ?? 18,
        splitGst: saved.splitGst !== undefined ? Boolean(saved.splitGst) : true,
        notes: saved.notes || 'Payment via UPI / Bank Transfer within 14 days.\nThank you for your business!',
        rememberProfile: true
      };
    })(),
    collectorData: {
      docsMap: {},
      seenJobIds: {},
      pages: [],
      outName: 'autocad-combined-set',
      watchingFolder: false,
      dirHandle: null,
      folderName: '',
      desktopConnected: false,
      pollTimer: null
    }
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

  function readPrivacyStats() {
    try {
      const raw = JSON.parse(localStorage.getItem('filecrate_stats') || '{}');
      return {
        files: Number(raw.files) || 0,
        bytes: Number(raw.bytes) || 0
      };
    } catch {
      return { files: 0, bytes: 0 };
    }
  }

  function recordPrivacyUsage(bytesDelta = 0) {
    const stats = readPrivacyStats();
    stats.files += 1;
    stats.bytes += Math.max(0, Number(bytesDelta) || 0);
    localStorage.setItem('filecrate_stats', JSON.stringify(stats));
    renderPrivacyCounter();
  }

  function renderPrivacyCounter() {
    const el = document.getElementById('privacy-counter-banner');
    if (!el) return;
    const stats = readPrivacyStats();
    const sizeLabel = window.PdfTools ? window.PdfTools.formatBytes(stats.bytes) : `${stats.bytes} B`;
    el.innerHTML = `Your browser stats: <strong>${stats.files} file${stats.files === 1 ? '' : 's'}</strong> (${escapeHtml(
      sizeLabel
    )}) processed privately • <strong>0 bytes</strong> uploaded.`;
  }

  function setResult(resultObj) {
    revokeResultUrl();
    state.result = resultObj;
    state.resultUrl = URL.createObjectURL(resultObj.blob);
    recordPrivacyUsage(resultObj.originalSize || resultObj.size || 0);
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
        ${
          CONFIG.partners?.enabled && CONFIG.partners?.byTool?.[state.activeTool]
            ? `<div class="partner-inline-strip">
                <span><strong>${escapeHtml(CONFIG.partners.byTool[state.activeTool].tag)}:</strong> ${escapeHtml(
                CONFIG.partners.byTool[state.activeTool].text
              )}</span>
                <a class="btn btn-sm btn-secondary" href="${escapeHtml(
                  CONFIG.partners.byTool[state.activeTool].url
                )}" target="_blank" rel="noopener noreferrer sponsored">
                  ${escapeHtml(CONFIG.partners.byTool[state.activeTool].cta)}
                </a>
              </div>`
            : ''
        }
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
    if (state.activeTool === 'sign') bodyHtml = renderSignBody();
    if (state.activeTool === 'page-numbers') bodyHtml = renderPageNumbersBody();
    if (state.activeTool === 'strip-metadata') bodyHtml = renderStripMetadataBody();
    if (state.activeTool === 'img-compress') bodyHtml = renderImgCompressBody();
    if (state.activeTool === 'img-convert') bodyHtml = renderImgConvertBody();
    if (state.activeTool === 'img-exif') bodyHtml = renderImgExifBody();
    if (state.activeTool === 'zip-tool') bodyHtml = renderZipToolBody();
    if (state.activeTool === 'qr-generator') bodyHtml = renderQrGeneratorBody();
    if (state.activeTool === 'data-converter') bodyHtml = renderDataConverterBody();
    if (state.activeTool === 'img-crop') bodyHtml = renderImgCropBody();
    if (state.activeTool === 'hash-checker') bodyHtml = renderHashCheckerBody();
    if (state.activeTool === 'text-tools') bodyHtml = renderTextToolsBody();
    if (state.activeTool === 'img-enhance') bodyHtml = renderImgEnhanceBody();
    if (state.activeTool === 'pdf-to-word') bodyHtml = renderPdfToWordBody();
    if (state.activeTool === 'word-to-pdf') bodyHtml = renderWordToPdfBody();
    if (state.activeTool === 'pdf-to-csv') bodyHtml = renderPdfToCsvBody();
    if (state.activeTool === 'pdf-to-text') bodyHtml = renderPdfToTextBody();
    if (state.activeTool === 'pptx-to-pdf') bodyHtml = renderPptxToPdfBody();
    if (state.activeTool === 'excel-to-pdf') bodyHtml = renderExcelToPdfBody();
    if (state.activeTool === 'html-to-pdf') bodyHtml = renderHtmlToPdfBody();
    if (state.activeTool === 'pdf-to-pptx') bodyHtml = renderPdfToPptxBody();
    if (state.activeTool === 'pdf-to-pdfa') bodyHtml = renderPdfToPdfaBody();
    if (state.activeTool === 'exam-photo') bodyHtml = renderExamPhotoBody();
    if (state.activeTool === 'redact') bodyHtml = renderRedactBody();
    if (state.activeTool === 'invoice-generator') bodyHtml = renderInvoiceBody();
    if (state.activeTool === 'print-collector') bodyHtml = renderPrintCollectorBody();

    const statusHtml = state.error
      ? `<div class="status-box error">${escapeHtml(state.error)}</div>`
      : state.busy
      ? `<div class="status-box">${escapeHtml(state.progressText || 'Processing locally...')}</div>`
      : '';

    const isDedicatedPageHeading = window.INITIAL_TOOL && state.activeTool === window.INITIAL_TOOL;
    const headingTag = isDedicatedPageHeading ? 'h1' : 'h2';
    const headingText = isDedicatedPageHeading ? `${meta.title} — No Upload` : meta.title;

    host.innerHTML = `
      <div class="workspace-card">
        <div class="workspace-header">
          <div class="workspace-title-group">
            <div>
              <${headingTag}>${escapeHtml(headingText)}</${headingTag}>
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
        <div class="thumb-card ${p.selected && !p.deleted ? 'selected' : ''} ${p.deleted ? 'deleted' : ''}" draggable="true" data-page-idx="${idx}">
          <div class="thumb-img-wrap" style="cursor:pointer;" title="Drag to reorder • Click to toggle selection">
            <img src="${p.dataUrl}" alt="Page ${p.pageNumber}" draggable="false" style="transform: rotate(${p.rotation}deg);" />
          </div>
          <div class="thumb-footer">
            <span>Pg ${p.pageNumber}</span>
            <div class="thumb-btns">
              <button type="button" class="mini-btn btn-pg-left" data-page-idx="${idx}" ${idx === 0 ? 'disabled' : ''} title="Move left">‹</button>
              <button type="button" class="mini-btn btn-pg-right" data-page-idx="${idx}" ${
          idx === sd.pages.length - 1 ? 'disabled' : ''
        } title="Move right">›</button>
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
        subtitle: 'Drag & drop thumbnails to reorder pages. Each image becomes one PDF page.',
        accept: TOOLS_META['img-to-pdf'].accept,
        multiple: true,
        buttonText: 'Choose Images'
      });
    }

    const cardsHtml = state.imgFiles
      .map(
        (item, idx) => `
        <div class="thumb-card img-order-card" draggable="true" data-idx="${idx}" title="Drag to reorder">
          <div class="thumb-img-wrap">
            <img src="${item.previewUrl}" alt="${escapeHtml(item.file.name)}" draggable="false" />
          </div>
          <div class="img-card-name" title="${escapeHtml(item.file.name)}">${escapeHtml(item.file.name)}</div>
          <div class="thumb-footer">
            <span>Page ${idx + 1}</span>
            <button type="button" class="mini-btn danger btn-img-rm" data-idx="${idx}" title="Remove image">✕</button>
          </div>
        </div>`
      )
      .join('');

    return `
      ${renderDropzoneHtml({
        id: 'dz-img-pdf-add',
        title: `${state.imgFiles.length} image${state.imgFiles.length === 1 ? '' : 's'} ready`,
        subtitle: 'Drag and drop any image card to reorder pages.',
        accept: TOOLS_META['img-to-pdf'].accept,
        multiple: true,
        compact: true,
        buttonText: '+ Add Images'
      })}
      <div class="tool-layout">
        <div>
          <div class="thumb-grid">${cardsHtml}</div>
          <div style="margin-top:10px; display:flex; justify-content:space-between; align-items:center;">
            <span class="file-sub">Tip: Drag any thumbnail onto another to swap page order.</span>
            <button type="button" class="mini-btn" id="btn-img-clear">Clear All</button>
          </div>
        </div>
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
     7. SIGN PDF UI
     ======================================================================== */
  function renderSignBody() {
    const sg = state.signData;
    if (!sg.file) {
      return renderDropzoneHtml({
        id: 'dz-sign',
        title: 'Drop a PDF to sign locally',
        subtitle: 'Draw, type, or upload a signature and drag it anywhere on the page.',
        accept: TOOLS_META.sign.accept,
        multiple: false,
        buttonText: 'Choose PDF'
      });
    }

    const modeUi =
      sg.mode === 'draw'
        ? `
          <div class="sig-pad-wrap">
            <canvas id="sig-draw-pad" class="sig-pad-canvas" width="380" height="130"></canvas>
          </div>
          <div style="display:flex; gap:8px; margin-bottom:12px;">
            <button type="button" class="mini-btn" id="btn-sig-clear">Clear Pad</button>
            <button type="button" class="mini-btn" id="btn-sig-use-draw">Place on Page</button>
          </div>
        `
        : sg.mode === 'type'
        ? `
          <div class="field-group">
            <label for="sig-typed-input">Type Signature</label>
            <input type="text" id="sig-typed-input" class="input" value="${escapeHtml(sg.typedText)}" maxlength="40" />
          </div>
          <div class="field-group">
            <label for="sig-typed-font">Style</label>
            <select id="sig-typed-font" class="select">
              <option value="Georgia, serif" ${sg.typedFont === 'Georgia, serif' ? 'selected' : ''}>Classic Serif</option>
              <option value="'Brush Script MT', cursive" ${sg.typedFont === "'Brush Script MT', cursive" ? 'selected' : ''}>Handwritten Script</option>
              <option value="Inter, sans-serif" ${sg.typedFont === 'Inter, sans-serif' ? 'selected' : ''}>Clean Sans</option>
            </select>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-sig-use-typed" style="margin-bottom:12px; width:100%;">
            Generate &amp; Place Signature
          </button>
        `
        : `
          <div class="field-group">
            <label for="sig-upload-input">Upload Signature Image (PNG / JPG)</label>
            <input type="file" id="sig-upload-input" class="input" accept="image/png,image/jpeg,image/webp" />
          </div>
        `;

    return `
      <div class="thumb-toolbar">
        <div>
          <strong>${escapeHtml(sg.file.name)}</strong>
          <span class="file-sub"> • ${sg.totalPages} page${sg.totalPages === 1 ? '' : 's'}</span>
        </div>
        <button type="button" class="mini-btn" id="btn-sign-reset">Change File</button>
      </div>

      <div class="tool-layout">
        <div>
          <div class="page-nav-row">
            <button type="button" class="mini-btn" id="btn-sign-prev" ${sg.currentPage <= 1 ? 'disabled' : ''}>← Prev</button>
            <span>Page ${sg.currentPage} of ${sg.totalPages} (drag signature on page)</span>
            <button type="button" class="mini-btn" id="btn-sign-next" ${sg.currentPage >= sg.totalPages ? 'disabled' : ''}>Next →</button>
          </div>
          <div class="preview-stage">
            <div class="preview-page-wrap" id="sign-preview-wrap">
              <canvas id="sign-preview-canvas"></canvas>
              <div id="sign-overlay-box" class="sig-placed-box ${sg.sigDataUrl ? '' : 'hidden'}">
                ${sg.sigDataUrl ? `<img src="${sg.sigDataUrl}" alt="Signature preview" />` : ''}
              </div>
            </div>
          </div>
        </div>

        <div class="controls-panel">
          <h4>Create Signature</h4>
          <div class="sig-tabs">
            <button type="button" class="sig-tab ${sg.mode === 'draw' ? 'active' : ''}" data-sig-mode="draw">Draw</button>
            <button type="button" class="sig-tab ${sg.mode === 'type' ? 'active' : ''}" data-sig-mode="type">Type</button>
            <button type="button" class="sig-tab ${sg.mode === 'upload' ? 'active' : ''}" data-sig-mode="upload">Upload</button>
          </div>

          ${
            sg.mode !== 'upload'
              ? `<div class="field-group">
                  <label for="sig-color">Ink Color</label>
                  <input type="color" id="sig-color" class="input" style="height:36px; padding:3px;" value="${escapeHtml(sg.color)}" />
                </div>`
              : ''
          }

          ${modeUi}

          <div class="field-group">
            <label for="sig-width">Signature Size</label>
            <div class="range-row">
              <input type="range" id="sig-width" min="0.12" max="0.55" step="0.02" value="${sg.widthPct}" />
              <span class="range-val" id="sig-width-val">${Math.round(sg.widthPct * 100)}%</span>
            </div>
          </div>

          <div class="field-group" style="display:flex; align-items:center; gap:8px;">
            <input type="checkbox" id="sig-all-pages" ${sg.applyAllPages ? 'checked' : ''} />
            <label for="sig-all-pages" style="margin:0;">Stamp on all ${sg.totalPages} pages</label>
          </div>

          <button type="button" class="btn btn-primary" style="width:100%;" id="btn-run-sign" ${
            !sg.sigBytes || state.busy ? 'disabled' : ''
          }>
            Sign &amp; Download PDF
          </button>
        </div>
      </div>
    `;
  }

  /* ========================================================================
     8. ADD PAGE NUMBERS UI
     ======================================================================== */
  function renderPageNumbersBody() {
    const pn = state.pageNumbersData;
    if (!pn.file) {
      return renderDropzoneHtml({
        id: 'dz-pn',
        title: 'Drop a PDF to add page numbers',
        subtitle: 'Customize format, corner placement, and starting page.',
        accept: TOOLS_META['page-numbers'].accept,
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
              <div class="file-name">${escapeHtml(pn.file.name)}</div>
              <div class="file-sub">${escapeHtml(window.PdfTools.formatBytes(pn.file.size))} • ${pn.pageCount} pages</div>
            </div>
          </div>
          <button type="button" class="mini-btn" id="btn-pn-reset">Change File</button>
        </div>
      </div>

      <div class="controls-panel">
        <h4>Numbering Options</h4>
        <div class="tool-layout">
          <div>
            <div class="field-group">
              <label for="pn-format">Format</label>
              <select id="pn-format" class="select">
                <option value="slash" ${pn.format === 'slash' ? 'selected' : ''}>1 / ${pn.pageCount || 'N'}</option>
                <option value="page_of" ${pn.format === 'page_of' ? 'selected' : ''}>Page 1 of ${pn.pageCount || 'N'}</option>
                <option value="number" ${pn.format === 'number' ? 'selected' : ''}>1, 2, 3...</option>
              </select>
            </div>
            <div class="field-group">
              <label for="pn-position">Position</label>
              <select id="pn-position" class="select">
                <option value="bottom-center" ${pn.position === 'bottom-center' ? 'selected' : ''}>Bottom Center</option>
                <option value="bottom-right" ${pn.position === 'bottom-right' ? 'selected' : ''}>Bottom Right</option>
                <option value="bottom-left" ${pn.position === 'bottom-left' ? 'selected' : ''}>Bottom Left</option>
                <option value="top-right" ${pn.position === 'top-right' ? 'selected' : ''}>Top Right</option>
                <option value="top-center" ${pn.position === 'top-center' ? 'selected' : ''}>Top Center</option>
              </select>
            </div>
          </div>
          <div>
            <div class="field-group">
              <label for="pn-start">Start Numbering From Page</label>
              <input type="number" id="pn-start" class="input" min="1" max="${Math.max(1, pn.pageCount)}" value="${pn.startPage}" />
            </div>
            <div class="field-group">
              <label for="pn-size">Font Size (pt)</label>
              <input type="number" id="pn-size" class="input" min="8" max="24" value="${pn.fontSize}" />
            </div>
          </div>
        </div>
        <button type="button" class="btn btn-primary btn-lg" id="btn-run-pn" ${state.busy ? 'disabled' : ''}>
          Add Page Numbers &amp; Download
        </button>
      </div>
    `;
  }

  /* ========================================================================
     9. STRIP PDF METADATA UI
     ======================================================================== */
  function renderStripMetadataBody() {
    const md = state.metadataData;
    if (!md.file) {
      return renderDropzoneHtml({
        id: 'dz-meta',
        title: 'Drop a PDF to inspect & strip hidden metadata',
        subtitle: 'Removes author name, software tags, keywords, and XMP metadata.',
        accept: TOOLS_META['strip-metadata'].accept,
        multiple: false,
        buttonText: 'Choose PDF'
      });
    }

    const rowsHtml = Object.entries(md.fields || {})
      .map(
        ([k, v]) => `
        <tr>
          <th>${escapeHtml(k)}</th>
          <td>${v ? escapeHtml(v) : '<span class="file-sub">(Empty)</span>'}</td>
        </tr>`
      )
      .join('');

    return `
      <div class="file-list">
        <div class="file-row">
          <div class="file-meta">
            <span class="file-index">PDF</span>
            <div style="min-width:0;">
              <div class="file-name">${escapeHtml(md.file.name)}</div>
              <div class="file-sub">${escapeHtml(window.PdfTools.formatBytes(md.file.size))} • ${md.pageCount} pages</div>
            </div>
          </div>
          <button type="button" class="mini-btn" id="btn-meta-reset">Change File</button>
        </div>
      </div>

      <div class="controls-panel">
        <h4>Detected Document Metadata</h4>
        <table class="meta-table">
          <tbody>${rowsHtml}</tbody>
        </table>
        <button type="button" class="btn btn-primary btn-lg" id="btn-run-meta" ${state.busy ? 'disabled' : ''}>
          Wipe Metadata &amp; Download Clean PDF
        </button>
      </div>
    `;
  }

  async function paintSignCanvas() {
    const sg = state.signData;
    const canvas = document.getElementById('sign-preview-canvas');
    if (!canvas || !sg.previewInfo) return;
    const { page, viewport } = sg.previewInfo;
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d');
    await page.render({ canvasContext: ctx, viewport }).promise;
    updateSignatureOverlayPosition();
  }

  function updateSignatureOverlayPosition() {
    const box = document.getElementById('sign-overlay-box');
    const sg = state.signData;
    if (!box) return;
    if (!sg.sigDataUrl) {
      box.classList.add('hidden');
      return;
    }
    box.classList.remove('hidden');
    box.style.width = `${sg.widthPct * 100}%`;
    box.style.left = `${sg.xPct * 100}%`;
    box.style.top = `${sg.yPct * 100}%`;
  }

  async function canvasToTrimmedPng(sourceCanvas) {
    const w = sourceCanvas.width;
    const h = sourceCanvas.height;
    const ctx = sourceCanvas.getContext('2d');
    const imgData = ctx.getImageData(0, 0, w, h).data;
    let minX = w, minY = h, maxX = -1, maxY = -1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (imgData[(y * w + x) * 4 + 3] > 8) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < minX || maxY < minY) return null;
    const pad = 8;
    const cw = Math.min(w, maxX - minX + 1 + pad * 2);
    const ch = Math.min(h, maxY - minY + 1 + pad * 2);
    const sx = Math.max(0, minX - pad);
    const sy = Math.max(0, minY - pad);
    const out = document.createElement('canvas');
    out.width = cw;
    out.height = ch;
    out.getContext('2d').drawImage(sourceCanvas, sx, sy, cw, ch, 0, 0, cw, ch);
    const blob = await new Promise((r) => out.toBlob(r, 'image/png'));
    return {
      dataUrl: out.toDataURL('image/png'),
      bytes: new Uint8Array(await blob.arrayBuffer())
    };
  }

  async function generateTypedSignature(text, fontFamily, color) {
    const clean = (text || '').trim();
    if (!clean) return null;
    const canvas = document.createElement('canvas');
    canvas.width = 560;
    canvas.height = 150;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = color || '#0f172a';
    ctx.font = `italic 64px ${fontFamily || 'Georgia, serif'}`;
    ctx.textBaseline = 'middle';
    ctx.fillText(clean, 24, 78);
    return await canvasToTrimmedPng(canvas);
  }

  /* ========================================================================
     10. IMAGE COMPRESSOR (TARGET KB) UI
     ======================================================================== */
  function renderImgCompressBody() {
    const ic = state.imgCompressData;
    if (!ic.file) {
      return renderDropzoneHtml({
        id: 'dz-img-compress',
        title: 'Drop a photo or image to compress under target KB',
        subtitle: 'Ideal for exam forms, job applications, and web uploads.',
        accept: TOOLS_META['img-compress'].accept,
        multiple: false,
        buttonText: 'Choose Image'
      });
    }

    const presets = [50, 100, 200, 500];
    return `
      <div class="file-list">
        <div class="file-row">
          <div class="file-meta">
            <span class="file-index">IMG</span>
            <div style="min-width:0;">
              <div class="file-name">${escapeHtml(ic.file.name)}</div>
              <div class="file-sub">Original size: ${escapeHtml(window.PdfTools.formatBytes(ic.file.size))}</div>
            </div>
          </div>
          <button type="button" class="mini-btn" id="btn-ic-reset">Change Image</button>
        </div>
      </div>

      <div class="controls-panel">
        <h4>Target File Size</h4>
        <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:12px;">
          ${presets
            .map(
              (kb) =>
                `<button type="button" class="mini-btn btn-ic-preset ${Number(ic.targetKb) === kb ? 'selected' : ''}" data-kb="${kb}" style="${
                  Number(ic.targetKb) === kb ? 'border-color:var(--primary); color:var(--primary); background:var(--primary-soft);' : ''
                }">≤ ${kb} KB</button>`
            )
            .join('')}
        </div>
        <div class="tool-layout">
          <div class="field-group">
            <label for="ic-target-kb">Custom Target (KB)</label>
            <input type="number" id="ic-target-kb" class="input" min="5" max="10000" value="${ic.targetKb}" />
          </div>
          <div class="field-group">
            <label for="ic-format">Output Format</label>
            <select id="ic-format" class="select">
              <option value="image/jpeg" ${ic.format === 'image/jpeg' ? 'selected' : ''}>JPG (Universal compatibility)</option>
              <option value="image/webp" ${ic.format === 'image/webp' ? 'selected' : ''}>WebP (Smallest modern web size)</option>
            </select>
          </div>
        </div>
        <button type="button" class="btn btn-primary btn-lg" id="btn-run-ic" ${state.busy ? 'disabled' : ''}>
          Compress to ≤ ${ic.targetKb} KB
        </button>
      </div>
    `;
  }

  /* ========================================================================
     11. CONVERT & RESIZE IMAGES UI
     ======================================================================== */
  function renderImgConvertBody() {
    const cv = state.imgConvertData;
    if (cv.files.length === 0) {
      return renderDropzoneHtml({
        id: 'dz-img-convert',
        title: 'Drop PNG, JPG, or WebP images to convert or resize',
        subtitle: 'Single images download directly; multiple images bundle into a ZIP.',
        accept: TOOLS_META['img-convert'].accept,
        multiple: true,
        buttonText: 'Choose Images'
      });
    }

    const listHtml = cv.files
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
          <button type="button" class="mini-btn danger btn-cv-rm" data-idx="${idx}">✕</button>
        </div>`
      )
      .join('');

    return `
      ${renderDropzoneHtml({
        id: 'dz-img-convert-add',
        title: `${cv.files.length} image${cv.files.length === 1 ? '' : 's'} queued`,
        subtitle: 'Choose output format and resize options.',
        accept: TOOLS_META['img-convert'].accept,
        multiple: true,
        compact: true,
        buttonText: '+ Add Images'
      })}
      <div class="tool-layout">
        <div class="file-list" style="margin-bottom:0;">${listHtml}</div>
        <div class="controls-panel">
          <h4>Convert &amp; Resize Settings</h4>
          <div class="field-group">
            <label for="cv-format">Output Format</label>
            <select id="cv-format" class="select">
              <option value="image/webp" ${cv.format === 'image/webp' ? 'selected' : ''}>WebP (Modern / Smallest)</option>
              <option value="image/jpeg" ${cv.format === 'image/jpeg' ? 'selected' : ''}>JPG (Standard Photo)</option>
              <option value="image/png" ${cv.format === 'image/png' ? 'selected' : ''}>PNG (Lossless / Transparency)</option>
            </select>
          </div>
          <div class="field-group">
            <label for="cv-resize-mode">Resize Mode</label>
            <select id="cv-resize-mode" class="select">
              <option value="original" ${cv.resizeMode === 'original' ? 'selected' : ''}>Keep Original Dimensions</option>
              <option value="percent" ${cv.resizeMode === 'percent' ? 'selected' : ''}>Scale by Percentage (%)</option>
              <option value="width" ${cv.resizeMode === 'width' ? 'selected' : ''}>Set Target Width (px)</option>
            </select>
          </div>
          ${
            cv.resizeMode === 'percent'
              ? `<div class="field-group">
                  <label for="cv-percent">Scale (%)</label>
                  <input type="number" id="cv-percent" class="input" min="5" max="200" value="${cv.percent}" />
                </div>`
              : cv.resizeMode === 'width'
              ? `<div class="field-group">
                  <label for="cv-width">Target Width (px, aspect ratio locked)</label>
                  <input type="number" id="cv-width" class="input" min="16" max="8000" value="${cv.targetWidth}" />
                </div>`
              : ''
          }
          <div class="field-group">
            <label for="cv-quality">Quality (${Math.round(cv.quality * 100)}%)</label>
            <input type="range" id="cv-quality" min="0.2" max="1" step="0.05" value="${cv.quality}" style="width:100%;" />
          </div>
          <button type="button" class="btn btn-primary" style="width:100%;" id="btn-run-cv" ${state.busy ? 'disabled' : ''}>
            Convert ${cv.files.length} Image${cv.files.length === 1 ? '' : 's'}
          </button>
        </div>
      </div>
    `;
  }

  /* ========================================================================
     12. REMOVE PHOTO EXIF / GPS UI
     ======================================================================== */
  function renderImgExifBody() {
    const ex = state.imgExifData;
    if (!ex.file) {
      return renderDropzoneHtml({
        id: 'dz-img-exif',
        title: 'Drop a photo to inspect & remove EXIF / GPS data',
        subtitle: 'Wipes hidden camera model, date taken, and GPS location locally.',
        accept: TOOLS_META['img-exif'].accept,
        multiple: false,
        buttonText: 'Choose Photo'
      });
    }

    const rowsHtml = Object.entries(ex.info?.fields || {})
      .map(
        ([k, v]) => `
        <tr>
          <th>${escapeHtml(k)}</th>
          <td>${escapeHtml(v)}</td>
        </tr>`
      )
      .join('');

    return `
      <div class="file-list">
        <div class="file-row">
          <div class="file-meta">
            <span class="file-index">IMG</span>
            <div style="min-width:0;">
              <div class="file-name">${escapeHtml(ex.file.name)}</div>
              <div class="file-sub">${escapeHtml(window.PdfTools.formatBytes(ex.file.size))}</div>
            </div>
          </div>
          <button type="button" class="mini-btn" id="btn-exif-reset">Change Photo</button>
        </div>
      </div>

      <div class="controls-panel">
        <h4>${ex.info?.hasMetadata ? 'Detected Hidden EXIF / Metadata' : 'Image Inspection (No EXIF / GPS Detected)'}</h4>
        <table class="meta-table">
          <tbody>${rowsHtml}</tbody>
        </table>
        <button type="button" class="btn btn-primary btn-lg" id="btn-run-exif" ${state.busy ? 'disabled' : ''}>
          Strip All Metadata &amp; Download Clean Photo
        </button>
      </div>
    `;
  }

  /* ========================================================================
     13. ZIP CREATOR & EXTRACTOR UI
     ======================================================================== */
  function renderZipToolBody() {
    const zd = state.zipData;
    const tabsHtml = `
      <div class="sig-tabs" style="grid-template-columns: repeat(2, 1fr); max-width: 340px; margin-bottom: 18px;">
        <button type="button" class="sig-tab ${zd.mode === 'create' ? 'active' : ''}" data-zip-mode="create">Create ZIP</button>
        <button type="button" class="sig-tab ${zd.mode === 'extract' ? 'active' : ''}" data-zip-mode="extract">Inspect / Extract ZIP</button>
      </div>
    `;

    if (zd.mode === 'create') {
      if (zd.createFiles.length === 0) {
        return `${tabsHtml}${renderDropzoneHtml({
          id: 'dz-zip-create',
          title: 'Drop any files here to pack into a .zip',
          subtitle: 'Documents, images, folders of files—compressed in your browser.',
          accept: '*/*',
          multiple: true,
          buttonText: 'Choose Files'
        })}`;
      }

      const listHtml = zd.createFiles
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
            <button type="button" class="mini-btn danger btn-zip-rm" data-idx="${idx}">✕</button>
          </div>`
        )
        .join('');

      return `
        ${tabsHtml}
        ${renderDropzoneHtml({
          id: 'dz-zip-create-add',
          title: `${zd.createFiles.length} file${zd.createFiles.length === 1 ? '' : 's'} queued`,
          subtitle: 'Add more files or set your archive name.',
          accept: '*/*',
          multiple: true,
          compact: true,
          buttonText: '+ Add Files'
        })}
        <div class="tool-layout">
          <div class="file-list" style="margin-bottom:0;">${listHtml}</div>
          <div class="controls-panel">
            <h4>ZIP Archive Options</h4>
            <div class="field-group">
              <label for="zip-archive-name">Archive Name</label>
              <input type="text" id="zip-archive-name" class="input" value="${escapeHtml(zd.archiveName)}" />
            </div>
            <button type="button" class="btn btn-primary" style="width:100%;" id="btn-run-zip-create" ${state.busy ? 'disabled' : ''}>
              Create &amp; Download ZIP
            </button>
          </div>
        </div>
      `;
    }

    if (!zd.extractFile) {
      return `${tabsHtml}${renderDropzoneHtml({
        id: 'dz-zip-extract',
        title: 'Drop a .zip archive to inspect & extract files',
        subtitle: 'View every file inside and save only what you need.',
        accept: '.zip,application/zip,application/x-zip-compressed',
        multiple: false,
        buttonText: 'Choose ZIP File'
      })}`;
    }

    const entriesHtml =
      zd.entries.length === 0
        ? `<p class="file-sub">No files found inside this ZIP archive.</p>`
        : zd.entries
            .map(
              (item, idx) => `
              <div class="file-row">
                <div class="file-meta">
                  <span class="file-index">${idx + 1}</span>
                  <div style="min-width:0;">
                    <div class="file-name">${escapeHtml(item.name)}</div>
                    <div class="file-sub">${
                item.uncompressedSize != null ? escapeHtml(window.PdfTools.formatBytes(item.uncompressedSize)) : 'Ready'
              }${item.date ? ` • ${escapeHtml(item.date)}` : ''}</div>
                  </div>
                </div>
                <button type="button" class="mini-btn btn-zip-extract-item" data-idx="${idx}">Extract</button>
              </div>`
            )
            .join('');

    return `
      ${tabsHtml}
      <div class="thumb-toolbar">
        <div>
          <strong>${escapeHtml(zd.extractFile.name)}</strong>
          <span class="file-sub"> • ${zd.entries.length} file${zd.entries.length === 1 ? '' : 's'}</span>
        </div>
        <button type="button" class="mini-btn" id="btn-zip-extract-reset">Change ZIP</button>
      </div>
      <div class="file-list" style="max-height:380px; overflow-y:auto;">${entriesHtml}</div>
    `;
  }

  /* ========================================================================
     14. OFFLINE QR CODE GENERATOR UI
     ======================================================================== */
  function renderQrGeneratorBody() {
    const q = state.qrData;
    const inputPanel =
      q.mode === 'wifi'
        ? `
          <div class="field-group">
            <label for="qr-wifi-ssid">Wi-Fi Network Name (SSID)</label>
            <input type="text" id="qr-wifi-ssid" class="input" placeholder="e.g. Home_WiFi" value="${escapeHtml(q.wifiSsid)}" />
          </div>
          <div class="field-group">
            <label for="qr-wifi-pass">Password</label>
            <input type="text" id="qr-wifi-pass" class="input" placeholder="Network password" value="${escapeHtml(q.wifiPass)}" />
          </div>
          <div class="field-group">
            <label for="qr-wifi-sec">Security Type</label>
            <select id="qr-wifi-sec" class="select">
              <option value="WPA" ${q.wifiSec === 'WPA' ? 'selected' : ''}>WPA / WPA2 / WPA3</option>
              <option value="WEP" ${q.wifiSec === 'WEP' ? 'selected' : ''}>WEP</option>
              <option value="nopass" ${q.wifiSec === 'nopass' ? 'selected' : ''}>Open (No Password)</option>
            </select>
          </div>
        `
        : `
          <div class="field-group">
            <label for="qr-text-input">URL or Text</label>
            <textarea id="qr-text-input" class="code-textarea" style="min-height:110px;" placeholder="https://example.com">${escapeHtml(
              q.text
            )}</textarea>
          </div>
        `;

    return `
      <div class="tool-layout">
        <div class="controls-panel">
          <h4>QR Content &amp; Style</h4>
          <div class="sig-tabs" style="grid-template-columns: repeat(2, 1fr);">
            <button type="button" class="sig-tab ${q.mode === 'text' ? 'active' : ''}" data-qr-mode="text">Link / Text</button>
            <button type="button" class="sig-tab ${q.mode === 'wifi' ? 'active' : ''}" data-qr-mode="wifi">Wi-Fi Login</button>
          </div>
          ${inputPanel}
          <div class="tool-layout" style="gap:12px;">
            <div class="field-group">
              <label for="qr-fg">QR Color</label>
              <input type="color" id="qr-fg" class="input" style="height:38px; padding:3px;" value="${escapeHtml(q.fgColor)}" />
            </div>
            <div class="field-group">
              <label for="qr-bg">Background</label>
              <input type="color" id="qr-bg" class="input" style="height:38px; padding:3px;" value="${escapeHtml(q.bgColor)}" />
            </div>
          </div>
          <div class="field-group">
            <label for="qr-ecl">Error Correction</label>
            <select id="qr-ecl" class="select">
              <option value="L" ${q.ecl === 'L' ? 'selected' : ''}>Low (7%)</option>
              <option value="M" ${q.ecl === 'M' ? 'selected' : ''}>Medium (15% - Recommended)</option>
              <option value="Q" ${q.ecl === 'Q' ? 'selected' : ''}>Quartile (25%)</option>
              <option value="H" ${q.ecl === 'H' ? 'selected' : ''}>High (30%)</option>
            </select>
          </div>
        </div>

        <div class="qr-preview-box">
          <div id="qr-preview-target"></div>
          <div style="display:flex; gap:10px; flex-wrap:wrap; justify-content:center;">
            <button type="button" class="btn btn-primary" id="btn-qr-dl-png">Download PNG</button>
            <button type="button" class="btn btn-secondary" id="btn-qr-dl-svg">Download SVG</button>
          </div>
        </div>
      </div>
    `;
  }

  function updateQrPreview() {
    const target = document.getElementById('qr-preview-target');
    if (!target) return;
    const q = state.qrData;
    const payload =
      q.mode === 'wifi'
        ? window.UtilityTools.buildWifiPayload({ ssid: q.wifiSsid, password: q.wifiPass, security: q.wifiSec })
        : q.text;

    if (!payload || !payload.trim() || (q.mode === 'wifi' && !q.wifiSsid.trim())) {
      target.innerHTML = `<span class="file-sub">Enter content on the left to generate a live QR code.</span>`;
      return;
    }
    try {
      const out = window.UtilityTools.generateQrOutputs(payload, {
        fgColor: q.fgColor,
        bgColor: q.bgColor,
        ecl: q.ecl,
        size: 512
      });
      target.innerHTML = '';
      target.appendChild(out.canvas);
    } catch (err) {
      target.innerHTML = `<span class="file-sub">${escapeHtml(err.message)}</span>`;
    }
  }

  /* ========================================================================
     15. CSV <-> JSON & MARKDOWN -> PDF UI
     ======================================================================== */
  function renderDataConverterBody() {
    const dc = state.dataConv;
    const tabsHtml = `
      <div class="sig-tabs" style="max-width:480px; margin-bottom:16px;">
        <button type="button" class="sig-tab ${dc.mode === 'csv-to-json' ? 'active' : ''}" data-dc-mode="csv-to-json">CSV → JSON</button>
        <button type="button" class="sig-tab ${dc.mode === 'json-to-csv' ? 'active' : ''}" data-dc-mode="json-to-csv">JSON → CSV</button>
        <button type="button" class="sig-tab ${dc.mode === 'md-to-pdf' ? 'active' : ''}" data-dc-mode="md-to-pdf">Markdown → PDF</button>
      </div>
    `;

    const label =
      dc.mode === 'csv-to-json'
        ? 'Paste CSV (or load a .csv file)'
        : dc.mode === 'json-to-csv'
        ? 'Paste JSON array of objects (or load a .json file)'
        : 'Write or paste Markdown';

    if (dc.mode === 'md-to-pdf') {
      return `
        ${tabsHtml}
        <div class="tool-layout">
          <div>
            <div class="thumb-toolbar">
              <label for="dc-input" style="font-weight:600; font-size:0.9rem;">${label}</label>
              <div style="display:flex; gap:8px;">
                <button type="button" class="mini-btn" id="btn-dc-sample">Load Sample</button>
                <label class="mini-btn" style="cursor:pointer;">Load File<input type="file" id="dc-file-input" class="hidden" accept=".md,.txt" /></label>
              </div>
            </div>
            <textarea id="dc-input" class="code-textarea">${escapeHtml(dc.inputText)}</textarea>
          </div>
          <div class="controls-panel">
            <h4>PDF Export Settings</h4>
            <div class="field-group">
              <label for="dc-md-title">Output Filename</label>
              <input type="text" id="dc-md-title" class="input" value="${escapeHtml(dc.mdTitle)}" />
            </div>
            <p class="file-sub" style="margin-bottom:14px;">Supports headings (#, ##, ###), bullets (-), quotes (>), code blocks (\`\`\`), and dividers (---).</p>
            <button type="button" class="btn btn-primary" style="width:100%;" id="btn-run-dc-md" ${state.busy ? 'disabled' : ''}>
              Convert Markdown to PDF
            </button>
          </div>
        </div>
      `;
    }

    return `
      ${tabsHtml}
      <div class="tool-layout" style="grid-template-columns: 1fr 1fr;">
        <div>
          <div class="thumb-toolbar">
            <label for="dc-input" style="font-weight:600; font-size:0.9rem;">${label}</label>
            <div style="display:flex; gap:8px;">
              <button type="button" class="mini-btn" id="btn-dc-sample">Sample</button>
              <label class="mini-btn" style="cursor:pointer;">Load File<input type="file" id="dc-file-input" class="hidden" accept=".csv,.json,.txt" /></label>
            </div>
          </div>
          <textarea id="dc-input" class="code-textarea">${escapeHtml(dc.inputText)}</textarea>
          <div class="action-bar">
            <button type="button" class="btn btn-primary" id="btn-run-dc-convert">
              Convert ${dc.mode === 'csv-to-json' ? 'to JSON' : 'to CSV'}
            </button>
          </div>
        </div>

        <div>
          <div class="thumb-toolbar">
            <span style="font-weight:600; font-size:0.9rem;">Output</span>
            <div style="display:flex; gap:8px;">
              <button type="button" class="mini-btn" id="btn-dc-copy" ${!dc.outputText ? 'disabled' : ''}>Copy</button>
              <button type="button" class="mini-btn" id="btn-dc-dl" ${!dc.outputText ? 'disabled' : ''}>Download</button>
            </div>
          </div>
          <textarea id="dc-output" class="code-textarea" readonly placeholder="Converted result will appear here...">${escapeHtml(
            dc.outputText
          )}</textarea>
        </div>
      </div>
    `;
  }

  /* ========================================================================
     16. PASSPORT & PHOTO CROPPER UI
     ======================================================================== */
  function getCropAspectAndOutput(preset) {
    if (preset === 'passport') return { ratio: 35 / 45, outWidth: 413, outHeight: 531 };
    if (preset === 'us-passport') return { ratio: 1, outWidth: 600, outHeight: 600 };
    if (preset === '1:1') return { ratio: 1, outWidth: 0, outHeight: 0 };
    if (preset === '16:9') return { ratio: 16 / 9, outWidth: 0, outHeight: 0 };
    return { ratio: 0, outWidth: 0, outHeight: 0 };
  }

  function applyCropPresetToBox(preset) {
    const ic = state.imgCropData;
    const cfg = getCropAspectAndOutput(preset);
    ic.preset = preset;
    ic.outWidth = cfg.outWidth;
    ic.outHeight = cfg.outHeight;

    if (!ic.imgEl || cfg.ratio === 0) {
      ic.cropX = 0.1;
      ic.cropY = 0.1;
      ic.cropW = 0.8;
      ic.cropH = 0.8;
      return;
    }

    const swap = ic.rotateDeg === 90 || ic.rotateDeg === 270;
    const imgW = swap ? ic.imgEl.naturalHeight : ic.imgEl.naturalWidth;
    const imgH = swap ? ic.imgEl.naturalWidth : ic.imgEl.naturalHeight;
    const imgRatio = imgW / imgH;

    // cropW / cropH * imgRatio = targetRatio => cropH = cropW * imgRatio / targetRatio
    let cw = 0.72;
    let ch = (cw * imgRatio) / cfg.ratio;
    if (ch > 0.88) {
      ch = 0.88;
      cw = (ch * cfg.ratio) / imgRatio;
    }
    ic.cropW = Math.min(0.95, Math.max(0.12, cw));
    ic.cropH = Math.min(0.95, Math.max(0.12, ch));
    ic.cropX = (1 - ic.cropW) / 2;
    ic.cropY = (1 - ic.cropH) / 2;
  }

  function renderImgCropBody() {
    const ic = state.imgCropData;
    if (!ic.file) {
      return renderDropzoneHtml({
        id: 'dz-img-crop',
        title: 'Drop a photo to crop, rotate, or make a Passport photo',
        subtitle: 'Drag the crop frame directly on your image. 100% private.',
        accept: TOOLS_META['img-crop'].accept,
        multiple: false,
        buttonText: 'Choose Photo'
      });
    }

    return `
      <div class="thumb-toolbar">
        <div>
          <strong>${escapeHtml(ic.file.name)}</strong>
          <span class="file-sub"> • Drag the crop box on the photo</span>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" class="mini-btn" id="btn-crop-rot">↻ Rotate 90°</button>
          <button type="button" class="mini-btn" id="btn-crop-flip">⇄ Flip</button>
          <button type="button" class="mini-btn" id="btn-crop-reset">Change Photo</button>
        </div>
      </div>

      <div class="tool-layout">
        <div class="preview-stage">
          <div class="crop-stage-wrap" id="crop-stage-wrap">
            <canvas id="crop-preview-canvas"></canvas>
            <div class="crop-box-overlay" id="crop-box-overlay"></div>
          </div>
        </div>

        <div class="controls-panel">
          <h4>Crop &amp; Aspect Ratio</h4>
          <div class="field-group">
            <label for="crop-preset">Preset Ratio</label>
            <select id="crop-preset" class="select">
              <option value="passport" ${ic.preset === 'passport' ? 'selected' : ''}>Passport (35×45 mm • 413×531 px)</option>
              <option value="us-passport" ${ic.preset === 'us-passport' ? 'selected' : ''}>US / India Square ID (2×2 in • 600×600 px)</option>
              <option value="1:1" ${ic.preset === '1:1' ? 'selected' : ''}>1:1 Square</option>
              <option value="16:9" ${ic.preset === '16:9' ? 'selected' : ''}>16:9 Widescreen</option>
              <option value="free" ${ic.preset === 'free' ? 'selected' : ''}>Custom / Freeform</option>
            </select>
          </div>
          <div class="field-group">
            <label for="crop-scale">Crop Frame Size</label>
            <div class="range-row">
              <input type="range" id="crop-scale" min="0.2" max="1.0" step="0.02" value="${ic.cropW}" />
              <span class="range-val" id="crop-scale-val">${Math.round(ic.cropW * 100)}%</span>
            </div>
          </div>
          ${
            ic.preset === 'free'
              ? `<div class="field-group">
                  <label for="crop-height-scale">Crop Height</label>
                  <div class="range-row">
                    <input type="range" id="crop-height-scale" min="0.2" max="1.0" step="0.02" value="${ic.cropH}" />
                    <span class="range-val" id="crop-height-val">${Math.round(ic.cropH * 100)}%</span>
                  </div>
                </div>`
              : ''
          }
          <div class="field-group">
            <label for="crop-format">Output Format</label>
            <select id="crop-format" class="select">
              <option value="image/jpeg" ${ic.format === 'image/jpeg' ? 'selected' : ''}>JPG</option>
              <option value="image/png" ${ic.format === 'image/png' ? 'selected' : ''}>PNG</option>
              <option value="image/webp" ${ic.format === 'image/webp' ? 'selected' : ''}>WebP</option>
            </select>
          </div>
          <button type="button" class="btn btn-primary" style="width:100%;" id="btn-run-crop" ${state.busy ? 'disabled' : ''}>
            Crop &amp; Download Photo
          </button>
        </div>
      </div>
    `;
  }

  function updateCropBoxOverlay() {
    const box = document.getElementById('crop-box-overlay');
    const ic = state.imgCropData;
    if (!box) return;
    box.style.left = `${ic.cropX * 100}%`;
    box.style.top = `${ic.cropY * 100}%`;
    box.style.width = `${ic.cropW * 100}%`;
    box.style.height = `${ic.cropH * 100}%`;
  }

  function paintCropCanvas() {
    const ic = state.imgCropData;
    const canvas = document.getElementById('crop-preview-canvas');
    if (!canvas || !ic.imgEl) return;
    const img = ic.imgEl;
    const swap = ic.rotateDeg === 90 || ic.rotateDeg === 270;
    const orientedW = swap ? img.naturalHeight : img.naturalWidth;
    const orientedH = swap ? img.naturalWidth : img.naturalHeight;
    const scale = Math.min(1, 460 / orientedW, 380 / orientedH);
    canvas.width = Math.max(1, Math.round(orientedW * scale));
    canvas.height = Math.max(1, Math.round(orientedH * scale));
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((ic.rotateDeg * Math.PI) / 180);
    if (ic.flipH) ctx.scale(-1, 1);
    ctx.drawImage(img, (-img.naturalWidth * scale) / 2, (-img.naturalHeight * scale) / 2, img.naturalWidth * scale, img.naturalHeight * scale);
    ctx.restore();
    updateCropBoxOverlay();
  }

  /* ========================================================================
     17. SHA-256 FILE CHECKER UI
     ======================================================================== */
  function renderHashCheckerBody() {
    const hd = state.hashData;
    if (!hd.file) {
      return renderDropzoneHtml({
        id: 'dz-hash',
        title: 'Drop any file to compute SHA-256 / SHA-512 checksums',
        subtitle: 'Verify downloaded software or confirm two files are identical locally.',
        accept: '*/*',
        multiple: false,
        buttonText: 'Choose File'
      });
    }

    const rowsHtml = Object.entries(hd.hashes || {})
      .map(
        ([alg, hex]) => `
        <tr>
          <th>${escapeHtml(alg)}</th>
          <td>
            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
              <span style="word-break:break-all;">${escapeHtml(hex)}</span>
              <button type="button" class="mini-btn btn-copy-hash" data-hash="${escapeHtml(hex)}">Copy</button>
            </div>
          </td>
        </tr>`
      )
      .join('');

    const expectedClean = (hd.expected || '').trim().toLowerCase();
    let verifyHtml = '';
    if (expectedClean && hd.hashes) {
      const matchedAlg = Object.entries(hd.hashes).find(([, v]) => v.toLowerCase() === expectedClean)?.[0];
      verifyHtml = matchedAlg
        ? `<div class="hash-verify-box match">✓ Verified Match! Matches ${escapeHtml(matchedAlg)} checksum.</div>`
        : `<div class="hash-verify-box mismatch">✕ Mismatch: Does not match SHA-256, SHA-512, SHA-384, or SHA-1.</div>`;
    }

    return `
      <div class="file-list">
        <div class="file-row">
          <div class="file-meta">
            <span class="file-index">SHA</span>
            <div style="min-width:0;">
              <div class="file-name">${escapeHtml(hd.file.name)}</div>
              <div class="file-sub">${escapeHtml(window.PdfTools.formatBytes(hd.file.size))}</div>
            </div>
          </div>
          <button type="button" class="mini-btn" id="btn-hash-reset">Check Another File</button>
        </div>
      </div>

      <div class="controls-panel">
        <h4>Computed Checksums (Web Crypto API)</h4>
        <table class="meta-table">
          <tbody>${rowsHtml}</tbody>
        </table>
        <div class="field-group" style="margin-bottom:0;">
          <label for="hash-expected-input">Compare Against Expected Checksum (optional)</label>
          <input type="text" id="hash-expected-input" class="input" placeholder="Paste SHA-256 or SHA-512 hash here to verify..." value="${escapeHtml(
            hd.expected
          )}" />
        </div>
        <div id="hash-verify-slot">${verifyHtml}</div>
      </div>
    `;
  }

  /* ========================================================================
     18. TEXT DIFF, WORD COUNTER & BASE64 UI
     ======================================================================== */
  function renderTextToolsBody() {
    const tt = state.textToolData;
    const tabsHtml = `
      <div class="sig-tabs" style="max-width:480px; margin-bottom:16px;">
        <button type="button" class="sig-tab ${tt.mode === 'diff' ? 'active' : ''}" data-tt-mode="diff">Text Diff</button>
        <button type="button" class="sig-tab ${tt.mode === 'counter' ? 'active' : ''}" data-tt-mode="counter">Word Counter &amp; Case</button>
        <button type="button" class="sig-tab ${tt.mode === 'base64' ? 'active' : ''}" data-tt-mode="base64">Base64 Encode/Decode</button>
      </div>
    `;

    if (tt.mode === 'diff') {
      const diffs = tt.diffResult || window.UtilityTools.computeLineDiff(tt.diffA, tt.diffB);
      const changedCount = diffs.filter((d) => d.status !== 'same').length;
      const rowsHtml = diffs
        .map(
          (d) => `
          <div class="diff-row ${d.status}">
            <div class="diff-cell diff-ln">${d.line}</div>
            <div class="diff-cell">${escapeHtml(d.left)}</div>
            <div class="diff-cell">${escapeHtml(d.right)}</div>
          </div>`
        )
        .join('');

      return `
        ${tabsHtml}
        <div class="tool-layout" style="grid-template-columns:1fr 1fr; margin-bottom:14px;">
          <div>
            <label for="tt-diff-a" style="display:block; font-weight:600; font-size:0.86rem; margin-bottom:6px;">Original Text</label>
            <textarea id="tt-diff-a" class="code-textarea" style="min-height:150px;">${escapeHtml(tt.diffA)}</textarea>
          </div>
          <div>
            <label for="tt-diff-b" style="display:block; font-weight:600; font-size:0.86rem; margin-bottom:6px;">Modified Text</label>
            <textarea id="tt-diff-b" class="code-textarea" style="min-height:150px;">${escapeHtml(tt.diffB)}</textarea>
          </div>
        </div>
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:10px;">
          <strong>Line Comparison (${changedCount} difference${changedCount === 1 ? '' : 's'})</strong>
          <button type="button" class="btn btn-primary btn-sm" id="btn-tt-run-diff">Compare Lines</button>
        </div>
        <div class="diff-list">${rowsHtml}</div>
      `;
    }

    if (tt.mode === 'counter') {
      const st = window.UtilityTools.computeTextStats(tt.counterText);
      return `
        ${tabsHtml}
        <textarea id="tt-counter-input" class="code-textarea" style="min-height:180px;">${escapeHtml(tt.counterText)}</textarea>
        <div class="stats-pills" id="tt-stats-pills">
          <span class="stat-pill">${st.words} Words</span>
          <span class="stat-pill">${st.chars} Characters</span>
          <span class="stat-pill">${st.charsNoSpaces} No-Space Chars</span>
          <span class="stat-pill">${st.lines} Lines</span>
          <span class="stat-pill">~${st.readingMins} min read</span>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary btn-sm btn-tt-case" data-case="upper">UPPERCASE</button>
          <button type="button" class="btn btn-secondary btn-sm btn-tt-case" data-case="lower">lowercase</button>
          <button type="button" class="btn btn-secondary btn-sm btn-tt-case" data-case="title">Title Case</button>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-tt-copy-counter">Copy Text</button>
        </div>
      `;
    }

    return `
      ${tabsHtml}
      <div class="tool-layout" style="grid-template-columns:1fr 1fr;">
        <div>
          <label for="tt-b64-in" style="display:block; font-weight:600; font-size:0.86rem; margin-bottom:6px;">Input</label>
          <textarea id="tt-b64-in" class="code-textarea" style="min-height:180px;">${escapeHtml(tt.b64Input)}</textarea>
          <div style="display:flex; gap:8px; margin-top:10px;">
            <button type="button" class="btn btn-primary btn-sm" id="btn-tt-b64-enc">Encode → Base64</button>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-tt-b64-dec">Decode Base64 → Text</button>
          </div>
        </div>
        <div>
          <div class="thumb-toolbar">
            <span style="font-weight:600; font-size:0.86rem;">Result</span>
            <button type="button" class="mini-btn" id="btn-tt-b64-copy" ${!tt.b64Output ? 'disabled' : ''}>Copy</button>
          </div>
          <textarea id="tt-b64-out" class="code-textarea" readonly style="min-height:180px;">${escapeHtml(tt.b64Output)}</textarea>
        </div>
      </div>
    `;
  }

  /* ========================================================================
     19. CLEAR TEXT & DOCUMENT IMAGE ENHANCER UI
     ======================================================================== */
  function renderImgEnhanceBody() {
    const ie = state.imgEnhanceData;
    if (!ie.file) {
      return renderDropzoneHtml({
        id: 'dz-img-enhance',
        title: 'Drop a blurry or low-contrast text photo',
        subtitle: 'Works best on documents, notes, receipts, and screenshots. 100% local.',
        accept: TOOLS_META['img-enhance'].accept,
        multiple: false,
        buttonText: 'Choose Image'
      });
    }

    return `
      <div class="thumb-toolbar">
        <div>
          <strong>${escapeHtml(ie.file.name)}</strong>
          <span class="file-sub"> • ${escapeHtml(window.PdfTools.formatBytes(ie.file.size))}</span>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" class="mini-btn" id="btn-ie-toggle-orig">${ie.showOriginal ? 'Show Enhanced' : 'Compare Original'}</button>
          <button type="button" class="mini-btn" id="btn-ie-reset">Change Image</button>
        </div>
      </div>

      <div class="tool-layout">
        <div class="preview-stage">
          <div class="preview-page-wrap">
            <canvas id="ie-preview-canvas"></canvas>
          </div>
        </div>

        <div class="controls-panel">
          <h4>Clarity &amp; Scan Settings</h4>
          <div class="sig-tabs" style="grid-template-columns: 1fr 1fr;">
            <button type="button" class="sig-tab ${ie.scanMode === 'bw' ? 'active' : ''}" data-ie-mode="bw">Crisp B&amp;W Scan</button>
            <button type="button" class="sig-tab ${ie.scanMode === 'color' ? 'active' : ''}" data-ie-mode="color">Sharpen Color</button>
          </div>

          <div class="field-group">
            <label for="ie-sharpen">Text Sharpening</label>
            <div class="range-row">
              <input type="range" id="ie-sharpen" min="0" max="2.5" step="0.1" value="${ie.sharpen}" />
              <span class="range-val" id="ie-sharpen-val">${ie.sharpen}x</span>
            </div>
          </div>

          ${
            ie.scanMode === 'bw'
              ? `<div class="field-group">
                  <label for="ie-bias">Ink Sensitivity (Shadow Cleanup)</label>
                  <div class="range-row">
                    <input type="range" id="ie-bias" min="4" max="22" step="1" value="${ie.thresholdBias}" />
                    <span class="range-val" id="ie-bias-val">${ie.thresholdBias}</span>
                  </div>
                </div>`
              : `<div class="field-group">
                  <label for="ie-contrast">Contrast Boost</label>
                  <div class="range-row">
                    <input type="range" id="ie-contrast" min="0" max="1" step="0.05" value="${ie.contrast}" />
                    <span class="range-val" id="ie-contrast-val">${Math.round(ie.contrast * 100)}%</span>
                  </div>
                </div>`
          }

          <div class="field-group" style="display:flex; align-items:center; gap:8px;">
            <input type="checkbox" id="ie-upscale" ${ie.upscale2x ? 'checked' : ''} />
            <label for="ie-upscale" style="margin:0;">2x Resolution Upscale (Sharper print/zoom)</label>
          </div>

          <div class="field-group">
            <label for="ie-format">Output Format</label>
            <select id="ie-format" class="select">
              <option value="image/png" ${ie.format === 'image/png' ? 'selected' : ''}>PNG (Sharpest text edges)</option>
              <option value="image/jpeg" ${ie.format === 'image/jpeg' ? 'selected' : ''}>JPG (Smaller file size)</option>
            </select>
          </div>

          <p class="file-sub" style="margin-bottom:12px;">Note: Enhances soft/shadowed text photos locally; severely out-of-focus blur cannot be recovered offline.</p>

          <button type="button" class="btn btn-primary" style="width:100%;" id="btn-run-ie" ${state.busy ? 'disabled' : ''}>
            Save Clear Image
          </button>
        </div>
      </div>
    `;
  }

  function paintEnhancePreview() {
    const ie = state.imgEnhanceData;
    const canvas = document.getElementById('ie-preview-canvas');
    if (!canvas || !ie.imgEl) return;
    if (ie.showOriginal) {
      const scale = Math.min(1, 520 / ie.imgEl.naturalWidth);
      canvas.width = Math.max(1, Math.round(ie.imgEl.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(ie.imgEl.naturalHeight * scale));
      canvas.getContext('2d').drawImage(ie.imgEl, 0, 0, canvas.width, canvas.height);
      return;
    }
    const rendered = window.ImageTools.renderEnhancedToCanvas(ie.imgEl, { ...ie, maxPreviewDim: 680 });
    canvas.width = rendered.width;
    canvas.height = rendered.height;
    canvas.getContext('2d').drawImage(rendered, 0, 0);
  }

  /* ========================================================================
     20. UNIVERSAL DOCUMENT <-> PDF CONVERTER UIs
     ======================================================================== */
  function renderPdfToWordBody() {
    const f = state.docConvData.pdfToWordFile;
    if (!f) {
      return renderDropzoneHtml({
        id: 'dz-p2w',
        title: 'Drop a PDF to convert to Word (.docx)',
        subtitle: 'Extracts text, headings, and page breaks into an editable .docx file locally.',
        accept: TOOLS_META['pdf-to-word'].accept,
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
              <div class="file-name">${escapeHtml(f.name)}</div>
              <div class="file-sub">${escapeHtml(window.PdfTools.formatBytes(f.size))}</div>
            </div>
          </div>
          <button type="button" class="mini-btn" id="btn-p2w-reset">Change File</button>
        </div>
      </div>
      <div class="controls-panel">
        <p class="file-sub" style="margin:0 0 14px;">Best for text-based PDFs (reports, letters, contracts). Preserves paragraphs and headings in reading order.</p>
        <button type="button" class="btn btn-primary btn-lg" id="btn-run-p2w" ${state.busy ? 'disabled' : ''}>
          Convert PDF to Word (.docx)
        </button>
      </div>
    `;
  }

  function renderWordToPdfBody() {
    const f = state.docConvData.wordToPdfFile;
    if (!f) {
      return renderDropzoneHtml({
        id: 'dz-w2p',
        title: 'Drop a Word (.docx) file to convert to PDF',
        subtitle: 'Converts paragraphs and headings cleanly into an A4 PDF in your browser.',
        accept: TOOLS_META['word-to-pdf'].accept,
        multiple: false,
        buttonText: 'Choose .docx File'
      });
    }
    return `
      <div class="file-list">
        <div class="file-row">
          <div class="file-meta">
            <span class="file-index">DOCX</span>
            <div style="min-width:0;">
              <div class="file-name">${escapeHtml(f.name)}</div>
              <div class="file-sub">${escapeHtml(window.PdfTools.formatBytes(f.size))}</div>
            </div>
          </div>
          <button type="button" class="mini-btn" id="btn-w2p-reset">Change File</button>
        </div>
      </div>
      <div class="controls-panel">
        <button type="button" class="btn btn-primary btn-lg" id="btn-run-w2p" ${state.busy ? 'disabled' : ''}>
          Convert Word to PDF
        </button>
      </div>
    `;
  }

  function renderPdfToCsvBody() {
    const dc = state.docConvData;
    const f = dc.pdfToCsvFile;
    if (!f) {
      return renderDropzoneHtml({
        id: 'dz-p2csv',
        title: 'Drop a PDF to extract tables into Excel / CSV',
        subtitle: 'Detects column gaps and exports rows as a .csv file ready for Excel & Sheets.',
        accept: TOOLS_META['pdf-to-csv'].accept,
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
              <div class="file-name">${escapeHtml(f.name)}</div>
              <div class="file-sub">${escapeHtml(window.PdfTools.formatBytes(f.size))}</div>
            </div>
          </div>
          <button type="button" class="mini-btn" id="btn-p2csv-reset">Change File</button>
        </div>
      </div>
      <div class="controls-panel">
        <div class="field-group" style="max-width:300px;">
          <label for="p2csv-gap">Column Split Sensitivity (pt gap)</label>
          <select id="p2csv-gap" class="select">
            <option value="10" ${Number(dc.csvGap) === 10 ? 'selected' : ''}>Tight (10 pt — closely spaced columns)</option>
            <option value="14" ${Number(dc.csvGap) === 14 ? 'selected' : ''}>Standard (14 pt — recommended)</option>
            <option value="24" ${Number(dc.csvGap) === 24 ? 'selected' : ''}>Wide (24 pt — wide tables only)</option>
          </select>
        </div>
        <button type="button" class="btn btn-primary btn-lg" id="btn-run-p2csv" ${state.busy ? 'disabled' : ''}>
          Extract to Excel / CSV
        </button>
      </div>
    `;
  }

  function renderPdfToTextBody() {
    const dc = state.docConvData;
    const f = dc.pdfToTextFile;
    if (!f) {
      return renderDropzoneHtml({
        id: 'dz-p2txt',
        title: 'Drop a PDF to convert to Text, Markdown, or HTML',
        subtitle: 'Choose .txt, .md (auto-headings), or standalone .html output locally.',
        accept: TOOLS_META['pdf-to-text'].accept,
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
              <div class="file-name">${escapeHtml(f.name)}</div>
              <div class="file-sub">${escapeHtml(window.PdfTools.formatBytes(f.size))}</div>
            </div>
          </div>
          <button type="button" class="mini-btn" id="btn-p2txt-reset">Change File</button>
        </div>
      </div>
      <div class="controls-panel">
        <div class="field-group" style="max-width:320px;">
          <label for="p2txt-format">Output Format</label>
          <select id="p2txt-format" class="select">
            <option value="txt" ${dc.textFormat === 'txt' ? 'selected' : ''}>Plain Text (.txt)</option>
            <option value="md" ${dc.textFormat === 'md' ? 'selected' : ''}>Markdown (.md with headings)</option>
            <option value="html" ${dc.textFormat === 'html' ? 'selected' : ''}>Webpage HTML (.html)</option>
          </select>
        </div>
        <button type="button" class="btn btn-primary btn-lg" id="btn-run-p2txt" ${state.busy ? 'disabled' : ''}>
          Convert PDF
        </button>
      </div>
    `;
  }

  function renderPptxToPdfBody() {
    const f = state.docConvData.pptxToPdfFile;
    if (!f) {
      return renderDropzoneHtml({
        id: 'dz-pptx2p',
        title: 'Drop a PowerPoint (.pptx) file to convert to PDF',
        subtitle: 'Extracts slide titles and text into clean 16:9 PDF slides offline.',
        accept: TOOLS_META['pptx-to-pdf'].accept,
        multiple: false,
        buttonText: 'Choose .pptx File'
      });
    }
    return `
      <div class="file-list">
        <div class="file-row">
          <div class="file-meta">
            <span class="file-index">PPTX</span>
            <div style="min-width:0;">
              <div class="file-name">${escapeHtml(f.name)}</div>
              <div class="file-sub">${escapeHtml(window.PdfTools.formatBytes(f.size))}</div>
            </div>
          </div>
          <button type="button" class="mini-btn" id="btn-pptx2p-reset">Change File</button>
        </div>
      </div>
      <div class="controls-panel">
        <p class="file-sub" style="margin:0 0 14px;">Extracts text and slide structure cleanly into landscape PDF pages (complex charts/animations are not rendered offline).</p>
        <button type="button" class="btn btn-primary btn-lg" id="btn-run-pptx2p" ${state.busy ? 'disabled' : ''}>
          Convert PowerPoint to PDF
        </button>
      </div>
    `;
  }

  function renderExcelToPdfBody() {
    const f = state.docConvData.excelToPdfFile;
    if (!f) {
      return renderDropzoneHtml({
        id: 'dz-xl2p',
        title: 'Drop an Excel (.xlsx) or CSV (.csv) file to convert to PDF',
        subtitle: 'Renders spreadsheet rows into a bordered, readable PDF table locally.',
        accept: TOOLS_META['excel-to-pdf'].accept,
        multiple: false,
        buttonText: 'Choose .xlsx or .csv'
      });
    }
    return `
      <div class="file-list">
        <div class="file-row">
          <div class="file-meta">
            <span class="file-index">XLS</span>
            <div style="min-width:0;">
              <div class="file-name">${escapeHtml(f.name)}</div>
              <div class="file-sub">${escapeHtml(window.PdfTools.formatBytes(f.size))}</div>
            </div>
          </div>
          <button type="button" class="mini-btn" id="btn-xl2p-reset">Change File</button>
        </div>
      </div>
      <div class="controls-panel">
        <button type="button" class="btn btn-primary btn-lg" id="btn-run-xl2p" ${state.busy ? 'disabled' : ''}>
          Convert Spreadsheet to PDF
        </button>
      </div>
    `;
  }

  function renderHtmlToPdfBody() {
    const dc = state.docConvData;
    return `
      <div class="tool-layout">
        <div>
          <div class="thumb-toolbar">
            <label for="html2p-input" style="font-weight:600; font-size:0.9rem;">Paste HTML or load an .html file</label>
            <label class="mini-btn" style="cursor:pointer;">Load .html File<input type="file" id="html2p-file" class="hidden" accept=".html,.htm,text/html" /></label>
          </div>
          <textarea id="html2p-input" class="code-textarea">${escapeHtml(dc.htmlInput)}</textarea>
        </div>
        <div class="controls-panel">
          <h4>PDF Export Settings</h4>
          <div class="field-group">
            <label for="html2p-title">Output Filename</label>
            <input type="text" id="html2p-title" class="input" value="${escapeHtml(dc.htmlTitle)}" />
          </div>
          <p class="file-sub" style="margin-bottom:14px;">Converts headings, paragraphs, lists, quotes, code blocks, and tables into a clean A4 PDF.</p>
          <button type="button" class="btn btn-primary" style="width:100%;" id="btn-run-html2p" ${state.busy ? 'disabled' : ''}>
            Convert HTML to PDF
          </button>
        </div>
      </div>
    `;
  }

  function renderPdfToPptxBody() {
    const f = state.docConvData.pdfToPptxFile;
    if (!f) {
      return renderDropzoneHtml({
        id: 'dz-p2pptx',
        title: 'Drop a PDF to convert to PowerPoint (.pptx)',
        subtitle: 'Turns each PDF page into a high-resolution slide in a .pptx deck.',
        accept: TOOLS_META['pdf-to-pptx'].accept,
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
              <div class="file-name">${escapeHtml(f.name)}</div>
              <div class="file-sub">${escapeHtml(window.PdfTools.formatBytes(f.size))}</div>
            </div>
          </div>
          <button type="button" class="mini-btn" id="btn-p2pptx-reset">Change File</button>
        </div>
      </div>
      <div class="controls-panel">
        <button type="button" class="btn btn-primary btn-lg" id="btn-run-p2pptx" ${state.busy ? 'disabled' : ''}>
          Convert PDF to PowerPoint (.pptx)
        </button>
      </div>
    `;
  }

  function renderPdfToPdfaBody() {
    const f = state.docConvData.pdfToPdfaFile;
    if (!f) {
      return renderDropzoneHtml({
        id: 'dz-p2pdfa',
        title: 'Drop a PDF to prepare Archival PDF/A',
        subtitle: 'Flattens form fields and embeds PDF/A-1b XMP & Marked metadata locally.',
        accept: TOOLS_META['pdf-to-pdfa'].accept,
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
              <div class="file-name">${escapeHtml(f.name)}</div>
              <div class="file-sub">${escapeHtml(window.PdfTools.formatBytes(f.size))}</div>
            </div>
          </div>
          <button type="button" class="mini-btn" id="btn-p2pdfa-reset">Change File</button>
        </div>
      </div>
      <div class="controls-panel">
        <p class="file-sub" style="margin:0 0 14px;">Flattens interactive form fields, sets Marked catalog metadata, and embeds PDF/A-1b XMP identification for archiving. (If strict institutional ISO 19005 validation is required, verify output with VeraPDF.)</p>
        <button type="button" class="btn btn-primary btn-lg" id="btn-run-p2pdfa" ${state.busy ? 'disabled' : ''}>
          Convert to Archival PDF/A
        </button>
      </div>
    `;
  }

  /* ========================================================================
     29. EXAM & VISA PHOTO MAKER UI
     ======================================================================== */
  function renderExamPhotoBody() {
    const ep = state.examPhotoData;
    if (!ep.file) {
      return renderDropzoneHtml({
        id: 'dz-exam-photo',
        title: 'Drop a portrait photo or signature scan',
        subtitle: 'Auto-size for Passport, US Visa, UPSC/SSC, stamp Name & Date, and fit under KB limits.',
        accept: TOOLS_META['exam-photo'].accept,
        multiple: false,
        buttonText: 'Choose Photo'
      });
    }

    const presets = window.ImageTools.EXAM_PRESETS || {};
    return `
      <div class="thumb-toolbar">
        <div>
          <strong>${escapeHtml(ep.file.name)}</strong>
          <span class="file-sub"> • ${ep.width}×${ep.height} px • Max ${ep.targetKb > 0 ? ep.targetKb + ' KB' : 'No KB cap'}</span>
        </div>
        <button type="button" class="mini-btn" id="btn-exam-reset">Change Photo</button>
      </div>

      <div class="tool-layout">
        <div>
          <div class="preview-stage">
            <canvas id="exam-preview-canvas" class="exam-preview-canvas"></canvas>
          </div>
          <p class="file-sub" style="text-align:center; margin-top:8px;">Live preview (${ep.width}×${ep.height} px)</p>
        </div>

        <div class="controls-panel">
          <div class="field-group">
            <label for="exam-preset">Official Portal Preset</label>
            <select id="exam-preset" class="select">
              ${Object.entries(presets)
                .map(
                  ([k, p]) =>
                    `<option value="${k}" ${ep.preset === k ? 'selected' : ''}>${escapeHtml(p.label)} (${p.width}×${p.height})</option>`
                )
                .join('')}
            </select>
          </div>

          <div class="field-group" style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
            <div>
              <label for="exam-target-kb">Max File Size (KB)</label>
              <select id="exam-target-kb" class="select">
                <option value="20" ${ep.targetKb === 20 ? 'selected' : ''}>Under 20 KB</option>
                <option value="30" ${ep.targetKb === 30 ? 'selected' : ''}>Under 30 KB</option>
                <option value="40" ${ep.targetKb === 40 ? 'selected' : ''}>Under 40 KB</option>
                <option value="50" ${ep.targetKb === 50 ? 'selected' : ''}>Under 50 KB</option>
                <option value="100" ${ep.targetKb === 100 ? 'selected' : ''}>Under 100 KB</option>
                <option value="200" ${ep.targetKb === 200 ? 'selected' : ''}>Under 200 KB</option>
                <option value="0" ${ep.targetKb === 0 ? 'selected' : ''}>High Quality (No cap)</option>
              </select>
            </div>
            <div>
              <label for="exam-format">Output Format</label>
              <select id="exam-format" class="select">
                <option value="image/jpeg" ${ep.format === 'image/jpeg' ? 'selected' : ''}>JPG (.jpg)</option>
                <option value="image/png" ${ep.format === 'image/png' ? 'selected' : ''}>PNG (.png)</option>
              </select>
            </div>
          </div>

          <div class="field-group">
            <label for="exam-zoom">Zoom (<span id="exam-zoom-val">${ep.zoom.toFixed(2)}x</span>)</label>
            <input type="range" id="exam-zoom" min="1" max="2.5" step="0.05" value="${ep.zoom}" />
          </div>

          <div class="field-group" style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
            <div>
              <label for="exam-pan-x">Pan Left / Right</label>
              <input type="range" id="exam-pan-x" min="-1" max="1" step="0.05" value="${ep.offsetX}" />
            </div>
            <div>
              <label for="exam-pan-y">Pan Up / Down</label>
              <input type="range" id="exam-pan-y" min="-1" max="1" step="0.05" value="${ep.offsetY}" />
            </div>
          </div>

          <div class="field-group">
            <label class="checkbox-row">
              <input type="checkbox" id="exam-stamp-toggle" ${ep.stampEnabled ? 'checked' : ''} />
              <span>Add Name &amp; Date strip at bottom (Exam rules)</span>
            </label>
          </div>

          <div id="exam-stamp-fields" class="${ep.stampEnabled ? '' : 'hidden'}" style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:12px;">
            <div>
              <label for="exam-name">Candidate Name</label>
              <input type="text" id="exam-name" class="input" placeholder="e.g. NIKHIL LOLAGE" value="${escapeHtml(ep.candidateName)}" maxlength="40" />
            </div>
            <div>
              <label for="exam-date">Date of Photo</label>
              <input type="text" id="exam-date" class="input" placeholder="DD-MM-YYYY" value="${escapeHtml(ep.photoDate)}" maxlength="20" />
            </div>
          </div>

          <button type="button" class="btn btn-primary btn-lg" id="btn-run-exam-photo" ${state.busy ? 'disabled' : ''}>
            Generate Ready Photo
          </button>
        </div>
      </div>
    `;
  }

  function paintExamPhotoPreview() {
    const ep = state.examPhotoData;
    const canvas = document.getElementById('exam-preview-canvas');
    if (!canvas || !ep.imgEl || !window.ImageTools?.renderExamPhotoToCanvas) return;
    const rendered = window.ImageTools.renderExamPhotoToCanvas(ep.imgEl, ep);
    canvas.width = rendered.width;
    canvas.height = rendered.height;
    canvas.getContext('2d').drawImage(rendered, 0, 0);
  }

  /* ========================================================================
     30. PERMANENT PDF REDACTOR UI
     ======================================================================== */
  function renderRedactBody() {
    const rd = state.redactData;
    if (!rd.file) {
      return renderDropzoneHtml({
        id: 'dz-redact',
        title: 'Drop a PDF to permanently redact sensitive info',
        subtitle: 'Drag boxes over Aadhaar/SSN, bank numbers, or addresses. Redacted pages are flattened so text cannot be copied.',
        accept: TOOLS_META.redact.accept,
        multiple: false,
        buttonText: 'Choose PDF'
      });
    }

    const totalBoxes = Object.values(rd.boxesByPage).reduce((acc, arr) => acc + (arr ? arr.length : 0), 0);
    const pageBoxes = rd.boxesByPage[rd.currentPage] || [];

    return `
      <div class="thumb-toolbar">
        <div>
          <strong>${escapeHtml(rd.file.name)}</strong>
          <span class="file-sub"> • ${rd.totalPages} page${rd.totalPages === 1 ? '' : 's'} • ${totalBoxes} blackout box${totalBoxes === 1 ? '' : 'es'} marked</span>
        </div>
        <button type="button" class="mini-btn" id="btn-redact-reset">Change File</button>
      </div>

      <div class="tool-layout">
        <div>
          <div class="page-nav-row">
            <button type="button" class="mini-btn" id="btn-redact-prev" ${rd.currentPage <= 1 ? 'disabled' : ''}>← Prev</button>
            <span>Page ${rd.currentPage} of ${rd.totalPages} (drag to draw blackout box)</span>
            <button type="button" class="mini-btn" id="btn-redact-next" ${rd.currentPage >= rd.totalPages ? 'disabled' : ''}>Next →</button>
          </div>
          <div class="preview-stage">
            <div class="redact-stage" id="redact-stage">
              <canvas id="redact-preview-canvas"></canvas>
              <div id="redact-boxes-layer"></div>
              <div id="redact-draft-box" class="redact-box-draft hidden"></div>
            </div>
          </div>
        </div>

        <div class="controls-panel">
          <h4>Redaction Controls</h4>
          <p class="file-sub" style="margin:0 0 12px;">
            Drag your mouse or finger across any text/number on the left page to draw a blackout box.
          </p>

          <div class="field-group">
            <label for="redact-color">Redaction Box Color</label>
            <select id="redact-color" class="select">
              <option value="#000000" ${rd.color === '#000000' ? 'selected' : ''}>Solid Black (#000000)</option>
              <option value="#ffffff" ${rd.color === '#ffffff' ? 'selected' : ''}>Solid White (#FFFFFF)</option>
            </select>
          </div>

          <div style="display:flex; gap:8px; margin-bottom:14px;">
            <button type="button" class="mini-btn" id="btn-redact-undo" ${pageBoxes.length === 0 ? 'disabled' : ''}>Undo Box</button>
            <button type="button" class="mini-btn" id="btn-redact-clear-page" ${pageBoxes.length === 0 ? 'disabled' : ''}>Clear Page (${pageBoxes.length})</button>
          </div>

          <p class="file-sub" style="margin:0 0 14px;">
            <strong>True Redaction:</strong> Pages with boxes are rasterized after blackout so hidden text cannot be copied or selected underneath. Untouched pages stay crisp vector PDF.
          </p>

          <button type="button" class="btn btn-primary btn-lg" id="btn-run-redact" ${state.busy || totalBoxes === 0 ? 'disabled' : ''}>
            Blackout &amp; Download PDF (${totalBoxes})
          </button>
        </div>
      </div>
    `;
  }

  function renderRedactOverlayBoxes() {
    const rd = state.redactData;
    const layer = document.getElementById('redact-boxes-layer');
    if (!layer) return;
    const boxes = rd.boxesByPage[rd.currentPage] || [];
    layer.innerHTML = boxes
      .map(
        (b, idx) => `
        <div class="redact-box-overlay" style="left:${b.x * 100}%; top:${b.y * 100}%; width:${b.w * 100}%; height:${b.h * 100}%; background:${escapeHtml(rd.color)};">
          <button type="button" class="redact-box-del" data-del-box="${idx}" title="Remove box" aria-label="Remove redaction box">×</button>
        </div>`
      )
      .join('');
    layer.querySelectorAll('[data-del-box]').forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => e.stopPropagation());
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(btn.getAttribute('data-del-box'));
        const arr = rd.boxesByPage[rd.currentPage] || [];
        arr.splice(idx, 1);
        renderWorkspace();
      });
    });
  }

  async function paintRedactCanvas() {
    const rd = state.redactData;
    const canvas = document.getElementById('redact-preview-canvas');
    if (!canvas || !rd.previewInfo) return;
    const { page, viewport } = rd.previewInfo;
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d');
    await page.render({ canvasContext: ctx, viewport }).promise;
    renderRedactOverlayBoxes();
  }

  /* ========================================================================
     31. OFFLINE FREELANCE / GST INVOICE GENERATOR UI
     ======================================================================== */
  function computeInvoiceTotals(inv) {
    const curSymbols = { INR: '₹', USD: '$', EUR: '€', GBP: '£' };
    const sym = curSymbols[inv.currency] || '₹';
    const subtotal = (inv.items || []).reduce(
      (sum, it) => sum + Math.max(0, Number(it.qty) || 0) * Math.max(0, Number(it.rate) || 0),
      0
    );
    const discPct = Math.max(0, Math.min(100, Number(inv.discountPct) || 0));
    const discAmt = subtotal * (discPct / 100);
    const taxable = Math.max(0, subtotal - discAmt);
    const taxPct = Math.max(0, Math.min(100, Number(inv.taxPct) || 0));
    const taxAmt = taxable * (taxPct / 100);
    const total = taxable + taxAmt;
    const fmt = (n) => `${sym}${(Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    return { subtotal, discPct, discAmt, taxPct, taxAmt, total, fmt };
  }

  function renderInvoiceBody() {
    const inv = state.invoiceData;
    const calc = computeInvoiceTotals(inv);
    return `
      <div class="invoice-grid-3">
        <div class="field-group" style="margin:0;">
          <label for="inv-doc-type">Document Type</label>
          <select id="inv-doc-type" class="select">
            <option value="TAX INVOICE" ${inv.docType === 'TAX INVOICE' ? 'selected' : ''}>Tax Invoice (GST)</option>
            <option value="INVOICE" ${inv.docType === 'INVOICE' ? 'selected' : ''}>Standard Invoice</option>
            <option value="RECEIPT" ${inv.docType === 'RECEIPT' ? 'selected' : ''}>Payment Receipt</option>
            <option value="ESTIMATE" ${inv.docType === 'ESTIMATE' ? 'selected' : ''}>Quote / Estimate</option>
          </select>
        </div>
        <div class="field-group" style="margin:0;">
          <label for="inv-currency">Currency</label>
          <select id="inv-currency" class="select">
            <option value="INR" ${inv.currency === 'INR' ? 'selected' : ''}>INR (₹ / Rs.)</option>
            <option value="USD" ${inv.currency === 'USD' ? 'selected' : ''}>USD ($)</option>
            <option value="EUR" ${inv.currency === 'EUR' ? 'selected' : ''}>EUR (€)</option>
            <option value="GBP" ${inv.currency === 'GBP' ? 'selected' : ''}>GBP (£)</option>
          </select>
        </div>
        <div class="field-group" style="margin:0;">
          <label for="inv-number">Invoice / Receipt #</label>
          <input type="text" id="inv-number" class="input" value="${escapeHtml(inv.invoiceNumber)}" maxlength="40" />
        </div>
      </div>

      <div class="invoice-grid-3">
        <div class="field-group" style="margin:0;">
          <label for="inv-issue-date">Issue Date</label>
          <input type="date" id="inv-issue-date" class="input" value="${escapeHtml(inv.issueDate)}" />
        </div>
        <div class="field-group" style="margin:0;">
          <label for="inv-due-date">Due Date (optional)</label>
          <input type="date" id="inv-due-date" class="input" value="${escapeHtml(inv.dueDate)}" />
        </div>
        <div class="field-group" style="margin:0;">
          <label for="inv-logo-input">Business Logo (PNG/JPG, optional)</label>
          <div style="display:flex; gap:6px; align-items:center;">
            <input type="file" id="inv-logo-input" class="input" accept="image/png,image/jpeg,.png,.jpg,.jpeg" />
            ${inv.logoDataUrl ? `<button type="button" class="mini-btn" id="btn-inv-clear-logo">×</button>` : ''}
          </div>
        </div>
      </div>

      <div class="invoice-grid-2">
        <div class="invoice-box">
          <h4>From (Your Business / Name)</h4>
          <div class="field-group">
            <label for="inv-from-name">Business / Your Name</label>
            <input type="text" id="inv-from-name" class="input" placeholder="e.g. Nikhil Digital Studio" value="${escapeHtml(inv.fromName)}" />
          </div>
          <div class="field-group">
            <label for="inv-from-details">Address / Email / Phone</label>
            <textarea id="inv-from-details" class="textarea" rows="3" placeholder="Pune, Maharashtra&#10;hello@example.com | +91 98XXXXXXXX">${escapeHtml(inv.fromDetails)}</textarea>
          </div>
          <div class="field-group" style="margin:0;">
            <label for="inv-from-gstin">GSTIN / Tax ID (optional)</label>
            <input type="text" id="inv-from-gstin" class="input" placeholder="e.g. 27ABCDE1234F1Z5" value="${escapeHtml(inv.fromGstin)}" />
          </div>
        </div>

        <div class="invoice-box">
          <h4>Bill To (Client)</h4>
          <div class="field-group">
            <label for="inv-to-name">Client Name / Company</label>
            <input type="text" id="inv-to-name" class="input" placeholder="e.g. Acme Pvt Ltd" value="${escapeHtml(inv.toName)}" />
          </div>
          <div class="field-group">
            <label for="inv-to-details">Client Address / Email</label>
            <textarea id="inv-to-details" class="textarea" rows="3" placeholder="Client address, city, email">${escapeHtml(inv.toDetails)}</textarea>
          </div>
          <div class="field-group" style="margin:0;">
            <label for="inv-to-gstin">Client GSTIN / Tax ID (optional)</label>
            <input type="text" id="inv-to-gstin" class="input" placeholder="Optional client GSTIN" value="${escapeHtml(inv.toGstin)}" />
          </div>
        </div>
      </div>

      <div class="invoice-box" style="margin-bottom:14px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <h4 style="margin:0;">Line Items</h4>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-inv-add-item">+ Add Item</button>
        </div>
        <div id="inv-items-list">
          ${inv.items
            .map(
              (it, idx) => `
            <div class="invoice-item-row" data-inv-row="${idx}">
              <input type="text" class="input inv-item-desc" data-idx="${idx}" placeholder="Service or item description" value="${escapeHtml(it.description)}" />
              <input type="number" class="input inv-item-qty" data-idx="${idx}" min="0" step="any" placeholder="Qty" value="${it.qty}" />
              <input type="number" class="input inv-item-rate" data-idx="${idx}" min="0" step="any" placeholder="Rate" value="${it.rate}" />
              <button type="button" class="mini-btn btn-inv-del-item" data-idx="${idx}" title="Remove row" ${inv.items.length <= 1 ? 'disabled' : ''}>×</button>
            </div>`
            )
            .join('')}
        </div>
      </div>

      <div class="invoice-grid-2" style="align-items:start;">
        <div class="invoice-box">
          <h4>Taxes, Notes &amp; Payment Info</h4>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:10px;">
            <div>
              <label for="inv-tax-pct">Tax / GST (%)</label>
              <input type="number" id="inv-tax-pct" class="input" min="0" max="100" step="any" value="${inv.taxPct}" />
            </div>
            <div>
              <label for="inv-disc-pct">Discount (%)</label>
              <input type="number" id="inv-disc-pct" class="input" min="0" max="100" step="any" value="${inv.discountPct}" />
            </div>
          </div>
          <label class="checkbox-row" style="margin-bottom:10px;">
            <input type="checkbox" id="inv-split-gst" ${inv.splitGst ? 'checked' : ''} />
            <span>Split GST into CGST + SGST (50% / 50%)</span>
          </label>
          <div class="field-group" style="margin-bottom:10px;">
            <label for="inv-notes">Payment Instructions / UPI / Notes</label>
            <textarea id="inv-notes" class="textarea" rows="3">${escapeHtml(inv.notes)}</textarea>
          </div>
          <label class="checkbox-row">
            <input type="checkbox" id="inv-remember" ${inv.rememberProfile ? 'checked' : ''} />
            <span>Remember my business details locally in browser</span>
          </label>
        </div>

        <div class="invoice-summary-box" id="inv-live-summary">
          <div class="invoice-summary-row"><span>Subtotal</span><strong id="inv-sum-sub">${escapeHtml(calc.fmt(calc.subtotal))}</strong></div>
          <div class="invoice-summary-row ${calc.discPct > 0 ? '' : 'hidden'}" id="inv-sum-disc-row"><span>Discount (${calc.discPct}%)</span><span id="inv-sum-disc">-${escapeHtml(calc.fmt(calc.discAmt))}</span></div>
          <div class="invoice-summary-row ${calc.taxPct > 0 ? '' : 'hidden'}" id="inv-sum-tax-row"><span id="inv-sum-tax-lbl">${inv.splitGst ? `CGST + SGST (${calc.taxPct}%)` : `Tax / GST (${calc.taxPct}%)`}</span><span id="inv-sum-tax">${escapeHtml(calc.fmt(calc.taxAmt))}</span></div>
          <div class="invoice-summary-total"><span>Total</span><span id="inv-sum-total">${escapeHtml(calc.fmt(calc.total))}</span></div>
          <button type="button" class="btn btn-primary btn-lg" id="btn-run-invoice" style="margin-top:10px;" ${state.busy ? 'disabled' : ''}>
            Generate Invoice PDF
          </button>
        </div>
      </div>
    `;
  }

  /* ========================================================================
     32. AUTOCAD & PRINT QUEUE PDF COLLECTOR UI
     ======================================================================== */
  function renderPrintCollectorBody() {
    const cd = state.collectorData;
    const isDesktopApp = new URLSearchParams(window.location.search).get('desktop') === '1' || cd.desktopConnected;
    const selectedCount = cd.pages.filter((p) => p.selected && !p.deleted).length;
    const docCount = Object.keys(cd.docsMap).length;

    const statusText = isDesktopApp
      ? 'Connected to FileCrate Windows Printer ("FileCrate PDF" in AutoCAD Ctrl+P)'
      : cd.watchingFolder
      ? `Auto-watching folder: "${cd.folderName}" for new PDFs`
      : 'Drop plotted PDFs below, watch an AutoCAD plot folder, or run FileCrate Desktop App';

    const thumbsHtml = cd.pages
      .map(
        (p, idx) => `
        <div class="thumb-card collector-thumb ${p.selected && !p.deleted ? 'selected' : ''} ${p.deleted ? 'deleted' : ''}" draggable="true" data-col-idx="${idx}">
          <div class="thumb-img-wrap" style="cursor:pointer;" title="Drag to reorder • Click to include/skip page">
            <img src="${p.dataUrl}" alt="${escapeHtml(p.docName)} p${p.pageNumber}" draggable="false" style="transform: rotate(${p.rotation}deg);" />
          </div>
          <div class="thumb-footer" style="gap:4px;">
            <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:74px;" title="${escapeHtml(p.docName)} (Pg ${p.pageNumber})">${escapeHtml(p.docName)} #${p.pageNumber}</span>
            <div class="thumb-btns">
              <button type="button" class="mini-btn btn-col-rot" data-col-idx="${idx}" title="Rotate 90°">↻</button>
              <button type="button" class="mini-btn danger btn-col-del" data-col-idx="${idx}" title="Remove page">✕</button>
            </div>
          </div>
        </div>`
      )
      .join('');

    return `
      <div class="collector-mode-bar">
        <div class="collector-status-pill">
          <span class="collector-dot ${isDesktopApp || cd.watchingFolder ? 'live' : ''}"></span>
          <span>${escapeHtml(statusText)}</span>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:8px;">
          ${
            typeof window.showDirectoryPicker === 'function'
              ? `<button type="button" class="btn btn-secondary btn-sm" id="btn-col-watch-folder">
                  ${cd.watchingFolder ? '⏹ Stop Watching Folder' : '📂 Watch AutoCAD Plot Folder'}
                </button>`
              : ''
          }
          ${
            isDesktopApp
              ? `<button type="button" class="mini-btn" id="btn-col-clear-spool">Clear Spool Queue</button>`
              : ''
          }
        </div>
      </div>

      ${renderDropzoneHtml({
        id: 'dz-collector',
        title: docCount > 0 ? `${docCount} sheet${docCount === 1 ? '' : 's'} collected (${cd.pages.length} pages)` : 'Drop plotted AutoCAD PDFs or wait for incoming print jobs',
        subtitle: 'Drag thumbnails to reorder sheets, click any page to include/skip, rotate, and merge all into one PDF.',
        accept: TOOLS_META['print-collector'].accept,
        multiple: true,
        compact: cd.pages.length > 0,
        buttonText: '+ Add PDF Sheets'
      })}

      ${
        cd.pages.length > 0
          ? `
        <div class="thumb-toolbar" style="margin-top:14px;">
          <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center;">
            <strong>${selectedCount} of ${cd.pages.length} pages selected</strong>
            <button type="button" class="mini-btn" id="btn-col-select-all">Select All</button>
            <button type="button" class="mini-btn" id="btn-col-select-none">Deselect All</button>
            <button type="button" class="mini-btn danger" id="btn-col-clear-all">Clear Queue</button>
          </div>
          <div style="display:flex; gap:8px; align-items:center;">
            <label for="col-out-name" class="file-sub" style="margin:0;">Output:</label>
            <input type="text" id="col-out-name" class="input" style="width:190px; padding:6px 10px;" value="${escapeHtml(cd.outName)}" />
          </div>
        </div>
        <div class="thumb-grid" id="collector-thumb-grid">${thumbsHtml}</div>
        <div class="action-bar" style="margin-top:16px;">
          <button type="button" class="btn btn-primary btn-lg" id="btn-run-collector" ${selectedCount === 0 || state.busy ? 'disabled' : ''}>
            Merge ${selectedCount} Selected Page${selectedCount === 1 ? '' : 's'} to PDF
          </button>
        </div>`
          : ''
      }

      ${
        !isDesktopApp
          ? `
        <div class="desktop-promo-box">
          <div>
            <h4>Want "FileCrate PDF" inside AutoCAD's Ctrl+P Printer Dropdown?</h4>
            <p>Download the tiny offline <strong>FileCrate Desktop App</strong> for Windows (~50 KB). It installs a virtual <strong>FileCrate PDF</strong> Windows printer so every AutoCAD sheet you print opens straight inside this collector queue — just like pdfFactory Pro.</p>
          </div>
          <a href="downloads/FileCrate-Desktop-Windows.zip" download="FileCrate-Desktop-Windows.zip" class="btn btn-primary">
            ⬇ Download for Windows (.zip)
          </a>
        </div>`
          : ''
      }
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
    document.querySelectorAll('.btn-pg-left').forEach((btn) =>
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const i = Number(btn.getAttribute('data-page-idx'));
        if (i > 0) {
          [state.splitData.pages[i - 1], state.splitData.pages[i]] = [state.splitData.pages[i], state.splitData.pages[i - 1]];
          clearResult();
          renderWorkspace();
        }
      })
    );
    document.querySelectorAll('.btn-pg-right').forEach((btn) =>
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const i = Number(btn.getAttribute('data-page-idx'));
        if (i < state.splitData.pages.length - 1) {
          [state.splitData.pages[i], state.splitData.pages[i + 1]] = [state.splitData.pages[i + 1], state.splitData.pages[i]];
          clearResult();
          renderWorkspace();
        }
      })
    );

    let dragPageIdx = null;
    document.querySelectorAll('.thumb-card[draggable="true"]').forEach((card) => {
      card.addEventListener('dragstart', (e) => {
        dragPageIdx = Number(card.getAttribute('data-page-idx'));
        e.dataTransfer.effectAllowed = 'move';
      });
      card.addEventListener('dragover', (e) => {
        e.preventDefault();
        card.classList.add('drag-target');
      });
      card.addEventListener('dragleave', () => {
        card.classList.remove('drag-target');
      });
      card.addEventListener('drop', (e) => {
        e.preventDefault();
        card.classList.remove('drag-target');
        const targetIdx = Number(card.getAttribute('data-page-idx'));
        if (dragPageIdx !== null && dragPageIdx !== targetIdx) {
          const [moved] = state.splitData.pages.splice(dragPageIdx, 1);
          state.splitData.pages.splice(targetIdx, 0, moved);
          dragPageIdx = null;
          clearResult();
          renderWorkspace();
        }
      });
    });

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
      valid.forEach((file) => {
        state.imgFiles.push({ file, previewUrl: URL.createObjectURL(file) });
      });
      renderWorkspace();
    };
    bindDropzone('dz-img-pdf', handleImages);
    bindDropzone('dz-img-pdf-add', handleImages);

    let dragImgIdx = null;
    document.querySelectorAll('.img-order-card[draggable="true"]').forEach((card) => {
      card.addEventListener('dragstart', (e) => {
        dragImgIdx = Number(card.getAttribute('data-idx'));
        card.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', String(dragImgIdx));
      });
      card.addEventListener('dragend', () => {
        card.classList.remove('dragging');
        document.querySelectorAll('.img-order-card').forEach((c) => c.classList.remove('drag-target'));
      });
      card.addEventListener('dragover', (e) => {
        e.preventDefault();
        if (dragImgIdx !== null && Number(card.getAttribute('data-idx')) !== dragImgIdx) {
          card.classList.add('drag-target');
        }
      });
      card.addEventListener('dragleave', () => {
        card.classList.remove('drag-target');
      });
      card.addEventListener('drop', (e) => {
        e.preventDefault();
        card.classList.remove('drag-target');
        const targetIdx = Number(card.getAttribute('data-idx'));
        if (dragImgIdx !== null && dragImgIdx !== targetIdx) {
          const [moved] = state.imgFiles.splice(dragImgIdx, 1);
          state.imgFiles.splice(targetIdx, 0, moved);
          dragImgIdx = null;
          clearResult();
          renderWorkspace();
        }
      });
    });

    document.querySelectorAll('.btn-img-rm').forEach((b) =>
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(b.getAttribute('data-idx'));
        const removed = state.imgFiles.splice(idx, 1)[0];
        if (removed?.previewUrl) URL.revokeObjectURL(removed.previewUrl);
        clearResult();
        renderWorkspace();
      })
    );
    document.getElementById('btn-img-clear')?.addEventListener('click', () => {
      state.imgFiles.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });
      state.imgFiles = [];
      clearResult();
      renderWorkspace();
    });
    document.getElementById('img-page-size')?.addEventListener('change', (e) => {
      state.imgOptions.pageSize = e.target.value;
    });
    document.getElementById('img-margin')?.addEventListener('change', (e) => {
      state.imgOptions.margin = e.target.value;
    });
    document.getElementById('btn-run-img-pdf')?.addEventListener('click', () => {
      runTask('Converting images to PDF locally...', (onProg) =>
        window.PdfTools.imagesToPdf(
          state.imgFiles.map((item) => item.file),
          state.imgOptions,
          onProg
        )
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

    // 7. SIGN PDF EVENTS
    bindDropzone('dz-sign', async (files) => {
      const file = files[0];
      if (!file) return;
      clearResult();
      state.busy = true;
      state.progressText = 'Loading PDF page preview...';
      renderWorkspace();
      try {
        const bytes = await file.arrayBuffer();
        const previewInfo = await window.PdfTools.renderSinglePagePreview(bytes, 1, 460);
        state.signData.file = file;
        state.signData.bytes = bytes;
        state.signData.currentPage = 1;
        state.signData.totalPages = previewInfo.totalPages;
        state.signData.previewInfo = previewInfo;
      } catch (err) {
        state.error = err?.message || 'Unable to load PDF for signing.';
      }
      state.busy = false;
      state.progressText = '';
      renderWorkspace();
    });

    if (state.activeTool === 'sign' && state.signData.previewInfo) {
      paintSignCanvas();
    }

    document.getElementById('btn-sign-reset')?.addEventListener('click', () => {
      state.signData.file = null;
      state.signData.bytes = null;
      state.signData.previewInfo = null;
      clearResult();
      renderWorkspace();
    });

    const loadSignPage = async (pageNum) => {
      const sg = state.signData;
      sg.currentPage = Math.min(sg.totalPages, Math.max(1, pageNum));
      sg.previewInfo = await window.PdfTools.renderSinglePagePreview(sg.bytes, sg.currentPage, 460);
      renderWorkspace();
    };
    document.getElementById('btn-sign-prev')?.addEventListener('click', () => loadSignPage(state.signData.currentPage - 1));
    document.getElementById('btn-sign-next')?.addEventListener('click', () => loadSignPage(state.signData.currentPage + 1));

    document.querySelectorAll('.sig-tab[data-sig-mode]').forEach((tab) =>
      tab.addEventListener('click', () => {
        state.signData.mode = tab.getAttribute('data-sig-mode');
        renderWorkspace();
      })
    );

    document.getElementById('sig-color')?.addEventListener('input', (e) => {
      state.signData.color = e.target.value;
    });

    // Draw pad pointer events
    const drawPad = document.getElementById('sig-draw-pad');
    if (drawPad) {
      const dCtx = drawPad.getContext('2d');
      let drawing = false;
      const getPos = (e) => {
        const rect = drawPad.getBoundingClientRect();
        return {
          x: ((e.clientX - rect.left) / rect.width) * drawPad.width,
          y: ((e.clientY - rect.top) / rect.height) * drawPad.height
        };
      };
      drawPad.addEventListener('pointerdown', (e) => {
        drawing = true;
        drawPad.setPointerCapture(e.pointerId);
        const pos = getPos(e);
        dCtx.strokeStyle = state.signData.color || '#0f172a';
        dCtx.lineWidth = 3.2;
        dCtx.lineCap = 'round';
        dCtx.lineJoin = 'round';
        dCtx.beginPath();
        dCtx.moveTo(pos.x, pos.y);
      });
      drawPad.addEventListener('pointermove', (e) => {
        if (!drawing) return;
        const pos = getPos(e);
        dCtx.lineTo(pos.x, pos.y);
        dCtx.stroke();
      });
      const finishStroke = async () => {
        if (!drawing) return;
        drawing = false;
        const captured = await canvasToTrimmedPng(drawPad);
        if (captured) {
          state.signData.sigDataUrl = captured.dataUrl;
          state.signData.sigBytes = captured.bytes;
          const imgHtml = `<img src="${captured.dataUrl}" alt="Signature preview" />`;
          const box = document.getElementById('sign-overlay-box');
          if (box) box.innerHTML = imgHtml;
          updateSignatureOverlayPosition();
          const btn = document.getElementById('btn-run-sign');
          if (btn) btn.disabled = false;
        }
      };
      drawPad.addEventListener('pointerup', finishStroke);
      drawPad.addEventListener('pointercancel', finishStroke);

      document.getElementById('btn-sig-clear')?.addEventListener('click', () => {
        dCtx.clearRect(0, 0, drawPad.width, drawPad.height);
        state.signData.sigDataUrl = null;
        state.signData.sigBytes = null;
        updateSignatureOverlayPosition();
        const btn = document.getElementById('btn-run-sign');
        if (btn) btn.disabled = true;
      });
      document.getElementById('btn-sig-use-draw')?.addEventListener('click', async () => {
        const captured = await canvasToTrimmedPng(drawPad);
        if (captured) {
          state.signData.sigDataUrl = captured.dataUrl;
          state.signData.sigBytes = captured.bytes;
          renderWorkspace();
        }
      });
    }

    // Typed signature
    document.getElementById('sig-typed-input')?.addEventListener('input', (e) => {
      state.signData.typedText = e.target.value;
    });
    document.getElementById('sig-typed-font')?.addEventListener('change', (e) => {
      state.signData.typedFont = e.target.value;
    });
    document.getElementById('btn-sig-use-typed')?.addEventListener('click', async () => {
      const sg = state.signData;
      const res = await generateTypedSignature(sg.typedText, sg.typedFont, sg.color);
      if (res) {
        sg.sigDataUrl = res.dataUrl;
        sg.sigBytes = res.bytes;
        renderWorkspace();
      }
    });

    // Uploaded signature image
    document.getElementById('sig-upload-input')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      try {
        const img = new Image();
        await new Promise((res, rej) => {
          img.onload = res;
          img.onerror = rej;
          img.src = url;
        });
        const c = document.createElement('canvas');
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        c.getContext('2d').drawImage(img, 0, 0);
        const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
        state.signData.sigDataUrl = c.toDataURL('image/png');
        state.signData.sigBytes = new Uint8Array(await blob.arrayBuffer());
        renderWorkspace();
      } finally {
        URL.revokeObjectURL(url);
      }
    });

    // Draggable signature placement box on preview page
    const sigBox = document.getElementById('sign-overlay-box');
    const signWrap = document.getElementById('sign-preview-wrap');
    if (sigBox && signWrap) {
      let draggingSig = false;
      let startX = 0, startY = 0, baseXPct = 0, baseYPct = 0;
      sigBox.addEventListener('pointerdown', (e) => {
        draggingSig = true;
        sigBox.setPointerCapture(e.pointerId);
        startX = e.clientX;
        startY = e.clientY;
        baseXPct = state.signData.xPct;
        baseYPct = state.signData.yPct;
      });
      sigBox.addEventListener('pointermove', (e) => {
        if (!draggingSig) return;
        const rect = signWrap.getBoundingClientRect();
        const dx = (e.clientX - startX) / rect.width;
        const dy = (e.clientY - startY) / rect.height;
        state.signData.xPct = Math.min(Math.max(0, baseXPct + dx), 1 - state.signData.widthPct);
        state.signData.yPct = Math.min(Math.max(0, baseYPct + dy), 0.92);
        updateSignatureOverlayPosition();
      });
      const stopDragSig = () => {
        draggingSig = false;
      };
      sigBox.addEventListener('pointerup', stopDragSig);
      sigBox.addEventListener('pointercancel', stopDragSig);
    }

    document.getElementById('sig-width')?.addEventListener('input', (e) => {
      state.signData.widthPct = Number(e.target.value);
      document.getElementById('sig-width-val').textContent = `${Math.round(state.signData.widthPct * 100)}%`;
      updateSignatureOverlayPosition();
    });
    document.getElementById('sig-all-pages')?.addEventListener('change', (e) => {
      state.signData.applyAllPages = e.target.checked;
    });
    document.getElementById('btn-run-sign')?.addEventListener('click', () => {
      const sg = state.signData;
      const targetPages = sg.applyAllPages
        ? Array.from({ length: sg.totalPages }, (_, i) => i + 1)
        : [sg.currentPage];
      const placements = targetPages.map((pageNumber) => ({
        pageNumber,
        pngBytes: sg.sigBytes,
        xPct: sg.xPct,
        yPct: sg.yPct,
        wPct: sg.widthPct
      }));
      runTask('Embedding signature locally...', (onProg) =>
        window.PdfTools.signPdf(sg.bytes, sg.file.name, placements, onProg)
      );
    });

    // 8. PAGE NUMBERS EVENTS
    bindDropzone('dz-pn', async (files) => {
      const file = files[0];
      if (!file) return;
      clearResult();
      try {
        const bytes = await file.arrayBuffer();
        const pageCount = await window.PdfTools.getPdfPageCount(file);
        state.pageNumbersData.file = file;
        state.pageNumbersData.bytes = bytes;
        state.pageNumbersData.pageCount = pageCount;
        state.pageNumbersData.startPage = 1;
      } catch (err) {
        state.error = err?.message || 'Unable to read this PDF.';
      }
      renderWorkspace();
    });
    document.getElementById('btn-pn-reset')?.addEventListener('click', () => {
      state.pageNumbersData.file = null;
      state.pageNumbersData.bytes = null;
      clearResult();
      renderWorkspace();
    });
    document.getElementById('pn-format')?.addEventListener('change', (e) => {
      state.pageNumbersData.format = e.target.value;
    });
    document.getElementById('pn-position')?.addEventListener('change', (e) => {
      state.pageNumbersData.position = e.target.value;
    });
    document.getElementById('pn-start')?.addEventListener('change', (e) => {
      state.pageNumbersData.startPage = Number(e.target.value) || 1;
    });
    document.getElementById('pn-size')?.addEventListener('change', (e) => {
      state.pageNumbersData.fontSize = Number(e.target.value) || 11;
    });
    document.getElementById('btn-run-pn')?.addEventListener('click', () => {
      const pn = state.pageNumbersData;
      runTask('Adding page numbers locally...', (onProg) =>
        window.PdfTools.addPageNumbers(pn.bytes, pn.file.name, pn, onProg)
      );
    });

    // 9. STRIP METADATA EVENTS
    bindDropzone('dz-meta', async (files) => {
      const file = files[0];
      if (!file) return;
      clearResult();
      try {
        const info = await window.PdfTools.inspectPdfMetadata(file);
        state.metadataData = {
          file,
          bytes: info.bytes,
          pageCount: info.pageCount,
          fields: info.fields
        };
      } catch (err) {
        state.error = err?.message || 'Unable to read PDF metadata.';
      }
      renderWorkspace();
    });
    document.getElementById('btn-meta-reset')?.addEventListener('click', () => {
      state.metadataData = { file: null, bytes: null, pageCount: 0, fields: null };
      clearResult();
      renderWorkspace();
    });
    document.getElementById('btn-run-meta')?.addEventListener('click', () => {
      const md = state.metadataData;
      runTask('Stripping PDF metadata locally...', (onProg) =>
        window.PdfTools.stripPdfMetadata(md.bytes, md.file.name, onProg)
      );
    });

    // 10. IMAGE COMPRESSOR (TARGET KB) EVENTS
    bindDropzone('dz-img-compress', (files) => {
      if (!files[0]) return;
      state.imgCompressData.file = files[0];
      clearResult();
      renderWorkspace();
    });
    document.getElementById('btn-ic-reset')?.addEventListener('click', () => {
      state.imgCompressData.file = null;
      clearResult();
      renderWorkspace();
    });
    document.querySelectorAll('.btn-ic-preset').forEach((btn) =>
      btn.addEventListener('click', () => {
        state.imgCompressData.targetKb = Number(btn.getAttribute('data-kb')) || 100;
        clearResult();
        renderWorkspace();
      })
    );
    document.getElementById('ic-target-kb')?.addEventListener('input', (e) => {
      state.imgCompressData.targetKb = Math.max(5, Number(e.target.value) || 100);
      const runBtn = document.getElementById('btn-run-ic');
      if (runBtn) runBtn.textContent = `Compress to ≤ ${state.imgCompressData.targetKb} KB`;
    });
    document.getElementById('ic-format')?.addEventListener('change', (e) => {
      state.imgCompressData.format = e.target.value;
    });
    document.getElementById('btn-run-ic')?.addEventListener('click', () => {
      const ic = state.imgCompressData;
      runTask(`Compressing image under ${ic.targetKb} KB...`, (onProg) =>
        window.ImageTools.compressImageToTargetKb(ic.file, ic, onProg)
      );
    });

    // 11. CONVERT & RESIZE IMAGES EVENTS
    const handleConvertImgs = (files) => {
      const valid = files.filter((f) => f.type.startsWith('image/'));
      if (!valid.length) {
        state.error = 'Please choose PNG, JPG, or WebP images.';
        renderWorkspace();
        return;
      }
      clearResult();
      state.imgConvertData.files.push(...valid);
      renderWorkspace();
    };
    bindDropzone('dz-img-convert', handleConvertImgs);
    bindDropzone('dz-img-convert-add', handleConvertImgs);
    document.querySelectorAll('.btn-cv-rm').forEach((b) =>
      b.addEventListener('click', () => {
        state.imgConvertData.files.splice(Number(b.getAttribute('data-idx')), 1);
        clearResult();
        renderWorkspace();
      })
    );
    document.getElementById('cv-format')?.addEventListener('change', (e) => {
      state.imgConvertData.format = e.target.value;
    });
    document.getElementById('cv-resize-mode')?.addEventListener('change', (e) => {
      state.imgConvertData.resizeMode = e.target.value;
      renderWorkspace();
    });
    document.getElementById('cv-percent')?.addEventListener('input', (e) => {
      state.imgConvertData.percent = Number(e.target.value) || 50;
    });
    document.getElementById('cv-width')?.addEventListener('input', (e) => {
      state.imgConvertData.targetWidth = Number(e.target.value) || 1200;
    });
    document.getElementById('cv-quality')?.addEventListener('input', (e) => {
      state.imgConvertData.quality = Number(e.target.value) || 0.9;
      const lbl = e.target.previousElementSibling;
      if (lbl) lbl.textContent = `Quality (${Math.round(state.imgConvertData.quality * 100)}%)`;
    });
    document.getElementById('btn-run-cv')?.addEventListener('click', () => {
      const cv = state.imgConvertData;
      runTask('Converting & resizing images locally...', (onProg) =>
        window.ImageTools.convertAndResizeImages(cv.files, cv, onProg)
      );
    });

    // 12. REMOVE PHOTO EXIF EVENTS
    bindDropzone('dz-img-exif', async (files) => {
      const file = files[0];
      if (!file) return;
      clearResult();
      try {
        const info = await window.ImageTools.inspectImageExif(file);
        state.imgExifData = { file, info };
      } catch (err) {
        state.error = err?.message || 'Unable to inspect image metadata.';
      }
      renderWorkspace();
    });
    document.getElementById('btn-exif-reset')?.addEventListener('click', () => {
      state.imgExifData = { file: null, info: null };
      clearResult();
      renderWorkspace();
    });
    document.getElementById('btn-run-exif')?.addEventListener('click', () => {
      runTask('Removing EXIF & GPS metadata locally...', (onProg) =>
        window.ImageTools.stripImageExif(state.imgExifData.file, onProg)
      );
    });

    // 13. ZIP CREATOR & EXTRACTOR EVENTS
    document.querySelectorAll('.sig-tab[data-zip-mode]').forEach((tab) =>
      tab.addEventListener('click', () => {
        state.zipData.mode = tab.getAttribute('data-zip-mode');
        clearResult();
        renderWorkspace();
      })
    );
    const handleZipCreateFiles = (files) => {
      if (!files.length) return;
      clearResult();
      state.zipData.createFiles.push(...files);
      renderWorkspace();
    };
    bindDropzone('dz-zip-create', handleZipCreateFiles);
    bindDropzone('dz-zip-create-add', handleZipCreateFiles);
    document.querySelectorAll('.btn-zip-rm').forEach((b) =>
      b.addEventListener('click', () => {
        state.zipData.createFiles.splice(Number(b.getAttribute('data-idx')), 1);
        clearResult();
        renderWorkspace();
      })
    );
    document.getElementById('zip-archive-name')?.addEventListener('input', (e) => {
      state.zipData.archiveName = e.target.value;
    });
    document.getElementById('btn-run-zip-create')?.addEventListener('click', () => {
      const zd = state.zipData;
      runTask('Packing files into ZIP locally...', (onProg) =>
        window.UtilityTools.createZipFromFiles(zd.createFiles, zd.archiveName, 6, onProg)
      );
    });

    bindDropzone('dz-zip-extract', async (files) => {
      const file = files[0];
      if (!file) return;
      clearResult();
      try {
        const info = await window.UtilityTools.inspectZipFile(file);
        state.zipData.extractFile = file;
        state.zipData.entries = info.entries;
      } catch (err) {
        state.error = err?.message || 'Unable to read this ZIP archive.';
      }
      renderWorkspace();
    });
    document.getElementById('btn-zip-extract-reset')?.addEventListener('click', () => {
      state.zipData.extractFile = null;
      state.zipData.entries = [];
      clearResult();
      renderWorkspace();
    });
    document.querySelectorAll('.btn-zip-extract-item').forEach((btn) =>
      btn.addEventListener('click', async () => {
        const entry = state.zipData.entries[Number(btn.getAttribute('data-idx'))];
        if (!entry) return;
        const blob = await window.UtilityTools.extractZipEntryBlob(entry);
        const filename = entry.name.split('/').pop() || 'extracted-file';
        triggerDownload(blob, filename);
      })
    );

    // 14. QR CODE GENERATOR EVENTS
    if (state.activeTool === 'qr-generator') {
      updateQrPreview();
    }
    document.querySelectorAll('.sig-tab[data-qr-mode]').forEach((tab) =>
      tab.addEventListener('click', () => {
        state.qrData.mode = tab.getAttribute('data-qr-mode');
        renderWorkspace();
      })
    );
    document.getElementById('qr-text-input')?.addEventListener('input', (e) => {
      state.qrData.text = e.target.value;
      updateQrPreview();
    });
    document.getElementById('qr-wifi-ssid')?.addEventListener('input', (e) => {
      state.qrData.wifiSsid = e.target.value;
      updateQrPreview();
    });
    document.getElementById('qr-wifi-pass')?.addEventListener('input', (e) => {
      state.qrData.wifiPass = e.target.value;
      updateQrPreview();
    });
    document.getElementById('qr-wifi-sec')?.addEventListener('change', (e) => {
      state.qrData.wifiSec = e.target.value;
      updateQrPreview();
    });
    document.getElementById('qr-fg')?.addEventListener('input', (e) => {
      state.qrData.fgColor = e.target.value;
      updateQrPreview();
    });
    document.getElementById('qr-bg')?.addEventListener('input', (e) => {
      state.qrData.bgColor = e.target.value;
      updateQrPreview();
    });
    document.getElementById('qr-ecl')?.addEventListener('change', (e) => {
      state.qrData.ecl = e.target.value;
      updateQrPreview();
    });

    const exportQr = async (format) => {
      const q = state.qrData;
      const payload =
        q.mode === 'wifi'
          ? window.UtilityTools.buildWifiPayload({ ssid: q.wifiSsid, password: q.wifiPass, security: q.wifiSec })
          : q.text;
      try {
        const out = window.UtilityTools.generateQrOutputs(payload, {
          fgColor: q.fgColor,
          bgColor: q.bgColor,
          ecl: q.ecl,
          size: 512
        });
        if (format === 'svg') {
          triggerDownload(out.svgBlob, 'filecrate-qr.svg');
        } else {
          const blob = await new Promise((res) => out.canvas.toBlob(res, 'image/png'));
          triggerDownload(blob, 'filecrate-qr.png');
        }
      } catch (err) {
        state.error = err?.message || 'Could not generate QR code.';
        renderWorkspace();
      }
    };
    document.getElementById('btn-qr-dl-png')?.addEventListener('click', () => exportQr('png'));
    document.getElementById('btn-qr-dl-svg')?.addEventListener('click', () => exportQr('svg'));

    // 15. CSV <-> JSON & MARKDOWN -> PDF EVENTS
    document.querySelectorAll('.sig-tab[data-dc-mode]').forEach((tab) =>
      tab.addEventListener('click', () => {
        const nextMode = tab.getAttribute('data-dc-mode');
        state.dataConv.mode = nextMode;
        state.dataConv.outputText = '';
        clearResult();
        if (nextMode === 'csv-to-json') {
          state.dataConv.inputText = 'name,role,city\nAlice,Designer,Mumbai\nBob,Developer,Pune';
        } else if (nextMode === 'json-to-csv') {
          state.dataConv.inputText = '[\n  { "name": "Alice", "role": "Designer", "city": "Mumbai" },\n  { "name": "Bob", "role": "Developer", "city": "Pune" }\n]';
        } else {
          state.dataConv.inputText = '# Project Notes\n\n## Highlights\n- 100% browser-based\n- Zero server uploads\n\n> Exported cleanly via FileCrate.';
        }
        renderWorkspace();
      })
    );

    document.getElementById('dc-input')?.addEventListener('input', (e) => {
      state.dataConv.inputText = e.target.value;
    });
    document.getElementById('dc-md-title')?.addEventListener('input', (e) => {
      state.dataConv.mdTitle = e.target.value;
    });
    document.getElementById('btn-dc-sample')?.addEventListener('click', () => {
      const m = state.dataConv.mode;
      if (m === 'csv-to-json') {
        state.dataConv.inputText = 'id,product,price,in_stock\n1,Notebook,12.5,true\n2,Pen Pack,4.25,false';
      } else if (m === 'json-to-csv') {
        state.dataConv.inputText = '[\n  { "id": 1, "product": "Notebook", "price": 12.5, "in_stock": true },\n  { "id": 2, "product": "Pen Pack", "price": 4.25, "in_stock": false }\n]';
      } else {
        state.dataConv.inputText = '# Weekly Summary\n\n## Completed\n- Launched FileCrate offline tools\n- Added CSV, JSON, and Markdown utilities\n\n---\n\n> Ready for sharing.';
      }
      state.dataConv.outputText = '';
      renderWorkspace();
    });
    document.getElementById('dc-file-input')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      state.dataConv.inputText = await file.text();
      state.dataConv.outputText = '';
      renderWorkspace();
    });

    document.getElementById('btn-run-dc-convert')?.addEventListener('click', () => {
      clearResult();
      try {
        const dc = state.dataConv;
        dc.outputText =
          dc.mode === 'csv-to-json'
            ? window.UtilityTools.csvToJson(dc.inputText)
            : window.UtilityTools.jsonToCsv(dc.inputText);
      } catch (err) {
        state.error = err?.message || 'Conversion failed.';
      }
      renderWorkspace();
    });

    document.getElementById('btn-dc-copy')?.addEventListener('click', async () => {
      if (!state.dataConv.outputText) return;
      await navigator.clipboard?.writeText(state.dataConv.outputText);
      const btn = document.getElementById('btn-dc-copy');
      if (btn) {
        btn.textContent = 'Copied!';
        setTimeout(() => {
          btn.textContent = 'Copy';
        }, 1200);
      }
    });

    document.getElementById('btn-dc-dl')?.addEventListener('click', () => {
      const dc = state.dataConv;
      if (!dc.outputText) return;
      const isJson = dc.mode === 'csv-to-json';
      const blob = new Blob([dc.outputText], { type: isJson ? 'application/json' : 'text/csv' });
      triggerDownload(blob, isJson ? 'converted.json' : 'converted.csv');
    });

    document.getElementById('btn-run-dc-md')?.addEventListener('click', () => {
      const dc = state.dataConv;
      runTask('Rendering Markdown to PDF locally...', (onProg) =>
        window.UtilityTools.markdownToPdf(dc.inputText, dc.mdTitle, onProg)
      );
    });

    // 16. PASSPORT & PHOTO CROPPER EVENTS
    bindDropzone('dz-img-crop', async (files) => {
      const file = files[0];
      if (!file) return;
      clearResult();
      try {
        const imgEl = await window.ImageTools.loadImageFromFile(file);
        state.imgCropData.file = file;
        state.imgCropData.imgEl = imgEl;
        state.imgCropData.rotateDeg = 0;
        state.imgCropData.flipH = false;
        applyCropPresetToBox(state.imgCropData.preset);
      } catch (err) {
        state.error = err?.message || 'Unable to load image.';
      }
      renderWorkspace();
    });

    if (state.activeTool === 'img-crop' && state.imgCropData.imgEl) {
      paintCropCanvas();
    }

    document.getElementById('btn-crop-reset')?.addEventListener('click', () => {
      state.imgCropData.file = null;
      state.imgCropData.imgEl = null;
      clearResult();
      renderWorkspace();
    });
    document.getElementById('btn-crop-rot')?.addEventListener('click', () => {
      state.imgCropData.rotateDeg = (state.imgCropData.rotateDeg + 90) % 360;
      applyCropPresetToBox(state.imgCropData.preset);
      renderWorkspace();
    });
    document.getElementById('btn-crop-flip')?.addEventListener('click', () => {
      state.imgCropData.flipH = !state.imgCropData.flipH;
      renderWorkspace();
    });
    document.getElementById('crop-preset')?.addEventListener('change', (e) => {
      applyCropPresetToBox(e.target.value);
      renderWorkspace();
    });
    document.getElementById('crop-format')?.addEventListener('change', (e) => {
      state.imgCropData.format = e.target.value;
    });
    document.getElementById('crop-scale')?.addEventListener('input', (e) => {
      const ic = state.imgCropData;
      const newW = Number(e.target.value);
      const cfg = getCropAspectAndOutput(ic.preset);
      ic.cropW = newW;
      if (cfg.ratio > 0 && ic.imgEl) {
        const swap = ic.rotateDeg === 90 || ic.rotateDeg === 270;
        const imgW = swap ? ic.imgEl.naturalHeight : ic.imgEl.naturalWidth;
        const imgH = swap ? ic.imgEl.naturalWidth : ic.imgEl.naturalHeight;
        const ch = (newW * (imgW / imgH)) / cfg.ratio;
        if (ch <= 1) {
          ic.cropH = ch;
        } else {
          ic.cropH = 1;
          ic.cropW = cfg.ratio / (imgW / imgH);
        }
      }
      ic.cropX = Math.min(ic.cropX, 1 - ic.cropW);
      ic.cropY = Math.min(ic.cropY, 1 - ic.cropH);
      document.getElementById('crop-scale-val').textContent = `${Math.round(ic.cropW * 100)}%`;
      updateCropBoxOverlay();
    });
    document.getElementById('crop-height-scale')?.addEventListener('input', (e) => {
      const ic = state.imgCropData;
      ic.cropH = Number(e.target.value);
      ic.cropY = Math.min(ic.cropY, 1 - ic.cropH);
      document.getElementById('crop-height-val').textContent = `${Math.round(ic.cropH * 100)}%`;
      updateCropBoxOverlay();
    });

    const cropBox = document.getElementById('crop-box-overlay');
    const cropStage = document.getElementById('crop-stage-wrap');
    if (cropBox && cropStage) {
      let draggingCrop = false;
      let sx = 0, sy = 0, bx = 0, by = 0;
      cropBox.addEventListener('pointerdown', (e) => {
        draggingCrop = true;
        cropBox.setPointerCapture(e.pointerId);
        sx = e.clientX;
        sy = e.clientY;
        bx = state.imgCropData.cropX;
        by = state.imgCropData.cropY;
      });
      cropBox.addEventListener('pointermove', (e) => {
        if (!draggingCrop) return;
        const rect = cropStage.getBoundingClientRect();
        const ic = state.imgCropData;
        ic.cropX = Math.min(1 - ic.cropW, Math.max(0, bx + (e.clientX - sx) / rect.width));
        ic.cropY = Math.min(1 - ic.cropH, Math.max(0, by + (e.clientY - sy) / rect.height));
        updateCropBoxOverlay();
      });
      const stopCrop = () => {
        draggingCrop = false;
      };
      cropBox.addEventListener('pointerup', stopCrop);
      cropBox.addEventListener('pointercancel', stopCrop);
    }

    document.getElementById('btn-run-crop')?.addEventListener('click', () => {
      const ic = state.imgCropData;
      runTask('Cropping & transforming photo locally...', (onProg) =>
        window.ImageTools.cropAndTransformImage(ic.file, ic, onProg)
      );
    });

    // 17. SHA-256 FILE CHECKER EVENTS
    bindDropzone('dz-hash', async (files) => {
      const file = files[0];
      if (!file) return;
      clearResult();
      state.busy = true;
      state.progressText = 'Computing SHA-256 / SHA-512 locally...';
      renderWorkspace();
      try {
        const hashes = await window.UtilityTools.computeFileHashes(file);
        state.hashData = { file, hashes, expected: '' };
        recordPrivacyUsage(file.size);
      } catch (err) {
        state.error = err?.message || 'Unable to hash this file.';
      }
      state.busy = false;
      state.progressText = '';
      renderWorkspace();
    });
    document.getElementById('btn-hash-reset')?.addEventListener('click', () => {
      state.hashData = { file: null, hashes: null, expected: '' };
      clearResult();
      renderWorkspace();
    });
    document.querySelectorAll('.btn-copy-hash').forEach((btn) =>
      btn.addEventListener('click', async () => {
        const h = btn.getAttribute('data-hash');
        await navigator.clipboard?.writeText(h);
        btn.textContent = 'Copied!';
        setTimeout(() => (btn.textContent = 'Copy'), 1200);
      })
    );
    document.getElementById('hash-expected-input')?.addEventListener('input', (e) => {
      state.hashData.expected = e.target.value;
      const slot = document.getElementById('hash-verify-slot');
      if (!slot) return;
      const expectedClean = e.target.value.trim().toLowerCase();
      if (!expectedClean) {
        slot.innerHTML = '';
        return;
      }
      const matchedAlg = Object.entries(state.hashData.hashes || {}).find(([, v]) => v.toLowerCase() === expectedClean)?.[0];
      slot.innerHTML = matchedAlg
        ? `<div class="hash-verify-box match">✓ Verified Match! Matches ${escapeHtml(matchedAlg)} checksum.</div>`
        : `<div class="hash-verify-box mismatch">✕ Mismatch: Does not match SHA-256, SHA-512, SHA-384, or SHA-1.</div>`;
    });

    // 18. TEXT DIFF, COUNTER & BASE64 EVENTS
    document.querySelectorAll('.sig-tab[data-tt-mode]').forEach((tab) =>
      tab.addEventListener('click', () => {
        state.textToolData.mode = tab.getAttribute('data-tt-mode');
        clearResult();
        renderWorkspace();
      })
    );
    document.getElementById('tt-diff-a')?.addEventListener('input', (e) => {
      state.textToolData.diffA = e.target.value;
    });
    document.getElementById('tt-diff-b')?.addEventListener('input', (e) => {
      state.textToolData.diffB = e.target.value;
    });
    document.getElementById('btn-tt-run-diff')?.addEventListener('click', () => {
      const tt = state.textToolData;
      tt.diffResult = window.UtilityTools.computeLineDiff(tt.diffA, tt.diffB);
      renderWorkspace();
    });
    document.getElementById('tt-counter-input')?.addEventListener('input', (e) => {
      state.textToolData.counterText = e.target.value;
      const st = window.UtilityTools.computeTextStats(e.target.value);
      const pills = document.getElementById('tt-stats-pills');
      if (pills) {
        pills.innerHTML = `
          <span class="stat-pill">${st.words} Words</span>
          <span class="stat-pill">${st.chars} Characters</span>
          <span class="stat-pill">${st.charsNoSpaces} No-Space Chars</span>
          <span class="stat-pill">${st.lines} Lines</span>
          <span class="stat-pill">~${st.readingMins} min read</span>
        `;
      }
    });
    document.querySelectorAll('.btn-tt-case').forEach((btn) =>
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-case');
        let txt = state.textToolData.counterText || '';
        if (mode === 'upper') txt = txt.toUpperCase();
        if (mode === 'lower') txt = txt.toLowerCase();
        if (mode === 'title') txt = txt.replace(/\b\w/g, (c) => c.toUpperCase());
        state.textToolData.counterText = txt;
        renderWorkspace();
      })
    );
    document.getElementById('btn-tt-copy-counter')?.addEventListener('click', async () => {
      await navigator.clipboard?.writeText(state.textToolData.counterText || '');
      const b = document.getElementById('btn-tt-copy-counter');
      if (b) {
        b.textContent = 'Copied!';
        setTimeout(() => (b.textContent = 'Copy Text'), 1200);
      }
    });
    document.getElementById('tt-b64-in')?.addEventListener('input', (e) => {
      state.textToolData.b64Input = e.target.value;
    });
    document.getElementById('btn-tt-b64-enc')?.addEventListener('click', () => {
      clearResult();
      state.textToolData.b64Output = window.UtilityTools.encodeBase64Utf8(state.textToolData.b64Input);
      renderWorkspace();
    });
    document.getElementById('btn-tt-b64-dec')?.addEventListener('click', () => {
      clearResult();
      try {
        state.textToolData.b64Output = window.UtilityTools.decodeBase64Utf8(state.textToolData.b64Input);
      } catch {
        state.error = 'Invalid Base64 string.';
      }
      renderWorkspace();
    });
    document.getElementById('btn-tt-b64-copy')?.addEventListener('click', async () => {
      if (!state.textToolData.b64Output) return;
      await navigator.clipboard?.writeText(state.textToolData.b64Output);
      const b = document.getElementById('btn-tt-b64-copy');
      if (b) {
        b.textContent = 'Copied!';
        setTimeout(() => (b.textContent = 'Copy'), 1200);
      }
    });

    // 19. CLEAR TEXT & DOCUMENT IMAGE ENHANCER EVENTS
    bindDropzone('dz-img-enhance', async (files) => {
      const file = files[0];
      if (!file) return;
      clearResult();
      try {
        const imgEl = await window.ImageTools.loadImageFromFile(file);
        state.imgEnhanceData.file = file;
        state.imgEnhanceData.imgEl = imgEl;
        state.imgEnhanceData.showOriginal = false;
      } catch (err) {
        state.error = err?.message || 'Unable to load image.';
      }
      renderWorkspace();
    });

    if (state.activeTool === 'img-enhance' && state.imgEnhanceData.imgEl) {
      paintEnhancePreview();
    }

    document.getElementById('btn-ie-reset')?.addEventListener('click', () => {
      state.imgEnhanceData.file = null;
      state.imgEnhanceData.imgEl = null;
      clearResult();
      renderWorkspace();
    });
    document.getElementById('btn-ie-toggle-orig')?.addEventListener('click', () => {
      state.imgEnhanceData.showOriginal = !state.imgEnhanceData.showOriginal;
      const btn = document.getElementById('btn-ie-toggle-orig');
      if (btn) btn.textContent = state.imgEnhanceData.showOriginal ? 'Show Enhanced' : 'Compare Original';
      paintEnhancePreview();
    });
    document.querySelectorAll('.sig-tab[data-ie-mode]').forEach((tab) =>
      tab.addEventListener('click', () => {
        state.imgEnhanceData.scanMode = tab.getAttribute('data-ie-mode');
        state.imgEnhanceData.showOriginal = false;
        renderWorkspace();
      })
    );
    document.getElementById('ie-sharpen')?.addEventListener('input', (e) => {
      state.imgEnhanceData.sharpen = Number(e.target.value);
      state.imgEnhanceData.showOriginal = false;
      document.getElementById('ie-sharpen-val').textContent = `${state.imgEnhanceData.sharpen}x`;
      paintEnhancePreview();
    });
    document.getElementById('ie-bias')?.addEventListener('input', (e) => {
      state.imgEnhanceData.thresholdBias = Number(e.target.value);
      state.imgEnhanceData.showOriginal = false;
      document.getElementById('ie-bias-val').textContent = `${state.imgEnhanceData.thresholdBias}`;
      paintEnhancePreview();
    });
    document.getElementById('ie-contrast')?.addEventListener('input', (e) => {
      state.imgEnhanceData.contrast = Number(e.target.value);
      state.imgEnhanceData.showOriginal = false;
      document.getElementById('ie-contrast-val').textContent = `${Math.round(state.imgEnhanceData.contrast * 100)}%`;
      paintEnhancePreview();
    });
    document.getElementById('ie-upscale')?.addEventListener('change', (e) => {
      state.imgEnhanceData.upscale2x = e.target.checked;
      state.imgEnhanceData.showOriginal = false;
      paintEnhancePreview();
    });
    document.getElementById('ie-format')?.addEventListener('change', (e) => {
      state.imgEnhanceData.format = e.target.value;
    });
    document.getElementById('btn-run-ie')?.addEventListener('click', () => {
      const ie = state.imgEnhanceData;
      runTask('Enhancing text clarity locally...', (onProg) =>
        window.ImageTools.enhanceTextImage(ie.file, ie, onProg)
      );
    });

    // 20. UNIVERSAL DOCUMENT CONVERTER EVENTS
    bindDropzone('dz-p2w', (files) => {
      if (!files[0]) return;
      state.docConvData.pdfToWordFile = files[0];
      clearResult();
      renderWorkspace();
    });
    document.getElementById('btn-p2w-reset')?.addEventListener('click', () => {
      state.docConvData.pdfToWordFile = null;
      clearResult();
      renderWorkspace();
    });
    document.getElementById('btn-run-p2w')?.addEventListener('click', () => {
      runTask('Converting PDF to Word (.docx) locally...', (onProg) =>
        window.DocConverters.pdfToDocx(state.docConvData.pdfToWordFile, onProg)
      );
    });

    bindDropzone('dz-w2p', (files) => {
      if (!files[0]) return;
      state.docConvData.wordToPdfFile = files[0];
      clearResult();
      renderWorkspace();
    });
    document.getElementById('btn-w2p-reset')?.addEventListener('click', () => {
      state.docConvData.wordToPdfFile = null;
      clearResult();
      renderWorkspace();
    });
    document.getElementById('btn-run-w2p')?.addEventListener('click', () => {
      runTask('Converting Word (.docx) to PDF locally...', (onProg) =>
        window.DocConverters.docxToPdf(state.docConvData.wordToPdfFile, onProg)
      );
    });

    bindDropzone('dz-p2csv', (files) => {
      if (!files[0]) return;
      state.docConvData.pdfToCsvFile = files[0];
      clearResult();
      renderWorkspace();
    });
    document.getElementById('btn-p2csv-reset')?.addEventListener('click', () => {
      state.docConvData.pdfToCsvFile = null;
      clearResult();
      renderWorkspace();
    });
    document.getElementById('p2csv-gap')?.addEventListener('change', (e) => {
      state.docConvData.csvGap = Number(e.target.value) || 14;
    });
    document.getElementById('btn-run-p2csv')?.addEventListener('click', () => {
      const dc = state.docConvData;
      runTask('Extracting PDF rows to CSV locally...', (onProg) =>
        window.DocConverters.pdfToCsv(dc.pdfToCsvFile, { columnGap: dc.csvGap }, onProg)
      );
    });

    bindDropzone('dz-p2txt', (files) => {
      if (!files[0]) return;
      state.docConvData.pdfToTextFile = files[0];
      clearResult();
      renderWorkspace();
    });
    document.getElementById('btn-p2txt-reset')?.addEventListener('click', () => {
      state.docConvData.pdfToTextFile = null;
      clearResult();
      renderWorkspace();
    });
    document.getElementById('p2txt-format')?.addEventListener('change', (e) => {
      state.docConvData.textFormat = e.target.value;
    });
    document.getElementById('btn-run-p2txt')?.addEventListener('click', () => {
      const dc = state.docConvData;
      runTask(`Converting PDF to .${dc.textFormat} locally...`, (onProg) =>
        window.DocConverters.pdfToTextFormat(dc.pdfToTextFile, dc.textFormat, onProg)
      );
    });

    // 21. PPTX -> PDF, EXCEL -> PDF, HTML -> PDF, PDF -> PPTX, PDF -> PDF/A
    bindDropzone('dz-pptx2p', (files) => {
      if (!files[0]) return;
      state.docConvData.pptxToPdfFile = files[0];
      clearResult();
      renderWorkspace();
    });
    document.getElementById('btn-pptx2p-reset')?.addEventListener('click', () => {
      state.docConvData.pptxToPdfFile = null;
      clearResult();
      renderWorkspace();
    });
    document.getElementById('btn-run-pptx2p')?.addEventListener('click', () => {
      runTask('Converting PowerPoint (.pptx) to PDF locally...', (onProg) =>
        window.DocConverters.pptxToPdf(state.docConvData.pptxToPdfFile, onProg)
      );
    });

    bindDropzone('dz-xl2p', (files) => {
      if (!files[0]) return;
      state.docConvData.excelToPdfFile = files[0];
      clearResult();
      renderWorkspace();
    });
    document.getElementById('btn-xl2p-reset')?.addEventListener('click', () => {
      state.docConvData.excelToPdfFile = null;
      clearResult();
      renderWorkspace();
    });
    document.getElementById('btn-run-xl2p')?.addEventListener('click', () => {
      runTask('Converting spreadsheet to PDF locally...', (onProg) =>
        window.DocConverters.excelToPdf(state.docConvData.excelToPdfFile, onProg)
      );
    });

    document.getElementById('html2p-input')?.addEventListener('input', (e) => {
      state.docConvData.htmlInput = e.target.value;
    });
    document.getElementById('html2p-title')?.addEventListener('input', (e) => {
      state.docConvData.htmlTitle = e.target.value;
    });
    document.getElementById('html2p-file')?.addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      state.docConvData.htmlInput = await f.text();
      state.docConvData.htmlTitle = f.name.replace(/\.[^/.]+$/, '');
      renderWorkspace();
    });
    document.getElementById('btn-run-html2p')?.addEventListener('click', () => {
      const dc = state.docConvData;
      runTask('Converting HTML to PDF locally...', (onProg) =>
        window.DocConverters.htmlToPdf(dc.htmlInput, dc.htmlTitle, onProg)
      );
    });

    bindDropzone('dz-p2pptx', (files) => {
      if (!files[0]) return;
      state.docConvData.pdfToPptxFile = files[0];
      clearResult();
      renderWorkspace();
    });
    document.getElementById('btn-p2pptx-reset')?.addEventListener('click', () => {
      state.docConvData.pdfToPptxFile = null;
      clearResult();
      renderWorkspace();
    });
    document.getElementById('btn-run-p2pptx')?.addEventListener('click', () => {
      runTask('Converting PDF pages to PowerPoint (.pptx)...', (onProg) =>
        window.DocConverters.pdfToPptx(state.docConvData.pdfToPptxFile, onProg)
      );
    });

    bindDropzone('dz-p2pdfa', (files) => {
      if (!files[0]) return;
      state.docConvData.pdfToPdfaFile = files[0];
      clearResult();
      renderWorkspace();
    });
    document.getElementById('btn-p2pdfa-reset')?.addEventListener('click', () => {
      state.docConvData.pdfToPdfaFile = null;
      clearResult();
      renderWorkspace();
    });
    document.getElementById('btn-run-p2pdfa')?.addEventListener('click', () => {
      runTask('Preparing archival PDF/A locally...', (onProg) =>
        window.DocConverters.pdfToPdfA(state.docConvData.pdfToPdfaFile, onProg)
      );
    });

    // 29. EXAM & VISA PHOTO MAKER EVENTS
    bindDropzone('dz-exam-photo', async (files) => {
      if (!files[0]) return;
      try {
        const img = await window.ImageTools.loadImageFromFile(files[0]);
        state.examPhotoData.file = files[0];
        state.examPhotoData.imgEl = img;
        clearResult();
        renderWorkspace();
      } catch (err) {
        state.error = err.message;
        renderWorkspace();
      }
    });
    document.getElementById('btn-exam-reset')?.addEventListener('click', () => {
      state.examPhotoData.file = null;
      state.examPhotoData.imgEl = null;
      clearResult();
      renderWorkspace();
    });
    document.getElementById('exam-preset')?.addEventListener('change', (e) => {
      const key = e.target.value;
      const p = window.ImageTools.EXAM_PRESETS?.[key];
      state.examPhotoData.preset = key;
      if (p) {
        state.examPhotoData.width = p.width;
        state.examPhotoData.height = p.height;
        state.examPhotoData.targetKb = p.defaultKb;
      }
      renderWorkspace();
    });
    document.getElementById('exam-target-kb')?.addEventListener('change', (e) => {
      state.examPhotoData.targetKb = Number(e.target.value);
      renderWorkspace();
    });
    document.getElementById('exam-format')?.addEventListener('change', (e) => {
      state.examPhotoData.format = e.target.value;
    });
    document.getElementById('exam-zoom')?.addEventListener('input', (e) => {
      state.examPhotoData.zoom = Number(e.target.value);
      const zv = document.getElementById('exam-zoom-val');
      if (zv) zv.textContent = `${state.examPhotoData.zoom.toFixed(2)}x`;
      paintExamPhotoPreview();
    });
    document.getElementById('exam-pan-x')?.addEventListener('input', (e) => {
      state.examPhotoData.offsetX = Number(e.target.value);
      paintExamPhotoPreview();
    });
    document.getElementById('exam-pan-y')?.addEventListener('input', (e) => {
      state.examPhotoData.offsetY = Number(e.target.value);
      paintExamPhotoPreview();
    });
    document.getElementById('exam-stamp-toggle')?.addEventListener('change', (e) => {
      state.examPhotoData.stampEnabled = e.target.checked;
      document.getElementById('exam-stamp-fields')?.classList.toggle('hidden', !e.target.checked);
      paintExamPhotoPreview();
    });
    document.getElementById('exam-name')?.addEventListener('input', (e) => {
      state.examPhotoData.candidateName = e.target.value;
      paintExamPhotoPreview();
    });
    document.getElementById('exam-date')?.addEventListener('input', (e) => {
      state.examPhotoData.photoDate = e.target.value;
      paintExamPhotoPreview();
    });
    document.getElementById('btn-run-exam-photo')?.addEventListener('click', () => {
      const ep = state.examPhotoData;
      runTask('Generating Exam/Visa Photo locally...', (onProg) =>
        window.ImageTools.createExamPhotoPack(ep.file, ep, onProg)
      );
    });
    if (state.activeTool === 'exam-photo' && state.examPhotoData.imgEl) {
      paintExamPhotoPreview();
    }

    // 30. PERMANENT PDF REDACTOR EVENTS
    const loadRedactPreview = async (pageNum) => {
      const rd = state.redactData;
      rd.currentPage = pageNum;
      rd.previewInfo = await window.PdfTools.renderSinglePagePreview(rd.bytes, pageNum, 560);
      rd.totalPages = rd.previewInfo.totalPages;
      renderWorkspace();
    };
    bindDropzone('dz-redact', async (files) => {
      const f = files[0];
      if (!f) return;
      try {
        clearResult();
        const bytes = await f.arrayBuffer();
        state.redactData.file = f;
        state.redactData.bytes = bytes;
        state.redactData.boxesByPage = {};
        await loadRedactPreview(1);
      } catch (err) {
        state.error = err.message || 'Could not load PDF.';
        renderWorkspace();
      }
    });
    document.getElementById('btn-redact-reset')?.addEventListener('click', () => {
      state.redactData.file = null;
      state.redactData.bytes = null;
      state.redactData.previewInfo = null;
      state.redactData.boxesByPage = {};
      clearResult();
      renderWorkspace();
    });
    document.getElementById('btn-redact-prev')?.addEventListener('click', () => {
      if (state.redactData.currentPage > 1) loadRedactPreview(state.redactData.currentPage - 1);
    });
    document.getElementById('btn-redact-next')?.addEventListener('click', () => {
      if (state.redactData.currentPage < state.redactData.totalPages) loadRedactPreview(state.redactData.currentPage + 1);
    });
    document.getElementById('redact-color')?.addEventListener('change', (e) => {
      state.redactData.color = e.target.value;
      renderRedactOverlayBoxes();
    });
    document.getElementById('btn-redact-undo')?.addEventListener('click', () => {
      const arr = state.redactData.boxesByPage[state.redactData.currentPage];
      if (arr && arr.length) {
        arr.pop();
        renderWorkspace();
      }
    });
    document.getElementById('btn-redact-clear-page')?.addEventListener('click', () => {
      state.redactData.boxesByPage[state.redactData.currentPage] = [];
      renderWorkspace();
    });
    document.getElementById('btn-run-redact')?.addEventListener('click', () => {
      const rd = state.redactData;
      runTask('Permanently flattening redacted pages...', (onProg) =>
        window.PdfTools.redactPdf(rd.file, rd.boxesByPage, { color: rd.color }, onProg)
      );
    });

    const redactStage = document.getElementById('redact-stage');
    if (redactStage) {
      let drawing = false;
      let startX = 0;
      let startY = 0;
      const draft = document.getElementById('redact-draft-box');

      redactStage.addEventListener('pointerdown', (e) => {
        if (e.target.closest('[data-del-box]')) return;
        const rect = redactStage.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        drawing = true;
        startX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        startY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
        redactStage.setPointerCapture?.(e.pointerId);
        if (draft) {
          draft.classList.remove('hidden');
          draft.style.left = `${startX * 100}%`;
          draft.style.top = `${startY * 100}%`;
          draft.style.width = '0%';
          draft.style.height = '0%';
        }
      });

      redactStage.addEventListener('pointermove', (e) => {
        if (!drawing || !draft) return;
        const rect = redactStage.getBoundingClientRect();
        const curX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        const curY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
        const x = Math.min(startX, curX);
        const y = Math.min(startY, curY);
        const w = Math.abs(curX - startX);
        const h = Math.abs(curY - startY);
        draft.style.left = `${x * 100}%`;
        draft.style.top = `${y * 100}%`;
        draft.style.width = `${w * 100}%`;
        draft.style.height = `${h * 100}%`;
      });

      const finishBox = (e) => {
        if (!drawing) return;
        drawing = false;
        draft?.classList.add('hidden');
        const rect = redactStage.getBoundingClientRect();
        const curX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        const curY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
        const x = Math.min(startX, curX);
        const y = Math.min(startY, curY);
        const w = Math.abs(curX - startX);
        const h = Math.abs(curY - startY);
        if (w >= 0.015 && h >= 0.012) {
          const p = state.redactData.currentPage;
          if (!state.redactData.boxesByPage[p]) state.redactData.boxesByPage[p] = [];
          state.redactData.boxesByPage[p].push({ x, y, w, h });
          renderWorkspace();
        }
      };

      redactStage.addEventListener('pointerup', finishBox);
      redactStage.addEventListener('pointercancel', () => {
        drawing = false;
        draft?.classList.add('hidden');
      });
    }
    if (state.activeTool === 'redact' && state.redactData.previewInfo) {
      paintRedactCanvas();
    }

    // 31. OFFLINE FREELANCE / GST INVOICE GENERATOR EVENTS
    const saveInvoiceProfile = () => {
      const inv = state.invoiceData;
      if (!inv.rememberProfile) {
        localStorage.removeItem('filecrate_invoice_profile');
        return;
      }
      try {
        localStorage.setItem(
          'filecrate_invoice_profile',
          JSON.stringify({
            docType: inv.docType,
            currency: inv.currency,
            fromName: inv.fromName,
            fromDetails: inv.fromDetails,
            fromGstin: inv.fromGstin,
            logoDataUrl: inv.logoDataUrl,
            taxPct: inv.taxPct,
            splitGst: inv.splitGst,
            notes: inv.notes
          })
        );
      } catch {
        // Ignore storage quota errors cleanly
      }
    };
    const refreshInvoiceTotalsUi = () => {
      const inv = state.invoiceData;
      const calc = computeInvoiceTotals(inv);
      const subEl = document.getElementById('inv-sum-sub');
      const discRow = document.getElementById('inv-sum-disc-row');
      const discEl = document.getElementById('inv-sum-disc');
      const taxRow = document.getElementById('inv-sum-tax-row');
      const taxLbl = document.getElementById('inv-sum-tax-lbl');
      const taxEl = document.getElementById('inv-sum-tax');
      const totEl = document.getElementById('inv-sum-total');
      if (subEl) subEl.textContent = calc.fmt(calc.subtotal);
      if (discRow && discEl) {
        discRow.classList.toggle('hidden', calc.discPct <= 0);
        discRow.firstElementChild.textContent = `Discount (${calc.discPct}%)`;
        discEl.textContent = `-${calc.fmt(calc.discAmt)}`;
      }
      if (taxRow && taxLbl && taxEl) {
        taxRow.classList.toggle('hidden', calc.taxPct <= 0);
        taxLbl.textContent = inv.splitGst ? `CGST + SGST (${calc.taxPct}%)` : `Tax / GST (${calc.taxPct}%)`;
        taxEl.textContent = calc.fmt(calc.taxAmt);
      }
      if (totEl) totEl.textContent = calc.fmt(calc.total);
    };

    const bindInvField = (id, key, isNum = false) => {
      document.getElementById(id)?.addEventListener('input', (e) => {
        state.invoiceData[key] = isNum ? Number(e.target.value) || 0 : e.target.value;
        saveInvoiceProfile();
        if (isNum) refreshInvoiceTotalsUi();
      });
    };
    document.getElementById('inv-doc-type')?.addEventListener('change', (e) => {
      state.invoiceData.docType = e.target.value;
      saveInvoiceProfile();
    });
    document.getElementById('inv-currency')?.addEventListener('change', (e) => {
      state.invoiceData.currency = e.target.value;
      saveInvoiceProfile();
      refreshInvoiceTotalsUi();
    });
    bindInvField('inv-number', 'invoiceNumber');
    bindInvField('inv-issue-date', 'issueDate');
    bindInvField('inv-due-date', 'dueDate');
    bindInvField('inv-from-name', 'fromName');
    bindInvField('inv-from-details', 'fromDetails');
    bindInvField('inv-from-gstin', 'fromGstin');
    bindInvField('inv-to-name', 'toName');
    bindInvField('inv-to-details', 'toDetails');
    bindInvField('inv-to-gstin', 'toGstin');
    bindInvField('inv-tax-pct', 'taxPct', true);
    bindInvField('inv-disc-pct', 'discountPct', true);
    bindInvField('inv-notes', 'notes');

    document.getElementById('inv-split-gst')?.addEventListener('change', (e) => {
      state.invoiceData.splitGst = e.target.checked;
      saveInvoiceProfile();
      refreshInvoiceTotalsUi();
    });
    document.getElementById('inv-remember')?.addEventListener('change', (e) => {
      state.invoiceData.rememberProfile = e.target.checked;
      saveInvoiceProfile();
    });
    document.getElementById('inv-logo-input')?.addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        state.invoiceData.logoDataUrl = String(reader.result || '');
        saveInvoiceProfile();
        renderWorkspace();
      };
      reader.readAsDataURL(f);
    });
    document.getElementById('btn-inv-clear-logo')?.addEventListener('click', () => {
      state.invoiceData.logoDataUrl = '';
      saveInvoiceProfile();
      renderWorkspace();
    });
    document.getElementById('btn-inv-add-item')?.addEventListener('click', () => {
      state.invoiceData.items.push({ description: '', qty: 1, rate: 0 });
      renderWorkspace();
    });
    document.querySelectorAll('.inv-item-desc').forEach((el) => {
      el.addEventListener('input', (e) => {
        const idx = Number(el.getAttribute('data-idx'));
        if (state.invoiceData.items[idx]) state.invoiceData.items[idx].description = e.target.value;
      });
    });
    document.querySelectorAll('.inv-item-qty').forEach((el) => {
      el.addEventListener('input', (e) => {
        const idx = Number(el.getAttribute('data-idx'));
        if (state.invoiceData.items[idx]) state.invoiceData.items[idx].qty = Number(e.target.value) || 0;
        refreshInvoiceTotalsUi();
      });
    });
    document.querySelectorAll('.inv-item-rate').forEach((el) => {
      el.addEventListener('input', (e) => {
        const idx = Number(el.getAttribute('data-idx'));
        if (state.invoiceData.items[idx]) state.invoiceData.items[idx].rate = Number(e.target.value) || 0;
        refreshInvoiceTotalsUi();
      });
    });
    document.querySelectorAll('.btn-inv-del-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-idx'));
        if (state.invoiceData.items.length > 1) {
          state.invoiceData.items.splice(idx, 1);
          renderWorkspace();
        }
      });
    });
    document.getElementById('btn-run-invoice')?.addEventListener('click', () => {
      saveInvoiceProfile();
      runTask('Generating Invoice PDF locally...', (onProg) =>
        window.DocConverters.generateInvoicePdf(state.invoiceData, onProg)
      );
    });

    // 32. AUTOCAD & PRINT QUEUE PDF COLLECTOR EVENTS
    const appendPdfToCollector = async (jobId, fileObj) => {
      const cd = state.collectorData;
      if (cd.seenJobIds[jobId]) return false;
      cd.seenJobIds[jobId] = true;
      try {
        const res = await window.PdfTools.renderPdfThumbnails(fileObj);
        cd.docsMap[jobId] = res.bytes;
        res.pages.forEach((p) => {
          cd.pages.push({
            docId: jobId,
            docName: fileObj.name.replace(/\.pdf$/i, ''),
            pageNumber: p.pageNumber,
            dataUrl: p.dataUrl,
            rotation: 0,
            selected: true,
            deleted: false
          });
        });
        return true;
      } catch (err) {
        delete cd.seenJobIds[jobId];
        throw err;
      }
    };

    const pollDesktopBridge = async () => {
      const cd = state.collectorData;
      const isDesktopParam = new URLSearchParams(window.location.search).get('desktop') === '1';
      if (!isDesktopParam && !cd.desktopConnected) return;
      try {
        const resp = await fetch('/api/jobs', { cache: 'no-store' });
        if (!resp.ok) return;
        const jobs = await resp.json();
        cd.desktopConnected = true;
        let added = false;
        for (const j of jobs) {
          if (!cd.seenJobIds[j.id]) {
            const pdfResp = await fetch(`/api/jobs/${encodeURIComponent(j.id)}`, { cache: 'no-store' });
            if (pdfResp.ok) {
              const blob = await pdfResp.blob();
              const fileObj = new File([blob], j.name || `${j.id}.pdf`, { type: 'application/pdf' });
              if (await appendPdfToCollector(j.id, fileObj)) added = true;
            }
          }
        }
        if (added && state.activeTool === 'print-collector') renderWorkspace();
      } catch {
        // Not running inside FileCrateDesktop bridge
      }
    };

    const pollWatchedFolder = async () => {
      const cd = state.collectorData;
      if (!cd.watchingFolder || !cd.dirHandle) return;
      try {
        let added = false;
        for await (const entry of cd.dirHandle.values()) {
          if (entry.kind === 'file' && entry.name.toLowerCase().endsWith('.pdf')) {
            const f = await entry.getFile();
            if (f.size < 100) continue;
            const jobId = `dir:${entry.name}:${f.lastModified}:${f.size}`;
            if (!cd.seenJobIds[jobId]) {
              if (await appendPdfToCollector(jobId, f)) added = true;
            }
          }
        }
        if (added && state.activeTool === 'print-collector') renderWorkspace();
      } catch {
        cd.watchingFolder = false;
        if (state.activeTool === 'print-collector') renderWorkspace();
      }
    };

    if (state.activeTool === 'print-collector') {
      if (!state.collectorData.pollTimer) {
        pollDesktopBridge();
        state.collectorData.pollTimer = setInterval(() => {
          if (state.activeTool !== 'print-collector') return;
          pollDesktopBridge();
          pollWatchedFolder();
        }, 1500);
      }
    }

    bindDropzone('dz-collector', async (files) => {
      const pdfs = files.filter((f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'));
      if (!pdfs.length) {
        state.error = 'Please choose valid PDF files.';
        renderWorkspace();
        return;
      }
      clearResult();
      state.busy = true;
      state.progressText = 'Rendering sheet thumbnails locally...';
      renderWorkspace();
      try {
        for (const f of pdfs) {
          const jid = `local:${f.name}:${f.lastModified}:${f.size}:${Math.random().toString(36).slice(2, 6)}`;
          await appendPdfToCollector(jid, f);
        }
        state.busy = false;
        state.progressText = '';
      } catch (err) {
        state.busy = false;
        state.progressText = '';
        state.error = err?.message || 'Could not read one of the PDFs.';
      }
      renderWorkspace();
    });

    document.getElementById('btn-col-watch-folder')?.addEventListener('click', async () => {
      const cd = state.collectorData;
      if (cd.watchingFolder) {
        cd.watchingFolder = false;
        cd.dirHandle = null;
        cd.folderName = '';
        renderWorkspace();
        return;
      }
      try {
        const dir = await window.showDirectoryPicker({ mode: 'read' });
        cd.dirHandle = dir;
        cd.folderName = dir.name;
        cd.watchingFolder = true;
        renderWorkspace();
        await pollWatchedFolder();
      } catch {
        // User cancelled folder picker
      }
    });

    document.getElementById('btn-col-clear-spool')?.addEventListener('click', async () => {
      try {
        await fetch('/api/clear', { method: 'POST' });
      } catch {
        // Ignore
      }
      state.collectorData.docsMap = {};
      state.collectorData.seenJobIds = {};
      state.collectorData.pages = [];
      clearResult();
      renderWorkspace();
    });

    document.getElementById('btn-col-select-all')?.addEventListener('click', () => {
      state.collectorData.pages.forEach((p) => { if (!p.deleted) p.selected = true; });
      renderWorkspace();
    });
    document.getElementById('btn-col-select-none')?.addEventListener('click', () => {
      state.collectorData.pages.forEach((p) => { p.selected = false; });
      renderWorkspace();
    });
    document.getElementById('btn-col-clear-all')?.addEventListener('click', () => {
      state.collectorData.docsMap = {};
      state.collectorData.seenJobIds = {};
      state.collectorData.pages = [];
      clearResult();
      renderWorkspace();
    });
    document.getElementById('col-out-name')?.addEventListener('input', (e) => {
      state.collectorData.outName = e.target.value;
    });

    let dragColIdx = null;
    document.querySelectorAll('.collector-thumb[data-col-idx]').forEach((card) => {
      const idx = Number(card.getAttribute('data-col-idx'));
      card.querySelector('.thumb-img-wrap')?.addEventListener('click', () => {
        const item = state.collectorData.pages[idx];
        if (item && !item.deleted) {
          item.selected = !item.selected;
          renderWorkspace();
        }
      });
      card.addEventListener('dragstart', (e) => {
        dragColIdx = idx;
        card.classList.add('dragging');
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', String(idx));
        }
      });
      card.addEventListener('dragend', () => {
        dragColIdx = null;
        document.querySelectorAll('.collector-thumb').forEach((c) => c.classList.remove('dragging', 'drag-target'));
      });
      card.addEventListener('dragover', (e) => {
        if (dragColIdx === null || dragColIdx === idx) return;
        e.preventDefault();
        card.classList.add('drag-target');
      });
      card.addEventListener('dragleave', () => card.classList.remove('drag-target'));
      card.addEventListener('drop', (e) => {
        e.preventDefault();
        card.classList.remove('drag-target');
        if (dragColIdx === null || dragColIdx === idx) return;
        const arr = state.collectorData.pages;
        const [moved] = arr.splice(dragColIdx, 1);
        arr.splice(idx, 0, moved);
        dragColIdx = null;
        renderWorkspace();
      });
    });

    document.querySelectorAll('.btn-col-rot').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(btn.getAttribute('data-col-idx'));
        const item = state.collectorData.pages[idx];
        if (item) {
          item.rotation = (item.rotation + 90) % 360;
          renderWorkspace();
        }
      });
    });
    document.querySelectorAll('.btn-col-del').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(btn.getAttribute('data-col-idx'));
        state.collectorData.pages.splice(idx, 1);
        renderWorkspace();
      });
    });

    document.getElementById('btn-run-collector')?.addEventListener('click', () => {
      const cd = state.collectorData;
      runTask('Merging selected AutoCAD sheets locally...', (onProg) =>
        window.PdfTools.collectAndMergePages(cd.docsMap, cd.pages, cd.outName, onProg)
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
      const hasAnalytics =
        CONFIG.analytics?.provider === 'cloudflare' || CONFIG.analytics?.provider === 'goatcounter';
      title.textContent = 'Privacy Policy';
      body.innerHTML = `
        <p><strong>Zero File Uploads:</strong> ${brand} processes all PDF, image, and invoice files exclusively inside your web browser using client-side JavaScript. Your files are never transmitted to, stored on, or inspected by our servers.</p>
        <p><strong>Local Storage:</strong> We only store your theme preference, local usage counter, and optional saved invoice business profile in your browser's <code>localStorage</code>.</p>
        ${
          hasAnalytics
            ? '<p><strong>Cookie-Free Analytics:</strong> We use privacy-friendly, cookie-free aggregate pageview analytics (without tracking cookies or personal file data) to understand which tools are most helpful.</p>'
            : ''
        }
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

  function filterToolsGrid() {
    const cat = state.activeCategory;
    const q = (state.searchQuery || '').trim().toLowerCase();
    let visibleCount = 0;

    document.querySelectorAll('.tool-card[data-category]').forEach((card) => {
      const matchesCat = cat === 'all' || card.getAttribute('data-category') === cat;
      const text = card.innerText.toLowerCase();
      const toolId = (card.getAttribute('data-tool') || '').toLowerCase();
      const matchesSearch = !q || text.includes(q) || toolId.includes(q);
      const visible = matchesCat && matchesSearch;
      card.classList.toggle('hidden', !visible);
      if (visible) visibleCount++;
    });

    document.querySelectorAll('.convert-subgroup').forEach((grp) => {
      const visibleInGroup = grp.querySelectorAll('.tool-card:not(.hidden)').length;
      grp.classList.toggle('hidden', visibleInGroup === 0);
    });

    document.querySelectorAll('.tool-subsection').forEach((sec) => {
      const visibleInSection = sec.querySelectorAll('.tool-card:not(.hidden)').length;
      sec.classList.toggle('hidden', visibleInSection === 0);
    });

    const empty = document.getElementById('tools-empty-state');
    if (empty) empty.classList.toggle('hidden', visibleCount > 0);
  }

  function initAnalytics() {
    const cfg = CONFIG.analytics;
    if (!cfg || !window.location.protocol.startsWith('http')) return;
    if (cfg.provider === 'cloudflare' && cfg.cloudflareToken && !document.getElementById('fc-cf-analytics')) {
      const s = document.createElement('script');
      s.id = 'fc-cf-analytics';
      s.defer = true;
      s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
      s.setAttribute('data-cf-beacon', JSON.stringify({ token: cfg.cloudflareToken }));
      document.head.appendChild(s);
    } else if (cfg.provider === 'goatcounter' && cfg.goatcounterCode && !document.getElementById('fc-gc-analytics')) {
      const s = document.createElement('script');
      s.id = 'fc-gc-analytics';
      s.async = true;
      s.src = 'https://gc.zgo.at/count.js';
      s.setAttribute('data-goatcounter', `https://${cfg.goatcounterCode}.goatcounter.com/count`);
      document.head.appendChild(s);
    }
  }

  function init() {
    applyTheme(state.theme);
    applyConfigBranding();
    renderPrivacyCounter();
    initAnalytics();

    if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }

    document.getElementById('btn-theme-toggle')?.addEventListener('click', () => {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    });

    document.getElementById('brand-link')?.addEventListener('click', (e) => {
      e.preventDefault();
      selectTool(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    document.querySelectorAll('.tool-card[data-tool]').forEach((card) => {
      card.addEventListener('click', (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        selectTool(card.getAttribute('data-tool'));
      });
    });

    document.getElementById('tool-search-input')?.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      filterToolsGrid();
    });

    document.querySelectorAll('.category-tab[data-category]').forEach((tab) => {
      tab.addEventListener('click', () => {
        const cat = tab.getAttribute('data-category');
        state.activeCategory = cat;
        document.querySelectorAll('.category-tab').forEach((t) => {
          const active = t.getAttribute('data-category') === cat;
          t.classList.toggle('active', active);
          t.setAttribute('aria-selected', String(active));
        });
        filterToolsGrid();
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
      } else if (window.INITIAL_TOOL && TOOLS_META[window.INITIAL_TOOL] && !hash) {
        selectTool(window.INITIAL_TOOL, false);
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
