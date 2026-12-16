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

  global.DocConverters = {
    pdfToDocx,
    docxToPdf,
    pdfToCsv,
    pdfToTextFormat
  };
})(window);
