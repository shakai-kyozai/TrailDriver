/* ============================================================
   MapGenerator：トレイルドライバーのマップ（チャンク形式の JSON）を作る
   - 座標は画面と同じ向き（x は右へ、y は下へ増える。単位は px）
   - 同じ seed（たね）からは、いつも同じマップができる
   - ブラウザでも Node.js でも動く（最後の行で書き出す）
   ============================================================ */
(function (root) {
  'use strict';

  /* 路面の性質（先生が数字を変える表） */
  const SURFACES = {
    asphalt:  { friction: 0.9,  sinkDepth: 0,  drag: 0.0 },
    gravel:   { friction: 0.7,  sinkDepth: 0,  drag: 0.05 },
    rocky:    { friction: 0.75, sinkDepth: 0,  drag: 0.1 },
    deep_mud: { friction: 0.35, sinkDepth: 25, drag: 0.65 },
    snow:     { friction: 0.45, sinkDepth: 8,  drag: 0.2 },
    ice:      { friction: 0.15, sinkDepth: 0,  drag: 0.02 }
  };

  /* チャンクの順番と、それぞれの型の名前・長さ（px） */
  const ORDER = ['intro', 'mud_branch', 'rock_crawl', 'ice_bridge', 'final_climb'];
  const ARCHETYPE = {
    intro:       { name: 'intro_flat',          len: [700, 900] },
    mud_branch:  { name: 'mud_pit_with_bypass', len: [1100, 1300] },
    rock_crawl:  { name: 'rock_crawl',          len: [900, 1100] },
    ice_bridge:  { name: 'gorge_crossing',      len: [900, 1100] },
    final_climb: { name: 'final_climb',         len: [800, 1000] }
  };

  /* ウィンチの支点のきまり */
  const WINCH = {
    maxSlopeDeg: 30,  // これより急な上り坂には支点が必要
    ahead: [40, 220], // 区間の終わりから、前方へ何 px の所に置くか（この範囲にあればよい）
    above: 80,        // 地面より何 px 上（上空）に置くか（最低）
    radius: 250       // 支点からウィンチが届く距離
  };

  /* たねから決まった乱数を作る（mulberry32） */
  function makeRng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const round = (v) => Math.round(v);

  /* 折れ線 points の x の所の y（x が範囲の外なら null） */
  function yAt(points, x) {
    for (let i = 0; i < points.length - 1; i++) {
      const [x1, y1] = points[i], [x2, y2] = points[i + 1];
      if (x >= x1 && x <= x2) return x2 === x1 ? y1 : y1 + (y2 - y1) * (x - x1) / (x2 - x1);
    }
    return null;
  }

  class MapGenerator {
    constructor(options = {}) {
      this.seed = options.seed ?? 1;
      this.mapId = options.mapId ?? 'stage_01_alpine_pass';
      this.theme = options.theme ?? 'snow_mountain';
      this.gravity = options.gravity ?? 9.8;
      this.startY = options.startY ?? 300;
      this.order = options.order ?? ORDER.slice();
      this.rng = makeRng(this.seed);
      this.report = [];
    }

    rand(a, b) { return a + (b - a) * this.rng(); }
    pick(list) { return list[Math.floor(this.rng() * list.length)]; }

    segment(points, surface) {
      return { points: points.map(([x, y]) => [round(x), round(y)]), surface, physics: { ...SURFACES[surface] } };
    }

    /* ---------- 1. チャンクの骨格（始まりと終わりの座標だけ）を決める ---------- */
    buildSkeleton() {
      let x = 0, y = this.startY;
      return this.order.map((key, i) => {
        const A = ARCHETYPE[key];
        if (!A) throw new Error('知らないチャンクの種類です：' + key);
        const len = round(this.rand(A.len[0], A.len[1]));
        const rise = {
          intro: this.rand(-10, 25),        // y が増える＝少し下る
          mud_branch: this.rand(-20, 20),
          rock_crawl: this.rand(-160, -110), // 岩場を登る
          ice_bridge: this.rand(-30, 10),
          final_climb: this.rand(-200, -140) // 最後の登り
        }[key];
        const c = {
          id: 'chunk_' + String(i + 1).padStart(2, '0'),
          key, archetype: A.name,
          startX: x, startY: round(y), endX: x + len, endY: round(y + rise)
        };
        x = c.endX; y = c.endY; // 2. 次のチャンクは、この終わりから始まる
        return c;
      });
    }

    /* ---------- チャンクの中身を作る ---------- */
    fill(c) {
      const { startX: sx, startY: sy, endX: ex, endY: ey } = c, L = ex - sx;
      const at = (t) => sx + L * t;
      c.segments = []; c.branches = []; c.gimmicks = []; c.interactables = [];

      if (c.key === 'intro') {
        c.segments.push(this.segment([[sx, sy], [at(0.5), sy + (ey - sy) * 0.3], [ex, ey]], 'asphalt'));
        c.interactables.push({ type: 'fuel_station', x: round(at(0.25)), y: round(sy + (ey - sy) * 0.15) });
      }

      if (c.key === 'mud_branch') {
        const dip = this.rand(50, 80);
        const main = [[sx, sy], [at(0.17), sy + dip], [at(0.67), sy + dip + this.rand(-5, 5)], [ex, ey]];
        c.segments.push(this.segment(main, 'deep_mud'));
        // 高い道（う回路）：入口と出口は本道の上にぴったり乗せる
        const inX = at(0.04), outX = at(0.96), inY = yAt(main, inX), outY = yAt(main, outX), top = Math.min(sy, ey) - this.rand(70, 100);
        c.branches.push({
          branchId: 'high_road_' + c.id.slice(-2), entryX: round(inX), exitX: round(outX),
          segments: [this.segment([[inX, inY], [at(0.25), top], [at(0.75), top + this.rand(-10, 10)], [outX, outY]], 'rocky')]
        });
        c.gimmicks.push({ type: 'winch_anchor', x: round(at(0.45)), y: round(sy + dip - 90), radius: WINCH.radius });
      }

      if (c.key === 'rock_crawl') {
        // 段差を登る岩場。段の上りは急（30度をこえる所がある）
        const pts = [[sx, sy]], steps = 3 + Math.floor(this.rng() * 2), stepLen = L / steps;
        for (let k = 0; k < steps; k++) {
          const x0 = sx + stepLen * k, yk = sy + (ey - sy) * (k / steps), yk1 = sy + (ey - sy) * ((k + 1) / steps);
          pts.push([x0 + stepLen * 0.55, yk]);              // 平らな所
          pts.push([x0 + stepLen * 0.55 + this.rand(40, 70), yk1]); // 急な段
        }
        pts.push([ex, ey]);
        c.segments.push(this.segment(pts, 'rocky'));
        for (let k = 0; k < steps; k++) c.gimmicks.push({ type: 'boulder', x: round(sx + stepLen * (k + 0.3)), radius: round(this.rand(14, 26)) });
      }

      if (c.key === 'ice_bridge') {
        // 谷（ゴルジュ）を橋でわたる。落ちても谷底を走ってもどれる
        const gl = at(this.rand(0.18, 0.22)), gr = at(this.rand(0.78, 0.82)), bottom = Math.max(sy, ey) + this.rand(250, 320);
        const lip = sy + (ey - sy) * 0.2, lip2 = sy + (ey - sy) * 0.8;
        c.segments.push(this.segment([[sx, sy], [gl, lip], [gl + 20, bottom], [gr - 20, bottom], [gr, lip2], [ex, ey]], 'ice'));
        const kind = this.pick(['seesaw_bridge', 'suspension_bridge']);
        if (kind === 'seesaw_bridge') {
          c.gimmicks.push({ type: 'seesaw_bridge', pivotX: round((gl + gr) / 2), pivotY: round((lip + lip2) / 2), length: round(gr - gl), maxAngle: 25 });
        } else {
          c.gimmicks.push({ type: 'suspension_bridge', fromX: round(gl), fromY: round(lip), toX: round(gr), toY: round(lip2), planks: Math.round((gr - gl) / 28), sag: round(this.rand(25, 45)), maxLoadT: this.pick([4.5, 8, 12]) });
        }
      }

      if (c.key === 'final_climb') {
        const m1 = at(0.45), m2 = at(0.62);
        const y1 = sy + (ey - sy) * 0.25, y2 = y1 + (ey - sy) * 0.5; // m1〜m2 が急な登り
        c.segments.push(this.segment([[sx, sy], [m1, y1], [m2, y2], [ex, ey]], 'snow'));
        c.interactables.push({ type: 'goal', x: ex - 60, y: round(yAt([[sx, sy], [m1, y1], [m2, y2], [ex, ey]], ex - 60)) });
      }
      return c;
    }

    /* ---------- 2. 継ぎ目をなくす（各チャンクの終わり＝次のチャンクの始まり） ---------- */
    stitch(chunks) {
      for (let i = 0; i < chunks.length; i++) {
        const c = chunks[i], seg = c.segments, first = seg[0].points, last = seg[seg.length - 1].points;
        if (i > 0) { c.startX = chunks[i - 1].endX; c.startY = chunks[i - 1].endY; }
        first[0] = [c.startX, c.startY];
        last[last.length - 1] = [c.endX, c.endY];
        for (let k = 1; k < seg.length; k++) seg[k].points[0] = seg[k - 1].points[seg[k - 1].points.length - 1].slice();
      }
    }

    /* そのチャンクの地面の高さ（本道） */
    groundY(chunks, x) {
      for (const c of chunks) {
        if (x < c.startX || x > c.endX) continue;
        for (const s of c.segments) { const y = yAt(s.points, x); if (y !== null) return y; }
      }
      return null;
    }

    /* ---------- 3. ウィンチの支点をたしかめる ---------- */
    /* 30度をこえる上り坂、または deep_mud の区間には、その前方上空に支点が1つ以上いる。なければ置く */
    validateWinchAnchors(chunks) {
      const needs = [];
      const scan = (c, segments, where) => {
        for (const s of segments) {
          if (s.surface === 'deep_mud') needs.push({ c, x0: s.points[0][0], x1: s.points[s.points.length - 1][0], why: 'deep_mud', where });
          for (let i = 0; i < s.points.length - 1; i++) {
            const [x1, y1] = s.points[i], [x2, y2] = s.points[i + 1];
            const deg = Math.atan2(y1 - y2, x2 - x1) * 180 / Math.PI; // y が下向きなので、上りは y1 > y2
            if (deg > WINCH.maxSlopeDeg) needs.push({ c, x0: x1, x1: x2, why: 'slope ' + deg.toFixed(1) + '°', where });
          }
        }
      };
      for (const c of chunks) { scan(c, c.segments, 'main'); for (const b of c.branches || []) scan(c, b.segments, b.branchId); }

      const all = () => chunks.flatMap((c) => c.gimmicks.filter((g) => g.type === 'winch_anchor'));
      // 車が止まりそうな所（区間の中を radius の8割ごと）から見て、前方上空に支点があるか
      const covers = (a, sp) => {
        const ahead = a.x - sp, gy = this.groundY(chunks, a.x), gs = this.groundY(chunks, sp) ?? a.y;
        return ahead >= WINCH.ahead[0] && ahead <= WINCH.ahead[1] && gy !== null && gy - a.y >= WINCH.above && Math.hypot(ahead, a.y - gs) <= a.radius;
      };
      const last = chunks[chunks.length - 1].endX, step = WINCH.radius * 0.8;
      for (const n of needs) {
        const stops = []; for (let x = n.x0; x < n.x1; x += step) stops.push(x); stops.push(n.x1);
        let addedHere = 0;
        for (const sp of stops) {
          if (all().some((a) => covers(a, sp))) continue;
          let x = Math.min(sp + 120, last), gy = this.groundY(chunks, x);
          if (gy === null) { x = sp; gy = this.groundY(chunks, x); }
          const ay = round(gy - 140), gs = this.groundY(chunks, sp) ?? ay, need = Math.ceil(Math.hypot(x - sp, ay - gs)) + 20;
          // 高いがけのように、ふつうの長さでは届かない所は、届く長さに広げる
          const a = { type: 'winch_anchor', x: round(x), y: ay, radius: Math.max(WINCH.radius, need), auto: true, reason: n.why };
          (chunks.find((c) => x >= c.startX && x <= c.endX) || n.c).gimmicks.push(a); addedHere++;
        }
        this.report.push({ ok: addedHere === 0, added: addedHere, ...this.brief(n) });
      }
      return needs.length;
    }
    brief(n) { return { chunk: n.c.id, where: n.where, from: n.x0, to: n.x1, why: n.why }; }

    /* 継ぎ目がないかの検査（テスト用） */
    checkSeams(chunks) {
      const errs = [];
      for (let i = 0; i < chunks.length; i++) {
        const c = chunks[i], seg = c.segments, f = seg[0].points[0], l = seg[seg.length - 1].points.slice(-1)[0];
        if (f[0] !== c.startX || f[1] !== c.startY) errs.push(c.id + ' の始まりがずれています');
        if (l[0] !== c.endX || l[1] !== c.endY) errs.push(c.id + ' の終わりがずれています');
        if (i > 0 && (c.startX !== chunks[i - 1].endX || c.startY !== chunks[i - 1].endY)) errs.push(c.id + ' が前のチャンクとつながっていません');
        for (const b of c.branches || []) {
          const bp = b.segments[0].points, be = b.segments[b.segments.length - 1].points.slice(-1)[0];
          if (Math.abs(bp[0][1] - this.groundY(chunks, bp[0][0])) > 1 || Math.abs(be[1] - this.groundY(chunks, be[0])) > 1) errs.push(b.branchId + ' の入口か出口が本道からはなれています');
        }
      }
      return errs;
    }

    /* ---------- まとめて作る ---------- */
    generate() {
      this.report = [];
      const chunks = this.buildSkeleton().map((c) => this.fill(c));
      this.stitch(chunks);
      this.validateWinchAnchors(chunks);
      const seamErrors = this.checkSeams(chunks);
      if (seamErrors.length) throw new Error(seamErrors.join(' / '));
      return {
        mapId: this.mapId, theme: this.theme, gravity: this.gravity,
        chunks: chunks.map((c) => {
          const o = { id: c.id, archetype: c.archetype, startX: c.startX, endX: c.endX, segments: c.segments };
          if (c.branches.length) o.branches = c.branches;
          o.gimmicks = c.gimmicks; o.interactables = c.interactables;
          return o;
        })
      };
    }
  }

  MapGenerator.SURFACES = SURFACES;
  MapGenerator.ORDER = ORDER;
  MapGenerator.WINCH = WINCH;
  if (typeof module !== 'undefined' && module.exports) module.exports = MapGenerator;
  else root.MapGenerator = MapGenerator;
})(typeof window !== 'undefined' ? window : globalThis);
