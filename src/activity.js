// From the V17 study module. One bit per question and Cairo calendar day.
const DAYS = 366,
  MASK = (1n << 366n) - 1n;
const fmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Africa/Cairo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const day = (t = Date.now()) => {
  const p = Object.fromEntries(
    fmt.formatToParts(new Date(t)).map((x) => [x.type, x.value]),
  );
  return Math.floor(Date.UTC(+p.year, +p.month - 1, +p.day) / 86400000);
};
const iso = (n) => new Date(n * 86400000).toISOString().slice(0, 10);
function clean(raw) {
  const result = {};
  const today = day();
  if (!raw || typeof raw !== "object") return result;
  for (const [id, v] of Object.entries(raw)) {
    if (
      !/^\d{1,16}$/.test(id) ||
      !Array.isArray(v) ||
      !Number.isInteger(v[0]) ||
      v[0] > today ||
      v[0] < today - DAYS + 1 ||
      typeof v[1] !== "string" ||
      !/^[0-9a-f]{1,92}$/.test(v[1])
    )
      continue;
    const bits = BigInt("0x" + v[1]) & MASK;
    if (bits) result[id] = [v[0], bits.toString(16)];
  }
  return result;
}
function record(state, id, t = Date.now()) {
  const d = day(t),
    a = state.activity || (state.activity = {});
  const prev = a[id];
  if (!prev) {
    a[id] = [d, "1"];
    return;
  }
  const shift = d - prev[0];
  let bits = BigInt("0x" + prev[1]);
  if (shift >= 0) {
    bits = shift >= DAYS ? 1n : ((bits << BigInt(shift)) | 1n) & MASK;
    a[id] = [d, bits.toString(16)];
  } else if (-shift < DAYS) {
    a[id] = [prev[0], (bits | (1n << BigInt(-shift))).toString(16)];
  }
}
function tally(raw, now = day()) {
  const counts = {};
  for (const v of Object.values(raw?.activity || {})) {
    if (
      !Array.isArray(v) ||
      !Number.isInteger(v[0]) ||
      typeof v[1] !== "string" ||
      !/^[0-9a-f]{1,92}$/.test(v[1])
    )
      continue;
    let n = v[0],
      b = BigInt("0x" + v[1]);
    while (b && n >= now - DAYS + 1) {
      if (n <= now && b & 1n) counts[n] = (counts[n] || 0) + 1;
      b >>= 1n;
      n--;
    }
  }
  return counts;
}
function combine(raws) {
  const r = {};
  for (const x of raws) {
    for (const [k, v] of Object.entries(tally(x))) r[k] = (r[k] || 0) + v;
  }
  return r;
}
function streak(counts, now = day()) {
  let n = counts[now] ? now : now - 1,
    current = 0,
    best = 0,
    run = 0;
  while (counts[n] && current < DAYS) {
    current++;
    n--;
  }
  for (let i = now - DAYS + 1; i <= now; i++) {
    run = counts[i] ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return { current, best };
}
function stats(raws) {
  let solved = 0,
    graded = 0,
    correct = 0;
  for (const raw of raws)
    for (const r of Object.values(raw?.questions || {})) {
      if (!(r.attempts > 0)) continue;
      solved++;
      if (typeof r.lastCorrect === "boolean") {
        graded++;
        if (r.lastCorrect) correct++;
      }
    }
  return { solved, graded, correct };
}
function goal(x) {
  return Math.max(1, Math.min(200, Math.round(Number(x) || 50)));
}
export { day, iso, clean, record, tally, combine, streak, stats, goal };
