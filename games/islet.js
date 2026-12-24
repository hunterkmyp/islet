// games/islet.js — 꼬마 섬마을 (육각 타일 판): 육각 타일을 맞대어 놓아 섬마을을 넓혀 가는 게임
//   타일 한 장의 여섯 변마다 풀밭 · 숲 · 집 · 밭 · 물 · 기찻길 중 하나. 이웃 변과 같은 종류로 맞추면 점수, 여섯 변을 다 맞추면 완벽(+타일)
//   서바이벌: 오른쪽 타일 더미가 떨어지면 끝 / 무한: 더미가 줄지 않음 · 테마(초원 · 벚꽃 · 단풍 · 설원)는 새 게임마다 바뀜
//   모드: 서바이벌(별 목표) · 무한(섬 6개 보관) · 오늘의 섬(연속 일수) — 하던 판은 모드마다 game.islet.slots 에 따로 저장 · 섬 도감(opts.dex)
//   땅 무늬: games/islet/tex-0~3.js (Gemini 로 만든 그림을 이음매 없는 256px 무늬로 가공)
//   그래픽: games/racer3d/three3d.js (three.js 0.170.0, MIT) · 그림은 모두 코드로 만듦 · 대사 games/islet/dlg.js · 소리 games/islet/sfx.js (CC0)
//   예전 격자판 판: TotalLocalTool-Game\Little\islet-격자판-백업.js
"use strict";
(function () {
    const BASE = ((document.currentScript && document.currentScript.src) || "").replace(/[^/]*$/, "");
    const SAVE = "game.islet.save", OPTS = "game.islet.opts", SLOTS = "game.islet.slots", STAR = [1500, 3000, 5000], INFMAX = 6, S3 = Math.sqrt(3), TOP = 0.3, START = 40;
    const DIRS = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];   // 변 k 의 이웃 (변 k 는 30+60k 도 쪽)
    const TN = { G: "풀밭", F: "숲", H: "집", W: "밭", R: "물", T: "기찻길" };
    const UI = { G: "#8fd06a", F: "#2f7a4a", H: "#c8573a", W: "#f0c040", R: "#4aa8e0", T: "#8a8078" };
    const WALL = [0xf6e7c8, 0xf2c6b4, 0xcfe3f2, 0xfff1a8, 0xe8d0b0, 0xf7d9e8], ROOF = [0xd8574a, 0x4a78c8, 0x8a5a3a, 0x3a4250, 0xc8483a];
    const HWALL = [WALL, [0xfaf4e6, 0xf4ead8, 0xfff8ec, 0xf0e0d0], [0x9a6a42, 0x8a5a36, 0xa87848, 0x94643e], [0x8a5a3e, 0xa86a48, 0xd0b898, 0xb8503e, 0x5a7a96]], HROOF = [ROOF, [0x5c6876, 0x6c7886, 0x54646e, 0x5a7688, 0x9a5048], [0x6e7a3a, 0xa8542a, 0x7a4a2a, 0xc08038], [0x8a4a3a, 0x4a5a70, 0x5a4436, 0x3a5a52]];   // 테마별 집 벽 · 지붕 색
    const FIELD = [0xf0c040, 0xe8a030, 0xb080d0, 0xf0d870, 0xe07a3a];
    // 덧붙인 대사: 날씨 · 섬(계절) · 강 · 밭 · 기차 · 양 (dlg.js 의 1,500줄에 없던 상황)
    const SAYX = {
        x_rain: ["비가 토독토독 내려요.", "우산 쓰고 나왔어요!", "빗소리가 참 듣기 좋아.", "장화 신고 첨벙첨벙!", "비 냄새가 나는 날이야.", "빗방울이 지붕을 두드려요.", "처마 밑에서 잠깐 쉴래요.", "창가에서 비 구경 중이에요.", "비 온 뒤엔 땅이 단단해져!", "웅덩이에 동그라미가 퐁퐁!", "따뜻한 국물이 생각나요.", "비 오는 날엔 부침개지!", "옷이 다 젖어 버렸어~", "오늘은 집에서 책 읽을까?", "비가 언제쯤 그치려나?", "빗물에 길이 반들반들해.", "우산 색깔이 다들 예뻐요!", "비 오는 섬도 운치 있네.", "감기 조심하세요!", "개구리가 좋아할 날씨야."],
        x_blizzard: ["눈보라다! 얼른 들어가자!", "앞이 하얘서 안 보여요!", "목도리 단단히 둘렀어요.", "바람에 볼이 꽁꽁 얼겠어.", "벽난로 앞이 최고야!", "문이 얼어붙기 전에 가자!", "털모자가 날아갈 뻔했어!", "이런 날엔 따끈한 수프지!", "내일은 눈 치우기 바쁘겠네.", "창밖이 온통 새하얘요!", "눈이 옆으로 날려요!", "발자국이 금세 사라지네."],
        x_cloud: ["하늘이 조금 흐리네요.", "비가 오려나? 우산 챙길까?", "구름이 두껍게 끼었어요.", "흐린 날은 차분해서 좋아.", "해가 구름 뒤에 숨었네.", "선선해서 걷기 편해요.", "오늘은 하늘이 회색빛이야.", "구름 덕에 눈이 편해요.", "바람에 비 냄새가 섞였어.", "흐려도 우리 섬은 예뻐요!"],
        x_spring0: ["들판이 끝없이 푸르러요!", "풀 냄새가 참 싱그러워.", "바람에 풀이 물결쳐요.", "클로버 네 잎 찾아볼까?", "초원에 드러눕고 싶어!", "들꽃이 여기저기 피었네.", "풀밭 위를 달려볼까요?", "오늘도 섬이 초록초록해!", "나무 골조 집이 정겨워요.", "창가 꽃이 활짝 피었어요."],
        x_blossom: ["벚꽃이 활짝 피었어요!", "분홍 꽃잎이 흩날려요~", "꽃잎이 어깨에 내려앉았어!", "벚나무 아래가 명당이야.", "온 섬이 분홍빛으로 물들었네.", "봄바람이 살랑살랑 불어요.", "기와지붕에 꽃잎이 쌓였어.", "꽃비가 내리는 것 같아!", "봄이 왔구나, 봄이 왔어!", "꽃구경 온 이웃이 많네요.", "꽃잎 띄운 차 한잔할까?", "이 봄이 오래 갔으면!"],
        x_autumn: ["단풍이 울긋불긋 예뻐요!", "낙엽 밟는 소리가 바스락~", "은행잎을 책갈피로 쓸까?", "가을바람이 선선하네요.", "군고구마 냄새가 나요!", "장작을 넉넉히 패 두었어.", "통나무집이 아늑해요.", "호박이 탐스럽게 익었네!", "낙엽을 한데 모아볼까?", "온 숲이 붉게 물들었어.", "따끈한 차가 어울리는 계절!", "밤 주우러 갈까요?"],
        x_snow: ["온 세상이 새하얘요!", "눈 밟는 소리가 뽀드득!", "눈사람 만들러 갈까요?", "입김이 하얗게 나와요.", "처마에 고드름이 달렸네!", "손난로를 꼭 쥐고 있어요.", "지붕에 눈이 소복이 쌓였어.", "얼음집 안은 의외로 아늑해!", "눈싸움 한판 할래요?", "털모자가 참 따뜻해요.", "벽난로에 장작을 더 넣자!", "썰매 타기 딱 좋은 눈이야!"],
        x_river: ["강물이 졸졸 흘러가요.", "강가에 앉아 쉬었다 갈까?", "오리가 둥둥 떠다녀요!", "물이 맑아서 바닥이 보여.", "물고기가 첨벙 뛰었어요!", "강물 소리에 마음이 편해져.", "물길 따라 걸어볼까요?", "종이배를 띄워볼까?", "나루터에서 만나요!", "강바람이 살랑 불어와요."],
        x_field: ["올해 농사가 풍년이에요!", "밭고랑이 가지런하네요.", "수확할 날이 기다려져!", "허수아비 하나 세워둘까?", "흙냄새가 구수해요.", "밭일은 해도 해도 끝이 없네.", "농부님 솜씨가 대단해요!", "곡식이 쑥쑥 자라고 있어.", "갓 거둔 채소가 최고지!", "밭 구경만 해도 배불러요."],
        x_snowfield: ["밭이 눈 이불을 덮었네.", "봄이 오면 씨를 뿌려야지.", "눈 덮인 밭고랑이 예뻐요.", "밭도 겨울잠을 자나 봐.", "눈이 많이 와야 풍년이래!", "농부님도 겨울엔 쉬셔야지.", "겨울 밭은 조용하네요.", "눈 밑에서 보리가 자란대!"],
        x_train: ["기차가 칙칙폭폭 지나가요!", "기차 타고 한 바퀴 돌까?", "기적 소리가 들릴 것 같아.", "객차 색깔이 참 예뻐요!", "기관사님, 안녕하세요!", "기찻길 옆은 늘 활기차요.", "다음 기차는 언제 올까?", "연기를 뿜으며 달려가네!", "기차에 손 흔들어 줄까요?", "철길이 어디까지 이어질까?"],
        x_sheep: ["양들이 옹기종기 모였네.", "양털이 폭신폭신해 보여!", "매애~ 하고 인사하네요.", "양이 몇 마리인지 세어볼까?", "양 떼가 느릿느릿 걸어가.", "양털 스웨터 입고 싶다!", "양이 나를 쳐다봤어요!", "저 양은 졸린가 봐요."],
    };
    const TMP_LINES = ["오늘 바람 좋네!", "우리 섬 최고!", "산책하기 좋은 날"];
    const load = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } };
    const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
    const key = (q, r) => q + "," + r, hx = (q) => 1.5 * q, hz = (q, r) => S3 * (r + q / 2);
    // 섬 테마 (도르프로만틱의 바이옴): 의뢰를 이룬 수에 따라 열림. g = [바닷속, 모래, 풀1, 풀2, 풀3], tree = 나무 색, fall = 흩날리는 것(꽃잎 · 낙엽 · 눈)
    const THEMES = [
        { name: "초원", need: 0, g: [0xd9c58e, 0xf0dca0, 0x8fd06a, 0x74c05a, 0x5fa850], tree: [0x4aa86a, 0x3c9a5a, 0x5ab870, 0x6ac06a], fall: null },
        { name: "벚꽃", need: 2, g: [0xd9c58e, 0xf4e0c0, 0xa8d880, 0x90cc78, 0x7cc070], tree: [0xffb7d5, 0xff9ec4, 0xffd0e4, 0xf78fb8], fall: 0xffc0dc },
        { name: "단풍", need: 4, g: [0xd0b880, 0xe8d098, 0xc8c060, 0xb8a850, 0xa89444], tree: [0xe8703a, 0xd8483a, 0xf0b030, 0xc85a2a], fall: 0xe88a3a },
        { name: "설원", need: 6, g: [0xc8d0d8, 0xe8eef4, 0xf4f8fc, 0xe4ecf4, 0xd4e0ec], tree: [0x3c7a5a, 0x4a8a6a, 0xdfeee8, 0x2f6a4c], fall: 0xffffff },
    ];
    // 하루 흐름: 시각(0~24)마다 하늘 · 안개 · 하늘빛 · 해빛 · 바다 색 (사이는 부드럽게 섞음)   [시, 하늘, 하늘빛(위), 하늘빛(아래), 하늘빛 세기, 해빛 색, 해빛 세기, 바다]
    const KF = [[0, 0x101a44, 0x7f92d8, 0x2c2c48, 0.95, 0xa8bcff, 0.95, 0x1a4478], [5, 0x222c60, 0x7f92d8, 0x2c2c48, 0.95, 0xa8bcff, 0.85, 0x205088], [6.5, 0xf0a880, 0xffd0b0, 0x7a6a60, 1.0, 0xffb480, 1.3, 0x6a90b8],
        [8.5, 0xa8d8f0, 0xf4f8ff, 0x8a8a74, 1.5, 0xffeccb, 2.9, 0x3a9cd8], [16, 0x9fd4f2, 0xf4f8ff, 0x8a8a74, 1.5, 0xffeccb, 3, 0x3a9cd8], [17.5, 0xf2a070, 0xffd8c0, 0x80706c, 1.25, 0xffa868, 2.7, 0x8a8cc4], [18.5, 0xd8708a, 0xe8b4cc, 0x64546c, 1.15, 0xff9480, 1.9, 0x7a6ab4],
        [19.5, 0x4a4a8a, 0x9a9ad0, 0x34344e, 1, 0xb4a0e0, 1, 0x2a549c], [21, 0x101a44, 0x7f92d8, 0x2c2c48, 0.95, 0xa8bcff, 0.95, 0x1a4478], [24, 0x101a44, 0x7f92d8, 0x2c2c48, 0.95, 0xa8bcff, 0.95, 0x1a4478]];
    const SECH = [10, 2.5, 0];   // 게임 속 1시간 = 현실 초 (0 = 멈춤) → 하루 4분 · 1분 · 멈춤
    const SPEEDN = ["보통(하루 4분)", "빠르게(하루 1분)", "멈춤"];
    const phaseOf = (h) => (h >= 5 && h < 11 ? "morning" : h >= 11 && h < 17 ? "day" : h >= 17 && h < 20 ? "evening" : "night");
    const PHN = { morning: "아침", day: "낮", evening: "저녁", night: "밤" };
    const SNDV = { pop: 0.5, pop2: 0.5, bird1: 0.22, bird2: 0.22, bell: 0.4, door: 0.5, splash: 0.45, wave: 0.08, wind: 0.12, chime: 0.1 };   // 소리별 기본 크기
    function loadScript(src) { return new Promise((ok, bad) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => bad(new Error(src + " 를 불러오지 못했습니다.")); document.head.appendChild(s); }); }
    let libP = null;
    const lib = () => libP || (libP = (window.R3D_THREE ? Promise.resolve() : loadScript(BASE + "racer3d/three3d.js")).then(() => (window.ISLET_DLG ? 0 : loadScript(BASE + "islet/dlg.js").catch(() => 0))).then(() => (window.ISLET_SFX ? 0 : loadScript(BASE + "islet/sfx.js").catch(() => 0))));

    // ---- 타일 만들기: 변 여섯 개의 종류 (이어진 묶음으로)
    function genTile(rf) {
        const r = rf || Math.random, pickW = (bag) => { let t = 0; for (const b of bag) t += b[1]; let x = r() * t; for (const b of bag) { x -= b[1]; if (x <= 0) return b[0]; } return bag[0][0]; };
        const base = [["G", 4], ["F", 4], ["H", 3.5], ["W", 3]], e = new Array(6), n = r() < 0.3 ? 1 : r() < 0.7 ? 2 : 3, st = Math.floor(r() * 6);
        const cuts = n === 1 ? [6] : n === 2 ? [[3, 3], [2, 4], [4, 2], [1, 5], [5, 1]][Math.floor(r() * 5)] : [[2, 2, 2], [1, 2, 3], [3, 2, 1], [1, 1, 4], [2, 1, 3]][Math.floor(r() * 5)];
        let k = st; for (const c of cuts) { const t = pickW(base); for (let i = 0; i < c; i++) e[k++ % 6] = t; }
        const x = r();
        if (x < 0.24) { const t = x < 0.12 ? "T" : "R", a = Math.floor(r() * 6), d = r() < 0.45 ? 3 : r() < 0.8 ? 2 : 1; e[a] = t; e[(a + d) % 6] = t; if (t === "R" && r() < 0.25) e[(a + 1) % 6] = t; }
        return { e: e.join(""), s: Math.floor(r() * 1e9) };
    }
    const rot = (e, n) => { n = ((n % 6) + 6) % 6; return e.slice(6 - n) + e.slice(0, 6 - n); };   // 시계 방향으로 n 칸 돌림

    let sfx2P = null;
    const HUBBAR = !(window.GameHub && window.GameHub.web);   // 웹 껍데기(index.html)는 GameHub.web = true — 그때만 손잡이 자리를 비우지 않음
    function start(api) {
        if (!sfx2P) sfx2P = loadScript(BASE + "islet/sfx2.js").catch(() => 0);
        const el = api.el;
        const wrap = document.createElement("div"); wrap.style.cssText = "position:relative;flex:1;width:100%;height:100%;min-height:360px;overflow:hidden;background:#8ec9ee;user-select:none;";
        const glc = document.createElement("canvas"); glc.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;display:block;touch-action:none;";
        const ui = document.createElement("div"); ui.style.cssText = "position:absolute;inset:0;pointer-events:none;font-family:inherit;color:#2a2635;";
        ui.innerHTML = `
<div data-info style="position:absolute;left:12px;top:10px;padding:8px 14px;border-radius:12px;background:rgba(255,255,255,.85);font-size:20px;font-weight:700"></div>
<div data-msg style="position:absolute;left:50%;top:12px;transform:translateX(-50%);padding:8px 16px;border-radius:12px;background:rgba(42,38,53,.85);color:#fff;font-size:19px;display:none;white-space:nowrap"></div>
<div data-bub style="position:absolute;inset:0"></div>
<div data-gain style="position:absolute;transform:translate(-50%,-100%);padding:4px 10px;border-radius:10px;font-size:18px;font-weight:800;white-space:nowrap;display:none;box-shadow:0 2px 6px rgba(0,0,0,.15)"></div>
<button type="button" data-rl aria-label="왼쪽으로 돌리기" style="position:absolute;transform:translate(-50%,-50%);width:46px;height:46px;padding:0;border:none;border-radius:50%;background:rgba(255,255,255,.94);box-shadow:0 2px 8px rgba(0,0,0,.3);font-size:28px;font-weight:800;line-height:46px;color:#2a2635;cursor:pointer;pointer-events:auto;touch-action:manipulation;display:none">⟲</button>
<button type="button" data-rr aria-label="오른쪽으로 돌리기" style="position:absolute;transform:translate(-50%,-50%);width:46px;height:46px;padding:0;border:none;border-radius:50%;background:rgba(255,255,255,.94);box-shadow:0 2px 8px rgba(0,0,0,.3);font-size:28px;font-weight:800;line-height:46px;color:#2a2635;cursor:pointer;pointer-events:auto;touch-action:manipulation;display:none">⟳</button>
<div data-pile style="position:absolute;right:14px;bottom:14px;width:190px;padding:12px;border-radius:16px;background:rgba(255,255,255,.9);text-align:center;font-size:16px;line-height:1.45">
  <canvas data-cur width="170" height="150" style="width:170px;height:150px"></canvas>
  <div data-pilet></div>
</div>
<div data-bar style="position:absolute;left:50%;bottom:12px;transform:translateX(-50%);display:flex;gap:6px;padding:8px;border-radius:16px;background:rgba(255,255,255,.85);pointer-events:auto"></div>
<div data-ov style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);max-height:92%;overflow:auto;box-sizing:border-box;padding:22px 28px;border-radius:18px;background:rgba(255,255,255,.96);box-shadow:0 6px 24px rgba(0,0,0,.25);font-size:19px;line-height:1.6;text-align:center;pointer-events:auto;display:none;max-width:760px"></div>`;
        const vig = document.createElement("div"); vig.style.cssText = "position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 48%,rgba(20,30,70,0) 58%,rgba(20,30,70,.2) 100%)"; wrap.appendChild(glc); wrap.appendChild(vig); wrap.appendChild(ui); el.appendChild(wrap);
        const q = (s) => ui.querySelector(`[data-${s}]`);
        const opts = Object.assign({ low: false, bestS: 0, vm: 0.3, vs: 1 }, load(OPTS, {}));
        const okW = (w) => !!(w && Array.isArray(w.tiles) && w.tiles.length && w.tiles.every((t) => t && typeof t.e === "string") && w.cur && w.cur.e && w.next && w.next.e);   // 깨진 저장 데이터는 버림
        const W0 = load(SAVE, null), fresh = !(okW(W0) && W0.v === 2);
        let W = fresh ? null : W0;
        const tiles = new Map(), undo = [], keys = {}, bubbles = [], floats = [], pops = [], recentL = [], lastPlay = {}, bufs = {};
        let alive = true, raf = 0, last = 0, T, renderer, scene, cam, hemi, sun, waterM, slotM, slotR, glowM, beamM, beamW = [], glowW = 0, markM, ghost, fallM, fallA = [], gulls = [], G = {}, mat, ac = null;
        let curRot = 0, hover = null, ghostKey = "", gain = null, msgT = 0, saveT = 0, errMsg = "", tod = 9, tspeedI = 0, prevHour = 9, ambT = 4, waveT = 8, bubT = 6, lastPlace = 0, combo = 0, comboT = 0, ovKeys = null, pileKey = "", cA = null, cB = null;
        const camS = { tx: 0, tz: 0, yaw: 0.6, pitch: 0.85, dist: 20 };
        let winM, smokeM, rainM, rainA = [], chimW = [], millW = [], millM, flitM, flits = [], flitP = [], townT = [], woodT = [], grassT = [], watT = [], ducks = [], duckM, fishM, splM, fishA = [], splA = [], fishT = 3, fwM, fwA = [], balloons = [], decoMode = false, decoBtn = null, wx = "clear", wxT = 40 + Math.random() * 40, wxF = 0, actT = 0;
        const WXN = { clear: "맑음", cloud: "흐림", rain: "비" }, DECOS = ["bench", "flowers", "fountain", "statue", "gazebo", "flag"], DECON = { bench: "벤치", flowers: "꽃밭", fountain: "분수", statue: "동상", gazebo: "정자", flag: "깃발" };
        const LMS = [["H", 5, "plaza", "광장"], ["H", 10, "market", "시장"], ["H", 16, "tower", "시계탑"], ["W", 6, "gmill", "큰 풍차"], ["F", 8, "elder", "천년나무"]];   // 합체: 같은 종류가 이만큼 이어지면 가운데 타일에 큰 건물
        const ACT = { man: { l: [], want: 0, pool: "town" }, cat: { l: [], want: 0, pool: "town" }, dog: { l: [], want: 0, pool: "town" }, deer: { l: [], want: 0, pool: "wood" }, bird: { l: [], want: 0, pool: "wood" }, sheep: { l: [], want: 0, pool: "grass" } };
        const VEH = { train: { l: [], ty: "T", want: 0, pool: [], sp: 0.85 }, boat: { l: [], ty: "R", want: 0, pool: [], sp: 0.3 } }, WAGC = [0x4a78c8, 0xf0c040, 0x4aa86a, 0xff8a30, 0x8a5ac8], FLYC = [0xffffff, 0xfff1a8, 0xff9ac8, 0x9ad0ff, 0xffb060];
        const SKIN = [0xf6cfa8, 0xf0c090, 0xffdcc0, 0xd8a070, 0xb87a50, 0xf2c8a4], HATC = [0xf0d890, 0xe8c878, 0xfff0c0, 0xd8b068, 0xc8d8a0, 0xf4e4b0];
        const ACOL = { man: [0xd8574a, 0x4a78c8, 0x4aa86a, 0xe0a030, 0x8a5ac8, 0xff7eb6, 0x3a4250, 0xffffff], cat: [0xe8923a, 0x8a8a94, 0x3a3a42, 0xf4f0e8, 0xf0d8a0], dog: [0xc89060, 0x8a5a3a, 0xf4f0e8, 0xd8b078], deer: [0xb8804a, 0xa87040, 0xc89058], bird: [0x4a78c8, 0xd8574a, 0xf0c040, 0x6a4a3a, 0xffffff], sheep: [0xffffff, 0xf4efe4, 0xe8e2d6, 0xfff8ee] };
        const TH = () => THEMES[W.theme | 0] || THEMES[0];
        api.status("꼬마 섬마을");
        function say(t, s) { const m = q("msg"); m.textContent = t; m.style.display = ""; msgT = s || 2.5; }
        // ---- 소리
        let mixG = null, trainN = null, trainLv = 0, duckQ = 12;
        const decodeSet = (set, pre) => { for (const k of Object.keys(set || {})) { if (bufs[pre + k]) continue;
            try { const b = atob(set[k].split(",")[1]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); const pr = ac.decodeAudioData(u.buffer, (buf) => { bufs[pre + k] = buf; }, () => {}); if (pr && pr.catch) pr.catch(() => {}); } catch { /* 무시 */ } } };
        function sndInit() {
            bgmKick();
            if (ac || !window.ISLET_SFX) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
            try { ac = new AC(); mixG = ac.createGain(); mixG.gain.value = opts.vs == null ? 1 : opts.vs; mixG.connect(ac.destination); } catch { ac = null; return; }
            decodeSet(window.ISLET_SFX, ""); decodeSet(window.ISLET_SFX2, "x_");
        }
        // 배경음악: 테마마다 한 곡 + 밤 한 곡. 소리 요소 두 개를 번갈아 써서 곡이 바뀔 때와 곡 끝에서 처음으로 돌아갈 때 서서히 겹쳐 넘김
        const BG = { els: [], cur: -1, idx: -1, on: false };
        const hubVol = () => { try { const v = parseFloat(localStorage.getItem("game.vol")); return v >= 0 && v <= 1 ? v : 1; } catch { return 1; } };   // 프로그램의 전체 볼륨 (배경음악은 따로 곱해 줘야 먹음)
        const bgmVol = () => (muted() ? 0 : (opts.vm == null ? 0.3 : opts.vm) * hubVol());
        function bgmKick() { if (BG.on || typeof Audio === "undefined") return; BG.on = true; for (let i = 0; i < 2; i++) { const a = new Audio(); a.preload = "auto"; a.volume = 0; BG.els.push({ a, g: 0, tg: 0, k: -1 }); } }
        function bgmPlay(k) { const n = (BG.cur + 1) % 2, el = BG.els[n], old = BG.els[BG.cur]; if (old) old.tg = 0; el.k = k; el.g = 0; el.tg = 1; try { el.a.src = BASE + "islet/bgm-" + k + ".mp3"; el.a.currentTime = 0; const pr = el.a.play(); if (pr && pr.catch) pr.catch(() => {}); } catch { /* 무시 */ } BG.cur = n; }
        function bgmStep(dt) {
            if (!BG.on || !W) return; const want = (tod >= 20.5 || tod < 5) ? 4 : (W.theme | 0) % 4, vol = bgmVol();
            const key = (W.theme | 0) + "|" + wx, c = BG.els[BG.cur], playing = c && c.tg === 1 && !c.a.paused && !c.a.ended;   // 계절(테마)이나 날씨가 바뀔 때 한 곡을 한 번만 틀고, 끝나면 조용히 둠
            if (key !== BG.key && !playing) { BG.key = key; bgmPlay(want); } else if (playing) BG.key = key;
            for (const el of BG.els) { const st = dt / 3; el.g = el.g < el.tg ? Math.min(el.tg, el.g + st) : Math.max(el.tg, el.g - st); try { el.a.volume = clamp(el.g * vol, 0, 1); if (el.tg === 0 && el.g <= 0 && !el.a.paused) el.a.pause(); } catch { /* 무시 */ } }
        }
        function bgmStop() { for (const el of BG.els) { try { el.a.pause(); el.a.removeAttribute("src"); } catch { /* 무시 */ } } BG.els.length = 0; BG.on = false; }
        let noiseB = null, rainN = null, rainLv = 0;
        const muted = () => !!(window.Chip && Chip.isMuted && Chip.isMuted());
        function noise() { if (!noiseB) { noiseB = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const sr = ac.createBufferSource(); sr.buffer = noiseB; return sr; }
        function rainSnd(on) {   // 빗소리: 걸러 낸 잡음을 계속 돌리고 크기만 천천히 바꿈 (파일 없이 만듦)
            if (!ac) return; const smp = bufs.x_rain, want = on && !muted() ? (rainN && rainN.smp) || (!rainN && smp) ? 0.4 : 0.045 : 0;
            if (!rainN && smp) { if (!want) return; try { const sr = ac.createBufferSource(), g = ac.createGain(); sr.buffer = smp; sr.loop = true; sr.loopStart = 0.08; sr.loopEnd = smp.duration - 0.1; g.gain.value = 0; sr.connect(g); g.connect(mixG); sr.start(); rainN = g; rainN.smp = 1; } catch { return; } }
            if (!rainN) { if (!want) return; try { const sr = noise(), hp = ac.createBiquadFilter(), lp = ac.createBiquadFilter(), g = ac.createGain(); sr.loop = true; hp.type = "highpass"; hp.frequency.value = 900; lp.type = "lowpass"; lp.frequency.value = 6500; g.gain.value = 0; sr.connect(hp); hp.connect(lp); lp.connect(g); g.connect(mixG); sr.start(); rainN = g; } catch { return; } }
            if (want !== rainLv) { rainLv = want; try { rainN.gain.setTargetAtTime(want, ac.currentTime, 1.2); } catch { /* 무시 */ } }
        }
        function trainSnd(lv) { if (!ac || !bufs.x_chug) return; const want = muted() ? 0 : Math.round(lv * 100) / 100;
            if (!trainN) { if (!want) return; try { const b = bufs.x_chug, sr = ac.createBufferSource(), g = ac.createGain(); sr.buffer = b; sr.loop = true; sr.loopStart = 0.06; sr.loopEnd = b.duration - 0.08; g.gain.value = 0; sr.connect(g); g.connect(mixG); sr.start(); trainN = g; } catch { return; } }
            if (want !== trainLv) { trainLv = want; try { trainN.gain.setTargetAtTime(want, ac.currentTime, 0.5); } catch { /* 무시 */ } } }
        const SMP = { sheep: ["sheep", 0.5], cat: ["cat", 0.5], dog: ["dog", 0.45], deer: ["deer", 0.5], duck: ["duck", 0.14], whistle: ["whistle", 0.16], splash: ["fish", 0.3] };   // 녹음(만든 소리)이 있으면 그것을 씀
        function syn(kind) {   // 파일 없이 만드는 짧은 소리: splash 물보라 · whistle 기적 · sheep · cat · dog · 그 밖(톡)
            if (!ac || muted()) return; const now = performance.now(), gap = kind === "whistle" ? 1500 : kind === "splash" ? 20000 : 250; if (lastPlay["s_" + kind] && now - lastPlay["s_" + kind] < gap) return; lastPlay["s_" + kind] = now;
            if (SMP[kind] && bufs["x_" + SMP[kind][0]]) { snd("x_" + SMP[kind][0], SMP[kind][1], 0.95 + Math.random() * 0.1); return; }
            try {
                if (ac.state === "suspended") ac.resume(); const t0 = ac.currentTime, g = ac.createGain(); g.connect(mixG);
                const env = (pk, at, dc) => { g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(pk, t0 + at); g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dc); };
                const osc = (type, f) => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t0); return o; };
                if (kind === "splash") { const sr = noise(), f = ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 1400; f.Q.value = 0.8; sr.connect(f); f.connect(g); env(0.03, 0.01, 0.22); sr.start(t0); sr.stop(t0 + 0.3); }
                else if (kind === "whistle") { for (const fq of [698, 880]) { const o = osc("triangle", fq); o.connect(g); o.start(t0); o.stop(t0 + 0.75); } g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.03, t0 + 0.05); g.gain.setValueAtTime(0.03, t0 + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.72); }
                else if (kind === "sheep") { const o = osc("sawtooth", 430), l = ac.createOscillator(), lg = ac.createGain(), f = ac.createBiquadFilter(); l.frequency.value = 11; lg.gain.value = 28; l.connect(lg); lg.connect(o.frequency); f.type = "bandpass"; f.frequency.value = 1100; f.Q.value = 1.2; o.frequency.linearRampToValueAtTime(380, t0 + 0.45); o.connect(f); f.connect(g); env(0.09, 0.04, 0.45); o.start(t0); l.start(t0); o.stop(t0 + 0.55); l.stop(t0 + 0.55); }
                else if (kind === "cat") { const o = osc("triangle", 620); o.frequency.linearRampToValueAtTime(930, t0 + 0.12); o.frequency.linearRampToValueAtTime(560, t0 + 0.4); o.connect(g); env(0.06, 0.04, 0.4); o.start(t0); o.stop(t0 + 0.5); }
                else if (kind === "dog") { for (const d0 of [0, 0.16]) { const o = osc("square", 330), g2 = ac.createGain(); o.frequency.setValueAtTime(330, t0 + d0); o.frequency.exponentialRampToValueAtTime(190, t0 + d0 + 0.09); g2.gain.setValueAtTime(0.0001, t0 + d0); g2.gain.linearRampToValueAtTime(0.045, t0 + d0 + 0.01); g2.gain.exponentialRampToValueAtTime(0.0001, t0 + d0 + 0.1); o.connect(g2); g2.connect(mixG); o.start(t0 + d0); o.stop(t0 + d0 + 0.12); } }
                else { const o = osc("sine", kind === "deer" ? 520 : 700); o.frequency.exponentialRampToValueAtTime(kind === "deer" ? 390 : 980, t0 + 0.12); o.connect(g); env(0.05, 0.01, 0.14); o.start(t0); o.stop(t0 + 0.2); }
            } catch { /* 무시 */ }
        }
        function snd(k, vol, rate) {   // 소리가 났거나 (꺼 둠 포함) 일부러 건너뛰면 true · 아직 못 풀었으면 false
            if (!ac || !bufs[k]) return false;
            if (window.Chip && Chip.isMuted && Chip.isMuted()) return true;
            const now = performance.now(); if (lastPlay[k] && now - lastPlay[k] < 90) return true; lastPlay[k] = now;
            try { if (ac.state === "suspended") ac.resume(); const sr = ac.createBufferSource(); sr.buffer = bufs[k]; if (rate) sr.playbackRate.value = rate; const g = ac.createGain(); g.gain.value = (vol == null ? SNDV[k] : vol); sr.connect(g); g.connect(mixG); sr.start(); } catch { /* 무시 */ }
            return true;
        }


        // ---- 단추
        const bar = q("bar");
        const BT = []; let small = false;
        const btn = (label, fn, short) => { const b = document.createElement("button"); b.type = "button"; b.textContent = label; BT.push([b, label, short || label]); b.style.cssText = "white-space:nowrap;font-size:17px;font-weight:700;padding:8px 12px;border-radius:10px;border:none;background:#f2eefa;color:#2a2635;cursor:pointer"; b.onclick = () => { sndInit(); fn(); }; bar.appendChild(b); return b; };
        btn("⟳ 돌리기 R", () => turn(1), "⟳ 돌리기"); btn("↶ 되돌리기 Z", () => doUndo(), "↶ 되돌리기"); btn("버리기 P", () => discard(), "버리기"); btn("보관 H", () => hold(), "보관"); decoBtn = btn("장식 C (0)", () => toggleDeco()); btn("도감 B", () => showDex(), "도감"); btn("시간 Y", () => cycleTime(), "시간"); btn("소리", () => toggleSnd()); btn("새 게임 G", () => newGame(), "새 게임");
        const sp = document.createElement("div"); sp.style.cssText = "position:absolute;left:12px;bottom:76px;width:230px;padding:12px 14px;border-radius:14px;background:rgba(255,255,255,.97);box-shadow:0 4px 16px rgba(0,0,0,.25);font-size:15px;font-weight:700;color:#2a2635;pointer-events:auto;display:none";
        sp.innerHTML = `<div style="display:flex;justify-content:space-between"><span>배경음악</span><span data-vmo></span></div><input data-vm type="range" min="0" max="100" step="5" style="width:100%;margin:6px 0 12px"><div style="display:flex;justify-content:space-between"><span>효과음</span><span data-vso></span></div><input data-vs type="range" min="0" max="100" step="5" style="width:100%;margin:6px 0 0">`; ui.appendChild(sp);
        const sndUI = () => { const vm = Math.round((opts.vm == null ? 0.3 : opts.vm) * 100), vs = Math.round((opts.vs == null ? 1 : opts.vs) * 100); q("vm").value = vm; q("vs").value = vs; q("vmo").textContent = vm + "%"; q("vso").textContent = vs + "%"; };
        function toggleSnd() { sndInit(); sp.style.display = sp.style.display === "none" ? "" : "none"; sp.style.bottom = Math.round(wrap.getBoundingClientRect().bottom - bar.getBoundingClientRect().top + 8) + "px"; sndUI(); }
        q("vm").addEventListener("input", (e) => { opts.vm = clamp(e.target.value / 100, 0, 1); store(OPTS, opts); sndUI(); });
        q("vs").addEventListener("input", (e) => { opts.vs = clamp(e.target.value / 100, 0, 1); store(OPTS, opts); if (mixG) mixG.gain.value = opts.vs; sndUI(); });
        q("vs").addEventListener("change", () => { snd("pop"); });
        const decoLabel = () => { if (decoBtn) decoBtn.textContent = (small ? "장식 (" : "장식 C (") + (W ? W.deco | 0 : 0) + ")"; };

        // ---- 상태 다루기
        const getT = (q0, r0) => tiles.get(key(q0, r0));
        function newState(mode) { return { v: 2, mode, theme: 0, tod: 9, over: false, stack: START, score: 0, cur: genTile(), next: genTile(), tiles: [{ q: 0, r: 0, e: "HHGGFF", s: 12345 }] }; }
        function exportTiles() { return [...tiles.values()].map((t) => ({ q: t.q, r: t.r, e: t.e, s: t.s, perf: t.perf ? 1 : 0, qt: t.qt, qn: t.qn, qd: t.qd ? 1 : 0, born: 0, lm: t.lm, deco: t.deco })); }
        function save() { if (!W) return; W.tiles = exportTiles(); W.tod = tod; store(SAVE, W); }
        function loadTiles(arr) {
            for (const t of tiles.values()) { scene.remove(t.mesh); t.mesh.geometry.dispose(); if (t.flag) t.flag.remove(); } tiles.clear();
            for (const d of arr) addTile(Object.assign({}, d), false);
            for (const t of tiles.values()) if (t.flag) t.flag.textContent = `${TN[t.qt]} ${Math.min(group(t, t.qt), t.qn)}/${t.qn}`;   // 되돌리기 · 이어하기 뒤에도 의뢰 깃발에 글자를 채움
            refreshSlots(); ghostKey = "";
        }
        function addTile(t, pop) {
            t.mesh = new T.Mesh(tileGeo(t.e, t.s, t.lm, t.deco, hx(t.q), hz(t.q, t.r), true), mat); t.wins = G.out.wins; t.chims = G.out.chims; t.mills = G.out.mills; t.glows = G.out.glows; t.beams = G.out.beams; t.mesh.position.set(hx(t.q), 0, hz(t.q, t.r)); t.mesh.castShadow = !opts.low; t.mesh.receiveShadow = true; scene.add(t.mesh);
            tiles.set(key(t.q, t.r), t); if (pop) { t.mesh.scale.setScalar(0.01); pops.push({ t, a: 0 }); }
            if (t.qt && !t.qd) mkFlag(t);
        }
        // 모드별 저장 칸: 다른 판을 시작해도 하던 섬이 남음. sur 서바이벌 1개 · day 오늘의 섬 1개(그날만) · inf 무한 섬 여러 개(INFMAX)
        const kindOf = (w) => (!w || w.over ? null : w.mode === "inf" ? "inf" : w.daily ? "day" : "sur");
        const slots = Object.assign({ sur: null, day: null, inf: [] }, load(SLOTS, {})); slots.inf = Array.isArray(slots.inf) ? slots.inf.filter(okW) : []; if (!okW(slots.sur)) slots.sur = null; if (!okW(slots.day)) slots.day = null;
        if (slots.day && slots.day.daily !== today()) slots.day = null;
        const played = (w) => !!(w && w.tiles && w.tiles.length > 1);
        const infCount = () => slots.inf.length + (kindOf(W) === "inf" && tiles.size > 1 ? 1 : 0);
        function stash(drop) {   // 지금 판을 저장 칸에 넣음. drop = 지금 새로 시작하는 종류(그 종류의 옛 판은 버림, 무한은 버리지 않음)
            if (drop === "sur" || drop === "day") slots[drop] = null; const k = kindOf(W); if (!k || !scene || tiles.size < 2 || k === drop && k !== "inf") return store(SLOTS, slots);
            W.tiles = exportTiles(); W.tod = tod; const old = slots[k]; if (k === "inf") slots.inf.unshift(W); else slots[k] = W; if (store(SLOTS, slots)) return true; if (k === "inf") slots.inf.shift(); else slots[k] = old; return false;
        }
        function resetView() { undo.length = 0; combo = 0; curRot = 0; decoMode = false; hover = null; for (const k in ACT) ACT[k].l.length = 0; for (const k in VEH) VEH[k].l.length = 0; flits.length = 0; ducks.length = 0; fishA.length = 0; splA.length = 0; fwA.length = 0; pops.length = 0; for (const a of [floats, bubbles]) { for (const f of a) f.d.remove(); a.length = 0; } camS.tx = camS.tz = 0; camS.dist = 20; saveT = 0.3; pileKey = ""; ghostKey = ""; }
        function resume(k, i) {   // 저장 칸의 판을 꺼내 이어 함
            const w = k === "inf" ? slots.inf[i] : slots[k]; if (!w || !Array.isArray(w.tiles)) return; if (k === "inf") slots.inf.splice(i, 1); else slots[k] = null;
            if (stash() === false) { if (k === "inf") slots.inf.splice(i, 0, w); else slots[k] = w; return say("저장 공간이 모자라 바꿀 수 없습니다 — 섬을 하나 지워 주세요", 4); }
            W = w; tod = typeof W.tod === "number" ? W.tod : 9; resetView(); applyTheme(); loadTiles(W.tiles); save(); say(`이어서 하기 — ${TH().name} 섬 · 타일 ${tiles.size}장`, 3);
        }
        const starOf = (n) => STAR.filter((x) => n >= x).length, starTxt = (n) => "★".repeat(n) + "☆".repeat(3 - n);
        function starStep() {   // 서바이벌 · 오늘의 섬: 별 목표를 넘으면 축하 + 장식 1개
            if (!isSur()) return; const n = starOf(W.score); if (n <= (W.st | 0)) return; const up = n - (W.st | 0); W.st = n; W.deco = (W.deco | 0) + up; opts.stS = Math.max(opts.stS | 0, n); store(OPTS, opts); decoLabel();
            say(`${starTxt(n)} 별 ${n}개 달성! 장식 +${up}`, 4); fwBurst(camS.tx, camS.tz); if (!snd("cheer")) api.sfx("coin");
        }
        // ---- 섬 도감: 처음 만난 것을 모아 둠 (모든 모드 · 판을 바꿔도 남음). [이름, 설명, 조건]
        const DEX = [
            ["광장", "집 5장 잇기", (c) => c.lm.has("plaza")], ["시장", "집 10장 잇기", (c) => c.lm.has("market")], ["시계탑", "집 16장 잇기", (c) => c.lm.has("tower")], ["큰 풍차", "밭 6장 잇기", (c) => c.lm.has("gmill")], ["천년나무", "숲 8장 잇기", (c) => c.lm.has("elder")],
            ["기차", "기찻길 2장 잇기", () => VEH.train.l.length], ["돛단배", "물길 2장 잇기", () => VEH.boat.l.length], ["간이역", "집이 있는 기찻길 타일", (c) => c.ed.some((e) => e.split("T").length === 3 && e.includes("H"))], ["등대", "물이 3~5변인 타일", (c) => c.beam],
            ["고양이", "마을 4장", () => ACT.cat.l.length], ["강아지", "마을 6장", () => ACT.dog.l.length], ["사슴", "숲 5장 잇기", () => ACT.deer.l.length], ["양 떼", "넓은 풀밭", () => ACT.sheep.l.length], ["오리", "물길 타일", () => ducks.length], ["반딧불이", "밤의 숲", () => flits.some((f) => f.mode)],
            ["초원 섬", "초원에서 타일 20장", (c) => c.th === 0 && tiles.size >= 20], ["벚꽃 섬", "벚꽃에서 타일 20장", (c) => c.th === 1 && tiles.size >= 20], ["단풍 섬", "단풍에서 타일 20장", (c) => c.th === 2 && tiles.size >= 20], ["설원 섬", "설원에서 타일 20장", (c) => c.th === 3 && tiles.size >= 20],
            ["완벽한 이웃", "완벽 타일 10장", (c) => c.perf >= 10], ["큰 마을", "이어진 마을 30장", () => townT.length >= 30], ["깊은 숲", "이어진 숲 30장", () => woodT.length >= 30], ["큰 섬", "타일 100장", () => tiles.size >= 100], ["섬나라", "타일 200장", () => tiles.size >= 200]];
        if (!opts.dex || typeof opts.dex !== "object") opts.dex = {}; let dexT = 2;
        const dexN = () => DEX.filter((d) => opts.dex[d[0]]).length;
        function stepDex(dt) {
            dexT -= dt; if (dexT > 0 || ovKeys || W.over) return; dexT = 1; if (dexN() === DEX.length) return;
            const all = [...tiles.values()], c = { lm: new Set(all.map((t) => t.lm)), ed: all.map((t) => t.e), beam: beamW.length > 0, th: W.theme | 0, perf: all.filter((t) => t.perf).length }, nw = DEX.filter((d) => !opts.dex[d[0]] && d[2](c)); if (!nw.length) return;
            for (const d of nw) opts.dex[d[0]] = 1; W.deco = (W.deco | 0) + nw.length; for (const u of undo) u.deco += nw.length; store(OPTS, opts);   // 도감 상은 되돌려도 남음 decoLabel(); saveT = 1; say(`섬 도감 ${dexN()}/${DEX.length} — ${nw.slice(0, 3).map((d) => d[0]).join(" · ")}${nw.length > 3 ? ` 외 ${nw.length - 3}개` : ""} 발견! 장식 +${nw.length}`, 4); snd("bell", 0.3, 1.3);
        }
        function showDex() {
            if (ovKeys) return; const n = dexN();
            showOv(`<b style="font-size:24px">섬 도감 ${n}/${DEX.length}</b><div style="font-size:14px;opacity:.75;margin-bottom:10px">처음 만날 때마다 장식을 1개 받아요. 판을 바꿔도 남습니다.</div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(${small ? 92 : 118}px,1fr));gap:7px;margin-bottom:6px">` + DEX.map(([a, b]) => { const on = opts.dex[a]; return `<div style="padding:7px 4px;border-radius:10px;line-height:1.35;background:${on ? "#d6f0dc" : "#eeecf2"};${on ? "" : "opacity:.7"}"><b style="font-size:15px">${on ? "✓ " + a : "?"}</b><div style="font-size:12px">${b}</div></div>`; }).join("") + "</div>", [["x", "닫기 (B)"]]);
        }
        function startGame(mode, daily) {
            const kd = mode === "inf" ? "inf" : daily ? "day" : "sur"; if (kd === "inf" && infCount() >= INFMAX) { newGame(); return say(`무한 섬은 ${INFMAX}개까지 보관됩니다 — 하나를 지운 뒤 새로 만들어 주세요`, 5); }
            if (stash(kd) === false) return say("저장 공간이 모자랍니다 — 무한 섬을 하나 지워 주세요", 5);
            const pk = mode === "inf" && opts.thP > 0 ? opts.thP - 1 : -1, th = pk >= 0 ? pk % THEMES.length : W ? ((W.theme | 0) + 1 + Math.floor(Math.random() * (THEMES.length - 1))) % THEMES.length : Math.floor(Math.random() * THEMES.length);
            W = newState(mode); W.theme = th; if (daily) { const d = today(); let h = 2166136261; for (let i = 0; i < d.length; i++) h = Math.imul(h ^ d.charCodeAt(i), 16777619) >>> 0; W.daily = d; W.dseed = h; W.dn = 0; W.theme = h % THEMES.length; W.cur = gen(); W.next = gen(); } tod = 9; resetView();
            if (scene) { applyTheme(); loadTiles(W.tiles); }
            say(daily ? `오늘의 섬 ${W.daily} — 오늘은 누구에게나 같은 차례로 타일이 나옵니다 · 타일 ${START}장` : mode === "sur" ? `서바이벌 시작 — ${TH().name} 섬 · 타일 ${START}장` : `무한 모드 — ${TH().name} 섬`, 3);
        }
        const isSur = () => W.mode === "sur" && !W.over;
        const gen = () => (W && W.daily ? genTile(rng((W.dseed + (W.dn = (W.dn | 0) + 1) * 7919) >>> 0)) : genTile());   // 오늘의 섬: 날짜로 정해진 차례대로 타일이 나옴
        function today() { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
        const tileName = (t) => ["F", "H", "W", "G", "R", "T"].map((ty) => [ty, t.e.split(ty).length - 1]).filter((x) => x[1]).map((x) => (TN[x[0]] || "풀밭") + x[1]).join(" · ");
        function hold() {   // 보관: 지금 타일을 넣어 두고 다음 타일(또는 넣어 둔 타일)을 꺼냄. 타일을 하나 놓을 때마다 한 번
            if (W.over) return; if (W.hu) return say("타일을 하나 놓은 뒤에 다시 보관할 수 있습니다");
            pushUndo(); if (W.hold) { const x = W.hold; W.hold = W.cur; W.cur = x; } else { W.hold = W.cur; W.cur = W.next; W.next = gen(); }
            W.hu = 1; curRot = 0; ghostKey = ""; pileKey = ""; snd("pop2", null, 1.2); say("보관: " + tileName(W.hold), 2.5); saveT = 1;
        }
        function pushUndo() { undo.push({ tiles: exportTiles(), stack: W.stack, score: W.score, cur: W.cur, next: W.next, rot: curRot, deco: W.deco | 0, decoN: W.decoN | 0, st: W.st | 0, hold: W.hold || null, hu: W.hu | 0, dn: W.dn | 0 }); if (undo.length > 10) undo.shift(); }
        function rebuild(t) { t.mesh.geometry.dispose(); t.mesh.geometry = tileGeo(t.e, t.s, t.lm, t.deco, hx(t.q), hz(t.q, t.r), true); t.wins = G.out.wins; t.chims = G.out.chims; t.mills = G.out.mills; t.glows = G.out.glows; t.beams = G.out.beams; pops.push({ t, a: 0 }); }
        function toggleDeco() { if (!(W.deco | 0)) return say("장식이 없습니다 — 깃발 의뢰를 이루면 장식을 하나 받습니다", 3); decoMode = !decoMode; ghostKey = ""; say(decoMode ? `장식 놓기: 놓을 타일을 누르세요 (다음: ${DECON[DECOS[(W.decoN | 0) % DECOS.length]]}) · C 로 그만` : "타일 놓기로 돌아옴", 3); }
        function placeDeco(c) {
            if (W.over) return say("끝난 판입니다 — G 로 새 게임");
            const t = getT(c.q, c.r); if (!t) return say("장식은 이미 놓인 타일 위에 놓습니다"); if (t.deco) return say("이 타일에는 장식이 이미 있습니다");
            pushUndo(); t.deco = DECOS[(W.decoN | 0) % DECOS.length]; W.decoN = (W.decoN | 0) + 1; W.deco--; W.score += 30; rebuild(t); refreshFx(); floatAt(t, `${DECON[t.deco]} +30`); if (!snd("pop", null, 1.3)) api.sfx("coin"); saveT = 1; if (!W.deco) decoMode = false;
        }
        function fwBurst(x, z) { if (!fwM) return; const cols = [0xff5a5a, 0xffd23a, 0x5ac8ff, 0x8aff7a, 0xff8ae0, 0xffffff]; for (let b = 0; b < 2; b++) { const col = cols[Math.floor(Math.random() * cols.length)], ox = (Math.random() - 0.5) * 0.7, oz = (Math.random() - 0.5) * 0.7, oy = 1.3 + b * 0.5; for (let i = 0; i < 30 && fwA.length < 140; i++) { const a1 = Math.random() * 6.283, a2 = Math.acos(Math.random() * 2 - 1), sp = 0.9 + Math.random() * 0.7; fwA.push({ x: x + ox, y: TOP + oy, z: z + oz, vx: Math.sin(a2) * Math.cos(a1) * sp, vy: Math.cos(a2) * sp + 0.5, vz: Math.sin(a2) * Math.sin(a1) * sp, t: -b * 0.25, col }); } } }
        function merges(t) {   // 합체 검사: 방금 놓은 타일이 든 묶음이 기준에 닿으면 큰 건물이 생김
            for (const [ty, need, lm, name] of LMS) {
                if (!t.e.includes(ty)) continue; const S = [...groupSet(t, ty)].map((k) => tiles.get(k)); if (S.length < need || S.some((x) => x.lm === lm)) continue;
                const c = S.filter((x) => !x.lm && !x.e.includes("R") && !x.e.includes("T")).sort((a, b) => b.e.split(ty).length - a.e.split(ty).length)[0]; if (!c) continue;
                c.lm = lm; rebuild(c); W.score += 50; if (isSur()) W.stack += 2; floatAt(c, `합체! ${name} +50` + (isSur() ? " · 타일 +2" : "")); say(`${TN[ty]} ${need}장이 이어져 ${name}${(name.charCodeAt(name.length - 1) - 0xac00) % 28 ? "이" : "가"} 생겼습니다!`, 3.5); fwBurst(hx(c.q), hz(c.q, c.r)); if (!snd("cheer")) api.sfx("coin");
            }
        }

        // ---- 규칙
        function fits(q0, r0, e) {   // 놓을 수 없으면 null, 놓을 수 있으면 { m: 맞은 변 수, n: 이웃 수, marks }
            if (getT(q0, r0)) return null; let n = 0, m = 0; const marks = [];
            for (let k = 0; k < 6; k++) {
                const nb = getT(q0 + DIRS[k][0], r0 + DIRS[k][1]); if (!nb) continue; n++;
                const a = e[k], b = nb.e[(k + 3) % 6], hard = a === "R" || a === "T" || b === "R" || b === "T";
                if (a === b) { m++; marks.push([k, 1]); } else { marks.push([k, hard ? -1 : 0]); if (hard) return { bad: true, marks, n }; }
            }
            return n ? { m, n, marks } : null;
        }
        function perfect(t) { for (let k = 0; k < 6; k++) { const nb = getT(t.q + DIRS[k][0], t.r + DIRS[k][1]); if (!nb || nb.e[(k + 3) % 6] !== t.e[k]) return false; } return true; }
        function groupSet(t0, ty) {   // 같은 종류로 이어진 타일들 (키 모음)
            const seen = new Set([key(t0.q, t0.r)]), st = [t0];
            while (st.length) { const t = st.pop(); for (let k = 0; k < 6; k++) { if (t.e[k] !== ty) continue; const nb = getT(t.q + DIRS[k][0], t.r + DIRS[k][1]); if (nb && nb.e[(k + 3) % 6] === ty && !seen.has(key(nb.q, nb.r))) { seen.add(key(nb.q, nb.r)); st.push(nb); } } }
            return seen;
        }
        const group = (t0, ty) => groupSet(t0, ty).size;
        function mkFlag(t) { const d = document.createElement("div"); d.style.cssText = "position:absolute;transform:translate(-50%,-100%);padding:3px 9px;border-radius:10px 10px 10px 2px;font-size:15px;font-weight:800;color:#fff;white-space:nowrap;box-shadow:0 2px 5px rgba(0,0,0,.25);background:" + UI[t.qt]; q("bub").appendChild(d); t.flag = d; }
        function checkQuests() {
            for (const t of tiles.values()) if (t.qt && !t.qd) {
                const g = group(t, t.qt); if (t.flag) t.flag.textContent = `${TN[t.qt]} ${Math.min(g, t.qn)}/${t.qn}`;
                if (g >= t.qn) { t.qd = 1; if (t.flag) { t.flag.remove(); t.flag = null; } W.score += t.qn * 10; if (isSur()) W.stack += 5; W.deco = (W.deco | 0) + 1; fwBurst(hx(t.q), hz(t.q, t.r)); floatAt(t, `의뢰 완료! +${t.qn * 10} · 장식 +1` + (isSur() ? " · 타일 +5" : "")); if (!snd("cheer")) api.sfx("coin"); }
            }
        }
        function place(q0, r0) {
            if (W.over) return say("끝난 판입니다 — G 로 새 게임");
            const e = rot(W.cur.e, curRot), f = fits(q0, r0, e);
            if (!f) return; if (f.bad) { snd("pop2", 0.35, 0.45); return say("물과 기찻길은 같은 것끼리만 이어집니다"); }
            pushUndo();
            const t = { q: q0, r: r0, e, s: W.cur.s, born: performance.now() / 1000 }; addTile(t, true); lastPlace = t.born; lastT = { q: q0, r: r0, e };
            let pts = f.m * 10, bonus = 0; const now = performance.now();
            combo = f.m === f.n ? (now - comboT < 6000 ? combo + 1 : 1) : 0; comboT = now;
            for (const x of [t, ...DIRS.map((d) => getT(q0 + d[0], r0 + d[1])).filter(Boolean)]) if (!x.perf && perfect(x)) { x.perf = 1; pts += 60; bonus++; }
            { const cT = t.e.split("T").length - 1, cR = t.e.split("R").length - 1; if (cT === 2 && t.e.includes("H")) pts += 20; if (cR >= 3 && cR < 6) pts += 30; }   // 간이역 +20 · 등대 +30
            W.score += pts; if (isSur()) W.stack += bonus - 1;
            floatAt(t, `+${pts}` + (bonus ? ` 완벽!${isSur() ? " 타일 +" + bonus : ""}` : combo >= 3 ? ` 연속 ×${combo}` : ""));
            if (!snd(bonus ? "bell" : e.includes("R") ? "splash" : e.includes("H") ? "door" : "pop", null, 1 + Math.min(8, combo) * 0.06)) api.sfx("coin");
            const open = [...tiles.values()].filter((x) => x.qt && !x.qd).length;   // 새 의뢰: 같은 종류 변이 2개 이상인 타일에 가끔 깃발
            const rq = W.daily ? rng((W.dseed ^ Math.imul(tiles.size + 1, 2654435761)) >>> 0) : Math.random;   // 오늘의 섬은 의뢰도 날짜 + 놓은 장수로 정해짐
            if (open < 3 && rq() < 0.22) { const c = ["F", "H", "W"].filter((ty) => e.split(ty).length - 1 >= 2); if (c.length) { t.qt = c[Math.floor(rq() * c.length)]; t.qn = group(t, t.qt) + 3 + Math.floor(rq() * 4); mkFlag(t); } }
            checkQuests(); merges(t); starStep();
            W.cur = W.next; W.next = gen(); W.hu = 0; curRot = 0; refreshSlots(); ghostKey = ""; saveT = 1;
            if (isSur()) { if (W.stack <= 0) gameOver(); else if (W.stack === 5) say("타일이 5장 남았습니다 — 여섯 변을 다 맞추거나 깃발 의뢰를 이루면 늘어납니다", 3.5); }
        }
        function turn(d) { curRot = (curRot + d + 6) % 6; ghostKey = ""; pileKey = ""; snd("pop", 0.2, 1.6); }
        function discard() {
            if (W.over) return;
            pushUndo();
            W.cur = W.next; W.next = gen(); curRot = 0; ghostKey = ""; saveT = 1; snd("pop2");
            if (isSur()) { W.stack--; if (W.stack <= 0) gameOver(); }
        }
        function doUndo() { if (W.over) return say("끝난 판은 되돌릴 수 없습니다 — G 로 새 게임"); const s = undo.pop(); if (!s) return say("되돌릴 것이 없습니다"); W.stack = s.stack; W.score = s.score; W.cur = s.cur; W.next = s.next; curRot = s.rot; W.deco = s.deco | 0; W.decoN = s.decoN | 0; W.st = s.st | 0; W.hold = s.hold || null; W.hu = s.hu | 0; W.dn = s.dn | 0; pileKey = ""; loadTiles(s.tiles); saveT = 1; say("되돌렸습니다"); }
        function gameOver() {
            W.over = true; let dayTxt = ""; if (W.daily) { const o = opts.day && opts.day.d === W.daily ? opts.day : { d: W.daily, best: 0 }; o.best = Math.max(o.best | 0, W.score); opts.day = o;
                const y = new Date(W.daily + "T12:00:00"); y.setDate(y.getDate() - 1); const yd = y.getFullYear() + "-" + String(y.getMonth() + 1).padStart(2, "0") + "-" + String(y.getDate()).padStart(2, "0"), k = opts.strk || {}; if (k.d !== W.daily) opts.strk = { d: W.daily, n: k.d === yd ? (k.n | 0) + 1 : 1 };
                dayTxt = `<br>오늘의 섬 ${W.daily} · 오늘 최고 <b>${o.best}</b> · 연속 <b>${opts.strk.n}일</b>`; } else opts.bestS = Math.max(opts.bestS | 0, W.score); store(OPTS, opts); saveT = 0.3; if (!snd("bell")) api.sfx("coin");
            const sn = starOf(W.score), nx = STAR[sn]; showOv(`<b style="font-size:24px">타일이 다 떨어졌습니다</b><div style="font-size:34px;line-height:1.2;color:#f0a818;letter-spacing:4px">${starTxt(sn)}</div><div style="font-size:14px;opacity:.75">${nx ? `다음 별까지 ${nx - W.score}점` : "별 3개를 모두 모았습니다!"}</div>점수 <b>${W.score}</b> · 타일 ${tiles.size}장 · 서바이벌 최고 ${opts.bestS | 0}${dayTxt}<br>`, [["sur", "서바이벌 다시 (1)"], ["inf", "무한 모드 새 섬 (2)"], ["cont", "이 섬을 무한 모드로 이어 가기 (3)"], ["day", "오늘의 섬 (4)"]].concat(W.daily ? [["copy", "결과 복사"]] : []));
            rkShow(W.mode === "sur" && !W.sent && W.score > 0 ? { daily: W.daily || null, score: W.score } : null);
        }
        // ---- 점수 순위 (Firebase Firestore, REST). 서바이벌 = /sur · 오늘의 섬 = /day/날짜/s · 문서 = { n 닉네임, s 점수 }. 못 불러오면 순위 칸만 비움
        const RK = "https://firestore.googleapis.com/v1/projects/little-c746c/databases/(default)/documents", BADW = ["시발", "씨발", "병신", "개새", "좆", "fuck", "shit", "sex"]; let rkCache = null, rkAt = 0;
        const rkFetch = (url, body) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 6000); return fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: c.signal }).then((r) => { clearTimeout(t); if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }); };
        const rkQ = (path, col) => rkFetch(RK + path + ":runQuery", { structuredQuery: { from: [{ collectionId: col }], orderBy: [{ field: { fieldPath: "s" }, direction: "DESCENDING" }], limit: 20 } }).then((a) => { const seen = {}; return a.filter((x) => x.document && x.document.fields).map((x) => ({ n: String((x.document.fields.n || {}).stringValue || "?"), s: +((x.document.fields.s || {}).integerValue) || 0 })).filter((x) => (seen[x.n] ? false : (seen[x.n] = 1))).slice(0, 10); });   // 닉네임마다 가장 높은 점수 한 줄
        const weekId = () => { const d = new Date(); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };   // 이번 주 월요일 날짜
        function rkLoad(force) { if (!force && rkCache && Date.now() - rkAt < 60000) return Promise.resolve(rkCache); return Promise.all([rkQ("", "sur"), rkQ("/day/" + today(), "s"), rkQ("/week/" + weekId(), "s").catch(() => null)]).then((r) => { rkCache = r; rkAt = Date.now(); return r; }); }
        function rkShow(sub) {
            if (typeof fetch !== "function") return; const ov = q("ov"), mk = (tag, css, text) => { const d = document.createElement(tag); if (css) d.style.cssText = css; if (text != null) d.textContent = text; return d; };
            const box = mk("div", "margin-top:14px;padding-top:12px;border-top:1px solid #ddd;font-size:15px;line-height:1.5"), list = mk("div", "display:flex;gap:22px;flex-wrap:wrap;justify-content:center;text-align:left", "순위를 불러오는 중…");
            box.dataset.rk = "1";
            const draw = (r) => { list.textContent = ""; [["서바이벌 전체", r[0]], ["서바이벌 이번 주", r[2]], ["오늘의 섬 " + today(), r[1]]].forEach(([title, a]) => { if (!a) return; const c = mk("div", "min-width:150px"); c.appendChild(mk("b", "", title)); if (!a.length) c.appendChild(mk("div", "opacity:.6", "아직 기록이 없습니다")); a.forEach((x, i) => c.appendChild(mk("div", "", `${i + 1}. ${x.n} — ${x.s}`))); list.appendChild(c); }); };
            const fail = () => { list.textContent = "순위를 불러오지 못했습니다 (인터넷 연결이 필요합니다)"; };
            if (sub) {
                const row = mk("div", "display:flex;gap:6px;justify-content:center;align-items:center;flex-wrap:wrap;margin-bottom:10px"), inp = mk("input", "font-size:16px;padding:8px 10px;border-radius:10px;border:1px solid #bbb;width:150px"), b = mk("button", "font-size:16px;font-weight:700;padding:9px 14px;border-radius:10px;border:none;background:#d6f0dc;color:#2a2635;cursor:pointer", "순위에 올리기"), msg = mk("div", "width:100%;font-size:14px;color:#c0392b");
                inp.type = "text"; inp.maxLength = 12; inp.placeholder = "닉네임 (12자까지)"; inp.value = opts.nick || ""; b.type = "button"; row.append(inp, b, msg); box.appendChild(row);
                const g = W; b.addEventListener("click", () => {
                    const name = inp.value.trim().slice(0, 12), low = name.toLowerCase(); if (g.sent) return; if (!name) { msg.textContent = "닉네임을 입력하세요"; return; } if (BADW.some((w) => low.includes(w))) { msg.textContent = "다른 닉네임을 써 주세요"; return; }
                    b.disabled = true; msg.textContent = "올리는 중…";
                    const doc = { fields: { n: { stringValue: name }, s: { integerValue: String(sub.score | 0) } } }; if (!sub.daily) rkFetch(RK + "/week/" + weekId() + "/s", doc).catch(() => 0);
                    rkFetch(RK + (sub.daily ? "/day/" + sub.daily + "/s" : "/sur"), doc).then(() => { g.sent = 1; opts.nick = name; store(OPTS, opts); saveT = 0.3; row.textContent = "순위에 올렸습니다: " + name + " — " + sub.score; row.style.color = "#2a9a4a"; setTimeout(() => rkLoad(true).then(draw, fail), 700); }, () => { b.disabled = false; msg.textContent = "올리지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요"; });
                });
            }
            box.appendChild(list); ov.appendChild(box); rkLoad(false).then(draw, fail);
        }
        function showOv(html, btns) { const ov = q("ov"); ovKeys = btns.map((b) => b[0]); ov.innerHTML = html + btns.map(([a, t]) => `<button type="button" data-a="${a}" style="margin:8px 4px 0;font-size:18px;font-weight:700;padding:10px 16px;border-radius:12px;border:none;background:${a === "x" ? "#e4def2" : "#ffe3ef"};color:#2a2635;cursor:pointer">${t}</button>`).join(""); ov.style.display = ""; }
        function copyResult() {
            const n = starOf(W.score), tx = `꼬마 섬마을 · 오늘의 섬 ${W.daily}\n${starTxt(n)} ${W.score}점 · 타일 ${tiles.size}장${opts.strk && opts.strk.n > 1 ? ` · 연속 ${opts.strk.n}일` : ""}\nhttps://hunterkmyp.github.io/islet/`, ok = () => say("결과를 복사했습니다 — 붙여넣기로 보내세요", 3), bad = () => say("이 환경에서는 복사할 수 없습니다", 3);
            try { navigator.clipboard.writeText(tx).then(ok, bad); } catch { bad(); }
        }
        function ovAct(a) {
            if (a === "copy") return copyResult(); if (a.startsWith("th")) { opts.thP = +a.slice(2); store(OPTS, opts); return drawModes(); }
            if (a.startsWith("del")) { const i = +a.slice(3); if (delI !== i) { delI = i; return drawModes(); } delI = -1; slots.inf.splice(i, 1); store(SLOTS, slots); return drawModes(); }
            delI = -1; q("ov").style.display = "none"; ovKeys = null; if (a.startsWith("re")) { const m = a.split(":"); return resume(m[1], +m[2] || 0); } if (a === "sur" || a === "inf") startGame(a); else if (a === "day") startGame("sur", true); else if (a === "cont") { if (infCount() >= INFMAX) { newGame(); return say(`무한 섬은 ${INFMAX}개까지 보관됩니다 — 하나를 지워 주세요`, 5); } W.mode = "inf"; W.over = false; W.daily = null; saveT = 0.3; pileKey = ""; say("무한 모드로 이어 갑니다"); } }
        q("rl").addEventListener("click", () => { sndInit(); turn(-1); }); q("rr").addEventListener("click", () => { sndInit(); turn(1); });
        q("ov").addEventListener("click", (e) => { const b = e.target.closest("[data-a]"); if (b) ovAct(b.dataset.a); });
        function newGame() {
            if (ovKeys && W && !W.over) { q("ov").style.display = "none"; ovKeys = null; return; }
            delI = -1; q("ov").innerHTML = ""; drawModes(); rkShow(W && W.over && W.mode === "sur" && !W.sent && W.score > 0 ? { daily: W.daily || null, score: W.score } : null);
        }
        let delI = -1;
        function drawModes() {   // 모드 고르기: 모드마다 카드 한 장 (설명 · 내 기록 · 이어하기 · 새로 시작)
            if (slots.day && slots.day.daily !== today()) { slots.day = null; store(SLOTS, slots); }
            const old = q("ov").querySelector("[data-rk]"), cur = kindOf(W), td = today(), dy = opts.day && opts.day.d === td ? opts.day.best : 0, sk = opts.strk && opts.strk.d ? opts.strk : null, yv = new Date(); yv.setDate(yv.getDate() - 1);
            const yd = yv.getFullYear() + "-" + String(yv.getMonth() + 1).padStart(2, "0") + "-" + String(yv.getDate()).padStart(2, "0"), sn = sk && (sk.d === td || sk.d === yd) ? sk.n : 0;
            const B = (a, t, bg, ex) => `<button type="button" data-a="${a}" style="font-family:inherit;font-size:15px;font-weight:700;padding:8px 12px;border-radius:10px;border:none;background:${bg};color:#2a2635;cursor:pointer;${ex || ""}">${t}</button>`, card = (c, h) => `<div style="flex:1 1 210px;box-sizing:border-box;min-width:0;padding:12px 14px;border-radius:14px;background:${c};text-align:left;font-size:14px;line-height:1.5">${h}</div>`, T1 = (t) => `<b style="font-size:18px">${t}</b><br>`, BTN = (x) => `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">${x}</div>`;
            const go = "#ffd9e8", re = "#cfeeda", has = (k) => (cur === k && tiles.size > 1 ? B("x", `계속하기 (${tiles.size}장)`, re) : slots[k] && played(slots[k]) ? B("re:" + k, `이어하기 (${slots[k].tiles.length}장)`, re) : "");
            const isl = (cur === "inf" && tiles.size > 1 ? `<div style="display:flex;gap:6px;margin-top:6px">${B("x", `지금 섬 · ${TH().name} ${tiles.size}장`, re, "flex:1;text-align:left")}</div>` : "") + slots.inf.map((w, i) => `<div style="display:flex;gap:6px;margin-top:6px">${B("re:inf:" + i, `${(THEMES[w.theme | 0] || THEMES[0]).name} ${w.tiles.length}장 · ${w.score}점`, re, "flex:1;text-align:left")}${B("del" + i, delI === i ? "정말 지움?" : "지움", delI === i ? "#ffb4b4" : "#ece8f4", "font-size:13px;padding:8px")}</div>`).join("");
            const thP = opts.thP | 0, chips = ["무작위", ...THEMES.map((t) => t.name)].map((n, i) => B("th" + i, n, i === thP ? "#ffe08a" : "#fff", "font-size:13px;padding:5px 8px")).join("");
            showOv(`<b style="font-size:24px">꼬마 섬마을</b><div style="font-size:14px;opacity:.8;margin-bottom:10px">육각 타일을 맞대어 섬을 넓혀요. 이웃 변과 같은 종류면 점수!<br>하던 섬은 모드마다 따로 저장됩니다.</div><div style="display:flex;flex-wrap:wrap;gap:10px">`
                + card("#fff3f7", T1("서바이벌") + `타일 ${START}장으로 시작, 다 떨어지면 끝. 완벽 · 의뢰로 타일을 늘려요.<br><span style="color:#d08a00">${starTxt(opts.stS | 0)}</span> 최고 <b>${opts.bestS | 0}</b>점<br><span style="font-size:12px;opacity:.7">별: ${STAR.join(" · ")}점</span>` + BTN(has("sur") + B("sur", "새로 시작 (1)", go)))
                + card("#f0f9ee", T1("무한") + `타일이 줄지 않아요. 섬 ${INFMAX}개까지 보관.<br><span style="font-size:12px;opacity:.7">새 섬 테마</span><div style="display:flex;flex-wrap:wrap;gap:4px">${chips}</div>` + BTN(B("inf", "새 섬 (2)", go)) + isl)
                + card("#eef5ff", T1("오늘의 섬") + `${td}<br>오늘은 누구나 같은 차례로 타일이 나와요.<br>${dy ? `오늘 <span style="color:#d08a00">${starTxt(starOf(dy))}</span> <b>${dy}</b>점` : "오늘은 아직 안 했어요"}${sn ? ` · 연속 <b>${sn}일</b>` : ""}` + BTN(has("day") + B("day", "시작 (3)", go))) + "</div>", W ? [["x", "닫기 (G)"]] : []);
            ovKeys = ["sur", "inf", "day", "x"]; if (old) q("ov").appendChild(old);
        }
        function cycleTime() { tspeedI = (tspeedI + 1) % SECH.length; say("시간 흐름: " + SPEEDN[tspeedI]); }

        // ---- 3D
        lib().then(() => {
            if (!alive) return; T = window.R3D_THREE.THREE;
            try { renderer = new T.WebGLRenderer({ canvas: glc, antialias: !opts.low, powerPreference: "high-performance" }); } catch (e) { errMsg = "3D 그래픽(WebGL)을 켤 수 없습니다: " + e.message; say(errMsg, 999); return; }
            renderer.setPixelRatio(opts.low ? 1 : Math.min(1.5, window.devicePixelRatio || 1)); renderer.shadowMap.enabled = !opts.low; renderer.shadowMap.type = T.PCFSoftShadowMap;
            build3d(); if (fresh) { W = newState("inf"); W.theme = Math.floor(Math.random() * THEMES.length); } tod = typeof W.tod === "number" ? W.tod : 9; prevHour = Math.floor(tod);
            applyTheme(); loadTiles(W.tiles); fit(); if (fresh) newGame(); raf = requestAnimationFrame(loop);
        }).catch((e) => { errMsg = String(e.message || e); say(errMsg, 999); });
        function fit() { if (!renderer) return; const w = Math.max(1, wrap.clientWidth), h = Math.max(1, wrap.clientHeight); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
            const sm = w < 720, pile = q("pile"), info = q("info"), ov = q("ov");   // 폰처럼 좁은 화면: 판 · 단추를 줄임
            pile.style.transform = sm ? "scale(.68)" : ""; pile.style.transformOrigin = "bottom right"; pile.style.right = sm ? "6px" : "14px"; pile.style.bottom = (HUBBAR ? 54 : 0) + (sm ? 6 : 14) + "px";   // 본 프로그램 hub 의 오른쪽 아래 「☰ 메뉴」 손잡이(약 130×50) 자리를 비움
            bar.style.left = sm ? "6px" : "50%"; bar.style.bottom = sm ? "6px" : "12px"; bar.style.transform = sm ? "scale(.82)" : "translateX(-50%)"; bar.style.transformOrigin = "bottom left"; bar.style.flexWrap = sm ? "wrap" : "nowrap"; bar.style.maxWidth = sm ? "calc(122% - 212px)" : "";
                        info.style.fontSize = sm ? "13px" : "20px"; info.style.maxWidth = sm ? "calc(100% - 84px)" : ""; q("msg").style.fontSize = sm ? "14px" : "19px"; q("msg").style.top = sm ? "44px" : "12px"; q("msg").style.whiteSpace = sm ? "normal" : "nowrap"; q("msg").style.width = sm ? "max-content" : ""; q("msg").style.maxWidth = sm ? "88%" : ""; q("msg").style.textAlign = "center"; q("msg").style.boxSizing = "border-box";
            sp.style.left = sm ? "6px" : "12px"; sp.style.display = "none";
            small = sm; for (const [b, full, short] of BT) if (b !== decoBtn) b.textContent = sm ? short : full; decoLabel(); ov.style.boxSizing = "border-box"; ov.style.width = sm ? "92%" : ""; ov.style.fontSize = sm ? "16px" : "19px";
            if (!sm && bar.getBoundingClientRect().right > pile.getBoundingClientRect().left - 6) { bar.style.left = "12px"; bar.style.transform = "none"; bar.style.flexWrap = "wrap"; bar.style.maxWidth = "calc(100% - 262px)"; } }
        const ro = new ResizeObserver(fit); ro.observe(wrap);
        function mtx(x, y, z, ry, sx, sy, sz, rx, rz) { const m = new T.Matrix4(); m.compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)), new T.Vector3(sx, sy, sz)); return m; }
        // 모양 합치기: [모양, 행렬, 색, 무늬 번호(0 = 꼭짓점 색만), 무늬 좌표 방식] 목록 → BufferGeometry 하나 (무늬 번호는 꼭짓점 값 aL → 타일 한 장을 한 번에 그림)
        //   무늬 좌표 방식: { own: n } = 모양이 가진 좌표(가로 n 번 반복) / { a: 각도 } 또는 {} = 위에서 본 세계 좌표(타일끼리 무늬가 이어짐)
        function mergeParts(parts, ox, oz) {
            let n = 0; for (const p of parts) n += p[0].attributes.position.count;
            const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2), lay = new Float32Array(n), eg = new Float32Array(n * 2).fill(9), v = new T.Vector3(), nm = new T.Matrix3(), c = new T.Color(), geo = new T.BufferGeometry();
            let o = 0;
            for (const [g, m, color, mat, um] of parts) {
                const P = g.attributes.position, Nn = g.attributes.normal, U = g.attributes.uv, ca = um && um.a ? Math.cos(um.a) : 1, sa = um && um.a ? Math.sin(um.a) : 0; nm.getNormalMatrix(m); c.set(color);
                for (let i = 0; i < P.count; i++, o++) {
                    v.fromBufferAttribute(P, i).applyMatrix4(m); pos[o * 3] = v.x; pos[o * 3 + 1] = v.y; pos[o * 3 + 2] = v.z; lay[o] = mat || 0; if (um && um.e) { if (um.e[0]) eg[o * 2] = i === 1 ? 0.84 : 0; if (um.e[1]) eg[o * 2 + 1] = i === 2 ? 0.84 : 0; }
                    if (um) { if (um.own) { uv[o * 2] = U.getX(i) * um.own; uv[o * 2 + 1] = U.getY(i); } else { const wx = v.x + (ox || 0), wz = v.z + (oz || 0); uv[o * 2] = (wx * ca + wz * sa) / 2.4; uv[o * 2 + 1] = (wz * ca - wx * sa) / 2.4; } }
                    v.fromBufferAttribute(Nn, i).applyMatrix3(nm).normalize(); nor[o * 3] = v.x; nor[o * 3 + 1] = v.y; nor[o * 3 + 2] = v.z;
                    col[o * 3] = c.r; col[o * 3 + 1] = c.g; col[o * 3 + 2] = c.b;
                }
            }
            geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setAttribute("normal", new T.BufferAttribute(nor, 3)); geo.setAttribute("color", new T.BufferAttribute(col, 3)); geo.setAttribute("uv", new T.BufferAttribute(uv, 2)); geo.setAttribute("aL", new T.BufferAttribute(lay, 1)); geo.setAttribute("aE", new T.BufferAttribute(eg, 2));
            geo.computeBoundingSphere(); return geo;
        }
        // 땅 무늬 재질: 0 물체(색만) · 1 풀 · 2 숲 바닥 · 3 마을 바닥 · 4 물 · 5 자갈 · 6~8 밭 · 9 타일 옆면 · 10 돌바닥. 무늬는 테마별 games/islet/tex-N.js (없으면 단색)
        const MATN = ["", "g", "f", "v", "w", "r", "d", "d2", "d3", "s", "c"], texCache = {}; let mats = null, matsG = null, texVer = 0;
        // 화면 효과 값 (모든 땅 · 바다 재질이 같이 씀): 시간 · 구름 그늘 · 젖음 · 물가까지 거리 그림
        const UN = { uT: { value: 0 }, uCl: { value: 0 }, uWet: { value: 0 }, uDay: { value: 1 }, uHas: { value: 0 }, uArr: { value: null }, uTint: { value: null }, uSand: { value: null }, uSd: { value: null }, uSo: { value: null }, uSs: { value: 1 } };
        const NOISE = "float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);} float cloudS(vec2 p){p=p*.075+vec2(uT*.022,uT*.008);return smoothstep(.52,.78,ns(p)*.68+ns(p*2.3+7.)*.32);}";
        function landMat(o) {   // 타일 재질 하나: 무늬 번호로 무늬를 고르고, 물체 아랫부분은 살짝 어둡게, 구름 그늘 · 비에 젖은 색을 더함
            const m = new T.MeshLambertMaterial(Object.assign({ vertexColors: true }, o));
            m.onBeforeCompile = (sh) => {
                for (const k of ["uT", "uCl", "uWet", "uHas", "uArr", "uTint", "uSand"]) sh.uniforms[k] = UN[k];
                sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT; attribute float aL; attribute vec2 aE; varying vec2 vE; varying float vL; varying vec2 vUvT; varying vec3 vWP;").replace("#include <project_vertex>", "if(aL>.1&&aL<.4){ vec3 w0=(modelMatrix*vec4(position,1.)).xyz; float sw=max(position.y-.36,0.); transformed.x+=sin(uT*1.5+w0.x*1.7+w0.z)*.075*sw; transformed.z+=cos(uT*1.2+w0.z*1.9)*.055*sw; }\n#include <project_vertex>\nvL=aL; vE=aE; vUvT=uv; vWP=(modelMatrix*vec4(transformed,1.)).xyz;");
                sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nprecision highp sampler2DArray; uniform float uT,uCl,uWet,uHas; uniform sampler2DArray uArr; uniform vec3 uTint[11],uSand; varying float vL; varying vec2 vUvT,vE; varying vec3 vWP;\n" + NOISE)
                    .replace("#include <color_fragment>", "#include <color_fragment>\n{ int li=int(vL+.5); vec2 tu=li==9?vec2(vUvT.x,clamp(vUvT.y,.01,.99)):vUvT; if(li>=6&&li<=8) tu*=1.75; else if(li==2) tu*=1.45; else if(li==4) tu+=vec2(uT*.018,sin(uT*.5+vWP.x*2.)*.012); vec3 tc=texture(uArr,vec3(tu,max(vL-1.,0.))).rgb; if(li>0){ float gn=li>=6&&li<=8?1.22:li==4?.78:1.06; vec3 lc=uHas>.5?min(tc*gn,vec3(1.)):uTint[li]; vec3 gr=uHas>.5?min(texture(uArr,vec3(vWP.xz/2.4,0.)).rgb*1.06,vec3(1.)):uTint[1]; float ed=min(vE.x,vE.y);\nif(ed<1.&&li>0){ float nz=ns(vWP.xz*7.)*.65+ns(vWP.xz*19.)*.35, k=li==4?smoothstep(.0,.025,ed-.02-nz*.05):smoothstep(.0,.05,ed-.015-nz*.13); vec3 bk=li==4?uSand:gr; lc=mix(bk,lc,k); } diffuseColor.rgb*=lc; if(li==4) diffuseColor.rgb+=smoothstep(.62,.84,ns(vWP.xz*5.+uT*.5)*ns(vWP.xz*6.3-uT*.4)*1.5)*.22; if(li!=4&&li!=9) diffuseColor.rgb*=1.-uWet*.2; } else { diffuseColor.rgb*=mix(.62,1.,smoothstep(.29,.45,vWP.y)); if(vL>.1) diffuseColor.rgb*=mix(.74,1.2,smoothstep(.36,.82,vWP.y)); } }")
                    .replace("#include <opaque_fragment>", "outgoingLight*=1.-uCl*cloudS(vWP.xz);\n#include <opaque_fragment>");
            };
            m.customProgramCacheKey = () => "isletLand"; return m;
        }
        function seaMat() {   // 바다: 물결 무늬 · 얕은 물 · 물가로 밀려오는 물거품 · 반짝임
            const m = new T.MeshLambertMaterial({ color: 0x48a8e0, transparent: true, opacity: 0.86 });
            m.onBeforeCompile = (sh) => {
                for (const k of ["uT", "uCl", "uDay", "uSd", "uSo", "uSs"]) sh.uniforms[k] = UN[k];
                sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;").replace("#include <project_vertex>", "#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;");
                sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uT,uCl,uDay,uSs; uniform sampler2D uSd; uniform vec2 uSo; varying vec3 vWP;\n" + NOISE)
                    .replace("#include <opaque_fragment>", `{ vec2 p=vWP.xz; float fw=clamp(1.-fwidth(p.x+p.y)*1.6,0.,1.); vec2 q=(p-uSo)/uSs; float d=(q.x<0.||q.y<0.||q.x>1.||q.y>1.)?4.:texture2D(uSd,q).r*4.;
                        float a=ns(p*.42+vec2(uT*.09,uT*.05)), b=ns(p*1.25-vec2(uT*.13,uT*.07)); float big=ns(p*.07+3.);
                        outgoingLight*=.86+.16*big+.12*(a-.5)+.14*(b-.5)*fw;
                        float sh=exp(-d*1.15); outgoingLight=mix(outgoingLight,outgoingLight*vec3(1.02,1.22,1.1)+vec3(.05,.13,.1)*uDay,sh*.75);
                        float wv=sin(d*6.2+uT*1.1+a*7.); float foam=smoothstep(.11+.09*b,.03,d)*.8+smoothstep(.86,1.,wv)*smoothstep(.62,.3,d)*.34*smoothstep(.35,.7,b)*step(.0,d);
                        outgoingLight=mix(outgoingLight,vec3(.95,1.,1.)*mix(.22,.95,uDay),clamp(foam,0.,.9));
                        float sp=ns(p*3.1+vec2(uT*.45,0.))*ns(p*3.9-vec2(0.,uT*.4)); outgoingLight+=smoothstep(.66,.86,sp)*.24*mix(.35,1.,uDay)*fw;
                        outgoingLight*=1.-uCl*.75*cloudS(p); }
#include <opaque_fragment>`);
            };
            m.customProgramCacheKey = () => "isletSea"; return m;
        }
        // 밤 빛 번짐: 창문 · 등대 · 반딧불이 · 불꽃만 화면 1/4 크기로 따로 그려 흐린 뒤 화면 위에 더함 (본 화면 그리기는 그대로라 가벼움). 저사양에서는 끔, 느리면 스스로 꺼짐
        const BL = { on: true, k: 0, t: 0, n: 0, bad: 0 };
        function bloomInit() {
            const rt = () => new T.WebGLRenderTarget(4, 4, { depthBuffer: false }), vs = "varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }", mk = (fs, u, o) => new T.ShaderMaterial(Object.assign({ vertexShader: vs, fragmentShader: "varying vec2 v; uniform sampler2D a; " + fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false }, o));
            BL.a = rt(); BL.b = rt(); BL.c = rt(); BL.d = rt(); BL.sc = new T.Scene(); BL.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); BL.q = new T.Mesh(new T.PlaneGeometry(2, 2)); BL.q.frustumCulled = false; BL.sc.add(BL.q);
            BL.blur = mk("uniform vec2 d; void main(){ vec4 c=texture2D(a,v)*.227; c+=(texture2D(a,v+d*1.385)+texture2D(a,v-d*1.385))*.316; c+=(texture2D(a,v+d*3.231)+texture2D(a,v-d*3.231))*.0703; gl_FragColor=c; }", { a: { value: null }, d: { value: new T.Vector2() } });
            BL.add = mk("uniform sampler2D b; uniform float k; void main(){ vec3 c=texture2D(a,v).rgb*.75+texture2D(b,v).rgb*1.5; gl_FragColor=vec4((1.-exp(-c*1.6))*k,0.); }", { a: { value: null }, b: { value: null }, k: { value: 0 } }, { transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor });
            for (const m of [winM, flitM, fwM, beamM]) m.layers.enable(1);
        }
        function bloom(dt) {
            const k = Math.max(BL.k, fwA.length ? 0.55 : 0); if (opts.low || !BL.on || k < 0.02) { BL.t = BL.n = 0; return; } if (!BL.q) bloomInit();
            BL.t += dt; if (++BL.n >= 180) { const f = BL.n / BL.t; BL.t = BL.n = 0; if (f < 34 && !document.hidden) { if (++BL.bad >= 2) { BL.on = false; return; } } else BL.bad = 0; }   // 두 번 이어서 34장 밑이면 끔
            const sz = renderer.getDrawingBufferSize(BL.sz || (BL.sz = new T.Vector2())), w = Math.max(2, sz.x >> 2), h = Math.max(2, sz.y >> 2); if (BL.a.width !== w || BL.a.height !== h) { BL.a.setSize(w, h); BL.b.setSize(w, h); BL.c.setSize(w >> 1 || 1, h >> 1 || 1); BL.d.setSize(w >> 1 || 1, h >> 1 || 1); }
            const bg = scene.background, sh = renderer.shadowMap.autoUpdate, ac0 = renderer.autoClear, cc = renderer.getClearColor(BL.cc || (BL.cc = new T.Color())), ca = renderer.getClearAlpha(), lm = cam.layers.mask;
            scene.background = null; renderer.shadowMap.autoUpdate = false; renderer.setClearColor(0x000000, 0); cam.layers.set(1); renderer.setRenderTarget(BL.a); renderer.clear(); renderer.render(scene, cam); cam.layers.mask = lm; scene.background = bg;
            const pass = (src, dst, x, y) => { BL.q.material = BL.blur; BL.blur.uniforms.a.value = src.texture; BL.blur.uniforms.d.value.set(x / dst.width, y / dst.height); renderer.setRenderTarget(dst); renderer.render(BL.sc, BL.cam); };
            pass(BL.a, BL.b, 1, 0); pass(BL.b, BL.a, 0, 1); pass(BL.a, BL.c, 1.4, 0); pass(BL.c, BL.d, 0, 1.4); pass(BL.d, BL.c, 2.4, 0); pass(BL.c, BL.d, 0, 2.4);
            renderer.setRenderTarget(null); renderer.setClearColor(cc, ca); renderer.autoClear = false; BL.q.material = BL.add; BL.add.uniforms.a.value = BL.a.texture; BL.add.uniforms.b.value = BL.d.texture; BL.add.uniforms.k.value = k; renderer.render(BL.sc, BL.cam); renderer.autoClear = ac0; renderer.shadowMap.autoUpdate = sh;
        }
        const SDN = 256; let sdD = null;
        function coast() {   // 물가까지 거리 그림: 타일이 바뀔 때만 다시 셈 (0 = 물가, 4 = 먼바다)
            let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const t of tiles.values()) { const x = hx(t.q), z = hz(t.q, t.r); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
            if (x0 > x1) x0 = x1 = z0 = z1 = 0; const S = Math.max(x1 - x0, z1 - z0) + 11, ox = (x0 + x1) / 2 - S / 2, oz = (z0 + z1) / 2 - S / 2, u = S / SDN, F = new Float32Array(SDN * SDN).fill(4), rr = Math.ceil(5 / u), kx = Math.cos(Math.PI / 6), kz = 0.5, H = 0.985 * 0.866;
            for (const t of tiles.values()) {
                const cx = hx(t.q), cz = hz(t.q, t.r), ix = Math.round((cx - ox) / u), iz = Math.round((cz - oz) / u);
                for (let j = Math.max(0, iz - rr); j <= Math.min(SDN - 1, iz + rr); j++) for (let i = Math.max(0, ix - rr); i <= Math.min(SDN - 1, ix + rr); i++) {
                    const px = Math.abs(ox + (i + 0.5) * u - cx), pz = Math.abs(oz + (j + 0.5) * u - cz);
                    const d = Math.max(Math.max(px * kx + pz * kz, pz) - H, Math.hypot(px, pz) - 1.02); const o = j * SDN + i; if (d < F[o]) F[o] = d; }
            }
            for (let i = 0; i < F.length; i++) sdD[i] = clamp(F[i] / 4, 0, 1) * 255; UN.uSd.value.needsUpdate = true; UN.uSo.value.set(ox, oz); UN.uSs.value = S;
        }
        function applyTheme() {
            const n = W.theme | 0, th = TH(), fb = [0xffffff, th.g[3], th.g[4], 0xd8c8a8, 0x4aa8e0, 0xa89a80, FIELD[0], FIELD[1], FIELD[2], 0xb89a6a, 0xdcd6cc];
            const put = (tx) => { texVer++; UN.uHas.value = tx ? 1 : 0; if (tx) UN.uArr.value = tx; UN.uSand.value.set(th.g[1]); UN.uTint.value.forEach((c, i) => c.set(i ? fb[i] : 0xffffff)); };
            const ready = () => {
                const D = window.ISLET_TEX && window.ISLET_TEX[n]; if (!D || !alive) return;
                if (texCache[n]) { if ((W.theme | 0) === n) put(texCache[n]); return; }
                const Z = 256, buf = new Uint8Array(Z * Z * 4 * (MATN.length - 1)).fill(255);   // 무늬 10장을 겹겹이 쌓은 그림 하나로 (재질을 하나만 쓰려고)
                Promise.all(MATN.map((k, i) => new Promise((ok) => { if (!i || !D[k]) return ok(); const im = new Image(); im.onload = () => { try { const cv = document.createElement("canvas"); cv.width = cv.height = Z; const g = cv.getContext("2d"); g.translate(0, Z); g.scale(1, -1); g.drawImage(im, 0, 0, Z, Z); buf.set(g.getImageData(0, 0, Z, Z).data, (i - 1) * Z * Z * 4); } catch { /* 무시 */ } ok(); }; im.onerror = ok; im.src = D[k]; })))
                    .then(() => { if (!alive) return; const t = new T.DataArrayTexture(buf, Z, Z, MATN.length - 1); t.format = T.RGBAFormat; t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; texCache[n] = t; if ((W.theme | 0) === n) put(t); });
            };
            put(null); if (window.ISLET_TEX && window.ISLET_TEX[n]) ready(); else loadScript(BASE + "islet/tex-" + n + ".js").then(ready).catch(() => 0);
        }
        function build3d() {
            UN.uTint.value = MATN.map(() => new T.Color(1, 1, 1)); UN.uSo.value = new T.Vector2(); UN.uSand.value = new T.Color(); { const e = new T.DataArrayTexture(new Uint8Array(4 * 10).fill(255), 1, 1, 10); e.needsUpdate = true; UN.uArr.value = e; }
            sdD = new Uint8Array(SDN * SDN).fill(255); { const t = new T.DataTexture(sdD, SDN, SDN, T.RedFormat); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; UN.uSd.value = t; }
            scene = new T.Scene(); scene.background = new T.Color(0x9fd4f2); scene.fog = new T.Fog(0x9fd4f2, 60, opts.low ? 110 : 170);
            cam = new T.PerspectiveCamera(32, 1, 0.1, 400);
            hemi = new T.HemisphereLight(0xf4f8ff, 0x7a8a6a, 1.6); scene.add(hemi);
            sun = new T.DirectionalLight(0xfff2dc, 2.2); sun.castShadow = !opts.low; Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 75 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.00012; scene.add(sun); scene.add(sun.target);
            const bed = new T.Mesh(new T.PlaneGeometry(600, 600), new T.MeshLambertMaterial({ color: 0xe6d6a2 })); bed.rotation.x = -Math.PI / 2; bed.position.y = -0.5; scene.add(bed);
            waterM = seaMat(); const water = new T.Mesh(new T.PlaneGeometry(600, 600), waterM); water.rotation.x = -Math.PI / 2; water.position.y = 0.08; water.receiveShadow = true; scene.add(water);
            G.box = new T.BoxGeometry(1, 1, 1).toNonIndexed(); G.cone4 = new T.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).toNonIndexed(); G.cone8 = new T.ConeGeometry(0.5, 1, 8, 1).toNonIndexed(); G.cyl = new T.CylinderGeometry(0.5, 0.5, 1, 10, 1).toNonIndexed();
            G.hex = new T.CylinderGeometry(1, 1, 1, 6, 1).rotateY(Math.PI / 6).toNonIndexed();
            { const c = Math.cos(Math.PI / 3), s = Math.sin(Math.PI / 3), g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array([0, 0, 0, c, 0, s, 1, 0, 0]), 3)); g.setAttribute("normal", new T.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]), 3)); G.wedge = g; }   // 변 0 의 세모 (가운데 → 60도 모서리 → 0도 모서리)
            mats = landMat(); matsG = landMat({ transparent: true, opacity: 0.82 }); mat = mats;
            { const g = new T.CylinderGeometry(0.5, 0.5, 1, 3).rotateX(-Math.PI / 2).translate(0, 0.25, 0).scale(1 / 0.866, 1 / 0.75, 1).toNonIndexed(); g.computeVertexNormals(); G.prism = g; }   // 박공지붕 (밑변 1 · 높이 1 · 길이 1, 용마루는 z 방향)
            G.dome = new T.SphereGeometry(0.5, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed();
            G.ico = new T.IcosahedronGeometry(0.5, 0); if (G.ico.index) G.ico = G.ico.toNonIndexed();
            slotM = new T.InstancedMesh(new T.CylinderGeometry(0.93, 0.93, 0.04, 6).rotateY(Math.PI / 6), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, depthWrite: false }), 900); slotM.count = 0; slotM.frustumCulled = false; scene.add(slotM);
            slotR = new T.InstancedMesh(new T.RingGeometry(0.875, 0.91, 6, 1).rotateX(-Math.PI / 2).translate(0, 0.03, 0), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false }), 900); slotR.instanceMatrix = slotM.instanceMatrix; slotR.count = 0; slotR.frustumCulled = false; scene.add(slotR);
            markM = new T.InstancedMesh(new T.SphereGeometry(0.13, 10, 8), new T.MeshBasicMaterial({ color: 0xffffff }), 6); markM.count = 0; markM.frustumCulled = false; markM.setColorAt(0, new T.Color(0xffffff)); scene.add(markM);
            ghost = new T.Mesh(new T.BufferGeometry(), matsG); ghost.visible = false; scene.add(ghost);
            fallM = new T.InstancedMesh(new T.BoxGeometry(0.09, 0.01, 0.07), new T.MeshBasicMaterial({ color: 0xffffff }), opts.low ? 40 : 90); fallM.visible = false; fallM.frustumCulled = false; scene.add(fallM);
            for (let k = 0; k < fallM.count; k++) fallA.push({ x: (Math.random() - 0.5) * 36, z: (Math.random() - 0.5) * 36, o: Math.random() * 9, sp: 0.5 + Math.random() * 0.6 });
            winM = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: 0xffe28a }), 1500); winM.count = 0; winM.visible = false;
            { const cv = document.createElement("canvas"); cv.width = cv.height = 64; const g = cv.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.4, "rgba(255,255,255,.42)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
              glowM = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv), color: 0xffa64a, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }), 800); glowM.count = 0; glowM.visible = false;   // 밤: 집 둘레 땅에 번지는 불빛
              const c2 = document.createElement("canvas"); c2.width = 64; c2.height = 32; const g2 = c2.getContext("2d"), im2 = g2.createImageData(64, 32); for (let y = 0; y < 32; y++) for (let x = 0; x < 64; x++) { const o = (y * 64 + x) * 4, w = 0.12 + 0.88 * x / 63, e = Math.abs((y - 15.5) / 15.5) / w; im2.data[o] = im2.data[o + 1] = im2.data[o + 2] = 255; im2.data[o + 3] = 255 * Math.max(0, 1 - e * e) * Math.pow(1 - x / 63, 1.4); } g2.putImageData(im2, 0, 0);
              beamM = new T.InstancedMesh(new T.PlaneGeometry(3.2, 1.3).translate(1.6, 0, 0).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c2), color: 0xffe6a0, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }), 40); beamM.count = 0; beamM.visible = false; }   // 밤: 등대 빛줄기
            smokeM = new T.InstancedMesh(new T.PlaneGeometry(2.6, 2.6), new T.MeshBasicMaterial({ map: glowM.material.map, color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false }), 252); smokeM.count = 0;
            rainM = new T.InstancedMesh(new T.BoxGeometry(0.012, 0.3, 0.012), new T.MeshBasicMaterial({ color: 0xd4e6ff, transparent: true, opacity: 0.65, depthWrite: false }), opts.low ? 100 : 260); rainM.visible = false;
            for (let k = 0; k < rainM.count; k++) rainA.push({ x: (Math.random() - 0.5) * 30, z: (Math.random() - 0.5) * 30, o: Math.random() * 9, sp: 0.8 + Math.random() * 0.4 });
            const W1 = 0xffffff, im = (geo, n, basic) => { const m = new T.InstancedMesh(geo, basic ? new T.MeshLambertMaterial({ color: 0xffffff }) : new T.MeshLambertMaterial({ vertexColors: true }), n); m.count = 0; m.castShadow = !opts.low; return m; };
            { const HR = 0x5a3a28, TR = 0x4a4654;   // 주민: 옷(사람마다 색) · 머리 · 모자(밀짚모자/겨울 털모자) · 비 올 때 우산
              ACT.man.m = im(mergeParts([[G.cone8, mtx(0, 0.02, 0, 0, 0.085, 0.13, 0.07), W1], [G.cyl, mtx(0, 0.022, 0, 0, 0.05, 0.055, 0.042), W1], [G.box, mtx(-0.031, 0.022, 0, 0, 0.013, 0.05, 0.018, 0, -0.35), W1], [G.box, mtx(0.031, 0.022, 0, 0, 0.013, 0.05, 0.018, 0, 0.35), W1], [G.box, mtx(-0.012, -0.045, 0.004, 0, 0.015, 0.03, 0.022), TR], [G.box, mtx(0.012, -0.045, 0.004, 0, 0.015, 0.03, 0.022), TR]]), 80);
              ACT.man.m2 = im(mergeParts([[G.ico, mtx(0, 0, 0, 0.3, 0.052, 0.054, 0.05), W1], [G.ico, mtx(0, 0.009, -0.007, 0.9, 0.056, 0.05, 0.05), HR], [G.box, mtx(-0.01, 0.002, 0.0245, 0, 0.006, 0.008, 0.004), 0x2a2020], [G.box, mtx(0.01, 0.002, 0.0245, 0, 0.006, 0.008, 0.004), 0x2a2020]]), 80);
              ACT.man.m3 = im(mergeParts([[G.cyl, mtx(0, 0.018, 0, 0, 0.092, 0.006, 0.092), W1], [G.cyl, mtx(0, 0.032, 0, 0, 0.05, 0.026, 0.05), W1], [G.cyl, mtx(0, 0.024, 0, 0, 0.053, 0.008, 0.053), 0xb04a3a]]), 80); ACT.man.m5 = im(mergeParts([[G.cone8, mtx(0, 0.032, 0, 0, 0.056, 0.05, 0.056), W1], [G.cyl, mtx(0, 0.013, 0, 0, 0.06, 0.014, 0.06), 0xffffff], [G.ico, mtx(0, 0.06, 0, 0, 0.02, 0.02, 0.02), 0xffffff]]), 80);
              ACT.man.m4 = im(mergeParts([[G.cone8, mtx(0, 0.1, 0, 0, 0.19, 0.045, 0.19), W1], [G.cyl, mtx(0, 0.045, 0, 0, 0.008, 0.11, 0.008), 0x5a4a3a]]), 80); }
            ACT.cat.m = im(mergeParts([[G.box, mtx(0, 0.08, 0, 0, 0.1, 0.09, 0.2), W1], [G.box, mtx(0, 0.13, 0.13, 0, 0.09, 0.09, 0.09), W1], [G.cone4, mtx(-0.03, 0.2, 0.13, 0, 0.04, 0.05, 0.04), W1], [G.cone4, mtx(0.03, 0.2, 0.13, 0, 0.04, 0.05, 0.04), W1], [G.box, mtx(0, 0.15, -0.13, 0, 0.03, 0.03, 0.14, -0.6), W1]]), 12);
            ACT.dog.m = im(mergeParts([[G.box, mtx(0, 0.11, 0, 0, 0.12, 0.12, 0.26), W1], [G.box, mtx(0, 0.17, 0.17, 0, 0.11, 0.11, 0.11), W1], [G.box, mtx(-0.06, 0.16, 0.18, 0, 0.03, 0.09, 0.05), 0x7a5a3a], [G.box, mtx(0.06, 0.16, 0.18, 0, 0.03, 0.09, 0.05), 0x7a5a3a], [G.box, mtx(0, 0.2, -0.16, 0, 0.03, 0.03, 0.12, -0.7), W1]]), 8);
            ACT.deer.m = im(mergeParts([[G.box, mtx(0, 0.26, 0, 0, 0.13, 0.14, 0.32), W1], [G.box, mtx(0, 0.4, 0.17, 0, 0.07, 0.2, 0.07, 0.5), W1], [G.box, mtx(0, 0.5, 0.24, 0, 0.09, 0.09, 0.14), W1], [G.box, mtx(-0.04, 0.6, 0.22, 0, 0.02, 0.12, 0.02, 0, 0.4), 0x9a8060], [G.box, mtx(0.04, 0.6, 0.22, 0, 0.02, 0.12, 0.02, 0, -0.4), 0x9a8060], ...[[-0.045, 0.11], [0.045, 0.11], [-0.045, -0.11], [0.045, -0.11]].map(([lx, lz]) => [G.box, mtx(lx, 0.1, lz, 0, 0.03, 0.2, 0.03), 0xb0b0b0])]), 8);
            ACT.bird.m = im(mergeParts([[G.ico, mtx(0, 0, 0, 0, 0.07, 0.06, 0.17), W1], [G.cone4, mtx(0, 0.005, -0.11, 0, 0.07, 0.09, 0.015, -Math.PI / 2), W1], [G.cone4, mtx(0.1, 0.03, -0.01, 0, 0.1, 0.18, 0.014, 0, -Math.PI / 2 + 0.3), W1], [G.cone4, mtx(-0.1, 0.03, -0.01, 0, 0.1, 0.18, 0.014, 0, Math.PI / 2 - 0.3), W1], [G.cone4, mtx(0, 0, 0.09, 0, 0.03, 0.05, 0.03, Math.PI / 2), 0xf0a030]]), 12);
            const DK = 0x2a2a30;
            ACT.sheep.m = im(mergeParts([[G.ico, mtx(0, 0.2, 0, 0, 0.26, 0.22, 0.34), W1], [G.ico, mtx(0, 0.3, 0.02, 0.6, 0.18, 0.12, 0.22), W1], [G.box, mtx(0, 0.24, 0.2, 0, 0.1, 0.11, 0.12), 0x3a3a42], ...[[-0.06, 0.09], [0.06, 0.09], [-0.06, -0.09], [0.06, -0.09]].map(([lx, lz]) => [G.box, mtx(lx, 0.05, lz, 0, 0.035, 0.1, 0.035), 0x3a3a42])]), 16);
            duckM = im(mergeParts([[G.box, mtx(0, 0.03, 0, 0, 0.07, 0.05, 0.11), W1], [G.box, mtx(0, 0.045, -0.06, 0, 0.04, 0.03, 0.04, -0.5), W1], [G.box, mtx(0, 0.075, 0.05, 0, 0.045, 0.045, 0.045), 0x2a7a4a], [G.box, mtx(0, 0.07, 0.085, 0, 0.025, 0.012, 0.03), 0xf0a030]]), 10);
            fishM = im(mergeParts([[G.box, mtx(0, 0, 0, 0, 0.035, 0.055, 0.13), 0xc8d8e8], [G.cone4, mtx(0, 0, -0.09, 0, 0.02, 0.07, 0.07, -Math.PI / 2), 0x8ab0d0], [G.box, mtx(0, 0.035, 0, 0, 0.008, 0.03, 0.05), 0x8ab0d0]]), 4);
            splM = new T.InstancedMesh(new T.RingGeometry(0.38, 0.5, 20).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }), 8); splM.count = 0;
            fwM = new T.InstancedMesh(new T.BoxGeometry(0.05, 0.05, 0.05), new T.MeshBasicMaterial({ color: 0xffffff }), 140); fwM.count = 0;
            { const BC = [0xe8544a, 0xf0b030, 0x4a90d8], lm2 = (c0) => new T.MeshLambertMaterial({ color: c0 });
              for (let k = 0; k < 2; k++) { const g = new T.Group(), env = new T.Mesh(new T.SphereGeometry(1, 12, 9), lm2(BC[(k + Math.floor(Math.random() * 3)) % 3])), band = new T.Mesh(new T.CylinderGeometry(1.02, 1.02, 0.28, 12, 1, true), lm2(0xfff6e0)), neck = new T.Mesh(new T.CylinderGeometry(0.42, 0.2, 0.7, 8), env.material), bsk = new T.Mesh(new T.BoxGeometry(0.34, 0.26, 0.34), lm2(0x8a5a3a)); env.scale.set(1, 1.15, 1); neck.position.y = -1.3; bsk.position.y = -1.95; g.add(env, band, neck, bsk); g.scale.setScalar(0.9); scene.add(g); balloons.push({ g, a: Math.random() * 6.28 + k * 3, r: 24 + k * 7, y: 5.5 + k * 1.8, ph: Math.random() * 6 }); } }
            VEH.train.m = im(mergeParts([[G.box, mtx(0, 0.025, 0, 0, 0.12, 0.03, 0.25), DK], [G.box, mtx(0, 0.08, 0.02, 0, 0.13, 0.09, 0.2), 0xd8474a], [G.box, mtx(0, 0.125, -0.085, 0, 0.14, 0.17, 0.09), 0xb83a3e], [G.box, mtx(0, 0.215, -0.085, 0, 0.16, 0.014, 0.11), DK], [G.cyl, mtx(0, 0.16, 0.08, 0, 0.05, 0.08, 0.05), DK], [G.cyl, mtx(0, 0.205, 0.08, 0, 0.065, 0.015, 0.065), DK], [G.box, mtx(0, 0.06, 0.125, 0, 0.1, 0.03, 0.012), 0xffe9a0]]), 4);
            VEH.train.m2 = im(mergeParts([[G.box, mtx(0, 0.025, 0, 0, 0.12, 0.03, 0.24), DK], [G.box, mtx(0, 0.095, 0, 0, 0.135, 0.11, 0.23), W1], [G.box, mtx(0, 0.157, 0, 0, 0.15, 0.014, 0.25), 0x8a8a94], [G.box, mtx(0, 0.1, 0, 0, 0.14, 0.035, 0.17), 0x9ad0ff]]), 8);
            VEH.boat.m = im(mergeParts([[G.box, mtx(0, 0.025, -0.02, 0, 0.11, 0.05, 0.22), 0x9a6a3a], [G.cone4, mtx(0, 0.025, 0.13, 0, 0.11, 0.1, 0.05, Math.PI / 2), 0x9a6a3a], [G.box, mtx(0, 0.052, -0.02, 0, 0.12, 0.008, 0.23), 0xe8dcc0], [G.box, mtx(0, 0.15, 0, 0, 0.012, 0.22, 0.012), 0x6a4a2a], [G.box, mtx(0, 0.165, 0.045, 0, 0.008, 0.15, 0.1), W1], [G.box, mtx(0, 0.265, -0.02, 0, 0.006, 0.03, 0.05), 0xd8474a]]), 6);
            millM = im(mergeParts([[G.box, mtx(0, 0, 0, 0, 0.05, 0.44, 0.012), 0xfdf6e8], [G.box, mtx(0, 0, 0, 0, 0.44, 0.05, 0.012), 0xfdf6e8]]), 120);
            flitM = new T.InstancedMesh(new T.BoxGeometry(0.07, 0.004, 0.05), new T.MeshBasicMaterial({ color: 0xffffff }), 18); flitM.count = 0;
            for (const m of [winM, glowM, beamM, smokeM, rainM, millM, flitM, duckM, fishM, splM, fwM, VEH.train.m, VEH.train.m2, VEH.boat.m, ...Object.values(ACT).flatMap((a) => [a.m, a.m2, a.m3, a.m4, a.m5].filter(Boolean))]) { m.frustumCulled = false; scene.add(m); }
            const gm = new T.MeshLambertMaterial({ color: 0xffffff });
            for (let k = 0; k < 6; k++) { const g = new T.Group(), body = new T.Mesh(new T.SphereGeometry(0.5, 8, 6).scale(0.13, 0.11, 0.34), gm), wg = (d) => new T.ConeGeometry(0.1, 0.46, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 0.14).rotateX(Math.PI / 2).rotateX(-Math.PI / 2).rotateZ(-d * Math.PI / 2).rotateX(Math.PI / 2), wl = new T.Mesh(wg(-1), gm), wr = new T.Mesh(wg(1), gm); wl.position.x = -0.22; wr.position.x = 0.22; const pl = new T.Group(), pr = new T.Group(); pl.add(wl); pr.add(wr); g.add(body, pl, pr); g.scale.setScalar(0.4); scene.add(g); gulls.push({ g, pl, pr, cx: (Math.random() - 0.5) * 14, cz: (Math.random() - 0.5) * 14, r: 3 + Math.random() * 6, y: 3.5 + Math.random() * 2.5, a: Math.random() * 6.28, sp: (0.25 + Math.random() * 0.3) * (Math.random() < 0.5 ? -1 : 1), f: Math.random() * 6 }); }
        }
        // 타일 한 장의 모양: 밑판 + 변마다 종류에 맞는 꾸밈 (씨앗값으로 정해짐)
        function tileGeo(e, seed, lm, deco, ox, oz, live) {
            const out = { wins: [], chims: [], mills: [], glows: [], beams: [] }, A = (x, y, z, sx, sy, sz, col, g, ry, rx, rz) => P.push([g || G.box, mtx(x, TOP + y, z, ry || 0, sx, sy, sz, rx, rz), col]);
            const r = rng(seed), pick = (a) => a[Math.floor(r() * a.length)], th = TH(), P = [], cnt = (t) => e.split(t).length - 1, WH = 0xffffff;
            P.push([G.hex, mtx(0, 0.12, 0, 0, 1.001, 0.24, 1.001), 0x8a6a4a]); P.push([G.hex, mtx(0, 0.15, 0, 0, 0.985, 0.3, 0.985), WH, 9, { own: 3 }]); P.push([G.hex, mtx(0, TOP, 0, 0, 0.985, 0.006, 0.985), WH, 1, {}]);   // 옆면(흙층) · 윗면(풀)
            const RTk = { R: [], T: [] }; for (let k = 0; k < 6; k++) if (RTk[e[k]]) RTk[e[k]].push(k);
            const curved = (ty) => RTk[ty].length === 2 && RTk[ty][1] - RTk[ty][0] !== 3;   // 변 2개가 마주 보지 않으면 굽은 길로 그림
            const hub = cnt("R") ? "R" : cnt("T") ? "T" : null, fm = 6 + Math.floor(r() * 3), conif = [0.5, 0.15, 0.4, 0.85][W.theme | 0] || 0.5;
            for (let k = 0; k < 6; k++) {
                const a = (30 + 60 * k) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), t = e[k];
                const L = (rho, tg, y, sx, sy, sz, col, g, ry) => P.push([g || G.box, mtx(ca * rho - sa * tg, y, sa * rho + ca * tg, -a + (ry || 0), sx, sy, sz), col]);
                const Lm = (rho, tg, y, sx, sy, sz, mi) => P.push([G.box, mtx(ca * rho - sa * tg, y, sa * rho + ca * tg, -a, sx, sy, sz), WH, mi, {}]);
                const wedge = (mi, y, ra) => P.push([G.wedge, mtx(0, y, 0, -k * Math.PI / 3, 0.97, 1, 0.97), WH, mi, { a: ra || 0, e: [e[(k + 5) % 6] !== t, e[(k + 1) % 6] !== t] }]);
                if (t === "F") {
                    wedge(2, TOP + 0.005);
                    for (let i = 0; i < 4; i++) {   // 나무 4그루: 침엽수(원뿔 3단) 또는 활엽수(잎 덩어리 3개)
                        const rho = 0.24 + r() * 0.6, tg = (r() - 0.5) * rho * 0.95, s = 0.7 + r() * 0.55, X = ca * rho - sa * tg, Z = sa * rho + ca * tg, c = pick(th.tree), c2 = pick(th.tree);
                        P.push([G.cyl, mtx(X, TOP + 0.07 * s, Z, 0, 0.05 * s, 0.14 * s, 0.05 * s), 0x7a5236]);
                        if (r() < conif) { P.push([G.cone8, mtx(X, TOP + 0.2 * s, Z, r() * 3, 0.3 * s, 0.22 * s, 0.3 * s), c, 0.25]); P.push([G.cone8, mtx(X, TOP + 0.33 * s, Z, r() * 3, 0.23 * s, 0.2 * s, 0.23 * s), c, 0.25]); P.push([G.cone8, mtx(X, TOP + 0.45 * s, Z, r() * 3, 0.15 * s, 0.18 * s, 0.15 * s), c2, 0.25]); }
                        else { P.push([G.ico, mtx(X, TOP + 0.26 * s, Z, r() * 3, 0.3 * s, 0.26 * s, 0.3 * s), c, 0.25]); P.push([G.ico, mtx(X + 0.08 * s, TOP + 0.21 * s, Z + 0.05 * s, r() * 3, 0.2 * s, 0.18 * s, 0.2 * s), c2, 0.25]); P.push([G.ico, mtx(X - 0.07 * s, TOP + 0.33 * s, Z - 0.04 * s, r() * 3, 0.19 * s, 0.17 * s, 0.19 * s), c2, 0.25]); }
                    }
                } else if (t === "H") {
                    wedge(3, TOP + 0.005);
                    for (let i = 0; i < 2; i++) {   // 집 2채: 벽 · 바닥 띠 · 박공지붕 · 문 · 창 · 굴뚝
                        const tn = W.theme | 0, two = r() < 0.3, rho = 0.38 + i * 0.32 + r() * 0.06, tg = (i ? 1 : -1) * (0.08 + r() * 0.12) * (r() < 0.5 ? 1 : -1), ry = r() * 6.28, w = (0.2 + r() * 0.06) * (tn === 1 ? 1.08 : 1), d = w * (tn === 1 ? 0.78 : 0.82), h = (tn === 1 ? 0.115 : 0.13) + (two ? 0.11 : 0), rh = (0.1 + r() * 0.04) * (tn === 3 ? 1.45 : 1), kind = r();
                        const X = ca * rho - sa * tg, Z = sa * rho + ca * tg, an = -a + ry, cs = Math.cos(an), sn = Math.sin(an), wall = pick(HWALL[tn] || WALL), roof = pick(HROOF[tn] || ROOF); out.glows.push([X, Z, 0.85]);
                        const Hh = (lx, y, lz, sx, sy, sz, col, g) => P.push([g || G.box, mtx(X + lx * cs + lz * sn, TOP + y, Z - lx * sn + lz * cs, an, sx, sy, sz), col]);
                        if (tn === 3 && i === 1 && kind < 0.16) {   // 설원: 얼음집
                            Hh(0, 0.035, 0, 0.27, 0.23, 0.27, 0xeef6ff, G.dome); Hh(0, 0.035, 0.13, 0.11, 0.1, 0.12, 0xdce9f6, G.dome); Hh(0, 0.04, 0.186, 0.05, 0.065, 0.02, 0x3a4a66);
                            for (const y of [0.06, 0.1]) Hh(0, y, 0, 0.274 - y * 0.6, 0.005, 0.274 - y * 0.6, 0xc4d8ec, G.cyl); out.wins.push([X + 0.196 * sn, TOP + 0.04, Z + 0.196 * cs, an, 0.036, 0.05, 0.008]); continue;
                        }
                        Hh(0, 0.012, 0, w * (tn === 1 ? 1.16 : 1.06), 0.024, d * (tn === 1 ? 1.18 : 1.06), 0x9a8a78); Hh(0, h / 2, 0, w, h, d, wall);
                        const posts = (col, th2) => { for (const px of [-1, 1]) for (const pz of [-1, 1]) Hh(px * w / 2, h / 2, pz * d / 2, th2, h, th2, col); };
                        if (tn === 1) {   // 벚꽃: 기와집 (흰 벽 · 나무 기둥 · 넓은 처마 · 살짝 들린 추녀 · 흰 용마루)
                            posts(0x6a4430, 0.02); if (two) { Hh(0, 0.118, 0, w * 1.34, 0.05, d * 1.38, roof, G.cone4); Hh(0, 0.1, 0, w * 1.3, 0.008, d * 1.34, 0x6a4430); }
                            Hh(0, h + 0.004, 0, w * 1.2, 0.012, d * 1.26, 0x6a4430); Hh(0, h + 0.042, 0, w * 1.38, 0.07, d * 1.44, roof, G.cone4); Hh(0, h + 0.022, 0, w * 0.8, rh * 0.95, d * 0.98, roof, G.prism);
                            Hh(0, h + 0.024 + rh * 0.95, 0, 0.018, 0.013, d * 1.02, 0xd8dadc); for (const px of [-1, 1]) for (const pz of [-1, 1]) Hh(px * w * 0.65, h + 0.018, pz * d * 0.68, 0.024, 0.02, 0.024, roof);
                        } else {
                            Hh(0, h, 0, w * 1.22, rh, d * 1.14, roof, G.prism); Hh(0, h + rh * 0.42, 0, w * 0.5, rh * 0.5, d * (tn === 3 ? 1.135 : 1.145), wall, G.prism);
                            if (tn === 0) {   // 초원: 나무 골조 집 · 곁채 · 창가 꽃
                                if (kind < 0.5) { posts(0x7a5236, 0.018); Hh(0, h - 0.008, 0, w * 1.03, 0.014, d * 1.03, 0x7a5236); if (two) Hh(0, h * 0.5, 0, w * 1.03, 0.012, d * 1.03, 0x7a5236); }
                                if (kind > 0.35 && kind < 0.72) { Hh(w * 0.62, 0.045, 0, w * 0.42, 0.09, d * 0.72, wall); Hh(w * 0.62, 0.09, 0, w * 0.52, 0.055, d * 0.82, roof, G.prism); }
                                for (const lx of [-w * 0.28, w * 0.28]) Hh(lx, h - 0.084, d / 2 + 0.008, 0.05, 0.014, 0.018, kind < 0.33 ? 0xff7eb6 : kind < 0.66 ? 0xffe066 : 0xff8a5a);
                            } else if (tn === 2) {   // 단풍: 통나무집 · 돌굴뚝 · 장작더미
                                for (let y = 0.035; y < h; y += 0.03) Hh(0, y, 0, w * 1.035, 0.008, d * 1.035, 0x5e3c24); posts(0x6a4428, 0.022);
                                if (kind < 0.55) { const ch = h + rh * 0.95; Hh(-w * 0.55, ch / 2, 0, 0.05, ch, 0.055, 0x9c968c); Hh(-w * 0.55, ch, 0, 0.06, 0.014, 0.065, 0x7c766c); out.chims.push([X - w * 0.55 * cs, TOP + ch + 0.03, Z + w * 0.55 * sn]); }
                                if (kind > 0.45) for (let k = 0; k < 3; k++) Hh(w * 0.6 + (k === 2 ? 0 : (k - 0.5) * 0.032), k === 2 ? 0.045 : 0.018, 0, 0.028, 0.028, d * 0.6, k % 2 ? 0xc89a62 : 0xa87848);
                            } else if (tn === 3) {   // 설원: 가파른 지붕 위에 쌓인 눈 · 처마 고드름
                                Hh(0, h + 0.02, 0, w * 1.14, rh, d * 1.17, 0xf8fbff, G.prism); for (let k = 0; k < 4; k++) for (const px of [-1, 1]) Hh(px * w * 0.6, h - 0.008, (k - 1.5) * d * 0.27, 0.01, k % 2 ? 0.03 : 0.02, 0.01, 0xd4e8fa);
                                Hh(0, 0.01, 0, w * 1.4, 0.03, d * 1.45, 0xf4f8fd, G.dome);
                            }
                        }
                        Hh(0, 0.045, d / 2 + 0.004, 0.05, 0.09, 0.012, tn === 1 ? 0x8a5a3a : 0x6a4a3a);
                        for (const lx of [-w * 0.28, w * 0.28]) { Hh(lx, h - 0.055, 0, 0.042, 0.046, d + 0.008, 0x4a6a8a); out.wins.push([X + lx * cs, TOP + h - 0.055, Z - lx * sn, an, 0.046, 0.05, d + 0.018]); }
                        if (two && tn !== 1) for (const lx of [-w * 0.28, w * 0.28]) Hh(lx, 0.07, 0, 0.042, 0.046, d + 0.008, 0x4a6a8a);
                        if (tn !== 2 && tn !== 1 && r() < 0.5) { const lx = w * 0.26, y = h + rh * 0.62; Hh(lx, y, 0, 0.036, 0.1, 0.036, 0xa05a4a); if (tn === 3) Hh(lx, y + 0.053, 0, 0.044, 0.014, 0.044, 0xf8fbff); out.chims.push([X + lx * cs, TOP + y + 0.07, Z - lx * sn]); }
                    }
                } else if (t === "W") { wedge(k % 2 ? fm : 6 + (fm - 5) % 3, TOP + 0.007, -a); if (r() < 0.25) { const rho = 0.35 + r() * 0.4; L(rho, (r() - 0.5) * 0.3, TOP + 0.035, 0.07, 0.07, 0.09, 0xe0c060, G.cyl); } }
                else if ((t === "R" || t === "T") && curved(t)) { /* 굽은 길은 아래에서 한꺼번에 그림 */ } else if (t === "R") { if (cnt("R") >= 3) wedge(4, TOP + 0.009); else { L(0.433, 0, TOP + 0.003, 0.866, 0.014, 0.5, th.g[1]); Lm(0.433, 0, TOP + 0.007, 0.88, 0.012, 0.42, 4); } }
                else if (t === "T") { Lm(0.433, 0, TOP + 0.011, 0.88, 0.02, 0.24, 5); for (const tg of [-0.07, 0.07]) L(0.433, tg, TOP + 0.03, 0.88, 0.02, 0.025, 0x4a4a52); for (let i = 0; i < 4; i++) L(0.12 + i * 0.22, 0, TOP + 0.024, 0.05, 0.012, 0.22, 0x6a4a2a); }
                else if (r() < 0.4) { const rho = 0.3 + r() * 0.5, tg = (r() - 0.5) * 0.3; if (r() < 0.5) L(rho, tg, TOP + 0.03, 0.1, 0.06, 0.1, pick([0xff7eb6, 0xfff1a8, 0xffffff, th.tree[0]]), G.cone8); else L(rho, tg, TOP + 0.03, 0.12, 0.08, 0.1, 0x9a9aa2, G.ico); }
            }
            if (hub === "R") { if (!curved("R")) P.push([G.cyl, mtx(0, TOP + 0.007, 0, 0, 0.5, 0.012, 0.5), WH, 4, {}]); } else if (hub === "T") { if (!curved("T")) P.push([G.cyl, mtx(0, TOP + 0.013, 0, 0, 0.3, 0.02, 0.3), WH, 5, {}]); }
            else if (lm === "plaza") { P.push([G.cyl, mtx(0, TOP + 0.014, 0, 0, 0.7, 0.02, 0.7), WH, 10, {}]); A(0, 0.05, 0, 0.28, 0.07, 0.28, 0xb8b8c0, G.cyl); A(0, 0.088, 0, 0.22, 0.01, 0.22, 0x5aa8e0, G.cyl); A(0, 0.15, 0, 0.04, 0.14, 0.04, 0xb8b8c0, G.cyl); A(0, 0.23, 0, 0.1, 0.02, 0.1, 0xb8b8c0, G.cyl); }
            else if (lm === "market") { P.push([G.cyl, mtx(0, TOP + 0.014, 0, 0, 0.7, 0.02, 0.7), WH, 10, {}]); for (const sx of [-0.14, 0.14]) { A(sx, 0.07, 0, 0.2, 0.1, 0.18, 0x9a6a3a); for (let k = 0; k < 4; k++) A(sx - 0.075 + k * 0.05, 0.24, 0, 0.05, 0.02, 0.26, k % 2 ? 0xffffff : sx < 0 ? 0xd8574a : 0x4a78c8); for (const pz of [-0.1, 0.1]) A(sx, 0.16, pz, 0.015, 0.16, 0.015, 0x6a4a2a); for (let k = 0; k < 3; k++) A(sx - 0.06 + k * 0.06, 0.135, 0.03, 0.045, 0.03, 0.045, [0xff8a30, 0xd8474a, 0xf0d050][k]); } }
            else if (lm === "tower") { P.push([G.cyl, mtx(0, TOP + 0.014, 0, 0, 0.54, 0.02, 0.54), WH, 10, {}]); A(0, 0.34, 0, 0.2, 0.66, 0.2, 0xe8dcc0); A(0, 0.72, 0, 0.26, 0.1, 0.26, 0xd8ccb0); for (const [x, z] of [[0, 0.102], [0, -0.102], [0.102, 0], [-0.102, 0]]) A(x, 0.56, z, 0.11, 0.02, 0.11, 0xffffff, G.cyl, 0, z ? Math.PI / 2 : 0, x ? Math.PI / 2 : 0); A(0, 0.9, 0, 0.3, 0.28, 0.3, 0x3a4250, G.cone4); }
            else if (lm === "gmill") { A(0, 0.35, 0, 0.32, 0.7, 0.32, 0xf6e7c8, G.cyl); A(0, 0.8, 0, 0.4, 0.22, 0.4, 0xd8574a, G.cone8); if (live) out.mills.push([0, TOP + 0.62, 0.19, 1.73]); else for (let i = 0; i < 4; i++) A(0, 0.62, 0.19, 0.07, 0.76, 0.015, 0xfdf6e8, G.box, 0, 0, i * Math.PI / 2 + 0.5); A(0, 0.62, 0.2, 0.08, 0.08, 0.04, 0x8a5a3a); }
            else if (lm === "elder") { A(0, 0.2, 0, 0.14, 0.4, 0.14, 0x6a4a2e, G.cyl); for (let k = 0; k < 5; k++) A(Math.cos(k * 1.257) * 0.09, 0.03, Math.sin(k * 1.257) * 0.09, 0.05, 0.06, 0.16, 0x5a3e26, G.box, Math.PI / 2 - k * 1.257); for (let k = 0; k < 7; k++) { const an = k * 0.898 + 0.3, rr = 0.24 + (k % 2) * 0.05; A(Math.cos(an) * rr, 0.46 + (k % 3) * 0.07, Math.sin(an) * rr, 0.38, 0.3, 0.38, th.tree[k % th.tree.length], G.ico, k * 1.1); } A(0, 0.66, 0, 0.54, 0.42, 0.54, th.tree[1], G.ico, 0.4); A(0.07, 0.88, 0.04, 0.34, 0.28, 0.34, th.tree[0], G.ico, 1.3); }
            else if (cnt("W") >= 3) { P.push([G.cyl, mtx(0, TOP + 0.22, 0, 0, 0.2, 0.44, 0.2), 0xf6e7c8]); P.push([G.cone8, mtx(0, TOP + 0.5, 0, 0, 0.26, 0.14, 0.26), pick(ROOF)]); if (live) out.mills.push([0, TOP + 0.4, 0.12, 1]); else for (let i = 0; i < 4; i++) P.push([G.box, mtx(0, TOP + 0.4, 0.12, 0, 0.05, 0.44, 0.012, 0, i * Math.PI / 2 + 0.4), 0xfdf6e8]); }
            else if (cnt("H") >= 4 && (W.theme | 0) === 1) { A(0, 0.02, 0, 0.26, 0.04, 0.26, 0x9a948a, G.box, 0.5); for (let k = 0; k < 3; k++) { const y = 0.04 + k * 0.17, q0 = 1 - k * 0.2; A(0, y + 0.055, 0, 0.15 * q0, 0.11, 0.15 * q0, 0xf6ecd8, G.box, 0.5); A(0, y + 0.055, 0, 0.158 * q0, 0.06, 0.05 * q0, 0xb8402f, G.box, 0.5); A(0, y + 0.115, 0, 0.27 * q0, 0.012, 0.27 * q0, 0xb8402f, G.box, 0.5); A(0, y + 0.15, 0, 0.32 * q0, 0.07, 0.32 * q0, 0x3e4650, G.cone4, 0.5); } A(0, 0.62, 0, 0.014, 0.16, 0.014, 0xe0b040, G.cyl); }
            else if (cnt("H") >= 4) { A(0, 0.2, 0, 0.17, 0.4, 0.17, 0xf6ead0, G.box, 0.5); A(0, 0.02, 0, 0.2, 0.04, 0.2, 0x9a8a78, G.box, 0.5); A(0, 0.41, 0, 0.2, 0.025, 0.2, 0xc8b48c, G.box, 0.5); A(0, 0.47, 0, 0.13, 0.1, 0.13, 0x5a6a80, G.box, 0.5); for (const [x, z] of [[-0.065, -0.065], [0.065, -0.065], [-0.065, 0.065], [0.065, 0.065]]) A(x * 0.878 + z * 0.479, 0.47, z * 0.878 - x * 0.479, 0.03, 0.1, 0.03, 0xf6ead0, G.box, 0.5); A(0, 0.6, 0, 0.22, 0.17, 0.22, pick(HROOF[W.theme | 0] || ROOF), G.cone4, 0.5); if ((W.theme | 0) === 3) A(0, 0.63, 0, 0.19, 0.15, 0.19, 0xf8fbff, G.cone4, 0.5); for (const y of [0.16, 0.3]) A(0, y, 0, 0.045, 0.06, 0.176, 0x4a6a8a, G.box, 0.5); }
            const EX = (k) => Math.cos((30 + 60 * k) * Math.PI / 180) * 0.866, EZ = (k) => Math.sin((30 + 60 * k) * Math.PI / 180) * 0.866, r2 = rng((seed ^ 0x5bd1e995) >>> 0);
            const bez = (ty, t) => { const k1 = RTk[ty][0], k2 = RTk[ty][1], u = 1 - t; return [u * u * EX(k1) + t * t * EX(k2), u * u * EZ(k1) + t * t * EZ(k2), -2 * u * EX(k1) + 2 * t * EX(k2), -2 * u * EZ(k1) + 2 * t * EZ(k2)]; };
            for (const ty of ["R", "T"]) if (curved(ty)) {
                const N = 8; let pv0 = bez(ty, 0);
                for (let i = 1; i <= N; i++) {
                    const pt = bez(ty, i / N), mx = (pv0[0] + pt[0]) / 2, mz = (pv0[1] + pt[1]) / 2, ang = Math.atan2(pt[1] - pv0[1], pt[0] - pv0[0]), len = Math.hypot(pt[0] - pv0[0], pt[1] - pv0[1]);
                    if (ty === "R") { P.push([G.box, mtx(mx, TOP + 0.003, mz, -ang, len * (i === 1 || i === N ? 1 : 1.25), 0.014, 0.5), th.g[1]]); P.push([G.box, mtx(mx, TOP + 0.007, mz, -ang, len * 1.3, 0.012, 0.42), WH, 4, {}]); }
                    else { P.push([G.box, mtx(mx, TOP + 0.011, mz, -ang, len * 1.25, 0.02, 0.24), WH, 5, {}]); for (const tg of [-0.07, 0.07]) P.push([G.box, mtx(mx - Math.sin(ang) * tg, TOP + 0.03, mz + Math.cos(ang) * tg, -ang, len * 1.12, 0.02, 0.025), 0x4a4a52]); P.push([G.box, mtx(mx, TOP + 0.024, mz, -ang, 0.05, 0.012, 0.22), 0x6a4a2a]); }
                    pv0 = pt;
                }
            }
            if (!lm && cnt("G") === 6 && r2() < 0.7) {   // 테마 전용: 풀밭뿐인 타일 가운데에 초원 우물 · 벚꽃 붉은 문 · 단풍 호박밭 · 설원 눈사람
                const tn = TH().name;
                if (tn === "설원") { A(0, 0.09, 0, 0.2, 0.18, 0.2, 0xffffff, G.ico); A(0, 0.24, 0, 0.14, 0.13, 0.14, 0xffffff, G.ico); A(0, 0.25, 0.08, 0.02, 0.02, 0.06, 0xf08a30); A(0, 0.315, 0, 0.1, 0.03, 0.1, 0x3a3a42, G.cyl); }
                else if (tn === "벚꽃") { for (const px of [-0.15, 0.15]) A(px, 0.16, 0, 0.04, 0.32, 0.04, 0xc8372f, G.cyl); A(0, 0.33, 0, 0.46, 0.035, 0.06, 0xc8372f); A(0, 0.27, 0, 0.36, 0.025, 0.04, 0xc8372f); A(0, 0.355, 0, 0.5, 0.02, 0.08, 0x3a3a42); }
                else if (tn === "단풍") { for (const [px, pz, ps] of [[-0.14, 0.02, 2], [0.12, -0.12, 1.6], [0.1, 0.17, 1.3]]) { A(px, 0.05 * ps, pz, 0.12 * ps, 0.1 * ps, 0.12 * ps, 0xf2701a, G.ico); A(px, 0.105 * ps, pz, 0.02, 0.04, 0.02, 0x3f6a2a); } A(0, 0.006, 0, 0.62, 0.012, 0.62, 0x6a8a3a, G.cyl); }
                else { A(0, 0.06, 0, 0.2, 0.12, 0.2, 0x9a9aa2, G.cyl); for (const px of [-0.08, 0.08]) A(px, 0.2, 0, 0.02, 0.18, 0.02, 0x6a4a2a); A(0, 0.33, 0, 0.3, 0.1, 0.3, 0xd8574a, G.cone4, Math.PI / 4); }
            }
            if (!lm) {
                if (RTk.T.length === 2 && cnt("H") >= 1) {   // 간이역: 집이 있는 기찻길 타일, 집 쪽 선로 옆에 승강장
                    const pt = bez("T", 0.5), tl = Math.hypot(pt[2], pt[3]) || 1, tx = pt[2] / tl, tz = pt[3] / tl; let hxs = 0, hzs = 0; for (let k = 0; k < 6; k++) if (e[k] === "H") { hxs += EX(k); hzs += EZ(k); }
                    const sg = (-tz * hxs + tx * hzs) >= 0 ? 1 : -1, nx = -tz * sg, nz = tx * sg, ang = Math.atan2(tz, tx), px = pt[0] + nx * 0.21, pz = pt[1] + nz * 0.21;
                    A(px, 0.018, pz, 0.4, 0.036, 0.12, 0xc8c0b0, G.box, -ang); for (const o of [-0.14, 0.14]) A(px + tx * o + nx * 0.03, 0.09, pz + tz * o + nz * 0.03, 0.014, 0.11, 0.014, 0x6a4a2a); A(px + nx * 0.02, 0.15, pz + nz * 0.02, 0.36, 0.014, 0.15, 0xd8574a, G.box, -ang); A(px + nx * 0.045, 0.085, pz + nz * 0.045, 0.1, 0.045, 0.012, 0xfff6e0, G.box, -ang);
                }
                if (RTk.R.length === 2 && r2() < 0.45) {   // 나루터: 물길 가에 나무 발판과 말뚝
                    const pt = bez("R", 0.5), tl = Math.hypot(pt[2], pt[3]) || 1, tx = pt[2] / tl, tz = pt[3] / tl, sg = r2() < 0.5 ? 1 : -1, nx = -tz * sg, nz = tx * sg, ang = Math.atan2(nz, nx), px = pt[0] + nx * 0.2, pz = pt[1] + nz * 0.2;
                    A(px, 0.035, pz, 0.2, 0.014, 0.09, 0xb8845a, G.box, -ang); for (const o of [-0.035, 0.035]) A(px - nx * 0.08 + tx * o, 0.03, pz - nz * 0.08 + tz * o, 0.016, 0.07, 0.016, 0x6a4a2a); A(px + nx * 0.02 + tx * 0.09, 0.03, pz + nz * 0.02 + tz * 0.09, 0.05, 0.05, 0.05, 0x9a6a3a, G.cyl);
                }
                if (RTk.R.length >= 3 && RTk.R.length < 6) {   // 등대: 호수 · 바닷가 타일의 물가 모퉁이
                    let kc = -1; for (let k = 0; k < 6; k++) if (e[k] !== "R" && e[(k + 1) % 6] === "R") { kc = k; break; }
                    if (kc >= 0) { const ca2 = (60 + 60 * kc) * Math.PI / 180, lx = Math.cos(ca2) * 0.7, lz = Math.sin(ca2) * 0.7;
                        A(lx, 0.02, lz, 0.24, 0.04, 0.24, 0x9a9aa2, G.cyl); A(lx, 0.19, lz, 0.1, 0.3, 0.1, 0xffffff, G.cyl); A(lx, 0.14, lz, 0.105, 0.06, 0.105, 0xd8474a, G.cyl); A(lx, 0.26, lz, 0.103, 0.05, 0.103, 0xd8474a, G.cyl); A(lx, 0.35, lz, 0.15, 0.016, 0.15, 0x3a4250, G.cyl); A(lx, 0.39, lz, 0.07, 0.07, 0.07, 0xffe9a0); A(lx, 0.465, lz, 0.13, 0.08, 0.13, 0xd8474a, G.cone8);
                        out.wins.push([lx, TOP + 0.39, lz, 0, 0.08, 0.08, 0.08]); out.glows.push([lx, lz, 1.1]); out.beams.push([lx, TOP + 0.39, lz]); }
                }
            }
            if (deco) {   // 의뢰 보상 장식: 타일 모서리에 놓임
                const da = (seed % 6) * Math.PI / 3, dx = Math.cos(da) * 0.72, dz = Math.sin(da) * 0.72, D = (x, y, z, sx, sy, sz, col, g) => A(dx + x, y, dz + z, sx, sy, sz, col, g);
                if (deco === "bench") { D(0, 0.045, 0, 0.18, 0.02, 0.07, 0x9a6a3a); D(0, 0.08, -0.03, 0.18, 0.06, 0.014, 0x9a6a3a); }
                else if (deco === "flowers") { D(0, 0.012, 0, 0.3, 0.02, 0.3, 0x7a5a3a, G.cyl); for (let k = 0; k < 9; k++) D((r() - 0.5) * 0.22, 0.05, (r() - 0.5) * 0.22, 0.06, 0.07, 0.06, pick([0xff7eb6, 0xfff1a8, 0xffffff, 0xc89af0, 0xff9a60]), G.cone8); }
                else if (deco === "fountain") { D(0, 0.035, 0, 0.24, 0.07, 0.24, 0xc8c8d0, G.cyl); D(0, 0.072, 0, 0.19, 0.008, 0.19, 0x5aa8e0, G.cyl); D(0, 0.13, 0, 0.035, 0.12, 0.035, 0xc8c8d0, G.cyl); D(0, 0.2, 0, 0.09, 0.02, 0.09, 0xc8c8d0, G.cyl); }
                else if (deco === "statue") { D(0, 0.045, 0, 0.13, 0.09, 0.13, 0xd8d4cc); D(0, 0.17, 0, 0.055, 0.16, 0.045, 0x8a7a5a); D(0, 0.28, 0, 0.055, 0.055, 0.055, 0x8a7a5a); }
                else if (deco === "gazebo") { D(0, 0.015, 0, 0.28, 0.03, 0.28, 0xe8dcc8, G.cyl); for (let k = 0; k < 6; k++) D(Math.cos(k) * 0.11, 0.11, Math.sin(k) * 0.11, 0.018, 0.17, 0.018, 0xffffff); D(0, 0.25, 0, 0.34, 0.12, 0.34, 0x4aa86a, G.cone8); }
                else if (deco === "flag") { D(0, 0.2, 0, 0.014, 0.4, 0.014, 0xe8e8e8); D(0.055, 0.35, 0, 0.11, 0.07, 0.006, 0xd8574a); D(0, 0.41, 0, 0.03, 0.03, 0.03, 0xffd040, G.cone8); }
            }
            G.out = out; return mergeParts(P, ox || 0, oz || 0);
        }
        // 타일이 바뀔 때마다: 마을 · 숲 묶음, 창문 불 · 굴뚝 자리, 주민 · 동물 수를 다시 셈
        function refreshFx() {
            const comps = (ty, min) => { const seen = new Set(), o = []; for (const t of tiles.values()) { if (!t.e.includes(ty) || seen.has(key(t.q, t.r))) continue; const S = groupSet(t, ty); for (const k of S) seen.add(k); if (S.size >= min) for (const k of S) o.push(tiles.get(k)); } return o; };
            townT = comps("H", 3); woodT = comps("F", 4);
            ACT.man.want = Math.min(opts.low ? 30 : 70, townT.length * 2); ACT.cat.want = Math.min(10, Math.floor(townT.length / 4)); ACT.dog.want = Math.min(6, Math.floor(townT.length / 6));
            grassT = [...tiles.values()].filter((t) => t.e.split("G").length - 1 >= 3 && !/[HRT]/.test(t.e) && !t.lm); ACT.sheep.want = Math.min(opts.low ? 6 : 14, grassT.length * 2); watT = [...tiles.values()].filter((t) => t.e.includes("R"));
            ACT.deer.want = Math.min(6, Math.floor(woodT.length / 5)); ACT.bird.want = Math.min(10, Math.floor(woodT.length / 3));
            const m = new T.Matrix4(), qq = new T.Quaternion(), up = new T.Vector3(0, 1, 0); let n = 0; chimW = []; millW = [];
            for (const t of tiles.values()) { const ox = hx(t.q), oz = hz(t.q, t.r); for (const w of t.wins || []) { if (n >= 1500) break; qq.setFromAxisAngle(up, w[3]); m.compose(new T.Vector3(ox + w[0], w[1], oz + w[2]), qq, new T.Vector3(w[4], w[5], w[6])); winM.setMatrixAt(n++, m); } for (const c of t.chims || []) if (chimW.length < 80) chimW.push([ox + c[0], c[1], oz + c[2]]); for (const c of t.mills || []) if (millW.length < 120) millW.push([ox + c[0], c[1], oz + c[2], c[3]]); }
            for (const k in VEH) { const a = VEH[k]; a.pool = [...tiles.values()].filter((t) => netNb(t, a.ty).length); a.want = a.pool.length < 2 ? 0 : k === "train" ? Math.min(3, Math.ceil(a.pool.length / 5)) : Math.min(5, Math.ceil(a.pool.length / 4)); }
            flitP = [[...tiles.values()].filter((t) => t.e.split("G").length + t.e.split("W").length - 2 >= 2), [...tiles.values()].filter((t) => t.e.includes("F"))];
            { let g = 0; beamW = []; qq.identity(); const v = new T.Vector3(), sv = new T.Vector3(); for (const t of tiles.values()) { const ox = hx(t.q), oz = hz(t.q, t.r); for (const w of t.glows || []) { if (g >= 800) break; glowM.setMatrixAt(g++, m.compose(v.set(ox + w[0], TOP + 0.035, oz + w[1]), qq, sv.set(w[2], 1, w[2]))); } for (const b of t.beams || []) if (beamW.length < 20) beamW.push([ox + b[0], b[1], oz + b[2]]); } glowM.count = g; glowM.instanceMatrix.needsUpdate = true; }
            winM.count = n; winM.instanceMatrix.needsUpdate = true; smokeM.count = chimW.length * 3;
            decoLabel();
        }
        // 기찻길 · 물길로 이어진 이웃 타일 (변 k 의 맞은편 = 이웃의 (k+3)%6)
        function netNb(t, ty) { const o = []; for (let k = 0; k < 6; k++) { if (t.e[k] !== ty) continue; const nb = getT(t.q + DIRS[k][0], t.r + DIRS[k][1]); if (nb && nb.e[(k + 3) % 6] === ty) o.push(nb); } return o; }
        const EDX = (k) => Math.cos((30 + 60 * k) * Math.PI / 180) * 0.866, EDZ = (k) => Math.sin((30 + 60 * k) * Math.PI / 180) * 0.866;
        function dirK(a, b) { for (let k = 0; k < 6; k++) if (a.q + DIRS[k][0] === b.q && a.r + DIRS[k][1] === b.r) return k; return -1; }
        // 타일 안의 길 위 자리: t = 0 들어오는 변 · 0.5 가운데 · 1 나가는 변. 그 종류 변이 2개면 그려진 곡선을 그대로 따라감
        function pathAt(tile, ty, prev, next, t, o) {
            const cx = hx(tile.q), cz = hz(tile.q, tile.r), ks = []; for (let k = 0; k < 6; k++) if (tile.e[k] === ty) ks.push(k);
            let k1 = prev ? dirK(tile, prev) : -1, k2 = next ? dirK(tile, next) : -1;
            if (ks.length === 2) {
                if (k2 >= 0 && ks.includes(k2)) k1 = ks[0] === k2 ? ks[1] : ks[0]; else if (k1 >= 0 && ks.includes(k1)) k2 = ks[0] === k1 ? ks[1] : ks[0]; else { k1 = ks[0]; k2 = ks[1]; }
                const x1 = EDX(k1), z1 = EDZ(k1), x2 = EDX(k2), z2 = EDZ(k2), u = 1 - t; o.x = cx + u * u * x1 + t * t * x2; o.z = cz + u * u * z1 + t * t * z2; o.dx = -2 * u * x1 + 2 * t * x2; o.dz = -2 * u * z1 + 2 * t * z2; return o;
            }
            let x1 = -0.5, z1 = 0, x2 = 0.5, z2 = 0; if (k1 >= 0) { x1 = EDX(k1); z1 = EDZ(k1); } if (k2 >= 0) { x2 = EDX(k2); z2 = EDZ(k2); } if (k1 < 0 && k2 >= 0) { x1 = -x2; z1 = -z2; } else if (k2 < 0 && k1 >= 0) { x2 = -x1; z2 = -z1; }
            if (t < 0.5) { const f = 1 - 2 * t; o.x = cx + x1 * f; o.z = cz + z1 * f; o.dx = -x1; o.dz = -z1; } else { const f = 2 * t - 1; o.x = cx + x2 * f; o.z = cz + z2 * f; o.dx = x2; o.dz = z2; }
            return o;
        }
        function vehNext(ty, from, at) { const nb = netNb(at, ty).filter((n) => n !== from); return nb.length ? nb[Math.floor(Math.random() * nb.length)] : null; }
        // 기차(기관차 + 객차 2칸)는 이어진 기찻길을, 돛단배는 이어진 물길을 타일 가운데에서 가운데로 다님. 막다른 곳에서는 되돌아감
        function stepVeh(dt, tm, canSpawn) {
            const m = new T.Matrix4(), qq = new T.Quaternion(), e3 = new T.Euler(), v = new T.Vector3(), one = new T.Vector3(1, 1, 1), c = new T.Color(), L = S3;
            const at = (vh, s, o, ty) => (s < L / 2 ? pathAt(vh.a, ty, vh.p && vh.p !== vh.b ? vh.p : null, vh.b, 0.5 + s / L, o) : pathAt(vh.b, ty, vh.a, vh.n && vh.n !== vh.a ? vh.n : null, (s - L / 2) / L, o)), o = {};
            for (const k in VEH) {
                const a = VEH[k]; let ch = false;
                if (a.l.length < a.want && canSpawn && a.pool.length) { const t = a.pool[Math.floor(Math.random() * a.pool.length)], b = vehNext(a.ty, null, t); if (b) { a.l.push({ a: t, b, p: null, n: vehNext(a.ty, t, b), u: Math.random() * 0.8, flip: 1, wait: 0, yaw: 0, ph: Math.random() * 6, col: [WAGC[Math.floor(Math.random() * WAGC.length)], WAGC[Math.floor(Math.random() * WAGC.length)]] }); ch = true; if (k === "train") syn("whistle"); } }
                while (a.l.length > a.want) { a.l.pop(); ch = true; }
                for (let i = a.l.length - 1; i >= 0; i--) { const vh = a.l[i]; if (getT(vh.a.q, vh.a.r) !== vh.a || getT(vh.b.q, vh.b.r) !== vh.b || !netNb(vh.a, a.ty).includes(vh.b) || (vh.p && getT(vh.p.q, vh.p.r) !== vh.p) || (vh.n && getT(vh.n.q, vh.n.r) !== vh.n)) { a.l.splice(i, 1); ch = true; } }
                for (let i = 0; i < a.l.length; i++) {
                    const vh = a.l[i];
                    if (vh.wait > 0) vh.wait -= dt; else vh.u += a.sp * dt / L;
                    if (vh.u >= 1) {
                        const nx = vh.n && netNb(vh.b, a.ty).includes(vh.n) ? vh.n : vehNext(a.ty, vh.a, vh.b);
                        if (nx) { vh.p = vh.a; vh.a = vh.b; vh.b = nx; vh.n = vehNext(a.ty, vh.a, vh.b); vh.u -= 1; }
                        else { const oa = vh.a; vh.a = vh.b; vh.b = oa; vh.p = null; vh.n = vehNext(a.ty, vh.a, vh.b); vh.u = 0; vh.flip = -vh.flip; vh.wait = k === "train" ? 1.5 : 0.6; }
                    }
                    if (k === "train") {
                        for (let j = 0; j < 3; j++) { at(vh, vh.u * L + (1 - j) * 0.29 * vh.flip, o, a.ty); e3.set(0, Math.atan2(o.dx, o.dz) + (vh.flip < 0 ? Math.PI : 0), 0); qq.setFromEuler(e3); m.compose(v.set(o.x, TOP + 0.035, o.z), qq, one); if (j === 0) { a.m.setMatrixAt(i, m); const hl = Math.hypot(o.dx, o.dz) || 1, sg = vh.flip < 0 ? -1 : 1; vh.sx = o.x + o.dx / hl * 0.08 * sg; vh.sz = o.z + o.dz / hl * 0.08 * sg; vh.bx = -o.dx / hl * sg * (vh.wait > 0 ? 0 : 1); vh.bz = -o.dz / hl * sg * (vh.wait > 0 ? 0 : 1); } else a.m2.setMatrixAt(i * 2 + j - 1, m); }
                    } else {
                        at(vh, vh.u * L, o, a.ty); const ty = Math.atan2(o.dx, o.dz); let d = ty - vh.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; vh.yaw += d * Math.min(1, dt * 2.5);
                        e3.set(Math.sin(tm * 1.7 + vh.ph) * 0.06, vh.yaw, Math.sin(tm * 1.3 + vh.ph) * 0.09, "YXZ"); qq.setFromEuler(e3); m.compose(v.set(o.x, TOP + 0.012 + Math.sin(tm * 2 + vh.ph) * 0.008, o.z), qq, one); a.m.setMatrixAt(i, m);
                    }
                }
                a.m.count = a.l.length; a.m.instanceMatrix.needsUpdate = true;
                if (a.m2) { a.m2.count = a.l.length * 2; a.m2.instanceMatrix.needsUpdate = true; if (ch && a.l.length) { a.l.forEach((vh, i) => { a.m2.setColorAt(i * 2, c.set(vh.col[0])); a.m2.setColorAt(i * 2 + 1, c.set(vh.col[1])); }); a.m2.instanceColor.needsUpdate = true; } }
            }
            { let near = 99; for (const vh of VEH.train.l) if (vh.sx != null && !(vh.wait > 0)) near = Math.min(near, Math.hypot(vh.sx - camS.tx, vh.sz - camS.tz)); trainSnd(camS.dist < 13 ? Math.max(0, 1 - near / 5) * 0.1 : 0); }
            // 풍차 날개
            for (let i = 0; i < millW.length; i++) { const w = millW[i]; e3.set(0, 0, tm * 0.9 + i * 1.3); qq.setFromEuler(e3); m.compose(v.set(w[0], w[1], w[2]), qq, one.set(w[3], w[3], 1)); millM.setMatrixAt(i, m); }
            one.set(1, 1, 1); millM.count = millW.length; millM.instanceMatrix.needsUpdate = true;
            // 낮(비 안 올 때): 풀밭 · 밭 위에 나비 / 밤: 숲 가까이에 반딧불이
            const nightF = tod >= 19.5 || tod < 5, mode = nightF ? 1 : 0, pool = wx === "rain" && !nightF ? [] : flitP[mode] || [], want = Math.min(opts.low ? 6 : 16, pool.length); let fch = false;
            for (let i = flits.length - 1; i >= 0; i--) { const f = flits[i]; if (f.mode !== mode || getT(f.t.q, f.t.r) !== f.t || flits.length > want) { if (canSpawn || getT(f.t.q, f.t.r) !== f.t) { flits.splice(i, 1); fch = true; if (canSpawn) break; } } }
            if (flits.length < want && canSpawn) { flits.push({ t: pool[Math.floor(Math.random() * pool.length)], mode, ph: Math.random() * 6.28, rad: 0.25 + Math.random() * 0.5, sp: 0.5 + Math.random() * 0.5, col: mode ? 0xdcff6a : FLYC[Math.floor(Math.random() * FLYC.length)] }); fch = true; }
            for (let i = 0; i < flits.length; i++) {
                const f = flits[i]; f.ph += dt * f.sp; const fx = hx(f.t.q) + Math.cos(f.ph) * f.rad + Math.sin(f.ph * 2.7) * 0.12, fz = hz(f.t.q, f.t.r) + Math.sin(f.ph * 1.3) * f.rad;
                if (f.mode) { const bl = Math.max(0, Math.sin(tm * 1.6 + i * 1.7)) * 0.9 + 0.1; e3.set(0, 0, 0); qq.setFromEuler(e3); m.compose(v.set(fx, TOP + 0.3 + Math.sin(f.ph * 2.1) * 0.15, fz), qq, one.set(0.45 * bl, 8 * bl, 0.6 * bl)); }
                else { e3.set(0, -f.ph * 1.3, 0); qq.setFromEuler(e3); m.compose(v.set(fx, TOP + 0.16 + Math.sin(f.ph * 3.1) * 0.06, fz), qq, one.set(0.35 + Math.abs(Math.sin(tm * 16 + i)) * 0.9, 1, 1)); }
                flitM.setMatrixAt(i, m);
            }
            one.set(1, 1, 1); flitM.count = flits.length; flitM.instanceMatrix.needsUpdate = true; if (fch && flits.length) { flits.forEach((f, i) => flitM.setColorAt(i, c.set(f.col))); flitM.instanceColor.needsUpdate = true; }
        }
        // 오리 · 뛰는 물고기 · 불꽃 · 열기구
        function stepExtra(dt, tm, canSpawn) {
            const m = new T.Matrix4(), qq = new T.Quaternion(), e3 = new T.Euler(), v = new T.Vector3(), sv = new T.Vector3(), c = new T.Color(), RD = Math.PI / 180;
            const rk = (t) => { const ks = []; for (let k = 0; k < 6; k++) if (t.e[k] === "R") ks.push(k); return ks[Math.floor(Math.random() * ks.length)]; };
            // 오리: 물길을 따라 왔다 갔다
            const dw = Math.min(8, Math.ceil(watT.length / 2));
            for (let i = ducks.length - 1; i >= 0; i--) if (getT(ducks[i].t.q, ducks[i].t.r) !== ducks[i].t || ducks.length > dw) ducks.splice(i, 1);
            if (ducks.length < dw && canSpawn) { const t = watT[Math.floor(Math.random() * watT.length)]; ducks.push({ t, k: rk(t), ph: Math.random() * 6.28, sp: 0.25 + Math.random() * 0.2, side: (Math.random() - 0.5) * 0.2 }); }
            const po = {};
            const wpt = (t, k, f) => { if (t.e.split("R").length - 1 === 2) { pathAt(t, "R", null, null, 0.12 + 0.76 * f, po); const l = Math.hypot(po.dx, po.dz) || 1; po.dx /= l; po.dz /= l; } else { const an = (30 + 60 * k) * RD; po.dx = Math.cos(an); po.dz = Math.sin(an); po.x = hx(t.q) + po.dx * (0.18 + 0.5 * f); po.z = hz(t.q, t.r) + po.dz * (0.18 + 0.5 * f); } return po; };
            for (let i = 0; i < ducks.length; i++) { const d = ducks[i]; d.ph += dt * d.sp; wpt(d.t, d.k, 0.5 + 0.5 * Math.sin(d.ph)); const ca = po.dx, sa = po.dz, sg = Math.cos(d.ph) >= 0 ? 1 : -1; e3.set(0, Math.atan2(ca * sg, sa * sg) + Math.sin(tm * 3 + i) * 0.15, Math.sin(tm * 2.2 + i) * 0.06); qq.setFromEuler(e3); m.compose(v.set(po.x - sa * d.side * 0.6, TOP + 0.012 + Math.sin(tm * 2.5 + i) * 0.004, po.z + ca * d.side * 0.6), qq, sv.set(1, 1, 1)); duckM.setMatrixAt(i, m); }
            duckM.count = ducks.length; duckM.instanceMatrix.needsUpdate = true; duckQ -= dt; if (duckQ <= 0) { duckQ = 16 + Math.random() * 22; if (ducks.length) syn("duck"); }
            // 물고기: 가끔 물 위로 뛰어오름 (물보라 동그라미)
            fishT -= dt;
            if (fishT <= 0 && watT.length) { fishT = 1.6 + Math.random() * 3.2; if (fishA.length < 3) { const t = watT[Math.floor(Math.random() * watT.length)], sg = Math.random() < 0.5 ? 1 : -1; wpt(t, rk(t), 0.2 + Math.random() * 0.6); const x = po.x, z = po.z; fishA.push({ t0: t, x, z, dx: po.dx * sg, dz: po.dz * sg, u: 0 }); splA.push({ x, z, u: 0 }); } }
            for (let i = fishA.length - 1; i >= 0; i--) { const f = fishA[i]; f.u += dt / 0.85; if (f.u >= 1 || getT(f.t0.q, f.t0.r) !== f.t0) { if (splA.length < 8) splA.push({ x: f.x + f.dx * 0.22, z: f.z + f.dz * 0.22, u: 0 }); syn("splash"); fishA.splice(i, 1); } }
            for (let i = 0; i < fishA.length; i++) { const f = fishA[i]; e3.set(-Math.cos(Math.PI * f.u) * 1.15, Math.atan2(f.dx, f.dz), 0, "YXZ"); qq.setFromEuler(e3); m.compose(v.set(f.x + f.dx * 0.22 * f.u, TOP - 0.02 + Math.sin(Math.PI * f.u) * 0.3, f.z + f.dz * 0.28 * f.u), qq, sv.set(1, 1, 1)); fishM.setMatrixAt(i, m); }
            fishM.count = fishA.length; fishM.instanceMatrix.needsUpdate = true;
            for (let i = splA.length - 1; i >= 0; i--) { splA[i].u += dt / 0.6; if (splA[i].u >= 1) splA.splice(i, 1); }
            for (let i = 0; i < splA.length && i < 8; i++) { const p = splA[i], sc = 0.06 + p.u * 0.3; qq.identity(); m.compose(v.set(p.x, TOP + 0.025, p.z), qq, sv.set(sc, 1 - p.u, sc)); splM.setMatrixAt(i, m); }
            splM.count = Math.min(8, splA.length); splM.instanceMatrix.needsUpdate = true;
            // 불꽃 (의뢰 완료 · 합체)
            for (let i = fwA.length - 1; i >= 0; i--) { const p = fwA[i]; p.t += dt; if (p.t > 1.2) { fwA.splice(i, 1); continue; } if (p.t > 0) { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy -= 1.6 * dt; p.vx *= 1 - dt * 1.2; p.vz *= 1 - dt * 1.2; } }
            for (let i = 0; i < fwA.length; i++) { const p = fwA[i], sc = p.t <= 0 ? 0.001 : Math.max(0.05, 1 - p.t / 1.2); qq.identity(); m.compose(v.set(p.x, p.y, p.z), qq, sv.set(sc, sc, sc)); fwM.setMatrixAt(i, m); fwM.setColorAt(i, c.set(p.col)); }
            fwM.count = fwA.length; fwM.instanceMatrix.needsUpdate = true; if (fwM.instanceColor) fwM.instanceColor.needsUpdate = true;
            if (beamM.visible) { let n = 0; for (let i = 0; i < beamW.length; i++) for (const o of [0, Math.PI]) { e3.set(0, tm * 0.55 + i * 1.9 + o, 0); qq.setFromEuler(e3); beamM.setMatrixAt(n++, m.compose(v.set(beamW[i][0], beamW[i][1], beamW[i][2]), qq, sv.set(1, 1, 1))); } beamM.count = n; beamM.instanceMatrix.needsUpdate = true; }
            // 열기구: 섬 둘레 하늘을 천천히 돎 (비 올 때는 안 보임)
            for (const b of balloons) { b.a += dt * 0.012; b.g.visible = wxF < 0.6; b.g.position.set(camS.tx + Math.cos(b.a) * b.r, b.y + Math.sin(tm * 0.4 + b.ph) * 0.35, camS.tz + Math.sin(b.a) * b.r); b.g.rotation.y = tm * 0.05 + b.ph; }
        }
        // 주민 · 고양이 · 강아지는 집이 3장 이상 이어진 마을에, 사슴 · 새는 숲이 4장 이상 이어진 곳에 나타남 (양은 풀밭 변 3개 이상인 타일)
        function stepActors(dt, tm) {
            const night = tod >= 20.5 || tod < 5.5, m = new T.Matrix4(), qq = new T.Quaternion(), qz = new T.Quaternion(), fw = new T.Vector3(0, 0, 1), v = new T.Vector3(), sv = new T.Vector3(), up = new T.Vector3(0, 1, 0), c = new T.Color(); actT -= dt; const canSpawn = actT <= 0; if (canSpawn) actT = 0.3; stepVeh(dt, tm, canSpawn); stepExtra(dt, tm, canSpawn);
            for (const ty in ACT) {
                const a = ACT[ty], pool = a.pool === "town" ? townT : a.pool === "grass" ? grassT : woodT, want = ty === "man" && night ? Math.ceil(a.want * 0.3) : a.want; let ch = false;
                if (a.l.length < want && canSpawn && pool.length) { const t = pool[Math.floor(Math.random() * pool.length)]; a.l.push({ q: t.q, r: t.r, x: hx(t.q) + (Math.random() - 0.5) * 0.8, z: hz(t.q, t.r) + (Math.random() - 0.5) * 0.8, tx: null, tz: 0, wait: Math.random() * 2, sp: ty === "man" ? 0.28 + Math.random() * 0.15 : ty === "cat" ? 0.25 : ty === "sheep" ? 0.13 : 0.4, dir: Math.random() * 6.28, bob: Math.random() * 6, col: ACOL[ty][Math.floor(Math.random() * ACOL[ty].length)], ph: Math.random() * 6.28, rad: 0.5 + Math.random() * 0.9, sz: Math.random() < 0.22 ? 0.72 : 0.98 + Math.random() * 0.2, hat: Math.random() < 0.45, hc: Math.floor(Math.random() * 6) }); ch = true; }
                while (a.l.length > want) { a.l.pop(); ch = true; }
                for (let k = a.l.length - 1; k >= 0; k--) if (!getT(a.l[k].q, a.l[k].r)) { a.l.splice(k, 1); ch = true; }
                for (let k = 0; k < a.l.length; k++) {
                    const p = a.l[k]; let moving = false;
                    if (ty === "bird") { p.ph += dt * 1.1; const bx = hx(p.q) + Math.cos(p.ph) * p.rad, bz = hz(p.q, p.r) + Math.sin(p.ph) * p.rad; qq.setFromAxisAngle(up, -p.ph); m.compose(v.set(bx, TOP + 1 + Math.sin(p.ph * 2.3) * 0.2, bz), qq, sv.set(0.5 + Math.abs(Math.sin(tm * 12 + k)) * 0.7, 1, 1)); a.m.setMatrixAt(k, m); continue; }
                    if (p.wait > 0) p.wait -= dt;
                    else if (p.tx == null) {
                        let t = getT(p.q, p.r);
                        if (Math.random() < 0.45) { const ok = DIRS.map((d) => getT(p.q + d[0], p.r + d[1])).filter((n) => n && (ty === "deer" ? n.e.includes("F") : ty === "sheep" ? grassT.includes(n) : n.e.includes("H") || (!n.e.includes("R") && Math.random() < 0.3))); if (ok.length) t = ok[Math.floor(Math.random() * ok.length)]; }
                        p.q = t.q; p.r = t.r; const an = Math.random() * 6.28, rr = Math.random() * 0.6; p.tx = hx(t.q) + Math.cos(an) * rr; p.tz = hz(t.q, t.r) + Math.sin(an) * rr;
                    } else { const dx = p.tx - p.x, dz = p.tz - p.z, dd = Math.hypot(dx, dz), st = p.sp * dt; if (dd <= st) { p.x = p.tx; p.z = p.tz; p.tx = null; p.wait = ty === "cat" || ty === "sheep" ? 2 + Math.random() * 7 : 0.5 + Math.random() * 3; } else { p.x += dx / dd * st; p.z += dz / dd * st; p.dir = Math.atan2(dx, dz); moving = true; } }
                    if (p.hop > 0) p.hop -= dt; p.bob += dt * (moving ? 13 : 1); const y = TOP + (moving ? Math.abs(Math.sin(p.bob)) * 0.012 : 0) + (p.hop > 0 ? Math.abs(Math.sin(p.hop * 9)) * 0.1 : 0); qq.setFromAxisAngle(up, p.dir);
                    if (ty === "man") {
                        const z = p.sz || 1, wt = (W.theme | 0) === 3, um = wx === "rain" && wxF > 0.6 && !wt, sway = moving ? Math.sin(p.bob) * 0.1 : 0; qz.setFromAxisAngle(fw, sway); qq.multiply(qz);
                        m.compose(v.set(p.x, y + 0.058 * z, p.z), qq, sv.set(z, z, z)); a.m.setMatrixAt(k, m); m.compose(v.set(p.x, y + 0.128 * z, p.z), qq, sv); a.m2.setMatrixAt(k, m); const hy = y + 0.137 * z;
                        for (const [hm, on] of [[a.m3, p.hat && !wt && !um], [a.m5, wt], [a.m4, um]]) { m.compose(v.set(p.x, hy, p.z), qq, on ? sv.set(z, z, z) : sv.set(0, 0, 0)); hm.setMatrixAt(k, m); }
                    }
                    else { const sc = ty === "deer" ? 0.5 : 0.42; m.compose(v.set(p.x, y, p.z), qq, sv.set(sc, sc, sc)); a.m.setMatrixAt(k, m); }
                }
                a.m.count = a.l.length; a.m.instanceMatrix.needsUpdate = true; for (const hm of [a.m2, a.m3, a.m4, a.m5]) if (hm) { hm.count = a.l.length; hm.instanceMatrix.needsUpdate = true; }
                if (ch && a.l.length) { a.l.forEach((p, k) => { a.m.setColorAt(k, c.set(p.col)); if (a.m2) { a.m2.setColorAt(k, c.set(SKIN[(p.hc | 0) % SKIN.length])); a.m3.setColorAt(k, c.set(HATC[(p.hc | 0) % 6])); a.m5.setColorAt(k, c.set(ACOL.man[((p.hc | 0) + 3) % 7])); a.m4.setColorAt(k, c.set(ACOL.man[((p.hc | 0) + 1) % 7])); } }); a.m.instanceColor.needsUpdate = true; for (const hm of [a.m2, a.m3, a.m4, a.m5]) if (hm) hm.instanceColor.needsUpdate = true; }
            }
            let n = 0; for (let k = 0; k < chimW.length; k++) for (let i = 0; i < 3; i++) { const ch = chimW[k], ph = (tm * 0.3 + k * 0.37 + i / 3) % 1, sc = (0.03 + ph * 0.08) * (ph < 0.6 ? 1 : (1 - ph) / 0.4) * 1.25; qq.copy(cam.quaternion); m.compose(v.set(ch[0] + ph * 0.15, ch[1] + ph * 0.5, ch[2] + ph * 0.05), qq, sv.set(sc, sc, sc)); smokeM.setMatrixAt(n++, m); }
            for (const vh of VEH.train.l) for (let i = 0; i < 3 && vh.sx != null; i++) { const ph = (tm * 0.9 + i / 3 + vh.ph) % 1, sc = (0.035 + ph * 0.07) * (ph < 0.6 ? 1 : (1 - ph) / 0.4) * 1.3; qq.copy(cam.quaternion); m.compose(v.set(vh.sx + vh.bx * ph * 0.3, TOP + 0.26 + ph * 0.32, vh.sz + vh.bz * ph * 0.3), qq, sv.set(sc, sc, sc)); smokeM.setMatrixAt(n++, m); }
            smokeM.count = n; smokeM.instanceMatrix.needsUpdate = true;
            // 날씨: 맑음 · 흐림 · 비 (설원 섬에서는 비 대신 눈보라) 가 플레이 도중 바뀜
            wxT -= dt; if (wxT <= 0) { const x = Math.random(), nw = x < 0.5 ? "clear" : x < 0.75 ? "cloud" : "rain"; wxT = 45 + Math.random() * 60; if (nw !== wx) { wx = nw; say("날씨: " + (wx === "rain" && TH().name === "설원" ? "눈보라" : WXN[wx]), 2.5); if (wx === "rain") snd("wind", 0.2, 0.7); } }
            wxF += ((wx === "rain" ? 1 : wx === "cloud" ? 0.5 : 0) - wxF) * Math.min(1, dt * 0.4);
            const raining = wx === "rain" && wxF > 0.6, snow = TH().name === "설원"; rainM.visible = raining; rainSnd(raining && !snow);
            if (raining) { qq.identity(); for (let k = 0; k < rainA.length; k++) { const f = rainA[k]; m.compose(v.set(camS.tx + f.x + (snow ? Math.sin(tm + k) * 0.6 : 0), 9 - ((tm * (snow ? 2.2 : 9) * f.sp + f.o) % 9), camS.tz + f.z), qq, snow ? sv.set(5, 0.18, 5) : sv.set(1, 1, 1)); rainM.setMatrixAt(k, m); } rainM.instanceMatrix.needsUpdate = true; }
        }
        function refreshSlots() {
            const seen = new Set(), m = new T.Matrix4(); let n = 0;
            for (const t of tiles.values()) for (const d of DIRS) { const a = t.q + d[0], b = t.r + d[1], k = key(a, b); if (tiles.has(k) || seen.has(k) || n >= 900) continue; seen.add(k); m.makeTranslation(hx(a), 0.12, hz(a, b)); slotM.setMatrixAt(n++, m); }
            slotM.count = slotR.count = n; slotM.instanceMatrix.needsUpdate = true; coast(); refreshFx(); const p = slotM.geometry.boundingSphere; if (p) p.radius = 1e4;
        }
        function floatAt(t, text, x, z, col) { const d = document.createElement("div"); d.textContent = text; d.style.cssText = "position:absolute;transform:translate(-50%,-100%);font-size:22px;font-weight:800;color:#2a9a4a;text-shadow:0 0 4px #fff,0 0 4px #fff;white-space:nowrap"; if (col) d.style.color = col; q("bub").appendChild(d); floats.push({ d, x: t ? hx(t.q) : x, z: t ? hz(t.q, t.r) : z, t: 1.6 }); }
        const HELLO = ["안녕하세요!", "반가워요!", "섬이 참 예뻐요!"], HELLOX = { morning: ["좋은 아침이에요!", "잘 잤어요?"], day: ["좋은 하루예요!", "산책 중이에요"], evening: ["좋은 저녁이에요!", "저녁 먹으러 가요"], night: ["좋은 밤이에요!", "별 보러 나왔어요"] };
        const hello = () => { const a = HELLO.concat(wx === "rain" ? (TH().name === "설원" ? ["으, 눈보라다!", "꽁꽁 얼겠어요"] : ["우산 챙겼어요!", "비가 오네요"]) : HELLOX[phaseOf(tod)].filter((s) => wx === "clear" || !s.includes("별"))); return a[Math.floor(Math.random() * a.length)]; };
        function petAt(cx, cy) {   // 누른 곳 가까이의 동물 · 주민이 폴짝 뛰며 반응
            if (!cam) return false; const b = glc.getBoundingClientRect(), v = new T.Vector3(); let best = null, bd = 34, bty = "";
            for (const ty of ["sheep", "cat", "dog", "deer", "man"]) for (const p of ACT[ty].l) { v.set(p.x, TOP + 0.1, p.z).project(cam); const d = Math.hypot((v.x * 0.5 + 0.5) * b.width + b.left - cx, (-v.y * 0.5 + 0.5) * b.height + b.top - cy); if (v.z < 1 && d < bd) { bd = d; best = p; bty = ty; } }
            for (const vh of VEH.train.l) { if (vh.sx == null) continue; v.set(vh.sx, TOP + 0.12, vh.sz).project(cam); const d = Math.hypot((v.x * 0.5 + 0.5) * b.width + b.left - cx, (-v.y * 0.5 + 0.5) * b.height + b.top - cy); if (v.z < 1 && d < bd) { bd = d; best = vh; bty = "train"; } }
            if (bty === "train") { syn("whistle"); floatAt(null, "뿌뿌!", best.sx, best.sz, "#e0407a"); return true; }
            if (!best) return false; best.hop = 0.7; best.tx = null; best.wait = Math.max(best.wait || 0, 1.4); syn(bty); floatAt(null, bty === "man" ? hello() : "♥", best.x, best.z, "#e0407a"); return true;
        }

        // ---- 대사: 집이 있는 타일 위에 말풍선 (때 · 둘레 타일에 맞춰 고름)
        // 대사 거르기: [낱말, 말해도 되는 조건]. 조건은 지금 섬의 상태 c (sayCtx) — 하나라도 어긋나면 그 줄은 쓰지 않음
        const SAYR = [
            [/햇살|햇볕|햇빛|햇님|해님|따사로|화창|눈부시|눈부셔|일광욕|구름 한 점|파란 하늘|푸른 하늘|하늘이 (정말 )?(파|높고|맑)|맑은 하늘|날씨가? (참 )?맑|날씨 맑음|에메랄드|윤슬/, (c) => c.sun],
            [/나들이|소풍|피크닉|산책하기|산책이 제격|빨래|빨랫줄|이불이|뭉게|솜사탕처럼 둥실|구름이 흘러|구름 그림자|낮잠 자기|날씨|나비|개미|잠깐 쉴|벤치|눕고|그늘/, (c) => !c.wet],
            [/그늘|나비|낮잠|졸음/, (c) => c.ph === "day" || c.ph === "morning"], [/아침|새벽|간밤|잘 잤|이슬|나팔꽃|닭 우는/, (c) => c.ph === "morning"], [/점심|한낮|오후|낮에는|낮 시간|대낮/, (c) => c.ph === "day"],
            [/노을|황혼|해 질|일몰|저녁/, (c) => c.ph === "evening"], [/노을|황혼|일몰|붉은 하늘|주황빛|분홍빛 도화지|보랏빛/, (c) => c.wx === "clear"],
            [/별(?!일|한)|달빛|달님|달이|초승달|보름달|은하수|북두|밤하늘/, (c) => (c.ph === "night" || c.ph === "evening") && c.wx === "clear"], [/밤(?!새)|굿나잇|잠자리|꿈나라|잠옷|코코아/, (c) => c.ph === "night"], [/불빛|현관등|반갑게 빛나/, (c) => c.dark],
            [/달려볼까|드러눕|클로버|모래|해변|해변가|조개|돌담길|산책(하|길|로|은|이|을|도)|탐험|햇|스트레칭|꽃구경|물들었|은행잎|바스락|밤 주우러|낙엽을|눈사람|눈싸움|썰매|뽀드득|무지개|뛰어놀|보물찾기|앉아|유난히 높|하늘 보며|하늘을 올려|풍경이 제일|체조|경주|수다 떨|피크닉|사진|찍으면|따뜻해서|흔들의자|바비큐|고운 모래|물멍|발자국 남|도토리|종이배|춤추고 싶|명당|벤치|유난히 파래|또렷|환하게|지저귀|노래해|합창|밤공기|밤산책|놀다 왔|강가에 앉|바닥이 보여|푸르러요|콧노래|마당에서|거울 같/, (c) => !c.wet], [/보석을 뿌려|보석 상자|별가루|유난히 파래|또렷하게/, (c) => c.wx === "clear"],
            [/그림자/, (c) => c.wx === "clear" && c.ph !== "night"], [/뭉게|솜사탕|황금빛|붉게|붉은|하늘 색깔|하늘빛|해가 천천히|마지막 햇|해님|유난히 높|하늘이 시리|눈이 시리|완벽한 조화|구름을 가르|하늘과 풍차|하늘 배경/, (c) => c.wx === "clear"], [/빨래|빨랫|텃밭|물 좀 줘|꽃씨|허수아비|수확할/, (c) => c.ph !== "night"],
            [/비가 오려나|비 냄새가 섞/, (c) => c.th !== 3], [/해가 구름|회색빛|눈이 편해요/, (c) => !c.dark], [/잎|도토리|해변|조개|바닷물이|빨래|빨랫|화분|화단|나들이|소풍|피크닉|산책하기|물장구|산뜻한|발끝|선선/, (c) => c.th !== 3], [/풍차/, (c) => c.mill], [/등대/, (c) => c.light], [/고양이|야옹/, (c) => c.cat], [/강아지(?! 닮)/, (c) => c.dog], [/돛단배/, (c) => c.boat], [/우물/, (c) => c.well], [/광장/, (c) => c.plaza], [/반딧불/, (c) => c.fly], [/풀벌레/, (c) => c.th !== 3 && !c.wet],
            [/텃밭|밭일|밭에|감자|당근|상추/, (c) => c.field && c.th !== 3], [/다리 (건너|위|아래|밑|난간)|나무 다리|돌다리|가로등|연못|닭 우는|바람개비가|항구/, () => false],
            [/초록|연두|새순|푸르러|푸른 나무|잔디|풀 내음|풀냄새|풀잎|풀밭|에어컨|꽃(?!처럼|꽂이)|민들레|장미|버섯|무당벌레|이끼|덩굴|아이스크림|수박|레모네이드|주스|더위|덥|땀|맨발|모래|누워|호박 잎|잡초|토마토|상큼|시원|따사|포근한 바람|다람쥐|개미|나비|파도 타기|손 담가/, (c) => c.th !== 3],
            [/초록|연두|새순|푸른 나무|푸르러|수박|아이스크림|더위|덥|에어컨/, (c) => c.th !== 2], [/초록|연두|도토리|고목|수박|아이스크림|더위|에어컨/, (c) => c.th !== 1]];
        const CATX = { sea: /노을|별(?!일)/, boat: /바다|수평선|파도|해변|엔진|선장|선원|어선|항해|무지개|멀리|시야|갈매기/ };   // 배는 물길을 다니므로 먼바다 이야기는 뺌
        function sayCtx(t) {
            const near = [t, ...DIRS.map((d) => getT(t.q + d[0], t.r + d[1])).filter(Boolean)], n2 = [...tiles.values()].filter((x) => { const dq = x.q - t.q, dr = x.r - t.r; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2 <= 2; }), all = near.map((x) => x.e).join(""), ph = phaseOf(tod), th = W.theme | 0;
            return { ph, th, wx, wet: wx === "rain", dark: tod >= 18.5 || tod < 6, sun: wx === "clear" && tod >= 6.5 && tod < 18, mill: n2.some((x) => (x.mills || []).length), light: beamW.length > 0, cat: ACT.cat.l.length > 0, dog: ACT.dog.l.length > 0, boat: VEH.boat.l.length > 0, train: VEH.train.l.length > 0, sheep: ACT.sheep.l.length > 0,
                well: th === 0 && n2.some((x) => x.e === "GGGGGG"), plaza: n2.some((x) => x.lm === "plaza"), shop: n2.some((x) => x.lm === "market"), fly: flits.some((f) => f.mode), field: all.includes("W"), wood: all.includes("F"), river: all.includes("R"), rail: all.includes("T"), coast: near.length < 7,
                fresh: !!(lastT && performance.now() / 1000 - lastPlace < 15 && lastT.e.includes("H") && near.includes(getT(lastT.q, lastT.r))), nh: [...tiles.values()].filter((x) => x.e.includes("H")).length };
        }
        const sayBad = (s, c) => SAYR.some((r) => r[0].test(s) && !r[1](c));
        function sayCats(c) {   // 지금 상황에 쓸 수 있는 대사 묶음과 무게
            const o = [["idle", 1], [c.ph, 2.2], ["home", 1.5]], add = (k, w) => o.push([k, w]);
            if (c.wet) add(c.th === 3 ? "x_blizzard" : "x_rain", 7); else if (c.wx === "cloud") add("x_cloud", 3); add(["x_spring0", "x_blossom", "x_autumn", "x_snow"][c.th], 2.5);
            if (c.ph !== "night" && !c.wet) add("gull", 0.5); if (c.wood) add("tree", 2); if (c.coast && c.ph !== "night") add("sea", c.wet ? 0.6 : 1.5); if (c.river) add("x_river", 2); if (c.boat && c.river) add("boat", 1); if (c.mill) add("mill", 2); if (c.field) add(c.th === 3 ? "x_snowfield" : "x_field", 1.5); if (c.shop && c.ph !== "night") add("shop", 3); if (c.train && c.rail) add("x_train", 3); if (c.sheep) add("x_sheep", 0.8);
            if (c.fresh) add("new", 5); if (c.nh >= 15) add("crowd", 1.5); if (c.nh <= 4) add("quiet", 2); return o;
        }
        let lastT = null;
        function pickLine(t) {
            const D0 = window.ISLET_DLG, D = D0 && !Array.isArray(D0) && typeof D0 === "object" ? Object.assign({}, SAYX, D0) : SAYX, c = sayCtx(t), ok = [];
            for (const [k, w] of sayCats(c)) { const L = Array.isArray(D[k]) ? D[k].filter((s) => !sayBad(s, c) && !(CATX[k] && CATX[k].test(s))) : []; if (L.length) ok.push([L, w * Math.min(1, L.length / 8)]); }
            if (!ok.length) return TMP_LINES[0]; let tot = 0; for (const x of ok) tot += x[1]; let s = "";
            for (let i = 0; i < 12; i++) { let x = Math.random() * tot, L = ok[0][0]; for (const y of ok) { x -= y[1]; if (x <= 0) { L = y[0]; break; } } s = L[Math.floor(Math.random() * L.length)]; if (!recentL.includes(s)) break; }
            recentL.push(s); if (recentL.length > 80) recentL.shift(); return String(s);
        }
        function inView(x, z) { const v = inView.v || (inView.v = new T.Vector3()), w = wrap.clientWidth, h = wrap.clientHeight; v.set(x, 0.9, z).project(cam); const px = (v.x + 1) / 2 * w, py = (1 - v.y) / 2 * h; return v.z < 1 && px > (small ? 60 : 120) && px < w - (small ? 60 : 120) && py > 100 && py < h - (small ? 190 : 110) && !(px > w - (small ? 170 : 330) && py > h - (small ? 260 : 300)); }   // 표시줄 · 단추 · 더미 판에 가리지 않는 자리
        function nearHover(a, b) { if (!hover || !ghost || !ghost.visible) return false; const dq = a - hover.q, dr = b - hover.r; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2 <= 2; }
        function proj(x, y, z, d) { const v = proj.v || (proj.v = new T.Vector3()); v.set(x, y, z).project(cam); d.style.display = v.z < 1 ? "" : "none"; d.style.left = ((v.x + 1) / 2 * wrap.clientWidth) + "px"; d.style.top = ((1 - v.y) / 2 * wrap.clientHeight) + "px"; }
        function stepDom(dt) {
            bubT -= dt;
            if (bubT <= 0 && bubbles.length < 1) { const hs = ovKeys ? [] : [...tiles.values()].filter((t) => t.e.includes("H") && !nearHover(t.q, t.r) && inView(hx(t.q), hz(t.q, t.r))); bubT = hs.length ? 10 : 2; if (hs.length) { const t = hs[Math.floor(Math.random() * hs.length)], d = document.createElement("div"); d.textContent = pickLine(t); d.style.cssText = "position:absolute;transform:translate(-50%,-100%);padding:6px 12px;border-radius:14px;background:#fff;font-size:17px;font-weight:700;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,.2)"; if (small) { d.style.fontSize = "14px"; d.style.whiteSpace = "normal"; d.style.width = "max-content"; d.style.maxWidth = "210px"; d.style.textAlign = "center"; } q("bub").appendChild(d); bubbles.push({ d, q: t.q, r: t.r, x: hx(t.q), z: hz(t.q, t.r), t: 3.5 }); } }
            for (let i = bubbles.length - 1; i >= 0; i--) { const b = bubbles[i]; b.t -= dt; if (b.t <= 0) { b.d.remove(); bubbles.splice(i, 1); continue; } if (b.t > 0.3 && (nearHover(b.q, b.r) || ovKeys || !inView(b.x, b.z))) b.t = 0.3;
                proj(b.x, 0.9, b.z, b.d); const hw = b.d.offsetWidth / 2 + 6, bx = parseFloat(b.d.style.left); if (hw * 2 < wrap.clientWidth) b.d.style.left = clamp(bx, hw, wrap.clientWidth - hw) + "px"; b.d.style.opacity = String(Math.min(1, b.t * 2)); }
            for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.t -= dt; if (f.t <= 0) { f.d.remove(); floats.splice(i, 1); continue; } proj(f.x, 1 + (1.6 - f.t) * 0.7, f.z, f.d); f.d.style.opacity = String(Math.min(1, f.t * 2)); }
            for (const t of tiles.values()) if (t.flag) proj(hx(t.q), 0.75, hz(t.q, t.r), t.flag);
        }
        // ---- 하루 흐름 · 환경음
        function clockText() { const hh = Math.floor(tod), mm = Math.floor((tod - hh) * 60); return `${PHN[phaseOf(tod)]} ${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`; }
        function stepDay(dt) {
            if (!cA) { cA = new T.Color(); cB = new T.Color(); }
            if (SECH[tspeedI]) tod = (tod + dt / SECH[tspeedI]) % 24;
            const h = tod; let i = 0; while (i < KF.length - 2 && KF[i + 1][0] <= h) i++;
            const a = KF[i], b = KF[i + 1], f0 = clamp((h - a[0]) / (b[0] - a[0]), 0, 1), f = f0 * f0 * (3 - 2 * f0), mix = (n) => a[n] + (b[n] - a[n]) * f, col = (n, to) => to.set(a[n]).lerp(cB.set(b[n]), f);
            col(1, cA); scene.background.copy(cA); scene.fog.color.copy(cA); col(2, cA); hemi.color.copy(cA); col(3, cA); hemi.groundColor.copy(cA); hemi.intensity = mix(4);
            col(5, cA); sun.color.copy(cA); sun.intensity = mix(6); col(7, cA); waterM.color.copy(cA); waterM.emissive.copy(cA).multiplyScalar(0.55);
            scene.background.lerp(cB.set(0x8a96a4), wxF * 0.55); scene.fog.color.copy(scene.background); hemi.intensity *= 1 - 0.25 * wxF; sun.intensity *= (1 - 0.65 * wxF) * (TH().name === "설원" ? 0.72 : 1); winM.visible = h >= 19 || h < 6; const nf = h >= 12 ? clamp((h - 18.3) / 1.6, 0, 1) : clamp((6.6 - h) / 1.4, 0, 1); slotM.material.opacity = 0.12 - 0.07 * nf; slotR.material.opacity = 0.5 - 0.26 * nf;
            smokeM.material.color.setScalar(1 - nf * 0.62); fallM.material.color.set(TH().fall || 0xffffff).multiplyScalar(1 - nf * 0.5); glowM.visible = beamM.visible = nf > 0.02; BL.k = (TH().name === "벚꽃" ? 0.42 : 0.75) * nf; glowM.material.opacity = 0.5 * nf; beamM.material.opacity = 0.6 * nf; UN.uDay.value = 1 - nf * 0.92; UN.uCl.value = (0.3 - 0.18 * nf) * (1 - wxF * 0.6); UN.uWet.value = TH().name === "설원" ? 0 : Math.max(0, wxF * 2 - 1);
            const hh = h >= 18 ? h - 12 : h < 6 ? h + 12 : h, ang = clamp((hh - 6) / 12, 0, 1) * Math.PI; sun.position.set(camS.tx + Math.cos(ang) * 24, 11 + Math.sin(ang) * 10, camS.tz - 11); sun.target.position.set(camS.tx, 0, camS.tz);
            if (!opts.low) { const hw = Math.round(clamp(camS.dist * 0.95, 10, 42) / 4) * 4, sc = sun.shadow.camera; if (sc.right !== hw) { sc.left = sc.bottom = -hw; sc.right = sc.top = hw; sc.updateProjectionMatrix(); sun.shadow.normalBias = hw * 0.0009; } }
            const hr = Math.floor(h); if (hr !== prevHour) { if ((hr === 6 || hr === 18) && tspeedI === 0) snd("bell"); prevHour = hr; }
            const ph = phaseOf(h); ambT -= dt; waveT -= dt;
            if (ambT <= 0) { let nf = 0, nw = 0; for (const t of tiles.values()) { if (t.e.includes("F")) nf++; if (t.e.includes("R")) nw++; } const tf = Math.min(1, nf / 20); ambT = 8 + Math.random() * 12; env.w = Math.min(1, nw / 10);
                if ((ph === "morning" || ph === "day") && Math.random() < 0.25 + 0.75 * tf) snd(Math.random() < 0.5 ? "bird1" : "bird2", 0.1 + 0.16 * tf, 0.9 + Math.random() * 0.25); else if (ph === "night" && Math.random() < 0.35) snd("chime"); else if (Math.random() < 0.15 + 0.4 * (1 - tf)) snd("wind", 0.08 + 0.08 * (1 - tf), 0.8 + Math.random() * 0.3); }
            if (waveT <= 0) { waveT = 20 - 10 * env.w + Math.random() * 12; snd("wave", 0.04 + 0.08 * env.w, 0.7 + Math.random() * 0.3); }
        }
        const env = { w: 0 };

        // ---- 미리보기 · 더미 판
        function updGhost() {
            const k = (hover ? key(hover.q, hover.r) : "-") + "|" + curRot + "|" + W.cur.s + "|" + tiles.size + "|" + W.over + decoMode; if (k === ghostKey) return; ghostKey = k;
            ghost.visible = false; markM.count = 0; gain = null; if (!hover || W.over || decoMode) return;
            const e = rot(W.cur.e, curRot), f = fits(hover.q, hover.r, e); if (!f) return;
            ghost.geometry.dispose(); ghost.geometry = tileGeo(e, W.cur.s, null, null, hx(hover.q), hz(hover.q, hover.r)); ghost.position.set(hx(hover.q), 0.06, hz(hover.q, hover.r)); ghost.visible = true;
            const m = new T.Matrix4(), c = new T.Color(); let n = 0;
            for (const [kk, v] of f.marks) { const a = (30 + 60 * kk) * Math.PI / 180; m.makeTranslation(hx(hover.q) + Math.cos(a) * 0.866, TOP + 0.3, hz(hover.q, hover.r) + Math.sin(a) * 0.866); markM.setMatrixAt(n, m); markM.setColorAt(n, c.set(v > 0 ? 0x38d060 : v < 0 ? 0xf04848 : 0xc8c8d0)); n++; }
            markM.count = n; markM.instanceMatrix.needsUpdate = true; markM.instanceColor.needsUpdate = true;
            gain = f.bad ? { bad: "물 · 기찻길이 안 맞음" } : { v: f.m * 10, all: f.m === f.n };
        }
        // 타일 더미 판: 판에 놓일 모습 그대로(같은 모양 · 무늬 · 돌린 방향 · 보는 방향) 작은 3D 그림으로 그려 넣음
        let pv = null;
        function prevInit() {
            const sc = new T.Scene(); sc.add(new T.HemisphereLight(0xffffff, 0x8a8a7a, 1.7)); const dl = new T.DirectionalLight(0xfff2dc, 1.8); dl.position.set(3, 6, 4); sc.add(dl);
            const cam2 = new T.PerspectiveCamera(30, 340 / 300, 0.1, 50), rt = new T.WebGLRenderTarget(680, 600), tile = new T.Mesh(new T.BufferGeometry(), mats); sc.add(tile);
            const slabG = mergeParts([[G.hex, mtx(0, 0.15, 0, 0, 0.985, 0.3, 0.985), 0xffffff, 9, { own: 3 }], [G.hex, mtx(0, TOP, 0, 0, 0.985, 0.006, 0.985), 0xffffff, 1, {}]]), slabs = [];
            for (let i = 1; i <= 6; i++) { const m = new T.Mesh(slabG, mats); m.position.y = -0.34 * i; sc.add(m); slabs.push(m); }
            const lut = new Uint8ClampedArray(256); for (let i = 0; i < 256; i++) { const c = i / 255; lut[i] = Math.round((c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055) * 255); }   // 선형 → sRGB
            const tmp = document.createElement("canvas"); tmp.width = 680; tmp.height = 600;
            pv = { sc, cam2, rt, tile, slabs, lut, tmp, buf: new Uint8Array(680 * 600 * 4) };
        }
        function prevDraw(e, seed, nSlab, dist, lookY) {   // 타일 하나를 그려 pv.tmp(680×600)에 담음
            pv.tile.geometry.dispose(); pv.tile.geometry = tileGeo(e, seed, null, null, 0, 0); pv.slabs.forEach((m, i) => { m.visible = i < nSlab; });
            const cp = Math.cos(camS.pitch); pv.cam2.position.set(Math.sin(camS.yaw) * cp * dist, lookY + Math.sin(camS.pitch) * dist, Math.cos(camS.yaw) * cp * dist); pv.cam2.lookAt(0, lookY, 0);
            const oc = new T.Color(); renderer.getClearColor(oc); const oa = renderer.getClearAlpha();
            const c0 = UN.uCl.value; UN.uCl.value = 0; renderer.setRenderTarget(pv.rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(pv.sc, pv.cam2); renderer.readRenderTargetPixels(pv.rt, 0, 0, 680, 600, pv.buf); renderer.setRenderTarget(null); renderer.setClearColor(oc, oa); UN.uCl.value = c0;
            const g = pv.tmp.getContext("2d"), im = g.createImageData(680, 600), d = im.data, b = pv.buf, L = pv.lut;
            for (let y = 0; y < 600; y++) { let o = y * 2720, i = (599 - y) * 2720; for (let x = 0; x < 680; x++, o += 4, i += 4) { d[o] = L[b[i]]; d[o + 1] = L[b[i + 1]]; d[o + 2] = L[b[i + 2]]; d[o + 3] = b[i + 3]; } }
            g.putImageData(im, 0, 0);
        }
        function updPile() {
            const k = W.mode + W.over + W.stack + "s" + W.score + "/" + W.cur.s + W.next.s + (W.hold ? "h" + W.hold.s : "") + curRot + W.theme + "|" + texVer + "|" + Math.round(camS.yaw * 10) + "|" + Math.round(camS.pitch * 10); if (k === pileKey) return; pileKey = k;
            if (!pv) prevInit();
            const cv = q("cur"); if (cv.width !== 340) { cv.width = 340; cv.height = 300; } const g = cv.getContext("2d"); g.clearRect(0, 0, 340, 300); g.imageSmoothingQuality = "high";
            const n = W.mode === "sur" ? Math.min(6, Math.max(0, W.stack - 1)) : 6;
            prevDraw(rot(W.cur.e, curRot), W.cur.s, Math.min(n, 4), 5.3, -0.45); g.drawImage(pv.tmp, 0, 0, 680, 600, -24, 6, 340, 300);
            prevDraw(W.next.e, W.next.s, 0, 4.4, 0.25); g.globalAlpha = 0.95; g.drawImage(pv.tmp, 0, 0, 680, 600, 222, -6, 126, 111); g.globalAlpha = 1;
            if (W.hold) { prevDraw(W.hold.e, W.hold.s, 0, 4.4, 0.25); g.drawImage(pv.tmp, 0, 0, 680, 600, -10, -6, 126, 111); g.font = "bold 22px sans-serif"; g.fillStyle = "#2a2635"; g.fillText("보관", 8, 108); }
            q("pilet").innerHTML = `<b>${W.mode === "sur" ? "남은 타일" : "무한 모드"}</b> ` + (W.mode === "sur" ? `<b style="font-size:26px;color:${W.stack <= 5 ? "#d8474a" : "#2a2635"}">${Math.max(0, W.stack)}</b>` : "∞") + (W.mode === "sur" ? (() => { const n = starOf(W.score), a = n ? STAR[n - 1] : 0, b = STAR[n]; return `<div style="font-size:14px;line-height:1.3"><span style="color:#d08a00">${starTxt(n)}</span> ${b ? `${b - W.score}점 더` : "모두 달성!"}</div><div style="height:7px;border-radius:4px;background:#e4e0ea;margin:3px 6px 4px"><div style="height:7px;border-radius:4px;background:#f0b020;width:${b ? Math.round((W.score - a) / (b - a) * 100) : 100}%"></div></div>`; })() : "<br>") + `<span style="font-size:13px;opacity:.7">오른쪽 위 작은 것 = 다음 타일${W.hold ? " · 왼쪽 위 = 보관" : ""}</span>`;
        }

        // ---- 카메라 · 마우스
        function placeCam(dt) {
            const sp = camS.dist * 0.9 * dt, c = Math.cos(camS.yaw), s = Math.sin(camS.yaw), fx = (keys.d ? 1 : 0) - (keys.a ? 1 : 0), fz = (keys.s ? 1 : 0) - (keys.w ? 1 : 0);
            camS.tx = clamp(camS.tx + (fx * c + fz * s) * sp, -90, 90); camS.tz = clamp(camS.tz + (-fx * s + fz * c) * sp, -90, 90);
            if (keys.q) camS.yaw -= dt * 1.6; if (keys.e) camS.yaw += dt * 1.6; if (keys.plus) camS.dist = clamp(camS.dist - dt * 20, 7, 70); if (keys.minus) camS.dist = clamp(camS.dist + dt * 20, 7, 70);
            const cp = Math.cos(camS.pitch); cam.position.set(camS.tx + Math.sin(camS.yaw) * cp * camS.dist, Math.sin(camS.pitch) * camS.dist, camS.tz + Math.cos(camS.yaw) * cp * camS.dist); cam.lookAt(camS.tx, 0.3, camS.tz);
        }
        function cellAt(e) {
            if (!cam) return null; const b = glc.getBoundingClientRect(), rc = cellAt.r || (cellAt.r = new T.Raycaster()), p = new T.Vector3();
            rc.setFromCamera(new T.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), cam);
            if (!rc.ray.intersectPlane(cellAt.p || (cellAt.p = new T.Plane(new T.Vector3(0, 1, 0), -TOP)), p)) return null;
            const qf = p.x / 1.5, rf = p.z / S3 - qf / 2; let x = qf, z = rf, y = -x - z, rx = Math.round(x), ry = Math.round(y), rz = Math.round(z); const dx = Math.abs(rx - x), dy = Math.abs(ry - y), dz = Math.abs(rz - z);
            if (dx > dy && dx > dz) rx = -ry - rz; else if (dy <= dz) rz = -rx - ry; return { q: rx, r: rz };
        }
        let drag = null, rotBox = null;
        const onDown = (e) => { if (errMsg || !renderer) return; sndInit(); e.preventDefault(); drag = { b: e.button, x: e.clientX, y: e.clientY, moved: 0 }; };
        const onMove = (e) => {
            if (!renderer) return;
            if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY;
                if (drag.moved > 6) { if (drag.b === 0) { const k = camS.dist * 0.0016, c = Math.cos(camS.yaw), s = Math.sin(camS.yaw); camS.tx = clamp(camS.tx - (dx * c + dy * s) * k, -90, 90); camS.tz = clamp(camS.tz - (-dx * s + dy * c) * k, -90, 90); } else { camS.yaw -= dx * 0.008; camS.pitch = clamp(camS.pitch + dy * 0.005, 0.35, 1.35); } return; } }
            if (e.target === glc) { const b = glc.getBoundingClientRect(), mx = e.clientX - b.left, my = e.clientY - b.top; if (!(rotBox && mx > rotBox.l && mx < rotBox.r && my > rotBox.t && my < rotBox.b)) hover = cellAt(e); }
        };
        const onUp = (e) => { if (!drag) return; const d = drag; drag = null; if (d.moved > 6 || ovKeys) return; if (d.b === 2) turn(1); else if (d.b === 0) { const c = cellAt(e); if (c) { if (decoMode) placeDeco(c); else if (getT(c.q, c.r) && petAt(e.clientX, e.clientY)) return; else place(c.q, c.r); } } };
        const onWheel = (e) => { e.preventDefault(); camS.dist = clamp(camS.dist * (e.deltaY > 0 ? 1.1 : 0.9), 7, 70); };
        const noMenu = (e) => e.preventDefault();
        // 터치: 한 손가락 끌기 = 화면 옮기기 · 두 손가락 = 확대/돌려 보기 · 빈 칸을 누르면 미리보기, 같은 칸을 한 번 더 누르면 놓기
        let tch = null, touchUsed = false;
        const two = (t) => { const dx = t[1].clientX - t[0].clientX, dy = t[1].clientY - t[0].clientY; return { n: 2, d: Math.hypot(dx, dy) || 1, a: Math.atan2(dy, dx), moved: 99 }; };
        const onTS = (e) => { if (errMsg || !renderer) return; sndInit(); e.preventDefault(); const t = e.touches; if (!touchUsed) { touchUsed = true; say("빈 칸을 눌러 미리 보고, 양옆 ⟲ ⟳ 로 돌린 뒤 한 번 더 눌러 놓으세요", 5); } tch = t.length >= 2 ? two(t) : { n: 1, x: t[0].clientX, y: t[0].clientY, moved: 0 }; };
        const onTM = (e) => {
            if (!tch) return; e.preventDefault(); const t = e.touches;
            if (t.length >= 2) { const n = two(t); if (tch.n === 2) { camS.dist = clamp(camS.dist * tch.d / n.d, 7, 70); let da = n.a - tch.a; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; camS.yaw -= da; } tch = n; return; }
            if (tch.n !== 1) return; const dx = t[0].clientX - tch.x, dy = t[0].clientY - tch.y; tch.moved += Math.abs(dx) + Math.abs(dy); tch.x = t[0].clientX; tch.y = t[0].clientY;
            if (tch.moved > 12) { const k = camS.dist * 0.0022, c = Math.cos(camS.yaw), s = Math.sin(camS.yaw); camS.tx = clamp(camS.tx - (dx * c + dy * s) * k, -90, 90); camS.tz = clamp(camS.tz - (-dx * s + dy * c) * k, -90, 90); }
        };
        const onTE = (e) => {
            e.preventDefault(); const k = tch; if (!k) return; if (e.touches.length) { tch = e.touches.length >= 2 ? two(e.touches) : { n: 1, x: e.touches[0].clientX, y: e.touches[0].clientY, moved: 99 }; return; } tch = null;
            if (k.n !== 1 || k.moved > 12 || ovKeys) return; const c = cellAt({ clientX: k.x, clientY: k.y }); if (!c) return;
            if (decoMode) return placeDeco(c); if (getT(c.q, c.r) && petAt(k.x, k.y)) return; if (hover && hover.q === c.q && hover.r === c.r && ghost.visible) place(c.q, c.r); else { hover = c; ghostKey = ""; }
        };
        glc.addEventListener("touchstart", onTS, { passive: false }); glc.addEventListener("touchmove", onTM, { passive: false }); glc.addEventListener("touchend", onTE, { passive: false }); glc.addEventListener("touchcancel", onTE, { passive: false });
        glc.addEventListener("mousedown", onDown); window.addEventListener("mousemove", onMove); window.addEventListener("mouseup", onUp); glc.addEventListener("wheel", onWheel, { passive: false }); glc.addEventListener("contextmenu", noMenu);
        const onBlur = () => { for (const k in keys) keys[k] = false; drag = null; }; window.addEventListener("blur", onBlur);
        let hushed = [], acHeld = false;
        const hushSync = () => {   // 창이 가려졌거나 프로그램이 일시정지면 소리를 멈추고, 둘 다 풀려야 다시 냄
            const off = document.hidden || !!(window.GameHub && GameHub.paused && GameHub.paused());
            if (off) { for (const el of BG.els) if (!el.a.paused) { el.a.pause(); hushed.push(el); } if (ac && ac.state === "running") { ac.suspend(); acHeld = true; } }
            else { if (acHeld && ac && ac.state === "suspended") ac.resume(); acHeld = false; for (const el of hushed) { const pr = el.a.play(); if (pr && pr.catch) pr.catch(() => {}); } hushed = []; } };
        const onVis = () => { if (document.hidden) { onBlur(); if (saveT > 0) { saveT = 0; save(); } } hushSync(); };   // 가려지면 화면이 멈추므로 밀린 저장을 바로 함
        const hushT = setInterval(hushSync, 200);
        document.addEventListener("visibilitychange", onVis);

        function loop(t) {
            raf = requestAnimationFrame(loop); const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016), tm = t / 1000; last = t; UN.uT.value = tm % 3600;
            try {
                stepActors(dt, tm); stepDay(dt); bgmStep(dt); stepDex(dt); placeCam(dt); updGhost(); updPile(); stepDom(dt);
                for (let k = pops.length - 1; k >= 0; k--) { const p = pops[k]; p.a += dt; const x = Math.min(1, p.a / 0.35), c1 = 1.9, sc = Math.max(0.01, 1 + (c1 + 1) * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2)); p.t.mesh.scale.set(sc, sc, sc); if (x >= 1) pops.splice(k, 1); }
                if (ghost.visible) ghost.position.y = 0.08 + Math.sin(tm * 4) * 0.03;
                const m = new T.Matrix4(), qq = new T.Quaternion(), v = new T.Vector3(), one = new T.Vector3(1, 1, 1), up = new T.Vector3(0, 1, 0), th = TH();
                fallM.visible = !!th.fall; if (th.fall) { const sn = th.name === "설원"; one.setScalar(sn ? 0.55 : 0.8); for (let k = 0; k < fallA.length; k++) { const f = fallA[k]; qq.setFromAxisAngle(up, tm * 2 + k); m.compose(v.set(camS.tx + f.x + Math.sin(tm * 0.8 + k) * 0.5, 8.5 - ((tm * f.sp + f.o) % 9), camS.tz + f.z + Math.cos(tm * 0.6 + k) * 0.5), qq, one); fallM.setMatrixAt(k, m); } fallM.instanceMatrix.needsUpdate = true; }
                for (const g of gulls) { g.a += g.sp * dt; g.f += dt * 9; g.g.position.set(camS.tx + g.cx + Math.cos(g.a) * g.r, g.y + Math.sin(g.f * 0.2) * 0.3, camS.tz + g.cz + Math.sin(g.a) * g.r); g.g.rotation.y = -g.a + (g.sp > 0 ? Math.PI : 0); const fl = Math.sin(g.f) * 0.5; g.pl.rotation.z = fl; g.pr.rotation.z = -fl; }
                renderer.render(scene, cam); BL.calls = renderer.info.render.calls; bloom(dt);
                const ge = q("gain"); if (gain && hover && ghost.visible && !drag) { proj(hx(hover.q), 1.3, hz(hover.q, hover.r), ge); ge.textContent = gain.bad || `+${gain.v}점` + (gain.all && gain.v ? " ✓" : ""); ge.style.background = gain.bad ? "#ffe0e0" : gain.v ? "#dff5e4" : "#f0eef4"; ge.style.color = gain.bad ? "#c83a3a" : gain.v ? "#2a8a44" : "#6a6478"; } else ge.style.display = "none";
                const bl = q("rl"), br = q("rr");
                if (hover && ghost.visible && !W.over && !decoMode && !ovKeys) {
                    const cx = hx(hover.q), cz = hz(hover.q, hover.r), yc = Math.cos(camS.yaw), ys = Math.sin(camS.yaw); proj(cx - yc, TOP, cz + ys, bl); proj(cx + yc, TOP, cz - ys, br);
                    const x0 = parseFloat(bl.style.left), x1 = parseFloat(br.style.left), mid = (x0 + x1) / 2, half = Math.max(58, (x1 - x0) / 2 + 32), xa = clamp(mid - half, 28, wrap.clientWidth - 28), xb = clamp(mid + half, 28, wrap.clientWidth - 28); bl.style.left = xa + "px"; br.style.left = xb + "px";
                    rotBox = bl.style.display === "none" ? null : { l: xa - 26, r: xb + 26, t: Math.min(parseFloat(bl.style.top), parseFloat(br.style.top)) - 26, b: Math.max(parseFloat(bl.style.top), parseFloat(br.style.top)) + 26 };
                } else { bl.style.display = "none"; br.style.display = "none"; rotBox = null; }
                if (msgT > 0) { const i = q("info"); q("msg").style.top = i.offsetTop + i.offsetHeight + 8 + "px"; msgT -= dt; if (msgT <= 0) q("msg").style.display = "none"; }
                if (saveT > 0) { saveT -= dt; if (saveT <= 0) save(); }
                q("info").textContent = `${W.daily && W.mode === "sur" ? "오늘의 섬" : W.mode === "sur" ? "서바이벌" : "무한"} · ${TH().name} 섬 · ${clockText()} · ${wx === "rain" && TH().name === "설원" ? "눈보라" : WXN[wx]} · 점수 ${W.score} · 타일 ${tiles.size}장` + (W.mode === "sur" ? ` · 최고 ${opts.bestS | 0}` : "");
                api.score(W.score); if (api.record) api.record(W.score);
                if (window.__isletTest) { const X = window.__isletTest; X.W = W; X.place = place; X.turn = turn; X.fits = (a, b) => fits(a, b, rot(W.cur.e, curRot)); X.start = startGame; X.resume = resume; X.slotsSaved = slots; X.dex = () => dexN(); X.cam = camS; X.pick = pickLine; X.sayCtx = sayCtx; X.sayBad = sayBad; X.sayCats = sayCats; X.sayx = SAYX; X.tile = getT; X.hello = hello; X.town = () => { let b = null, n = -1; for (const t of townT) { const k = townT.filter((u) => Math.hypot(hx(u.q) - hx(t.q), hz(u.q, u.r) - hz(t.q, t.r)) < 3.6).length; if (k > n) { n = k; b = t; } } return b ? [hx(b.q), hz(b.q, b.r)] : [0, 0]; }; X.clr = () => { for (const f of floats) f.d.remove(); floats.length = 0; q("msg").style.display = "none"; }; X.over = gameOver; X.setTod = (h) => { tod = h; }; X.wx = (w) => { wx = w; wxF = w === "rain" ? 1 : w === "cloud" ? 0.5 : 0; wxT = 999; }; X.giveDeco = (n) => { W.deco = (W.deco | 0) + n; refreshFx(); }; X.deco = (a, b) => { decoMode = true; placeDeco({ q: a, r: b }); }; X.hover = (a, b) => { hover = { q: a, r: b }; }; X.slots = () => { const o = []; const s = new Set(); for (const tt of tiles.values()) for (const d of DIRS) { const k = key(tt.q + d[0], tt.r + d[1]); if (!tiles.has(k) && !s.has(k)) { s.add(k); o.push([tt.q + d[0], tt.r + d[1]]); } } return o; }; X.peek = () => ({ mode: W.mode, theme: TH().name, stack: W.stack, score: W.score, tiles: tiles.size, cur: W.cur.e, rot: curRot, over: !!W.over, wx, deco: W.deco | 0, town: townT.length, wood: woodT.length, act: Object.fromEntries(Object.entries(ACT).map(([k2, a]) => [k2, a.l.length])), wins: winM.count, chim: chimW.length, veh: Object.fromEntries(Object.entries(VEH).map(([k2, a]) => [k2, a.l.length])), mills: millW.length, flits: flits.length, sheep: ACT.sheep.l.length, ducks: ducks.length, fish: fishA.length, fw: fwA.length, fwBurst, lms: [...tiles.values()].filter((x) => x.lm).map((x) => x.lm), quests: [...tiles.values()].filter((x) => x.qt && !x.qd).map((x) => x.qt + x.qn), calls: BL.calls, bloom: BL.on, tris: renderer.info.render.triangles }); }
            } catch (e) { cancelAnimationFrame(raf); errMsg = "오류: " + (e.message || e); say(errMsg, 999); console.error(e); }
        }
        const KMAP = { w: "w", arrowup: "w", a: "a", arrowleft: "a", s: "s", arrowdown: "s", d: "d", arrowright: "d", q: "q", e: "e", "+": "plus", "=": "plus", "-": "minus", "_": "minus" };
        return {
            key(e) {
                const ae = document.activeElement; if (ae && ae.tagName === "INPUT" && ae.type === "text") return;   // 닉네임을 적는 중에는 게임 키를 받지 않음
                if (e.ctrlKey || e.metaKey || e.altKey) return;   // 프로그램·브라우저 단축키(Ctrl+P 등)는 게임 키로 받지 않음
                const k = String(e.key || "").toLowerCase(); sndInit();
                if (ovKeys) { const n = "1234".indexOf(k); if (n >= 0 && ovKeys[n] && ovKeys[n] !== "x") { ovAct(ovKeys[n]); return; } if (k === "g" || (k === "b" && ovKeys[0] === "x")) { if (W && !W.over) { q("ov").style.display = "none"; ovKeys = null; delI = -1; } else newGame(); } return; }
                if (KMAP[k]) { keys[KMAP[k]] = true; e.preventDefault && e.preventDefault(); return; }
                if (k === "r" || k === " ") { turn(e.shiftKey ? -1 : 1); e.preventDefault && e.preventDefault(); } else if (k === "z") doUndo(); else if (k === "p") discard(); else if (k === "h") hold(); else if (k === "c") toggleDeco(); else if (k === "b") showDex(); else if (k === "y") cycleTime(); else if (k === "g") newGame();
                else if (k === "l") { opts.low = !opts.low; store(OPTS, opts); say("저사양 모드 " + (opts.low ? "켬" : "끔") + " — 게임을 다시 열면 적용됩니다", 3); }
            },
            keyup(e) { const k = KMAP[String(e.key || "").toLowerCase()]; if (k) keys[k] = false; },
            stop() {
                alive = false; cancelAnimationFrame(raf); ro.disconnect(); if (scene) save(); bgmStop(); if (ac) { try { ac.close(); } catch { /* 무시 */ } }
                glc.removeEventListener("mousedown", onDown); window.removeEventListener("mousemove", onMove); window.removeEventListener("mouseup", onUp); window.removeEventListener("blur", onBlur); clearInterval(hushT); document.removeEventListener("visibilitychange", onVis);
                if (renderer) { renderer.dispose(); try { renderer.forceContextLoss(); } catch { /* 무시 */ } } if (window.__isletTest) window.__isletTest.peek = null;
            },
        };
    }
    function icon(ctx, s) {
        const u = s / 16; ctx.fillStyle = "#9fd4f2"; ctx.fillRect(0, 0, s, s); const c = ["#8fd06a", "#2f7a4a", "#c8573a", "#f0c040", "#4aa8e0", "#8fd06a"];
        for (let i = 0; i < 6; i++) { const a0 = i * Math.PI / 3, a1 = a0 + Math.PI / 3; ctx.beginPath(); ctx.moveTo(8 * u, 8 * u); ctx.lineTo(8 * u + Math.cos(a0) * 7 * u, 8 * u + Math.sin(a0) * 7 * u); ctx.lineTo(8 * u + Math.cos(a1) * 7 * u, 8 * u + Math.sin(a1) * 7 * u); ctx.closePath(); ctx.fillStyle = c[i]; ctx.fill(); }
    }
    if (window.GameHub) GameHub.register({
        id: "islet", name: "꼬마 섬마을", group: "퍼즐", icon, start, keepOnEsc: true,
        desc: "육각 타일을 맞대어 놓아 섬마을을 넓혀 가는 게임 — 숲 · 집 · 밭 · 물 · 기찻길을 이어 점수를 얻음 · 서바이벌/무한",
        help: "빈 칸(흰 육각)을 눌러 오른쪽 아래 더미의 맨 위 타일을 놓습니다. R · Space · 오른쪽 누르기 · 미리보기 타일 양옆의 ⟲ ⟳ 단추: 타일 돌리기 (Shift+R 반대로)\n이웃 변과 같은 종류로 맞추면 변마다 10점 (초록 구슬 = 맞음 · 회색 = 안 맞음 · 빨강 = 놓을 수 없음). 물과 기찻길은 같은 것끼리만 이어짐\n여섯 변이 모두 맞은 타일 = 완벽 +60점, 서바이벌에서는 타일 +1\n깃발 의뢰(예: 숲 3/7): 그 종류로 이어진 타일 수를 채우면 점수와 타일 +5\n합체: 집 5장이 이어지면 광장 · 10장 시장 · 16장 시계탑, 밭 6장 큰 풍차, 숲 8장 천년나무 (+50점, 서바이벌 타일 +2)\n장식: 깃발 의뢰를 이룰 때마다 장식 1개 — C 를 누르고 놓인 타일을 누르면 놓임 (+30점)\n마을(집 3장↑)이 커지면 주민 · 고양이 · 강아지가, 숲(4장↑)이 커지면 사슴 · 새가 나타남 · 기찻길이 이어지면 기차가, 물길이 이어지면 돛단배가 다니고 풍차 날개가 돎 · 낮에는 풀밭에 나비, 밤에는 숲에 반딧불이 · 풀밭에는 양 떼, 물길에는 오리와 뛰는 물고기 · 하늘에는 열기구, 섬 위로 구름 그늘 · 밤에는 집 불빛과 등대 빛줄기 · 섬마다 집 모양이 다름(초원 골조집 · 벚꽃 기와집 · 단풍 통나무집 · 설원 눈 지붕과 얼음집) · 비가 오면 주민이 우산을 씀 · 의뢰를 이루거나 합체가 되면 불꽃 · 동물과 주민을 누르면 폴짝 뛰며 반응 · 기차는 처음 나타날 때와 누를 때 기적을 울림 · 집이 있는 기찻길에는 간이역(+20점), 물길 가에는 나루터, 호숫가에는 등대(+30점) · 풀밭뿐인 타일에는 섬마다 다른 장식(우물 · 붉은 문 · 호박밭 · 눈사람) · 비가 오면 빗소리 · 배경음악은 섬(계절)이나 날씨가 바뀔 때 한 곡이 한 번 나오고 끝나면 조용함 · 모드 고르기 창과 서바이벌 · 오늘의 섬이 끝난 창에 온라인 순위(상위 10명)가 나오고, 끝난 창에서 닉네임을 적어 점수를 올릴 수 있음(인터넷 필요) · '소리' 단추: 배경음악(처음 30%) · 효과음 크기 조절 · 낮밤과 날씨(맑음 · 흐림 · 비)가 플레이 도중 바뀌고 밤에는 창문에 불이 켜짐\n서바이벌: 타일 더미(처음 40장)가 떨어지면 끝 · P 타일 버리기 · 별 목표 1500 · 3000 · 5000점(넘을 때마다 장식 1개) / 무한: 더미가 줄지 않음 (P = 다른 타일 뽑기) · 새 섬의 테마를 고를 수 있고 섬 6개까지 보관 / 오늘의 섬: 날마다 연속 일수 기록 · 결과 복사\n하던 섬은 모드마다 따로 저장되어 다른 모드를 하고 와도 이어서 할 수 있음 (G → 이어하기)\n섬 도감 B: 처음 만난 건물 · 동물 · 섬 24가지를 모음, 하나마다 장식 1개\n왼쪽 끌기: 화면 옮기기 · 오른쪽 끌기 · Q E: 돌려 보기 · 휠 · + −: 확대 · WASD 이동\n폰 · 태블릿: 빈 칸을 눌러 미리 보고, 타일 양옆 ⟲ ⟳ 로 돌린 뒤 한 번 더 눌러 놓기 · 한 손가락 끌기 = 화면 옮기기 · 두 손가락 = 확대/돌려 보기 · 돌리기 등은 아래 단추\nZ 되돌리기(10번) · H 타일 보관(넣어 둔 타일과 바꾸기, 타일 하나 놓을 때마다 한 번) · Y 시간 속도 · G 새 게임(모드 고르기: 서바이벌 · 무한 · 오늘의 섬 — 그날은 누구에게나 같은 차례로 타일이 나옴, 테마가 바뀜) · L 저사양\n소리 · 음악: CC0 + Creative Claw 로 만든 것 (games/islet/CREDITS.md) · 그래픽: three.js (MIT)",
    });
})();
