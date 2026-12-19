/**
 * FileCrate — 100% Client-Side Image Processing Engine
 * Handles Target-KB Compression, Format Conversion/Resizing, and EXIF/GPS Inspection & Removal.
 */
(function (global) {
  'use strict';

  function stripExt(name) {
    return (name || 'image').replace(/\.[^/.]+$/, '');
  }

  function extForMime(mime) {
    if (mime === 'image/png') return 'png';
    if (mime === 'image/webp') return 'webp';
    return 'jpg';
  }

  async function loadImageFromFile(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = () => reject(new Error(`Unable to decode image: ${file.name}`));
        img.src = url;
      });
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function drawToCanvas(img, width, height, fillWhite = false) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width));
    canvas.height = Math.max(1, Math.round(height));
    const ctx = canvas.getContext('2d');
    if (fillWhite) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas;
  }

  function canvasToBlob(canvas, mime, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Canvas encoding failed.'))),
        mime,
        quality
      );
    });
  }

  /**
   * Shared binary search over quality on a single canvas to fit <= targetBytes
   */
  async function binarySearchCanvasBlob(canvas, mime, targetBytes, minQ = 0.08, maxQ = 0.94) {
    if (mime === 'image/png') {
      return await canvasToBlob(canvas, mime);
    }
    let low = minQ;
    let high = maxQ;
    let best = null;
    for (let iter = 0; iter < 8; iter++) {
      const mid = (low + high) / 2;
      const blob = await canvasToBlob(canvas, mime, mid);
      if (blob.size <= targetBytes) {
        best = blob;
        low = mid;
      } else {
        high = mid;
      }
    }
    return best || (await canvasToBlob(canvas, mime, minQ));
  }

  /**
   * 1. COMPRESS IMAGE TO TARGET KB
   */
  async function compressImageToTargetKb(file, opts = {}, onProgress) {
    const targetKb = Math.max(5, Number(opts.targetKb) || 100);
    const targetBytes = targetKb * 1024;
    const mime = opts.format === 'image/webp' ? 'image/webp' : 'image/jpeg';
    const maxWidth = Number(opts.maxWidth) || 0;

    const img = await loadImageFromFile(file);
    let w = img.naturalWidth;
    let h = img.naturalHeight;
    if (maxWidth > 0 && w > maxWidth) {
      const ratio = maxWidth / w;
      w = maxWidth;
      h = Math.round(h * ratio);
    }

    let bestBlob = null;
    let bestW = w;
    let bestH = h;

    for (let step = 0; step < 6; step++) {
      const canvas = drawToCanvas(img, w, h, mime === 'image/jpeg');
      const stepBest = await binarySearchCanvasBlob(canvas, mime, targetBytes);

      bestBlob = stepBest;
      bestW = canvas.width;
      bestH = canvas.height;

      if (onProgress) onProgress(step + 1, 6);
      if (bestBlob.size <= targetBytes) break;

      // Downscale dimensions if lowest quality still exceeded target
      w = Math.max(80, Math.round(w * 0.76));
      h = Math.max(80, Math.round(h * 0.76));
    }

    const previewDataUrl = await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.readAsDataURL(bestBlob);
    });

    const savedPercent = Math.round(((file.size - bestBlob.size) / file.size) * 100);
    return {
      blob: bestBlob,
      filename: `${stripExt(file.name)}-${targetKb}kb.${extForMime(mime)}`,
      size: bestBlob.size,
      originalSize: file.size,
      savedPercent,
      width: bestW,
      height: bestH,
      hitTarget: bestBlob.size <= targetBytes,
      previewDataUrl
    };
  }

  /**
   * 2. CONVERT & RESIZE IMAGES
   */
  async function convertAndResizeImages(files, opts = {}, onProgress) {
    const mime = ['image/png', 'image/jpeg', 'image/webp'].includes(opts.format) ? opts.format : 'image/webp';
    const quality = Math.min(1, Math.max(0.1, Number(opts.quality) || 0.9));
    const resizeMode = opts.resizeMode || 'original';
    const percent = Math.min(200, Math.max(5, Number(opts.percent) || 50));
    const targetWidth = Math.max(16, Number(opts.targetWidth) || 1200);
    const ext = extForMime(mime);
    const outputs = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const img = await loadImageFromFile(file);
      let w = img.naturalWidth;
      let h = img.naturalHeight;

      if (resizeMode === 'percent') {
        w = Math.max(1, Math.round((w * percent) / 100));
        h = Math.max(1, Math.round((h * percent) / 100));
      } else if (resizeMode === 'width') {
        const ratio = targetWidth / w;
        w = targetWidth;
        h = Math.max(1, Math.round(h * ratio));
      }

      const canvas = drawToCanvas(img, w, h, mime === 'image/jpeg');
      const blob = await canvasToBlob(canvas, mime, mime === 'image/png' ? undefined : quality);
      const dataUrl = canvas.toDataURL(mime, quality);

      outputs.push({
        pageNumber: i + 1,
        name: `${stripExt(file.name)}.${ext}`,
        blob,
        dataUrl,
        width: canvas.width,
        height: canvas.height,
        size: blob.size
      });

      if (onProgress) onProgress(i + 1, files.length);
    }

    if (outputs.length === 1) {
      return {
        blob: outputs[0].blob,
        filename: outputs[0].name,
        size: outputs[0].size,
        originalSize: files[0].size,
        savedPercent: Math.round(((files[0].size - outputs[0].size) / files[0].size) * 100),
        images: outputs
      };
    }

    const zip = new global.JSZip();
    outputs.forEach((item) => zip.file(item.name, item.blob));
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    return {
      blob: zipBlob,
      filename: `converted-images.zip`,
      size: zipBlob.size,
      images: outputs
    };
  }

  /**
   * 3. INSPECT & STRIP PHOTO EXIF / GPS METADATA
   */
  function readAscii(view, start, length) {
    let out = '';
    for (let i = 0; i < length && start + i < view.byteLength; i++) {
      const code = view.getUint8(start + i);
      if (code === 0) break;
      if (code >= 32 && code <= 126) out += String.fromCharCode(code);
    }
    return out.trim();
  }

  function parseTiffExif(view, tiffStart) {
    const found = {};
    if (tiffStart + 8 > view.byteLength) return found;
    const endianMark = view.getUint16(tiffStart, false);
    const little = endianMark === 0x4949;
    if (!little && endianMark !== 0x4d4d) return found;

    const ifd0Offset = view.getUint32(tiffStart + 4, little);
    const readIfd = (relOffset, tagMap) => {
      const dirStart = tiffStart + relOffset;
      if (dirStart + 2 > view.byteLength) return {};
      const entries = view.getUint16(dirStart, little);
      const out = {};
      for (let i = 0; i < entries; i++) {
        const entry = dirStart + 2 + i * 12;
        if (entry + 12 > view.byteLength) break;
        const tag = view.getUint16(entry, little);
        const type = view.getUint16(entry + 2, little);
        const count = view.getUint32(entry + 4, little);
        const valOffset = entry + 8;

        if (tag === 0x8769 || tag === 0x8825) {
          out[tag] = view.getUint32(valOffset, little);
          continue;
        }
        if (tagMap[tag] && type === 2) {
          const dataPtr = count > 4 ? tiffStart + view.getUint32(valOffset, little) : valOffset;
          const txt = readAscii(view, dataPtr, count);
          if (txt) found[tagMap[tag]] = txt;
        }
      }
      return out;
    };

    const ifd0Res = readIfd(ifd0Offset, {
      0x010f: 'Camera Make',
      0x0110: 'Camera Model',
      0x0131: 'Software',
      0x0132: 'Date Modified'
    });

    if (ifd0Res[0x8769]) {
      readIfd(ifd0Res[0x8769], {
        0x9003: 'Date Taken',
        0x9004: 'Date Digitized'
      });
    }

    if (ifd0Res[0x8825]) {
      const gpsDir = tiffStart + ifd0Res[0x8825];
      if (gpsDir + 2 <= view.byteLength) {
        const gpsCount = view.getUint16(gpsDir, little);
        if (gpsCount > 0) {
          found['GPS Location Data'] = `Present (${gpsCount} GPS tag${gpsCount === 1 ? '' : 's'} detected)`;
        }
      }
    }

    return found;
  }

  async function inspectImageExif(file) {
    const img = await loadImageFromFile(file);
    const buf = await file.arrayBuffer();
    const view = new DataView(buf);
    const fields = {
      Dimensions: `${img.naturalWidth} × ${img.naturalHeight} px`,
      Format: file.type || 'Unknown'
    };

    let hasMetadata = false;

    if (view.byteLength >= 4 && view.getUint16(0, false) === 0xffd8) {
      let offset = 2;
      while (offset + 4 <= view.byteLength) {
        const marker = view.getUint16(offset, false);
        offset += 2;
        if (marker === 0xffda || marker === 0xffd9) break;
        if ((marker & 0xff00) !== 0xff00) break;
        const len = view.getUint16(offset, false);
        if (len < 2 || offset + len > view.byteLength) break;

        if (marker === 0xffe1 && len > 8) {
          const header = readAscii(view, offset + 2, 6);
          if (header === 'Exif') {
            hasMetadata = true;
            const parsed = parseTiffExif(view, offset + 8);
            Object.assign(fields, parsed);
          } else {
            const xmpHead = readAscii(view, offset + 2, 28);
            if (xmpHead.includes('http://ns.adobe.com')) {
              hasMetadata = true;
              fields['XMP Metadata'] = 'Present';
            }
          }
        } else if (marker === 0xffed) {
          hasMetadata = true;
          fields['IPTC Metadata'] = 'Present';
        } else if (marker === 0xfffe) {
          hasMetadata = true;
          fields['JPEG Comment'] = 'Present';
        }

        offset += len;
      }
    }

    return {
      width: img.naturalWidth,
      height: img.naturalHeight,
      hasMetadata,
      fields
    };
  }

  async function stripImageExif(file, onProgress) {
    const buf = await file.arrayBuffer();
    const view = new DataView(buf);
    const bytes = new Uint8Array(buf);

    // Lossless JPEG segment stripping (drops APP1-APP15 and COM markers)
    if (view.byteLength >= 4 && view.getUint16(0, false) === 0xffd8) {
      const chunks = [bytes.slice(0, 2)];
      let offset = 2;
      let cleanEnd = false;

      while (offset + 2 <= view.byteLength) {
        const marker = view.getUint16(offset, false);
        if (marker === 0xffda) {
          // Start of Scan: copy remaining entropy-coded image data as-is
          chunks.push(bytes.slice(offset));
          cleanEnd = true;
          break;
        }
        if (marker === 0xffd9) {
          chunks.push(bytes.slice(offset, offset + 2));
          cleanEnd = true;
          break;
        }
        if ((marker & 0xff00) !== 0xff00 || offset + 4 > view.byteLength) break;

        const segLen = view.getUint16(offset + 2, false);
        if (segLen < 2 || offset + 2 + segLen > view.byteLength) break;

        const isMetadataMarker = (marker >= 0xffe1 && marker <= 0xffef) || marker === 0xfffe;
        if (!isMetadataMarker) {
          chunks.push(bytes.slice(offset, offset + 2 + segLen));
        }
        offset += 2 + segLen;
      }

      if (cleanEnd) {
        if (onProgress) onProgress(1, 1);
        const blob = new Blob(chunks, { type: 'image/jpeg' });
        return {
          blob,
          filename: `${stripExt(file.name)}-clean.jpg`,
          size: blob.size,
          originalSize: file.size,
          savedPercent: Math.round(((file.size - blob.size) / file.size) * 100),
          method: 'Lossless JPEG header strip'
        };
      }
    }

    // Fallback for PNG / WebP: re-encode cleanly via Canvas (drops all metadata chunks)
    const img = await loadImageFromFile(file);
    const mime = file.type === 'image/webp' ? 'image/webp' : file.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const canvas = drawToCanvas(img, img.naturalWidth, img.naturalHeight, mime === 'image/jpeg');
    const blob = await canvasToBlob(canvas, mime, mime === 'image/png' ? undefined : 0.95);
    if (onProgress) onProgress(1, 1);

    return {
      blob,
      filename: `${stripExt(file.name)}-clean.${extForMime(mime)}`,
      size: blob.size,
      originalSize: file.size,
      savedPercent: Math.round(((file.size - blob.size) / file.size) * 100),
      method: 'Clean canvas re-encode'
    };
  }

  /**
   * 4. CROP, ROTATE & PASSPORT PHOTO RESIZER
   */
  async function cropAndTransformImage(file, opts = {}, onProgress) {
    const img = await loadImageFromFile(file);
    const rotateDeg = ((Number(opts.rotateDeg) || 0) % 360 + 360) % 360;
    const flipH = Boolean(opts.flipH);

    // Step 1: Apply rotation & horizontal flip to get oriented canvas
    const swap = rotateDeg === 90 || rotateDeg === 270;
    const orientedW = swap ? img.naturalHeight : img.naturalWidth;
    const orientedH = swap ? img.naturalWidth : img.naturalHeight;

    const oriented = document.createElement('canvas');
    oriented.width = orientedW;
    oriented.height = orientedH;
    const octx = oriented.getContext('2d');
    octx.translate(orientedW / 2, orientedH / 2);
    octx.rotate((rotateDeg * Math.PI) / 180);
    if (flipH) octx.scale(-1, 1);
    octx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);

    // Step 2: Crop region using normalized fractions (0..1)
    const cx = Math.min(0.95, Math.max(0, Number(opts.cropX ?? 0)));
    const cy = Math.min(0.95, Math.max(0, Number(opts.cropY ?? 0)));
    const cw = Math.min(1 - cx, Math.max(0.05, Number(opts.cropW ?? 1)));
    const ch = Math.min(1 - cy, Math.max(0.05, Number(opts.cropH ?? 1)));

    const sx = Math.round(cx * orientedW);
    const sy = Math.round(cy * orientedH);
    const sw = Math.max(1, Math.round(cw * orientedW));
    const sh = Math.max(1, Math.round(ch * orientedH));

    const outW = Number(opts.outWidth) > 0 ? Math.round(Number(opts.outWidth)) : sw;
    const outH = Number(opts.outHeight) > 0 ? Math.round(Number(opts.outHeight)) : sh;

    const mime = ['image/png', 'image/jpeg', 'image/webp'].includes(opts.format) ? opts.format : 'image/jpeg';
    const out = document.createElement('canvas');
    out.width = outW;
    out.height = outH;
    const ctx = out.getContext('2d');
    if (mime === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, outW, outH);
    }
    ctx.drawImage(oriented, sx, sy, sw, sh, 0, 0, outW, outH);

    if (onProgress) onProgress(1, 1);
    const blob = await canvasToBlob(out, mime, mime === 'image/png' ? undefined : 0.92);
    return {
      blob,
      filename: `${stripExt(file.name)}-cropped.${extForMime(mime)}`,
      size: blob.size,
      width: outW,
      height: outH
    };
  }

  /**
   * 5. CLEAR TEXT & DOCUMENT IMAGE ENHANCER (Unsharp Mask + Contrast + Adaptive Scan)
   */
  function applyUnsharpMask(imgData, w, h, amount) {
    if (amount <= 0) return;
    const src = imgData.data;
    const len = w * h * 4;
    const blurH = new Float32Array(len);
    const blurred = new Float32Array(len);

    // Separable 3-tap Gaussian [1, 2, 1] / 4
    for (let y = 0; y < h; y++) {
      const row = y * w * 4;
      for (let x = 0; x < w; x++) {
        const xm = Math.max(0, x - 1) * 4;
        const x0 = x * 4;
        const xp = Math.min(w - 1, x + 1) * 4;
        for (let c = 0; c < 3; c++) {
          blurH[row + x0 + c] = (src[row + xm + c] + 2 * src[row + x0 + c] + src[row + xp + c]) * 0.25;
        }
      }
    }

    for (let y = 0; y < h; y++) {
      const ym = Math.max(0, y - 1) * w * 4;
      const y0 = y * w * 4;
      const yp = Math.min(h - 1, y + 1) * w * 4;
      for (let x = 0; x < w; x++) {
        const xo = x * 4;
        for (let c = 0; c < 3; c++) {
          blurred[y0 + xo + c] = (blurH[ym + xo + c] + 2 * blurH[y0 + xo + c] + blurH[yp + xo + c]) * 0.25;
        }
      }
    }

    for (let i = 0; i < len; i += 4) {
      for (let c = 0; c < 3; c++) {
        const orig = src[i + c];
        const sharp = orig + amount * (orig - blurred[i + c]);
        src[i + c] = sharp < 0 ? 0 : sharp > 255 ? 255 : Math.round(sharp);
      }
    }
  }

  function applyContrastStretch(imgData, contrastStrength) {
    if (contrastStrength <= 0) return;
    const d = imgData.data;
    const factor = 1 + contrastStrength * 0.8;
    for (let i = 0; i < d.length; i += 4) {
      for (let c = 0; c < 3; c++) {
        const v = (d[i + c] - 128) * factor + 128;
        d[i + c] = v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
      }
    }
  }

  function applyAdaptiveTextScan(imgData, w, h, bias = 10) {
    const d = imgData.data;
    const n = w * h;
    const gray = new Uint8Array(n);
    for (let i = 0, p = 0; i < n; i++, p += 4) {
      gray[i] = Math.round(0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2]);
    }

    // Integral image (summed-area table) for O(W*H) local background estimation
    const stride = w + 1;
    const sat = new Float64Array((w + 1) * (h + 1));
    for (let y = 1; y <= h; y++) {
      let rowSum = 0;
      const gRow = (y - 1) * w;
      const sRow = y * stride;
      const sPrev = (y - 1) * stride;
      for (let x = 1; x <= w; x++) {
        rowSum += gray[gRow + x - 1];
        sat[sRow + x] = sat[sPrev + x] + rowSum;
      }
    }

    const r = Math.max(10, Math.min(36, Math.round(Math.min(w, h) / 38)));
    for (let y = 0; y < h; y++) {
      const y1 = Math.max(0, y - r);
      const y2 = Math.min(h - 1, y + r);
      for (let x = 0; x < w; x++) {
        const x1 = Math.max(0, x - r);
        const x2 = Math.min(w - 1, x + r);
        const count = (y2 - y1 + 1) * (x2 - x1 + 1);
        const boxSum =
          sat[(y2 + 1) * stride + (x2 + 1)] -
          sat[y1 * stride + (x2 + 1)] -
          sat[(y2 + 1) * stride + x1] +
          sat[y1 * stride + x1];
        const mean = boxSum / count;
        const g = gray[y * w + x];
        // Smooth ramp from dark ink to pure white paper (no grey background halos)
        const lower = mean - bias * 1.45;
        const upper = mean - bias * 0.3;
        const t = (g - lower) / Math.max(4, upper - lower);
        const out = t <= 0 ? 0 : t >= 1 ? 255 : Math.round(t * 255);
        const p = (y * w + x) * 4;
        d[p] = out;
        d[p + 1] = out;
        d[p + 2] = out;
      }
    }
  }

  function renderEnhancedToCanvas(img, opts = {}) {
    const upscale = Boolean(opts.upscale2x);
    let targetW = upscale ? img.naturalWidth * 2 : img.naturalWidth;
    let targetH = upscale ? img.naturalHeight * 2 : img.naturalHeight;
    const maxDim = Number(opts.maxPreviewDim) || 2800;
    if (Math.max(targetW, targetH) > maxDim) {
      const ratio = maxDim / Math.max(targetW, targetH);
      targetW = Math.max(1, Math.round(targetW * ratio));
      targetH = Math.max(1, Math.round(targetH * ratio));
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const imgData = ctx.getImageData(0, 0, targetW, targetH);
    const sharpenAmt = Number(opts.sharpen ?? 1.4);
    const contrastAmt = Number(opts.contrast ?? 0.35);

    if (sharpenAmt > 0) {
      applyUnsharpMask(imgData, targetW, targetH, sharpenAmt);
      if (sharpenAmt > 1.2) {
        applyUnsharpMask(imgData, targetW, targetH, (sharpenAmt - 1.0) * 0.6);
      }
    }
    if (opts.scanMode === 'bw') {
      applyAdaptiveTextScan(imgData, targetW, targetH, Number(opts.thresholdBias ?? 10));
    } else if (contrastAmt > 0) {
      applyContrastStretch(imgData, contrastAmt);
    }

    ctx.putImageData(imgData, 0, 0);
    return canvas;
  }

  async function enhanceTextImage(file, opts = {}, onProgress) {
    const img = await loadImageFromFile(file);
    if (onProgress) onProgress(1, 2);
    const canvas = renderEnhancedToCanvas(img, { ...opts, maxPreviewDim: 3000 });
    const mime = opts.format === 'image/jpeg' ? 'image/jpeg' : 'image/png';
    const blob = await canvasToBlob(canvas, mime, mime === 'image/jpeg' ? 0.94 : undefined);
    if (onProgress) onProgress(2, 2);
    return {
      blob,
      filename: `${stripExt(file.name)}-clear.${extForMime(mime)}`,
      size: blob.size,
      width: canvas.width,
      height: canvas.height
    };
  }

  /**
   * 6. EXAM, VISA & PASSPORT PHOTO MAKER
   */
  const EXAM_PRESETS = {
    'passport-in': { label: 'Passport / EU / India (35×45 mm)', width: 413, height: 531, defaultKb: 50 },
    'us-visa': { label: 'US Visa / OCI Square (2×2 in)', width: 600, height: 600, defaultKb: 100 },
    'ssc-upsc': { label: 'UPSC / SSC / Exam Photo', width: 350, height: 450, defaultKb: 40 },
    'signature': { label: 'Exam Signature Strip', width: 360, height: 140, defaultKb: 20 }
  };

  function renderExamPhotoToCanvas(img, opts = {}) {
    const preset = EXAM_PRESETS[opts.preset] || EXAM_PRESETS['passport-in'];
    const W = Math.max(80, Math.min(2000, Math.round(Number(opts.width) || preset.width)));
    const H = Math.max(60, Math.min(2000, Math.round(Number(opts.height) || preset.height)));
    const zoom = Math.max(1, Math.min(3, Number(opts.zoom) || 1));
    const offsetX = Math.max(-1, Math.min(1, Number(opts.offsetX) || 0));
    const offsetY = Math.max(-1, Math.min(1, Number(opts.offsetY) || 0));
    const nameText = (opts.candidateName || '').trim();
    const dateText = (opts.photoDate || '').trim();
    const hasStamp = Boolean(opts.stampEnabled) && (nameText.length > 0 || dateText.length > 0);
    const stripH = hasStamp ? Math.max(38, Math.round(H * (nameText && dateText ? 0.18 : 0.12))) : 0;
    const photoH = Math.max(40, H - stripH);

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = opts.bgColor || '#ffffff';
    ctx.fillRect(0, 0, W, H);

    // Cover-fit image into (W x photoH) with zoom & pan
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    const baseScale = Math.max(W / srcW, photoH / srcH) * zoom;
    const drawW = srcW * baseScale;
    const drawH = srcH * baseScale;
    const maxShiftX = Math.max(0, (drawW - W) / 2);
    const maxShiftY = Math.max(0, (drawH - photoH) / 2);
    const dx = (W - drawW) / 2 + offsetX * maxShiftX;
    const dy = (photoH - drawH) / 2 + offsetY * maxShiftY;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, photoH);
    ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, dx, dy, drawW, drawH);
    ctx.restore();

    if (hasStamp) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, photoH, W, stripH);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = Math.max(1, Math.round(W / 350));
      ctx.beginPath();
      ctx.moveTo(0, photoH + 0.5);
      ctx.lineTo(W, photoH + 0.5);
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const baseFont = Math.max(11, Math.round(stripH * (nameText && dateText ? 0.34 : 0.48)));
      if (nameText && dateText) {
        ctx.font = `700 ${baseFont}px Arial, sans-serif`;
        ctx.fillText(nameText.toUpperCase(), W / 2, photoH + stripH * 0.34, W - 16);
        ctx.font = `600 ${Math.max(10, Math.round(baseFont * 0.88))}px Arial, sans-serif`;
        ctx.fillText(`DOP: ${dateText}`, W / 2, photoH + stripH * 0.72, W - 16);
      } else {
        const single = nameText ? nameText.toUpperCase() : `DOP: ${dateText}`;
        ctx.font = `700 ${baseFont}px Arial, sans-serif`;
        ctx.fillText(single, W / 2, photoH + stripH * 0.52, W - 16);
      }
    }

    return canvas;
  }

  async function createExamPhotoPack(file, opts = {}, onProgress) {
    const img = await loadImageFromFile(file);
    if (onProgress) onProgress(1, 3);
    const canvas = renderExamPhotoToCanvas(img, opts);
    const mime = opts.format === 'image/png' ? 'image/png' : 'image/jpeg';
    const targetKb = Number(opts.targetKb) || 0;

    let blob;
    if (targetKb > 0 && mime !== 'image/png') {
      const targetBytes = Math.max(5, targetKb) * 1024;
      blob = await binarySearchCanvasBlob(canvas, mime, targetBytes, 0.08, 0.95);
    } else {
      blob = await canvasToBlob(canvas, mime, mime === 'image/jpeg' ? 0.94 : undefined);
    }
    if (onProgress) onProgress(3, 3);

    const presetSlug = (opts.preset || 'exam').replace(/[^a-z0-9-]/gi, '');
    return {
      blob,
      filename: `${stripExt(file.name)}-${presetSlug}.${extForMime(mime)}`,
      size: blob.size,
      originalSize: file.size,
      savedPercent: Math.round(((file.size - blob.size) / file.size) * 100),
      width: canvas.width,
      height: canvas.height
    };
  }

  global.ImageTools = {
    loadImageFromFile,
    compressImageToTargetKb,
    convertAndResizeImages,
    inspectImageExif,
    stripImageExif,
    cropAndTransformImage,
    renderEnhancedToCanvas,
    enhanceTextImage,
    EXAM_PRESETS,
    renderExamPhotoToCanvas,
    createExamPhotoPack
  };
})(window);
