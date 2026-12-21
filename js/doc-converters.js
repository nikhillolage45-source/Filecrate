/**
 * FileCrate — 100% Client-Side Universal Document <-> PDF Converters
 * Handles PDF -> Word (.docx), Word (.docx) -> PDF, PDF -> Excel/CSV, and PDF -> Text/Markdown/HTML.
 */
(function (global) {
  'use strict';

  function ensurePdfJsWorker() {
    if (global.pdfjsLib && !global.pdfjsLib.GlobalWorkerOptions.workerSrc) {
      global.pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    }
  }

  function stripExt(name) {
    return (name || 'document').replace(/\.[^/.]+$/, '');
  }

  function escapeXml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function safeWinAnsi(str) {
    return String(str ?? '').replace(/[^\u0020-\u00FF•–—‘’“”…€]/g, '');
  }

  /**
   * Extract structured lines (grouped by Y position) from every page of a PDF
   */
  async function extractPdfStructuredPages(file, onProgress) {
    ensurePdfJsWorker();
    const bytes = await file.arrayBuffer();
    const pdf = await global.pdfjsLib.getDocument({ data: bytes.slice(0) }).promise;
    const total = pdf.numPages;
    const pages = [];

    for (let p = 1; p <= total; p++) {
      const page = await pdf.getPage(p);
      const tc = await page.getTextContent();
      const items = tc.items
        .filter((it) => it.str && it.str.trim() !== '')
        .map((it) => ({
          str: it.str,
          x: it.transform[4],
          y: it.transform[5],
          w: it.width || 0,
          h: Math.abs(it.height || it.transform[3] || 11)
        }));

      // Sort top-to-bottom (descending Y), then left-to-right (ascending X)
      items.sort((a, b) => {
        if (Math.abs(a.y - b.y) <= 3.5) return a.x - b.x;
        return b.y - a.y;
      });

      const lines = [];
      for (const item of items) {
        const lastLine = lines[lines.length - 1];
        if (lastLine && Math.abs(lastLine.y - item.y) <= 3.5) {
          lastLine.items.push(item);
        } else {
          lines.push({ y: item.y, maxH: item.h, items: [item] });
        }
      }

      lines.forEach((line) => {
        line.items.sort((a, b) => a.x - b.x);
        line.maxH = line.items.reduce((m, it) => Math.max(m, it.h), 10);
        let text = '';
        let prevEnd = null;
        for (const it of line.items) {
          if (prevEnd !== null && it.x - prevEnd > 2.5 && !text.endsWith(' ') && !it.str.startsWith(' ')) {
            text += ' ';
          }
          text += it.str;
          prevEnd = it.x + it.w;
        }
        line.text = text.trim();
      });

      pages.push({
        pageNumber: p,
        lines: lines.filter((l) => l.text.length > 0)
      });

      if (onProgress) onProgress(p, total);
    }

    return pages;
  }

  /**
   * 1. PDF -> WORD (.docx OpenXML Archive)
   */
  async function pdfToDocx(file, onProgress) {
    if (!global.JSZip) throw new Error('JSZip library is not loaded.');
    const pages = await extractPdfStructuredPages(file, onProgress);

    // Estimate body font size across document to detect headings
    const heights = [];
    pages.forEach((p) => p.lines.forEach((l) => heights.push(l.maxH)));
    heights.sort((a, b) => a - b);
    const medianH = heights.length ? heights[Math.floor(heights.length / 2)] : 11;

    const paragraphsXml = [];
    pages.forEach((page, pIdx) => {
      if (pIdx > 0) {
        paragraphsXml.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
      }
      if (page.lines.length === 0) {
        paragraphsXml.push(`<w:p><w:r><w:t>[Page ${page.pageNumber} contains no selectable text — try Clear Text &amp; Document or OCR]</w:t></w:r></w:p>`);
        return;
      }

      page.lines.forEach((line) => {
        const isHeading = line.maxH >= medianH * 1.28 && line.text.length <= 120;
        const sizeHalfPts = Math.round((isHeading ? Math.min(24, line.maxH) : 11) * 2);
        const rPr = isHeading
          ? `<w:rPr><w:b/><w:sz w:val="${sizeHalfPts}"/></w:rPr>`
          : `<w:rPr><w:sz w:val="22"/></w:rPr>`;
        paragraphsXml.push(
          `<w:p><w:pPr><w:spacing w:after="${isHeading ? 160 : 100}"/></w:pPr><w:r>${rPr}<w:t xml:space="preserve">${escapeXml(
            line.text
          )}</w:t></w:r></w:p>`
        );
      });
    });

    const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${paragraphsXml.join('\n    ')}
    <w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr>
  </w:body>
</w:document>`;

    const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

    const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

    const zip = new global.JSZip();
    zip.file('[Content_Types].xml', contentTypesXml);
    zip.folder('_rels').file('.rels', relsXml);
    zip.folder('word').file('document.xml', documentXml);

    const blob = await zip.generateAsync({
      type: 'blob',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    });

    return {
      blob,
      filename: `${stripExt(file.name)}.docx`,
      size: blob.size,
      pageCount: pages.length
    };
  }

  /**
   * 2. WORD (.docx) -> PDF
   */
  function wrapTextLines(text, font, fontSize, maxWidth) {
    const words = safeWinAnsi(text).split(/\s+/);
    const lines = [];
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        if (font.widthOfTextAtSize(word, fontSize) > maxWidth) {
          let chunk = '';
          for (const ch of word) {
            if (font.widthOfTextAtSize(chunk + ch, fontSize) <= maxWidth) chunk += ch;
            else {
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

  async function docxToPdf(file, onProgress) {
    if (!global.JSZip || !global.PDFLib) throw new Error('Required libraries are not loaded.');
    const buf = await file.arrayBuffer();
    const zip = await global.JSZip.loadAsync(buf);
    const docXmlFile = zip.file('word/document.xml');
    if (!docXmlFile) {
      throw new Error('Could not find word/document.xml. Please upload a valid .docx file.');
    }

    const xmlStr = await docXmlFile.async('text');
    const xmlDoc = new DOMParser().parseFromString(xmlStr, 'application/xml');
    const pNodes = Array.from(xmlDoc.getElementsByTagName('w:p'));

    const blocks = [];
    pNodes.forEach((p) => {
      const texts = Array.from(p.getElementsByTagName('w:t')).map((t) => t.textContent || '');
      const text = texts.join('').trim();
      const styleEl = p.getElementsByTagName('w:pStyle')[0];
      const styleVal = (styleEl?.getAttribute('w:val') || '').toLowerCase();
      const hasBold = p.getElementsByTagName('w:b').length > 0 && text.length <= 90;
      const isHeading = styleVal.includes('heading') || styleVal.includes('title');
      blocks.push({ text, isHeading, isBold: hasBold, styleVal });
    });

    const { PDFDocument, StandardFonts, rgb } = global.PDFLib;
    const pdfDoc = await PDFDocument.create();
    const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    const pageW = 595.28;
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

    for (let i = 0; i < blocks.length; i++) {
      const blk = blocks[i];
      if (!blk.text) {
        y -= 8;
        continue;
      }

      const font = blk.isHeading || blk.isBold ? fontBold : fontRegular;
      const size = blk.styleVal.includes('title') ? 19 : blk.isHeading ? 14.5 : 11;
      const lh = size + 5.5;
      const color = blk.isHeading ? rgb(0.06, 0.09, 0.16) : rgb(0.16, 0.21, 0.29);

      const wrapped = wrapTextLines(blk.text, font, size, maxW);
      for (const line of wrapped) {
        ensureSpace(lh);
        page.drawText(line, { x: margin, y, size, font, color });
        y -= lh;
      }
      y -= blk.isHeading ? 6 : 4;
      if (onProgress && i % 15 === 0) onProgress(i + 1, blocks.length);
    }

    if (onProgress) onProgress(blocks.length || 1, blocks.length || 1);
    const outBytes = await pdfDoc.save();
    return {
      blob: new Blob([outBytes], { type: 'application/pdf' }),
      filename: `${stripExt(file.name)}.pdf`,
      size: outBytes.byteLength
    };
  }

  /**
   * 3. PDF -> EXCEL / CSV (.csv)
   */
  async function pdfToCsv(file, opts = {}, onProgress) {
    const gapThreshold = Number(opts.columnGap) || 14;
    const pages = await extractPdfStructuredPages(file, onProgress);
    const csvRows = [];

    const escCsv = (val) => {
      const str = String(val ?? '');
      return /[",\r\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
    };

    pages.forEach((page) => {
      page.lines.forEach((line) => {
        const cells = [];
        let currentCell = '';
        let prevEnd = null;
        for (const it of line.items) {
          if (prevEnd !== null && it.x - prevEnd >= gapThreshold) {
            cells.push(currentCell.trim());
            currentCell = it.str;
          } else {
            if (prevEnd !== null && it.x - prevEnd > 2 && !currentCell.endsWith(' ') && !it.str.startsWith(' ')) {
              currentCell += ' ';
            }
            currentCell += it.str;
          }
          prevEnd = it.x + it.w;
        }
        if (currentCell.trim()) cells.push(currentCell.trim());
        if (cells.length > 0) csvRows.push(cells);
      });
    });

    const csvText = csvRows.map((r) => r.map(escCsv).join(',')).join('\n');
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8' });
    return {
      blob,
      filename: `${stripExt(file.name)}.csv`,
      size: blob.size,
      rowCount: csvRows.length,
      previewRows: csvRows.slice(0, 12)
    };
  }

  /**
   * 4. PDF -> TEXT / MARKDOWN / HTML
   */
  async function pdfToTextFormat(file, format = 'txt', onProgress) {
    const pages = await extractPdfStructuredPages(file, onProgress);
    const heights = [];
    pages.forEach((p) => p.lines.forEach((l) => heights.push(l.maxH)));
    heights.sort((a, b) => a - b);
    const medianH = heights.length ? heights[Math.floor(heights.length / 2)] : 11;

    let outText = '';
    let mime = 'text/plain;charset=utf-8';
    let ext = 'txt';

    if (format === 'md') {
      ext = 'md';
      mime = 'text/markdown;charset=utf-8';
      outText = pages
        .map((p) => {
          const body = p.lines
            .map((l) => (l.maxH >= medianH * 1.35 && l.text.length <= 100 ? `## ${l.text}` : l.text))
            .join('\n\n');
          return `<!-- Page ${p.pageNumber} -->\n\n${body}`;
        })
        .join('\n\n---\n\n');
    } else if (format === 'html') {
      ext = 'html';
      mime = 'text/html;charset=utf-8';
      const sections = pages
        .map((p) => {
          const body = p.lines
            .map((l) =>
              l.maxH >= medianH * 1.35 && l.text.length <= 100
                ? `<h2>${escapeHtml(l.text)}</h2>`
                : `<p>${escapeHtml(l.text)}</p>`
            )
            .join('\n    ');
          return `  <section data-page="${p.pageNumber}">\n    ${body}\n  </section>`;
        })
        .join('\n  <hr />\n');
      outText = `<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <title>${escapeHtml(
        stripExt(file.name)
      )}</title>\n  <style>body{font-family:system-ui,sans-serif;max-width:760px;margin:40px auto;padding:0 20px;line-height:1.6;color:#0f172a}hr{border:none;border-top:1px solid #e2e8f0;margin:28px 0}</style>\n</head>\n<body>\n${sections}\n</body>\n</html>`;
    } else {
      outText = pages
        .map((p) => `=== Page ${p.pageNumber} ===\n\n${p.lines.map((l) => l.text).join('\n')}`)
        .join('\n\n');
    }

    const blob = new Blob([outText], { type: mime });
    return {
      blob,
      filename: `${stripExt(file.name)}.${ext}`,
      size: blob.size,
      previewText: outText.slice(0, 3000)
    };
  }

  /**
   * 5. POWERPOINT (.pptx) -> PDF
   */
  async function pptxToPdf(file, onProgress) {
    if (!global.JSZip || !global.PDFLib) throw new Error('Required libraries are not loaded.');
    const buf = await file.arrayBuffer();
    const zip = await global.JSZip.loadAsync(buf);

    const slidePaths = Object.keys(zip.files)
      .filter((p) => /^ppt\/slides\/slide\d+\.xml$/i.test(p))
      .sort((a, b) => {
        const na = parseInt(a.match(/slide(\d+)\.xml/i)[1], 10);
        const nb = parseInt(b.match(/slide(\d+)\.xml/i)[1], 10);
        return na - nb;
      });

    if (slidePaths.length === 0) {
      throw new Error('No slides found. Please upload a valid .pptx PowerPoint file.');
    }

    const { PDFDocument, StandardFonts, rgb } = global.PDFLib;
    const pdfDoc = await PDFDocument.create();
    const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    const slideW = 960;
    const slideH = 540;
    const margin = 56;
    const maxW = slideW - margin * 2;

    for (let i = 0; i < slidePaths.length; i++) {
      const xmlStr = await zip.file(slidePaths[i]).async('text');
      const xmlDoc = new DOMParser().parseFromString(xmlStr, 'application/xml');
      const spNodes = Array.from(xmlDoc.getElementsByTagName('p:sp'));

      const page = pdfDoc.addPage([slideW, slideH]);
      page.drawRectangle({ x: 0, y: 0, width: slideW, height: slideH, color: rgb(0.99, 0.99, 1) });
      page.drawRectangle({ x: 0, y: slideH - 8, width: slideW, height: 8, color: rgb(0.15, 0.39, 0.92) });

      let y = slideH - 64;
      let slideHasText = false;

      spNodes.forEach((sp, spIdx) => {
        const nvPr = sp.getElementsByTagName('p:ph')[0];
        const phType = (nvPr?.getAttribute('type') || '').toLowerCase();
        const isTitle = phType.includes('title') || (spIdx === 0 && !phType);

        const pNodes = Array.from(sp.getElementsByTagName('a:p'));
        pNodes.forEach((p) => {
          const txt = Array.from(p.getElementsByTagName('a:t'))
            .map((t) => t.textContent || '')
            .join('')
            .trim();
          if (!txt) return;
          slideHasText = true;

          const font = isTitle ? fontBold : fontRegular;
          const size = isTitle ? 26 : 16;
          const lh = isTitle ? 34 : 23;
          const color = isTitle ? rgb(0.06, 0.09, 0.16) : rgb(0.2, 0.25, 0.34);
          const prefix = !isTitle && p.getElementsByTagName('a:buChar').length > 0 ? '•  ' : '';

          const wrapped = wrapTextLines(prefix + txt, font, size, maxW);
          for (const line of wrapped) {
            if (y < 48) break;
            page.drawText(line, { x: margin, y, size, font, color });
            y -= lh;
          }
          y -= isTitle ? 10 : 6;
        });
        y -= 6;
      });

      if (!slideHasText) {
        page.drawText(`Slide ${i + 1} (No extractable text)`, {
          x: margin,
          y: slideH / 2,
          size: 16,
          font: fontRegular,
          color: rgb(0.45, 0.5, 0.6)
        });
      }

      page.drawText(`Slide ${i + 1} / ${slidePaths.length}`, {
        x: slideW - 110,
        y: 20,
        size: 10,
        font: fontRegular,
        color: rgb(0.5, 0.55, 0.65)
      });

      if (onProgress) onProgress(i + 1, slidePaths.length);
    }

    const outBytes = await pdfDoc.save();
    return {
      blob: new Blob([outBytes], { type: 'application/pdf' }),
      filename: `${stripExt(file.name)}.pdf`,
      size: outBytes.byteLength
    };
  }

  /**
   * 6. EXCEL (.xlsx) / CSV -> PDF
   */
  function colLettersToIndex(letters) {
    let idx = 0;
    for (let i = 0; i < letters.length; i++) {
      idx = idx * 26 + (letters.charCodeAt(i) - 64);
    }
    return idx - 1;
  }

  async function parseXlsxRows(file) {
    if (!global.JSZip) throw new Error('JSZip library is not loaded.');
    const buf = await file.arrayBuffer();
    const zip = await global.JSZip.loadAsync(buf);

    // Read shared strings if present
    const sharedStrings = [];
    const ssFile = zip.file('xl/sharedStrings.xml');
    if (ssFile) {
      const ssXml = new DOMParser().parseFromString(await ssFile.async('text'), 'application/xml');
      Array.from(ssXml.getElementsByTagName('si')).forEach((si) => {
        const text = Array.from(si.getElementsByTagName('t'))
          .map((t) => t.textContent || '')
          .join('');
        sharedStrings.push(text);
      });
    }

    const sheetPaths = Object.keys(zip.files)
      .filter((p) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(p))
      .sort();
    if (sheetPaths.length === 0) throw new Error('No worksheet found inside .xlsx file.');

    const sheetXml = new DOMParser().parseFromString(await zip.file(sheetPaths[0]).async('text'), 'application/xml');
    const rowNodes = Array.from(sheetXml.getElementsByTagName('row'));
    const rows = [];

    rowNodes.forEach((rowNode) => {
      const rowArr = [];
      Array.from(rowNode.getElementsByTagName('c')).forEach((c) => {
        const ref = c.getAttribute('r') || '';
        const colMatch = ref.match(/^([A-Z]+)/i);
        const colIdx = colMatch ? colLettersToIndex(colMatch[1].toUpperCase()) : rowArr.length;
        const t = c.getAttribute('t') || '';
        let val = '';
        if (t === 's') {
          const idx = parseInt(c.getElementsByTagName('v')[0]?.textContent || '', 10);
          val = !Number.isNaN(idx) ? sharedStrings[idx] ?? '' : '';
        } else if (t === 'inlineStr') {
          val = Array.from(c.getElementsByTagName('t'))
            .map((el) => el.textContent || '')
            .join('');
        } else {
          val = c.getElementsByTagName('v')[0]?.textContent || '';
        }
        while (rowArr.length <= colIdx) rowArr.push('');
        rowArr[colIdx] = val;
      });
      if (rowArr.some((cell) => String(cell).trim() !== '')) rows.push(rowArr);
    });

    return rows;
  }

  function parseSimpleCsv(text) {
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const next = text[i + 1];
      if (inQuotes) {
        if (ch === '"' && next === '"') { field += '"'; i++; }
        else if (ch === '"') inQuotes = false;
        else field += ch;
      } else {
        if (ch === '"') inQuotes = true;
        else if (ch === ',') { row.push(field); field = ''; }
        else if (ch === '\r' && next === '\n') { row.push(field); rows.push(row); row = []; field = ''; i++; }
        else if (ch === '\n' || ch === '\r') { row.push(field); rows.push(row); row = []; field = ''; }
        else field += ch;
      }
    }
    if (field.length > 0 || row.length > 0) { row.push(field); rows.push(row); }
    return rows.filter((r) => r.some((c) => String(c).trim() !== ''));
  }

  async function excelToPdf(file, onProgress) {
    if (!global.PDFLib) throw new Error('PDF library is not loaded.');
    const isCsv = file.name.toLowerCase().endsWith('.csv') || file.type === 'text/csv';
    const rows = isCsv ? parseSimpleCsv(await file.text()) : await parseXlsxRows(file);

    if (!rows || rows.length === 0) {
      throw new Error('No spreadsheet data found in this file.');
    }

    const maxCols = Math.min(12, Math.max(1, ...rows.map((r) => r.length)));
    const landscape = maxCols > 5;
    const pageW = landscape ? 841.89 : 595.28;
    const pageH = landscape ? 595.28 : 841.89;
    const margin = 36;
    const tableW = pageW - margin * 2;
    const colW = tableW / maxCols;
    const rowH = 22;

    const { PDFDocument, StandardFonts, rgb } = global.PDFLib;
    const pdfDoc = await PDFDocument.create();
    const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    let page = pdfDoc.addPage([pageW, pageH]);
    let y = pageH - margin;

    page.drawText(safeWinAnsi(stripExt(file.name)), { x: margin, y: y - 4, size: 13, font: fontBold, color: rgb(0.06, 0.09, 0.16) });
    y -= 24;

    const fontSize = maxCols > 7 ? 8.5 : 9.5;

    for (let r = 0; r < rows.length; r++) {
      if (y - rowH < margin) {
        page = pdfDoc.addPage([pageW, pageH]);
        y = pageH - margin;
      }

      const isHeader = r === 0;
      const bg = isHeader ? rgb(0.15, 0.39, 0.92) : r % 2 === 1 ? rgb(0.97, 0.98, 0.99) : rgb(1, 1, 1);
      page.drawRectangle({
        x: margin,
        y: y - rowH,
        width: tableW,
        height: rowH,
        color: bg,
        borderColor: rgb(0.85, 0.88, 0.92),
        borderWidth: 0.6
      });

      const row = rows[r];
      for (let c = 0; c < maxCols; c++) {
        const rawCell = safeWinAnsi(row[c] ?? '');
        let cellText = rawCell;
        const font = isHeader ? fontBold : fontRegular;
        const maxCellW = colW - 10;
        while (cellText.length > 1 && font.widthOfTextAtSize(cellText, fontSize) > maxCellW) {
          cellText = cellText.slice(0, -2) + '…';
        }
        page.drawText(cellText, {
          x: margin + c * colW + 5,
          y: y - rowH + 7,
          size: fontSize,
          font,
          color: isHeader ? rgb(1, 1, 1) : rgb(0.15, 0.2, 0.28)
        });
      }

      y -= rowH;
      if (onProgress && r % 20 === 0) onProgress(r + 1, rows.length);
    }

    if (onProgress) onProgress(rows.length, rows.length);
    const outBytes = await pdfDoc.save();
    return {
      blob: new Blob([outBytes], { type: 'application/pdf' }),
      filename: `${stripExt(file.name)}.pdf`,
      size: outBytes.byteLength
    };
  }

  /**
   * 7. HTML -> PDF
   */
  async function htmlToPdf(htmlString, title = 'webpage', onProgress) {
    if (!global.PDFLib) throw new Error('PDF library is not loaded.');
    const raw = (htmlString || '').trim();
    if (!raw) throw new Error('Paste HTML code or upload an .html file first.');

    const doc = new DOMParser().parseFromString(raw, 'text/html');
    doc.querySelectorAll('script, style, noscript, svg').forEach((el) => el.remove());

    const blocks = [];
    const walk = (node) => {
      if (node.nodeType !== 1) return;
      const tag = node.tagName.toLowerCase();
      if (['h1', 'h2', 'h3', 'h4', 'p', 'li', 'blockquote', 'pre', 'tr'].includes(tag)) {
        const text =
          tag === 'tr'
            ? Array.from(node.children).map((c) => c.textContent.trim()).join('   |   ')
            : node.textContent.replace(/\s+/g, ' ').trim();
        if (text) blocks.push({ tag, text });
        return;
      }
      Array.from(node.children).forEach(walk);
    };

    if (doc.body) {
      walk(doc.body);
      if (blocks.length === 0 && doc.body.textContent.trim()) {
        doc.body.textContent
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean)
          .forEach((text) => blocks.push({ tag: 'p', text }));
      }
    }

    if (blocks.length === 0) throw new Error('No readable text content found in this HTML.');

    const { PDFDocument, StandardFonts, rgb } = global.PDFLib;
    const pdfDoc = await PDFDocument.create();
    const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const fontMono = await pdfDoc.embedFont(StandardFonts.Courier);

    const pageW = 595.28;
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

    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      let font = fontRegular;
      let size = 11;
      let lh = 16;
      let color = rgb(0.15, 0.2, 0.28);
      let indent = 0;
      let text = b.text;

      if (b.tag === 'h1') { font = fontBold; size = 20; lh = 26; color = rgb(0.06, 0.09, 0.16); }
      else if (b.tag === 'h2') { font = fontBold; size = 16; lh = 22; color = rgb(0.08, 0.12, 0.2); }
      else if (b.tag === 'h3' || b.tag === 'h4') { font = fontBold; size = 13; lh = 18; }
      else if (b.tag === 'li') { indent = 14; text = '•  ' + b.text; }
      else if (b.tag === 'pre') { font = fontMono; size = 9.5; lh = 14; indent = 8; }
      else if (b.tag === 'blockquote') { indent = 14; color = rgb(0.35, 0.42, 0.52); }

      const wrapped = wrapTextLines(text, font, size, maxW - indent);
      for (const line of wrapped) {
        ensureSpace(lh);
        page.drawText(line, { x: margin + indent, y, size, font, color });
        y -= lh;
      }
      y -= b.tag.startsWith('h') ? 6 : 4;
      if (onProgress && i % 15 === 0) onProgress(i + 1, blocks.length);
    }

    if (onProgress) onProgress(blocks.length, blocks.length);
    const outBytes = await pdfDoc.save();
    return {
      blob: new Blob([outBytes], { type: 'application/pdf' }),
      filename: `${stripExt(title || 'webpage')}.pdf`,
      size: outBytes.byteLength
    };
  }

  /**
   * 8. PDF -> POWERPOINT (.pptx OpenXML Presentation)
   */
  async function pdfToPptx(file, onProgress) {
    ensurePdfJsWorker();
    if (!global.JSZip) throw new Error('JSZip library is not loaded.');

    const bytes = await file.arrayBuffer();
    const pdf = await global.pdfjsLib.getDocument({ data: bytes.slice(0) }).promise;
    const total = pdf.numPages;

    const firstPage = await pdf.getPage(1);
    const firstVp = firstPage.getViewport({ scale: 1 });
    const cx = Math.round(firstVp.width * 12700);
    const cy = Math.round(firstVp.height * 12700);

    const zip = new global.JSZip();
    const slideOverrides = [];
    const sldIdList = [];
    const presRels = [];

    for (let i = 1; i <= total; i++) {
      const page = await pdf.getPage(i);
      const vp = page.getViewport({ scale: 1.5 });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(vp.width));
      canvas.height = Math.max(1, Math.floor(vp.height));
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;

      const pngBlob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
      const pngBuf = await pngBlob.arrayBuffer();
      zip.file(`ppt/media/slide${i}.png`, pngBuf);

      const slideCx = Math.round(page.getViewport({ scale: 1 }).width * 12700);
      const slideCy = Math.round(page.getViewport({ scale: 1 }).height * 12700);

      zip.file(
        `ppt/slides/slide${i}.xml`,
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
      <p:pic>
        <p:nvPicPr><p:cNvPr id="2" name="Page ${i}"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr>
        <p:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>
        <p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${slideCx}" cy="${slideCy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
      </p:pic>
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>`
      );

      zip.file(
        `ppt/slides/_rels/slide${i}.xml.rels`,
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/slide${i}.png"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
</Relationships>`
      );

      slideOverrides.push(
        `<Override PartName="/ppt/slides/slide${i}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`
      );
      sldIdList.push(`<p:sldId id="${255 + i}" r:id="rId${i + 1}"/>`);
      presRels.push(
        `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${i}.xml"/>`
      );

      if (onProgress) onProgress(i, total);
    }

    zip.file(
      '[Content_Types].xml',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="png" ContentType="image/png"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  <Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>
  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>
  <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>
  ${slideOverrides.join('\n  ')}
</Types>`
    );

    zip.file(
      '_rels/.rels',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/presentation" Target="ppt/presentation.xml"/>
</Relationships>`
    );

    zip.file(
      'ppt/presentation.xml',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>
  <p:sldIdLst>${sldIdList.join('')}</p:sldIdLst>
  <p:sldSz cx="${cx}" cy="${cy}"/>
  <p:notesSz cx="${cy}" cy="${cx}"/>
</p:presentation>`
    );

    zip.file(
      'ppt/_rels/presentation.xml.rels',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>
  ${presRels.join('\n  ')}
</Relationships>`
    );

    zip.file(
      'ppt/slideMasters/slideMaster1.xml',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
  <p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>
</p:sldMaster>`
    );

    zip.file(
      'ppt/slideMasters/_rels/slideMaster1.xml.rels',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>`
    );

    zip.file(
      'ppt/slideLayouts/slideLayout1.xml',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>
</p:sldLayout>`
    );

    zip.file(
      'ppt/slideLayouts/_rels/slideLayout1.xml.rels',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>`
    );

    zip.file(
      'ppt/theme/theme1.xml',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="FileCrate">
  <a:themeElements>
    <a:clrScheme name="Office"><a:dk1><a:sysClr val="windowText" lastClr="000000"/></a:dk1><a:lt1><a:sysClr val="window" lastClr="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="1F497D"/></a:dk2><a:lt2><a:srgbClr val="EEECE1"/></a:lt2><a:accent1><a:srgbClr val="4F81BD"/></a:accent1><a:accent2><a:srgbClr val="C0504D"/></a:accent2><a:accent3><a:srgbClr val="9BBB59"/></a:accent3><a:accent4><a:srgbClr val="8064A2"/></a:accent4><a:accent5><a:srgbClr val="4BACC6"/></a:accent5><a:accent6><a:srgbClr val="F79646"/></a:accent6><a:hlink><a:srgbClr val="0000FF"/></a:hlink><a:folHlink><a:srgbClr val="800080"/></a:folHlink></a:clrScheme>
    <a:fontScheme name="Office"><a:majorFont><a:latin typeface="Calibri"/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/></a:minorFont></a:fontScheme>
    <a:fmtScheme name="Office"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme>
  </a:themeElements>
</a:theme>`
    );

    const blob = await zip.generateAsync({
      type: 'blob',
      mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    });

    return {
      blob,
      filename: `${stripExt(file.name)}.pptx`,
      size: blob.size
    };
  }

  /**
   * 9. PDF -> ARCHIVAL PDF/A (Flatten Forms + PDF/A-1b XMP Metadata + Marked Info)
   */
  async function pdfToPdfA(file, onProgress) {
    if (!global.PDFLib) throw new Error('PDF library is not loaded.');
    const { PDFDocument, PDFName } = global.PDFLib;
    const bytes = await file.arrayBuffer();
    const pdfDoc = await PDFDocument.load(bytes);

    if (onProgress) onProgress(1, 3);
    try {
      const form = pdfDoc.getForm();
      form.flatten();
    } catch {
      // No interactive form fields present
    }

    const xmp = `<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
  <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
    <rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/">
      <pdfaid:part>1</pdfaid:part>
      <pdfaid:conformance>B</pdfaid:conformance>
    </rdf:Description>
  </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;

    const xmpStream = pdfDoc.context.stream(xmp, {
      Type: 'Metadata',
      Subtype: 'XML'
    });
    const xmpRef = pdfDoc.context.register(xmpStream);
    pdfDoc.catalog.set(PDFName.of('Metadata'), xmpRef);
    pdfDoc.catalog.set(PDFName.of('MarkInfo'), pdfDoc.context.obj({ Marked: true }));

    if (onProgress) onProgress(2, 3);
    const outBytes = await pdfDoc.save({ useObjectStreams: false });
    if (onProgress) onProgress(3, 3);

    return {
      blob: new Blob([outBytes], { type: 'application/pdf' }),
      filename: `${stripExt(file.name)}-pdfa.pdf`,
      size: outBytes.byteLength
    };
  }

  /**
   * 10. OFFLINE FREELANCE / GST INVOICE & RECEIPT -> PDF
   */
  async function generateInvoicePdf(data = {}, onProgress) {
    const { PDFDocument, StandardFonts, rgb } = global.PDFLib;
    const pdfDoc = await PDFDocument.create();
    const fontReg = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    const pageW = 595.28;
    const pageH = 841.89;
    const margin = 44;
    const contentW = pageW - margin * 2;
    const accent = rgb(0.145, 0.388, 0.922);
    const dark = rgb(0.06, 0.09, 0.16);
    const muted = rgb(0.39, 0.45, 0.55);
    const borderCol = rgb(0.86, 0.89, 0.93);
    const softBg = rgb(0.95, 0.97, 0.99);

    const currencyMap = { INR: 'Rs. ', USD: '$', EUR: '€', GBP: '£' };
    const curPrefix = currencyMap[data.currency] || 'Rs. ';
    const fmtMoney = (n) => {
      const val = Number(n) || 0;
      return safeWinAnsi(
        `${curPrefix}${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      );
    };

    if (onProgress) onProgress(1, 3);

    const wrapText = (txt, font, size, maxW) => {
      const rawLines = safeWinAnsi(txt || '').split(/\r?\n/);
      const out = [];
      for (const rl of rawLines) {
        const words = rl.trim().split(/\s+/).filter(Boolean);
        if (!words.length) {
          out.push('');
          continue;
        }
        let line = '';
        for (const w of words) {
          const cand = line ? `${line} ${w}` : w;
          if (font.widthOfTextAtSize(cand, size) <= maxW) {
            line = cand;
          } else {
            if (line) out.push(line);
            line = w;
          }
        }
        if (line) out.push(line);
      }
      return out;
    };

    let embeddedLogo = null;
    if (data.logoDataUrl && data.logoDataUrl.startsWith('data:image/')) {
      try {
        const base64 = data.logoDataUrl.split(',')[1];
        const binStr = atob(base64);
        const bytes = new Uint8Array(binStr.length);
        for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
        embeddedLogo = data.logoDataUrl.includes('image/png')
          ? await pdfDoc.embedPng(bytes)
          : await pdfDoc.embedJpg(bytes);
      } catch {
        embeddedLogo = null;
      }
    }

    let page = pdfDoc.addPage([pageW, pageH]);
    // Top accent strip
    page.drawRectangle({ x: 0, y: pageH - 8, width: pageW, height: 8, color: accent });

    let topY = pageH - 42;
    let logoBottomY = topY;
    if (embeddedLogo) {
      const maxLW = 115;
      const maxLH = 46;
      const scale = Math.min(maxLW / embeddedLogo.width, maxLH / embeddedLogo.height, 1);
      const lw = embeddedLogo.width * scale;
      const lh = embeddedLogo.height * scale;
      page.drawImage(embeddedLogo, { x: margin, y: topY - lh + 10, width: lw, height: lh });
      logoBottomY = topY - lh;
    }

    const docType = safeWinAnsi((data.docType || 'INVOICE').toUpperCase());
    const invNum = safeWinAnsi(data.invoiceNumber || 'INV-001');
    const issueDate = safeWinAnsi(data.issueDate || '');
    const dueDate = safeWinAnsi(data.dueDate || '');

    const titleW = fontBold.widthOfTextAtSize(docType, 22);
    page.drawText(docType, { x: pageW - margin - titleW, y: topY - 4, size: 22, font: fontBold, color: accent });

    const metaRows = [
      `Number: ${invNum}`,
      issueDate ? `Date: ${issueDate}` : '',
      dueDate ? `Due: ${dueDate}` : ''
    ].filter(Boolean);
    let metaY = topY - 24;
    for (const mr of metaRows) {
      const mw = fontReg.widthOfTextAtSize(mr, 9.5);
      page.drawText(mr, { x: pageW - margin - mw, y: metaY, size: 9.5, font: fontReg, color: muted });
      metaY -= 14;
    }

    let y = Math.min(logoBottomY, metaY) - 18;
    page.drawLine({ start: { x: margin, y }, end: { x: pageW - margin, y }, thickness: 1, color: borderCol });
    y -= 20;

    // Two-column From & Bill To
    const colW = (contentW - 24) / 2;
    const drawParty = (label, name, details, gstin, xStart, startY) => {
      let cy = startY;
      page.drawText(label, { x: xStart, y: cy, size: 8.5, font: fontBold, color: accent });
      cy -= 15;
      for (const line of wrapText(name || '—', fontBold, 11, colW)) {
        page.drawText(line, { x: xStart, y: cy, size: 11, font: fontBold, color: dark });
        cy -= 14;
      }
      for (const line of wrapText(details || '', fontReg, 9.5, colW)) {
        if (!line) { cy -= 5; continue; }
        page.drawText(line, { x: xStart, y: cy, size: 9.5, font: fontReg, color: muted });
        cy -= 13;
      }
      if (gstin && gstin.trim()) {
        const gTxt = safeWinAnsi(`GSTIN / Tax ID: ${gstin.trim()}`);
        page.drawText(gTxt, { x: xStart, y: cy, size: 9, font: fontBold, color: dark });
        cy -= 13;
      }
      return cy;
    };

    const yLeftEnd = drawParty('FROM', data.fromName, data.fromDetails, data.fromGstin, margin, y);
    const yRightEnd = drawParty('BILL TO', data.toName, data.toDetails, data.toGstin, margin + colW + 24, y);
    y = Math.min(yLeftEnd, yRightEnd) - 16;

    const drawTableHeader = (currPage, currY) => {
      currPage.drawRectangle({ x: margin, y: currY - 22, width: contentW, height: 22, color: softBg });
      currPage.drawLine({ start: { x: margin, y: currY - 22 }, end: { x: pageW - margin, y: currY - 22 }, thickness: 1, color: borderCol });
      currPage.drawText('DESCRIPTION', { x: margin + 8, y: currY - 15, size: 8.5, font: fontBold, color: dark });
      currPage.drawText('QTY', { x: margin + 305, y: currY - 15, size: 8.5, font: fontBold, color: dark });
      const rateH = fontBold.widthOfTextAtSize('RATE', 8.5);
      currPage.drawText('RATE', { x: margin + 412 - rateH, y: currY - 15, size: 8.5, font: fontBold, color: dark });
      const amtH = fontBold.widthOfTextAtSize('AMOUNT', 8.5);
      currPage.drawText('AMOUNT', { x: pageW - margin - 8 - amtH, y: currY - 15, size: 8.5, font: fontBold, color: dark });
      return currY - 24;
    };

    y = drawTableHeader(page, y);

    const items = Array.isArray(data.items) && data.items.length > 0 ? data.items : [{ description: 'Service / Item', qty: 1, rate: 0 }];
    let subtotal = 0;

    if (onProgress) onProgress(2, 3);

    for (const item of items) {
      const qty = Math.max(0, Number(item.qty) || 0);
      const rate = Math.max(0, Number(item.rate) || 0);
      const amount = qty * rate;
      subtotal += amount;

      const descLines = wrapText(item.description || 'Item', fontReg, 9.5, 285);
      const rowH = Math.max(24, descLines.length * 13 + 10);

      if (y - rowH < 150) {
        page = pdfDoc.addPage([pageW, pageH]);
        y = drawTableHeader(page, pageH - 44);
      }

      let ly = y - 14;
      for (const dl of descLines) {
        page.drawText(dl, { x: margin + 8, y: ly, size: 9.5, font: fontReg, color: dark });
        ly -= 13;
      }

      const qtyTxt = safeWinAnsi(String(qty));
      page.drawText(qtyTxt, { x: margin + 305, y: y - 14, size: 9.5, font: fontReg, color: dark });

      const rateTxt = fmtMoney(rate);
      const rw = fontReg.widthOfTextAtSize(rateTxt, 9.5);
      page.drawText(rateTxt, { x: margin + 412 - rw, y: y - 14, size: 9.5, font: fontReg, color: dark });

      const amtTxt = fmtMoney(amount);
      const aw = fontBold.widthOfTextAtSize(amtTxt, 9.5);
      page.drawText(amtTxt, { x: pageW - margin - 8 - aw, y: y - 14, size: 9.5, font: fontBold, color: dark });

      y -= rowH;
      page.drawLine({ start: { x: margin, y }, end: { x: pageW - margin, y }, thickness: 0.6, color: borderCol });
    }

    // Totals calculation
    const discPct = Math.max(0, Math.min(100, Number(data.discountPct) || 0));
    const discAmt = subtotal * (discPct / 100);
    const taxable = Math.max(0, subtotal - discAmt);
    const taxPct = Math.max(0, Math.min(100, Number(data.taxPct) || 0));
    const taxAmt = taxable * (taxPct / 100);
    const grandTotal = taxable + taxAmt;

    if (y < 185) {
      page = pdfDoc.addPage([pageW, pageH]);
      y = pageH - 54;
    }

    y -= 16;
    const sumX = pageW - margin - 220;
    const drawSumRow = (lbl, valStr, isBold = false) => {
      const f = isBold ? fontBold : fontReg;
      page.drawText(safeWinAnsi(lbl), { x: sumX, y, size: 9.5, font: f, color: muted });
      const vw = f.widthOfTextAtSize(valStr, 9.5);
      page.drawText(valStr, { x: pageW - margin - 8 - vw, y, size: 9.5, font: f, color: dark });
      y -= 16;
    };

    drawSumRow('Subtotal', fmtMoney(subtotal));
    if (discPct > 0) drawSumRow(`Discount (${discPct}%)`, `-${fmtMoney(discAmt)}`);
    if (taxPct > 0) {
      if (data.splitGst) {
        const halfPct = (taxPct / 2).toFixed(taxPct % 2 === 0 ? 0 : 2);
        drawSumRow(`CGST (${halfPct}%)`, fmtMoney(taxAmt / 2));
        drawSumRow(`SGST (${halfPct}%)`, fmtMoney(taxAmt / 2));
      } else {
        drawSumRow(`Tax / GST (${taxPct}%)`, fmtMoney(taxAmt));
      }
    }

    y -= 14;
    page.drawRectangle({ x: sumX - 8, y: y - 10, width: 228, height: 28, color: accent });
    page.drawText('TOTAL', { x: sumX + 2, y: y - 1, size: 11, font: fontBold, color: rgb(1, 1, 1) });
    const totTxt = fmtMoney(grandTotal);
    const tw = fontBold.widthOfTextAtSize(totTxt, 12);
    page.drawText(totTxt, { x: pageW - margin - 8 - tw, y: y - 1, size: 12, font: fontBold, color: rgb(1, 1, 1) });
    y -= 38;

    if (data.notes && data.notes.trim()) {
      page.drawText('PAYMENT DETAILS & NOTES', { x: margin, y, size: 8.5, font: fontBold, color: accent });
      y -= 15;
      for (const nl of wrapText(data.notes, fontReg, 9, contentW)) {
        if (y < 40) break;
        if (!nl) { y -= 5; continue; }
        page.drawText(nl, { x: margin, y, size: 9, font: fontReg, color: muted });
        y -= 14;
      }
    }

    if (onProgress) onProgress(3, 3);
    const outBytes = await pdfDoc.save();
    const safeNum = (data.invoiceNumber || 'invoice').replace(/[^a-z0-9-_]/gi, '-').toLowerCase();
    return {
      blob: new Blob([outBytes], { type: 'application/pdf' }),
      filename: `${safeNum}.pdf`,
      size: outBytes.byteLength
    };
  }

  global.DocConverters = {
    pdfToDocx,
    docxToPdf,
    pdfToCsv,
    pdfToTextFormat,
    pptxToPdf,
    excelToPdf,
    htmlToPdf,
    pdfToPptx,
    pdfToPdfA,
    generateInvoicePdf
  };
})(window);
