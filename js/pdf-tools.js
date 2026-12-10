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
    stripPdfMetadata
  };
})(window);
