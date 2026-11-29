> **이 파일을 읽은 Claude는 작업이 끝날 때마다 이 파일을 업데이트할 것.**
> (구조가 바뀌면 「구조」, 새로 정한 것은 「결정 사항」, 한 일·남은 일은 「진행 사항」에 적고 커밋·푸시까지 할 것)

# CUTROAD — 프로젝트 노트

가볍고 간단한 영상 편집기. macOS (Apple Silicon) · Windows 10/11 (1.3.0~). made by. Nevertheless_D
사용자는 개발자가 아니에요. 한국어로 쉽게 설명하고, 터미널 사용을 요구하지 말 것. 결과물은 더블클릭으로 쓸 수 있게.

---

## 진행 사항

작업이 중간에 끊기면 아래 체크리스트에서 **처음으로 체크 안 된 항목부터** 이어서 하면 돼요.

- [x] 0. 기능 정하기 · 디자인 시안 (2026-10-31, 사용자 "이걸로 확정")
- [x] 1. 저장소 뼈대 (이 파일, CLAUDE.md, VERSION, .gitignore, 아이콘)
- [x] 2. 엔진(Go): 화면 · 설정 · 프로젝트 저장 · 미리보기용 파일 보내기 · 자동 업데이트 · 진단 (MSROAD 에서 가져옴)
- [x] 3. 앱 껍데기(Swift): Dock 앱 · 지킴이 · 메뉴 · 끌어다 놓기 · 파일 정보 · 썸네일 · 파형 · 내보내기 · 자동 자막
- [x] 4. 화면(웹): 처음 화면 · 전체 편집 · 컷 편집만 · 내보내기 · 자동 자막 · 설정 (리눅스 Chromium 에서 확인)
- [x] 5. 맥 빌드 서버에서 빌드 · 시험 통과 (build=ok · smoke=ok, 34/34)
- [x] 6. 사용 가이드 이미지 · 내려받기 zip · v1.0.0 출시 (2026-10-31)
- [ ] 7. 사용자 맥에서 확인 (자동 자막 권한 창 · 실제 영상)
- [x] 8. 1.1 시안 확정: 사진 + 음악으로 영상 만들기 (스타일 7 · 효과 모음) — 2026-10-31
- [x] 9. 1.1.0 맥 시험 통과(41/41) · 출시 (2026-10-31)
- [x] 10. Windows 판 (1.3.0): 엔진이 영상 처리(Go + ffmpeg · whisper) · 화면 안 파일 고르기 · Wine 시험 (2026-11-03)
- [ ] 11. 사용자 Windows PC 에서 확인 (PC 보호 창 · 영상 도구 받기 · 실제 내보내기 속도 · 자동 자막)
- [x] 12. 1.6 시안 확정: 자막 디자인 30가지 (2026-11-28, 사용자 "이대로 확정")
- [x] 13. 1.6.0 제작: capstyle.js · 고르기 패널 · 맥/Windows 그림 얹기 · ⌫ 뒤로 가기 · 리눅스 시험
- [x] 14. 맥 빌드 서버 시험 54개 통과(X5e · X5f 포함) · 1.6.0 출시 (맥 · Windows, 2026-11-28)
- [x] 15. 1.7 시안 확정: 자동 자막 꾸미기 (2026-11-29, 사용자 "확정")
- [x] 16. 1.7.0 제작: autostyle.js · 자동 자막 창 · 고른 까닭 · 분위기 전체 바꾸기 · 리눅스 시험
- [x] 17. 맥 빌드 서버 시험 54개 통과 · 1.7.0 출시 (맥 · Windows, 2026-11-29)

## 구조

```
app/Info.plist            앱 정보 (음성 인식 사용 이유 · 영상/소리 파일 열기)
app/AppIcon.svg · .png    아이콘 원본 (빌드할 때 icns 로 바꿔요)
app/shell/main.swift      Dock 앱 · 엔진 켜고 끄기 · 메뉴 · 창 · 끌어다 놓기 · 화면과 주고받기(Bridge)
app/shell/Media.swift     파일 정보(probe) · 썸네일 · 파형 (cache/wave 에 저장)
app/shell/Render.swift    프로젝트 → AVMutableComposition + 직접 만든 Compositor(방향 · 회전 · 맞춤 · 블러 · 페이드 · 트랜지션 · 글자)
app/shell/Export.swift    MP4(H.264+AAC, AVAssetWriter) · GIF(ImageIO) · 컷 편집만(Passthrough, 안 되면 다시 인코딩) · 작업 목록(Jobs)
app/shell/Captions.swift  자동 자막: 영상 소리만 m4a 로 → SFSpeechRecognizer → 줄 나누기
app/shell/Photos.swift   사진 폴더 읽기 · 사진 정보/미리보기 JPG(cache/img) · 음악 박자 찾기(Accelerate FFT, cache/beats)
app/shell/Compress.swift  용량 줄이기(Compressor) · 소리 고르게(AudioComp · Dynamics) — 1.5.0
app/shell/TestTools.swift 시험용 명령 (--test-sample · --test-export · --test-frame …)
engine/                   Go 엔진: main.go(경로 · 설정 · 프로젝트 · /api/media) · projects.go · update.go · supervise.go · diag.go · compress.go(Windows 용량 줄이기)
engine/web/               화면: index.html · css/app.css · js/{util,win,model,capstyle,player,timeline,panels,dialogs,compress,main}.js · fonts/
engine/web/js/autostyle.js 자동 자막 꾸미기 — 받아쓴 줄마다 디자인 고르기(규칙) · 소리 크기 · 장면 밝기 · 고른 까닭
engine/web/js/capstyle.js 자막 디자인 30가지 — 자막 그림은 여기 한 곳에서만 그려요(canvas). 미리보기 · 내보내기(PNG) 모두 이 그림
scripts/                  build-mac.sh · ci-mac.sh · smoke-mac.sh · release.sh · publish-download.sh · feed.py · guide.py
docs/                     guide.html → CUTROAD_사용가이드.png · guide-win.html → CUTROAD_Windows_사용가이드.png (scripts/guide.py)

Windows 판 (1.3.0~, 엔진이 영상 처리 — CR.native → POST /api/native)
engine/launcher_windows.go  CUTROAD.exe 실행기: 엔진 복사(%LOCALAPPDATA%\CUTROAD\bin) · 켜기 · Edge/Chrome 앱 창
engine/platform.go          isWindows · uiOS(CUTROAD_FAKE_OS) · engineNative(CUTROAD_NATIVE=engine)
engine/nat.go               /api/native 나누기 · 작업(Job) · 화면 안 파일 고르기 /api/fs/* · 끌어다 놓기 /api/drop
engine/tools.go             ffmpeg 8.0.1(고정 · sha256, 처음 켤 때) · whisper-cli(exe 안) · 받아쓰기 모델 ggml-small(처음 쓸 때)
engine/media.go             probe(ffprobe) · 썸네일(키프레임) · 파형 · 미리보기 사본(HEVC · PCM → 720p H.264)
engine/photos.go            사진 폴더 · 정보(EXIF 방향 · 날짜) · 미리보기 JPG, HEIC 는 ffmpeg
engine/beats.go             박자 찾기 (Photos.swift Beats 와 같은 계산)
engine/plan.go              spec → 클립 · 시간 계산 · 박자 효과 · 움직임 (Render.swift Plan 과 같음)
engine/render.go            장면 그리기 · 넘기기 · MP4(libx264) · GIF(palette) · 컷 편집만(키프레임이면 복사) · 소리 필터
engine/imgops.go · text.go  그림 연산(이동 · 흐림 · 색 행렬 · 섞기) · 글자(IBM Plex Sans KR Bold, assets/)
engine/captions.go          자동 자막: 영상 소리 → 16kHz WAV → whisper-cli -ml 1 -sow → 줄 묶기(Captions.swift 와 같은 규칙)
engine/web/js/win.js        Windows 화면: 고르기 창 · 끌어다 놓기 · 영상 도구 준비 막대 · 단축키 Ctrl 표시(CR.T)
scripts/build-win.sh        CUTROAD.exe(go-winres 아이콘) → releases/CUTROAD-win-<v>.zip · latest-win.json · download/CUTROAD-Windows.zip
scripts/build-whisper-win.sh whisper.cpp → engine/assets/whisper-cli.exe (MinGW 정적, 시스템 DLL 만 씀)
```

## 결정 사항

- **디자인(확정)**: 그래파이트 작업실 느낌(다크 기본, 라이트도), 강조색 주황 `#FF5A1F`(라이트 `#E5480E`) = 재생 위치.
  트랙 색: 영상 파랑 `#4D86FF` · 영상 소리 청록 `#4FD1C5` · 배경음악 초록 `#6BD38A` · 자막/텍스트 보라 `#A78BFA`.
  글꼴: 로고 Archivo(넓게 118%, 800), 본문 IBM Plex Sans KR(400/600/700), 타임코드 JetBrains Mono — 모두 OFL, 앱 안에 넣음.
  아이콘: 두 클립을 주황 재생 위치 막대가 가르는 모양. ROAD(길) 그림은 쓰지 않음(사용자 요청).
  화면 배치: 위 도구 · 왼쪽 미디어 · 가운데 미리보기 · 오른쪽 속성 · 아래 타임라인(자막 · 영상 · 영상 소리 · 배경음악) · 맨 아래 상태 줄(made by).
- **기능**: 컷편집, 페이드 인/아웃(영상+소리), 볼륨, 블러, 트랜지션(디졸브 · 검은 화면 · 와이프 · 밀어내기), 실행 취소,
  텍스트 · 자막, 배경음악, 속도(0.5~2배), 화면 비율(16:9 · 9:16 · 1:1) · 맞춤 · 회전, 내보내기 프리셋, 오디오 파형, 자동 자막,
  무음 구간 찾기/자르기, **컷 편집만** 모드(사용자 추가 요청).
- **가져오기**: MOV · MP4 · MP3 · WAV · M4A (사용자 요청). **내보내기**: MP4(H.264, 어디서나 재생) + **움짤 GIF**(사용자 요청).
  프리셋: 고화질 1080p · 4K · 용량 작게 720p · 세로 9:16 · 움짤 GIF · 원본 그대로. 컷 편집만 = 원래 화질 그대로(다시 인코딩 없음).
- 영상 처리는 웹이 아니라 맥 내장 기능(Swift)으로. ffmpeg 같은 큰 엔진은 넣지 않음(가볍게).
- 미리보기는 웹(<video> 두 개 A/B + Web Audio)으로 흉내 내고, 결과는 Render.swift 가 같은 계산으로 만듦.
- 볼륨은 0~100% (AVAudioMix 가 100% 넘게는 못 함).
- 트랜지션은 겹치는 방식(iMovie 처럼): 길이 = min(설정, 앞 클립/2, 뒤 클립/2), 그만큼 전체가 짧아짐.
- 엔진 주소 47931 (MSROAD 47917 과 겹치지 않게).

## 작업 기록
- 2026-11-29 v1.7.0 — 사용자 요청: "영상에 맞춰 자동으로 자막 디자인을 써서 자막 제작, 완전 자동화". 시안(자동 자막 창 · 다 만든 뒤 · 규칙 표) → 확정.
  · 화면에서만 하는 일(맥 · Windows 네이티브 변경 없음). 자동 자막 창 = 언어 · 한 줄 길이(기본 24자) · 자막 분위기 5(알아서 · 브이로그 · 예능 · 정보 · 강좌 · 감성) · 알아서 꾸미기 6가지 켜고 끄기.
    「받아쓰고 꾸미기 시작」→ 기존 자막이 있으면 먼저 바꿀지 묻고 → 받아쓰기 → CR.autoBuild → 바로 타임라인(되돌리기 한 번) → 요약 알림(기본 · 예능 · 말풍선 · 번호 · 체크 · 제목 · 엔딩 개수).
    예전의 '받아쓴 문장 미리 고치기' 단계는 없앴어요(완전 자동, 고치기는 타임라인에서).
  · 규칙(CR.autoPick, autostyle.js 위쪽 정규식): 처음 10초 인사 → 큰 제목, 마지막 15초 인사 → 엔딩, 먼저/첫째/다음으로/마지막으로 → 번호 단계(번호 자동, 90초 넘게 끊기면 1부터),
    준비물 · 챙겨 → 체크 카드, 감탄(와 · 대박 · 헐 …로 시작 · 느낌표 · 목소리가 중앙값×1.45 넘게 큼) → 노랑 예능 + 톡(세 글자 이하면 만화 효과), 질문(? · ~까 · ~나요 …) → 말풍선,
    나머지 = 분위기 기본(CR.AUTO_BASE; '알아서'는 장면 밝기 0.55 넘으면 흰 바 사선, 0.12 아래면 네온, 그 밖은 기본 상자). 튀는 자막(FLASHY)은 연달아 3번까지.
    밝은 장면(0.72 넘음)에서 상자 없는 하얀 글자(영화 자막 · 엔딩 · 유리)는 기본 상자로. 강조: 숫자+단위 · 진짜/완전/정말/제일/최고/엄청/너무/대박 (정보 분위기 2개, 나머지 1개).
  · 소리 크기 = 그 줄 구간 파형(CR.cache.waves) 큰 쪽 30% 평균, 장면 밝기 = 그 순간 타임라인 썸네일의 아래 절반 밝기(32×18 로 줄여서).
  · 자막에 auto = { mood, why(고른 까닭), raw(받아쓴 글자), styled(꾸민 글자), level, lum, touched } 저장. 속성 칸 맨 위에 '이 디자인을 고른 까닭' + 빠르게 바꾸기 3칸(지금 · 기본 자막 · 하나 더) + '이 분위기 전체 바꾸기'(CR.autoRestyle: 글자 그대로 · touched 는 그대로).
    디자인 · 색 · 나타나기를 직접 바꾸거나 '모든 자막에 적용'하면 touched. 마지막 분위기 · 켜고 끈 것은 프로젝트(P.autoCap)와 설정(ui.autoMood · ui.autoOpts)에 기억.
  · 타임라인 자막 칸 툴팁에 디자인 이름 + 나타나기. 가이드 ⑤에 '자동 자막 꾸미기'.
  · 시험(리눅스 Chromium + CR.mock): 9줄 예시 → 큰 제목 · 기본 · 노랑 예능(와) · 말풍선 · 만화(헉) · 번호 1 · 2 · 강조(3천 원) · 엔딩, 요약 알림, 분위기 '정보'로 바꾸기, 직접 바꾼 자막은 '예능'으로 바꿔도 그대로, 되돌리기, 창 다크 · 라이트.
- 2026-11-28 v1.6.0 — 사용자 요청: 따로 꾸미지 않아도 쓸 수 있는 자막 디자인(참고 사진: 꼬리표 바 · 노란 알약 · 흰 바 사선 · 반짝 선). 시안 15 → 사용자 "30개로" → 확정.
  · 30가지 = 자막바 14(기본 상자 · 흰 바 사선 · 꼬리표 바 · 노란 알약 · 네온 · 뉴스 하단 · 말풍선 · 검정 띠 · 인터뷰 이름표 · 반투명 유리 · 타자 입력 · 체크 카드 · 번호 단계 · 두 언어),
    예능 8(예능 외곽선 · 노랑 예능 · 파스텔 알약 · 메모 테이프 · 형광펜 · 스티커 · 만화 효과 · 분홍 말풍선), 제목 8(영화 자막 · 큰 제목 · 반짝 강조 · 보라 띠 제목 · 레트로 제목 · 노을빛 글자 · 장소 표시 · 엔딩).
  · **그리는 곳은 capstyle.js 하나**: CR.capRender(x, W, H) → canvas + 화면 안 위치. 미리보기는 그 canvas 를 그대로 얹고(player.texts),
    내보낼 때는 CR.capImages 가 결과 크기(CR.outSize)로 PNG 를 그려 /api/textimg(엔진, Support/cache/text/<sha>.png, 30일 지나면 지움)에 맡긴 뒤
    spec.texts[i] 에 img · fx · fy · fw · fh(왼쪽 위 기준 비율) · anim · chars 를 붙여요. Render.swift(TextArt.picture) · text.go(loadTextImage)는 그림을 비율대로 놓기만.
    img 가 없으면(예전 spec · 시험) 예전 글자 그리기 그대로(별표는 빼고).
  · 글자 저장 필드: design · color(0 원래 색, 1 파랑 · 2 초록 · 3 분홍 · 4 흑백 = CR.CAP_COLORS {a 진한, b 밝은}) · label(꼬리표/이름/번호/아래 작은 줄/머리글 — 디자인마다 뜻이 다름) · anim.
    예전 글자: box 있음 = basic(기본 상자), 없음 = cinema(영화 자막). text 안의 *별표* = 강조(화면 · SRT · 타임라인에는 별표 없이, CR.capPlain).
  · 나타나기 CR.textAnim = Render.swift TextAnim = text.go textAnim (톡 0.35초 backOut 0.6→1 · 스르륵 0.45초 · 올라오기 0.4초 화면 높이 5% · 타자 = 글자 수×0.05초(0.4~1.5) 동안 왼쪽부터 드러남). 사라질 때는 바로.
  · 고르기 패널(오른쪽 속성): 자막바/예능/제목/내 디자인 칸, 작은 그림(CR.capThumb), 꼬리표 칸(디자인에 있을 때만), 색 5, 위치 · 크기 · 나타나기,
    「모든 자막(제목)에 적용」, 「내 디자인으로 저장」(설정 ui.capSaved, 24개까지, 모든 프로젝트 공통). 고른 모양은 P.capStyle[kind] 로 기억 → 새 자막 · 자동 자막이 이어 씀.
  · 글꼴 추가(OFL, engine/web/fonts): Black Han Sans(검은고딕) · Jua(주아) — 화면에서만 씀(그림으로 내보내니 맥/Windows 에 따로 넣지 않음). 그리기 전에 CR.capFontsReady 로 불러요.
  · ROAD 공통 기능: ⌫ = 뒤로 가기(고른 게 있으면 지우기 먼저, 없으면 처음 화면, 글 칸 · 한글 조합 중 · 메뉴/대화 상자 열림은 그대로), ⌘[ 도 같음. 로고 툴팁 · 단축키 창 · 가이드에 적음.
    창 옮기기: CUTROAD 는 보통 제목 막대(fullSizeContentView 아님)라 맥이 직접 옮겨요 → DragStrip 필요 없음.
  · 시험: 리눅스 Chromium(30가지 갤러리 · 고르기 패널 다크/라이트 · 꼬리표 · 색 · 나타나기 · 내 디자인 저장 · 고른 낱말 강조 · capImages→/api/textimg · ⌫ 3가지),
    Go(textAnim 이 화면 값과 같음 · 그림 위치/크기 비율 · 타자/톡/올라오기 · 실제 꼬리표 바 PNG 얹기). 맥 smoke X5e(파랑 바 색) · X5f(타자 시작 직후 오른쪽 안 보임) 추가.
- 2026-11-07 v1.5.0 — 사용자 요청: 영상 컴프레서(용량 줄이기) · 오디오 컴프레서. 사용자 결정: 모드는 카톡 보내기용 · 크기 직접 정하기 · 화질 위주로 조금만,
  여러 파일 한 번에, 편집한 영상 내보내기에도 용량 선택지.
  · 용량 계획은 화면 한 곳(compress.js CR.sizePlan)에서만 계산: 결과 크기(W×H) · 영상/소리 비트레이트 · 예상 크기. 맥/Windows 는 받은 값대로 만들기만.
    카톡 = 280MB 목표(한도 300MB) · 1080p 까지 · 0.07bpp 상한, 크기 정하기 = 목표×0.94 예산 · 0.1bpp 상한, 화질 위주 = 원본 비트레이트의 60%(HEVC 45%) · 0.1bpp 상한.
    화질이 너무 낮아지면(0.035bpp 아래) 짧은 변을 2160→1440→1080→720→540→480→360 으로 낮춤. HEVC 는 같은 화질에 0.6배.
    목표 크기를 넘으면 비트레이트를 (목표/결과×0.93)배로 한 번 더 만들어 같은 파일을 바꿈(replace). 이미 작으면 건너뜀.
  · 용량 줄이기 창(처음 화면 버튼 · 파일 메뉴): 원본 옆에 ‘이름 (작게).mp4’, 폴더에 못 쓰면 동영상 폴더. 창에 끌어다 놓기 됨(CR.onModalDrop).
    맥 Compress.swift: AVVideoComposition(돌리기 · 크기 · BT.709, HDR→SDR) → AVAssetWriter(H.264/HEVC). Windows compress.go: ffmpeg libx264 바로(autorotate).
    HEVC 는 맥에서만 고를 수 있음(하드웨어). 맥은 AVVideoDataRateLimitsKey 가 없어서(빌드 오류) 평균 비트레이트 + 다시 만들기로 맞춤.
  · 내보내기 창 「용량」: 보통 · 카톡 보내기용 · 크기 정하기 · 조금만 줄이기 (+맥 HEVC) → out.vbps/abps/maxShort/codec. 보통이면 예전과 똑같이.
  · 소리 고르게(오디오 컴프레서): 프로젝트 설정 끔/약하게/보통/강하게 (P.audioComp). 값 표 CR.AUDIO_COMP 하나를 spec.audioComp 로 보내 세 곳이 같은 값:
    미리보기 Web Audio DynamicsCompressor(무릎 6dB) → 보정 → 리미터(-1dB), 맥 Dynamics(직접 계산, 두 채널 같이, 봉우리 기준),
    Windows acompressor(knee 2 = 6dB, peak, link max) + alimiter(0.891, level=disabled). 내보내기만, 자동 자막 · 컷 편집만은 원래 소리.
  · 고친 것: 맥에서 내보낼 때마다 저장 폴더에 결과와 같은 크기의 숨김 사본(.XXXX.cutroad-part.mp4.sb-…)이 남던 문제(1.0~).
    내보내기 · 용량 줄이기 끝에 지우고(Exporter.cleanup), 엔진이 켤 때 저장 폴더 · 동영상 폴더의 1시간 넘은 사본을 지움(cleanupPartLeftovers).
  · 시험: 리눅스 Go(줄이기 · 다시 만들기 replace · 돌린 영상 세로로 · 내보내기 960×540 + 소리 고르게), Chromium 화면(창 · 예상 크기 · 내보내기 out 값),
    맥 X5d · Z1~Z6 추가.
- 2026-11-07 v1.4.0 — 사용자 요청: 영상이 끝난 뒤에도 음악이 계속 나오게.
  · 배경음악마다 「영상이 끝나도 음악 계속 (뒤는 검은 화면)」 켜기/끄기(오른쪽 패널, 기본 끔 — 예전 프로젝트는 그대로). 저장 필드 audio[].keep.
  · 전체 길이 = 영상 끝(vEnd)과 keep 음악 끝 중 늦은 쪽. 같은 계산이 세 곳: model.js CR.spanOf/CR.audioEnd · Render.swift Plan.timing/audioEnd · plan.go timing/audioEnd.
    keep 음악도 시작은 영상 안이어야 함(start < vEnd). keep 이 아닌 음악은 예전처럼 영상 끝에서 끝남.
  · 영상 뒤 = 검은 화면 + 글자(제목 · 자막 넣을 수 있음). 박자 효과는 영상 부분만. GIF · 자동 자막은 영상 부분만(소리 없음/클립 소리만).
  · 맥: 영상 트랙 뒤에 빈 구간 + 레이어 없는 Instruction(검은 화면). Windows: frameAt 이 vEnd 뒤면 검은 화면.
  · 화면: 타임라인 영상 줄에 「검은 화면」 빗금 구간, 길이 표시 · 끝으로 · 재생 · 내보내기 길이 모두 전체 길이.
  · 시험: 리눅스 Go 내보내기(4초 영상 + 1초부터 10초 음악: 켬 11초 · 끔 4초, 7.5초 장면 = 검은 화면 + 글자, 6~9초 소리 있음),
    Chromium 화면(켜기 → 길이 20→35초, 검은 화면 구간, 20초 넘어서 재생 계속). 맥 시험 X5b(10.5초) · X5c 추가.
- 2026-11-07 v1.3.1 — 사용자 제보(맥): 배경음악을 넣었더니 영상 끝 뒤에 놓여 음영 처리 · 재생 안 됨 · 재생 막대가 그쪽으로 못 감 · 끌어 옮길 수도 없음.
  원인: 「배경음악」은 앞 음악 끝에 이어 붙이는데, 앞 음악이 영상 끝 근처에서 끝나면 새 음악이 영상 끝 뒤(안 들리는 곳)에 놓임.
  타임라인 너비도 영상 길이까지만이라 삐져나간 음악이 화면 밖으로 잘려 잡을 수 없었음.
  · 새 음악: 영상이 5초(짧은 영상은 절반)도 안 남으면 처음(0초)부터 (CR.addBGM).
  · 타임라인 너비/화면 맞춤 = 영상 끝과 배경음악 끝 중 긴 쪽 → 삐져나간 음악도 보이고 잡을 수 있음.
  · 음악 시작은 영상 끝 1초 전까지만(끌기 · 시작 위치 입력 둘 다). 음영 부분에 「앞으로 끌어 옮기세요」 안내.
  · 리눅스 Chromium 시험: 2:21 영상 + 2:20 음악 + 새 음악 → 0초에 놓임, 영상 뒤 음악 보임 · 오른쪽 끌기 막힘(140.5초).
- 2026-11-03 v1.3.0 — 사용자 요청: 영상 편집 프로그램 Windows 용. 사용자 결정: 영상 도구(ffmpeg)는 처음 켤 때 자동으로 받기,
  자동 자막은 처음 쓸 때 정확한 모델(약 490MB) 받기. 맥 판은 그대로(엔진만 같이 씀, 맥에는 글꼴 · whisper 를 넣지 않음).
  · 맥의 Swift 영상 처리를 Go 로 옮김: 장면마다 같은 순서(움직임 → 흐린 배경 → 블러 → 색감 → 필름 → 페이드 → 넘기기 10 → 박자 효과 → 글자),
    영상은 ffmpeg 가 클립별로 잘라 RGBA 로 보내고, 결과는 ffmpeg libx264(bt709, 비트레이트 = 맥과 같은 식) · GIF 는 palettegen/paletteuse.
  · 소리: ffmpeg 필터(atrim · atempo · volume 식으로 페이드/넘기기 크로스페이드 · adelay · amix normalize=0 · apad).
  · 컷 편집만: 모든 컷이 키프레임에서 시작하고 형식이 같으면 concat 복사('원본 그대로'), 아니면 원래 크기로 다시 만듦.
  · whisper.cpp 공식 Windows 판은 VC++ 런타임이 필요해서 MinGW 정적 빌드로 exe 안에 넣음(3.9MB). v1.9.4~ 는 공식 zip 이 없음.
  · Edge/Chrome 은 HEVC · PCM 을 못 열 수 있어서 /api/media 가 미리보기 사본(720p H.264)을 만들어 줌.
  · Edge 앱 창에서 Ctrl+N · Ctrl+Shift+N 은 브라우저가 가져가서 새 프로젝트 단축키는 Windows 에서 안 보여 줌.
  · 시험: 리눅스(실제 ffmpeg · whisper) 내보내기 5종(효과 · 사진 세로 · GIF · 컷 편집 복사/다시 만들기) 장면 그림 확인,
    자동 자막(한국어 espeak · 영어 jfk), 화면(고르기 창 · 내보내기 · 자막 · 단축키 · 사진 만들기). Wine 에서 실제 CUTROAD.exe:
    ffmpeg 설치 · probe(HEVC · HEIC · 한글 경로) · 썸네일 · 파형 · 박자 · 미리보기 사본 · 내보내기 · 자동 자막(모델 → whisper) 통과.
  · 속도(이 서버 2코어): 1080p 12초 단순 = 13.7초, 효과 많은 10초 = 40초. 보통 PC(8코어)는 이보다 빨라요.
- 2026-11-02 v1.2.1 — 사용자 제보: Spotlight 에 CUTROAD 가 둘(응용 프로그램 + 백업 폴더). 이전 버전 보관본(되돌리기용)을
  Support/backup → Support/backup.noindex 로 옮기고(.noindex = Spotlight 가 찾지 않음), 옮길 때 · 업데이트 · 되돌리기 뒤
  lsregister -u 로 '다음으로 열기' 목록에서도 빼요. 엔진이 켜질 때 예전 backup 폴더를 알아서 옮겨요(migrateBackup).
- 2026-11-02 같은 고침을 다른 ROAD 앱에도 적용 · 맥 시험(A1b) 통과 · 출시: MSROAD 1.3.4, SROAD 1.1.1, YTROAD 1.2.1, MPBROAD 1.1.2, ValoROAD 1.0.4,
  MFROAD 1.0.4, FINDEROAD 1.0.2, LIBROAD 1.2.1. CVTROAD 는 개발 중단 · 앱 삭제 상태라 건드리지 않음. road-mac-app 스킬에 규칙 추가 제안.
- 2026-11-02 v1.2.0 — 사용자 요청: 자동 편집이 너무 똑같다 → 사람이 만든 것처럼.
  · CR.sections: 마디별 소리 크기 변화(앞뒤 4마디 평균 차 > 0.12, 4~16마디)로 구간을 나누고 도입/전개/절정/쉬어 가기/마무리로 분류.
  · CR.arrange: 구간마다 컷 길이 묶음(CR.PATTERNS, 예: 절정 [2,2,4,2,2,4] · [1,1,2,2,2,4]) → 자연스러운 컷 →
    구간별로 원래 컷 수 비율대로 사진 수를 나눠 합치기/나누기(절정은 늘 더 빠르게). 사진이 너무 많으면 고르게 골라 씀(used).
  · CR.planEffects: 같은 구간 안은 대부분 바로 컷, 구간이 바뀌는 곳만 넘기기(절정으로 = 번쩍 · 확대 · 빙글 짧게,
    쉬어 가기/마무리로 = 디졸브 · 흐리게 · 검은 화면 길게, 전개 = 밀어내기 · 와이프 · 원형), 움직임은 방향을 번갈아,
    세로 사진은 위아래 · 확대, 몰아치기 컷은 멈춤/툭 확대, 첫 컷 확대 · 마지막 컷 축소, 구간별 움직임 크기(motionAmt).
  · 박자 효과: 펄스는 절정 구간에서만(pulseIn), 번쩍은 절정 첫 박 + 두 마디마다, 흔들림은 절정에서.
  · 화면: 만들기 창에 음악 흐름 띠 + '다른 리듬'(씨앗만 바꿈), 타임라인 박자 줄에 구간 이름, 속성에 '움직임 크기', 구간 표시.
  · 클립에 role {sec, burst} 저장 → '효과 다시 섞기'도 같은 흐름 규칙으로.
- 2026-10-31 v1.1.1 — 사용자 제보: 사진 영상을 타임라인에서 재생하면 노래가 계속 끊김(내보내기는 정상).
  원인: 사진만 있는 구간은 화면 시계(rAF, 한 번에 최대 0.25초)로 시간을 셌는데, 화면이 잠깐 멈추면 시계가 늦어지고
  배경음악과 0.3초 넘게 어긋날 때마다 음악을 되감아서(seek) 소리가 끊겼어요. 고침: 기준 시계 = 영상이 있으면 영상,
  사진만 있으면 재생 중인 배경음악(Player.bgmClock). 음악은 영상이 기준일 때만 0.5초 넘게 어긋나면 맞춰요.
  리눅스 Chromium 시험(0.9초마다 0.35초 멈춤, 8초): 되감기 5번 → 0번, 화면-음악 차이 중앙값 0.001초.
- 2026-10-31 v1.1.0 사진 + 음악으로 영상 만들기 (사용자 요청, 시안 확정 후):
  · 사진: 폴더(하위 포함, 2000장까지) → probe 로 크기(방향 반영) · 찍은 날짜(EXIF) · 1600px 미리보기 JPG · 200px 작은 그림.
    사진 클립 = media.kind 'image', 클립 길이 = out − in. 내보낼 때는 64→320×180 검은 '바탕 영상'(cache/base-v2.mov)을 트랙에 깔고
    Compositor 가 사진 파일을 직접 그려요 (Builder.baseAsset 을 붙잡아 둬야 함: 놓치면 insertTimeRange -12780).
  · 박자: 스펙트럼 변화량 → 자기상관(120 BPM 쪽 가중치) → 90 BPM 아래로 잡히면 두 배 확인 → 박자 위치 · 강박 · 박자별 크기 · 절정.
    배경음악 항목(a.beats)에 음악 기준 시각으로 저장, CR.timelineBeats() 가 타임라인 시각으로 바꿔요(음악을 옮겨도 맞게).
  · 자동 배치 CR.arrange: 분위기별 기본 박자 수(잔잔 8 · 보통 4 · 신나게 2) × 소리 크기(크면 ½, 작으면 ×2) → 박자 칸에 반올림.
    넘기기는 박자 경계 가운데에 오도록 클립 길이 = 칸 + 앞뒤 넘기기/2.
  · 효과(미리보기 CSS = 내보내기 Core Image 같은 값): 움직임 8(CR.motion/Effects.motion), 색감 8(CSS filter 행렬 그대로),
    넘기기 10(dissolve fadeblack flash wipe slide circle zoom spin blur blinds), 박자 효과 3(펄스 · 번쩍 · 흔들림),
    흐린 배경(bgBlur) · 흰 액자(photoFrame) · 오른쪽 아래 글자(pos 'br').
  · 미리보기 구조: stage > fx(박자) > slot(넘기기) > look(블러 · 색감 · 페이드) > [bgfill, video/img, vign].
  · 화면: 만들기 창(CR.openAutoMake), 만든 뒤 안내 줄(효과 다시 섞기 · 다시 만들기), 타임라인 '박자' 줄 · 끝 끌면 박자에 붙음,
    속성: 사진 보이는 시간(2·4·8박) · 움직임 · 색감 · '모든 클립에', 프로젝트: 흐린 배경 · 액자 · 박자 효과.
- 2026-10-31 v1.0.0 출시. 맥 빌드 서버 시험 34개 통과: 파일 정보 · 파형 · 썸네일, 1080p/세로/GIF/컷 편집(원본 그대로) 내보내기,
  결과 길이(트랜지션 겹침 계산) · 글자 · 디졸브 · 블러 장면 그림 확인, Dock 앱 켜기/끄기/고장 재시작/업데이트 뒤 다시 열기.
  앱 크기 13MB. 알게 된 것: 맥 ImageIO 는 GIF 머리를 'GIF87a'로 적음(정상), 맥 파일 이름은 한글이 NFD 라 시험에서 NFC 로 비교.
- 2026-10-31 디자인 확정 → v1.0.0 제작 시작. 리눅스 Chromium(@sparticuz/chromium)으로 화면 시험: 처음 화면 · 가져오기 · 자르기 ·
  트랜지션 · 글자 · 무음 구간 · 내보내기 창 · 자동 자막 창 · 컷 편집만 · 설정 · 라이트/다크 · 재생(영상 두 개 번갈아).
