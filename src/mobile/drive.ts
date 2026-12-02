// Google Drive for the phone quick add, with the narrowest Drive permission
// (drive.file): the page can only see the folder the person picks and the
// files it creates itself. Nothing else in their Drive is visible to it.
import { PHONE_DIR, SNAPSHOT_FILE, entryFileName, type PhoneItem } from "../lib/phone";

const SCOPE = "https://www.googleapis.com/auth/drive.file";
const FOLDER = "application/vnd.google-apps.folder";
const API = "https://www.googleapis.com/drive/v3";
const UPLOAD = "https://www.googleapis.com/upload/drive/v3";

// The published page's Google project. These are public by design (they're in
// the page anyway); Google only accepts them from the addresses allowed in the
// Cloud console. A fork can set its own with the VITE_GOOGLE_* variables.
const DEFAULTS = {
  clientId: "908053517750-9lpol16j24af9ja9sdec6an7gnf35u4j.apps.googleusercontent.com",
  apiKey: "AIzaSyA6YPrBMo8WfqOVVtNz_8Qfqxdtrlz-WbA",
  appId: "908053517750", // Cloud project number, for the folder picker
};
export const config = {
  clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || DEFAULTS.clientId,
  apiKey: import.meta.env.VITE_GOOGLE_API_KEY || DEFAULTS.apiKey,
  appId: import.meta.env.VITE_GOOGLE_APP_ID || DEFAULTS.appId,
};
export const configured = () => !!(config.clientId && config.apiKey && config.appId);

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window { google?: any; gapi?: any }
}

function loadScript(src: string): Promise<void> {
  return new Promise((ok, fail) => {
    if (document.querySelector(`script[src="${src}"]`)) return ok();
    const s = document.createElement("script");
    s.src = src;
    s.async = true;
    s.onload = () => ok();
    s.onerror = () => fail(new Error(`Couldn't load ${src}. Check your connection.`));
    document.head.appendChild(s);
  });
}

// ---------- Sign-in ----------

const TOKEN_KEY = "mp-phone:token";
interface Token { access: string; expires: number }

export function savedToken(): string | null {
  try {
    const t = JSON.parse(sessionStorage.getItem(TOKEN_KEY) ?? "null") as Token | null;
    return t && t.expires > Date.now() + 60_000 ? t.access : null;
  } catch {
    return null;
  }
}

let tokenClient: any = null;

/** Ask Google for an access token. `silent` skips the account chooser when Google can. */
export async function signIn(silent = false): Promise<string> {
  await loadScript("https://accounts.google.com/gsi/client");
  return new Promise((ok, fail) => {
    const callback = (r: any) => {
      if (r.error || !r.access_token) return fail(new Error(r.error_description || r.error || "Sign-in was cancelled"));
      sessionStorage.setItem(TOKEN_KEY, JSON.stringify({ access: r.access_token, expires: Date.now() + Number(r.expires_in || 3600) * 1000 }));
      ok(r.access_token);
    };
    tokenClient ??= window.google.accounts.oauth2.initTokenClient({ client_id: config.clientId, scope: SCOPE, callback });
    tokenClient.callback = callback;
    tokenClient.error_callback = (e: any) => fail(new Error(e?.message || e?.type || "Sign-in was cancelled"));
    tokenClient.requestAccessToken({ prompt: silent ? "" : "select_account" });
  });
}

export function signOut() {
  const t = savedToken();
  sessionStorage.removeItem(TOKEN_KEY);
  if (t) window.google?.accounts?.oauth2?.revoke?.(t, () => undefined);
}

// ---------- Folder picker ----------

export interface PickedFolder { id: string; name: string }

export async function pickFolder(token: string): Promise<PickedFolder | null> {
  await loadScript("https://apis.google.com/js/api.js");
  await new Promise<void>((ok) => window.gapi.load("picker", () => ok()));
  const g = window.google;
  return new Promise((ok) => {
    const view = new g.picker.DocsView(g.picker.ViewId.FOLDERS).setSelectFolderEnabled(true).setIncludeFolders(true).setMimeTypes(FOLDER);
    const picker = new g.picker.PickerBuilder()
      .setTitle("Choose your Many Produce folder")
      .addView(view)
      .setOAuthToken(token)
      .setDeveloperKey(config.apiKey)
      .setAppId(config.appId)
      .setCallback((d: any) => {
        if (d.action === g.picker.Action.PICKED) ok({ id: d.docs[0].id, name: d.docs[0].name });
        else if (d.action === g.picker.Action.CANCEL) ok(null);
      })
      .build();
    picker.setVisible(true);
  });
}

// ---------- Files ----------

export class AuthError extends Error {}

async function call(token: string, url: string, init: RequestInit = {}): Promise<Response> {
  const r = await fetch(url, { ...init, headers: { ...(init.headers ?? {}), Authorization: `Bearer ${token}` } });
  if (r.status === 401) throw new AuthError("Signed out");
  if (!r.ok) throw new Error(`Google Drive said ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r;
}

const q = (s: string) => s.replace(/\\/g, "\\\\").replace(/'/g, "\\'");

async function findOne(token: string, parent: string, name: string, folder: boolean): Promise<string | null> {
  const query = `'${q(parent)}' in parents and name = '${q(name)}' and trashed = false and mimeType ${folder ? "=" : "!="} '${FOLDER}'`;
  const r = await call(token, `${API}/files?q=${encodeURIComponent(query)}&fields=files(id)&pageSize=1&spaces=drive`);
  return ((await r.json()).files?.[0]?.id as string) ?? null;
}

async function create(token: string, meta: Record<string, unknown>, body?: string): Promise<string> {
  if (body === undefined) {
    const r = await call(token, `${API}/files?fields=id`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(meta) });
    return (await r.json()).id;
  }
  const boundary = `mp${Math.random().toString(36).slice(2)}`;
  const multipart = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${boundary}--`;
  const r = await call(token, `${UPLOAD}/files?uploadType=multipart&fields=id`, { method: "POST", headers: { "Content-Type": `multipart/related; boundary=${boundary}` }, body: multipart });
  return (await r.json()).id;
}

export interface PhoneFolder { phoneId: string; snapshotId: string }

/** Find (or make) `phone/` and `phone/snapshot.json` inside the vault folder. */
export async function openPhoneFolder(token: string, vaultId: string): Promise<PhoneFolder> {
  const phoneId = (await findOne(token, vaultId, PHONE_DIR, true)) ?? (await create(token, { name: PHONE_DIR, mimeType: FOLDER, parents: [vaultId] }));
  const snapshotId = (await findOne(token, phoneId, SNAPSHOT_FILE, false)) ?? (await create(token, { name: SNAPSHOT_FILE, mimeType: "application/json", parents: [phoneId] }, "{}"));
  return { phoneId, snapshotId };
}

export async function readFile(token: string, id: string): Promise<string> {
  return (await call(token, `${API}/files/${encodeURIComponent(id)}?alt=media`)).text();
}

export async function sendItem(token: string, phoneId: string, item: PhoneItem): Promise<void> {
  // A retried send can't double up: the file name is the item's id.
  if (await findOne(token, phoneId, entryFileName(item.id), false)) return;
  await create(token, { name: entryFileName(item.id), mimeType: "application/json", parents: [phoneId] }, JSON.stringify(item));
}
