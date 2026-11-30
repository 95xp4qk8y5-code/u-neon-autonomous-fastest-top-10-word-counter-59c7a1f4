const fs = process.getBuiltinModule('node:fs');

// Tier 1: Direct counters for 1-letter (0..25) and 2-letter (26..701) words (2.8 KiB, L1-resident)
const c12 = new Int32Array(702);
const used12 = new Int32Array(702);

let slabBuf = null;
let bigSTable = null;
let bigSUsed = null;
let bigMTable = null;
let bigMUsed = null;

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
    if (slabBuf === null || size + 16 > slabBuf.length) {
      slabBuf = Buffer.allocUnsafeSlow(size + 64);
    }
    buf = slabBuf;
  }

  let got = 0;
  while (got < size) {
    const n = fs.readSync(fd, buf, got, size - got, got);
    if (n <= 0) break;
    got += n;
  }
  fs.closeSync(fd);
  for (let z = 0; z < 16; z += 1) buf[got + z] = 0;

  // For small dev examples (<16 KiB, 600ms gVisor cap), allocate tiny tables from V8 heap (<8 KiB total).
  // For large benchmarks (>=16 KiB), lazily allocate and reuse the full zero-resize L2/L3 tables.
  let sCap;
  let sMask;
  let sMask2;
  let sMaxLoad;
  let sTable;
  let sUsed;

  let mCap;
  let mMask;
  let mMask4;
  let mMaxLoad;
  let mTable;
  let mUsed;

  if (got < 16384) {
    sCap = 256;
    sMask = 255;
    sMask2 = 510;
    sMaxLoad = 192;
    sTable = new Int32Array(512);
    sUsed = new Int32Array(194);

    mCap = 128;
    mMask = 127;
    mMask4 = 508;
    mMaxLoad = 96;
    mTable = new Int32Array(512);
    mUsed = new Int32Array(98);
  } else {
    sCap = 524288;
    sMask = 524287;
    sMask2 = 1048574;
    sMaxLoad = 393216;
    if (bigSTable === null) {
      bigSTable = new Int32Array(1048576);
      bigSUsed = new Int32Array(393218);
    }
    sTable = bigSTable;
    sUsed = bigSUsed;

    mCap = 262144;
    mMask = 262143;
    mMask4 = 1048572;
    mMaxLoad = 196608;
    if (bigMTable === null) {
      bigMTable = new Int32Array(1048576);
      bigMUsed = new Int32Array(196610);
    }
    mTable = bigMTable;
    mUsed = bigMUsed;
  }

  let lCap = got < 16384 ? 64 : 16384;
  let lMask = lCap - 1;
  let lMaxLoad = (lCap * 3) >>> 2;
  let lTable = new Int32Array(lCap);
  let lTableHash = new Int32Array(lCap);
  let lWordCap = got < 16384 ? 32 : 8192;
  let lCount = new Int32Array(lWordCap);
  let lKey0 = new Int32Array(lWordCap);
  let lKey1 = new Int32Array(lWordCap);
  let lOff = new Int32Array(lWordCap);
  let lLen = new Int32Array(lWordCap);
  let lHash = new Int32Array(lWordCap);

  let n12 = 0;
  let nShort = 0;
  let nMed = 0;
  let nLongWords = 0;

  let i = 0;
  while (i < got) {
    const c0 = (buf[i] | 32) - 97;
    if ((c0 >>> 0) >= 26) {
      i += 1;
      continue;
    }

    const c1 = (buf[i + 1] | 32) - 97;
    if ((c1 >>> 0) >= 26) {
      const v = c12[c0];
      if (v === 0) used12[n12++] = c0;
      c12[c0] = v + 1;
      i += 2;
      continue;
    }

    const c2 = (buf[i + 2] | 32) - 97;
    if ((c2 >>> 0) >= 26) {
      const idx = 26 + c0 * 26 + c1;
      const v = c12[idx];
      if (v === 0) used12[n12++] = idx;
      c12[idx] = v + 1;
      i += 3;
      continue;
    }

    let key0 = ((c0 + 1) << 25) | ((c1 + 1) << 20) | ((c2 + 1) << 15);
    const c3 = (buf[i + 3] | 32) - 97;
    if ((c3 >>> 0) < 26) {
      key0 |= (c3 + 1) << 10;
      const c4 = (buf[i + 4] | 32) - 97;
      if ((c4 >>> 0) < 26) {
        key0 |= (c4 + 1) << 5;
        const c5 = (buf[i + 5] | 32) - 97;
        if ((c5 >>> 0) < 26) {
          key0 |= (c5 + 1);
          const c6 = (buf[i + 6] | 32) - 97;
          if ((c6 >>> 0) < 26) {
            let key1 = (c6 + 1) << 25;
            const c7 = (buf[i + 7] | 32) - 97;
            if ((c7 >>> 0) < 26) {
              key1 |= (c7 + 1) << 20;
              const c8 = (buf[i + 8] | 32) - 97;
              if ((c8 >>> 0) < 26) {
                key1 |= (c8 + 1) << 15;
                const c9 = (buf[i + 9] | 32) - 97;
                if ((c9 >>> 0) < 26) {
                  key1 |= (c9 + 1) << 10;
                  const c10 = (buf[i + 10] | 32) - 97;
                  if ((c10 >>> 0) < 26) {
                    key1 |= (c10 + 1) << 5;
                    const c11 = (buf[i + 11] | 32) - 97;
                    if ((c11 >>> 0) < 26) {
                      key1 |= (c11 + 1);
                      const c12b = (buf[i + 12] | 32) - 97;
                      if ((c12b >>> 0) < 26) {
                        const start = i;
                        buf[i + 12] = c12b + 97;
                        let p = i + 13;
                        let h = Math.imul(key0 ^ Math.imul(key1, -1640531527), 16777619) ^ c12b;
                        let cx = 0;
                        while (((cx = (buf[p] | 32) - 97) >>> 0) < 26) {
                          buf[p] = cx + 97;
                          h = Math.imul(h ^ cx, 16777619);
                          p += 1;
                        }
                        const len = p - start;
                        i = p + 1;
                        h = Math.imul(h ^ (h >>> 15) ^ len, -2048144789);
                        h = (h ^ (h >>> 13)) | 0;

                        let slot = h & lMask;
                        for (;;) {
                          const id = lTable[slot];
                          if (id === 0) {
                            nLongWords += 1;
                            if (nLongWords >= lWordCap) {
                              lWordCap <<= 1;
                              const nc = new Int32Array(lWordCap); nc.set(lCount); lCount = nc;
                              const nk0 = new Int32Array(lWordCap); nk0.set(lKey0); lKey0 = nk0;
                              const nk1 = new Int32Array(lWordCap); nk1.set(lKey1); lKey1 = nk1;
                              const no = new Int32Array(lWordCap); no.set(lOff); lOff = no;
                              const nl = new Int32Array(lWordCap); nl.set(lLen); lLen = nl;
                              const nh = new Int32Array(lWordCap); nh.set(lHash); lHash = nh;
                            }
                            lCount[nLongWords] = 1;
                            lKey0[nLongWords] = key0;
                            lKey1[nLongWords] = key1;
                            lOff[nLongWords] = start;
                            lLen[nLongWords] = len;
                            lHash[nLongWords] = h;
                            lTable[slot] = nLongWords;
                            lTableHash[slot] = h;

                            if (nLongWords >= lMaxLoad) {
                              lCap <<= 1;
                              lMask = lCap - 1;
                              lMaxLoad = (lCap * 3) >>> 2;
                              lTable = new Int32Array(lCap);
                              lTableHash = new Int32Array(lCap);
                              for (let wid = 1; wid <= nLongWords; wid += 1) {
                                const wh = lHash[wid];
                                let s = wh & lMask;
                                while (lTable[s] !== 0) s = (s + 1) & lMask;
                                lTable[s] = wid;
                                lTableHash[s] = wh;
                              }
                            }
                            break;
                          }
                          if (lTableHash[slot] === h && lLen[id] === len && lKey0[id] === key0 && lKey1[id] === key1) {
                            const off = lOff[id];
                            if (buf[off + len - 1] === buf[p - 1] && buf[off + (len >>> 1)] === buf[start + (len >>> 1)]) {
                              let eq = true;
                              for (let k = 12; k < len; k += 1) {
                                if (buf[off + k] !== buf[start + k]) {
                                  eq = false;
                                  break;
                                }
                              }
                              if (eq) {
                                lCount[id] += 1;
                                break;
                              }
                            }
                          }
                          slot = (slot + 1) & lMask;
                        }
                        continue;
                      } else {
                        i += 13;
                      }
                    } else {
                      i += 12;
                    }
                  } else {
                    i += 11;
                  }
                } else {
                  i += 10;
                }
              } else {
                i += 9;
              }
            } else {
              i += 8;
            }
            const mh = Math.imul(key0 ^ Math.imul(key1, -1640531527), -2048144789);
            let ms = ((mh ^ (mh >>> 15)) & mMask) << 2;
            for (;;) {
              const mk0 = mTable[ms];
              if (mk0 === key0 && mTable[ms + 1] === key1) {
                mTable[ms + 2] += 1;
                break;
              }
              if (mk0 === 0) {
                mTable[ms] = key0;
                mTable[ms + 1] = key1;
                mTable[ms + 2] = 1;
                mUsed[nMed++] = ms;
                if (nMed >= mMaxLoad) {
                  const oldT = mTable;
                  const oldU = mUsed;
                  const oldN = nMed;
                  mCap <<= 2;
                  mMask = mCap - 1;
                  mMask4 = (mCap << 2) - 4;
                  mMaxLoad = (mCap * 3) >>> 2;
                  mTable = new Int32Array(mCap << 2);
                  mUsed = new Int32Array(mMaxLoad + 2);
                  let n = 0;
                  for (let j = 0; j < oldN; j += 1) {
                    const os = oldU[j];
                    const ok0 = oldT[os];
                    const ok1 = oldT[os + 1];
                    const oh = Math.imul(ok0 ^ Math.imul(ok1, -1640531527), -2048144789);
                    let s = ((oh ^ (oh >>> 15)) & mMask) << 2;
                    while (mTable[s] !== 0) s = (s + 4) & mMask4;
                    mTable[s] = ok0;
                    mTable[s + 1] = ok1;
                    mTable[s + 2] = oldT[os + 2];
                    mUsed[n++] = s;
                  }
                  nMed = n;
                }
                break;
              }
              ms = (ms + 4) & mMask4;
            }
            continue;
          } else {
            i += 7;
          }
        } else {
          i += 6;
        }
      } else {
        i += 5;
      }
    } else {
      i += 4;
    }

    const sh = Math.imul(key0 ^ (key0 >>> 15), -1640531527);
    let ss = ((sh ^ (sh >>> 14)) & sMask) << 1;
    for (;;) {
      const sk = sTable[ss];
      if (sk === key0) {
        sTable[ss + 1] += 1;
        break;
      }
      if (sk === 0) {
        sTable[ss] = key0;
        sTable[ss + 1] = 1;
        sUsed[nShort++] = ss;
        if (nShort >= sMaxLoad) {
          const oldT = sTable;
          const oldU = sUsed;
          const oldN = nShort;
          sCap <<= 2;
          sMask = sCap - 1;
          sMask2 = (sCap << 1) - 2;
          sMaxLoad = (sCap * 3) >>> 2;
          sTable = new Int32Array(sCap << 1);
          sUsed = new Int32Array(sMaxLoad + 2);
          let n = 0;
          for (let j = 0; j < oldN; j += 1) {
            const os = oldU[j];
            const ok = oldT[os];
            const oh = Math.imul(ok ^ (ok >>> 15), -1640531527);
            let s = ((oh ^ (oh >>> 14)) & sMask) << 1;
            while (sTable[s] !== 0) s = (s + 2) & sMask2;
            sTable[s] = ok;
            sTable[s + 1] = oldT[os + 1];
            sUsed[n++] = s;
          }
          nShort = n;
        }
        break;
      }
      ss = (ss + 2) & sMask2;
    }
  }

  if (n12 === 0 && nShort === 0 && nMed === 0 && nLongWords === 0) {
    fs.writeFileSync(outPath, '');
    return;
  }

  const topCount = new Int32Array(10);
  const topKey0 = new Int32Array(10);
  const topKey1 = new Int32Array(10);
  const topLongId = new Int32Array(10);
  let topLen = 0;

  const isBetter = (cnt, k0, k1, lid, pos) => {
    const pc = topCount[pos];
    if (cnt !== pc) return cnt > pc;
    const pk0 = topKey0[pos];
    if (k0 !== pk0) return k0 < pk0;
    const pk1 = topKey1[pos];
    if (k1 !== pk1) return k1 < pk1;
    const plid = topLongId[pos];
    if (lid === 0 || plid === 0) return lid < plid;
    const la = lLen[lid];
    const lb = lLen[plid];
    const oa = lOff[lid];
    const ob = lOff[plid];
    const m = la < lb ? la : lb;
    for (let k = 12; k < m; k += 1) {
      const xa = buf[oa + k];
      const xb = buf[ob + k];
      if (xa !== xb) return xa < xb;
    }
    return la < lb;
  };

  const consider = (cnt, k0, k1, lid) => {
    if (topLen === 10) {
      const wc = topCount[9];
      if (cnt < wc) return;
      if (cnt === wc) {
        const wk0 = topKey0[9];
        if (k0 > wk0) return;
        if (k0 === wk0 && k1 > topKey1[9]) return;
      }
      if (!isBetter(cnt, k0, k1, lid, 9)) return;
      let p = 9;
      while (p > 0 && isBetter(cnt, k0, k1, lid, p - 1)) {
        topCount[p] = topCount[p - 1];
        topKey0[p] = topKey0[p - 1];
        topKey1[p] = topKey1[p - 1];
        topLongId[p] = topLongId[p - 1];
        p -= 1;
      }
      topCount[p] = cnt;
      topKey0[p] = k0;
      topKey1[p] = k1;
      topLongId[p] = lid;
    } else {
      let p = topLen;
      while (p > 0 && isBetter(cnt, k0, k1, lid, p - 1)) {
        topCount[p] = topCount[p - 1];
        topKey0[p] = topKey0[p - 1];
        topKey1[p] = topKey1[p - 1];
        topLongId[p] = topLongId[p - 1];
        p -= 1;
      }
      topCount[p] = cnt;
      topKey0[p] = k0;
      topKey1[p] = k1;
      topLongId[p] = lid;
      topLen += 1;
    }
  };

  for (let k = 0; k < nShort; k += 1) {
    const s = sUsed[k];
    const k0 = sTable[s];
    const cnt = sTable[s + 1];
    sTable[s] = 0;
    if (topLen === 10 && (cnt < topCount[9] || (cnt === topCount[9] && k0 >= topKey0[9]))) continue;
    consider(cnt, k0, 0, 0);
  }

  for (let k = 0; k < n12; k += 1) {
    const idx = used12[k];
    const cnt = c12[idx];
    c12[idx] = 0;
    let k0 = 0;
    if (idx < 26) {
      k0 = (idx + 1) << 25;
    } else {
      const rem = idx - 26;
      const c0 = (rem / 26) | 0;
      const c1 = rem - c0 * 26;
      k0 = ((c0 + 1) << 25) | ((c1 + 1) << 20);
    }
    if (topLen === 10 && (cnt < topCount[9] || (cnt === topCount[9] && k0 >= topKey0[9]))) continue;
    consider(cnt, k0, 0, 0);
  }

  for (let k = 0; k < nMed; k += 1) {
    const s = mUsed[k];
    const k0 = mTable[s];
    const k1 = mTable[s + 1];
    const cnt = mTable[s + 2];
    mTable[s] = 0;
    if (topLen === 10 && (cnt < topCount[9] || (cnt === topCount[9] && k0 > topKey0[9]))) continue;
    consider(cnt, k0, k1, 0);
  }

  for (let id = 1; id <= nLongWords; id += 1) {
    consider(lCount[id], lKey0[id], lKey1[id], id);
  }

  let out = '';
  for (let k = 0; k < topLen; k += 1) {
    const k0 = topKey0[k];
    const k1 = topKey1[k];
    const lid = topLongId[k];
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
      if (lid !== 0) {
        const off = lOff[lid];
        w += buf.toString('latin1', off + 12, off + lLen[lid]);
      }
    }
    out += `${w} ${topCount[k]}\n`;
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
