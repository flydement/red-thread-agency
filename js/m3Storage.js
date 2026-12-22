'use strict';
// Local save slots only. Engine baselines, cloud sync and export use the original JSON.
(() => {
  const prefix = 'M3Z1:';
  const threshold = 1024 * 1024; // JSON code units, before UTF-8 encoding
  const limit = 32 * 1024 * 1024;
  let last;
  function encode(raw) {
    const bytes = new TextEncoder().encode(raw);
    if (bytes.length > limit) throw new RangeError('存档超过本机压缩上限');
    const compressed = pako.deflate(bytes, {level:1});
    const chunks = [];
    for (let i = 0; i < compressed.length; i += 16384) {
      chunks.push(String.fromCharCode(...compressed.subarray(i, i + 16384)));
    }
    return prefix + btoa(chunks.join(''));
  }

  function decode(value) {
    if (!value?.startsWith(prefix)) return value;
    if (last?.encoded === value) return last.raw;
    const binary = atob(value.slice(prefix.length));
    const bytes = new Uint8Array(binary.length);
    for (let i=0; i<binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const inflate = new pako.Inflate({windowBits:15});
    const decoder = new TextDecoder('utf-8', {fatal:true});
    const chunks = [];
    let length = 0;
    inflate.onData = chunk => {
      length += chunk.length;
      if (length > limit) throw new RangeError('存档解压超过上限');
      chunks.push(decoder.decode(chunk,{stream:true}));
    };
    if (!inflate.push(bytes,true) || !inflate.ended || inflate.err) {
      throw new Error('压缩存档不完整');
    }
    chunks.push(decoder.decode());
    const raw = chunks.join('');
    last = {encoded:value, raw};
    return raw;
  }

  function read(key) {
    return decode(localStorage.getItem(key));
  }

  function checkCurrent(key, before) {
    if (localStorage.getItem(key) !== before) {
      const error = new Error('存档已在其他页面更新，请先导出本页进度。');
      error.saveConflict = true;
      throw error;
    }
  }

  function write(key, raw, before = localStorage.getItem(key)) {
    // Preserve plain JSON for older builds whenever it fits. Avoid repeated
    // failed writes while a large compressed slot is still growing.
    const wasPacked = before?.startsWith(prefix);
    const packed = wasPacked && raw.length >= threshold;
    if (!packed) {
      try {
        checkCurrent(key, before);
        localStorage.setItem(key, raw);
        if (last?.encoded === before) last = null;
        return;
      } catch (error) {
        // Small ordinary saves keep their single-attempt failure contract.
        if (error.name !== 'QuotaExceededError' || (!wasPacked && raw.length < threshold)) throw error;
      }
    }
    const encoded = last?.raw === raw ? last.encoded : encode(raw);
    checkCurrent(key, before);
    if (encoded.length >= raw.length) {
      localStorage.setItem(key, raw);
      return;
    }
    localStorage.setItem(key, encoded);
    last = {encoded,raw};
  }

  function matches(value, expected) {
    try { return decode(value) === expected; }
    catch { return false; }
  }

  function packedSize(key) {
    try {
      const stored = localStorage.getItem(key);
      return stored?.startsWith(prefix) ? stored.length : 0;
    } catch { return 0; }
  }
  window.M3Storage = {read, write, decode, matches, packedSize};
})();
