// diff-speed entry: a fast drop-in for makefun-diff 1.0.0.
// run({old, new}) returns exactly makefun-diff 1.0.0's patch string.
// Fast path: AssemblyScript-compiled WASM Myers (interned line ids, u16 V rows,
// exact reference semantics: deletion preferred on ties, no edge pruning).
// Fallback: a pure-JS port of the same algorithm (same guards and tie-breaks),
// used only if the WASM path reports an out-of-range input (D > 20000 or
// > 65000 lines) or an internal failure. Both paths are deterministic.

const WASM_B64 = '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';

let wasm = null;
function getWasm() {
  if (wasm) return wasm;
  const bytes = Buffer.from(WASM_B64, 'base64');
  const mod = new WebAssembly.Module(bytes);
  wasm = new WebAssembly.Instance(mod, {}).exports;
  // Pre-grow the heap once (scored cases need ~40MB) so solve() never grows
  // memory mid-run: repeated growth churns large ArrayBuffers and, with
  // --no-incremental-marking, triggers expensive full GCs on the first case.
  // 2048 pages = 128MB, well under the 1024MB limit; malloc grows further if
  // an input ever needs more.
  try { wasm.memory.grow(2047); } catch (e) { /* grow on demand instead */ }
  return wasm;
}

const enc = new TextEncoder();

function countLines(s) {
  if (s.length === 0) return 0;
  let n = 1;
  let i = -1;
  while ((i = s.indexOf('\n', i + 1)) !== -1) n++;
  return s.endsWith('\n') ? n - 1 : n;
}

// ---------------------------------------------------------------- patch format
// Same hunk structure as makefun-diff 1.0.0 (proven byte-identical), but each
// contiguous run of lines is rendered as one string (slice + replaceAll).

const CONTEXT = 3;

function lineStarts(text) {
  const starts = [0];
  let i = -1;
  while ((i = text.indexOf('\n', starts[starts.length - 1])) !== -1) starts.push(i + 1);
  return starts;
}

function lineCount(text, starts) {
  if (text.length === 0) return 0;
  return text.endsWith('\n') ? starts.length - 1 : starts.length;
}

function span(text, starts, nLines, op, s, e) {
  if (s >= e) return '';
  const a = starts[s];
  const b = e < starts.length ? starts[e] : text.length;
  const raw = text.slice(a, b);
  let chunk = op + raw.replaceAll('\n', '\n' + op);
  if (raw.endsWith('\n')) chunk = chunk.slice(0, -1);
  if (e === nLines && text.length > 0 && !text.endsWith('\n')) chunk += '\n%\n';
  return chunk;
}

// runs: flat [kind,count,...] (0=KEEP,1=DELETE,2=INSERT), or [{kind,count}] objects.
function formatPatch(oldStr, newStr, runs) {
  const oldStarts = lineStarts(oldStr);
  const newStarts = lineStarts(newStr);
  const n = lineCount(oldStr, oldStarts);
  const m = lineCount(newStr, newStarts);
  const isFlat = typeof runs[0] === 'number';
  const changes = [];
  let o = 0, p = 0, deleted = 0, inserted = 0;
  if (isFlat) {
    for (let r = 0; r < runs.length; r += 2) {
      const kind = runs[r], count = runs[r + 1];
      if (kind === 0) { o += count; p += count; continue; }
      let c = changes.at(-1);
      if (c === undefined || c.o + c.dels !== o || c.p + c.ins !== p) {
        c = { o, p, dels: 0, ins: 0 };
        changes.push(c);
      }
      if (kind === 1) { c.dels += count; o += count; deleted += count; }
      else { c.ins += count; p += count; inserted += count; }
    }
  } else {
    for (const r of runs) {
      const kind = r.kind, count = r.count;
      if (kind === 0) { o += count; p += count; continue; }
      let c = changes.at(-1);
      if (c === undefined || c.o + c.dels !== o || c.p + c.ins !== p) {
        c = { o, p, dels: 0, ins: 0 };
        changes.push(c);
      }
      if (kind === 1) { c.dels += count; o += count; deleted += count; }
      else { c.ins += count; p += count; inserted += count; }
    }
  }
  const hunks = [];
  for (const c of changes) {
    const h = hunks.at(-1);
    const prev = h?.at(-1);
    if (prev !== undefined && c.o - (prev.o + prev.dels) <= 2 * CONTEXT) h.push(c);
    else hunks.push([c]);
  }
  const out = [`makefun-diff/1 old=${n} new=${m} hunks=${hunks.length} deleted=${deleted} inserted=${inserted}\n`];
  for (const h of hunks) {
    const first = h[0], last = h.at(-1);
    const oldStart = Math.max(0, first.o - CONTEXT);
    const newStart = first.p - (first.o - oldStart);
    const after = Math.min(CONTEXT, n - (last.o + last.dels));
    const oldEnd = last.o + last.dels + after;
    const newEnd = last.p + last.ins + after;
    out.push(`@ ${oldStart + 1} ${oldEnd - oldStart} ${newStart + 1} ${newEnd - newStart}\n`);
    let at = oldStart;
    for (const c of h) {
      if (at < c.o) out.push(span(oldStr, oldStarts, n, '=', at, c.o));
      if (c.dels) out.push(span(oldStr, oldStarts, n, '-', c.o, c.o + c.dels));
      if (c.ins) out.push(span(newStr, newStarts, m, '+', c.p, c.p + c.ins));
      at = c.o + c.dels;
    }
    if (at < oldEnd) out.push(span(oldStr, oldStarts, n, '=', at, oldEnd));
  }
  return out.join('');
}

// ---------------------------------------------------------------- JS fallback
// Pure-JS port of the WASM algorithm (same guards, same tie-breaks, same
// backtrack). Only used when the WASM path declines an input.

function tokenize(text) {
  const parts = text.split('\n');
  const lines = [];
  const last = parts.length - 1;
  for (let i = 0; i < last; i++) lines.push(parts[i] + '\n');
  if (parts[last] !== '') lines.push(parts[last]);
  return lines;
}

function myersJSRuns(oldStr, newStr) {
  const aLines = tokenize(oldStr);
  const bLines = tokenize(newStr);
  const idMap = new Map();
  const aIds = new Int32Array(aLines.length);
  const bIds = new Int32Array(bLines.length);
  for (let i = 0; i < aLines.length; i++) {
    let id = idMap.get(aLines[i]);
    if (id === undefined) { id = idMap.size; idMap.set(aLines[i], id); }
    aIds[i] = id;
  }
  for (let i = 0; i < bLines.length; i++) {
    let id = idMap.get(bLines[i]);
    if (id === undefined) { id = idMap.size; idMap.set(bLines[i], id); }
    bIds[i] = id;
  }
  const N = aIds.length, M = bIds.length;
  let pre = 0;
  while (pre < N && pre < M && aIds[pre] === bIds[pre]) pre++;
  let suf = 0;
  while (suf < N - pre && suf < M - pre && aIds[N - 1 - suf] === bIds[M - 1 - suf]) suf++;
  const n = N - pre - suf, m = M - pre - suf;
  const rows = [];
  const row0 = new Int32Array(1);
  let x = 0, y = 0;
  while (x < n && y < m && aIds[pre + x] === bIds[pre + y]) { x++; y++; }
  row0[0] = x;
  rows.push(row0);
  let D = -1;
  if (x >= n && y >= m) {
    D = 0;
  } else {
    outer: for (let d = 1; ; d++) {
      const rowPrev = rows[d - 1];
      const rowCurr = new Int32Array(2 * d + 1);
      rows.push(rowCurr); // push before the k-loop so rows[D] exists when we break on success
      for (let k = -d; k <= d; k += 2) {
        const down = k < d ? rowPrev[k + d] : -1;
        const right = k > -d ? rowPrev[k + d - 2] : -1;
        const canDel = right >= 0 && right < n;
        const canIns = down >= 0 && down - k <= m;
        if (!canDel && !canIns) { rowCurr[k + d] = -1; continue; }
        let xv;
        if (canDel && (!canIns || right + 1 >= down)) xv = right + 1; else xv = down;
        let yv = xv - k;
        while (xv < n && yv < m && aIds[pre + xv] === bIds[pre + yv]) { xv++; yv++; }
        rowCurr[k + d] = xv;
        if (xv >= n && yv >= m) { D = d; break outer; }
      }
    }
  }
  const rev = [];
  const pushRun = (kind, count) => {
    if (count <= 0) return;
    const last = rev[rev.length - 1];
    if (last && last.kind === kind) last.count += count;
    else rev.push({ kind, count });
  };
  let k = n - m;
  for (let d = D; d >= 1; d--) {
    const rowPrev = rows[d - 1], rowCurr = rows[d];
    const xv = rowCurr[k + d];
    const down = k < d ? rowPrev[k + d] : -1;
    const right = k > -d ? rowPrev[k + d - 2] : -1;
    const canDel = right >= 0 && right < n;
    const canIns = down >= 0 && down - k <= m;
    const delChosen = canDel && (!canIns || right + 1 >= down);
    const xEdit = delChosen ? right + 1 : down;
    pushRun(0, xv - xEdit);
    pushRun(delChosen ? 1 : 2, 1);
    k = delChosen ? k - 1 : k + 1;
  }
  pushRun(0, rows[0][0]);
  const out = [];
  const emit = (kind, count) => {
    if (count <= 0) return;
    const last = out[out.length - 1];
    if (last && last.kind === kind) last.count += count;
    else out.push({ kind, count });
  };
  emit(0, pre);
  for (let i = rev.length - 1; i >= 0; i--) emit(rev[i].kind, rev[i].count);
  emit(0, suf);
  return out;
}

function runJS(oldStr, newStr) {
  return formatPatch(oldStr, newStr, myersJSRuns(oldStr, newStr));
}

// ---------------------------------------------------------------- entry point

/** makefun-diff 1.0.0's answer for one case's input. */
export function run(input) {
  if (input === null || typeof input !== 'object' || typeof input.old !== 'string' || typeof input.new !== 'string') {
    throw new TypeError('makefun-diff: the input is { old, new }, two strings');
  }
  const oldStr = input.old;
  const newStr = input.new;
  if (oldStr === newStr) {
    const n = countLines(oldStr);
    return `makefun-diff/1 old=${n} new=${n} hunks=0 deleted=0 inserted=0\n`;
  }
  const w = getWasm();
  const oldB = enc.encode(oldStr);
  const newB = enc.encode(newStr);
  const oldPtr = w.malloc(oldB.length || 1);
  const newPtr = w.malloc(newB.length || 1);
  // Runs are at most 2*(lines)+4 pairs; size the output buffer from the line
  // counts (not the byte lengths) so it stays ~1MB instead of ~32MB.
  const outPairs = 2 * (countLines(oldStr) + countLines(newStr)) + 64;
  const outPtr = w.malloc(outPairs * 8);
  const mem = w.memory.buffer;
  new Uint8Array(mem, oldPtr, oldB.length).set(oldB);
  new Uint8Array(mem, newPtr, newB.length).set(newB);
  const rc = w.solve(oldPtr, oldB.length, newPtr, newB.length, outPtr, outPairs);
  if (rc < 0) {
    w.resetHeap();
    return runJS(oldStr, newStr);
  }
  const runs = new Int32Array(w.memory.buffer, outPtr, rc * 2).slice();
  const ans = formatPatch(oldStr, newStr, runs);
  w.resetHeap();
  return ans;
}
