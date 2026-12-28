// Repeats the test on real FDA recall notices. Needs internet: node fda_test.js
const C = require('./core.js');
const URL = 'https://api.fda.gov/device/enforcement.json?search=report_date:[20260101+TO+20261216]&limit=100&skip=';
(async () => {
  const notices = [];
  for (let skip = 0, total = 1; skip < total; skip += 100) {
    const j = await (await fetch(URL + skip)).json();
    total = j.meta.results.total;
    j.results.forEach(r => notices.push(`${r.code_info || ''} ${r.more_code_info || ''}`.trim()));
  }
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const res = { notices: notices.length, used: 0, affected: {}, oneDigitOff: {}, lookalike: {} };
  const add = (o, k) => (o[k || 'none'] = (o[k || 'none'] || 0) + 1);
  const LOT = /\b(?:lots?|batch|serial)\s*(?:numbers?|nos?\.?|codes?|#)?\s*[:#]?\s*([A-Z0-9][A-Z0-9\-]{4,19})/gi;
  for (const text of notices) {
    const N = C.read(text), gtin = (text.match(/\b\d{14}\b/) || [])[0];
    if (!gtin || N.all) continue;
    const lots = [...new Set([...text.slice(0, 60000).matchAll(LOT)].map(m => m[1])
      .filter(l => (l.match(/\d/g) || []).length >= 4 && !/^\d{12,}$/.test(l)))].slice(0, 5);
    if (!lots.length) continue;
    res.used++;
    for (const lot of lots) {
      add(res.affected, C.judge(N, '', gtin, lot)[0]);
      let other = null;
      for (let k = 0; k < 20 && !other; k++) { const d = lot.slice(0, -1) + Math.floor(rnd() * 10); if (!N.T.has(C.cmp(d))) other = d; }
      if (other) add(res.oneDigitOff, C.judge(N, '', gtin, other)[0]);
      const typo = lot.replace(/[0158]/, c => ({ 0: 'O', 1: 'I', 5: 'S', 8: 'B' })[c]);
      if (typo !== lot && !N.T.has(C.cmp(typo))) add(res.lookalike, C.judge(N, '', gtin, typo)[0]);
    }
  }
  console.log(res);
})();
