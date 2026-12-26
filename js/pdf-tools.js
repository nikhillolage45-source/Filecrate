/**
 * FileCrate — 100% Client-Side PDF Processing Engine
 * Uses pdf-lib, PDF.js, and JSZip directly in browser memory.
 */
(function (global) {
  'use strict';

  function ensurePdfJsWorker() {
    if (global.pdfjsLib && !global.pdfjsLib.GlobalWorkerOptions.workerSrc) {
      global.pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    }
  }

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
    const val = bytes / Math.pow(1024, i);
    return `${val.toFixed(i === 0 ? 0 : val >= 10 ? 1 : 2)} ${units[i]}`;
  }

  function stripPdfExt(name) {
    return (name || 'document').replace(/\.pdf$/i, '');
  }

  function hexToRgbTuple(hex) {
    const clean = (hex || '#dc2626').replace('#', '');
    const full = clean.length === 3
      ? clean.split('').map((c) => c + c).join('')
      : clean.padEnd(6, '0').slice(0, 6);
    const num = parseInt(full, 16);
    return [
      ((num >> 16) & 255) / 255,
      ((num >> 8) & 255) / 255,
      (num & 255) / 255
    ];
  }

  function parsePageRanges(rangeStr, totalPages) {
    if (!rangeStr || !rangeStr.trim()) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const result = new Set();
    const parts = rangeStr.split(',');
    for (const raw of parts) {
      const part = raw.trim();
      if (!part) continue;
      if (part.includes('-')) {
        const [aStr, bStr] = part.split('-').map((s) => s.trim());
        const start = Math.max(1, parseInt(aStr, 10));
        const end = Math.min(totalPages, parseInt(bStr, 10));
        if (!Number.isNaN(start) && !Number.isNaN(end) && start <= end) {
          for (let p = start; p <= end; p++) result.add(p);
        }
      } else {
        const p = parseInt(part, 10);
        if (!Number.isNaN(p) && p >= 1 && p <= totalPages) {
          result.add(p);
        }
      }
    }
    return Array.from(result).sort((a, b) => a - b);
  }

  async function readFileAsArrayBuffer(file) {
    return await file.arrayBuffer();
  }

  async function getPdfPageCount(file) {
    const bytes = await readFileAsArrayBuffer(file);
    const pdfDoc = await global.PDFLib.PDFDocument.load(bytes);
    return pdfDoc.getPageCount();
  }

  /**
   * Render lightweight thumbnails for every page in a PDF using PDF.js
   */
  async function renderPdfThumbnails(file, onProgress) {
    ensurePdfJsWorker();
    const bytes = await readFileAsArrayBuffer(file);
    const loadingTask = global.pdfjsLib.getDocument({ data: bytes.slice(0) });
    const pdf = await loadingTask.promise;
    const total = pdf.numPages;
    const pages = [];

    for (let i = 1; i <= total; i++) {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 0.38 });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      const ctx = canvas.getContext('2d');
      await page.render({ canvasContext: ctx, viewport }).promise;
      pages.push({
        pageNumber: i,
        dataUrl: canvas.toDataURL('image/jpeg', 0.78),
        rotation: 0,
        deleted: false,
        selected: true
      });
      if (onProgress) onProgress(i, total);
    }

    return { bytes, totalPages: total, pages };
  }

  /**
   * Render a single page at higher scale for live previews (e.g., Watermark)
   */
  async function renderSinglePagePreview(bytes, pageNumber = 1, maxWidth = 440) {
    ensurePdfJsWorker();
    const pdf = await global.pdfjsLib.getDocument({ data: bytes.slice(0) }).promise;
    const page = await pdf.getPage(Math.min(pageNumber, pdf.numPages));
    const baseViewport = page.getViewport({ scale: 1 });
    const scale = Math.min(1.6, maxWidth / baseViewport.width);
    const viewport = page.getViewport({ scale });
    return {
      page,
      viewport,
      baseWidth: baseViewport.width,
      baseHeight: baseViewport.height,
      totalPages: pdf.numPages
    };
  }

  /**
   * 1. MERGE PDFs
   */
  async function mergePdfs(files, onProgress) {
    const { PDFDocument } = global.PDFLib;
    const merged = await PDFDocument.create();
    for (let i = 0; i < files.length; i++) {
      const bytes = await readFileAsArrayBuffer(files[i]);
      const src = await PDFDocument.load(bytes);
      const copied = await merged.copyPages(src, src.getPageIndices());
      copied.forEach((p) => merged.addPage(p));
      if (onProgress) onProgress(i + 1, files.length);
    }
    const outBytes = await merged.save();
    return {
      blob: new Blob([outBytes], { type: 'application/pdf' }),
      filename: 'merged-document.pdf',
      size: outBytes.byteLength
    };
  }

  /**
   * 2. SPLIT & ORGANIZE PDF
   */
  async function splitOrOrganizePdf(sourceBytes, originalName, pageConfigs, mode = 'single', onProgress) {
    const { PDFDocument, degrees } = global.PDFLib;
    const src = await PDFDocument.load(sourceBytes);
    const activePages = pageConfigs.filter((p) => !p.deleted && p.selected);

    if (activePages.length === 0) {
      throw new Error('Select at least one non-deleted page to export.');
    }

    const baseName = stripPdfExt(originalName);

    if (mode === 'zip') {
      const zip = new global.JSZip();
      for (let i = 0; i < activePages.length; i++) {
        const cfg = activePages[i];
        const outDoc = await PDFDocument.create();
        const [copied] = await outDoc.copyPages(src, [cfg.pageNumber - 1]);
        if (cfg.rotation) {
          const current = copied.getRotation().angle || 0;
          copied.setRotation(degrees((current + cfg.rotation) % 360));
        }
        outDoc.addPage(copied);
        const bytes = await outDoc.save();
        zip.file(`${baseName}-page-${cfg.pageNumber}.pdf`, bytes);
        if (onProgress) onProgress(i + 1, activePages.length);
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      return {
        blob: zipBlob,
        filename: `${baseName}-split-pages.zip`,
        size: zipBlob.size,
        pageCount: activePages.length
      };
    }

    const outDoc = await PDFDocument.create();
    const indices = activePages.map((p) => p.pageNumber - 1);
    const copiedPages = await outDoc.copyPages(src, indices);
    copiedPages.forEach((page, idx) => {
      const cfg = activePages[idx];
      if (cfg.rotation) {
        const current = page.getRotation().angle || 0;
        page.setRotation(degrees((current + cfg.rotation) % 360));
      }
      outDoc.addPage(page);
      if (onProgress) onProgress(idx + 1, copiedPages.length);
    });

    const outBytes = await outDoc.save();
    return {
      blob: new Blob([outBytes], { type: 'application/pdf' }),
      filename: `${baseName}-edited.pdf`,
      size: outBytes.byteLength,
      pageCount: copiedPages.length
    };
  }

  /**
   * 3. COMPRESS PDF (Client-side rasterization + JPEG re-encoding)
   */
  async function compressPdf(file, preset = 'balanced', onProgress) {
    ensurePdfJsWorker();
    const presets = {
      light: { scale: 1.5, quality: 0.82 },
      balanced: { scale: 1.15, quality: 0.64 },
      strong: { scale: 0.88, quality: 0.44 }
    };
    const cfg = presets[preset] || presets.balanced;
    const origBytes = await readFileAsArrayBuffer(file);
    const pdf = await global.pdfjsLib.getDocument({ data: origBytes.slice(0) }).promise;
    const { PDFDocument } = global.PDFLib;
    const outDoc = await PDFDocument.create();

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const baseVp = page.getViewport({ scale: 1 });
      const renderVp = page.getViewport({ scale: cfg.scale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(renderVp.width));
      canvas.height = Math.max(1, Math.floor(renderVp.height));
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport: renderVp }).promise;

      const jpgBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', cfg.quality));
      const jpgBytes = await jpgBlob.arrayBuffer();
      const jpgImage = await outDoc.embedJpg(jpgBytes);

      const outPage = outDoc.addPage([baseVp.width, baseVp.height]);
      outPage.drawImage(jpgImage, {
        x: 0,
        y: 0,
        width: baseVp.width,
        height: baseVp.height
      });

      if (onProgress) onProgress(i, pdf.numPages);
    }

    const outBytes = await outDoc.save({ useObjectStreams: true });
    const baseName = stripPdfExt(file.name);
    const savedBytes = origBytes.byteLength - outBytes.byteLength;
    const savedPercent = Math.round((savedBytes / origBytes.byteLength) * 100);

    return {
      blob: new Blob([outBytes], { type: 'application/pdf' }),
      filename: `${baseName}-compressed.pdf`,
      size: outBytes.byteLength,
      originalSize: origBytes.byteLength,
      savedPercent
    };
  }

  /**
   * 4. WATERMARK PDF
   */
  async function watermarkPdf(sourceBytes, originalName, opts, onProgress) {
    const { PDFDocument, StandardFonts, rgb, degrees } = global.PDFLib;
    const pdfDoc = await PDFDocument.load(sourceBytes);
    const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const pages = pdfDoc.getPages();
    const [r, g, b] = hexToRgbTuple(opts.color || '#2563eb');
    const text = (opts.text || 'CONFIDENTIAL').trim() || 'CONFIDENTIAL';
    const fontSize = Number(opts.fontSize) || 44;
    const opacity = Math.min(1, Math.max(0.05, Number(opts.opacity) || 0.25));
    const angleDeg = Number(opts.angle) ?? -45;
    const layout = opts.layout || 'center';

    const textWidth = font.widthOfTextAtSize(text, fontSize);
    const textHeight = font.heightAtSize(fontSize);
    const rad = (angleDeg * Math.PI) / 180;

    pages.forEach((page, idx) => {
      const { width, height } = page.getSize();

      const drawCenteredAt = (cx, cy, size, rotDeg) => {
        const w = font.widthOfTextAtSize(text, size);
        const h = font.heightAtSize(size);
        const rRad = (rotDeg * Math.PI) / 180;
        const x = cx - (w / 2) * Math.cos(rRad) + (h / 3) * Math.sin(rRad);
        const y = cy - (w / 2) * Math.sin(rRad) - (h / 3) * Math.cos(rRad);
        page.drawText(text, {
          x,
          y,
          size,
          font,
          color: rgb(r, g, b),
          opacity,
          rotate: degrees(rotDeg)
        });
      };

      if (layout === 'tiled') {
        const tileSize = Math.max(18, Math.round(fontSize * 0.65));
        const stepX = Math.max(160, width / 2.2);
        const stepY = Math.max(140, height / 3.2);
        for (let cx = stepX * 0.45; cx < width; cx += stepX) {
          for (let cy = stepY * 0.45; cy < height; cy += stepY) {
            drawCenteredAt(cx, cy, tileSize, angleDeg);
          }
        }
      } else if (layout === 'footer') {
        const footerSize = Math.max(11, Math.min(20, Math.round(fontSize * 0.35)));
        const fw = font.widthOfTextAtSize(text, footerSize);
        page.drawText(text, {
          x: (width - fw) / 2,
          y: 24,
          size: footerSize,
          font,
          color: rgb(r, g, b),
          opacity
        });
      } else {
        const x = width / 2 - (textWidth / 2) * Math.cos(rad) + (textHeight / 3) * Math.sin(rad);
        const y = height / 2 - (textWidth / 2) * Math.sin(rad) - (textHeight / 3) * Math.cos(rad);
        page.drawText(text, {
          x,
          y,
          size: fontSize,
          font,
          color: rgb(r, g, b),
          opacity,
          rotate: degrees(angleDeg)
        });
      }

      if (onProgress) onProgress(idx + 1, pages.length);
    });

    const outBytes = await pdfDoc.save();
    return {
      blob: new Blob([outBytes], { type: 'application/pdf' }),
      filename: `${stripPdfExt(originalName)}-watermarked.pdf`,
      size: outBytes.byteLength
    };
  }

  /**
   * 5. IMAGES TO PDF
   */
  async function loadImageElement(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = () => reject(new Error(`Could not load image: ${file.name}`));
        img.src = url;
      });
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async function imagesToPdf(files, opts = {}, onProgress) {
    const { PDFDocument } = global.PDFLib;
    const pdfDoc = await PDFDocument.create();
    const pageSizeMode = opts.pageSize || 'a4';
    const margin = Number(opts.margin ?? 24);

    const presets = {
      a4: [595.28, 841.89],
      letter: [612, 792]
    };

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      let embedded;

      if (file.type === 'image/jpeg' || file.type === 'image/jpg') {
        const bytes = await file.arrayBuffer();
        embedded = await pdfDoc.embedJpg(bytes);
      } else if (file.type === 'image/png') {
        const bytes = await file.arrayBuffer();
        embedded = await pdfDoc.embedPng(bytes);
      } else {
        // Convert WebP / BMP / etc. via canvas to PNG
        const img = await loadImageElement(file);
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const pngBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
        embedded = await pdfDoc.embedPng(await pngBlob.arrayBuffer());
      }

      const imgW = embedded.width;
      const imgH = embedded.height;

      if (pageSizeMode === 'fit') {
        const page = pdfDoc.addPage([imgW + margin * 2, imgH + margin * 2]);
        page.drawImage(embedded, { x: margin, y: margin, width: imgW, height: imgH });
      } else {
        const [baseW, baseH] = presets[pageSizeMode] || presets.a4;
        const isLandscapeImg = imgW > imgH;
        const pageW = isLandscapeImg ? baseH : baseW;
        const pageH = isLandscapeImg ? baseW : baseH;
        const availW = Math.max(40, pageW - margin * 2);
        const availH = Math.max(40, pageH - margin * 2);
        const ratio = Math.min(availW / imgW, availH / imgH);
        const drawW = imgW * ratio;
        const drawH = imgH * ratio;
        const page = pdfDoc.addPage([pageW, pageH]);
        page.drawImage(embedded, {
          x: (pageW - drawW) / 2,
          y: (pageH - drawH) / 2,
          width: drawW,
          height: drawH
        });
      }

      if (onProgress) onProgress(i + 1, files.length);
    }

    const outBytes = await pdfDoc.save();
    return {
      blob: new Blob([outBytes], { type: 'application/pdf' }),
      filename: 'images-converted.pdf',
      size: outBytes.byteLength
    };
  }

  /**
   * 6. PDF TO IMAGES
   */
  async function pdfToImages(file, opts = {}, onProgress) {
    ensurePdfJsWorker();
    const format = opts.format === 'jpeg' ? 'jpeg' : 'png';
    const scale = Number(opts.scale) || 2.0;
    const ext = format === 'jpeg' ? 'jpg' : 'png';
    const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
    const baseName = stripPdfExt(file.name);

    const bytes = await readFileAsArrayBuffer(file);
    const pdf = await global.pdfjsLib.getDocument({ data: bytes.slice(0) }).promise;
    const total = pdf.numPages;
    const outputs = [];

    for (let i = 1; i <= total; i++) {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      const ctx = canvas.getContext('2d');

      if (format === 'jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      await page.render({ canvasContext: ctx, viewport }).promise;
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, mime, 0.92));
      const dataUrl = canvas.toDataURL(mime, 0.92);
      outputs.push({
        pageNumber: i,
        name: `${baseName}-page-${i}.${ext}`,
        blob,
        dataUrl,
        size: blob.size
      });
      if (onProgress) onProgress(i, total);
    }

    if (outputs.length === 1) {
      return {
        blob: outputs[0].blob,
        filename: outputs[0].name,
        size: outputs[0].size,
        images: outputs
      };
    }

    const zip = new global.JSZip();
    outputs.forEach((item) => zip.file(item.name, item.blob));
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    return {
      blob: zipBlob,
      filename: `${baseName}-images.zip`,
      size: zipBlob.size,
      images: outputs
    };
  }

  /**
   * 7. SIGN PDF (Embed PNG signature placements)
   */
  async function signPdf(sourceBytes, originalName, placements, onProgress) {
    const { PDFDocument } = global.PDFLib;
    const pdfDoc = await PDFDocument.load(sourceBytes);
    const pages = pdfDoc.getPages();

    if (!placements || placements.length === 0) {
      throw new Error('Place your signature on at least one page before saving.');
    }

    for (let i = 0; i < placements.length; i++) {
      const item = placements[i];
      const page = pages[item.pageNumber - 1];
      if (!page) continue;

      const sigImg = await pdfDoc.embedPng(item.pngBytes);
      const { width, height } = page.getSize();
      const drawW = Math.max(24, item.wPct * width);
      const drawH = drawW * (sigImg.height / sigImg.width);
      const x = Math.min(Math.max(0, item.xPct * width), Math.max(0, width - drawW));
      const y = Math.min(Math.max(0, height - item.yPct * height - drawH), Math.max(0, height - drawH));

      page.drawImage(sigImg, { x, y, width: drawW, height: drawH });
      if (onProgress) onProgress(i + 1, placements.length);
    }

    const outBytes = await pdfDoc.save();
    return {
      blob: new Blob([outBytes], { type: 'application/pdf' }),
      filename: `${stripPdfExt(originalName)}-signed.pdf`,
      size: outBytes.byteLength
    };
  }

  /**
   * 8. ADD PAGE NUMBERS
   */
  async function addPageNumbers(sourceBytes, originalName, opts = {}, onProgress) {
    const { PDFDocument, StandardFonts, rgb } = global.PDFLib;
    const pdfDoc = await PDFDocument.load(sourceBytes);
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const pages = pdfDoc.getPages();
    const total = pages.length;
    const fontSize = Math.min(24, Math.max(8, Number(opts.fontSize) || 11));
    const startPage = Math.min(total, Math.max(1, Number(opts.startPage) || 1));
    const position = opts.position || 'bottom-center';
    const format = opts.format || 'slash';
    const [r, g, b] = hexToRgbTuple(opts.color || '#334155');
    const margin = 28;

    for (let i = 0; i < total; i++) {
      const pageNum = i + 1;
      if (pageNum >= startPage) {
        const page = pages[i];
        const { width, height } = page.getSize();
        let label = `${pageNum}`;
        if (format === 'slash') label = `${pageNum} / ${total}`;
        if (format === 'page_of') label = `Page ${pageNum} of ${total}`;

        const textW = font.widthOfTextAtSize(label, fontSize);
        let x = (width - textW) / 2;
        let y = margin;

        if (position === 'bottom-right') {
          x = width - textW - margin;
          y = margin;
        } else if (position === 'bottom-left') {
          x = margin;
          y = margin;
        } else if (position === 'top-right') {
          x = width - textW - margin;
          y = height - margin - fontSize;
        } else if (position === 'top-center') {
          x = (width - textW) / 2;
          y = height - margin - fontSize;
        }

        page.drawText(label, { x, y, size: fontSize, font, color: rgb(r, g, b) });
      }
      if (onProgress) onProgress(i + 1, total);
    }

    const outBytes = await pdfDoc.save();
    return {
      blob: new Blob([outBytes], { type: 'application/pdf' }),
      filename: `${stripPdfExt(originalName)}-numbered.pdf`,
      size: outBytes.byteLength
    };
  }

  /**
   * 9. INSPECT & STRIP PDF METADATA
   */
  async function inspectPdfMetadata(file) {
    const { PDFDocument, PDFName } = global.PDFLib;
    const bytes = await readFileAsArrayBuffer(file);
    const pdfDoc = await PDFDocument.load(bytes);
    const hasXmp = Boolean(pdfDoc.catalog.get(PDFName.of('Metadata')));
    return {
      bytes,
      pageCount: pdfDoc.getPageCount(),
      fields: {
        Title: pdfDoc.getTitle() || '',
        Author: pdfDoc.getAuthor() || '',
        Subject: pdfDoc.getSubject() || '',
        Creator: pdfDoc.getCreator() || '',
        Producer: pdfDoc.getProducer() || '',
        Keywords: pdfDoc.getKeywords() || '',
        'XMP Stream': hasXmp ? 'Present' : 'None'
      }
    };
  }

  async function stripPdfMetadata(sourceBytes, originalName, onProgress) {
    const { PDFDocument, PDFName } = global.PDFLib;
    const pdfDoc = await PDFDocument.load(sourceBytes);

    pdfDoc.setTitle('');
    pdfDoc.setAuthor('');
    pdfDoc.setSubject('');
    pdfDoc.setCreator('');
    pdfDoc.setProducer('');
    pdfDoc.setKeywords([]);
    pdfDoc.catalog.delete(PDFName.of('Metadata'));
    if (pdfDoc.context && pdfDoc.context.trailerInfo) {
      delete pdfDoc.context.trailerInfo.Info;
    }

    if (onProgress) onProgress(1, 1);

    const outBytes = await pdfDoc.save();
    return {
      blob: new Blob([outBytes], { type: 'application/pdf' }),
      filename: `${stripPdfExt(originalName)}-clean.pdf`,
      size: outBytes.byteLength
    };
  }

  function escapeXml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function safeWinAnsi(str) {
    return String(str ?? '').replace(/[^\u0020-\u00FF•–—‘’“”…€\n\r\t]/g, '');
  }

  /**
   * Shared helper: extract structured rows (with x/y/fontSize) from selectable PDF text
   */
  async function extractStructuredPdfPages(file, onProgress) {
    ensurePdfJsWorker();
    const bytes = await readFileAsArrayBuffer(file);
    const pdf = await global.pdfjsLib.getDocument({ data: bytes.slice(0) }).promise;
    const total = pdf.numPages;
    const pagesData = [];
    const allSizes = [];

    for (let i = 1; i <= total; i++) {
      const page = await pdf.getPage(i);
      const tc = await page.getTextContent();
      const rawItems = (tc.items || [])
        .filter((it) => it.str && it.str.trim() !== '')
        .map((it) => {
          const fs = Math.hypot(it.transform[0], it.transform[1]) || 11;
          allSizes.push(fs);
          return {
            str: it.str,
            x: it.transform[4],
            y: it.transform[5],
            width: it.width || 0,
            fontSize: fs
          };
        });

      rawItems.sort((a, b) => b.y - a.y || a.x - b.x);

      const rows = [];
      for (const item of rawItems) {
        const lastRow = rows[rows.length - 1];
        const tol = Math.max(3.5, item.fontSize * 0.45);
        if (lastRow && Math.abs(lastRow.y - item.y) <= tol) {
          lastRow.items.push(item);
          lastRow.maxFont = Math.max(lastRow.maxFont, item.fontSize);
        } else {
          rows.push({ y: item.y, maxFont: item.fontSize, items: [item] });
        }
      }

      rows.forEach((row) => {
        row.items.sort((a, b) => a.x - b.x);
        row.text = row.items.map((it) => it.str).join(' ').replace(/\s+/g, ' ').trim();
      });

      pagesData.push({ pageNumber: i, rows });
      if (onProgress) onProgress(i, total);
    }

    const totalText = pagesData.reduce((acc, p) => acc + p.rows.length, 0);
    if (totalText === 0) {
      throw new Error('No selectable text found in this PDF (it may be a scanned image-only PDF).');
    }

    allSizes.sort((a, b) => a - b);
    const medianFont = allSizes[Math.floor(allSizes.length / 2)] || 11;
    return { pagesData, medianFont, totalPages: total };
  }

  /**
   * 10. PDF -> WORD (.docx) using JSZip OOXML
   */
  async function pdfToDocx(file, onProgress) {
    if (!global.JSZip) throw new Error('JSZip library is not loaded.');
    const { pagesData, medianFont } = await extractStructuredPdfPages(file, onProgress);

    const paragraphsXml = [];
    pagesData.forEach((p, pageIdx) => {
      if (pageIdx > 0) {
        paragraphsXml.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
      }
      p.rows.forEach((row) => {
        if (!row.text) return;
        const isH1 = row.maxFont >= medianFont * 1.45;
        const isH2 = !isH1 && row.maxFont >= medianFont * 1.2;
        const styleXml = isH1
          ? '<w:pPr><w:pStyle w:val="Heading1"/></w:pPr>'
          : isH2
          ? '<w:pPr><w:pStyle w:val="Heading2"/></w:pPr>'
          : '<w:pPr><w:spacing w:after="120"/></w:pPr>';
        paragraphsXml.push(
          `<w:p>${styleXml}<w:r><w:t xml:space="preserve">${escapeXml(row.text)}</w:t></w:r></w:p>`
        );
      });
    });

    const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`;

    const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

    const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
    <w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="22"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading1">
    <w:name w:val="heading 1"/>
    <w:pPr><w:spacing w:before="200" w:after="120"/></w:pPr>
    <w:rPr><w:b/><w:sz w:val="34"/><w:color w:val="0F172A"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading2">
    <w:name w:val="heading 2"/>
    <w:pPr><w:spacing w:before="160" w:after="100"/></w:pPr>
    <w:rPr><w:b/><w:sz w:val="28"/><w:color w:val="1E293B"/></w:rPr>
  </w:style>
</w:styles>`;

    const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${paragraphsXml.join('\n    ')}
    <w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr>
  </w:body>
</w:document>`;

    const zip = new global.JSZip();
    zip.file('[Content_Types].xml', contentTypesXml);
    zip.file('_rels/.rels', relsXml);
    zip.file('word/styles.xml', stylesXml);
    zip.file('word/document.xml', documentXml);

    const blob = await zip.generateAsync({
      type: 'blob',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    });

    return {
      blob,
      filename: `${stripPdfExt(file.name)}.docx`,
      size: blob.size
    };
  }

  /**
   * 11. PDF -> EXCEL / CSV (.csv)
   */
  async function pdfToCsv(file, onProgress) {
    const { pagesData } = await extractStructuredPdfPages(file, onProgress);
    const escCell = (v) => {
      const s = String(v ?? '');
      return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };

    const csvLines = [];
    pagesData.forEach((p) => {
      p.rows.forEach((row) => {
        const cells = [];
        let current = '';
        let prevEnd = null;
        for (const it of row.items) {
          const gap = prevEnd !== null ? it.x - prevEnd : 0;
          const colGapThreshold = Math.max(10, it.fontSize * 1.15);
          if (prevEnd !== null && gap > colGapThreshold) {
            cells.push(current.trim());
            current = it.str;
          } else {
            current = current ? `${current} ${it.str}` : it.str;
          }
          prevEnd = it.x + (it.width || it.str.length * it.fontSize * 0.5);
        }
        if (current.trim()) cells.push(current.trim());
        if (cells.length) csvLines.push(cells.map(escCell).join(','));
      });
    });

    const csvText = csvLines.join('\n');
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8' });
    return {
      blob,
      filename: `${stripPdfExt(file.name)}.csv`,
      size: blob.size,
      previewText: csvText.slice(0, 3000)
    };
  }

  /**
   * 12. PDF -> TEXT / MARKDOWN / HTML
   */
  async function pdfToTextOrHtml(file, format = 'txt', onProgress) {
    const { pagesData, medianFont } = await extractStructuredPdfPages(file, onProgress);
    const baseName = stripPdfExt(file.name);

    if (format === 'html') {
      const blocks = [];
      pagesData.forEach((p) => {
        blocks.push(`<section class="pdf-page" data-page="${p.pageNumber}">`);
        p.rows.forEach((row) => {
          const tag = row.maxFont >= medianFont * 1.4 ? 'h1' : row.maxFont >= medianFont * 1.2 ? 'h2' : 'p';
          blocks.push(`<${tag}>${escapeXml(row.text)}</${tag}>`);
        });
        blocks.push('</section>');
      });

      const htmlDoc = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeXml(baseName)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; max-width: 780px; margin: 40px auto; padding: 0 20px; color: #0f172a; line-height: 1.6; }
    .pdf-page { padding-bottom: 24px; margin-bottom: 24px; border-bottom: 1px solid #e2e8f0; }
    h1 { font-size: 1.6rem; margin: 0 0 12px; }
    h2 { font-size: 1.25rem; margin: 18px 0 8px; }
    p { margin: 0 0 10px; }
  </style>
</head>
<body>
${blocks.join('\n')}
</body>
</html>`;
      const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
      return { blob, filename: `${baseName}.html`, size: blob.size, previewText: htmlDoc.slice(0, 3000) };
    }

    if (format === 'md') {
      const lines = [];
      pagesData.forEach((p, idx) => {
        if (idx > 0) lines.push('\n---\n');
        p.rows.forEach((row) => {
          if (row.maxFont >= medianFont * 1.4) lines.push(`# ${row.text}`);
          else if (row.maxFont >= medianFont * 1.2) lines.push(`## ${row.text}`);
          else lines.push(row.text);
        });
      });
      const mdText = lines.join('\n\n');
      const blob = new Blob([mdText], { type: 'text/markdown;charset=utf-8' });
      return { blob, filename: `${baseName}.md`, size: blob.size, previewText: mdText.slice(0, 3000) };
    }

    const txtOut = pagesData
      .map((p) => (pagesData.length > 1 ? `--- Page ${p.pageNumber} ---\n` : '') + p.rows.map((r) => r.text).join('\n'))
      .join('\n\n');
    const blob = new Blob([txtOut], { type: 'text/plain;charset=utf-8' });
    return { blob, filename: `${baseName}.txt`, size: blob.size, previewText: txtOut.slice(0, 3000) };
  }

  /**
   * 13. WORD (.docx) / TEXT / HTML -> PDF
   */
  async function docxOrTextToPdf(file, opts = {}, onProgress) {
    const { PDFDocument, StandardFonts, rgb } = global.PDFLib;
    const nameLower = (file.name || '').toLowerCase();
    let paragraphs = [];

    if (nameLower.endsWith('.docx')) {
      if (!global.JSZip) throw new Error('JSZip library is not loaded.');
      const buf = await readFileAsArrayBuffer(file);
      const zip = await global.JSZip.loadAsync(buf);
      const docEntry = zip.file('word/document.xml');
      if (!docEntry) throw new Error('Invalid .docx file (word/document.xml not found).');
      const xmlStr = await docEntry.async('string');
      const xmlDoc = new DOMParser().parseFromString(xmlStr, 'application/xml');
      const pNodes = Array.from(xmlDoc.getElementsByTagName('w:p'));
      pNodes.forEach((p) => {
        const textNodes = Array.from(p.getElementsByTagName('w:t'));
        const txt = textNodes.map((t) => t.textContent || '').join('').trim();
        const styleEl = p.getElementsByTagName('w:pStyle')[0];
        const styleVal = styleEl?.getAttribute('w:val') || '';
        if (txt) {
          paragraphs.push({
            text: txt,
            heading: /heading1|title/i.test(styleVal) ? 1 : /heading2/i.test(styleVal) ? 2 : 0
          });
        } else {
          paragraphs.push({ text: '', heading: 0 });
        }
      });
    } else if (nameLower.endsWith('.html') || nameLower.endsWith('.htm')) {
      const rawHtml = await file.text();
      const doc = new DOMParser().parseFromString(rawHtml, 'text/html');
      doc.querySelectorAll('script, style').forEach((n) => n.remove());
      const blocks = Array.from(doc.body?.querySelectorAll('h1,h2,h3,p,li,tr') || []);
      if (blocks.length > 0) {
        blocks.forEach((el) => {
          const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
          if (!txt) return;
          const tag = el.tagName.toLowerCase();
          paragraphs.push({ text: txt, heading: tag === 'h1' ? 1 : tag === 'h2' || tag === 'h3' ? 2 : 0 });
        });
      } else {
        const plain = (doc.body?.textContent || '').trim();
        plain.split(/\r?\n/).forEach((l) => paragraphs.push({ text: l, heading: 0 }));
      }
    } else {
      const txt = await file.text();
      txt.split(/\r?\n/).forEach((l) => paragraphs.push({ text: l, heading: 0 }));
    }

    if (paragraphs.length === 0) throw new Error('No readable text content found in this file.');

    const pdfDoc = await PDFDocument.create();
    const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const [pageW, pageH] = opts.pageSize === 'letter' ? [612, 792] : [595.28, 841.89];
    const margin = 52;
    const maxW = pageW - margin * 2;
    let page = pdfDoc.addPage([pageW, pageH]);
    let y = pageH - margin;

    const wrap = (txt, fnt, sz) => {
      const clean = safeWinAnsi(txt);
      const words = clean.split(/\s+/);
      const lines = [];
      let cur = '';
      for (const w of words) {
        const cand = cur ? `${cur} ${w}` : w;
        if (fnt.widthOfTextAtSize(cand, sz) <= maxW) {
          cur = cand;
        } else {
          if (cur) lines.push(cur);
          cur = w;
        }
      }
      if (cur) lines.push(cur);
      return lines.length ? lines : [''];
    };

    for (let i = 0; i < paragraphs.length; i++) {
      const item = paragraphs[i];
      if (!item.text) {
        y -= 10;
        continue;
      }
      const fnt = item.heading > 0 ? fontBold : fontRegular;
      const sz = item.heading === 1 ? 18 : item.heading === 2 ? 14 : 11;
      const lh = item.heading === 1 ? 24 : item.heading === 2 ? 19 : 16;
      const lines = wrap(item.text, fnt, sz);
      for (const line of lines) {
        if (y - lh < margin) {
          page = pdfDoc.addPage([pageW, pageH]);
          y = pageH - margin;
        }
        page.drawText(line, { x: margin, y, size: sz, font: fnt, color: rgb(0.1, 0.14, 0.22) });
        y -= lh;
      }
      if (item.heading > 0) y -= 4;
      if (onProgress && i % 15 === 0) onProgress(i + 1, paragraphs.length);
    }

    if (onProgress) onProgress(paragraphs.length, paragraphs.length);
    const outBytes = await pdfDoc.save();
    const baseName = (file.name || 'document').replace(/\.[^/.]+$/, '');
    return {
      blob: new Blob([outBytes], { type: 'application/pdf' }),
      filename: `${baseName}.pdf`,
      size: outBytes.byteLength
    };
  }

  /**
   * 14. TRUE PERMANENT PDF REDACTOR
   * Renders redacted pages onto high-DPI canvas, paints permanent opaque blackout boxes,
   * and embeds rasterized pages so hidden text underneath cannot be copied or extracted.
   * Untouched pages are copied losslessly.
   */
  async function redactPdf(file, redactionsByPage = {}, opts = {}, onProgress) {
    ensurePdfJsWorker();
    const { PDFDocument } = global.PDFLib;
    const srcBytes = await readFileAsArrayBuffer(file);
    const srcPdf = await PDFDocument.load(srcBytes);
    const jsPdf = await global.pdfjsLib.getDocument({ data: srcBytes.slice(0) }).promise;
    const outPdf = await PDFDocument.create();
    const total = srcPdf.getPageCount();
    const boxColor = opts.color || '#000000';

    for (let p = 1; p <= total; p++) {
      const boxes = Array.isArray(redactionsByPage[p]) ? redactionsByPage[p] : [];
      if (boxes.length === 0) {
        const [copied] = await outPdf.copyPages(srcPdf, [p - 1]);
        outPdf.addPage(copied);
      } else {
        const page = await jsPdf.getPage(p);
        const baseVp = page.getViewport({ scale: 1 });
        const maxSide = Math.max(baseVp.width, baseVp.height);
        const scale = Math.min(2.4, Math.max(1.5, 2200 / maxSide));
        const vp = page.getViewport({ scale });

        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(vp.width));
        canvas.height = Math.max(1, Math.round(vp.height));
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;

        ctx.fillStyle = boxColor;
        for (const b of boxes) {
          const rx = Math.max(0, b.x) * canvas.width;
          const ry = Math.max(0, b.y) * canvas.height;
          const rw = Math.max(1, b.w * canvas.width);
          const rh = Math.max(1, b.h * canvas.height);
          ctx.fillRect(rx, ry, rw, rh);
        }

        const pngBytes = await new Promise((resolve) =>
          canvas.toBlob((blob) => blob.arrayBuffer().then(resolve), 'image/png')
        );
        const embedded = await outPdf.embedPng(pngBytes);
        const newPage = outPdf.addPage([baseVp.width, baseVp.height]);
        newPage.drawImage(embedded, { x: 0, y: 0, width: baseVp.width, height: baseVp.height });
      }
      if (onProgress) onProgress(p, total);
    }

    // Wipe document metadata so redacted PDFs don't leak author details either
    outPdf.setTitle('');
    outPdf.setAuthor('');
    outPdf.setSubject('');
    outPdf.setKeywords([]);
    outPdf.setCreator('FileCrate Local Redactor');
    outPdf.setProducer('FileCrate Local Redactor');

    const outBytes = await outPdf.save();
    return {
      blob: new Blob([outBytes], { type: 'application/pdf' }),
      filename: `${stripPdfExt(file.name)}-redacted.pdf`,
      size: outBytes.byteLength
    };
  }

  /**
   * 15. PRINT COLLECTOR — MERGE SELECTED / REORDERED PAGES ACROSS MULTIPLE PRINT JOBS
   */
  async function collectAndMergePages(docsMap = {}, pageItems = [], outName = 'autocad-combined-set', onProgress) {
    const { PDFDocument, degrees } = global.PDFLib;
    const active = pageItems.filter((p) => !p.deleted && p.selected);
    if (active.length === 0) {
      throw new Error('Select at least one page in the Print Collector to merge.');
    }

    const loadedDocs = {};
    const outDoc = await PDFDocument.create();

    for (let i = 0; i < active.length; i++) {
      const item = active[i];
      if (!loadedDocs[item.docId]) {
        const buf = docsMap[item.docId];
        if (!buf) throw new Error(`Missing source PDF bytes for job: ${item.docName || item.docId}`);
        loadedDocs[item.docId] = await PDFDocument.load(buf);
      }
      const srcDoc = loadedDocs[item.docId];
      const [copied] = await outDoc.copyPages(srcDoc, [item.pageNumber - 1]);
      if (item.rotation) {
        const current = copied.getRotation().angle || 0;
        copied.setRotation(degrees((current + item.rotation) % 360));
      }
      outDoc.addPage(copied);
      if (onProgress) onProgress(i + 1, active.length);
    }

    const outBytes = await outDoc.save();
    const cleanBase = stripPdfExt((outName || 'autocad-combined-set').trim()) || 'autocad-combined-set';
    return {
      blob: new Blob([outBytes], { type: 'application/pdf' }),
      filename: `${cleanBase}.pdf`,
      size: outBytes.byteLength,
      pageCount: active.length
    };
  }

  global.PdfTools = {
    formatBytes,
    parsePageRanges,
    getPdfPageCount,
    renderPdfThumbnails,
    renderSinglePagePreview,
    mergePdfs,
    splitOrOrganizePdf,
    compressPdf,
    watermarkPdf,
    imagesToPdf,
    pdfToImages,
    signPdf,
    addPageNumbers,
    inspectPdfMetadata,
    stripPdfMetadata,
    pdfToDocx,
    pdfToCsv,
    pdfToTextOrHtml,
    docxOrTextToPdf,
    redactPdf,
    collectAndMergePages
  };
})(window);
