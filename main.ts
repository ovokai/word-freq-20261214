// Fastest Top-10 Word Frequency Sprint (make.fun)
// Reads the single /input/<id>.in, writes top-10 words to /output/<id>.out.
// MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR override the directories (local runs).
//
// Method (benchmarked against split+Map and a plain FNV byte-hash table):
// one pass over the raw bytes. Each word of <=10 letters is packed exactly
// into a base-27 number (digits 1..26, so the packing is unique and also
// encodes the length; 27^10 < 2^53). Packed keys live in an open-addressing
// hash table over typed arrays, so a repeat word costs one float compare --
// no string is ever allocated for counting. Longer words store key=-length
// and fall back to exact byte comparison. The table starts sized to the
// input and doubles (rehashing from the packed keys) past 50% load, which
// keeps both allocation and probing cheap for small and huge vocabularies.
// Finally one sweep over the table keeps the best 10 (count desc, word asc).
const fs = require('fs');

function hashOf(code) {
  return Math.imul((code | 0) ^ ((code / 4294967296) | 0), 2654435761);
}

function solve(buf) {
  const n = buf.length;
  let cap = 1024;
  while (cap < n / 16) cap *= 2;
  let mask = cap - 1;
  let distinct = 0;
  let starts = new Int32Array(cap);
  let counts = new Int32Array(cap);
  let keys = new Float64Array(cap);

  let i = 0;
  while (i < n) {
    while (i < n && buf[i] <= 32) i++;
    if (i >= n) break;
    const start = i;
    let code = 0;
    while (i < n && buf[i] > 32) {
      code = code * 27 + (buf[i] - 96);
      i++;
    }
    const len = i - start;
    let key, h;
    if (len <= 10) {
      key = code;
      h = hashOf(code);
    } else {
      key = -len;
      let x = 2166136261 | 0;
      for (let k = start; k < i; k++) x = Math.imul(x ^ buf[k], 16777619);
      h = x;
    }
    let idx = (h ^ (h >>> 16)) & mask;
    for (;;) {
      const c = counts[idx];
      if (c === 0) {
        starts[idx] = start;
        counts[idx] = 1;
        keys[idx] = key;
        distinct++;
        if (distinct * 2 > cap) {
          const oS = starts, oC = counts, oK = keys, oCap = cap;
          cap *= 2;
          mask = cap - 1;
          starts = new Int32Array(cap);
          counts = new Int32Array(cap);
          keys = new Float64Array(cap);
          for (let s = 0; s < oCap; s++) {
            if (!oC[s]) continue;
            const kk = oK[s];
            let hh;
            if (kk > 0) {
              hh = hashOf(kk);
            } else {
              let x = 2166136261 | 0;
              const st = oS[s];
              for (let k = st; k < st - kk; k++) x = Math.imul(x ^ buf[k], 16777619);
              hh = x;
            }
            let j = (hh ^ (hh >>> 16)) & mask;
            while (counts[j]) j = (j + 1) & mask;
            starts[j] = oS[s];
            counts[j] = oC[s];
            keys[j] = kk;
          }
        }
        break;
      }
      if (keys[idx] === key) {
        if (key > 0) {
          counts[idx] = c + 1;
          break;
        }
        let ok = true;
        const s0 = starts[idx];
        for (let k = 0; k < len; k++) {
          if (buf[s0 + k] !== buf[start + k]) { ok = false; break; }
        }
        if (ok) {
          counts[idx] = c + 1;
          break;
        }
      }
      idx = (idx + 1) & mask;
    }
  }

  // Keep the best 10: count descending, then word ascending.
  const top = [];
  for (let s = 0; s < cap; s++) {
    const c = counts[s];
    if (!c) continue;
    if (top.length === 10 && c < top[9][0]) continue;
    let e = starts[s];
    while (e < n && buf[e] > 32) e++;
    const w = buf.toString('latin1', starts[s], e);
    if (top.length === 10 && c === top[9][0] && w > top[9][1]) continue;
    let j = top.length < 10 ? top.length : 9;
    while (j > 0 && (top[j - 1][0] < c || (top[j - 1][0] === c && top[j - 1][1] > w))) {
      if (j < 10) top[j] = top[j - 1];
      j--;
    }
    top[j] = [c, w];
    if (top.length > 10) top.length = 10;
  }
  if (top.length === 0) return '';
  let out = '';
  for (let s = 0; s < top.length; s++) out += top[s][1] + ' ' + top[s][0] + '\n';
  return out;
}

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
for (const name of fs.readdirSync(inDir)) {
  if (!name.endsWith('.in')) continue;
  const buf = fs.readFileSync(inDir + '/' + name);
  const outPath = outDir + '/' + name.slice(0, -3) + '.out';
  const answer = solve(buf);
  try {
    fs.writeFileSync(outPath, answer);
  } catch (e) {
    // Output dir may not exist yet on a local run; create it (never remove
    // or chmod the directory itself) and retry once.
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(outPath, answer);
  }
  try { fs.chmodSync(outPath, 0o644); } catch (e) { /* read-only fs: ignore */ }
}
