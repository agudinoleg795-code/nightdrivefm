// Чат и онлайн-присутствие через Firebase Realtime Database (REST)
export const FB_BASE = "https://bunker36-5909b-default-rtdb.firebaseio.com/nightdrive";

export interface ReplyTo {
  nick: string;
  text: string;
}

export interface ChatMsg {
  nick: string;
  sid?: string;
  text: string;
  time: string;
  replyTo?: ReplyTo;
}

export function getSid(): string {
  let s = localStorage.getItem("b36_sid");
  if (!s) {
    s = "u_" + Math.random().toString(36).slice(2, 10);
    localStorage.setItem("b36_sid", s);
  }
  return s;
}

export function getNick(): string {
  let n = localStorage.getItem("b36_nick");
  if (!n) {
    n = "Сталкер-" + Math.floor(100 + Math.random() * 900);
    localStorage.setItem("b36_nick", n);
  }
  return n;
}

export function saveNick(n: string): void {
  localStorage.setItem("b36_nick", n);
}

function timeNow(): string {
  const d = new Date();
  return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}

export async function fetchChat(): Promise<[string, ChatMsg][]> {
  const res = await fetch(`${FB_BASE}/chat.json?orderBy=%22%24key%22&limitToLast=60&_=${Date.now()}`);
  if (!res.ok) throw new Error(`chat ${res.status}`);
  const data = (await res.json()) as Record<string, ChatMsg> | null;
  return data && typeof data === "object" ? Object.entries(data) : [];
}

export async function postChatMessage(text: string, replyTo?: ReplyTo): Promise<void> {
  const payload: ChatMsg = { nick: getNick(), sid: getSid(), text, time: timeNow() };
  if (replyTo) payload.replyTo = replyTo;
  const res = await fetch(`${FB_BASE}/chat.json`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`post ${res.status}`);
}

export async function pingPresence(sid: string): Promise<void> {
  await fetch(`${FB_BASE}/presence/${sid}.json`, {
    method: "PUT",
    body: JSON.stringify(Date.now()),
  });
}

export async function fetchPresenceCount(): Promise<number> {
  const res = await fetch(`${FB_BASE}/presence.json?_=${Date.now()}`);
  if (!res.ok) throw new Error(`presence ${res.status}`);
  const data = (await res.json()) as Record<string, number> | null;
  if (!data || typeof data !== "object") return 1;
  const now = Date.now();
  const active = Object.values(data).filter((ts) => now - Number(ts) < 90000).length;
  return Math.max(1, active);
}

export async function dropPresence(sid: string): Promise<void> {
  try {
    await fetch(`${FB_BASE}/presence/${sid}.json`, { method: "DELETE", keepalive: true });
  } catch {
    /* noop */
  }
}
