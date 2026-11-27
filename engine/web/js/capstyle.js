// CUTROAD — 자막 디자인 30가지 (1.6.0, 사용자 확정 시안)
// 자막 · 제목 그림은 **여기 한 곳에서만** 그려요(canvas). 미리보기도, 맥/Windows 내보내기도 이 그림(PNG)을 그대로 써요.
// 내보낼 때는 글자마다 PNG + 화면 안 위치(비율) + 나타나기를 보내고, Render.swift · render.go 는 그 그림을 얹기만 해요.
// 나타나기 계산(CR.textAnim)은 Render.swift TextAnim · text.go textAnim 과 같은 식이어야 해요.
// made by. Nevertheless_D
'use strict';

CR.CAP_FONTS = { plex: "'IBM Plex Sans KR'", bhs: "'Black Han Sans'", jua: "'Jua'" };
CR.CAP_CATS = [['bar', '자막바'], ['fun', '예능'], ['title', '제목'], ['mine', '내 디자인']];
// 색 바꾸기: 0 = 디자인 원래 색, 1~4 = 파랑 · 초록 · 분홍 · 흑백 (a = 진한 색, b = 밝은 색)
CR.CAP_COLORS = [null, { a: '#2F6BFF', b: '#9AD8FF', name: '파랑' }, { a: '#1E9E5A', b: '#C6F28A', name: '초록' },
  { a: '#E8336B', b: '#FFC2D6', name: '분홍' }, { a: '#2A2D35', b: '#FFFFFF', name: '흑백' }];
CR.CAP_ANIMS = [['none', '없음'], ['pop', '톡'], ['fade', '스르륵'], ['rise', '올라오기'], ['type', '타자']];

// ---------------------------------------------------------------- 색 도우미
const capRGB = (c) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const capHex = (r) => '#' + r.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const capMix = (a, b, t) => { const x = capRGB(a), y = capRGB(b); return capHex(x.map((v, i) => v + (y[i] - v) * t)); };
const capTint = (c, t) => capMix(c, '#FFFFFF', t);
const capShade = (c, t) => capMix(c, '#000000', t);
const capAlpha = (c, a) => { const r = capRGB(c); return 'rgba(' + r[0] + ',' + r[1] + ',' + r[2] + ',' + a + ')'; };
const capLum = (c) => { const r = capRGB(c).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r[0] + 0.7152 * r[1] + 0.0722 * r[2]; };
const capOn = (c) => (capLum(c) > 0.33 ? '#15161A' : '#FFFFFF');

function capRR(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function capShadow(ctx, x, y, blur, color) { ctx.shadowOffsetX = x; ctx.shadowOffsetY = y; ctx.shadowBlur = blur; ctx.shadowColor = color; }
function capNoShadow(ctx) { ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0; ctx.shadowBlur = 0; ctx.shadowColor = 'rgba(0,0,0,0)'; }
/** 글자 사이를 띄워 쓰기 (canvas letterSpacing 은 맥에서 안 될 수 있어서 직접) */
function capSpaced(ctx, s, x, y, sp, align) {
  const chars = Array.from(s);
  const w = chars.reduce((t, ch) => t + ctx.measureText(ch).width, 0) + sp * Math.max(0, chars.length - 1);
  let cx = align === 'center' ? x - w / 2 : x;
  const old = ctx.textAlign; ctx.textAlign = 'left';
  chars.forEach((ch) => { ctx.fillText(ch, cx, y); cx += ctx.measureText(ch).width + sp; });
  ctx.textAlign = old;
  return w;
}
function capSpacedW(ctx, s, sp) { const chars = Array.from(s); return chars.reduce((t, ch) => t + ctx.measureText(ch).width, 0) + sp * Math.max(0, chars.length - 1); }

// ---------------------------------------------------------------- 글자 나누기 (*별표* = 강조)
/** '*'로 감싼 부분 = 강조. 화면 · SRT · 타임라인에는 별표 없이 */
CR.capPlain = (s) => String(s || '').replace(/\*/g, '');
CR.capParse = function (text) {
  let em = false;
  return String(text || '').replace(/\r\n/g, '\n').replace(/\s+$/, '').split('\n').map((para) => {
    const out = [];
    para.split(/(\*)/).forEach((p) => {
      if (p === '*') { em = !em; return; }
      if (!p) return;
      // 낱말과 띄어쓰기를 따로 (줄 나누기 단위)
      p.split(/( +)/).forEach((w) => { if (w) out.push({ t: w, em, sp: /^ +$/.test(w) }); });
    });
    return out;
  });
};
/** 낱말 단위 줄 나누기, 한 낱말이 너무 길면 글자 단위 (최대 6줄) */
CR.capWrap = function (ctx, paras, maxW) {
  const lines = [];
  const width = (ps) => ps.reduce((t, p) => t + p.w, 0);
  paras.forEach((ps) => {
    let cur = [];
    const push = () => { while (cur.length && cur[cur.length - 1].sp) cur.pop(); lines.push(cur); cur = []; };
    ps.forEach((p0) => {
      const p = Object.assign({}, p0, { w: ctx.measureText(p0.t).width });
      if (p.sp && !cur.length) return;
      if (width(cur) + p.w <= maxW || (!cur.length && p.w <= maxW)) { cur.push(p); return; }
      if (p.sp) { push(); return; }
      if (cur.length) push();
      let rest = Array.from(p.t);
      while (rest.length) {
        let k = rest.length;
        while (k > 1 && ctx.measureText(rest.slice(0, k).join('')).width > maxW) k--;
        const piece = rest.slice(0, k).join('');
        rest = rest.slice(k);
        const q = { t: piece, em: p.em, sp: false, w: ctx.measureText(piece).width };
        if (rest.length) { lines.push([q]); } else cur.push(q);
      }
    });
    push();
  });
  return lines.filter((l, i) => l.length || i === 0).slice(0, 6);
};

// ---------------------------------------------------------------- 30가지 디자인
// f 글꼴 · w 굵기 · k 크기 배율 · pad [왼, 위, 오른, 아래](글자 크기 배) · m 바깥 여백(빛 · 그림자 · 꼬리표) · align 왼쪽 정렬
// c 원래 색 {a 진한, b 밝은} · label 꼬리표 칸 이름(없으면 안 씀) · paint(ctx, g) 그리기
// g = { fs, box{x,y,w,h}, lines, tw, th, lineH, pal, label, text(opts) }
const D = [];
const def = (o) => { D.push(Object.assign({ f: 'plex', w: 700, k: 1, pad: [0.5, 0.28, 0.5, 0.28], m: 0, lh: 1.28, align: 'center', anim: 'none' }, o)); };

// 1 기본 상자 — 예전 '어두운 배경 상자'
def({ id: 'basic', name: '기본 상자', cat: 'bar', c: { a: '#000000', b: '#FFD84D' }, m: 0.05,
  paint(ctx, g) { const b = g.box; ctx.fillStyle = capAlpha(g.pal.a, 0.62); capRR(ctx, b.x, b.y, b.w, b.h, g.fs * 0.28); ctx.fill(); g.text({ fg: '#FFFFFF', em: g.pal.b }); } });
// 2 흰 바 사선
def({ id: 'slash', name: '흰 바 사선', cat: 'bar', c: { a: '#FF5A1F', b: '#FFD84D' }, pad: [1.75, 0.32, 0.75, 0.32], m: [0.1, 0.1, 0.1, 0.3],
  paint(ctx, g) {
    const b = g.box, fs = g.fs, sw = fs * 1.35;
    capShadow(ctx, 0, fs * 0.18, 0, 'rgba(0,0,0,.35)'); ctx.fillStyle = '#FFFFFF'; capRR(ctx, b.x, b.y, b.w, b.h, fs * 0.2); ctx.fill(); capNoShadow(ctx);
    ctx.save(); capRR(ctx, b.x, b.y, b.w, b.h, fs * 0.2); ctx.clip();
    const poly = (x0t, x1t, x0b, x1b, col) => { ctx.beginPath(); ctx.moveTo(b.x + x0t, b.y); ctx.lineTo(b.x + x1t, b.y); ctx.lineTo(b.x + x1b, b.y + b.h); ctx.lineTo(b.x + x0b, b.y + b.h); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); };
    poly(0, sw * 0.82, 0, sw * 0.5, '#22252E'); poly(sw * 0.82, sw * 1.05, sw * 0.5, sw * 0.73, g.pal.a);
    ctx.restore();
    ctx.lineWidth = fs * 0.09; ctx.strokeStyle = '#15161A'; capRR(ctx, b.x, b.y, b.w, b.h, fs * 0.2); ctx.stroke();
    g.text({ fg: '#15161A', em: g.pal.a });
  } });
// 3 꼬리표 바
def({ id: 'tagbar', name: '꼬리표 바', cat: 'bar', label: '꼬리표', c: { a: '#E58A3A', b: '#FFD84D' }, pad: [0.95, 0.5, 0.95, 0.42],
  m: (g) => [0.9, g.label ? 1.0 : 0.9, 0.9, 0.9],
  paint(ctx, g) {
    const b = g.box, fs = g.fs, a = g.pal.a;
    const gr = ctx.createLinearGradient(b.x, 0, b.x + b.w, 0);
    gr.addColorStop(0, capShade(a, 0.22)); gr.addColorStop(0.5, capShade(a, 0.5)); gr.addColorStop(1, capShade(a, 0.22));
    capShadow(ctx, 0, 0, fs * 0.8, capAlpha(a, 0.6)); ctx.fillStyle = gr; capRR(ctx, b.x, b.y, b.w, b.h, fs * 0.32); ctx.fill(); capNoShadow(ctx);
    ctx.lineWidth = fs * 0.06; ctx.strokeStyle = a; capRR(ctx, b.x, b.y, b.w, b.h, fs * 0.32); ctx.stroke();
    g.text({ fg: '#FFFFFF', em: g.pal.b, under: g.pal.b });
    if (g.label) {
      const lf = fs * 0.56; ctx.font = '700 ' + lf + 'px ' + CR.CAP_FONTS.plex;
      const lw = ctx.measureText(g.label).width + lf * 1.3, lh = lf * 1.5, lx = b.x + fs * 0.5, ly = b.y - lh * 0.55;
      ctx.fillStyle = capTint(a, 0.8); capRR(ctx, lx, ly, lw, lh, lf * 0.45); ctx.fill();
      ctx.fillStyle = capShade(a, 0.32); ctx.textAlign = 'left'; ctx.fillText(g.label, lx + lf * 0.65, ly + lh / 2 + lf * 0.04);
    }
  } });
// 4 노란 알약 (점무늬)
def({ id: 'pill', name: '노란 알약', cat: 'bar', f: 'bhs', w: 400, k: 1.05, c: { a: '#FFD43B', b: '#8B5CF6' }, pad: [1.4, 0.38, 1.4, 0.38], m: [0.4, 0.4, 0.4, 0.7],
  paint(ctx, g) {
    const b = g.box, fs = g.fs, r = b.h / 2, ring = fs * 0.13;
    capShadow(ctx, 0, fs * 0.25, fs * 0.5, 'rgba(0,0,0,.4)'); ctx.fillStyle = g.pal.b; capRR(ctx, b.x - ring * 2, b.y - ring * 2, b.w + ring * 4, b.h + ring * 4, r + ring * 2); ctx.fill(); capNoShadow(ctx);
    ctx.fillStyle = '#1B1530'; capRR(ctx, b.x - ring, b.y - ring, b.w + ring * 2, b.h + ring * 2, r + ring); ctx.fill();
    ctx.fillStyle = g.pal.a; capRR(ctx, b.x, b.y, b.w, b.h, r); ctx.fill();
    ctx.save(); capRR(ctx, b.x, b.y, b.w, b.h, r); ctx.clip();
    const dw = fs * 3.6, sp = fs * 0.3, x0 = b.x + b.w - dw, dot = capShade(g.pal.a, 0.72);
    for (let yy = b.y + sp / 2; yy < b.y + b.h; yy += sp) for (let xx = x0 + sp / 2; xx < b.x + b.w; xx += sp) {
      ctx.globalAlpha = Math.max(0, Math.min(1, (xx - x0) / dw)); ctx.fillStyle = dot; ctx.beginPath(); ctx.arc(xx, yy, fs * 0.075, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.restore();
    g.text({ fg: capOn(g.pal.a) === '#FFFFFF' ? '#FFFFFF' : '#1B1530', em: capLum(g.pal.a) > 0.33 ? capShade(g.pal.b, 0.85) : '#FFE14D' });
  } });
// 5 네온
def({ id: 'neon', name: '네온', cat: 'bar', c: { a: '#5EEBFF', b: '#FF7AD9' }, pad: [0.9, 0.42, 0.9, 0.42], m: 0.9,
  paint(ctx, g) {
    const b = g.box, fs = g.fs;
    ctx.fillStyle = 'rgba(10,12,30,.72)'; capRR(ctx, b.x, b.y, b.w, b.h, fs * 0.45); ctx.fill();
    capShadow(ctx, 0, 0, fs * 0.6, g.pal.a); ctx.lineWidth = fs * 0.09; ctx.strokeStyle = g.pal.a; capRR(ctx, b.x, b.y, b.w, b.h, fs * 0.45); ctx.stroke(); ctx.stroke(); capNoShadow(ctx);
    g.text({ fg: '#FFFFFF', em: g.pal.b, glow: [fs * 0.45, g.pal.a] });
  } });
// 6 뉴스 하단 (왼쪽 아래, 꼬리표)
def({ id: 'news', name: '뉴스 하단', cat: 'bar', align: 'left', label: '꼬리표', c: { a: '#FF5A1F', b: '#FFD84D' }, pad: [0.75, 0.32, 0.75, 0.32],
  m: (g) => [0, g.label ? 1.0 : 0.05, 0.05, 0.25],
  paint(ctx, g) {
    const b = g.box, fs = g.fs;
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.fillStyle = '#15161A'; ctx.fillRect(b.x, b.y + b.h, b.w, fs * 0.14);
    g.text({ fg: '#15161A', em: g.pal.a });
    if (g.label) {
      const lf = fs * 0.62; ctx.font = '700 ' + lf + 'px ' + CR.CAP_FONTS.plex;
      const lw = ctx.measureText(g.label).width + lf * 0.9, lh = lf * 1.55;
      ctx.fillStyle = g.pal.a; ctx.fillRect(b.x, b.y - lh, lw, lh);
      ctx.fillStyle = capOn(g.pal.a); ctx.textAlign = 'left'; ctx.fillText(g.label, b.x + lf * 0.45, b.y - lh / 2 + lf * 0.04);
    }
  } });
// 7 말풍선 (꼬리 왼쪽)
def({ id: 'bubble', name: '말풍선', cat: 'bar', f: 'jua', w: 400, k: 1.05, c: { a: '#FF5A1F', b: '#FFFFFF' }, pad: [0.9, 0.42, 0.9, 0.42], m: [0.5, 0.4, 0.5, 0.9],
  paint(ctx, g) {
    const b = g.box, fs = g.fs, bg = g.pal.b === '#FFFFFF' || capLum(g.pal.b) > 0.6 ? '#FFFFFF' : g.pal.b;
    capShadow(ctx, 0, fs * 0.2, fs * 0.6, 'rgba(0,0,0,.3)'); ctx.fillStyle = bg; capRR(ctx, b.x, b.y, b.w, b.h, fs * 0.9); ctx.fill();
    ctx.beginPath(); ctx.moveTo(b.x + fs * 0.9, b.y + b.h - 2); ctx.lineTo(b.x + fs * 1.0, b.y + b.h + fs * 0.45); ctx.lineTo(b.x + fs * 1.7, b.y + b.h - 2); ctx.closePath(); ctx.fill(); capNoShadow(ctx);
    g.text({ fg: '#222222', em: g.pal.a });
  } });
// 8 예능 외곽선
def({ id: 'outline', name: '예능 외곽선', cat: 'fun', f: 'bhs', w: 400, k: 1.25, c: { a: '#121214', b: '#FFE14D' }, pad: [0.35, 0.22, 0.35, 0.22], m: 0.3,
  paint(ctx, g) { g.text({ fg: '#FFFFFF', em: g.pal.b, stroke: [g.fs * 0.44, capLum(g.pal.a) > 0.5 ? '#121214' : capShade(g.pal.a, 0.6)] }); } });
// 9 노랑 예능
def({ id: 'yellow', name: '노랑 예능', cat: 'fun', f: 'bhs', w: 400, k: 1.25, c: { a: '#FFE14D', b: '#FF7AB6' }, pad: [0.35, 0.22, 0.35, 0.22], m: [0.3, 0.3, 0.5, 0.5],
  paint(ctx, g) { g.text({ fg: g.pal.a, em: g.pal.b, stroke: [g.fs * 0.44, '#121214'], hard: [[g.fs * 0.16, g.fs * 0.16, '#121214']] }); } });
// 10 파스텔 알약
def({ id: 'pastel', name: '파스텔 알약', cat: 'fun', f: 'jua', w: 400, k: 1.05, c: { a: '#3FBF8F', b: '#FF4F8B' }, pad: [1.2, 0.35, 1.2, 0.35], m: [0.1, 0.1, 0.1, 0.3],
  paint(ctx, g) {
    const b = g.box, fs = g.fs;
    ctx.fillStyle = capTint(g.pal.a, 0.4); capRR(ctx, b.x, b.y + fs * 0.15, b.w, b.h, b.h / 2); ctx.fill();
    ctx.fillStyle = capTint(g.pal.a, 0.75); capRR(ctx, b.x, b.y, b.w, b.h, b.h / 2); ctx.fill();
    g.text({ fg: capShade(g.pal.a, 0.42), em: g.pal.b === '#FFFFFF' ? '#E8336B' : capShade(g.pal.b, 0.9) });
  } });
// 11 메모 테이프 (살짝 기울임)
def({ id: 'memo', name: '메모 테이프', cat: 'fun', f: 'jua', w: 400, c: { a: '#FFBE6E', b: '#E8336B' }, pad: [1.0, 0.55, 1.0, 0.42], m: 0.8, rot: -2,
  paint(ctx, g) {
    const b = g.box, fs = g.fs;
    capShadow(ctx, 0, fs * 0.22, fs * 0.55, 'rgba(0,0,0,.3)'); ctx.fillStyle = '#FFF8E1'; ctx.fillRect(b.x, b.y, b.w, b.h); capNoShadow(ctx);
    ctx.save(); ctx.translate(b.x + b.w / 2, b.y + fs * 0.05); ctx.rotate(3 * Math.PI / 180);
    ctx.fillStyle = capAlpha(g.pal.a, 0.75); ctx.fillRect(-fs * 1.4, -fs * 0.42, fs * 2.8, fs * 0.84); ctx.restore();
    g.text({ fg: '#3A2A12', em: g.pal.b === '#FFFFFF' ? '#E8336B' : capShade(g.pal.b, 0.9) });
  } });
// 12 영화 자막 — 예전 '상자 없음' 글자
def({ id: 'cinema', name: '영화 자막', cat: 'title', w: 600, k: 0.95, c: { a: '#FFD84D', b: '#FFFFFF' }, pad: [0.3, 0.2, 0.3, 0.2], m: 0.4,
  paint(ctx, g) { g.text({ fg: '#FFFFFF', em: g.pal.a === '#2A2D35' ? '#FFFFFF' : g.pal.a, shadow: [0, g.fs * 0.05, g.fs * 0.3, 'rgba(0,0,0,.95)'] }); } });
// 13 큰 제목 (위에 작은 머리글)
def({ id: 'bigtitle', name: '큰 제목', cat: 'title', f: 'bhs', w: 400, k: 1.3, lh: 1.15, label: '머리글', c: { a: '#FF5A1F', b: '#FFD9A0' }, pad: [0.3, 0.2, 0.3, 0.2],
  m: (g) => [0.3, g.label ? 0.75 : 0.3, 0.4, 0.4],
  paint(ctx, g) {
    const fs = g.fs;
    g.text({ fg: '#FFFFFF', em: g.pal.b, hard: [[fs * 0.1, fs * 0.1, g.pal.a]] });
    if (g.label) { const lf = fs * 0.32; ctx.font = '700 ' + lf + 'px ' + CR.CAP_FONTS.plex; ctx.fillStyle = g.pal.b; capSpaced(ctx, g.label, g.box.x + g.box.w / 2, g.box.y - lf * 0.7, lf * 0.3, 'center'); }
  } });
// 14 반짝 강조 (모서리 반짝 선)
def({ id: 'burst', name: '반짝 강조', cat: 'title', k: 1.1, c: { a: '#8B5CF6', b: '#FFC21A' }, pad: [1.2, 0.55, 1.2, 0.55], m: 1.4,
  paint(ctx, g) {
    const b = g.box, fs = g.fs;
    ctx.fillStyle = '#15161A'; capRR(ctx, b.x, b.y + fs * 0.22, b.w, b.h, fs * 0.5); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; capRR(ctx, b.x, b.y, b.w, b.h, fs * 0.5); ctx.fill();
    ctx.lineWidth = fs * 0.14; ctx.strokeStyle = '#15161A'; capRR(ctx, b.x, b.y, b.w, b.h, fs * 0.5); ctx.stroke();
    const bar = (x, y, l, ang, col) => { ctx.save(); ctx.translate(x, y); ctx.rotate(ang * Math.PI / 180); ctx.fillStyle = col; capRR(ctx, -l / 2, -fs * 0.11, l, fs * 0.22, fs * 0.11); ctx.fill(); ctx.restore(); };
    const y1 = capLum(g.pal.b) > 0.85 ? '#FFC21A' : g.pal.b;
    bar(b.x - fs * 0.25, b.y - fs * 0.75, fs * 0.6, 70, y1); bar(b.x - fs * 0.75, b.y - fs * 0.15, fs * 0.6, 25, y1); bar(b.x + fs * 0.35, b.y - fs * 0.85, fs * 0.5, 115, y1);
    bar(b.x + b.w + fs * 0.3, b.y + b.h + fs * 0.6, fs * 0.6, 70, g.pal.a); bar(b.x + b.w + fs * 0.75, b.y + b.h + fs * 0.05, fs * 0.6, 25, g.pal.a);
    g.text({ fg: '#15161A', em: g.pal.a });
  } });
// 15 보라 띠 제목 (위쪽)
def({ id: 'gradband', name: '보라 띠 제목', cat: 'title', pos: 'top', c: { a: '#7C5CFF', b: '#FF5EA8' }, pad: [1.25, 0.4, 1.25, 0.4], m: [0.8, 0.5, 0.8, 1.0],
  paint(ctx, g) {
    const b = g.box, fs = g.fs, gr = ctx.createLinearGradient(b.x, 0, b.x + b.w, 0);
    gr.addColorStop(0, g.pal.a); gr.addColorStop(1, g.pal.b === '#FFFFFF' ? capTint(g.pal.a, 0.35) : g.pal.b);
    capShadow(ctx, 0, fs * 0.3, fs * 0.8, capAlpha(g.pal.a, 0.45)); ctx.fillStyle = gr; capRR(ctx, b.x, b.y, b.w, b.h, b.h / 2); ctx.fill(); capNoShadow(ctx);
    g.text({ fg: '#FFFFFF', em: '#FFE14D' });
  } });
// 16 검정 띠 (화면 끝까지)
def({ id: 'band', name: '검정 띠', cat: 'bar', w: 600, full: true, c: { a: '#000000', b: '#FFD84D' }, pad: [0.6, 0.65, 0.6, 0.65],
  paint(ctx, g) { const b = g.box; ctx.fillStyle = capAlpha(capShade(g.pal.a, 0.35), 0.82); ctx.fillRect(b.x, b.y, b.w, b.h); g.text({ fg: '#FFFFFF', em: g.pal.b }); } });
// 17 인터뷰 이름표 (왼쪽, 이름)
def({ id: 'interview', name: '인터뷰 이름표', cat: 'bar', align: 'left', label: '이름', c: { a: '#FF5A1F', b: '#FFD84D' }, pad: [0.75, 0.1, 0.3, 0.1],
  m: (g) => [0.1, g.label ? 1.0 : 0.3, 0.4, 0.4],
  paint(ctx, g) {
    const b = g.box, fs = g.fs, top = g.label ? b.y - fs * 0.85 : b.y;
    ctx.fillStyle = g.pal.a; capRR(ctx, b.x, top, fs * 0.2, b.y + b.h - top, fs * 0.1); ctx.fill();
    const sh = [0, fs * 0.05, fs * 0.25, 'rgba(0,0,0,.9)'];
    g.text({ fg: '#FFFFFF', em: g.pal.b, shadow: sh });
    if (g.label) { const lf = fs * 0.68; ctx.font = '700 ' + lf + 'px ' + CR.CAP_FONTS.plex; capShadow(ctx, sh[0], sh[1], sh[2], sh[3]); ctx.fillStyle = capTint(g.pal.a, 0.75); ctx.textAlign = 'left'; ctx.fillText(g.label, b.x + fs * 0.75, b.y - fs * 0.42); capNoShadow(ctx); }
  } });
// 18 반투명 유리
def({ id: 'glass', name: '반투명 유리', cat: 'bar', w: 600, c: { a: '#FFFFFF', b: '#FFE14D' }, pad: [1.0, 0.45, 1.0, 0.45], m: [0.5, 0.4, 0.5, 0.8],
  paint(ctx, g) {
    const b = g.box, fs = g.fs;
    capShadow(ctx, 0, fs * 0.3, fs * 0.8, 'rgba(0,0,0,.25)'); ctx.fillStyle = 'rgba(30,32,40,.28)'; capRR(ctx, b.x, b.y, b.w, b.h, fs * 0.7); ctx.fill(); capNoShadow(ctx);
    ctx.fillStyle = capAlpha(g.pal.a, 0.2); capRR(ctx, b.x, b.y, b.w, b.h, fs * 0.7); ctx.fill();
    ctx.lineWidth = fs * 0.05; ctx.strokeStyle = 'rgba(255,255,255,.5)'; capRR(ctx, b.x, b.y, b.w, b.h, fs * 0.7); ctx.stroke();
    g.text({ fg: '#FFFFFF', em: g.pal.a === '#FFFFFF' ? g.pal.b : capTint(g.pal.a, 0.5), shadow: [0, fs * 0.04, fs * 0.2, 'rgba(0,0,0,.5)'] });
  } });
// 19 타자 입력 (나타나기 '타자'와 짝)
def({ id: 'terminal', name: '타자 입력', cat: 'bar', w: 600, anim: 'type', c: { a: '#7CF29A', b: '#FFE14D' }, pad: [1.55, 0.42, 1.25, 0.42], m: [0.2, 0.2, 0.2, 0.6],
  paint(ctx, g) {
    const b = g.box, fs = g.fs;
    capShadow(ctx, 0, fs * 0.22, fs * 0.6, 'rgba(0,0,0,.35)'); ctx.fillStyle = '#15161A'; capRR(ctx, b.x, b.y, b.w, b.h, fs * 0.4); ctx.fill(); capNoShadow(ctx);
    const fg = capLum(g.pal.a) < 0.2 ? '#FFFFFF' : g.pal.a;
    ctx.fillStyle = '#5B6170'; ctx.textAlign = 'left'; ctx.fillText('>', b.x + fs * 0.6, b.y + g.pad[1] * fs + g.lineH / 2 + fs * 0.04);
    const last = g.text({ fg, em: g.pal.b === '#FFFFFF' ? '#FFE14D' : g.pal.b });
    ctx.fillStyle = fg; ctx.fillRect(last.x + fs * 0.18, last.y - fs * 0.5, fs * 0.45, fs * 1.0);
  } });
// 20 체크 카드
def({ id: 'check', name: '체크 카드', cat: 'bar', c: { a: '#22B55E', b: '#FFE14D' }, pad: [2.0, 0.42, 0.95, 0.42], m: [0.3, 0.3, 0.3, 0.8],
  paint(ctx, g) {
    const b = g.box, fs = g.fs;
    capShadow(ctx, 0, fs * 0.25, fs * 0.7, 'rgba(0,0,0,.3)'); ctx.fillStyle = '#FFFFFF'; capRR(ctx, b.x, b.y, b.w, b.h, fs * 0.6); ctx.fill(); capNoShadow(ctx);
    const cx = b.x + fs * 1.05, cy = b.y + g.pad[1] * fs + g.lineH / 2, r = fs * 0.62;
    ctx.fillStyle = g.pal.a; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = capOn(g.pal.a); ctx.lineWidth = fs * 0.17; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(cx - r * 0.45, cy + r * 0.02); ctx.lineTo(cx - r * 0.1, cy + r * 0.36); ctx.lineTo(cx + r * 0.48, cy - r * 0.32); ctx.stroke();
    g.text({ fg: '#15161A', em: g.pal.a });
  } });
// 21 번호 단계 (번호 = 꼬리표 칸)
def({ id: 'step', name: '번호 단계', cat: 'bar', label: '번호', c: { a: '#FF5A1F', b: '#FFD84D' }, pad: [2.7, 0.36, 0.95, 0.36], m: [0.1, 0.5, 0.2, 0.5],
  paint(ctx, g) {
    const b = g.box, fs = g.fs, d = Math.max(fs * 2.1, b.h + fs * 0.5), cx = b.x + d / 2, cy = b.y + b.h / 2;
    ctx.fillStyle = '#FFFFFF'; capRR(ctx, b.x + d * 0.5, b.y, b.w - d * 0.5, b.h, fs * 0.5); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(cx, cy, d / 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = g.pal.a; ctx.beginPath(); ctx.arc(cx, cy, d / 2 - fs * 0.15, 0, Math.PI * 2); ctx.fill();
    const n = g.label || '1', nf = fs * (Array.from(n).length > 2 ? 0.6 : 1.0);
    ctx.font = '400 ' + nf + 'px ' + CR.CAP_FONTS.bhs; ctx.fillStyle = capOn(g.pal.a); ctx.textAlign = 'center'; ctx.fillText(n, cx, cy + nf * 0.05);
    g.text({ fg: '#15161A', em: g.pal.a });
  } });
// 22 두 언어 (아래 작은 줄 = 꼬리표 칸)
def({ id: 'bilingual', name: '두 언어', cat: 'bar', label: '아래 작은 줄', c: { a: '#000000', b: '#FFD84D' }, pad: [0.9, 0.35, 0.9, 0.35], m: 0.05,
  extraH: (g) => (g.label ? g.fs * 0.95 : 0), extraW: (g, ctx) => { if (!g.label) return 0; ctx.font = '400 ' + g.fs * 0.68 + 'px ' + CR.CAP_FONTS.plex; return ctx.measureText(g.label).width; },
  paint(ctx, g) {
    const b = g.box, fs = g.fs;
    ctx.fillStyle = capAlpha(g.pal.a, 0.6); capRR(ctx, b.x, b.y, b.w, b.h, fs * 0.4); ctx.fill();
    g.text({ fg: '#FFFFFF', em: g.pal.b });
    if (g.label) { const lf = fs * 0.68; ctx.font = '400 ' + lf + 'px ' + CR.CAP_FONTS.plex; ctx.fillStyle = '#C3CAD6'; ctx.textAlign = 'center'; ctx.fillText(g.label, b.x + b.w / 2, b.y + b.h - g.pad[3] * fs - fs * 0.45); }
  } });
// 23 형광펜
def({ id: 'marker', name: '형광펜', cat: 'fun', f: 'bhs', w: 400, k: 1.15, c: { a: '#FFE14D', b: '#E8336B' }, pad: [0.45, 0.2, 0.45, 0.2], m: 0.3,
  paint(ctx, g) {
    const fs = g.fs;
    g.eachLine((L) => {
      ctx.save(); ctx.translate(L.x + L.w / 2, L.y + g.lineH * 0.55); ctx.rotate(-1.5 * Math.PI / 180); ctx.transform(1, 0, -0.21, 1, 0, 0);
      ctx.fillStyle = g.pal.a === '#2A2D35' ? '#FFFFFF' : g.pal.a; capRR(ctx, -L.w / 2 - fs * 0.25, -g.lineH * 0.4, L.w + fs * 0.5, g.lineH * 0.8, fs * 0.1); ctx.fill(); ctx.restore();
    });
    g.text({ fg: '#15161A', em: g.pal.b === '#FFFFFF' ? '#E8336B' : capShade(g.pal.b, 0.9), shadowLine: true });
  } });
// 24 스티커 (흰 테두리)
def({ id: 'sticker', name: '스티커', cat: 'fun', f: 'bhs', w: 400, k: 1.25, c: { a: '#FF4F8B', b: '#7C5CFF' }, pad: [0.4, 0.25, 0.4, 0.25], m: [0.4, 0.4, 0.4, 0.6],
  paint(ctx, g) { g.text({ fg: g.pal.a, em: g.pal.b === '#FFFFFF' ? '#FF5A1F' : g.pal.b, stroke: [g.fs * 0.5, '#FFFFFF'], hard: [[0, g.fs * 0.15, 'rgba(0,0,0,.35)']], hardStroke: true }); } });
// 25 만화 효과 (기울임)
def({ id: 'comic', name: '만화 효과', cat: 'fun', f: 'bhs', w: 400, k: 1.35, lh: 1.15, pos: 'center', rot: -5, c: { a: '#E8336B', b: '#FFE14D' }, pad: [0.75, 0.32, 0.75, 0.32], m: [0.6, 0.6, 0.9, 0.9],
  paint(ctx, g) {
    const b = g.box, fs = g.fs, bg = capLum(g.pal.b) > 0.85 && g.pal.b !== '#FFE14D' ? '#FFFFFF' : g.pal.b;
    ctx.fillStyle = g.pal.a; ctx.fillRect(b.x + fs * 0.22, b.y + fs * 0.22, b.w, b.h);
    ctx.fillStyle = bg; ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.lineWidth = fs * 0.12; ctx.strokeStyle = '#121214'; ctx.strokeRect(b.x, b.y, b.w, b.h);
    g.text({ fg: '#121214', em: g.pal.a });
  } });
// 26 분홍 말풍선 (꼬리 오른쪽)
def({ id: 'pinkbubble', name: '분홍 말풍선', cat: 'fun', f: 'jua', w: 400, k: 1.0, c: { a: '#E8336B', b: '#7C5CFF' }, pad: [0.95, 0.42, 0.95, 0.42], m: [0.5, 0.4, 0.5, 0.9],
  paint(ctx, g) {
    const b = g.box, fs = g.fs, bg = capTint(g.pal.a, 0.78);
    capShadow(ctx, 0, fs * 0.2, fs * 0.5, 'rgba(0,0,0,.25)'); ctx.fillStyle = bg; capRR(ctx, b.x, b.y, b.w, b.h, fs * 0.95); ctx.fill();
    ctx.beginPath(); ctx.moveTo(b.x + b.w - fs * 1.7, b.y + b.h - 2); ctx.lineTo(b.x + b.w - fs * 1.0, b.y + b.h + fs * 0.45); ctx.lineTo(b.x + b.w - fs * 0.9, b.y + b.h - 2); ctx.closePath(); ctx.fill(); capNoShadow(ctx);
    g.text({ fg: capShade(g.pal.a, 0.45), em: g.pal.b === '#FFFFFF' ? '#15161A' : g.pal.b });
  } });
// 27 레트로 제목 (두 겹 그림자, 아래 작은 줄)
def({ id: 'retro', name: '레트로 제목', cat: 'title', f: 'bhs', w: 400, k: 1.45, lh: 1.12, pos: 'center', label: '아래 작은 줄', c: { a: '#1FA3A0', b: '#FF7A3D' }, pad: [0.3, 0.2, 0.3, 0.2],
  m: (g) => [0.3, 0.3, 0.5, g.label ? 0.9 : 0.5],
  paint(ctx, g) {
    const fs = g.fs, b2 = g.pal.b === '#FFFFFF' ? capTint(g.pal.a, 0.5) : g.pal.b;
    g.text({ fg: '#FFF4DC', em: '#FFE14D', hard: [[fs * 0.14, fs * 0.14, b2], [fs * 0.07, fs * 0.07, g.pal.a]] });
    if (g.label) { const lf = fs * 0.28; ctx.font = '700 ' + lf + 'px ' + CR.CAP_FONTS.plex; capShadow(ctx, 0, lf * 0.1, lf * 0.3, 'rgba(0,0,0,.6)'); ctx.fillStyle = '#FFF4DC'; capSpaced(ctx, g.label, g.box.x + g.box.w / 2, g.box.y + g.box.h + lf * 1.3, lf * 0.3, 'center'); capNoShadow(ctx); }
  } });
// 28 노을빛 글자 (글자에 색 번짐)
def({ id: 'sunset', name: '노을빛 글자', cat: 'title', f: 'bhs', w: 400, k: 1.45, lh: 1.15, pos: 'center', c: { a: '#FF4F8B', b: '#FFD84D' }, pad: [0.3, 0.2, 0.3, 0.2], m: 0.5,
  paint(ctx, g) {
    const b = g.box, gr = ctx.createLinearGradient(b.x, 0, b.x + b.w, 0), b2 = g.pal.b;
    gr.addColorStop(0, b2); gr.addColorStop(0.5, capMix(b2, g.pal.a, 0.5)); gr.addColorStop(1, g.pal.a);
    g.text({ fg: gr, em: '#FFFFFF', shadow: [0, g.fs * 0.1, g.fs * 0.25, 'rgba(0,0,0,.45)'] });
  } });
// 29 장소 표시 (왼쪽 위, 아래 작은 줄)
def({ id: 'place', name: '장소 표시', cat: 'title', align: 'left', pos: 'top', k: 0.9, label: '아래 작은 줄', c: { a: '#FF5A1F', b: '#FFD84D' }, pad: [2.15, 0.4, 1.0, 0.4], m: [0.3, 0.3, 0.3, 0.8],
  extraH: (g) => (g.label ? g.fs * 0.8 : 0), extraW: (g, ctx) => { if (!g.label) return 0; ctx.font = '400 ' + g.fs * 0.66 + 'px ' + CR.CAP_FONTS.plex; return ctx.measureText(g.label).width; },
  paint(ctx, g) {
    const b = g.box, fs = g.fs, r = Math.min(b.h / 2, fs * 1.6);
    capShadow(ctx, 0, fs * 0.25, fs * 0.7, 'rgba(0,0,0,.3)'); ctx.fillStyle = '#FFFFFF'; capRR(ctx, b.x, b.y, b.w, b.h, r); ctx.fill(); capNoShadow(ctx);
    const cx = b.x + fs * 1.15, cy = b.y + b.h / 2, pr = fs * 0.78;
    ctx.fillStyle = g.pal.a; ctx.beginPath(); ctx.arc(cx, cy, pr, 0, Math.PI * 2); ctx.fill();
    const s = fs * 0.045; ctx.save(); ctx.translate(cx - 7 * s, cy - 8 * s); ctx.scale(s, s);
    ctx.fillStyle = capOn(g.pal.a); ctx.fill(new Path2D('M7 15s5-4.6 5-8.5A5 5 0 0 0 2 6.5C2 10.4 7 15 7 15z'));
    ctx.fillStyle = g.pal.a; ctx.beginPath(); ctx.arc(7, 6.5, 1.8, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    g.text({ fg: '#15161A', em: g.pal.a });
    if (g.label) { const lf = fs * 0.66; ctx.font = '400 ' + lf + 'px ' + CR.CAP_FONTS.plex; ctx.fillStyle = '#626773'; ctx.textAlign = 'left'; ctx.fillText(g.label, b.x + g.pad[0] * fs, b.y + b.h - g.pad[3] * fs - fs * 0.38); }
  } });
// 30 엔딩 (양옆 선, 아래 작은 줄)
def({ id: 'ending', name: '엔딩', cat: 'title', k: 1.1, pos: 'center', label: '아래 작은 줄', c: { a: '#FFFFFF', b: '#FFD9A0' }, pad: [3.0, 0.2, 3.0, 0.2],
  m: (g) => [0.2, 0.4, 0.2, g.label ? 1.0 : 0.4],
  paint(ctx, g) {
    const b = g.box, fs = g.fs, cy = b.y + b.h / 2, la = g.pal.a === '#2A2D35' ? '#FFFFFF' : g.pal.a;
    capShadow(ctx, 0, fs * 0.05, fs * 0.3, 'rgba(0,0,0,.6)'); ctx.fillStyle = capAlpha(la, 0.85);
    ctx.fillRect(b.x + fs * 0.2, cy - fs * 0.04, fs * 2.2, fs * 0.08); ctx.fillRect(b.x + b.w - fs * 2.4, cy - fs * 0.04, fs * 2.2, fs * 0.08); capNoShadow(ctx);
    g.text({ fg: '#FFFFFF', em: g.pal.b, shadow: [0, fs * 0.08, fs * 0.35, 'rgba(0,0,0,.6)'] });
    if (g.label) { const lf = fs * 0.5; ctx.font = '600 ' + lf + 'px ' + CR.CAP_FONTS.plex; capShadow(ctx, 0, lf * 0.05, lf * 0.3, 'rgba(0,0,0,.6)'); ctx.fillStyle = g.pal.b; capSpaced(ctx, g.label, b.x + b.w / 2, b.y + b.h + lf * 1.0, lf * 0.2, 'center'); capNoShadow(ctx); }
  } });

CR.CAP_DESIGNS = D;
CR.capDesign = (id) => D.find((d) => d.id === id) || D[0];
CR.capPal = (d, color) => { const c = CR.CAP_COLORS[color | 0]; return c ? { a: c.a, b: c.b } : { a: d.c.a, b: d.c.b }; };
/** 예전 프로젝트(디자인 없음): 상자 있음 = 기본 상자, 없음 = 영화 자막 */
CR.capDesignOf = (x) => x.design || (x.box === false ? 'cinema' : 'basic');

// ---------------------------------------------------------------- 그리기
let capMeasure = null;
/**
 * 글자 하나를 그려요. W×H = 결과 화면 크기(픽셀).
 * 돌려주는 것: { canvas, x, y, w, h } — 화면 안 왼쪽 위 위치(픽셀)와 크기
 */
CR.capRender = function (x, W, H) {
  const d = CR.capDesign(CR.capDesignOf(x));
  const pal = CR.capPal(d, x.color);
  const fs = Math.max(6, Math.min(W, H) * (x.size === 's' ? 0.045 : x.size === 'l' ? 0.085 : 0.06) * d.k);
  const font = d.w + ' ' + fs + 'px ' + CR.CAP_FONTS[d.f];
  if (!capMeasure) capMeasure = document.createElement('canvas').getContext('2d');
  const mc = capMeasure;
  mc.font = font;
  const pad = d.pad, lineH = fs * d.lh;
  const label = d.label ? String(x.label || '').trim() : '';
  const g0 = { fs, label, pad };
  const maxW = Math.max(fs * 2, W * (d.full ? 0.9 : 0.86) - (pad[0] + pad[2]) * fs);
  const lines = CR.capWrap(mc, CR.capParse(x.text), maxW);
  const lw = lines.map((l) => l.reduce((t, p) => t + p.w, 0));
  let tw = Math.max(0, ...lw);
  const th = lineH * Math.max(1, lines.length);
  const exW = d.extraW ? d.extraW(g0, mc) : 0, exH = d.extraH ? d.extraH(g0) : 0;
  mc.font = font;
  const bw = d.full ? W : Math.max(tw, exW) + (pad[0] + pad[2]) * fs;
  const bh = th + exH + (pad[1] + pad[3]) * fs;
  let m = typeof d.m === 'function' ? d.m(g0) : d.m;
  if (!Array.isArray(m)) m = [m, m, m, m];
  m = m.map((v) => v * fs);
  if (d.rot) { const e = Math.abs(Math.sin(d.rot * Math.PI / 180)) * Math.max(bw, bh) * 0.5; m = m.map((v) => v + e); }
  if (d.full) { m[0] = 0; m[2] = 0; }
  const cw = Math.max(1, Math.ceil(bw + m[0] + m[2])), ch = Math.max(1, Math.ceil(bh + m[1] + m[3]));
  const cv = document.createElement('canvas');
  cv.width = cw; cv.height = ch;
  const ctx = cv.getContext('2d');
  const box = { x: m[0], y: m[1], w: bw, h: bh };
  ctx.textBaseline = 'middle';
  if (d.rot) { ctx.translate(box.x + bw / 2, box.y + bh / 2); ctx.rotate(d.rot * Math.PI / 180); ctx.translate(-(box.x + bw / 2), -(box.y + bh / 2)); }
  const left = d.align === 'left';
  const tx0 = d.full ? (W - tw) / 2 : box.x + pad[0] * fs + (left ? 0 : (Math.max(tw, exW) - tw) / 2);
  const ty0 = box.y + pad[1] * fs;
  const lineX = (i) => tx0 + (left ? 0 : (tw - lw[i]) / 2);
  const g = { fs, box, lines, tw, th, lineH, pal, label, pad,
    eachLine(fn) { lines.forEach((l, i) => fn({ x: lineX(i), y: ty0 + i * lineH, w: lw[i] })); },
    /** 글자 그리기: fg 글자색(또는 그라데이션) · em 강조색 · stroke [굵기, 색] · hard [[dx, dy, 색]…] 겹 그림자 · shadow [dx, dy, 흐림, 색] · glow [흐림, 색] · under 강조 밑줄색 */
    text(o) {
      ctx.font = font; ctx.textAlign = 'left'; ctx.lineJoin = 'round'; ctx.miterLimit = 2;
      const each = (fn) => lines.forEach((l, i) => { let cx = lineX(i); const cy = ty0 + i * lineH + lineH / 2 + fs * 0.04; l.forEach((p) => { if (!p.sp) fn(p, cx, cy); cx += p.w; }); });
      (o.hard || []).forEach(([dx, dy, col]) => {
        ctx.fillStyle = col; ctx.strokeStyle = col;
        if (o.stroke && (o.hardStroke || true)) { ctx.lineWidth = o.stroke[0]; each((p, cx, cy) => ctx.strokeText(p.t, cx + dx, cy + dy)); }
        each((p, cx, cy) => ctx.fillText(p.t, cx + dx, cy + dy));
      });
      if (o.stroke) { ctx.lineWidth = o.stroke[0]; ctx.strokeStyle = o.stroke[1]; each((p, cx, cy) => ctx.strokeText(p.t, cx, cy)); }
      if (o.shadow) capShadow(ctx, o.shadow[0], o.shadow[1], o.shadow[2], o.shadow[3]);
      if (o.glow) capShadow(ctx, 0, 0, o.glow[0], o.glow[1]);
      each((p, cx, cy) => { ctx.fillStyle = p.em ? o.em : o.fg; ctx.fillText(p.t, cx, cy); });
      capNoShadow(ctx);
      if (o.under) {
        ctx.strokeStyle = o.under; ctx.lineWidth = fs * 0.11; ctx.lineCap = 'round';
        each((p, cx, cy) => { if (!p.em) return; const y = cy + fs * 0.58; ctx.beginPath(); ctx.moveTo(cx + fs * 0.05, y - fs * 0.03); ctx.quadraticCurveTo(cx + p.w / 2, y + fs * 0.12, cx + p.w - fs * 0.05, y - fs * 0.06); ctx.stroke(); });
      }
      const li = lines.length - 1;
      return { x: lineX(Math.max(0, li)) + (lw[li] || 0), y: ty0 + Math.max(0, li) * lineH + lineH / 2 };
    } };
  d.paint(ctx, g);
  // 화면 안 위치: 위 · 가운데 · 아래(여백 = 높이 7%), br = 오른쪽 아래 구석
  const pos = x.pos || 'bottom', margin = d.full ? 0 : H * 0.07;
  let bx = d.full ? 0 : left ? W * 0.045 : (W - bw) / 2, by;
  if (pos === 'top') by = margin + (d.full ? 0 : m[1] * 0.5);
  else if (pos === 'center') by = (H - bh) / 2;
  else if (pos === 'br') { by = H - margin * 0.6 - bh; bx = W - bw - W * 0.04; }
  else by = H - margin - bh;
  let ix = bx - m[0], iy = by - m[1];
  if (!d.full) { ix = Math.max(0, Math.min(W - cw, ix)); }
  iy = Math.max(0, Math.min(H - ch, iy));
  return { canvas: cv, x: Math.round(ix), y: Math.round(iy), w: cw, h: ch };
};

/** 이 글자에 쓰인 글꼴을 미리 불러요 (canvas 는 글꼴이 다 오기 전에 그리면 다른 글꼴로 그려요) */
CR.capFontsReady = function (list) {
  const jobs = [];
  list.forEach((x) => {
    const d = CR.capDesign(CR.capDesignOf(x));
    const s = CR.capPlain(x.text) + (x.label || '') + '>0123456789';
    jobs.push(document.fonts.load(d.w + ' 20px ' + CR.CAP_FONTS[d.f], s));
    jobs.push(document.fonts.load('700 20px ' + CR.CAP_FONTS.plex, s), document.fonts.load('400 20px ' + CR.CAP_FONTS.plex, s), document.fonts.load('600 20px ' + CR.CAP_FONTS.plex, s));
    if (d.f !== 'bhs' && d.id === 'step') jobs.push(document.fonts.load('400 20px ' + CR.CAP_FONTS.bhs, s));
  });
  return Promise.all(jobs).catch(() => {});
};

// ---------------------------------------------------------------- 나타나기 (Render.swift TextAnim · text.go textAnim 과 같은 식)
/** dt = 글자가 나타난 뒤 지난 초. 돌려주는 것: a 투명도 · s 크기 · dy 아래로 밀린 정도(화면 높이 배) · wipe 왼쪽부터 보이는 비율 */
CR.textAnim = function (anim, dt, chars) {
  const cl = (v) => Math.max(0, Math.min(1, v));
  if (anim === 'pop') {
    const p = cl(dt / 0.35), q = p - 1;
    return { a: cl(p * 2.5), s: 0.6 + 0.4 * (1 + 2.70158 * q * q * q + 1.70158 * q * q), dy: 0, wipe: 1 };
  }
  if (anim === 'fade') { const p = cl(dt / 0.45); return { a: 1 - (1 - p) * (1 - p), s: 1, dy: 0, wipe: 1 }; }
  if (anim === 'rise') { const p = cl(dt / 0.4), e = 1 - Math.pow(1 - p, 3); return { a: cl(p * 2), s: 1, dy: (1 - e) * 0.05, wipe: 1 }; }
  if (anim === 'type') { const dur = Math.max(0.4, Math.min(1.5, (chars || 10) * 0.05)); return { a: 1, s: 1, dy: 0, wipe: cl(dt / dur) }; }
  return { a: 1, s: 1, dy: 0, wipe: 1 };
};
CR.capChars = (x) => Array.from(CR.capPlain(x.text).replace(/\s/g, '')).length;

// ---------------------------------------------------------------- 내보내기용 그림
/** spec.texts 마다 PNG 를 만들어 엔진에 맡기고, 그 경로와 화면 안 위치(비율)를 붙여요 */
CR.capImages = async function (texts, W, H) {
  await CR.capFontsReady(texts);
  const out = [];
  const cache = new Map();
  for (const x of texts) {
    const key = JSON.stringify([x.text, x.design, x.color, x.size, x.pos, x.label, x.box]);
    let r = cache.get(key);
    if (!r) {
      const R = CR.capRender(x, W, H);
      const blob = await new Promise((res) => R.canvas.toBlob(res, 'image/png'));
      const resp = await fetch('/api/textimg?t=' + encodeURIComponent(CR.token), { method: 'POST', headers: { 'Content-Type': 'image/png', 'x-token': CR.token }, body: blob });
      const j = await resp.json();
      if (!resp.ok || !j.ok) throw new Error(j.error || '자막 그림을 만들지 못했어요');
      r = { img: j.path, fx: R.x / W, fy: R.y / H, fw: R.w / W, fh: R.h / H };
      cache.set(key, r);
    }
    out.push(Object.assign({}, x, r, { anim: x.anim || 'none', chars: CR.capChars(x) }));
  }
  return out;
};
