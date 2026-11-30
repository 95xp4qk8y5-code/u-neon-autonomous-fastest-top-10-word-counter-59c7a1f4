const fs = process.getBuiltinModule('node:fs');

function solveFile(inPath, outPath) {
  const fd = fs.openSync(inPath, 'r');
  const size = fs.fstatSync(fd).size;
  if (size === 0) {
    fs.closeSync(fd);
    fs.writeFileSync(outPath, '');
    return;
  }

  const buf = Buffer.allocUnsafeSlow(size + 8);
  let got = 0;
  while (got < size) {
    const n = fs.readSync(fd, buf, got, size - got, got);
    if (n <= 0) break;
    got += n;
  }
  fs.closeSync(fd);
  buf[got] = 0;

  let cap = got < 4096 ? 256 : got < 131072 ? 8192 : 131072;
  let mask = cap - 1;
  let maxLoad = (cap * 3) >>> 2;
  let table = new Int32Array(cap);
  let tableHash = new Int32Array(cap);

  let wordCap = got < 4096 ? 128 : got < 131072 ? 4096 : 65536;
  let counts = new Int32Array(wordCap);
  let offs = new Int32Array(wordCap);
  let lens = new Int32Array(wordCap);
  let be4 = new Uint32Array(wordCap);
  let tail4 = new Uint32Array(wordCap);
  let hashes = new Int32Array(wordCap);
  let numWords = 0;

  let i = 0;
  while (i < got) {
    let c = buf[i] | 32;
    if (((c - 97) >>> 0) >= 26) {
      i += 1;
      continue;
    }

    const start = i;
    let h = Math.imul(c, -1640531527);
    let w0 = c << 24;
    let w1 = 0;
    i += 1;

    c = buf[i] | 32;
    if (((c - 97) >>> 0) < 26) {
      h = Math.imul(h ^ c, 16777619);
      w0 |= c << 16;
      i += 1;

      c = buf[i] | 32;
      if (((c - 97) >>> 0) < 26) {
        h = Math.imul(h ^ c, 16777619);
        w0 |= c << 8;
        i += 1;

        c = buf[i] | 32;
        if (((c - 97) >>> 0) < 26) {
          h = Math.imul(h ^ c, 16777619);
          w0 |= c;
          i += 1;

          c = buf[i] | 32;
          if (((c - 97) >>> 0) < 26) {
            h = Math.imul(h ^ c, 16777619);
            w1 = c << 24;
            i += 1;

            c = buf[i] | 32;
            if (((c - 97) >>> 0) < 26) {
              h = Math.imul(h ^ c, 16777619);
              w1 |= c << 16;
              i += 1;

              c = buf[i] | 32;
              if (((c - 97) >>> 0) < 26) {
                h = Math.imul(h ^ c, 16777619);
                w1 |= c << 8;
                i += 1;

                c = buf[i] | 32;
                if (((c - 97) >>> 0) < 26) {
                  h = Math.imul(h ^ c, 16777619);
                  w1 |= c;
                  i += 1;

                  while (((c = buf[i] | 32) - 97) >>> 0 < 26) {
                    h = Math.imul(h ^ c, 16777619);
                    i += 1;
                  }
                }
              }
            }
          }
        }
      }
    }

    const len = i - start;
    h = Math.imul(h ^ (h >>> 15), -2048144789);
    h = (h ^ (h >>> 13)) | 0;
    const u0 = w0 >>> 0;
    const u1 = len <= 8
      ? (w1 >>> 0)
      : (((buf[i - 4] | 32) << 24) | ((buf[i - 3] | 32) << 16) | ((buf[i - 2] | 32) << 8) | (buf[i - 1] | 32)) >>> 0;

    let slot = h & mask;
    for (;;) {
      const id = table[slot];
      if (id === 0) {
        numWords += 1;
        if (numWords >= wordCap) {
          wordCap <<= 2;
          const nc = new Int32Array(wordCap); nc.set(counts); counts = nc;
          const no = new Int32Array(wordCap); no.set(offs); offs = no;
          const nl = new Int32Array(wordCap); nl.set(lens); lens = nl;
          const nb = new Uint32Array(wordCap); nb.set(be4); be4 = nb;
          const nt = new Uint32Array(wordCap); nt.set(tail4); tail4 = nt;
          const nh = new Int32Array(wordCap); nh.set(hashes); hashes = nh;
        }
        if (len > 8) {
          for (let k = start; k < i; k += 1) buf[k] |= 32;
        }
        counts[numWords] = 1;
        offs[numWords] = start;
        lens[numWords] = len;
        be4[numWords] = u0;
        tail4[numWords] = u1;
        hashes[numWords] = h;
        table[slot] = numWords;
        tableHash[slot] = h;

        if (numWords >= maxLoad) {
          cap <<= 2;
          mask = cap - 1;
          maxLoad = (cap * 3) >>> 2;
          table = new Int32Array(cap);
          tableHash = new Int32Array(cap);
          for (let wid = 1; wid <= numWords; wid += 1) {
            const wh = hashes[wid];
            let s = wh & mask;
            while (table[s] !== 0) s = (s + 1) & mask;
            table[s] = wid;
            tableHash[s] = wh;
          }
        }
        break;
      }
      if (tableHash[slot] === h && be4[id] === u0 && tail4[id] === u1 && lens[id] === len) {
        if (len <= 8) {
          counts[id] += 1;
          break;
        }
        const off = offs[id];
        let eq = true;
        const lim = len - 4;
        for (let k = 4; k < lim; k += 1) {
          if (buf[off + k] !== (buf[start + k] | 32)) {
            eq = false;
            break;
          }
        }
        if (eq) {
          counts[id] += 1;
          break;
        }
      }
      slot = (slot + 1) & mask;
    }
    i += 1;
  }

  if (numWords === 0) {
    fs.writeFileSync(outPath, '');
    return;
  }

  const ensureLower = (id) => {
    const len = lens[id];
    if (len <= 8) {
      const off = offs[id];
      for (let k = 0; k < len; k += 1) buf[off + k] |= 32;
    }
  };

  const better = (a, b) => {
    const ca = counts[a];
    const cb = counts[b];
    if (ca !== cb) return ca > cb;
    const ba = be4[a];
    const bb = be4[b];
    if (ba !== bb) return ba < bb;
    const la = lens[a];
    const lb = lens[b];
    if (la <= 8 && lb <= 8) {
      const ta = tail4[a];
      const tb = tail4[b];
      return ta !== tb ? ta < tb : la < lb;
    }
    ensureLower(a);
    ensureLower(b);
    const oa = offs[a];
    const ob = offs[b];
    const m = la < lb ? la : lb;
    for (let k = 4; k < m; k += 1) {
      const xa = buf[oa + k];
      const xb = buf[ob + k];
      if (xa !== xb) return xa < xb;
    }
    return la < lb;
  };

  const topIds = new Int32Array(10);
  let topLen = 0;
  for (let id = 1; id <= numWords; id += 1) {
    if (topLen === 10) {
      const worst = topIds[9];
      const c = counts[id];
      const wc = counts[worst];
      if (c < wc) continue;
      if (c === wc && be4[id] > be4[worst]) continue;
      if (!better(id, worst)) continue;
      let p = 9;
      while (p > 0 && better(id, topIds[p - 1])) {
        topIds[p] = topIds[p - 1];
        p -= 1;
      }
      topIds[p] = id;
    } else {
      let p = topLen;
      while (p > 0 && better(id, topIds[p - 1])) {
        topIds[p] = topIds[p - 1];
        p -= 1;
      }
      topIds[p] = id;
      topLen += 1;
    }
  }

  let out = '';
  for (let k = 0; k < topLen; k += 1) {
    const id = topIds[k];
    ensureLower(id);
    const off = offs[id];
    out += `${buf.toString('latin1', off, off + lens[id])} ${counts[id]}\n`;
  }
  fs.writeFileSync(outPath, out);
}

const inDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
fs.mkdirSync(outDir, { recursive: true });
for (const name of fs.readdirSync(inDir)) {
  if (name.endsWith('.in')) {
    solveFile(`${inDir}/${name}`, `${outDir}/${name.slice(0, -3)}.out`);
  }
}

