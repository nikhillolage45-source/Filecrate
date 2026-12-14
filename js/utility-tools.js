/**
 * FileCrate — 100% Client-Side File & Data Utilities
 * ZIP Creator/Extractor, Offline QR Code Generator, CSV <-> JSON, and Markdown -> PDF.
 */
(function (global) {
  'use strict';

  /* ========================================================================
     1. ZIP CREATOR & EXTRACTOR (JSZip)
     ======================================================================== */
  async function createZipFromFiles(files, archiveName = 'filecrate-bundle.zip', level = 6, onProgress) {
    if (!global.JSZip) throw new Error('JSZip library is not loaded.');
    if (!files || files.length === 0) throw new Error('Add at least one file to create a ZIP.');

    const zip = new global.JSZip();
    const seen = new Map();

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      let name = file.name;
      if (seen.has(name)) {
        const count = seen.get(name) + 1;
        seen.set(name, count);
        const dot = name.lastIndexOf('.');
        name = dot > 0 ? `${name.slice(0, dot)} (${count})${name.slice(dot)}` : `${name} (${count})`;
      } else {
        seen.set(name, 1);
      }

      const buf = await file.arrayBuffer();
      zip.file(name, buf);
      if (onProgress) onProgress(i + 1, files.length);
    }

    const cleanName = (archiveName || 'filecrate-bundle').replace(/\.zip$/i, '') + '.zip';
    const blob = await zip.generateAsync({
      type: 'blob',
      compression: Number(level) > 0 ? 'DEFLATE' : 'STORE',
      compressionOptions: { level: Math.min(9, Math.max(1, Number(level) || 6)) }
    });

    return {
      blob,
      filename: cleanName,
      size: blob.size
    };
  }

  async function inspectZipFile(file) {
    if (!global.JSZip) throw new Error('JSZip library is not loaded.');
    const buf = await file.arrayBuffer();
    const zip = await global.JSZip.loadAsync(buf);
    const entries = [];

    zip.forEach((relativePath, zipEntry) => {
      if (!zipEntry.dir) {
        entries.push({
          name: relativePath,
          uncompressedSize: zipEntry._data?.uncompressedSize ?? null,
          date: zipEntry.date ? zipEntry.date.toLocaleDateString() : '',
          entry: zipEntry
        });
      }
    });

    entries.sort((a, b) => a.name.localeCompare(b.name));
    return { zip, entries };
  }

  async function extractZipEntryBlob(entryObj) {
    return await entryObj.entry.async('blob');
  }

  /* ========================================================================
     2. OFFLINE QR CODE GENERATOR (qrcode-generator)
     ======================================================================== */
  function buildWifiPayload({ ssid, password, security, hidden }) {
    const esc = (v) => String(v || '').replace(/([\\;,:""])/g, '\\$1');
    const sec = security === 'nopass' ? 'nopass' : security === 'WEP' ? 'WEP' : 'WPA';
    const passPart = sec === 'nopass' ? '' : `P:${esc(password)};`;
    const hiddenPart = hidden ? 'H:true;' : '';
    return `WIFI:T:${sec};S:${esc(ssid)};${passPart}${hiddenPart};`;
  }

  function generateQrOutputs(payload, opts = {}) {
    if (!global.qrcode) throw new Error('QR library is not loaded.');
    const text = (payload || '').trim();
    if (!text) throw new Error('Enter text, a URL, or Wi-Fi details first.');

    const ecl = ['L', 'M', 'Q', 'H'].includes(opts.ecl) ? opts.ecl : 'M';
    const fg = opts.fgColor || '#0f172a';
    const bg = opts.bgColor || '#ffffff';
    const pxSize = Math.min(1024, Math.max(200, Number(opts.size) || 512));

    const qr = global.qrcode(0, ecl);
    qr.addData(text, 'Byte');
    qr.make();

    const count = qr.getModuleCount();
    const margin = 4;
    const totalModules = count + margin * 2;

    // Build crisp SVG string
    let rects = '';
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.isDark(r, c)) {
          rects += `<rect x="${c + margin}" y="${r + margin}" width="1" height="1" fill="${fg}"/>`;
        }
      }
    }
    const svgString = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalModules} ${totalModules}" width="${pxSize}" height="${pxSize}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="${bg}"/>${rects}</svg>`;
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml' });

    // Build crisp PNG via Canvas
    const canvas = document.createElement('canvas');
    canvas.width = pxSize;
    canvas.height = pxSize;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, pxSize, pxSize);
    const cell = pxSize / totalModules;
    ctx.fillStyle = fg;
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.isDark(r, c)) {
          const x = Math.floor((c + margin) * cell);
          const y = Math.floor((r + margin) * cell);
          const w = Math.ceil((c + margin + 1) * cell) - x;
          const h = Math.ceil((r + margin + 1) * cell) - y;
          ctx.fillRect(x, y, w, h);
        }
      }
    }

    return { canvas, svgString, svgBlob, moduleCount: count };
  }

  /* ========================================================================
     3. CSV <-> JSON & MARKDOWN -> PDF
     ======================================================================== */
  function parseCsvRows(csvText, delimiter = ',') {
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;

    for (let i = 0; i < csvText.length; i++) {
      const ch = csvText[i];
      const next = csvText[i + 1];

      if (inQuotes) {
        if (ch === '"' && next === '"') {
          field += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          field += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === delimiter) {
          row.push(field);
          field = '';
        } else if (ch === '\r' && next === '\n') {
          row.push(field);
          rows.push(row);
          row = [];
          field = '';
          i++;
        } else if (ch === '\n' || ch === '\r') {
          row.push(field);
          rows.push(row);
          row = [];
          field = '';
        } else {
          field += ch;
        }
      }
    }

    if (field.length > 0 || row.length > 0) {
      row.push(field);
      rows.push(row);
    }

    return rows.filter((r) => !(r.length === 1 && r[0].trim() === ''));
  }

  function csvToJson(csvText) {
    const rows = parseCsvRows((csvText || '').trim());
    if (rows.length === 0) throw new Error('Paste or load valid CSV text first.');
    const headers = rows[0].map((h, idx) => h.trim() || `column_${idx + 1}`);
    const data = rows.slice(1).map((r) => {
      const obj = {};
      headers.forEach((key, idx) => {
        const raw = r[idx] !== undefined ? r[idx] : '';
        const trimmed = raw.trim();
        if (trimmed !== '' && !Number.isNaN(Number(trimmed)) && !/^0\d+/.test(trimmed)) {
          obj[key] = Number(trimmed);
        } else if (trimmed === 'true') {
          obj[key] = true;
        } else if (trimmed === 'false') {
          obj[key] = false;
        } else {
          obj[key] = raw;
        }
      });
      return obj;
    });
    return JSON.stringify(data, null, 2);
  }

  function jsonToCsv(jsonText) {
    let parsed;
    try {
      parsed = JSON.parse((jsonText || '').trim());
    } catch {
      throw new Error('Invalid JSON syntax. Please check brackets and quotes.');
    }

    const list = Array.isArray(parsed) ? parsed : [parsed];
    if (list.length === 0 || typeof list[0] !== 'object' || list[0] === null) {
      throw new Error('JSON must be an object or an array of objects.');
    }

    const headers = [];
    const seen = new Set();
    list.forEach((item) => {
      if (item && typeof item === 'object') {
        Object.keys(item).forEach((k) => {
          if (!seen.has(k)) {
            seen.add(k);
            headers.push(k);
          }
        });
      }
    });

    const escCell = (val) => {
      if (val === null || val === undefined) return '';
      const str = typeof val === 'object' ? JSON.stringify(val) : String(val);
      if (/[",\r\n]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const lines = [headers.map(escCell).join(',')];
    list.forEach((item) => {
      lines.push(headers.map((h) => escCell(item?.[h])).join(','));
    });

    return lines.join('\n');
  }

  function wrapLines(text, font, fontSize, maxWidth) {
    const words = text.split(/\s+/);
    const lines = [];
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        // Break oversized single token if needed
        if (font.widthOfTextAtSize(word, fontSize) > maxWidth) {
          let chunk = '';
          for (const ch of word) {
            if (font.widthOfTextAtSize(chunk + ch, fontSize) <= maxWidth) {
              chunk += ch;
            } else {
              if (chunk) lines.push(chunk);
              chunk = ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
    return lines.length ? lines : [''];
  }

  function cleanInlineMarkdown(str) {
    return str
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/__([^_]+)__/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/[^\u0020-\u00FF•–—‘’“”…€]/g, '');
  }

  async function markdownToPdf(mdText, title = 'document', onProgress) {
    const content = (mdText || '').trim();
    if (!content) throw new Error('Enter some Markdown text first.');
    if (!global.PDFLib) throw new Error('PDF library is not loaded.');

    const { PDFDocument, StandardFonts, rgb } = global.PDFLib;
    const pdfDoc = await PDFDocument.create();
    const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const fontMono = await pdfDoc.embedFont(StandardFonts.Courier);

    const pageW = 595.28; // A4
    const pageH = 841.89;
    const margin = 52;
    const maxW = pageW - margin * 2;

    let page = pdfDoc.addPage([pageW, pageH]);
    let y = pageH - margin;

    const ensureSpace = (needed) => {
      if (y - needed < margin) {
        page = pdfDoc.addPage([pageW, pageH]);
        y = pageH - margin;
      }
    };

    const rawLines = content.split(/\r?\n/);
    let inCodeBlock = false;

    for (let i = 0; i < rawLines.length; i++) {
      const raw = rawLines[i];
      const trimmed = raw.trim();

      if (trimmed.startsWith('```')) {
        inCodeBlock = !inCodeBlock;
        y -= 6;
        continue;
      }

      if (inCodeBlock) {
        const codeLines = wrapLines(raw || ' ', fontMono, 9.5, maxW - 16);
        for (const cl of codeLines) {
          ensureSpace(16);
          page.drawRectangle({ x: margin, y: y - 4, width: maxW, height: 15, color: rgb(0.95, 0.96, 0.98) });
          page.drawText(cl, { x: margin + 8, y, size: 9.5, font: fontMono, color: rgb(0.12, 0.16, 0.23) });
          y -= 15;
        }
        continue;
      }

      if (!trimmed) {
        y -= 10;
        continue;
      }

      if (/^---+$/.test(trimmed)) {
        ensureSpace(16);
        page.drawLine({ start: { x: margin, y }, end: { x: pageW - margin, y }, thickness: 0.8, color: rgb(0.82, 0.85, 0.9) });
        y -= 14;
        continue;
      }

      let font = fontRegular;
      let size = 11;
      let lineHeight = 16;
      let color = rgb(0.15, 0.2, 0.28);
      let indent = 0;
      let text = cleanInlineMarkdown(trimmed);

      if (trimmed.startsWith('# ')) {
        font = fontBold;
        size = 20;
        lineHeight = 26;
        color = rgb(0.06, 0.09, 0.16);
        text = cleanInlineMarkdown(trimmed.slice(2));
        y -= 4;
      } else if (trimmed.startsWith('## ')) {
        font = fontBold;
        size = 15;
        lineHeight = 21;
        color = rgb(0.08, 0.12, 0.2);
        text = cleanInlineMarkdown(trimmed.slice(3));
        y -= 4;
      } else if (trimmed.startsWith('### ')) {
        font = fontBold;
        size = 12.5;
        lineHeight = 18;
        text = cleanInlineMarkdown(trimmed.slice(4));
        y -= 2;
      } else if (/^[-*]\s+/.test(trimmed)) {
        indent = 14;
        text = '•  ' + cleanInlineMarkdown(trimmed.replace(/^[-*]\s+/, ''));
      } else if (trimmed.startsWith('> ')) {
        indent = 14;
        color = rgb(0.35, 0.42, 0.52);
        text = cleanInlineMarkdown(trimmed.slice(2));
      }

      const wrapped = wrapLines(text, font, size, maxW - indent);
      for (const line of wrapped) {
        ensureSpace(lineHeight);
        if (trimmed.startsWith('> ')) {
          page.drawRectangle({ x: margin, y: y - 3, width: 2.5, height: size + 2, color: rgb(0.23, 0.51, 0.96) });
        }
        page.drawText(line, { x: margin + indent, y, size, font, color });
        y -= lineHeight;
      }

      if (trimmed.startsWith('#')) y -= 4;
      if (onProgress && i % 10 === 0) onProgress(i + 1, rawLines.length);
    }

    if (onProgress) onProgress(rawLines.length, rawLines.length);
    const outBytes = await pdfDoc.save();
    const safeTitle = (title || 'markdown-document').replace(/\.pdf$/i, '').replace(/[^\w.-]+/g, '-');
    return {
      blob: new Blob([outBytes], { type: 'application/pdf' }),
      filename: `${safeTitle}.pdf`,
      size: outBytes.byteLength
    };
  }

  /* ========================================================================
     4. CRYPTO FILE HASH CHECKER (Web Crypto API)
     ======================================================================== */
  function bufToHex(buffer) {
    return Array.from(new Uint8Array(buffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  async function computeFileHashes(file) {
    if (!global.crypto || !global.crypto.subtle) {
      throw new Error('Web Crypto API is unavailable in this browser context.');
    }
    const buf = await file.arrayBuffer();
    const algos = ['SHA-256', 'SHA-512', 'SHA-384', 'SHA-1'];
    const results = {};
    for (const alg of algos) {
      const digest = await global.crypto.subtle.digest(alg, buf);
      results[alg] = bufToHex(digest);
    }
    return results;
  }

  /* ========================================================================
     5. TEXT DIFF, WORD COUNTER & BASE64
     ======================================================================== */
  function computeLineDiff(textA, textB) {
    const a = String(textA ?? '').split(/\r?\n/);
    const b = String(textB ?? '').split(/\r?\n/);
    const max = Math.max(a.length, b.length);
    const diffs = [];
    for (let i = 0; i < max; i++) {
      const left = a[i];
      const right = b[i];
      if (left === right) {
        diffs.push({ line: i + 1, status: 'same', left: left ?? '', right: right ?? '' });
      } else if (left === undefined) {
        diffs.push({ line: i + 1, status: 'added', left: '', right });
      } else if (right === undefined) {
        diffs.push({ line: i + 1, status: 'removed', left, right: '' });
      } else {
        diffs.push({ line: i + 1, status: 'changed', left, right });
      }
    }
    return diffs;
  }

  function computeTextStats(text) {
    const str = String(text ?? '');
    const trimmed = str.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const chars = str.length;
    const charsNoSpaces = str.replace(/\s/g, '').length;
    const lines = str ? str.split(/\r?\n/).length : 0;
    const readingMins = Math.max(1, Math.ceil(words / 200));
    return { words, chars, charsNoSpaces, lines, readingMins: words === 0 ? 0 : readingMins };
  }

  function encodeBase64Utf8(str) {
    const bytes = new TextEncoder().encode(String(str ?? ''));
    let binary = '';
    bytes.forEach((b) => {
      binary += String.fromCharCode(b);
    });
    return global.btoa(binary);
  }

  function decodeBase64Utf8(b64) {
    const clean = String(b64 ?? '').trim();
    const binary = global.atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }

  global.UtilityTools = {
    createZipFromFiles,
    inspectZipFile,
    extractZipEntryBlob,
    buildWifiPayload,
    generateQrOutputs,
    csvToJson,
    jsonToCsv,
    markdownToPdf,
    computeFileHashes,
    computeLineDiff,
    computeTextStats,
    encodeBase64Utf8,
    decodeBase64Utf8
  };
})(window);
