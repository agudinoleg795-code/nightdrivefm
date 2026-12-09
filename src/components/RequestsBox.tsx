import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import { FB_BASE, getNick, getSid, postChatMessage } from "../lib/chat";
import roomBg from "../../room.jpg";

const DJ_PASS = "Sk6208031994";
const TABLE_URL = "";

type ReqStatus = "pending" | "approved" | "rejected";
interface TrackReq {
  track: string; link?: string; note?: string; nick: string; sid: string;
  time: string; status: ReqStatus; verdict?: string;
}

const sBox: CSSProperties = { marginTop: 12, border: "1px solid rgba(255,42,133,.35)" };
const sRow: CSSProperties = { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" };
const sIn: CSSProperties = { background: "#0d0b1a", border: "1px solid rgba(0,229,255,.25)", borderRadius: 6, padding: "7px 8px", color: "#fff", fontSize: 12, width: "100%" };
const sBtn: CSSProperties = { background: "linear-gradient(90deg, #00e5ff 0%, #ff2a85 100%)", color: "#fff", border: "none", borderRadius: 6, padding: "6px 10px", fontWeight: 700, fontSize: 11, cursor: "pointer" };
const sBtnAlt: CSSProperties = { background: "#141126", color: "#ff2a85", border: "1px solid rgba(255,42,133,.5)", borderRadius: 6, padding: "6px 10px", fontWeight: 700, fontSize: 11, cursor: "pointer" };
const sMini: CSSProperties = { borderRadius: 4, padding: "3px 7px", fontSize: 10, fontWeight: 700, cursor: "pointer" };

export function RequestsBox() {
  const [items, setItems] = useState<[string, TrackReq][]>([]);
  const [track, setTrack] = useState("");
  const [link, setLink] = useState("");
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [tableOpen, setTableOpen] = useState(false);
  const [isDj, setIsDj] = useState(() => localStorage.getItem("nd_dj_auth") === "1");
  const [passOpen, setPassOpen] = useState(false);
  const [passInput, setPassInput] = useState("");

  const load = async () => {
    try {
      const r = await fetch(`${FB_BASE}/requests.json?orderBy=%22%24key%22&limitToLast=30&_=${Date.now()}`);
      if (!r.ok) return;
      const d = (await r.json()) as Record<string, TrackReq> | null;
      setItems(d && typeof d === "object" ? Object.entries(d).reverse() : []);
    } catch { /* noop */ }
  };

  useEffect(() => {
    void load();
    const t = setInterval(() => void load(), 8000);
    return () => clearInterval(t);
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const clean = track.trim();
    if (!clean || sending) return;
    setSending(true);
    const d = new Date();
    const time = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
    const payload: TrackReq = { track: clean, link: link.trim() || undefined, note: note.trim() || undefined, nick: getNick(), sid: getSid(), time, status: "pending" };
    try {
      await fetch(`${FB_BASE}/requests.json`, { method: "POST", body: JSON.stringify(payload) });
      await postChatMessage(`🎵 Заказ в эфир от ${payload.nick}: ${clean}`).catch(() => {});
      setTrack(""); setLink(""); setNote(""); setFormOpen(false);
      await load();
    } finally { setSending(false); }
  };

  const login = (e: FormEvent) => {
    e.preventDefault();
    if (passInput.trim() === DJ_PASS) { setIsDj(true); localStorage.setItem("nd_dj_auth", "1"); setPassOpen(false); setPassInput(""); }
  };

  const setStatus = async (id: string, status: ReqStatus) => {
    let verdict = "";
    if (status === "rejected") {
      const r = window.prompt("Причина отклонения:", "Не подходит по формату");
      if (r === null) return;
      verdict = r.trim();
    }
    await fetch(`${FB_BASE}/requests/${id}.json`, { method: "PATCH", body: JSON.stringify({ status, verdict }) });
    await load();
  };

  const del = async (id: string) => {
    if (!window.confirm("Удалить заявку?")) return;
    await fetch(`${FB_BASE}/requests/${id}.json`, { method: "DELETE" });
    await load();
  };

  return (
    <section className="panel" style={sBox}>
      <header className="panel-head" style={sRow}>
        <span><b className="panel-title">ЗАКАЗ ТРЕКОВ</b> · NIGHT DRIVE</span>
        <span style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {TABLE_URL && (
            <button
              type="button"
              style={sBtn}
              onClick={() => { setTableOpen((v) => !v); setFormOpen(false); }}
            >
              {tableOpen ? "СКРЫТЬ СТОЛ" : "🎵 ЗАКАЗАТЬ В ЭФИР"}
            </button>
          )}
          <button
            type="button"
            style={sBtn}
            onClick={() => { setFormOpen((v) => !v); setTableOpen(false); }}
          >
            {formOpen ? "ЗАКРЫТЬ" : "🎵 ЗАКАЗАТЬ В ЭФИР"}
          </button>
          {isDj ? (
            <button type="button" style={{ ...sMini, background: "#132a24", color: "#00ffa3", border: "1px solid #00ffa3" }} onClick={() => { setIsDj(false); localStorage.removeItem("nd_dj_auth"); }}>DJ ON</button>
          ) : (
            <button type="button" style={{ ...sMini, background: "#141126", color: "#aaa", border: "1px solid rgba(255,42,133,.3)" }} onClick={() => setPassOpen((v) => !v)}>🔒</button>
          )}
        </span>
      </header>

      {tableOpen && TABLE_URL && (
        <div style={{
          marginTop: 10,
          borderRadius: 8,
          overflow: "hidden",
          border: "1px solid rgba(255, 42, 133, 0.5)",
          background: "linear-gradient(rgba(6, 5, 13, 0.35), rgba(6, 5, 13, 0.45)), url(" + roomBg + ") center/cover no-repeat"
        }}>
          <iframe
            src={TABLE_URL}
            title="Стол заказов Night Drive FM"
            style={{ width: "100%", height: 450, border: "none", display: "block" }}
          />
        </div>
      )}

      {passOpen && !isDj && (
        <form onSubmit={login} style={{ ...sRow, marginTop: 8 }}>
          <input type="password" value={passInput} onChange={(e) => setPassInput(e.target.value)} placeholder="Код эфира..." style={sIn} />
          <button type="submit" style={sBtn}>ВХОД</button>
        </form>
      )}

      {formOpen && (
        <form onSubmit={submit} style={{ display: "grid", gap: 7, marginTop: 8 }}>
          <input required maxLength={90} value={track} onChange={(e) => setTrack(e.target.value)} placeholder="Исполнитель — Название трека *" style={sIn} />
          <input maxLength={180} value={link} onChange={(e) => setLink(e.target.value)} placeholder="Ссылка на трек (по желанию)" style={sIn} />
          <input maxLength={120} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Жанр или пожелание в эфир" style={sIn} />
          <button type="submit" disabled={sending} style={sBtn}>{sending ? "ОТПРАВКА..." : "ОТПРАВИТЬ В ЭФИР"}</button>
        </form>
      )}

      <ul style={{ listStyle: "none", padding: 0, margin: "10px 0 0", display: "grid", gap: 8, maxHeight: 250, overflowY: "auto" }}>
        {items.length === 0 && <li style={{ fontSize: 12, opacity: 0.65, textAlign: "center" }}>Пока тихо. Предложи первый трек в ночной эфир!</li>}
        {items.map(([id, m]) => {
          const st = m.status === "approved" ? ["В РОТАЦИИ", "#00ffa3"] : m.status === "rejected" ? ["ОТКЛОНЕНО", "#ff2a85"] : ["НА ПРОСЛУШКЕ", "#00e5ff"];
          return (
            <li key={id} style={{ padding: 8, background: "rgba(255,255,255,.03)", border: "1px solid rgba(255,42,133,.2)", borderRadius: 8, display: "grid", gap: 4 }}>
              <p style={{ ...sRow, margin: 0 }}><strong style={{ fontSize: 13, color: "#fff" }}>{m.track}</strong><span style={{ fontSize: 10, fontWeight: 700, color: st[1], whiteSpace: "nowrap" }}>{st[0]}</span></p>
              <small style={{ fontSize: 11, opacity: 0.7 }}>От: {m.nick} • {m.time}{m.note ? ` • ${m.note}` : ""}</small>
              {m.link && <a href={m.link.startsWith("http") ? m.link : `https://${m.link}`} target="_blank" rel="noreferrer" style={{ fontSize: 11, color: "#00e5ff" }}>Открыть трек ↗</a>}
              {m.status === "rejected" && m.verdict && <small style={{ fontSize: 11, color: "#ff8ec0" }}>Причина: {m.verdict}</small>}
              {isDj && (
                <div style={{ display: "flex", gap: 6, marginTop: 2 }}>
                  <button type="button" style={{ ...sMini, background: "#132a24", color: "#00ffa3", border: "1px solid #00ffa3" }} onClick={() => void setStatus(id, "approved")}>✓ В ЭФИР</button>
                  <button type="button" style={{ ...sMini, background: "#2a1220", color: "#ff2a85", border: "1px solid #ff2a85" }} onClick={() => void setStatus(id, "rejected")}>✕ ОТКЛОНИТЬ</button>
                  <button type="button" style={{ ...sMini, background: "#1c1c24", color: "#aaa", border: "1px solid #444" }} onClick={() => void del(id)}>УДАЛИТЬ</button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
                                }
         
