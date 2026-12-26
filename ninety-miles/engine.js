/* Ninety Miles: war game engine. Same code runs the book's numbers and the web page. */
export const POP = 9434593;                                                    // ONEI, end of 2025
export const DEF = { plan: 2, support: 30, coh: 45, land: 110, stay: 60, resist: .15, care: .6, who: 1, season: 0, politics: 1 };
export const PLANS = ['Raid', 'Air strikes', 'Invasion'];
export function rng(seed) { let a = seed >>> 0; const u = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; const n = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(6.283185307 * u()); return { u, n, ln: s => Math.exp(n() * s - s * s / 2), po: m => m <= 0 ? 0 : m > 40 ? Math.max(0, Math.round(m + Math.sqrt(m) * n())) : (() => { let L = Math.exp(-m), k = 0, p = 1; do { k++; p *= u(); } while (p > L); return k - 1; })() }; }
const sig = x => 1 / (1 + Math.exp(-x)), cl = (x, a, b) => Math.max(a, Math.min(b, x));
/* every judgment call in one place */
export const K = { kU1: .0065, urban: 1.5, kM1: .055, secure: .62, kU: .0033, half: 160, kC: .0042, attr: .034, rec: .040, mueller: 15, costM: .8, aid: .55, gov: .0265, stand: .5, raidWin: .58, raidDeal: .14, raidEsc: .15, airDeal: .09, airEsc: .12, months: 96 };
export const WORLD = { pop: POP, force: 92600, G0: .12, P0: .25, months: K.months, boats: 1, urban: K.urban };
export function simulate(P, NODES, seed, opt = {}) {
  const R = rng(seed), W = { ...WORLD, ...(opt.world || {}) }, r = { seed, plan: P.plan, us0: 0, mil0: 0, civ0: 0, start: 0 }, pop = W.pop;
  const coh = cl(P.coh / 100 + .17 * R.n(), .03, .97); r.coh = coh;
  if (P.plan < 2) {
    const raid = P.plan === 0, win = raid ? R.u() < K.raidWin + .12 * (.45 - coh) : true; r.win = win;
    r.us0 = raid ? R.po(6 * R.ln(.9) + (win ? 0 : 15)) : R.po(2.5 * R.ln(1)); r.mil0 = R.po((raid ? 130 : 460) * R.ln(.5)); r.civ0 = R.po((raid ? 32 : 150) * (1.55 - P.care) * R.ln(.7)); r.days = raid ? 1 : 3 + Math.floor(18 * R.u());
    const esc = (raid ? K.raidEsc + (win ? 0 : .12) : K.airEsc) * (.6 + P.support / 75), deal = (raid ? (win ? K.raidDeal : .03) : K.airDeal) * (1.6 - 1.33 * coh), x = R.u();
    if (x >= esc) { r.out = { k: x < esc + deal ? 'deal' : 'stay', m: x < esc + deal ? 1 + Math.floor(5 * R.u()) : 0 }; r.cat = r.out.k; r.esc = false; r.M = []; r.D = r.us0; r.C = r.civ0; r.mil = r.mil0; r.cost = raid ? .0015 * R.ln(.4) : .008 * R.ln(.5); r.boats = Math.round((r.out.k === 'deal' ? 26000 : 17000) * R.ln(.6)); r.G = 0; r.d90 = 0; r.dAll = 0; r.L = 0; r.fm = [9, 9, 9, 9]; r.nodes = NODES.map(() => ({ a: 1e6, h: 1e6 })); r.us1 = r.us0; r.canMil = r.mil0; r.civ1 = r.civ0; return r; }
    r.esc = true; r.start = 25 + Math.floor(45 * R.u());                          // it grows into an invasion weeks later
  }
  /* ---- the fight ---- */
  const fold = R.u() < sig((.30 - coh) / .05); r.fold = fold; const L = r.L = r.start + 4 + 4 * R.u(), pace = R.ln(.18), hurr = P.season ? 1.12 : 1, thin = Math.pow(110 / P.land, .45);
  r.fm = [0, 1, 2, 3].map(() => R.ln(.22) * (.62 + .95 * coh) * hurr * thin / pace);
  r.nodes = NODES.map(n => { const a = L + n.t * r.fm[n.f] * R.ln(.12); return { a, h: a + K.secure * 2 * Math.sqrt(n.pop / 1e6) * (.45 + 1.7 * coh) * (fold ? .6 : 1) * thin * R.ln(.35) }; });
  const tot = NODES.reduce((s, n) => s + n.pop, 0), ev = NODES.map((n, i) => [r.nodes[i].h, n.pop]).sort((a, b) => a[0] - b[0]); let c = 0; r.d50 = r.d90 = r.dAll = 0; for (const [t, p] of ev) { c += p; if (!r.d50 && c >= tot * .5) r.d50 = t; if (!r.d90 && c >= tot * .9) r.d90 = t; r.dAll = t; } for (const k of ['d50', 'd90', 'dAll']) r[k] -= r.start;
  const fight = W.force * coh * (fold ? .5 : 1); r.canMil = r.mil0 + R.po(fight * K.kM1 * R.ln(.45)); r.us1 = r.us0 + R.po(fight * K.kU1 * W.urban * (P.season ? 1.1 : 1) * R.ln(.5)); r.civ1 = r.civ0 + R.po(1400 * Math.sqrt(pop / POP) * (1.55 - P.care) * (.5 + coh) * R.ln(.6));
  /* ---- after ---- */
  const F0 = pop * P.resist / 100 * (.8 + .45 * coh) * (fold ? .55 : 1), cap = F0 * 4, leth = R.ln(.4), recM = R.ln(.25), attM = R.ln(.25), will = R.n() * 6, harsh = 1 - P.care, gM = R.ln(.32) * [.70, 1, 1.12][P.who], cT = K.costM * R.ln(.2), bM = 15500 * R.ln(.5) * W.boats;
  let F = F0 * .25, D = r.us1, C = r.civ1, S = P.support, G = W.G0 + (fold ? .16 : 0), E = W.P0, pain = 12, cost = 0, boats = 0, nextE = 2 + Math.floor(R.u() * 23), M = [], out = null;
  for (let m = 1; m <= W.months; m++) {
    const T = P.stay + (P.land - P.stay) * Math.exp(-m / 4), rho = T * 1000 / pop * 1000;
    const rec = K.rec * (.55 + 1.15 * harsh) * [1.3, 1, .92][P.who] * recM * (1 - F / cap) * (1.25 - .9 * G), att = K.attr * Math.pow(rho / 7.2, .75) * attM * (1 + .25 * harsh) * (.7 + 1.5 * G);
    if (m <= 6) F += F0 * .125; F = Math.max(F * (1 + rec - att) * R.ln(.06), 0);
    const calm = cl(1 - F / (pop * .0036), 0, 1), dU = R.po(F * K.kU * leth * (T / (T + K.half)) * R.ln(.25)), dC = R.po(F * K.kC * (.45 + 1.1 * harsh) * R.ln(.3));
    E += (.94 - E) * .05 * calm; G = cl(G + K.gov * gM * calm * (.7 + .5 * P.care) * (.45 + .85 * E) * (1.15 - G) - .004 * (F > pop * .0026), 0, 1);
    D += dU; C += dC; cost += T * cT / 12 / 1000 + K.aid / 1000; const b = R.po(bM * Math.exp(-m / 7) * (1.25 - E) * (.6 + .8 * coh)); boats += b;
    S = cl(P.support + will + 7 * Math.exp(-m / 2.2) - K.mueller * .62 * Math.log10(1 + D / 150) - m * .16 - harsh * 4 - Math.min(5, boats / 6e4), 1, 90);
    let hz = .004 + .16 * sig((13 - S) / 3.2), el = false; if (m === nextE) { el = true; hz = 1 - (1 - hz) * (1 - .62 * sig((34 - S) / 7)); nextE += 24; } pain = pain * .8 + dU * .2; hz *= P.politics * (.22 + .78 * (1 - Math.exp(-pain / 42)));
    const ready = G > .66 && m >= 6 && F < pop * .0009 ? .17 : 0; M.push({ m, F, T, dU, dC, D, C, S, G, E, cost, boats, el });
    if (R.u() < ready) { out = { k: 'hand', m }; break; }
    if (R.u() < hz) { out = { k: R.u() < sig((G - K.stand) / .07) * cl(1.6 - F / (pop * .0016), 0, 1) ? 'hand' : 'quit', m, el, push: 1 }; break; }
  }
  if (!out) out = { k: 'stuck', m: W.months };
  Object.assign(r, { M, out, D, C, mil: r.canMil, cost, boats, G, peakF: Math.max(...M.map(x => x.F)) }); r.cat = out.k === 'hand' ? (out.m <= 12 ? 'q' : out.m <= 48 ? 'h4' : 'h8') : out.k; return r;
}
export const CATS = [['stay', 'Cuba’s government survives'], ['deal', 'A deal: the leaders go, Cubans take over'], ['q', 'Handover that holds, within a year'], ['h4', 'Handover that holds, years 2–4'], ['h8', 'Handover that holds, years 5–8'], ['stuck', 'U.S. still there after 8 years'], ['quit', 'U.S. leaves, nothing stable behind it']];
export const q = (a, p) => { const s = Float64Array.from(a).sort(); return s.length ? s[Math.min(s.length - 1, Math.max(0, Math.round(p * (s.length - 1))))] : 0; };
export function batch(P, NODES, n = 1000, s0 = 1, opt) { const R = []; for (let i = 0; i < n; i++) R.push(simulate(P, NODES, s0 + i * 7919, opt)); const cat = Object.fromEntries(CATS.map(c => [c[0], 0])); R.forEach(r => cat[r.cat]++); for (const k in cat) cat[k] /= n; const W = R.filter(r => r.M.length), g = (f, A = R) => ({ lo: q(A.map(f), .1), md: q(A.map(f), .5), hi: q(A.map(f), .9) }); return { n, cat, runs: R, war: W.length / n, d50: g(r => r.d50, W), d90: g(r => r.d90, W), dAll: g(r => r.dAll, W), us1: g(r => r.us1), canMil: g(r => r.canMil), civ1: g(r => r.civ1), len: g(r => r.out.m), D: g(r => r.D), C: g(r => r.C), mil: g(r => r.mil), dead: g(r => r.D + r.C + r.mil), cost: g(r => r.cost), boats: g(r => r.boats), peakF: g(r => r.peakF || 0), G: g(r => r.G, W) }; }
