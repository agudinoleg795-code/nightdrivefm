// Потоки и статус радиостанции NIGHT DRIVE FM (myradio24)
export const STREAM_128 = "https://myradio24.org";
export const STREAM_32 = "https://myradio24.org";
export const STATUS_URL = "https://myradio24.com";
export const VK_URL = "https://vk.com";

export type Quality = 128 | 32;

export interface StatusSong {
  time?: string;
  song?: string;
  img?: string;
  songid?: string;
}

export interface RadioStatus {
  online?: number | string;
  kbps?: number;
  djname?: string;
  song?: string;
  artist?: string;
  songtitle?: string;
  title?: string;
  listeners?: number | string;
  streams?: { mount?: string; kbps?: number | string; url?: string; format?: string }[];
  nextsongs?: StatusSong[];
  songs?: StatusSong[];
}

export async function fetchStatus(): Promise<RadioStatus> {
  const res = await fetch(`${STATUS_URL}?_=${Date.now()}`);
  if (!res.ok) throw new Error(`status ${res.status}`);
  return (await res.json()) as RadioStatus;
}

/** URL потока выбранного качества (берём из status.json, если есть, иначе константы) */
export function streamUrl(q: Quality, status?: RadioStatus | null): string {
  const fromStatus = status?.streams?.find((s) => Number(s.kbps) === q)?.url;
  if (fromStatus) return fromStatus;
  return q === 128 ? STREAM_128 : STREAM_32;
}

/** Разбор "Исполнитель - Название" из полей статуса */
export function parseTrack(s: RadioStatus): { title: string; artist: string } {
  let artist = (s.artist || "").trim();
  let title = (s.songtitle || "").trim();
  if ((!artist || !title) && s.song && s.song.includes(" - ")) {
    const i = s.song.indexOf(" - ");
    if (!artist) artist = s.song.slice(0, i).trim();
    if (!title) title = s.song.slice(i + 3).trim();
  }
  if (!title) title = (s.song || "").trim() || "NIGHT DRIVE FM";
  return { title, artist: artist || "Ночной эфир · Synthwave 24/7" };
}

export function isOnAir(status: RadioStatus | null): boolean {
  return status ? Number(status.online) === 1 : true;
}
