/* The Longest Border: war game engine. Same code runs the book's numbers and the web page. */
export const PROV = { BC: ['British Columbia', 5717969, 1.0], AB: ['Alberta', 5117816, .93], SK: ['Saskatchewan', 1281014, .92], MB: ['Manitoba', 1519968, .94], ON: ['Ontario', 16283081, 1.0], QC: ['Québec', 9071046, 1.04], NB: ['New Brunswick', 886694, 1.1], NS: ['Nova Scotia', 1105798, 1.1], PE: ['Prince Edward Island', 183586, 1.1], NL: ['Newfoundland and Labrador', 553156, 1.1], YT: ['Yukon', 50602, 1.0], NT: ['Northwest Territories', 45973, 1.0], NU: ['Nunavut', 43233, 1.0] };
export const POP = 41859936;
export const DEF = { warn: 14, season: 1, troops: 300, resist: .3, support: 25, allies: 1, care: .6, politics: 1 };
export const SEASON = [['Winter', .82], ['Summer', 1], ['Mud season', .74]];
export function rng(seed) { let a = seed >>> 0; const u = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; const n = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(6.283185307 * u()); return { u, n, ln: s => Math.exp(n() * s - s * s / 2), po: m => m <= 0 ? 0 : m > 40 ? Math.max(0, Math.round(m + Math.sqrt(m) * n())) : (() => { let L = Math.exp(-m), k = 0, p = 1; do { k++; p *= u(); } while (p > L); return k - 1; })() }; }
const sig = x => 1 / (1 + Math.exp(-x)), cl = (x, a, b) => Math.max(a, Math.min(b, x));
/* K holds every judgment call in one place. */
export const K = { secure: .55, warnSlow: .55, kU: .0033, half: 160, kC: .0042, attr: .034, rec: .040, mueller: 15, trade: 2.9, costM: .9 };

export function simulate(P, NODES, seed, opt = {}) {
  const R = rng(seed), W = opt.world || { pop: POP, months: 120, econ: 1, phase1: 1 }, r = { seed };
  /* ---- phase one: days ---- */
  const wf = Math.min(P.warn, 30) / 30, slow = 1 + K.warnSlow * wf, sp = SEASON[P.season][1], drive = R.ln(.18), front = [0, 1, 2, 3, 4, 5, 6].map(() => R.ln(.22));
  if (W.phase1) {
    r.fm = front.map(f => f * slow / sp / drive);                                   // multiplier on the travel-time field, per front
    r.nodes = NODES.map(n => { const a = n.t * r.fm[n.f] * R.ln(.12), hold = K.secure * Math.sqrt(n.pop / 1e6) * (1 + .8 * wf) * (1 + P.resist * .25) * R.ln(.35) * 2; return { a, h: a + hold }; });
    const tot = NODES.reduce((s, n) => s + n.pop, 0), ev = NODES.map((n, i) => [r.nodes[i].h, n.pop]).sort((a, b) => a[0] - b[0]); let c = 0; r.d50 = r.d90 = r.dAll = 0;
    for (const [t, p] of ev) { c += p; if (!r.d50 && c >= tot * .5) r.d50 = t; if (!r.d90 && c >= tot * .9) r.d90 = t; r.dAll = t; }
    const fight = (21000 + 9000 * wf) * cl(.55 + .15 * R.n(), .2, .95);
    r.canMil = R.po(fight * .055 * R.ln(.45)); r.us1 = R.po(fight * .013 * R.ln(.45) * (1 + .5 * wf)); r.civ1 = R.po(1900 * (1.55 - P.care) * R.ln(.6));
  } else { r.canMil = 0; r.us1 = R.po(140); r.civ1 = 7000; r.d90 = 21; }
  /* ---- phase two: months ---- */
  const pop = W.pop, F0 = pop * P.resist / 100, cap = F0 * 4, T = P.troops, rho = T * 1000 / pop * 1000, leth = R.ln(.4) * (1 + .22 * (P.allies > 0) + .3 * (P.allies > 1)), recM = R.ln(.25), attM = R.ln(.25), will = R.n() * 6;
  let F = F0 * .22, D = r.us1, C = r.civ1, S = P.support, cost = 0, nextE = 2 + Math.floor(R.u() * 23), M = [], out = null, eShock = 0;
  const gdp0 = W.econ ? K.trade * (.75 + .35 * R.u()) * (1 + .22 * P.allies) + .35 * R.ln(.5) : 0, canG = W.econ ? 14 + 16 * R.u() : 0, cT = K.costM * R.ln(.2);
  for (let m = 1; m <= W.months; m++) {
    const ramp = Math.min(1, m / 6), harsh = 1 - P.care;
    const rec = K.rec * (.55 + 1.15 * harsh) * (1 + .16 * P.allies) * recM * (1 - F / cap), att = K.attr * Math.pow(rho / 7.2, .75) * attM * (1 + .25 * harsh);
    if (m <= 6) F += F0 * .13; F = Math.max(F * (1 + rec - att) * R.ln(.06), 0);
    const dU = R.po(F * K.kU * leth * (T / (T + K.half)) * R.ln(.25)), dC = R.po(F * K.kC * (.45 + 1.1 * harsh) * R.ln(.3)), dF = F * att;
    D += dU; C += dC; cost += T * cT / 12 / 1000;                                    // $ trillions? no: thousand troops x $M = $B; /1000 = $T
    eShock = gdp0 * Math.pow(.72, (m - 1) / 12);
    const rally = 7 * Math.exp(-m / 2.2), draft = Math.max(0, T - 320) / 100 * 3 * Math.min(1, m / 5);
    S = cl(P.support + will + rally - K.mueller * Math.log10(1 + D / 150) * .62 - eShock * 1.5 - m * .16 - draft - harsh * 4, 1, 90);
    let hz = .004 + .16 * sig((13 - S) / 3.2), el = false;
    if (m === nextE) { el = true; hz = 1 - (1 - hz) * (1 - .62 * sig((34 - S) / 7)); nextE += 24; }
    hz *= P.politics;
    M.push({ m, F, dU, dC, D, C, S, cost, e: eShock, el });
    if (F < F0 * .08 && m > 12 && F < pop * .0002) { out = { k: 'held', m }; break; }
    if (R.u() < hz) { out = { k: 'out', m, el }; break; }
  }
  if (!out) out = { k: 'stuck', m: W.months };
  Object.assign(r, { M, out, D, C, cost, gdp: gdp0, canG, rho, peakF: Math.max(...M.map(x => x.F)) });
  r.cat = out.k === 'held' ? 'held' : out.k === 'stuck' ? 'stuck' : out.m <= 3 ? 'q' : out.m <= 12 ? 'y1' : out.m <= 36 ? 'y3' : 'y10';
  return r;
}
export const CATS = [['q', 'Out within 3 months'], ['y1', 'Out within a year'], ['y3', 'Out in years 2–3'], ['y10', 'Out in years 4–10'], ['stuck', 'Still fighting at 10 years'], ['held', 'Resistance fades; the U.S. holds']];
export const q = (a, p) => { const s = Float64Array.from(a).sort(); return s[Math.min(s.length - 1, Math.max(0, Math.round(p * (s.length - 1))))]; };
export function batch(P, NODES, n = 1000, s0 = 1, opt) {
  const R = []; for (let i = 0; i < n; i++) R.push(simulate(P, NODES, s0 + i * 7919, opt));
  const cat = Object.fromEntries(CATS.map(c => [c[0], 0])); R.forEach(r => cat[r.cat]++); for (const k in cat) cat[k] /= n;
  const g = f => ({ lo: q(R.map(f), .1), md: q(R.map(f), .5), hi: q(R.map(f), .9) });
  return { n, cat, runs: R, d50: g(r => r.d50 || 0), d90: g(r => r.d90), dAll: g(r => r.dAll || 0), us1: g(r => r.us1), canMil: g(r => r.canMil), civ1: g(r => r.civ1), len: g(r => r.out.m), D: g(r => r.D), C: g(r => r.C), cost: g(r => r.cost), gdp: g(r => r.gdp), canG: g(r => r.canG), peakF: g(r => r.peakF), leave: 1 - cat.held - cat.stuck };
}
