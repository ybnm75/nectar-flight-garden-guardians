import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = path.resolve(import.meta.dirname, '..');
const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const fps = 20;

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function waitForPage(port) {
  for (let i = 0; i < 80; i++) {
    try {
      const pages = await fetch(`http://127.0.0.1:${port}/json/list`).then(r => r.json());
      const page = pages.find(item => item.type === 'page');
      if (page) return page;
    } catch {}
    await sleep(150);
  }
  throw new Error(`Edge DevTools did not open on port ${port}.`);
}

function connect(url) {
  const socket = new WebSocket(url);
  const pending = new Map();
  const listeners = new Map();
  let id = 0;
  socket.onmessage = event => {
    const message = JSON.parse(event.data);
    if (!message.id) {
      const listener = listeners.get(message.method);
      if (listener) listener(message.params);
      return;
    }
    if (!pending.has(message.id)) return;
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result);
  };
  const ready = new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = () => reject(new Error('Could not connect to Edge DevTools.'));
  });
  return {
    ready,
    send(method, params = {}) {
      const callId = ++id;
      return new Promise((resolve, reject) => {
        pending.set(callId, { resolve, reject });
        socket.send(JSON.stringify({ id: callId, method, params }));
      });
    },
    on(method, listener) { listeners.set(method, listener); },
    close() { socket.close(); }
  };
}

async function key(cdp, code, down) {
  const keyName = code.startsWith('Key') ? code.slice(3).toLowerCase() : code;
  const keyCodes = { KeyW: 87, KeyA: 65, KeyD: 68, KeyE: 69, Space: 32, ShiftLeft: 16, ArrowRight: 39, ArrowLeft: 37 };
  await cdp.send('Input.dispatchKeyEvent', {
    type: down ? 'keyDown' : 'keyUp',
    code,
    key: code === 'Space' ? ' ' : keyName,
    windowsVirtualKeyCode: keyCodes[code] || 0,
    nativeVirtualKeyCode: keyCodes[code] || 0
  });
}

async function tap(cdp, code) {
  await key(cdp, code, true);
  await key(cdp, code, false);
}

async function capture(mode, seconds, port) {
  const profile = path.join(root, 'social', `.capture-edge-${mode}-${process.pid}`);
  const output = path.join(root, 'social', 'captures-live', mode);
  await mkdir(profile, { recursive: true });
  await mkdir(output, { recursive: true });
  const query = mode === 'flight' ? 'smoke=1' : `${mode}=1`;
  const gameUrl = `${pathToFileURL(path.join(root, 'web', 'index.html')).href}?${query}`;
  const browser = spawn(edge, [
    '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
    '--window-size=1280,720', '--force-device-scale-factor=1', '--no-first-run',
    '--disable-extensions', '--disable-background-networking', '--hide-scrollbars',
    '--autoplay-policy=no-user-gesture-required', gameUrl
  ], { windowsHide: true, stdio: 'ignore' });

  let cdp;
  try {
    const page = await waitForPage(port);
    cdp = connect(page.webSocketDebuggerUrl);
    await cdp.ready;
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url: gameUrl });
    for (let i = 0; i < 60; i++) {
      const state = await cdp.send('Runtime.evaluate', { expression: "document.readyState === 'complete' && !!document.querySelector('#game canvas')" });
      if (state.result?.value) break;
      await sleep(100);
    }
    await sleep(1200);

    if (mode === 'flight') {
      await key(cdp, 'KeyW', true); await key(cdp, 'ShiftLeft', true);
    } else if (mode === 'boss') {
      await key(cdp, 'ArrowRight', true);
    } else {
      await key(cdp, 'KeyW', true); await key(cdp, 'ShiftLeft', true);
    }

    const writes = [];
    let frames = 0;
    cdp.on('Page.screencastFrame', frame => {
      frames++;
      const filename = `live-${String(frames).padStart(5, '0')}.jpg`;
      writes.push(writeFile(path.join(output, filename), Buffer.from(frame.data, 'base64')));
      cdp.send('Page.screencastFrameAck', { sessionId: frame.sessionId }).catch(() => {});
    });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: 1280, maxHeight: 720, everyNthFrame: 1 });

    const actions = mode === 'flight' ? [
      [1400, () => key(cdp, 'KeyD', true)],
      [1950, () => key(cdp, 'KeyD', false)]
    ] : mode === 'boss' ? [
      [900, () => key(cdp, 'ArrowRight', false)],
      [1500, () => tap(cdp, 'KeyE')], [2800, () => tap(cdp, 'KeyE')], [4100, () => tap(cdp, 'KeyE')], [5300, () => tap(cdp, 'KeyE')],
      [2100, () => key(cdp, 'KeyD', true)],
      [3300, async () => { await key(cdp, 'KeyD', false); await key(cdp, 'KeyA', true); }],
      [4900, () => key(cdp, 'KeyA', false)]
    ] : [
      [1500, () => key(cdp, 'KeyA', true)], [2400, () => key(cdp, 'KeyA', false)],
      [3200, () => key(cdp, 'KeyD', true)], [4400, () => key(cdp, 'KeyD', false)]
    ];
    for (const [delay, action] of actions) setTimeout(() => action().catch(() => {}), delay);
    await sleep(seconds * 1000);
    await cdp.send('Page.stopScreencast');
    await Promise.all(writes);
    await writeFile(path.join(output, 'capture.json'), JSON.stringify({ mode, seconds, frames, fps: frames / seconds }, null, 2));
    await cdp.send('Browser.close');
    cdp.close();
    console.log(`${mode}: ${frames} live frames captured in ${seconds}s (${(frames / seconds).toFixed(1)} fps)`);
  } finally {
    if (cdp) cdp.close();
    if (!browser.killed) browser.kill();
  }
}

const requested = process.argv[2];
const modes = requested ? [requested] : ['flight', 'boss', 'storm'];
const basePort = 9600 + (process.pid % 500);
for (let i = 0; i < modes.length; i++) await capture(modes[i], 6, basePort + i);
