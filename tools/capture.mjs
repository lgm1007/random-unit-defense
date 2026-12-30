// README 에 넣을 스크린샷과 시연 gif 를 헤드리스 크롬으로 찍고, 틀 크기별로 화면을 점검한다.
// 외부 패키지 없이 Node 22 의 http, WebSocket, zlib 만 쓴다. 정적 서버도 이 파일이 직접 띄운다.
// 사용: node tools/capture.mjs shots   → docs/screenshots/*.png
//       node tools/capture.mjs gif     → docs/demo.gif
//       node tools/capture.mjs check   → 틀 크기별로 넘침과 콘솔 오류, 메시지를 점검한다
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, writeFileSync, mkdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname, normalize } from 'node:path';
import { inflateSync } from 'node:zlib';

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9351;
const root = new URL('..', import.meta.url).pathname;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ───── 정적 서버
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.gif': 'image/gif' };
function serve() {
  const server = createServer((req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
    const file = join(root, path.endsWith('/') ? `${path}index.html` : path);
    if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) {
      res.writeHead(404).end('not found');
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(readFileSync(file));
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

const server = await serve();
const BASE = `http://127.0.0.1:${server.address().port}`;

async function launch(width, height, scale = 1) {
  const dir = mkdtempSync(join(tmpdir(), 'rud-chrome-'));
  const proc = spawn(CHROME, [
    '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${dir}`, '--hide-scrollbars', '--mute-audio',
    '--no-first-run', '--disable-extensions', `--window-size=${width},${height}`, `--force-device-scale-factor=${scale}`, 'about:blank',
  ], { stdio: 'ignore' });
  let target = null;
  for (let i = 0; i < 50 && !target; i += 1) {
    await sleep(200);
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
      target = list.find((t) => t.type === 'page');
    } catch {
      // 아직 뜨는 중
    }
  }
  if (!target) throw new Error('크롬에 연결하지 못했습니다');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let id = 0;
  const waiting = new Map();
  const errors = [];
  const requests = [];
  ws.addEventListener('message', (e) => {
    const msg = JSON.parse(e.data);
    if (msg.id && waiting.has(msg.id)) {
      waiting.get(msg.id)(msg);
      waiting.delete(msg.id);
    } else if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text);
    else if (msg.method === 'Runtime.consoleAPICalled' && (msg.params.type === 'error' || msg.params.type === 'warning')) errors.push(msg.params.args.map((a) => a.value ?? a.description).join(' '));
    else if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') errors.push(msg.params.entry.text);
    else if (msg.method === 'Network.requestWillBeSent') requests.push(msg.params.request.url);
    else if (msg.method === 'Network.responseReceived' && msg.params.response.status >= 400) errors.push(`${msg.params.response.status} ${msg.params.response.url}`);
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    id += 1;
    waiting.set(id, (msg) => (msg.error ? reject(new Error(`${method}: ${msg.error.message}`)) : resolve(msg.result)));
    ws.send(JSON.stringify({ id, method, params }));
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: false });
  return {
    send,
    errors,
    requests,
    async size(w, h, s = scale) {
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: s, mobile: false });
    },
    async open(path = '/index.html') {
      await send('Page.navigate', { url: BASE + path });
      await sleep(700);
    },
    async run(code) {
      const r = await send('Runtime.evaluate', { expression: `(async () => { ${code} })()`, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return r.result.value;
    },
    async shot() {
      return Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64');
    },
    close() {
      ws.close();
      proc.kill();
    },
  };
}

// ───── PNG 풀기(8비트 RGB/RGBA, 인터레이스 없음)
function decodePng(buf) {
  let pos = 8;
  let width = 0;
  let height = 0;
  let channels = 4;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('latin1', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      channels = data[9] === 6 ? 4 : 3;
    } else if (type === 'IDAT') idat.push(data);
    pos += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const out = new Uint8Array(width * height * 3);
  let prev = new Uint8Array(stride);
  for (let y = 0; y < height; y += 1) {
    const f = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const cur = new Uint8Array(stride);
    for (let i = 0; i < stride; i += 1) {
      const a = i >= channels ? cur[i - channels] : 0;
      const b = prev[i];
      const c = i >= channels ? prev[i - channels] : 0;
      let v = line[i];
      if (f === 1) v += a;
      else if (f === 2) v += b;
      else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      cur[i] = v & 255;
    }
    for (let x = 0; x < width; x += 1) {
      out[(y * width + x) * 3] = cur[x * channels];
      out[(y * width + x) * 3 + 1] = cur[x * channels + 1];
      out[(y * width + x) * 3 + 2] = cur[x * channels + 2];
    }
    prev = cur;
  }
  return { width, height, rgb: out };
}

// ───── GIF 만들기: 전체 프레임에서 많이 쓰인 색 255개 + 투명색, 앞 프레임과 같은 픽셀은 투명으로 둔다.
function encodeGif(frames, width, height, delayCs) {
  const hist = new Map();
  for (const f of frames) {
    for (let i = 0; i < f.length; i += 3) {
      const k = ((f[i] >> 3) << 10) | ((f[i + 1] >> 3) << 5) | (f[i + 2] >> 3);
      hist.set(k, (hist.get(k) ?? 0) + 1);
    }
  }
  const top = [...hist].sort((a, b) => b[1] - a[1]).slice(0, 255).map(([k]) => k);
  const palette = top.map((k) => [((k >> 10) & 31) * 8 + 4, ((k >> 5) & 31) * 8 + 4, (k & 31) * 8 + 4]);
  const lookup = new Map(top.map((k, i) => [k, i]));
  const nearest = (k) => {
    let idx = lookup.get(k);
    if (idx !== undefined) return idx;
    const r = ((k >> 10) & 31) * 8 + 4;
    const g = ((k >> 5) & 31) * 8 + 4;
    const b = (k & 31) * 8 + 4;
    let best = Infinity;
    for (let i = 0; i < palette.length; i += 1) {
      const d = (palette[i][0] - r) ** 2 + (palette[i][1] - g) ** 2 + (palette[i][2] - b) ** 2;
      if (d < best) {
        best = d;
        idx = i;
      }
    }
    lookup.set(k, idx);
    return idx;
  };
  const TRANSPARENT = 255;
  const bytes = [];
  const push = (...v) => bytes.push(...v);
  const word = (v) => push(v & 255, (v >> 8) & 255);
  push(...Buffer.from('GIF89a'));
  word(width);
  word(height);
  push(0xf7, 0, 0);
  for (let i = 0; i < 256; i += 1) push(...(palette[i] ?? [0, 0, 0]));
  push(0x21, 0xff, 11, ...Buffer.from('NETSCAPE2.0'), 3, 1, 0, 0, 0);
  let prev = null;
  for (const f of frames) {
    const idx = new Uint8Array(width * height);
    for (let p = 0; p < idx.length; p += 1) {
      const i = p * 3;
      const k = ((f[i] >> 3) << 10) | ((f[i + 1] >> 3) << 5) | (f[i + 2] >> 3);
      const c = nearest(k);
      idx[p] = prev && prev[p] === c ? TRANSPARENT : c;
      if (prev) prev[p] = c;
    }
    if (!prev) prev = Uint8Array.from(idx);
    push(0x21, 0xf9, 4, 0x05, delayCs & 255, delayCs >> 8, TRANSPARENT, 0);
    push(0x2c);
    word(0);
    word(0);
    word(width);
    word(height);
    push(0, 8);
    const out = [];
    let cur = 0;
    let bits = 0;
    const emit = (code, size) => {
      cur |= code << bits;
      bits += size;
      while (bits >= 8) {
        out.push(cur & 255);
        cur >>>= 8;
        bits -= 8;
      }
    };
    let dict = new Map();
    let next = 258;
    let size = 9;
    emit(256, size);
    let w = idx[0];
    for (let p = 1; p < idx.length; p += 1) {
      const c = idx[p];
      const key = w * 256 + c;
      const found = dict.get(key);
      if (found !== undefined) w = found;
      else {
        emit(w, size);
        dict.set(key, next);
        next += 1;
        if (next > (1 << size) && size < 12) size += 1;
        if (next >= 4095) {
          emit(256, size);
          dict = new Map();
          next = 258;
          size = 9;
        }
        w = c;
      }
    }
    emit(w, size);
    emit(257, size);
    if (bits > 0) out.push(cur & 255);
    for (let i = 0; i < out.length; i += 255) {
      const chunk = out.slice(i, i + 255);
      push(chunk.length, ...chunk);
    }
    push(0);
  }
  push(0x3b);
  return Buffer.from(bytes);
}

const API = 'const api = window.randomUnitDefense;';
// 조합할 수 있는 첫 유닛과 그 유닛이 선 자리의 단추
const POINT = `const pick = api.units.find((v) => v.uid === api.mergeGroups[0].uids[0]); const cell = document.querySelector('.cell[data-slot="' + pick.slot + '"]');`;
const mode = process.argv[2];

try {
  if (mode === 'shots') {
    const dir = join(root, 'docs/screenshots');
    mkdirSync(dir, { recursive: true });
    const b = await launch(960, 540, 1);
    const save = async (name) => {
      await sleep(120);
      writeFileSync(join(dir, `${name}.png`), await b.shot());
    };
    // 대기 화면
    await b.open('/index.html?seed=21');
    await save('title');
    // 뽑기: 다섯 번 가운데 세 번 뽑은 모습
    await b.run(`${API} api.hold(true); api.start(); api.draw(); api.draw(); api.advance(1); api.draw(); api.advance(0.12); api.select(api.units[api.units.length - 1].uid);`);
    await save('draw');
    // 전투: 뽑기만 한 6라운드. 유닛이 많아 공격이 많이 보인다.
    await b.open('/index.html?seed=21');
    await b.run(`${API} api.hold(true); api.start(); api.auto(6, 'draw'); api.drawAll(); api.select(null); api.advance(1); api.startRound(); api.advance(9.5); document.querySelector('#toast').hidden = true;`);
    await save('battle');
    // 조합: 조합을 누르고 똑같은 유닛 가운데 하나를 가리킨 모습
    await b.open('/index.html?seed=21');
    await b.run(`${API} api.hold(true); api.start(); api.drawAll(); for (let r = 2; r < 15 && !api.mergeGroups.length; r += 1) { api.auto(r, 'draw'); api.drawAll(); } api.advance(1); api.openMerge(); ${POINT} cell.dispatchEvent(new PointerEvent('pointerenter')); api.advance(0.4); document.querySelector('#toast').hidden = true;`);
    await save('merge');
    await b.run(`${API} ${POINT} cell.click(); api.advance(0.15);`);
    await save('merged');
    // 강화: 골드로 계열을 올린 모습
    await b.open('/index.html?seed=21');
    await b.run(`${API} api.hold(true); api.start(); api.auto(6, 'merge'); api.drawAll(); api.advance(1); const u = api.units.find((v) => v.family === 'spirit') ?? api.units[0]; api.upgrade(u.family); api.upgrade(u.family); api.select(u.uid); api.advance(0.15); document.querySelector('#toast').hidden = true;`);
    await save('upgrade');
    // 보스 라운드: 조합과 강화를 거친 20라운드. 보스 1마리만 온다
    await b.open('/index.html?seed=21&round=20');
    await b.run(`${API} api.hold(true); api.start(); api.prepare('both'); api.select(null); api.advance(1); api.startRound(); api.advance(${process.env.LATE ?? 9}); document.querySelector('#toast').hidden = true;`);
    await save('late');
    // 게임 오버
    await b.open('/index.html?seed=21');
    await b.run(`${API} api.hold(true); api.start(); api.auto(51, 'draw');`);
    await save('over');
    // 도감
    await b.open('/index.html?seed=21');
    await b.run(`${API} api.start(); api.openBook('frost-5');`);
    await save('book');
    b.close();
    await sleep(500);
    // 세로 화면
    const t = await launch(375, 667, 2);
    await t.open('/index.html?seed=21&round=6');
    await t.run(`${API} api.hold(true); api.start(); api.prepare('merge'); api.select(null); api.advance(1); api.startRound(); api.advance(8.3); document.querySelector('#toast').hidden = true;`);
    await sleep(150);
    writeFileSync(join(dir, 'tall.png'), await t.shot());
    t.close();
    console.log('스크린샷 저장');
  } else if (mode === 'gif') {
    const W = 560;
    const H = 315;
    const b = await launch(W, H, 1);
    await b.open(`/index.html?seed=${process.env.SEED ?? 49}`); // 2라운드에 레어가 뽑히고 똑같은 유닛 3마리가 모이는 씨앗
    const frames = [];
    let recording = true;
    const keep = process.env.OUT; // 주면 그 폴더에 열 장마다 한 장씩 png 로도 남긴다
    if (keep) mkdirSync(keep, { recursive: true });
    const record = (async () => {
      while (recording) {
        const t0 = Date.now();
        const png = await b.shot();
        if (keep && frames.length % 10 === 0) writeFileSync(join(keep, `frame-${String(frames.length).padStart(3, '0')}.png`), png);
        frames.push(decodePng(png).rgb);
        await sleep(Math.max(0, 100 - (Date.now() - t0)));
      }
    })();
    const click = (sel) => b.run(`document.querySelector('${sel}').click();`);
    await sleep(900);
    await click('#btn-start');
    await sleep(700);
    for (let i = 0; i < 5; i += 1) {
      await click('#btn-draw');
      await sleep(380);
    }
    await sleep(400);
    await click('#btn-speed-2');
    await click('#btn-wave');
    for (let i = 0; i < 150 && (await b.run(`${API} return api.state;`)) === 'wave'; i += 1) await sleep(200);
    await sleep(900);
    for (let i = 0; i < 3; i += 1) {
      await click('#btn-draw');
      await sleep(450);
    }
    await sleep(500);
    if (await b.run(`${API} return api.mergeGroups.length;`)) {
      await click('#btn-merge');
      await sleep(900);
      // 똑같은 유닛 가운데 하나를 가리켰다가 누른다. 그 자리에 다음 등급 유닛이 나온다.
      await b.run(`${API} ${POINT} cell.dispatchEvent(new PointerEvent('pointerenter'));`);
      await sleep(900);
      await b.run(`${API} ${POINT} cell.click();`);
      await sleep(1400);
      await b.run(`${API} api.closeMerge();`);
    }
    await b.run(`const up = [...document.querySelectorAll('.up')].find((el) => !el.disabled); if (up) up.click();`);
    await sleep(900);
    await click('#btn-wave');
    for (let i = 0; i < 150 && (await b.run(`${API} return api.state;`)) === 'wave'; i += 1) await sleep(200);
    await sleep(1400);
    recording = false;
    await record;
    b.close();
    const gif = encodeGif(frames, W, H, 10);
    mkdirSync(join(root, 'docs'), { recursive: true });
    writeFileSync(join(root, 'docs/demo.gif'), gif);
    console.log(`gif ${frames.length}프레임, ${(gif.length / 1e6).toFixed(2)}MB`);
  } else if (mode === 'check') {
    const out = process.env.OUT; // 주면 그 폴더에 점검 화면을 남긴다
    if (out) mkdirSync(out, { recursive: true });
    const b = await launch(1118, 628, 1);
    const sizes = [[1118, 628, '상세 틀'], [328, 328, '카드 미리보기'], [333, 186, '휴대폰 틀'], [375, 667, '세로 화면'], [1600, 900, '큰 화면']];
    const steps = [
      ['대기 화면', ''],
      ['뽑기', `${API} api.hold(true); api.start(); api.draw(); api.draw(); api.advance(1);`],
      ['전투', `${API} api.drawAll(); api.startRound(); api.advance(8);`],
      ['조합', `${API} api.finishRound(); api.drawAll(); for (let r = api.round + 1; r < 15 && !api.mergeGroups.length; r += 1) { api.auto(r, 'draw'); api.drawAll(); } api.advance(1); api.openMerge(); ${POINT} cell.dispatchEvent(new PointerEvent('pointerenter'));`],
      ['가진 유닛', `${API} api.closeMerge(); api.select(null);`],
      ['강화', `${API} api.upgrade('spirit'); api.select(api.units[0].uid); api.advance(1);`],
      ['보스 라운드', `${API} api.select(null); api.auto(10, 'both'); api.startRound(); api.advance(15);`],
      ['보스 다음 준비', `${API} api.finishRound(); api.select(api.units[0]?.uid ?? null);`],
      // 가진 유닛 표가 다섯 줄이고 설명이 긴 유닛을 고른, 옆 패널이 가장 빠듯한 경우
      ['뒤쪽 라운드', `${API} api.auto(41, 'both'); api.give('frost-4'); api.give('venom-5'); api.select(api.units[api.units.length - 1].uid);`],
      ['도감', `${API} api.openBook();`],
      ['도움말', `${API} api.closeModal(); api.openHelp();`],
      ['게임 오버', `${API} api.closeModal(); api.auto(51, 'draw');`],
    ];
    let bad = 0;
    for (const [w, h, name] of sizes) {
      await b.size(w, h);
      await b.open('/index.html?seed=21');
      for (const [step, code] of steps) {
        if (code) await b.run(code);
        await sleep(150);
        const r = await b.run(`
          const de = document.documentElement;
          const stage = document.querySelector('#stage').getBoundingClientRect();
          const over = [];
          for (const el of document.querySelectorAll('#stage *')) {
            if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') continue;
            if (getComputedStyle(el).visibility === 'hidden') continue;
            const q = el.getBoundingClientRect();
            if (!q.width || !q.height) continue;
            if (q.left < -1 || q.top < -1 || q.right > innerWidth + 1 || q.bottom > innerHeight + 1) {
              if (el.closest('.title__back')) continue;
              over.push(el.className || el.tagName);
            }
          }
          // 글자가 잘린 곳: 말줄임이 걸렸거나 상자보다 내용이 큰 곳
          const cut = [];
          for (const el of document.querySelectorAll('#stage .btn, #stage .hint, #stage .unit__name, #stage .enemy__note, #stage .up__name, #stage .toast, #stage .detail, #stage .over__box, #stage .modal__box, #stage .top, #stage .roster__family, #stage .roster__grade, #stage .enemy__name, #stage .enemy__stat, #stage .card__title')) {
            if (!el.offsetParent || getComputedStyle(el).visibility === 'hidden') continue;
            if (el.scrollWidth > el.clientWidth + 1 || (el.matches('.detail, .top') && el.scrollHeight > el.clientHeight + 1)) cut.push((el.id || el.className) + ':' + el.textContent.trim().slice(0, 14) + ' (' + el.scrollWidth + '×' + el.scrollHeight + ' > ' + el.clientWidth + '×' + el.clientHeight + ')');
          }
          return { scroll: [de.scrollWidth, de.scrollHeight, innerWidth, innerHeight], stage: [Math.round(stage.width), Math.round(stage.height)], over: [...new Set(over)].slice(0, 6), cut: cut.slice(0, 6), state: window.randomUnitDefense.state };
        `);
        const ok = r.scroll[0] <= r.scroll[2] && r.scroll[1] <= r.scroll[3] && !r.over.length && !r.cut.length;
        if (!ok) bad += 1;
        console.log(`${ok ? '정상' : '확인'}  ${name} ${w}×${h}  ${step}  (${r.state})${r.over.length ? `  넘침: ${r.over.join(', ')}` : ''}${r.cut.length ? `  잘림: ${r.cut.join(' | ')}` : ''}`);
        if (out) writeFileSync(join(out, `${w}x${h}-${steps.findIndex((s) => s[0] === step)}.png`), await b.shot());
      }
    }
    // 동작: 단추를 실제로 눌러 규칙대로 움직이는지 본다
    await b.size(1118, 628);
    await b.open('/index.html?seed=21');
    const acts = await b.run(`
      ${API}
      const out = [];
      const check = (name, ok) => out.push((ok ? '정상  ' : '확인  ') + name);
      const click = (sel) => document.querySelector(sel).click();
      const key = (k) => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
      check('열면 대기 화면이고 진행하지 않는다', api.state === 'title' && api.units.length === 0);
      click('#btn-start');
      api.hold(true);
      check('시작하면 1라운드 준비, 뽑기 5번, 목숨 5', api.state === 'prep' && api.round === 1 && api.draws === 5 && api.lives === 5);
      {
        const box = document.querySelector('#field').getBoundingClientRect();
        const cells = [...document.querySelectorAll('.cell')].map((el) => el.getBoundingClientRect());
        const inside = cells.every((r) => r.width > 4 && r.left >= box.left - 0.5 && r.right <= box.right + 0.5 && r.top >= box.top - 0.5 && r.bottom <= box.bottom + 0.5);
        const apart = cells.every((a, i) => cells.every((b, j) => i === j || a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5));
        check('자리 단추 52개가 전장 안에 겹치지 않게 놓인다', cells.length === 52 && inside && apart);
      }
      click('#btn-wave');
      check('유닛 없이는 라운드를 시작하지 않는다', api.state === 'prep');
      for (let i = 0; i < 5; i += 1) click('#btn-draw');
      check('뽑기 다섯 번에 유닛 5마리', api.units.length === 5 && api.draws === 0);
      check('뽑기가 없으면 단추가 꺼진다', document.querySelector('#btn-draw').disabled);
      click('#btn-wave');
      check('라운드 시작을 누르면 전투', api.state === 'wave');
      api.advance(3);
      // 길은 땅 사이의 가로 길(y = 5, 2)과 세로 길(x = 7, 3)이다
      const near = (a, b) => Math.abs(a - b) < 1e-6;
      check('적이 한 줄로 땅 사이 길 위에 있다', api.enemies.length > 2 && api.enemies.every((e) => e.x >= -2.5 && e.x <= 7.001 && e.y >= -1 && e.y <= 5.001 && (near(e.y, 5) || near(e.x, 7) || near(e.y, 2) || near(e.x, 3))));
      api.finishRound();
      check('라운드가 끝나면 2라운드 준비, 뽑기 +3, 골드 20', api.state === 'prep' && api.round === 2 && api.draws === 3 && api.gold === 20);
      check('루비가 없으면 에픽 뽑기 단추가 꺼져 있다', api.rubies === 0 && document.querySelector('#btn-epic').disabled);
      key('a');
      check('A 키로 모두 뽑기', api.units.length === 8 && api.draws === 0);
      const table = [...document.querySelectorAll('.roster__unit')].reduce((sum, el) => sum + Number(el.querySelector('b').textContent), 0);
      check('가진 유닛 표의 숫자를 더하면 유닛 수와 같다', table === api.units.length);
      // 똑같은 유닛 3마리가 모일 때까지 라운드를 넘긴다.
      for (let i = 0; i < 10 && !api.mergeGroups.length; i += 1) { api.startRound(); api.finishRound(); api.drawAll(); }
      const groups = api.mergeGroups;
      const byId = (uid) => api.units.find((u) => u.uid === uid).id;
      check('똑같은 유닛 3마리 이상이 조합 묶음이 된다', groups.length > 0 && groups.every((g) => g.uids.length >= 3 && new Set(g.uids.map(byId)).size === 1));
      check('조합할 수 있는 유닛이 가진 유닛 표에 표시된다', document.querySelectorAll('.roster__unit[data-ready]').length === groups.length);
      click('#btn-merge');
      check('조합을 누르면 조합할 유닛을 고르는 상태가 된다', api.merging);
      const before = api.units.length;
      const order = ['일반', '레어', '에픽', '유니크', '레전드'];
      const target = api.units.find((u) => u.uid === groups[0].uids[0]);
      click('.cell[data-slot="' + target.slot + '"]');
      const made = [api.units.find((u) => u.slot === target.slot)];
      check('똑같은 3마리 가운데 하나를 누르면 그 자리에 다음 등급 1마리가 생긴다', api.units.length === before - 2 && !!made[0] && !groups[0].uids.includes(made[0].uid) && order.indexOf(made[0].grade) === order.indexOf(target.grade) + 1);
      api.closeMerge();
      const gold = api.gold;
      const fam = made[0].family;
      click('.up[data-family="' + fam + '"]');
      check('계열 강화는 골드 20을 쓰고 그 계열 공격을 올린다', api.gold === gold - 20 && api.upgrades[fam] === 1);
      api.select(null);
      const unit = api.units[0];
      const free = [...document.querySelectorAll('.cell')].find((el) => el.getAttribute('aria-label').includes('빈 자리'));
      click('.cell[data-slot="' + unit.slot + '"]');
      free.click();
      check('유닛을 누르고 빈 자리를 누르면 옮겨지고 선택이 풀린다', api.units.find((u) => u.uid === unit.uid).slot === Number(free.dataset.slot) && api.selected === null);
      api.select(null);
      const [ua, ub] = api.units;
      const sa = ua.slot;
      const sb = ub.slot;
      click('.cell[data-slot="' + sa + '"]');
      click('.cell[data-slot="' + sb + '"]');
      const after = (uid) => api.units.find((u) => u.uid === uid).slot;
      check('유닛을 누르고 다른 유닛을 누르면 둘의 자리가 바뀐다', after(ua.uid) === sb && after(ub.uid) === sa && api.selected === null);
      api.select(null);
      click('.cell[data-slot="' + api.units[0].slot + '"]');
      const chosen = api.selected;
      click('[data-key="move"]');
      click('[data-key="move"]');
      check('유닛 정보 안의 단추를 눌러도 선택은 남는다', chosen === api.units[0].uid && api.selected === chosen);
      click('#btn-speed-2');
      check('유닛을 고른 뒤 다른 단추를 누르면 선택이 풀린다', api.selected === null);
      click('#btn-speed-4');
      const pressed = (n) => document.querySelector('#btn-speed-' + n).getAttribute('aria-pressed');
      check('4배를 누르면 4배만 켜진다', pressed(4) === 'true' && pressed(2) === 'false' && pressed(1) === 'false');
      click('#btn-speed-1');
      click('.cell[data-slot="' + api.units[0].slot + '"]');
      click('.up[data-family="spirit"]');
      check('강화 단추를 눌러도 선택이 풀린다', api.selected === null);
      key('r');
      check('R 키로 라운드 시작', api.state === 'wave');
      api.finishRound();
      // 10라운드를 넘기면 루비를 얻고, 루비로 에픽 유닛을 뽑는다.
      api.auto(10, 'both');
      check('10라운드에 보스가 있다', api.round === 10 && !!api.boss && api.boss.lives === 3);
      const drawsBefore = api.draws;
      api.startRound();
      api.advance(3);
      check('보스 라운드에는 보스 1마리만 온다', api.enemies.length === 1 && api.enemies[0].boss && api.remaining === 1, '적 ' + api.enemies.length + '마리');
      api.finishRound();
      check('10라운드를 넘기면 루비 1개와 뽑기 5번', api.last.bossKilled === 1 && api.rubies === 1 && api.draws - drawsBefore === 5 && !document.querySelector('#btn-epic').disabled);
      const count = api.units.length;
      click('#btn-epic');
      const epic = api.units[api.units.length - 1];
      check('에픽 뽑기를 누르면 루비 1개로 에픽 유닛 1마리', api.units.length === count + 1 && epic.grade === '에픽' && api.rubies === 0 && document.querySelector('#btn-epic').disabled);
      api.auto(51, 'draw');
      check('목숨을 모두 잃으면 게임 오버', api.state === 'over' && api.lives === 0 && !document.querySelector('#screen-over').hidden);
      click('#btn-again');
      check('다시 시작하면 1라운드, 목숨 5, 유닛 없음', api.state === 'prep' && api.round === 1 && api.lives === 5 && api.units.length === 0 && api.draws === 5);
      return out;
    `);
    for (const line of acts) console.log(line);
    bad += acts.filter((line) => line.startsWith('확인')).length;
    // 메시지: iframe 으로 넣었을 때 바깥 창이 받는 것
    await b.size(1200, 800);
    await b.open('/tools/embed.html?game=seed%3D21');
    await sleep(500);
    const messages = await b.run(`
      const api = document.getElementById('game').contentWindow.randomUnitDefense;
      api.start(); api.drawAll(); api.startRound(); api.finishRound();
      api.auto(51, 'draw');
      document.getElementById('game').contentDocument.querySelector('#btn-again').click();
      await new Promise((r) => setTimeout(r, 200));
      return window.messages;
    `);
    console.log(`메시지: ${messages.join(' → ')}`);
    // 화면 밖으로 나가면 멈추고 다시 보이면 잇는지
    const pause = await b.run(`
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const api = document.getElementById('game').contentWindow.randomUnitDefense;
      const front = () => Math.max(0, ...api.enemies.map((e) => e.dist));
      api.drawAll(); api.startRound();
      await wait(1500);
      const moving = front();
      window.scrollTo(0, document.body.scrollHeight);
      await wait(500);
      const a = front();
      await wait(1000);
      const c = front();
      window.scrollTo(0, 0);
      await wait(1200);
      const d = front();
      return { moving, a, c, d };
    `);
    const pauseOk = pause.moving > 0 && pause.a === pause.c && pause.d > pause.c;
    if (!pauseOk) bad += 1;
    console.log(`${pauseOk ? '정상' : '확인'}  iframe 이 화면 밖으로 나가면 멈추고 다시 보이면 잇는다  (맨 앞 적의 위치 ${pause.a} → ${pause.c} → ${pause.d})`);
    const outside = b.requests.filter((u) => !u.startsWith(BASE) && !u.startsWith('data:') && !u.startsWith('about:'));
    console.log(`바깥으로 나간 요청: ${outside.length ? outside.join(', ') : '없음'}`);
    console.log(`콘솔 오류와 경고: ${b.errors.length ? b.errors.join(' | ') : '없음'}`);
    console.log(bad ? `확인할 곳 ${bad}군데` : '넘치거나 잘린 곳 없음');
    b.close();
  } else if (mode === 'sprites') {
    // 그림 모아 보기 화면을 찍는다. OUT 에 저장할 파일, Y 에 스크롤할 높이를 준다.
    const b = await launch(1000, Number(process.env.H ?? 1000), 1);
    await b.open('/tools/sprites.html');
    await b.run(`window.scrollTo(0, ${Number(process.env.Y ?? 0)})`);
    await sleep(150);
    writeFileSync(process.env.OUT ?? join(tmpdir(), 'sprites.png'), await b.shot());
  } else {
    console.log('사용: node tools/capture.mjs shots | gif | check | sprites');
  }
} finally {
  server.close();
}
process.exit(0);
