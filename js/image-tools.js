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
      let low = 0.08;
      let high = 0.94;
      let stepBest = null;

      for (let iter = 0; iter < 8; iter++) {
        const mid = (low + high) / 2;
        const blob = await canvasToBlob(canvas, mime, mid);
        if (blob.size <= targetBytes) {
          stepBest = blob;
          low = mid;
        } else {
          high = mid;
        }
      }

      if (!stepBest) {
        stepBest = await canvasToBlob(canvas, mime, 0.08);
      }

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

  global.ImageTools = {
    loadImageFromFile,
    compressImageToTargetKb,
    convertAndResizeImages,
    inspectImageExif,
    stripImageExif,
    cropAndTransformImage
  };
})(window);
