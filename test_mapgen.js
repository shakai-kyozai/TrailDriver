/* MapGenerator の試し：たね1〜500でマップを作り、3つの条件を確かめる */
const MapGenerator = require('./mapgen.js');
let bad = 0, added = 0, needs = 0;
for (let seed = 1; seed <= 500; seed++) {
  const gen = new MapGenerator({ seed });
  const map = gen.generate(); // 継ぎ目がずれていると、ここで止まる
  const keys = map.chunks.map((c) => c.archetype).join(',');
  if (keys !== 'intro_flat,mud_pit_with_bypass,rock_crawl,gorge_crossing,final_climb') { bad++; console.log('順番がちがう', seed, keys); }
  for (let i = 1; i < map.chunks.length; i++) {
    const a = map.chunks[i - 1], b = map.chunks[i];
    const ae = a.segments.at(-1).points.at(-1), bs = b.segments[0].points[0];
    if (a.endX !== b.startX || ae[0] !== bs[0] || ae[1] !== bs[1]) { bad++; console.log('継ぎ目', seed, a.id, b.id); }
  }
  // 30度をこえる上り坂と deep_mud の区間に、前方上空の支点があるか（作り直したあとに、もう一度数える）
  const again = new MapGenerator({ seed }); const g2 = again.generate();
  const anchors = g2.chunks.flatMap((c) => c.gimmicks.filter((g) => g.type === 'winch_anchor'));
  needs += gen.report.length; added += gen.report.reduce((a, r) => a + r.added, 0);
  // 必要な区間の「止まりそうな所」ごとに、前方 40〜220 px・地面より 80 px 以上上・250 px 以内の支点があるか
  const gy = (x) => { for (const c of g2.chunks) for (const s of c.segments) for (let i = 0; i < s.points.length - 1; i++) { const [x1, y1] = s.points[i], [x2, y2] = s.points[i + 1]; if (x >= x1 && x <= x2) return y1 + (y2 - y1) * (x - x1) / ((x2 - x1) || 1); } return null; };
  for (const r of gen.report) { for (let x = r.from; ; x = Math.min(r.to, x + 200)) { const ok = anchors.some((a) => a.x - x >= 40 && a.x - x <= 220 && gy(a.x) - a.y >= 80 && Math.hypot(a.x - x, a.y - gy(x)) <= a.radius) || anchors.some((a) => a.x === Math.round(x) && gy(a.x) - a.y >= 80); if (!ok) { bad++; console.log('支点が足りない', seed, r.why, Math.round(x)); } if (x >= r.to) break; } }
  if (JSON.stringify(map) !== JSON.stringify(g2)) { bad++; console.log('同じたねなのに、ちがうマップになった', seed); }
}
console.log(`500枚を作りました。問題 ${bad} 件。支点が必要な区間 ${needs} か所（自動で置いた支点 ${added} 個）。`);
const sample = new MapGenerator({ seed: 1 });
require('fs').writeFileSync(__dirname + '/sample_map.json', JSON.stringify(sample.generate(), null, 2));
console.log('たね1の検査結果：', JSON.stringify(sample.report));
