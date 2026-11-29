// CUTROAD — 자동 자막 꾸미기 (1.7.0, 사용자 확정 시안 '자동 자막 꾸미기')
// 받아쓴 줄마다 말투 · 낱말 · 목소리 크기 · 장면 밝기를 보고 자막 디자인(capstyle.js)을 골라요.
// 뜻을 알아듣는 게 아니라 규칙이에요 → 고른 까닭(auto.why)을 함께 남겨 사용자가 보고 바꿀 수 있게.
// 모두 화면(이 페이지) 안에서만 계산해요: 맥 · Windows 똑같이, 인터넷 없음.
// made by. Nevertheless_D
'use strict';

CR.AUTO_MOODS = [['auto', '알아서'], ['vlog', '브이로그'], ['fun', '예능'], ['info', '정보 · 강좌'], ['calm', '감성']];
CR.AUTO_MOOD_NOTE = { auto: '장면 밝기 · 말투를 보고 골라요', vlog: '파스텔 알약 · 말풍선', fun: '외곽선 · 노랑 예능 · 만화 효과', info: '흰 바 · 번호 단계 · 체크 카드', calm: '영화 자막 · 스르륵 · 엔딩' };
CR.AUTO_OPTS = [
  ['em', '중요한 낱말 강조', '진짜 · 완전 · 제일 · 숫자와 단위 (3만 원, 10분)'],
  ['loud', '목소리가 커지면 예능 자막', '감탄 · 큰 소리 → 노랑 예능 + 톡'],
  ['ask', '질문은 말풍선', '"이거 뭐예요?" 처럼 묻는 말'],
  ['info', '순서 · 준비물은 정보 카드', '먼저 · 다음으로 → 번호 단계, 준비물 → 체크 카드'],
  ['ends', '처음 인사는 큰 제목, 끝 인사는 엔딩', '영상 처음 10초 · 마지막 15초 안의 인사말'],
  ['light', '장면에 맞춰 잘 보이게', '어둡거나 밝은 장면은 글자가 묻히지 않는 디자인으로'],
];
CR.autoDefaultOpts = () => ({ em: true, loud: true, ask: true, info: true, ends: true, light: true });

// 분위기마다: base 기본 자막 · excl 감탄/큰 소리 · short 아주 짧은 감탄 · ask 질문 · hello 처음 인사 · bye 끝 인사 · emMax 한 줄 강조 수 (null = 이 분위기에선 쉬어요)
const MOODS = {
  auto: { base: ['basic', 'none'], excl: ['yellow', 'pop'], short: ['comic', 'pop'], ask: ['bubble', 'none'], step: true, list: true, hello: ['bigtitle', 'pop'], bye: ['ending', 'fade'], emMax: 1 },
  vlog: { base: ['pastel', 'fade'], excl: ['sticker', 'pop'], short: ['sticker', 'pop'], ask: ['pinkbubble', 'fade'], step: true, list: true, hello: ['bigtitle', 'fade'], bye: ['ending', 'fade'], emMax: 1 },
  fun: { base: ['outline', 'none'], excl: ['yellow', 'pop'], short: ['comic', 'pop'], ask: ['bubble', 'pop'], step: true, list: true, hello: ['bigtitle', 'pop'], bye: ['ending', 'fade'], emMax: 1 },
  info: { base: ['slash', 'none'], excl: null, short: null, ask: ['bubble', 'none'], step: true, list: true, hello: ['bigtitle', 'none'], bye: ['ending', 'fade'], emMax: 2 },
  calm: { base: ['cinema', 'fade'], excl: null, short: null, ask: null, step: false, list: false, hello: null, bye: ['ending', 'fade'], emMax: 1 },
};
CR.AUTO_BASE = { auto: 'basic', vlog: 'pastel', fun: 'outline', info: 'slash', calm: 'cinema' };
const FLASHY = new Set(['yellow', 'comic', 'sticker', 'bubble', 'pinkbubble']);
const ANIM_NAME = { pop: '톡', fade: '스르륵', rise: '올라오기', type: '타자' };

// ---------------------------------------------------------------- 말투 알아보기
const EXCL = /^(우와|와아*|대박|헐|헉|어머|세상에|미쳤|오오+|우와아*|아싸|wow|omg)(?=[\s!,.~]|$)/i;
const ASK_END = /(\?|까|니|나요|냐|래요|래|어때|어때요|뭐야|뭐예요|뭘까|어디야|어디예요|어디지|맞죠|맞지|죠\?|할까요|일까요)\s*[.~]*$/;
const STEP = [
  [/^(먼저|우선|첫째|첫 ?번째|처음으로)(?=[\s,]|$)/, 1], [/^(둘째|두 ?번째)(?=[\s,]|$)/, 2], [/^(셋째|세 ?번째)(?=[\s,]|$)/, 3],
  [/^(넷째|네 ?번째)(?=[\s,]|$)/, 4], [/^(다섯째|다섯 ?번째)(?=[\s,]|$)/, 5],
  [/^(다음으로|그다음|그 다음|그다음에|그 다음에|그러고 나서|그리고 나서|이어서)(?=[\s,]|$)/, '+'], [/^(마지막으로|끝으로)(?=[\s,]|$)/, '+'],
];
const LIST = /(준비물|챙겨|챙길|챙기|필요한 (것|거|물건)|가져가|가져와|가져갈)/;
const HELLO = /^(안녕하세요|안녕|반가워요|반갑습니다|여러분 안녕|hello|hi\b|こんにちは)/i;
const BYE = /(다음에 (또|봐|만나)|다음 영상|또 만나|안녕히|고마워요|고맙습니다|감사합니다|구독|bye|see you|またね)/i;
const EMW = /(진짜|완전|정말|제일|최고|엄청|너무|대박)/;
const NUMW = /\d[\d,.]*\s?(천|만|억)?\s?(원|분|시간|초|개|명|번|층|살|일|시|km|킬로|미터|kg|%|퍼센트|cm)/;

/** 받침 따라 '으로/로' */
function ro(word) {
  const ch = String(word).trim().slice(-1), c = ch.charCodeAt(0);
  if (c >= 0xac00 && c <= 0xd7a3) { const jong = (c - 0xac00) % 28; return jong === 0 || jong === 8 ? '로' : '으로'; }
  return '로';
}
/** 강조 낱말을 *별표*로 (이미 별표가 있으면 그대로, 줄 전체는 강조하지 않음) */
function addEmphasis(text, max) {
  if (/\*/.test(text) || max <= 0) return { text, words: [] };
  const words = [];
  let out = text;
  for (const re of [NUMW, EMW]) {
    if (words.length >= max) break;
    const m = out.match(re);
    if (!m) continue;
    const w = m[0].trim();
    if (!w || w.length >= CR.capPlain(out).trim().length) continue;
    const i = out.indexOf(w);
    out = out.slice(0, i) + '*' + w + '*' + out.slice(i + w.length);
    words.push(w);
  }
  return { text: out, words };
}

// ---------------------------------------------------------------- 소리 크기 · 장면 밝기
/** 타임라인 시간 → 그 순간의 클립과 원본 시간 */
function srcAt(t) {
  const L = CR.timing(CR.kept());
  for (let i = L.list.length - 1; i >= 0; i--) {
    if (t >= L.starts[i]) { const c = L.list[i]; return { c, m: CR.media(c.mediaId), src: c.in + (t - L.starts[i]) * (c.speed || 1) }; }
  }
  return null;
}
/** 줄마다 말소리 크기: 그 구간 파형에서 큰 쪽 30% 의 평균 (조용한 틈은 빼고) */
CR.autoLevel = function (start, end) {
  const vals = [];
  for (let t = start; t < end; t += 0.05) {
    const s = srcAt(t);
    if (!s || !s.m || s.c.muted || s.c.volume === 0) continue;
    const w = CR.cache.waves[s.m.path];
    if (!w || !w.peaks || !w.peaks.length) continue;
    const k = Math.floor(s.src * (w.perSec || 50));
    if (k >= 0 && k < w.peaks.length) vals.push(Math.abs(w.peaks[k]));
  }
  if (!vals.length) return null;
  vals.sort((a, b) => b - a);
  const top = vals.slice(0, Math.max(1, Math.round(vals.length * 0.3)));
  return top.reduce((a, b) => a + b, 0) / top.length;
};
const lumCache = new Map();
function frameLum(url) {
  if (lumCache.has(url)) return lumCache.get(url);
  const p = new Promise((res) => {
    const img = new Image();
    img.onload = () => {
      try {
        const cv = document.createElement('canvas'); cv.width = 32; cv.height = 18;
        const ctx = cv.getContext('2d'); ctx.drawImage(img, 0, 0, 32, 18);
        const d = ctx.getImageData(0, 9, 32, 9).data; // 자막이 놓이는 아래 절반
        let s = 0;
        for (let i = 0; i < d.length; i += 4) s += (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
        res(s / (d.length / 4));
      } catch (e) { res(null); }
    };
    img.onerror = () => res(null);
    img.src = url;
  });
  lumCache.set(url, p);
  return p;
}
/** 그 순간 화면 아래쪽 밝기 (0 어두움 ~ 1 밝음, 모르면 null) — 타임라인 썸네일로 봐요 */
CR.autoLum = async function (t) {
  const s = srcAt(t);
  if (!s || !s.m) return null;
  const th = CR.cache.thumbs[s.m.path];
  if (!th || !th.frames || !th.frames.length) return null;
  const idx = th.interval ? CR.clamp(Math.floor(s.src / th.interval), 0, th.frames.length - 1) : 0;
  return th.frames[idx] ? frameLum(th.frames[idx]) : null;
};

// ---------------------------------------------------------------- 고르기
/**
 * items: [{ raw, start, end, level, lum, text? }] (시간순) → 같은 순서로 { text, design, anim, label, pos, why }
 * total: 영상 길이 · mood · opts(CR.AUTO_OPTS 켜짐)
 */
CR.autoPick = function (items, mood, opts, total) {
  const M = MOODS[mood] || MOODS.auto;
  const lv = items.map((x) => x.level).filter((v) => v != null).sort((a, b) => a - b);
  const median = lv.length ? lv[Math.floor(lv.length / 2)] : null;
  let stepN = 0, stepT = -1e9, flashyRun = 0;
  return items.map((x) => {
    const plain = CR.capPlain(x.raw).trim();
    const bare = plain.replace(/[\s.!?~,]/g, '');
    const why = [];
    let pick = null, label = '';
    const loud = opts.loud && median != null && x.level != null && lv.length >= 4 && x.level > median * 1.45;
    const em0 = plain.match(EXCL);
    const isExcl = opts.loud && (loud || !!em0 || /!\s*$/.test(plain));
    // 처음 인사 · 끝 인사
    if (opts.ends && M.hello && x.start < 10 && HELLO.test(plain)) { pick = M.hello; why.push('영상 처음 인사라'); }
    else if (opts.ends && M.bye && total > 20 && x.start > total - 15 && BYE.test(plain)) { pick = M.bye; why.push('마지막 인사라'); }
    // 순서 · 준비물
    if (!pick && opts.info && M.step) {
      for (const [re, n] of STEP) {
        if (!re.test(plain)) continue;
        if (x.start - stepT > 90) stepN = 0;
        stepN = n === '+' ? stepN + 1 : n;
        stepT = x.start;
        pick = ['step', 'none']; label = String(stepN);
        why.push('순서를 말해서 (' + stepN + '번)');
        break;
      }
    }
    if (!pick && opts.info && M.list && LIST.test(plain)) { pick = ['check', 'none']; why.push('준비물 · 목록을 말해서'); }
    // 감탄 · 질문
    if (!pick && isExcl && M.short && bare.length <= 3) { pick = M.short; why.push(loud ? '목소리가 크고 짧은 감탄이라' : '짧은 감탄이라'); }
    if (!pick && isExcl && M.excl) {
      pick = M.excl;
      if (loud) why.push('목소리가 평소보다 크고' + (em0 ? ' \'' + em0[1] + '\'' + ro(em0[1]) + ' 시작해서' : '서'));
      else if (em0) why.push('\'' + em0[1] + '\'' + ro(em0[1]) + ' 시작해서');
      else why.push('느낌표로 끝나서');
    }
    if (!pick && opts.ask && M.ask && ASK_END.test(plain)) { pick = M.ask; why.push('묻는 말이라'); }
    // 튀는 자막이 연달아 세 번 넘게 나오지 않게
    if (pick && FLASHY.has(pick[0])) {
      if (flashyRun >= 3) { why.length = 0; why.push('튀는 자막이 연달아 나와서 한 번 쉬어'); pick = null; } else flashyRun++;
    } else flashyRun = 0;
    // 기본 자막 (알아서: 장면 밝기 따라)
    let lightNote = '';
    if (!pick) {
      pick = M.base;
      if (mood === 'auto' && x.lum != null) {
        if (x.lum > 0.55) { pick = ['slash', 'none']; lightNote = '장면이 밝아서'; }
        else if (x.lum < 0.12 && opts.light) { pick = ['neon', 'none']; lightNote = '장면이 많이 어두워서'; }
      }
      if (!why.length) why.push(lightNote || '보통 말이라');
    }
    let [design, anim] = pick;
    // 잘 보이게: 밝은 장면에서 상자 없는 하얀 글자는 기본 상자로
    if (opts.light && x.lum != null && x.lum > 0.72 && (design === 'cinema' || design === 'ending' || design === 'glass')) {
      design = 'basic'; why.push('장면이 밝아 글자가 묻힐까 봐');
    }
    const E = opts.em ? addEmphasis(x.raw, M.emMax) : { text: x.raw, words: [] };
    const d = CR.capDesign(design);
    let s = why.join(', ') + ' ' + d.name + (anim !== 'none' ? ' + ' + ANIM_NAME[anim] + ro(ANIM_NAME[anim]) : ro(d.name)) + ' 했어요.';
    if (E.words.length) s += ' ' + E.words.map((w) => '\'' + w + '\'').join(' · ') + ' 낱말은 강조했어요.';
    return { text: E.text, design, anim, label, pos: d.pos || 'bottom', why: s };
  });
};

/** 받아쓴 줄들 → 꾸민 자막 (소리 크기 · 장면 밝기 재기 포함) */
CR.autoBuild = async function (lines, mood, opts) {
  const total = CR.timing(CR.kept()).total;
  const items = [];
  for (const l of lines) {
    if (!String(l.text || '').trim()) continue;
    const mid = (l.start + l.end) / 2;
    items.push({ raw: l.text.trim(), start: l.start, end: l.end, level: CR.autoLevel(l.start, l.end), lum: opts.light || mood === 'auto' ? await CR.autoLum(mid) : null });
  }
  const picks = CR.autoPick(items, mood, opts, total);
  return items.map((x, i) => {
    const p = picks[i];
    return { id: 't' + CR.uid(), kind: 'caption', text: p.text, start: x.start, end: x.end, design: p.design, box: p.design !== 'cinema', color: 0, anim: p.anim,
      label: p.label, pos: p.pos, size: 'm', auto: { mood, why: p.why, raw: x.raw, styled: p.text, level: x.level, lum: x.lum } };
  });
};

/** 분위기 전체 바꾸기: 글자는 그대로, 직접 고친(touched) 자막은 건드리지 않고 디자인만 다시 */
CR.autoRestyle = function (mood) {
  const st = CR.P.autoCap || { mood: 'auto', opts: CR.autoDefaultOpts() };
  const list = CR.P.texts.filter((x) => x.kind === 'caption' && x.auto && !x.auto.touched).sort((a, b) => a.start - b.start);
  if (!list.length) return 0;
  const items = list.map((x) => ({ raw: x.text === x.auto.styled ? x.auto.raw : x.text, start: x.start, end: x.end, level: x.auto.level, lum: x.auto.lum }));
  const total = CR.timing(CR.kept()).total;
  const picks = CR.autoPick(items, mood, st.opts, total);
  CR.edit('자막 분위기 바꾸기', () => {
    list.forEach((x, i) => {
      const p = picks[i], keepText = x.text !== x.auto.styled;
      if (!keepText) x.text = p.text;
      Object.assign(x, { design: p.design, box: p.design !== 'cinema', color: 0, anim: p.anim, label: p.label, pos: p.pos });
      x.auto = Object.assign({}, x.auto, { mood, why: p.why, styled: x.text });
    });
    CR.P.autoCap = { mood, opts: st.opts };
  });
  return list.length;
};

/** 만든 자막을 디자인 종류별로 세기 (요약 알림) */
CR.autoSummary = function (texts) {
  const g = { '기본': 0, '예능': 0, '말풍선': 0, '번호 · 체크': 0, '제목 · 엔딩': 0 };
  texts.forEach((x) => {
    const d = x.design;
    if (d === 'bubble' || d === 'pinkbubble') g['말풍선']++;
    else if (d === 'step' || d === 'check') g['번호 · 체크']++;
    else if (d === 'bigtitle' || d === 'ending') g['제목 · 엔딩']++;
    else if (FLASHY.has(d)) g['예능']++;
    else g['기본']++;
  });
  return Object.entries(g).filter(([, n]) => n).map(([k, n]) => k + ' ' + n).join(' · ');
};
