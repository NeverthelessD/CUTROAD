// CUTROAD — 화면 구성: 처음 화면 · 위쪽 도구 · 미디어 · 미리보기 · 속성(오른쪽) · 아래 상태 줄
// made by. Nevertheless_D
'use strict';

CR.V = {}; // 지금 화면의 칸들

CR.go = function (view) {
  CR.Player.pause();
  CR.S.view = view;
  const app = document.getElementById('app');
  app.innerHTML = '';
  CR.V = {};
  CR.TL = { el: null, scroll: null, inner: null, ph: null };
  CR.Q.ph = null;
  if (view === 'home') {
    CR.Player.reset();
    CR.setTitle('');
    const v = h('div', { class: 'view' });
    app.appendChild(v);
    CR.V.home = v;
    CR.renderHome();
    return;
  }
  const quick = CR.quick();
  const v = h('div', { class: 'view' + (quick ? ' quick' : '') });
  CR.V.toolbar = h('div', { class: 'toolbar' });
  CR.V.preview = CR.buildPreview();
  CR.V.status = h('div', { class: 'statusbar' });
  if (quick) {
    CR.V.qbottom = h('div', { class: 'qbottom' });
    CR.put(v, CR.V.toolbar, CR.V.preview, CR.V.qbottom, CR.V.status);
  } else {
    CR.V.media = h('div', { class: 'media' });
    CR.V.inspector = h('div', { class: 'inspector' });
    CR.V.tl = h('div', { class: 'tl' });
    CR.V.banner = h('div');
    CR.put(v, CR.V.toolbar, h('div', { class: 'middle' }, CR.V.media, CR.V.preview, CR.V.inspector), CR.V.banner, CR.V.tl, CR.V.status);
  }
  app.appendChild(v);
  CR.render('all');
};

CR.setTitle = function (name) {
  if (CR.hasNative) CR.native('title', { title: name }).catch(() => {});
  document.title = name ? name + ' — CUTROAD' : 'CUTROAD';
};

CR.render = function (part) {
  if (CR.S.view === 'home') return;
  if (!CR.P) return;
  part = part || 'all';
  const quick = CR.quick();
  if (part === 'all') {
    CR.renderToolbar();
    CR.sizeStage();
    CR.setTitle(CR.P.name);
  }
  if (!quick && (part === 'all' || part === 'media' || part === 'select')) CR.renderMedia();
  if (!quick && (part === 'all' || part === 'select')) CR.renderInspector();
  if (!quick && part === 'all') CR.renderBanner();
  if (quick && (part === 'all' || part === 'select' || part === 'timeline' || part === 'media')) CR.renderQuick();
  if (!quick && (part === 'all' || part === 'select' || part === 'timeline' || part === 'media')) CR.renderTimeline(CR.V.tl);
  CR.status();
  CR.Player.apply();
  CR.onTime();
};

CR.onTime = function () {
  if (CR.V.tc) {
    const L = CR.layout();
    CR.V.tc.textContent = '';
    CR.V.tc.append(CR.tc(CR.S.t), ' ', h('span', null, '/ ' + CR.tc(CR.total())));
    if (L.quick && L.kept !== L.total) CR.V.tc.appendChild(h('span', null, ' → 남는 길이 ' + CR.short(L.kept)));
  }
  CR.onTimeTimeline();
};

CR.onPlayState = function () {
  if (CR.V.playBtn) {
    CR.V.playBtn.innerHTML = '';
    CR.V.playBtn.appendChild(I(CR.Player.playing ? 'pause' : 'play'));
    CR.V.playBtn.setAttribute('aria-label', CR.Player.playing ? '멈춤' : '재생');
  }
};

// ---------------------------------------------------------------- 위쪽 도구

CR.modeSwitch = function () {
  const q = CR.quick();
  return h('div', { class: 'seg', role: 'group', 'aria-label': '편집 방식' },
    h('button', { class: q ? '' : 'on', onclick: () => CR.setMode('full') }, '전체 편집'),
    h('button', { class: q ? 'on' : '', onclick: () => CR.setMode('quick') }, I('scissors'), '컷 편집만'));
};

CR.setMode = function (mode) {
  if (!CR.P || CR.P.mode === mode) return;
  CR.P.mode = mode;
  CR.S.sel = null;
  CR.S.silences = null;
  CR.S.t = CR.clamp(CR.S.t, 0, CR.total());
  CR.save();
  CR.go('editor');
  if (mode === 'quick') {
    const fx = CR.P.audio.length || CR.P.texts.length || CR.kept().some((c) => c.speed !== 1 || c.blur || c.rotate || c.fadeIn || c.fadeOut || c.trans);
    if (fx) CR.toast('컷 편집만에서는 효과 · 글자 · 배경음악 없이 컷만 보여요 (전체 편집으로 돌아가면 그대로 있어요)', { ms: 5000 });
  }
};

CR.renderToolbar = function () {
  const tb = CR.V.toolbar;
  tb.innerHTML = '';
  const logo = h('button', { class: 'logo', title: CR.T('처음 화면으로 (⌫ · ⌘O)'), style: { border: 'none', background: 'transparent', padding: '0 6px 0 0' }, onclick: () => CR.goHome() },
    CR.logoSVG(), CR.word());
  if (CR.quick()) {
    CR.put(tb, logo, CR.modeSwitch(), h('div', { class: 'grow' }),
      h('span', { style: { fontSize: '12px', color: 'var(--sub)' } }, '원래 화질 그대로 MP4로 저장돼요'),
      h('button', { class: 'btn icon ghost', title: '설정', 'aria-label': '설정', onclick: () => CR.openSettings() }, I('gear')),
      h('button', { class: 'btn primary', style: { height: '34px', padding: '0 16px' }, onclick: () => CR.openExport('quick') }, I('export'), '저장하기'));
    return;
  }
  CR.put(tb, logo, CR.modeSwitch(), h('div', { class: 'vsep' }),
    h('button', { class: 'btn', onclick: () => CR.pickImport() }, I('plus'), '가져오기'),
    h('button', { class: 'btn', onclick: () => { CR.edit('제목 넣기', () => { const x = CR.addText('title', CR.S.t); CR.S.sel = { type: 'text', id: x.id }; }); } }, I('text'), '텍스트'),
    h('button', { class: 'btn', onclick: () => CR.openCaptions() }, I('mic'), '자동 자막'),
    h('button', { class: 'btn', onclick: () => CR.pickImport('audio') }, I('music'), '배경음악'),
    h('div', { class: 'vsep' }),
    h('button', { class: 'btn icon ghost', title: CR.T('실행 취소 (⌘Z)'), 'aria-label': '실행 취소', disabled: !CR.hist.undo.length, onclick: () => CR.undo() }, I('undo')),
    h('button', { class: 'btn icon ghost', title: CR.T('다시 실행 (⇧⌘Z)'), 'aria-label': '다시 실행', disabled: !CR.hist.redo.length, onclick: () => CR.redo() }, I('redo')),
    h('div', { class: 'grow' }),
    h('span', { class: 'chip wide-only' }, CR.resLabel()),
    h('button', { class: 'btn icon ghost', title: '설정', 'aria-label': '설정', onclick: () => CR.openSettings() }, I('gear')),
    h('button', { class: 'btn primary', style: { height: '34px', padding: '0 16px' }, onclick: () => CR.openExport() }, I('export'), '내보내기'));
};

CR.resLabel = function () {
  const first = CR.kept()[0];
  const m = first && CR.media(first.mediaId);
  const fps = m && m.fps ? Math.round(m.fps) : 30;
  const res = { '16:9': '1080p', '9:16': '1080×1920', '1:1': '1080×1080' }[CR.P.aspect] || '1080p';
  return res + ' · ' + fps + 'fps · ' + CR.P.aspect;
};

CR.goHome = function () {
  CR.save.now();
  CR.P = null;
  CR.go('home');
};

CR.pickImport = async function (kind) {
  try {
    const r = await CR.native('open', { kind: kind || '' });
    if (r && r.paths && r.paths.length) CR.importPaths(r.paths);
  } catch (e) { CR.toast(e.message, { bad: true }); }
};

// ---------------------------------------------------------------- 미리보기

CR.buildPreview = function () {
  const txt = h('div', { class: 'txtlayer' });
  const empty = h('div', { class: 'empty' }, CR.icon('film'), h('div', null, '영상 파일을 이 창에 끌어다 놓으세요'), h('div', { style: { fontSize: '12px', opacity: .8 } }, 'MOV · MP4 · MP3 · WAV · M4A'));
  const stage = h('div', { class: 'stage' }, txt, h('div', { class: 'missing' }), empty);
  stage.querySelector('svg').style.cssText = 'width:30px;height:30px';
  stage.addEventListener('click', () => CR.Player.toggle());
  const wrap = h('div', { class: 'stageWrap' }, stage);
  CR.V.stage = stage; CR.V.stageWrap = wrap; CR.V.empty = empty;
  CR.V.tc = h('span', { class: 'tc' });
  CR.V.playBtn = h('button', { class: 'play', 'aria-label': '재생', onclick: () => CR.Player.toggle() }, I('play'));
  const tr = h('div', { class: 'transport' }, CR.V.tc,
    h('div', { class: 'ctl' },
      h('button', { 'aria-label': '처음으로', title: '처음으로 (Home)', onclick: () => CR.Player.seek(0) }, I('back')),
      h('button', { 'aria-label': '1초 뒤로', title: '1초 뒤로 (⇧←)', onclick: () => CR.Player.seek(CR.S.t - 1) }, h('span', { class: 'mono', style: { fontSize: '11px' } }, '-1s')),
      CR.V.playBtn,
      h('button', { 'aria-label': '1초 앞으로', title: '1초 앞으로 (⇧→)', onclick: () => CR.Player.seek(CR.S.t + 1) }, h('span', { class: 'mono', style: { fontSize: '11px' } }, '+1s')),
      h('button', { 'aria-label': '끝으로', title: '끝으로 (End)', onclick: () => CR.Player.seek(CR.total()) }, I('fwd'))),
    CR.V.resChip = h('div', { class: 'right' }));
  const area = h('div', { class: 'previewArea' }, wrap, tr);
  CR.Player.mount(stage, txt);
  const ro = new ResizeObserver(() => CR.sizeStage());
  ro.observe(wrap);
  return area;
};

CR.stageAspect = function () {
  if (!CR.P) return 16 / 9;
  if (CR.quick()) {
    const c = CR.P.clips[0];
    const m = c && CR.media(c.mediaId);
    if (m && m.width && m.height) return m.width / m.height;
    return 16 / 9;
  }
  return { '16:9': 16 / 9, '9:16': 9 / 16, '1:1': 1 }[CR.P.aspect] || 16 / 9;
};

CR.sizeStage = function () {
  const wrap = CR.V.stageWrap, stage = CR.V.stage;
  if (!wrap || !stage) return;
  const ar = CR.stageAspect();
  const aw = wrap.clientWidth - 36, ah = wrap.clientHeight - 14;
  if (aw <= 0 || ah <= 0) return;
  let W = aw, H = aw / ar;
  if (H > ah) { H = ah; W = ah * ar; }
  W = Math.floor(W); H = Math.floor(H);
  stage.style.width = W + 'px';
  stage.style.height = H + 'px';
  if (CR.V.empty) CR.V.empty.style.display = CR.P && CR.P.clips.length ? 'none' : 'flex';
  if (CR.V.resChip) {
    CR.V.resChip.innerHTML = '';
    if (!CR.quick()) CR.V.resChip.appendChild(h('span', { class: 'chip', style: { background: 'transparent', border: '1px solid var(--line)' } },
      (CR.P.fit === 'fill' ? '꽉 채우기' : '화면 맞춤') + ' · ' + CR.P.aspect));
  }
  CR.Player.setSize(W, H);
};

// ---------------------------------------------------------------- 미디어 (왼쪽)

CR.S.mtab = 'video';
/** 사진으로 영상을 만든 직후 보여 주는 안내 줄 */
CR.renderBanner = function () {
  const b = CR.V.banner;
  if (!b) return;
  b.innerHTML = '';
  const info = CR.S.autoInfo;
  if (!info || !CR.P || !CR.P.auto) return;
  const note = { short: ' · 사진이 적어서 음악을 ' + CR.short(info.end) + '에서 줄였어요', many: ' · 사진이 많아서 아주 빠르게 넘어가요', fit: ' · 사진이 많아서 음악 전체에 맞췄어요' }[info.note] || '';
  CR.put(b, h('div', { class: 'autobanner' }, I('check'),
    h('b', null, '사진 ' + info.n + '장을 ‘' + info.music + '’ 흐름에 맞춰 편집했어요'),
    info.flow ? h('span', { class: 'sub' }, '· ' + info.flow) : null,
    h('span', { class: 'sub' }, '· ' + CR.short(info.total) + ' · ' + (info.bpm ? Math.round(info.bpm) + ' BPM · ' : '') + '넘기기 ' + info.trans + '곳' + note),
    h('div', { class: 'grow' }),
    h('button', { class: 'btn', style: { height: '30px' }, onclick: () => CR.reshuffle() }, I('refresh'), '효과 다시 섞기'),
    h('button', { class: 'btn', style: { height: '30px' }, onclick: () => CR.openAutoMake(CR.P.auto) }, I('gear'), '설정 바꿔서 다시 만들기'),
    h('button', { class: 'btn icon ghost', style: { height: '30px', width: '30px' }, 'aria-label': '안내 닫기', onclick: () => { CR.S.autoInfo = null; CR.renderBanner(); } }, I('x'))));
};

CR.renderMedia = function () {
  const box = CR.V.media;
  if (!box) return;
  const keep = box.querySelector('.list');
  const top = keep ? keep.scrollTop : 0;
  box.innerHTML = '';
  const P = CR.P;
  const vids = P.media.filter((m) => m.kind === 'video' || m.kind === 'image'), auds = P.media.filter((m) => m.kind === 'audio');
  const tab = CR.S.mtab;
  CR.put(box, h('div', { class: 'head' }, h('b', null, '미디어'), h('span', { style: { fontSize: '12px', color: 'var(--dim)' } }, P.media.length + '개')),
    h('div', { class: 'tabs' },
      [['video', '영상 · 사진'], ['audio', '오디오'], ['text', '텍스트']].map(([k, label]) =>
        h('button', { class: tab === k ? 'on' : '', onclick: () => { CR.S.mtab = k; CR.renderMedia(); } }, label))));
  const list = h('div', { class: 'list' });
  box.appendChild(list);
  if (tab === 'text') {
    CR.put(list, h('div', { class: 'actions', style: { marginBottom: '10px' } },
      h('button', { class: 'btn', style: { flex: 1 }, onclick: () => CR.edit('제목 넣기', () => { const x = CR.addText('title', CR.S.t); CR.S.sel = { type: 'text', id: x.id }; }) }, I('text'), '제목'),
      h('button', { class: 'btn', style: { flex: 1 }, onclick: () => CR.edit('자막 넣기', () => { const x = CR.addText('caption', CR.S.t); CR.S.sel = { type: 'text', id: x.id }; }) }, I('plus'), '자막')),
    h('button', { class: 'btn', style: { width: '100%', marginBottom: '12px' }, onclick: () => CR.openCaptions() }, I('mic'), '자동 자막 만들기'));
    const items = P.texts.slice().sort((a, b) => a.start - b.start);
    if (!items.length) list.appendChild(h('div', { class: 'empty' }, '아직 글자가 없어요. 재생 위치에 제목이나 자막을 넣을 수 있어요.'));
    list.appendChild(h('div', { class: 'tlist' }, items.map((x) => h('div', {
      class: 'titem' + (CR.S.sel && CR.S.sel.id === x.id ? ' sel' : ''),
      onclick: () => { CR.select('text', x.id); CR.Player.seek(x.start + 0.01); } },
      CR.capPlain(x.text), h('small', null, (x.kind === 'title' ? '제목 · ' : '자막 · ') + CR.shortD(x.start) + ' → ' + CR.shortD(x.end))))));
  } else {
    const items = tab === 'video' ? vids : auds;
    if (!items.length) list.appendChild(h('div', { class: 'empty' }, tab === 'video' ? '가져온 영상이 여기에 보여요.' : '가져온 소리 파일(MP3 · WAV · M4A)이 여기에 보여요.'));
    const grid = h('div', { class: 'grid' });
    items.forEach((m) => {
      const th = CR.cache.thumbs[m.path];
      const img = th && th.frames && th.frames[0];
      const used = P.clips.some((c) => c.mediaId === m.id && !c.removed) || P.audio.some((a) => a.mediaId === m.id);
      const it = h('div', { class: 'mitem' + (m.kind === 'audio' ? ' audio' : '') + (m.missing ? ' missing' : ''), title: m.path + (m.missing ? '\n(파일을 찾을 수 없어요)' : '') },
        h('div', { class: 'th', style: img ? { backgroundImage: 'url(' + img + ')' } : {} },
          m.kind === 'audio' ? I('wave') : null,
          h('span', { class: 'dur' }, m.kind === 'image' ? '사진' : CR.short(m.duration)),
          h('button', { class: 'add', title: '타임라인에 넣기', 'aria-label': '타임라인에 넣기', onclick: (e) => {
            e.stopPropagation();
            if (m.missing) return CR.toast('파일을 찾을 수 없어요: ' + m.name, { bad: true });
            CR.edit('타임라인에 넣기', () => {
              if (m.kind !== 'audio') { const c = CR.appendClip(m); CR.S.sel = { type: 'clip', id: c.id }; }
              else { const a = CR.addBGM(m, CR.S.t); CR.S.sel = { type: 'audio', id: a.id }; }
            });
          } }, I('plus'))),
        h('span', { class: 'nm' }, (used ? '' : '· ') + m.name));
      it.addEventListener('dblclick', () => it.querySelector('.add').click());
      it.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        CR.menu(e.clientX, e.clientY, [
          { label: '타임라인에 넣기', icon: 'plus', run: () => it.querySelector('.add').click() },
          { label: CR.T('Finder에서 보기'), icon: 'folder', run: () => CR.native('reveal', { path: m.path }) },
          { label: '목록에서 빼기', icon: 'trash', danger: true, run: () => {
            if (used) return CR.toast('타임라인에서 쓰고 있어서 뺄 수 없어요');
            CR.edit('미디어 빼기', () => { CR.P.media = CR.P.media.filter((x) => x.id !== m.id); });
          } },
        ]);
      });
      grid.appendChild(it);
    });
    list.appendChild(grid);
  }
  box.appendChild(h('div', { class: 'drop' }, '파일을 여기로 끌어다 놓기'));
  list.scrollTop = top;
};

// ---------------------------------------------------------------- 속성 (오른쪽)

function field(label, value, ...ctl) {
  return h('div', { class: 'field' }, h('div', { class: 'lab' }, h('span', null, label), value !== null && value !== undefined ? h('span', { class: 'v' }, value) : null), ...ctl);
}

/** 끌면서 바로 보이고, 놓으면 되돌리기 한 번으로 남는 막대 */
function slider(opt) {
  const r = h('input', { type: 'range', min: opt.min, max: opt.max, step: opt.step || 1, 'aria-label': opt.label });
  r.value = opt.value;
  r.addEventListener('input', () => {
    if (!CR.live.before) CR.live.begin();
    opt.set(+r.value);
    if (opt.show) opt.show(+r.value);
    CR.renderTimeline && !CR.quick() && CR.renderTimeline(CR.V.tl);
    CR.Player.apply();
  });
  r.addEventListener('change', () => CR.live.end(opt.label));
  return r;
}

function numBox(label, value, unit, onset, opt) {
  opt = opt || {};
  const inp = h('input', { type: 'text', inputmode: 'decimal', 'aria-label': label, value: String(value) });
  const commit = () => {
    const v = parseFloat(String(inp.value).replace(',', '.'));
    if (!isFinite(v)) { inp.value = String(value); return; }
    onset(CR.clamp(v, opt.min !== undefined ? opt.min : 0, opt.max !== undefined ? opt.max : 1e9));
  };
  inp.addEventListener('change', commit);
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); e.stopPropagation(); });
  return h('label', { class: 'num' }, label, h('span', { style: { display: 'flex', alignItems: 'center', gap: '3px' } }, inp, unit ? h('em', null, unit) : null));
}

function segPick(options, value, onpick, cls) {
  return h('div', { class: 'seg wide' + (cls ? ' ' + cls : '') }, options.map(([v, label]) =>
    h('button', { class: v === value ? 'on' : '', onclick: () => onpick(v) }, label)));
}

CR.renderInspector = function () {
  const box = CR.V.inspector;
  if (!box) return;
  box.innerHTML = '';
  const sel = CR.S.sel;
  const obj = CR.findSel(sel);
  const type = obj ? sel.type : 'project';
  const names = { clip: '클립', trans: '트랜지션', text: '텍스트', audio: '배경음악', project: '프로젝트' };
  const tabs = h('div', { class: 'tabs' },
    type !== 'project' ? h('span', { class: 'on' }, names[type]) : null,
    h('span', { class: type === 'project' ? 'on' : '', onclick: () => CR.select(null) }, names.project));
  const body = h('div', { class: 'body' });
  CR.put(box, tabs, body);
  if (type === 'clip') CR.inspectClip(body, obj);
  else if (type === 'trans') CR.inspectTrans(body, obj);
  else if (type === 'text') CR.inspectText(body, obj);
  else if (type === 'audio') CR.inspectAudio(body, obj);
  else CR.inspectProject(body);
};

function fxGrid(list, value, onpick) {
  return h('div', { class: 'fxgrid' }, list.map(([k, label]) => h('button', { class: k === value ? 'on' : '', onclick: () => onpick(k) }, label)));
}

CR.inspectClip = function (body, c) {
  const m = CR.media(c.mediaId);
  const isImg = m && m.kind === 'image';
  const volV = h('span', { class: 'v' }, Math.round(c.volume * 100) + '%');
  const blurV = h('span', { class: 'v' }, String(c.blur));
  const TB = CR.timelineBeats();
  let beatSeg = null;
  if (isImg && TB.beats.length > 1) {
    const g = TB.beats.slice(1).map((b, i) => b - TB.beats[i]).sort((x, y) => x - y);
    const bl = g[g.length >> 1];
    const cur = Math.round(CR.dur(c) / bl);
    beatSeg = segPick([[2, '2박'], [4, '4박'], [8, '8박']], cur, (n) => CR.edit('보이는 시간', () => { c.out = CR.round(c.in + n * bl, 3); }));
  }
  const taken = isImg && m.taken ? new Date(m.taken) : null;
  CR.put(body,
    h('div', { class: 'ititle' }, h('b', null, m ? m.name : '?'),
      h('span', null, isImg ? (taken ? (taken.getMonth() + 1) + '월 ' + taken.getDate() + '일' : '사진') : CR.shortD(c.in) + ' – ' + CR.shortD(c.out))),
    isImg ? field('보이는 시간', null, h('div', { class: 'row' },
      numBox('길이', CR.round(CR.dur(c), 2), '초', (v) => CR.edit('보이는 시간', () => { c.out = CR.round(c.in + Math.max(0.2, v), 3); }), { min: 0.2, max: 600 }))) : null,
    beatSeg ? field('박자에 맞추기', null, beatSeg) : null,
    !isImg ? h('div', { class: 'field' }, h('div', { class: 'lab' }, h('span', null, '볼륨'), volV),
      slider({ label: '볼륨', min: 0, max: 100, value: Math.round(c.volume * 100), set: (v) => { c.volume = v / 100; }, show: (v) => { volV.textContent = v + '%'; } })) : null,
    field(isImg ? '페이드' : '페이드 (영상 + 소리)', null, h('div', { class: 'row' },
      numBox('인', c.fadeIn, '초', (v) => CR.edit('페이드 인', () => { c.fadeIn = CR.round(Math.min(v, CR.dur(c)), 2); }), { max: 10 }),
      numBox('아웃', c.fadeOut, '초', (v) => CR.edit('페이드 아웃', () => { c.fadeOut = CR.round(Math.min(v, CR.dur(c)), 2); }), { max: 10 }))),
    !isImg ? field('속도', null, segPick([[0.5, '0.5×'], [1, '1×'], [1.5, '1.5×'], [2, '2×']], c.speed, (v) => CR.edit('속도', () => { c.speed = v; }), 'mono')) : null,
    c.role ? h('p', { class: 'hint' }, (CR.SECTION_NAMES[c.role.sec] || '') + ' 구간' + (c.role.burst ? ' · 몰아치기 컷' : '') + '에 놓인 사진이에요') : null,
    field('움직임', null, fxGrid(CR.MOTIONS, c.motion, (v) => CR.edit('움직임', () => { c.motion = v; }))),
    c.motion !== 'none' ? field('움직임 크기', null, segPick([[0.7, '작게'], [1, '보통'], [1.3, '크게'], [1.6, '아주 크게']],
      [0.7, 1, 1.3, 1.6].reduce((b, v) => (Math.abs(v - (c.motionAmt || 1)) < Math.abs(b - (c.motionAmt || 1)) ? v : b), 1), (v) => CR.edit('움직임 크기', () => { c.motionAmt = v; }))) : null,
    field('색감', null, fxGrid(CR.FILTER_NAMES, c.filter, (v) => CR.edit('색감', () => { c.filter = v; }))),
    h('button', { class: 'btn ghost', style: { height: '28px', fontSize: '12px', alignSelf: 'flex-start' }, onclick: () => CR.edit('색감 모두', () => {
      CR.kept().forEach((x) => { x.filter = c.filter; });
    }) }, '이 색감을 모든 클립에'),
    h('div', { class: 'field' }, h('div', { class: 'lab' }, h('span', null, '블러'), blurV),
      slider({ label: '블러', min: 0, max: 40, value: c.blur, set: (v) => { c.blur = v; }, show: (v) => { blurV.textContent = String(v); } })),
    field('회전', c.rotate + '°', h('div', { class: 'row' },
      h('button', { class: 'btn', style: { flex: 1 }, onclick: () => CR.edit('회전', () => { c.rotate = (c.rotate + 270) % 360; }) }, I('rotL'), '왼쪽'),
      h('button', { class: 'btn', style: { flex: 1 }, onclick: () => CR.edit('회전', () => { c.rotate = (c.rotate + 90) % 360; }) }, I('rotR'), '오른쪽'))),
    h('div', { class: 'actions' },
      !isImg ? h('button', { class: 'btn', onclick: () => CR.split() }, I('scissors'), '재생 위치에서 자르기') : null,
      h('button', { class: 'btn danger', onclick: () => CR.deleteSel() }, I('trash'), isImg ? '빼기' : '지우기')),
    m && m.missing ? h('div', { class: 'errbox' }, '원본 파일을 찾을 수 없어요. 옮기거나 이름을 바꿨다면 원래 자리에 되돌려 주세요.') : null);
};

CR.inspectTrans = function (body, c) {
  const L = CR.layout();
  const i = L.list.indexOf(c);
  const next = L.list[i + 1];
  const nm = (x) => { const m = x && CR.media(x.mediaId); return m ? m.name.replace(/\.[^.]+$/, '') : '?'; };
  const cur = (c.trans && c.trans.type) || '';
  const durV = h('span', { class: 'v' }, ((c.trans && c.trans.dur) || 0.8).toFixed(1) + '초');
  const kinds = CR.TRANS.concat([['', '없음']]);
  CR.put(body, 
    h('div', { class: 'ititle' }, h('b', null, nm(c) + ' → ' + nm(next))),
    field('종류', null, fxGrid(kinds, cur, (k) => { CR.setTrans(c.id, k, c.trans && c.trans.dur); if (k) CR.select('trans', c.id); else CR.select('clip', c.id); })),
    cur && CR.P.auto ? h('button', { class: 'btn ghost', style: { height: '28px', fontSize: '12px', alignSelf: 'flex-start' }, onclick: () => CR.edit('넘기기 모두', () => {
      CR.kept().forEach((x) => { if (x.trans) x.trans.type = cur; });
    }) }, '모든 넘기기를 이걸로') : null,
    cur ? h('div', { class: 'field' }, h('div', { class: 'lab' }, h('span', null, '길이'), durV),
      slider({ label: '트랜지션 길이', min: 0.2, max: 2, step: 0.1, value: c.trans.dur, set: (v) => { c.trans.dur = v; }, show: (v) => { durV.textContent = v.toFixed(1) + '초'; } })) : null,
    h('p', { class: 'hint' }, '두 클립이 겹치면서 바뀌어요. 그만큼 전체 길이가 조금 짧아져요. 소리도 함께 자연스럽게 바뀌어요.'),
    h('div', { class: 'actions' }, h('button', { class: 'btn', onclick: () => CR.Player.seek(Math.max(0, L.starts[i + 1] - 1)) }, I('play'), '이 부분으로 가기')));
};

// ---------------------------------------------------------------- 자막 디자인 고르기 (1.6.0)
CR.CAP_SAMPLE_LABEL = { '꼬리표': '꿀팁', '이름': '민지', '번호': '1', '아래 작은 줄': 'Hello', '머리글': 'VLOG' };
/** 디자인 작은 그림 (장면 위에 예시 글자) — 디자인 · 색 · 종류마다 한 번만 그려요 */
CR.capThumbCache = new Map();
CR.capThumb = function (design, color) {
  const key = design + '|' + (color | 0) + '|' + (CR.Player.fontGen || 0);
  if (CR.capThumbCache.has(key)) return CR.capThumbCache.get(key);
  const d = CR.capDesign(design), W = 320, H = 180;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  const gr = ctx.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#4A5D8F'); gr.addColorStop(0.55, '#B98A82'); gr.addColorStop(0.56, '#3B3040'); gr.addColorStop(1, '#1C1A22');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  const pos = d.pos || (d.cat === 'title' ? 'center' : 'bottom');
  const x = { text: d.cat === 'title' ? '*제목* 예시' : '자막 *예시*', design, color, size: 'm', pos, label: d.label ? CR.CAP_SAMPLE_LABEL[d.label] || '' : '' };
  // 작은 칸에서도 모양이 잘 보이게: 글자만 크게 그려서 칸에 맞춰 넣어요 (위치는 위 · 가운데 · 아래만 따라요)
  try {
    if (d.full) { const r0 = CR.capRender(x, W, H); ctx.drawImage(r0.canvas, r0.x, r0.y); throw 0; }
    const r = CR.capRender(x, 640, 360);
    const k = Math.min(1, (W - 24) / r.w, (H * 0.7) / r.h), w = r.w * k, hh = r.h * k;
    const left = d.align === 'left' || d.full;
    const dx = d.full ? 0 : left ? 10 : (W - w) / 2;
    const dy = pos === 'top' ? 8 : pos === 'center' ? (H - hh) / 2 : H - hh - 8;
    ctx.drawImage(r.canvas, dx, dy, d.full ? W : w, hh);
  } catch (e) { /* 그리기 실패 = 장면만 */ }
  const url = cv.toDataURL('image/png');
  CR.capThumbCache.set(key, url);
  if (CR.capThumbCache.size > 400) CR.capThumbCache.delete(CR.capThumbCache.keys().next().value);
  return url;
};

CR.capSaved = () => ((CR.S.settings.ui || {}).capSaved || []).filter((s) => s && s.design);
CR.capSaveList = function (list) {
  return CR.api('/api/settings', { ui: { capSaved: list } }).then((s) => { CR.S.settings = s; CR.renderInspector(); })
    .catch((e) => CR.toast('저장하지 못했어요: ' + e.message, { bad: true }));
};
/** 이 글자의 모양을 프로젝트 기본으로 (새 자막 · 자동 자막이 이어 써요) */
CR.capRemember = function (x) {
  CR.P.capStyle = CR.P.capStyle || {};
  const o = {}; CR.STYLE_KEYS.forEach((k) => { if (k !== 'label') o[k] = x[k]; });
  CR.P.capStyle[x.kind] = o;
};

CR.inspectText = function (body, x) {
  const ta = h('textarea', { class: 'ta', 'aria-label': '글자 내용' });
  ta.value = x.text;
  ta.addEventListener('input', () => {
    if (!CR.live.before) CR.live.begin();
    x.text = ta.value;
    CR.renderTimeline(CR.V.tl);
    CR.Player.apply();
  });
  ta.addEventListener('change', () => CR.live.end('글자 고치기'));
  ta.addEventListener('keydown', (e) => e.stopPropagation());
  // 고른 낱말 강조: 고른 부분을 *별표*로 감싸요
  const emBtn = h('button', { class: 'btn mini', onmousedown: (e) => e.preventDefault(), onclick: () => {
    const a = ta.selectionStart, b = ta.selectionEnd;
    if (a === b) { CR.toast('강조할 낱말을 먼저 끌어서 고르세요'); return; }
    CR.edit('낱말 강조', () => { x.text = ta.value.slice(0, a) + '*' + ta.value.slice(a, b).replace(/\*/g, '') + '*' + ta.value.slice(b); });
  } }, '고른 낱말 강조');

  const d = CR.capDesign(CR.capDesignOf(x));
  const tab = CR.S.capTab || d.cat;
  const touch = () => { if (x.auto) x.auto = Object.assign({}, x.auto, { touched: true }); };
  const pick = (st, label) => CR.edit(label, () => {
    touch();
    const nd = CR.capDesign(st.design);
    x.design = nd.id; x.box = nd.id !== 'cinema';
    if (st.color !== undefined) x.color = st.color | 0;
    if (st.pos) x.pos = st.pos; else if (nd.pos) x.pos = nd.pos;
    if (st.size) x.size = st.size;
    if (st.anim) x.anim = st.anim; else if (nd.anim === 'type') x.anim = 'type'; else if (x.anim === 'type') x.anim = 'none';
    if (nd.label === '번호' && !x.label) x.label = '1';
    CR.capRemember(x);
  });
  let grid;
  if (tab === 'mine') {
    const saved = CR.capSaved();
    grid = saved.length ? h('div', { class: 'capgrid' }, saved.map((st) => h('div', { class: 'capt' + (st.design === x.design && (st.color | 0) === (x.color | 0) ? ' on' : '') },
      h('button', { class: 'pick', title: st.name, onclick: () => pick(st, '내 디자인 쓰기') }, h('img', { src: CR.capThumb(st.design, st.color), alt: '' }), h('span', null, st.name)),
      h('button', { class: 'del', title: '내 디자인에서 빼기', 'aria-label': st.name + ' 빼기', onclick: () => CR.capSaveList(CR.capSaved().filter((q) => q.id !== st.id)) }, '×'))))
      : h('p', { class: 'hint' }, '마음에 드는 모양을 만든 뒤 아래 「내 디자인으로 저장」을 누르면 여기 모여요. 다른 프로젝트에서도 바로 쓸 수 있어요.');
  } else {
    grid = h('div', { class: 'capgrid' }, CR.CAP_DESIGNS.filter((q) => q.cat === tab).map((q) => h('div', { class: 'capt' + (q.id === d.id ? ' on' : '') },
      h('button', { class: 'pick', title: q.name, onclick: () => pick({ design: q.id }, '자막 디자인') }, h('img', { src: CR.capThumb(q.id, q.id === d.id ? x.color : 0), alt: '' }), h('span', null, q.name)))));
  }
  const labelBox = d.label ? (() => {
    const inp = h('input', { class: 'tin', type: 'text', value: x.label || '', 'aria-label': d.label, placeholder: '비우면 안 보여요' });
    inp.addEventListener('input', () => { if (!CR.live.before) CR.live.begin(); x.label = inp.value; CR.Player.apply(); });
    inp.addEventListener('change', () => CR.live.end(d.label + ' 고치기'));
    inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') inp.blur(); });
    return field(d.label, null, inp);
  })() : null;
  const swatches = h('div', { class: 'capsw' }, CR.CAP_COLORS.map((c, i) => {
    const pal = CR.capPal(d, i);
    return h('button', { class: (x.color | 0) === i ? 'on' : '', title: c ? c.name : '원래 색', 'aria-label': c ? c.name : '원래 색',
      style: { background: 'linear-gradient(135deg,' + pal.a + ' 0 50%,' + pal.b + ' 50% 100%)' },
      onclick: () => CR.edit('자막 색', () => { touch(); x.color = i; CR.capRemember(x); }) });
  }));
  const kindName = x.kind === 'title' ? '제목' : '자막';
  // 1.7.0 자동 자막: 고른 까닭 · 빠르게 바꾸기 · 분위기 전체 바꾸기
  let autoBox = null;
  if (x.auto && x.kind === 'caption') {
    const mood = (CR.P.autoCap && CR.P.autoCap.mood) || x.auto.mood || 'auto';
    const base = CR.AUTO_BASE[mood] || 'basic';
    const altIds = [d.id, base !== d.id ? base : null, 'basic' !== d.id && 'basic' !== base ? 'basic' : 'slash'].filter((v, i, a) => v && a.indexOf(v) === i).slice(0, 3);
    autoBox = h('div', { class: 'field' },
      h('div', { class: 'why' }, h('b', { class: 't' }, x.auto.touched ? '직접 바꾼 자막이에요' : '이 디자인을 고른 까닭'),
        x.auto.touched ? '분위기 전체 바꾸기를 해도 이 자막은 그대로 둬요.' : x.auto.why),
      h('div', { class: 'alts' }, altIds.map((id, k) => h('div', { class: 'capt' + (id === d.id ? ' on' : '') },
        h('button', { class: 'pick', title: CR.capDesign(id).name, onclick: () => { if (id !== d.id) pick({ design: id, anim: id === base ? (mood === 'vlog' || mood === 'calm' ? 'fade' : 'none') : 'none' }, '자막 디자인'); } },
          h('img', { src: CR.capThumb(id, id === d.id ? x.color : 0), alt: '' }), h('span', null, k === 0 ? '지금' : id === base ? '기본 자막' : CR.capDesign(id).name))))),
      CR.P.texts.some((y) => y.auto && y.kind === 'caption') ? h('div', { style: { marginTop: '10px' } }, h('span', { class: 'lab2' }, '이 분위기 전체 바꾸기'),
        segPick(CR.AUTO_MOODS.map(([v, n]) => [v, v === 'info' ? '정보' : n]), mood, (v) => {
          const n = CR.autoRestyle(v);
          CR.toast(n ? '자막 ' + n + '개의 디자인을 「' + CR.AUTO_MOODS.find((m) => m[0] === v)[1] + '」 분위기로 다시 골랐어요' : '다시 고를 자동 자막이 없어요 (직접 바꾼 자막은 그대로)', { action: n ? CR.undo : null });
        }, 'small'),
        h('small', { style: { display: 'block', marginTop: '6px', color: 'var(--dim)', fontSize: '11px' } }, '받아쓴 글자는 그대로 두고 디자인만 다시 골라요. 직접 바꾼 자막은 건드리지 않아요.')) : null);
  }
  CR.put(body,
    field(kindName, null, ta, h('div', { class: 'emrow' }, h('small', null, '*별표*로 감싼 낱말은 강조돼요'), emBtn)),
    autoBox,
    field('디자인', null, segPick(CR.CAP_CATS, tab, (v) => { CR.S.capTab = v; CR.renderInspector(); }, 'small'), grid),
    labelBox,
    field('색', null, swatches),
    field('위치', null, segPick([['top', '위'], ['center', '가운데'], ['bottom', '아래']], x.pos, (v) => CR.edit('글자 위치', () => { x.pos = v; CR.capRemember(x); }))),
    field('크기', null, segPick([['s', '작게'], ['m', '보통'], ['l', '크게']], x.size, (v) => CR.edit('글자 크기', () => { x.size = v; CR.capRemember(x); }))),
    field('나타나기', null, segPick(CR.CAP_ANIMS, x.anim || 'none', (v) => CR.edit('나타나기', () => { touch(); x.anim = v; CR.capRemember(x); }), 'small')),
    h('div', { class: 'actions two' },
      h('button', { class: 'btn', onclick: () => {
        const n = CR.P.texts.filter((y) => y.kind === x.kind && y !== x).length;
        if (!n) { CR.toast('다른 ' + kindName + '이 없어요'); return; }
        CR.edit('모든 ' + kindName + '에 적용', () => {
          CR.P.texts.forEach((y) => { if (y.kind === x.kind) { ['design', 'color', 'anim', 'pos', 'size', 'box'].forEach((k) => { y[k] = x[k]; }); if (y.auto) y.auto = Object.assign({}, y.auto, { touched: true }); } });
          CR.capRemember(x);
        });
        CR.toast(kindName + ' ' + (n + 1) + '개를 모두 이 모양으로 바꿨어요', { action: CR.undo });
      } }, '모든 ' + kindName + '에 적용'),
      h('button', { class: 'btn', onclick: () => {
        const list = CR.capSaved();
        const name = d.name + (x.color ? ' · ' + CR.CAP_COLORS[x.color].name : '') + (list.some((q) => q.name.startsWith(d.name)) ? ' ' + (list.length + 1) : '');
        list.push({ id: 's' + CR.uid(), name, design: d.id, color: x.color | 0, anim: x.anim || 'none', pos: x.pos, size: x.size });
        CR.S.capTab = 'mine';
        CR.capSaveList(list.slice(-24)).then(() => CR.toast('「' + name + '」 저장했어요. 「내 디자인」에서 언제든 쓸 수 있어요'));
      } }, '내 디자인으로 저장')),
    field('종류', null, segPick([['title', '제목'], ['caption', '자막']], x.kind, (v) => CR.edit('글자 종류', () => {
      x.kind = v;
      Object.assign(x, CR.capStyleFor(v));
    }))),
    field('나오는 시간', null, h('div', { class: 'row' },
      numBox('시작', CR.round(x.start, 2), '초', (v) => CR.edit('글자 시간', () => { x.start = CR.round(Math.min(v, x.end - 0.2), 2); })),
      numBox('끝', CR.round(x.end, 2), '초', (v) => CR.edit('글자 시간', () => { x.end = CR.round(Math.max(v, x.start + 0.2), 2); })))),
    h('div', { class: 'actions' }, h('button', { class: 'btn danger', onclick: () => CR.deleteSel() }, I('trash'), '지우기')));
};

CR.inspectAudio = function (body, a) {
  const m = CR.media(a.mediaId);
  const volV = h('span', { class: 'v' }, Math.round(a.volume * 100) + '%');
  CR.put(body, 
    h('div', { class: 'ititle' }, h('b', null, m ? m.name : '?'), h('span', null, CR.short(a.out - a.in))),
    h('div', { class: 'field' }, h('div', { class: 'lab' }, h('span', null, '볼륨'), volV),
      slider({ label: '배경음악 볼륨', min: 0, max: 100, value: Math.round(a.volume * 100), set: (v) => { a.volume = v / 100; }, show: (v) => { volV.textContent = v + '%'; } })),
    field('페이드', null, h('div', { class: 'row' },
      numBox('인', a.fadeIn, '초', (v) => CR.edit('페이드 인', () => { a.fadeIn = CR.round(v, 2); }), { max: 20 }),
      numBox('아웃', a.fadeOut, '초', (v) => CR.edit('페이드 아웃', () => { a.fadeOut = CR.round(v, 2); }), { max: 20 }))),
    field('시작 위치', null, h('div', { class: 'row' },
      numBox('타임라인', CR.round(a.start, 2), '초', (v) => CR.edit('배경음악 위치', () => { const tot = CR.total(); a.start = CR.round(CR.clamp(v, 0, tot > 1 ? tot - 1 : Math.max(0, v)), 3); })),
      h('button', { class: 'btn', onclick: () => CR.edit('배경음악 위치', () => { a.start = CR.round(CR.S.t, 3); }) }, '재생 위치로'))),
    h('label', { class: 'check' }, (() => { const cb = h('input', { type: 'checkbox', checked: !!a.keep });
      cb.addEventListener('change', () => CR.edit(cb.checked ? '영상 끝나도 음악 계속' : '영상 끝나면 음악도 끝', () => { if (cb.checked) a.keep = true; else delete a.keep; })); return cb; })(),
      '영상이 끝나도 음악 계속 (뒤는 검은 화면)'),
    h('p', { class: 'hint' }, a.keep ? '영상이 끝난 뒤에도 음악이 끝까지 나와요. 그동안 화면은 검게 나오고, 글자는 넣을 수 있어요.'
      : '영상보다 길면 영상이 끝날 때 함께 끝나요. 끝부분은 페이드 아웃으로 부드럽게 줄어들어요.'),
    h('div', { class: 'actions' },
      h('button', { class: 'btn', onclick: () => CR.split() }, I('scissors'), '재생 위치에서 자르기'),
      h('button', { class: 'btn danger', onclick: () => CR.deleteSel() }, I('trash'), '지우기')));
};

CR.inspectProject = function (body) {
  const P = CR.P;
  const L = CR.timing(CR.kept());
  const name = h('input', { class: 'tin', type: 'text', value: P.name, 'aria-label': '프로젝트 이름' });
  name.addEventListener('change', () => { const v = name.value.trim() || '새 프로젝트'; CR.edit('이름 바꾸기', () => { P.name = v; }); });
  name.addEventListener('keydown', (e) => { if (e.key === 'Enter') name.blur(); e.stopPropagation(); });
  CR.put(body, 
    field('프로젝트 이름', null, name),
    field('화면 비율', null, segPick([['16:9', '가로 16:9'], ['9:16', '세로 9:16'], ['1:1', '1:1']], P.aspect, (v) => CR.edit('화면 비율', () => { P.aspect = v; }))),
    field('화면 맞춤', null, segPick([['fit', '전체 보이기'], ['fill', '꽉 채우기']], P.fit, (v) => CR.edit('화면 맞춤', () => { P.fit = v; }))),
    h('p', { class: 'hint' }, '비율이 다른 영상은 ‘전체 보이기’면 검은 띠가 생기고, ‘꽉 채우기’면 가장자리가 잘려요.'),
    P.media.some((m) => m.kind === 'image') ? field('사진', null,
      h('label', { class: 'check' }, (() => { const cb = h('input', { type: 'checkbox', checked: P.bgBlur }); cb.addEventListener('change', () => CR.edit('흐린 배경', () => { P.bgBlur = cb.checked; })); return cb; })(), '빈 곳은 사진을 흐리게 채우기'),
      h('label', { class: 'check' }, (() => { const cb = h('input', { type: 'checkbox', checked: P.photoFrame }); cb.addEventListener('change', () => CR.edit('흰 액자', () => { P.photoFrame = cb.checked; })); return cb; })(), '흰 액자 테두리')) : null,
    field('소리 고르게 (오디오 컴프레서)', null, segPick(CR.AUDIO_COMP_NAMES, P.audioComp || '', (v) => CR.edit('소리 고르게', () => { if (v) P.audioComp = v; else delete P.audioComp; }))),
    h('p', { class: 'hint' }, '작은 소리는 키우고 큰 소리는 눌러서 전체 소리 크기를 고르게 맞춰요. 말소리 · 음악이 들쭉날쭉할 때 좋아요. 미리보기에서도 바로 들려요.'),
    CR.timelineBeats().beats.length ? field('박자 효과', null, h('div', { class: 'chips2' }, CR.BEATFX.map(([k, label]) =>
      h('button', { class: P.beatFx[k] ? 'on' : '', onclick: () => CR.edit('박자 효과', () => { P.beatFx[k] = !P.beatFx[k]; }) }, label)))) : null,
    h('div', { class: 'facts', style: { padding: '10px 12px' } },
      h('div', null, h('small', null, '길이'), h('b', null, CR.short(CR.spanOf(P, L.total)))),
      h('div', null, h('small', null, '클립'), h('b', null, String(L.list.length))),
      h('div', null, h('small', null, '글자'), h('b', null, String(P.texts.length)))),
    h('p', { class: 'hint' }, CR.T('타임라인에서 클립 · 글자 · 배경음악을 누르면 여기서 자세히 바꿀 수 있어요.\nSpace 재생 · ⌘B 자르기 · ⌫ 지우기 · ⌘Z 되돌리기')));
};

// ---------------------------------------------------------------- 컷 편집만 아래쪽

CR.renderQuick = function () {
  const box = CR.V.qbottom;
  if (!box) return;
  box.innerHTML = '';
  const host = h('div');
  const sel = CR.S.sel;
  const selClip = sel && sel.type === 'clip' && CR.findSel(sel);
  CR.put(box, host, h('div', { class: 'qactions' },
    h('button', { class: 'btn big solid', onclick: () => CR.split() }, I('scissors'), '여기서 자르기 ', h('span', { class: 'kbd', style: { color: 'inherit', opacity: .7 } }, CR.T('⌘B'))),
    selClip && selClip.removed
      ? h('button', { class: 'btn big', onclick: () => CR.restoreClip(selClip.id) }, I('restore'), '선택한 조각 되살리기')
      : h('button', { class: 'btn big', disabled: !selClip, onclick: () => CR.deleteSel() }, I('trash'), '선택한 조각 지우기 ', h('span', { class: 'kbd' }, CR.T('⌫'))),
    h('button', { class: 'btn big ghost', disabled: !CR.hist.undo.length, onclick: () => CR.undo() }, I('undo'), '되돌리기'),
    h('button', { class: 'btn big ghost', title: '말소리가 없는 부분 찾기', onclick: () => {
      const list = CR.findSilences();
      if (!list.length) return CR.toast('1초 넘게 조용한 곳이 없어요');
      CR.cutSilences(list);
    } }, I('silence'), '무음 자동 컷'),
    h('div', { class: 'grow' }),
    h('span', { class: 'hint' }, '재생 위치에서 자르고, 필요 없는 조각을 눌러 지우세요')));
  requestAnimationFrame(() => CR.renderQuickStrip(host));
};

// ---------------------------------------------------------------- 상태 줄

CR.status = function () {
  const s = CR.V.status;
  if (!s || !CR.P) return;
  s.innerHTML = '';
  const P = CR.P;
  const L = CR.layout();
  const nameBtn = h('span', { class: 'name', title: '눌러서 이름 바꾸기', onclick: () => CR.rename() }, P.name);
  let info;
  if (L.quick) {
    const gone = P.clips.filter((c) => c.removed).length;
    info = '조각 ' + P.clips.length + '개 · ' + gone + '개 지움 · 남는 길이 ' + CR.human(L.kept);
  } else {
    info = '클립 ' + L.list.length + '개 · 길이 ' + CR.human(CR.total());
  }
  const saved = CR.S.settings.autoSave === false ? (CR.S.saved ? '저장됨' : CR.T('저장 안 됨 · ⌘S')) : (CR.S.saved ? '자동 저장됨' : '저장 중…');
  s.append(h('span', null, nameBtn, ' · ' + saved + ' · ' + info), h('span', { class: 'made' }, 'made by. Nevertheless_D'));
};

CR.rename = function () {
  CR.ask('프로젝트 이름', CR.P.name, (v) => { v = v.trim(); if (v) CR.edit('이름 바꾸기', () => { CR.P.name = v; }); });
};

// ---------------------------------------------------------------- 처음 화면

CR.renderHome = async function () {
  const v = CR.V.home;
  v.innerHTML = '';
  const recent = h('div', { class: 'recent' });
  const left = h('div', { class: 'left' },
    h('div', { class: 'brand' }, CR.logoSVG(), h('div', null, h('h1', null, 'CUT', h('b', null, 'ROAD')), h('p', { class: 'tag' }, '가볍게 자르고, 붙이고, 바로 내보내는 영상 편집기'))),
    h('div', { class: 'dropbig' },
      h('div', { class: 'ic' }, I('film')),
      h('div', { style: { textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '4px' } },
        h('b', null, '영상을 여기에 끌어다 놓으세요'), h('p', null, '영상 MOV · MP4 · 소리 MP3 · WAV · M4A · 사진 JPG · PNG · HEIC')),
      h('div', { class: 'actions', style: { marginTop: '4px' } },
        h('button', { class: 'btn primary big', style: { height: '38px', fontSize: '14px' }, onclick: () => CR.startNew() }, '새 프로젝트'),
        h('button', { class: 'btn big', style: { height: '38px', fontSize: '14px' }, onclick: async () => {
          try { const r = await CR.native('open', {}); if (r.paths && r.paths.length) CR.startNew(r.paths); } catch (e) { CR.toast(e.message, { bad: true }); }
        } }, '파일 선택…'),
        h('button', { class: 'btn big', style: { height: '38px', fontSize: '14px' }, onclick: async () => {
          try {
            const r = await CR.native('open', {});
            if (r.paths && r.paths.length) { CR.P = CR.newProject(); CR.P.mode = 'quick'; CR.hist = { undo: [], redo: [] }; CR.S.sel = null; CR.S.t = 0; CR.go('editor'); CR.importPaths(r.paths); }
          } catch (e) { CR.toast(e.message, { bad: true }); }
        } }, I('scissors'), '컷 편집만 하기')),
      h('button', { class: 'btn big', style: { height: '42px', fontSize: '14px', borderColor: 'var(--accent)', fontWeight: 600, marginTop: '2px' }, onclick: () => CR.openAutoMake() },
        I('photo'), '사진 + 음악으로 영상 만들기'),
      h('button', { class: 'btn big', style: { height: '38px', fontSize: '14px' }, onclick: () => CR.openCompress() }, I('shrink'), '용량 줄이기 (영상 압축)')),
    h('div', { class: 'keys' },
      CR.WIN ? null : h('span', null, h('span', { class: 'kbd', style: { color: 'var(--sub)' } }, CR.T('⌘N')), ' 새 프로젝트'),
      h('span', null, h('span', { class: 'kbd', style: { color: 'var(--sub)' } }, CR.T('⌘I')), ' 가져오기'),
      h('span', null, h('span', { class: 'kbd', style: { color: 'var(--sub)' } }, CR.T('⌘,')), ' 설정'),
      h('div', { class: 'grow' }),
      h('button', { class: 'btn ghost', style: { height: '26px', fontSize: '12px' }, onclick: () => CR.openSettings() }, I('gear'), '설정')));
  const right = h('div', { class: 'right' }, h('h2', null, '최근 프로젝트'), recent);
  CR.put(v, h('div', { class: 'home' }, left, right),
    h('div', { class: 'statusbar' }, h('span', null, '버전 ' + (CR.S.settings.build || '') + (CR.S.updateText ? ' · ' + CR.S.updateText : '')), h('span', { class: 'made' }, 'made by. Nevertheless_D')));
  let list = [];
  try { list = (await CR.api('/api/projects')).projects || []; } catch (e) { /* 엔진 준비 중 */ }
  if (!list.length) recent.appendChild(h('div', { class: 'none' }, '아직 프로젝트가 없어요.\n영상을 끌어다 놓거나 ‘새 프로젝트’를 눌러 시작하세요.'));
  list.slice(0, 30).forEach((p) => {
    const more = h('button', { class: 'more', 'aria-label': '더 보기' }, I('more'));
    const card = h('div', { class: 'rcard', onclick: (e) => { if (!more.contains(e.target)) CR.openProject(p.id).catch((er) => CR.toast(er.message, { bad: true })); } },
      h('div', { class: 'th', style: p.thumb ? { backgroundImage: 'url(' + p.thumb + ')' } : {} }, h('span', null, CR.short(p.duration || 0))),
      h('div', { class: 'tx' }, h('b', null, p.name), h('small', null, CR.when(p.updatedAt) + (p.mode === 'quick' ? ' · 컷 편집' : ''))),
      more);
    more.addEventListener('click', (e) => {
      e.stopPropagation();
      CR.menu(e.clientX, e.clientY, [
        { label: '열기', icon: 'film', run: () => CR.openProject(p.id) },
        { label: '지우기', icon: 'trash', danger: true, run: () => CR.confirm('‘' + p.name + '’ 프로젝트를 지울까요?', '영상 파일은 지워지지 않아요. 프로젝트(편집 내용)만 지워요.', '지우기', async () => {
          await CR.api('/api/project/delete', { id: p.id });
          CR.renderHome();
        }) },
      ]);
    });
    recent.appendChild(card);
  });
};
