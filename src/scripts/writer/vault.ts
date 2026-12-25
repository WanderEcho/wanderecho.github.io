import { openDB } from 'idb';

const store = 'sealed';
const utf8 = new TextEncoder();
let connection: ReturnType<typeof openDB> | undefined;
const db = () =>
  connection ??= openDB('dusk-journal-private', 1, {
    upgrade(database) {
      database.createObjectStore(store);
    },
  });

interface Box {
  iv: Uint8Array<ArrayBuffer>;
  ciphertext: ArrayBuffer;
}
interface Credentials extends Box {
  salt: Uint8Array<ArrayBuffer>;
}

async function derive(password: string, salt: Uint8Array<ArrayBuffer>) {
  const material = await crypto.subtle.importKey('raw', utf8.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 600000, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

async function seal(key: CryptoKey, name: string, value: unknown) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: utf8.encode(name) },
    key,
    utf8.encode(JSON.stringify(value)),
  );
  return { iv, ciphertext };
}

async function read<T>(key: CryptoKey, name: string, box: Box): Promise<T> {
  const bytes = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: box.iv, additionalData: utf8.encode(name) },
    key,
    box.ciphertext,
  );
  return JSON.parse(new TextDecoder().decode(bytes));
}

export async function configured() {
  return !!(await (await db()).getKey(store, 'account'));
}

export async function setup(password: string, token: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await derive(password, salt);
  const account = { salt, ...(await seal(key, 'account', token)) };
  await (await db()).add(store, account, 'account');
  return { key, token };
}

export async function unlock(password: string) {
  const account: Credentials = await (await db()).get(store, 'account');
  if (!account) throw Error('此浏览器尚未配置，请刷新页面。');
  const key = await derive(password, account.salt);
  try {
    return { key, token: await read<string>(key, 'account', account) };
  } catch {
    throw Error('密码不正确或本机数据损坏。请重试。');
  }
}

export async function replaceToken(password: string, token: string) {
  const { key } = await unlock(password);
  const database = await db();
  const account: Credentials = await database.get(store, 'account');
  await database.put(store, { salt: account.salt, ...(await seal(key, 'account', token)) }, 'account');
}

export async function resetDevice() {
  await (await db()).clear(store);
}

export async function drafts<T>(key: CryptoKey): Promise<Map<string, T>> {
  const database = await db();
  const names = await database.getAllKeys(store, IDBKeyRange.bound('draft:', 'draft:\uffff'));
  const notes = new Map<string, T>();
  for (const name of names) {
    const box = await database.get(store, name);
    if (box) notes.set(String(name).slice(6), await read<T>(key, String(name), box));
  }
  return notes;
}

export async function save(key: CryptoKey, slug: string, value: unknown) {
  const name = 'draft:' + slug;
  const box = await seal(key, name, value);
  await (await db()).put(store, box, name);
}

export async function discard(slug: string) {
  await (await db()).delete(store, 'draft:' + slug);
}
