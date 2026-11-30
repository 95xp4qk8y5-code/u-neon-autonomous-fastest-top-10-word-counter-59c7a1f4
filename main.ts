const fs = process.getBuiltinModule('node:fs');

const c12 = new Int32Array(702);
const u12 = new Int32Array(702);
let slab = null;
let bigST = null;
let bigSU = null;
let bigMT = null;
let bigMU = null;
let bigLO = null;
let bigLL = null;

function solveFile(inPath, outPath) {
  const fd = fs.openSync(inPath, 'r');
  const size = fs.fstatSync(fd).size;
  if (size === 0) {
    fs.closeSync(fd);
    fs.writeFileSync(outPath, '');
    return;
  }

  let buf;
  if (size <= 4080) {
    buf = Buffer.allocUnsafe(size + 16);
  } else {
    if (slab === null || size + 16 > slab.length) {
      slab = Buffer.allocUnsafeSlow(size + 64);
    }
    buf = slab;
  }

  let got = 0;
  while (got < size) {
    const n = fs.readSync(fd, buf, got, size - got, got);
    if (n <= 0) break;
    got += n;
  }
  fs.closeSync(fd);
  for (let z = 0; z < 16; z += 1) buf[got + z] = 0;

  let sMask = 1023, sMask2 = 2046, sT, sU;
  let mMask = 511, mMask4 = 2044, mT, mU, lOff, lLen;
  if (got < 4096) {
    sT = new Int32Array(2048); sU = new Int32Array(1026);
    mT = new Int32Array(2048); mU = new Int32Array(514);
    lOff = new Int32Array(300); lLen = new Int32Array(300);
  } else if (got < 16384) {
    sMask = 8191; sMask2 = 16382;
    mMask = 4095; mMask4 = 16380;
    sT = new Int32Array(16384); sU = new Int32Array(4098);
    mT = new Int32Array(16384); mU = new Int32Array(2050);
    lOff = new Int32Array(1200); lLen = new Int32Array(1200);
  } else {
    sMask = 524287; sMask2 = 1048574;
    mMask = 524287; mMask4 = 2097148;
    if (bigST === null) {
      bigST = new Int32Array(1048576); bigSU = new Int32Array(262146);
      bigMT = new Int32Array(2097152); bigMU = new Int32Array(262146);
      bigLO = new Int32Array(262146); bigLL = new Int32Array(262146);
    }
    sT = bigST; sU = bigSU; mT = bigMT; mU = bigMU;
    lOff = bigLO; lLen = bigLL;
  }

  let n12 = 0, nS = 0, nM = 0, nL = 0, i = 0;
  while (i < got) {
    const c0 = (buf[i] | 32) - 97;
    if ((c0 >>> 0) >= 26) { i += 1; continue; }

    const c1 = (buf[i + 1] | 32) - 97;
    if ((c1 >>> 0) >= 26) {
      const v = c12[c0];
      if (v === 0) u12[n12++] = c0;
      c12[c0] = v + 1;
      i += 2;
      continue;
    }

    const c2 = (buf[i + 2] | 32) - 97;
    if ((c2 >>> 0) >= 26) {
      const idx = 26 + c0 * 26 + c1;
      const v = c12[idx];
      if (v === 0) u12[n12++] = idx;
      c12[idx] = v + 1;
      i += 3;
      continue;
    }

    let k0 = ((c0 + 1) << 25) | ((c1 + 1) << 20) | ((c2 + 1) << 15);
    let d = (buf[i + 3] | 32) - 97;
    if ((d >>> 0) >= 26) {
      i += 4;
    } else {
      k0 |= (d + 1) << 10;
      d = (buf[i + 4] | 32) - 97;
      if ((d >>> 0) >= 26) {
        i += 5;
      } else {
        k0 |= (d + 1) << 5;
        d = (buf[i + 5] | 32) - 97;
        if ((d >>> 0) >= 26) {
          i += 6;
        } else {
          k0 |= d + 1;
          d = (buf[i + 6] | 32) - 97;
          if ((d >>> 0) >= 26) {
            i += 7;
          } else {
            let k1 = (d + 1) << 25;
            d = (buf[i + 7] | 32) - 97;
            if ((d >>> 0) >= 26) { i += 8; }
            else {
              k1 |= (d + 1) << 20;
              d = (buf[i + 8] | 32) - 97;
              if ((d >>> 0) >= 26) { i += 9; }
              else {
                k1 |= (d + 1) << 15;
                d = (buf[i + 9] | 32) - 97;
                if ((d >>> 0) >= 26) { i += 10; }
                else {
                  k1 |= (d + 1) << 10;
                  d = (buf[i + 10] | 32) - 97;
                  if ((d >>> 0) >= 26) { i += 11; }
                  else {
                    k1 |= (d + 1) << 5;
                    d = (buf[i + 11] | 32) - 97;
                    if ((d >>> 0) >= 26) { i += 12; }
                    else {
                      k1 |= d + 1;
                      d = (buf[i + 12] | 32) - 97;
                      if ((d >>> 0) >= 26) { i += 13; }
                      else {
                        const st = i;
                        buf[i + 12] = d + 97;
                        let p = i + 13;
                        let h = Math.imul(k0 ^ Math.imul(k1, -1640531527), 16777619) ^ d;
                        while (((d = (buf[p] | 32) - 97) >>> 0) < 26) {
                          buf[p++] = d + 97;
                          h = Math.imul(h ^ d, 16777619);
                        }
                        const len = p - st;
                        i = p + 1;
                        h = Math.imul(h ^ (h >>> 15) ^ len, -2048144789);
                        let ms = ((h ^ (h >>> 13)) & mMask) << 2;
                        for (;;) {
                          const mk0 = mT[ms];
                          if (mk0 === 0) {
                            nL += 1;
                            lOff[nL] = st;
                            lLen[nL] = len;
                            mT[ms] = k0;
                            mT[ms + 1] = k1;
                            mT[ms + 2] = 1;
                            mT[ms + 3] = nL;
                            mU[nM++] = ms;
                            break;
                          }
                          const lid = mT[ms + 3];
                          if (lid !== 0 && mk0 === k0 && mT[ms + 1] === k1 && lLen[lid] === len) {
                            const o = lOff[lid];
                            if (buf[o + len - 1] === buf[p - 1] && buf[o + (len >>> 1)] === buf[st + (len >>> 1)]) {
                              let eq = true;
                              for (let k = 12; k < len; k += 1) {
                                if (buf[o + k] !== buf[st + k]) { eq = false; break; }
                              }
                              if (eq) { mT[ms + 2] += 1; break; }
                            }
                          }
                          ms = (ms + 4) & mMask4;
                        }
                        continue;
                      }
                    }
                  }
                }
              }
            }
            const mh = Math.imul(k0 ^ Math.imul(k1, -1640531527), -2048144789);
            let ms = ((mh ^ (mh >>> 15)) & mMask) << 2;
            for (;;) {
              const mk0 = mT[ms];
              if (mk0 === k0 && mT[ms + 1] === k1 && mT[ms + 3] === 0) {
                mT[ms + 2] += 1;
                break;
              }
              if (mk0 === 0) {
                mT[ms] = k0;
                mT[ms + 1] = k1;
                mT[ms + 2] = 1;
                mT[ms + 3] = 0;
                mU[nM++] = ms;
                break;
              }
              ms = (ms + 4) & mMask4;
            }
            continue;
          }
        }
      }
    }

    const sh = Math.imul(k0 ^ (k0 >>> 15), -1640531527);
    let ss = ((sh ^ (sh >>> 14)) & sMask) << 1;
    for (;;) {
      const sk = sT[ss];
      if (sk === k0) { sT[ss + 1] += 1; break; }
      if (sk === 0) {
        sT[ss] = k0;
        sT[ss + 1] = 1;
        sU[nS++] = ss;
        break;
      }
      ss = (ss + 2) & sMask2;
    }
  }

  if (n12 === 0 && nS === 0 && nM === 0) {
    fs.writeFileSync(outPath, '');
    return;
  }

  const tC = new Int32Array(10), tK0 = new Int32Array(10), tK1 = new Int32Array(10), tL = new Int32Array(10);
  let tN = 0;

  const better = (cnt, k0, k1, lid, pos) => {
    const pc = tC[pos];
    if (cnt !== pc) return cnt > pc;
    const pk0 = tK0[pos];
    if (k0 !== pk0) return k0 < pk0;
    const pk1 = tK1[pos];
    if (k1 !== pk1) return k1 < pk1;
    const pl = tL[pos];
    if (lid === 0 || pl === 0) return lid < pl;
    const la = lLen[lid], lb = lLen[pl], oa = lOff[lid], ob = lOff[pl], m = la < lb ? la : lb;
    for (let k = 12; k < m; k += 1) {
      if (buf[oa + k] !== buf[ob + k]) return buf[oa + k] < buf[ob + k];
    }
    return la < lb;
  };

  const add = (cnt, k0, k1, lid) => {
    if (tN === 10) {
      const wc = tC[9];
      if (cnt < wc || (cnt === wc && (k0 > tK0[9] || (k0 === tK0[9] && k1 > tK1[9])))) return;
      if (!better(cnt, k0, k1, lid, 9)) return;
    }
    let p = tN === 10 ? 9 : tN++;
    while (p > 0 && better(cnt, k0, k1, lid, p - 1)) {
      tC[p] = tC[p - 1]; tK0[p] = tK0[p - 1]; tK1[p] = tK1[p - 1]; tL[p] = tL[p - 1];
      p -= 1;
    }
    tC[p] = cnt; tK0[p] = k0; tK1[p] = k1; tL[p] = lid;
  };

  for (let k = 0; k < nS; k += 1) {
    const s = sU[k], k0 = sT[s], cnt = sT[s + 1];
    sT[s] = 0;
    if (tN === 10 && (cnt < tC[9] || (cnt === tC[9] && k0 >= tK0[9]))) continue;
    add(cnt, k0, 0, 0);
  }
  for (let k = 0; k < n12; k += 1) {
    const idx = u12[k], cnt = c12[idx];
    c12[idx] = 0;
    const rem = idx - 26, a = (rem / 26) | 0;
    const k0 = idx < 26 ? ((idx + 1) << 25) : (((a + 1) << 25) | ((rem - a * 26 + 1) << 20));
    if (tN === 10 && (cnt < tC[9] || (cnt === tC[9] && k0 >= tK0[9]))) continue;
    add(cnt, k0, 0, 0);
  }
  for (let k = 0; k < nM; k += 1) {
    const s = mU[k], k0 = mT[s], k1 = mT[s + 1], cnt = mT[s + 2], lid = mT[s + 3];
    mT[s] = 0;
    mT[s + 3] = 0;
    if (tN === 10 && (cnt < tC[9] || (cnt === tC[9] && k0 > tK0[9]))) continue;
    add(cnt, k0, k1, lid);
  }

  let out = '';
  for (let k = 0; k < tN; k += 1) {
    const k0 = tK0[k], k1 = tK1[k], lid = tL[k];
    let w = '';
    for (let sh = 25; sh >= 0; sh -= 5) {
      const d = (k0 >>> sh) & 31;
      if (d === 0) break;
      w += String.fromCharCode(96 + d);
    }
    if (k1 !== 0) {
      for (let sh = 25; sh >= 0; sh -= 5) {
        const d = (k1 >>> sh) & 31;
        if (d === 0) break;
        w += String.fromCharCode(96 + d);
      }
      if (lid !== 0) w += buf.toString('latin1', lOff[lid] + 12, lOff[lid] + lLen[lid]);
    }
    out += `${w} ${tC[k]}\n`;
  }
  fs.writeFileSync(outPath, out);
}

const inDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
fs.mkdirSync(outDir, { recursive: true });
for (const name of fs.readdirSync(inDir)) {
  if (name.endsWith('.in')) solveFile(`${inDir}/${name}`, `${outDir}/${name.slice(0, -3)}.out`);
}
process.exit(0);
