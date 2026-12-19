import { browser } from 'wxt/browser';

const API = 'https://yapp17-server.fly.dev';
const defaults = {
  textBlocked: 0,
  imageBlocked: 0,
  totalBlocked: 0,
  clientId: '',
  token: '',
  nickname: '',
  sentText: 0,
  sentImage: 0,
  pendingDelta: null as null | { key: string; text: number; image: number },
};

let queue: Promise<unknown> = Promise.resolve();

async function readState() {
  return { ...defaults, ...await browser.storage.local.get(defaults) };
}

async function api(path: string, init: RequestInit = {}, token = '') {
  const response = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = (body as { error?: { message?: string } }).error?.message;
    throw new Error(message || `HTTP ${response.status}`);
  }
  return body as Record<string, unknown>;
}

async function syncPoints() {
  while (true) {
    let s = await readState();
    if (!s.token) return;
    let pending = s.pendingDelta;
    if (!pending) {
      const text = Math.min(10000, Math.max(0, s.textBlocked - s.sentText));
      const image = Math.min(10000 - text, Math.max(0, s.imageBlocked - s.sentImage));
      if (text + image === 0) return;
      pending = { key: crypto.randomUUID(), text, image };
      await browser.storage.local.set({ pendingDelta: pending });
    }
    await api('/me/points', {
      method: 'POST',
      body: JSON.stringify({ text: pending.text, image: pending.image, idempotency_key: pending.key }),
    }, s.token);
    s = await readState();
    await browser.storage.local.set({
      sentText: s.sentText + pending.text,
      sentImage: s.sentImage + pending.image,
      pendingDelta: null,
    });
  }
}

async function addBlocks(text: number, image: number) {
  const s = await readState();
  const nextText = Math.min(100000000, s.textBlocked + text);
  const nextImage = Math.min(100000000, s.imageBlocked + image);
  await browser.storage.local.set({
    textBlocked: nextText,
    imageBlocked: nextImage,
    totalBlocked: Math.min(100000000, nextText + nextImage),
  });
  await syncPoints();
  return readState();
}

async function registerUser(nickname: string) {
  const clean = nickname.trim();
  if (!clean) throw new Error('닉네임을 입력해 주세요.');
  const s = await readState();
  const clientId = s.clientId || crypto.randomUUID();
  await browser.storage.local.set({ clientId, nickname: clean });
  const user = await api('/users/anonymous', {
    method: 'POST',
    body: JSON.stringify({ client_id: clientId, nickname: clean }),
  });
  await browser.storage.local.set({ token: user.token, nickname: user.nickname });
  await syncPoints();
  return user;
}

async function stats() {
  let s = await readState();
  let me: Record<string, unknown> | null = null;
  if (s.token) {
    try {
      await syncPoints();
      s = await readState();
      me = await api('/me', {}, s.token);
    } catch {
      // Keep local counters visible while offline and retry on the next request.
    }
  }
  return {
    totalBlocked: s.totalBlocked,
    textBlocked: s.textBlocked,
    imageBlocked: s.imageBlocked,
    nickname: me?.nickname || s.nickname,
    point: me?.point,
    rank: me?.rank,
    serverConnected: Boolean(me),
  };
}

function serialize<T>(action: () => Promise<T>): Promise<T> {
  const result = queue.catch(() => {}).then(action) as Promise<T>;
  queue = result.catch(() => {});
  return result;
}

export default defineBackground(() => {
  browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (sender.id !== browser.runtime.id) return false;
    if (message?.type === 'XMAS_ADD_BLOCKS') {
      const text = Number.isSafeInteger(message.text) ? message.text : 0;
      const image = Number.isSafeInteger(message.image) ? message.image : 0;
      if (text < 0 || image < 0 || text + image < 1 || text + image > 10000) {
        sendResponse({ ok: false });
        return false;
      }
      serialize(() => addBlocks(text, image)).then(
        (value) => sendResponse({ ok: true, ...value }),
        () => sendResponse({ ok: false }),
      );
      return true;
    }
    if (message?.type === 'XMAS_REGISTER_USER') {
      serialize(() => registerUser(String(message.nickname || ''))).then(
        (user) => sendResponse({ ok: true, nickname: user.nickname, point: user.point, rank: user.rank }),
        (error: Error) => sendResponse({ ok: false, error: error.message }),
      );
      return true;
    }
    if (message?.type === 'XMAS_READ_STATS') {
      serialize(stats).then(sendResponse, () => sendResponse({ error: true }));
      return true;
    }
    return false;
  });
});
