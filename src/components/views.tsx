import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { useRadio } from "../store";
import type { useChat } from "../hooks/useChat";
import { isOnAir, streamUrl, VK_URL } from "../lib/radio";
import type { ReplyTo } from "../lib/chat";
import { cn } from "../utils/cn";
import { IMAGES } from "../assets/images";
import { ArrowUpRightIcon, CheckIcon, CopyIcon, RadioIcon, SendIcon, SignalIcon } from "./icons";

const EMOJIS = [
  "🤘", "🔥", "💀", "🎸", "☢️", "😈", "🍺",
  "😎", "👍", "💥", "⚡", "😂", "🤯", "🤝",
  "🫡", "🥃", "☠️", "🎧", "👊", "🤟", "😤",
  "🤠", "🧨", "🍻", "🙃", "🦇", "👁️", "🕸️",
];

const AVATAR_COLORS = ["#ff8a3d", "#ffc95c", "#c9f45a", "#7fd4c1", "#8fb7ff", "#d99bff", "#ff8fa3"];

function avatarStyle(name: string): CSSProperties {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) % 997;
  const color = AVATAR_COLORS[hash % AVATAR_COLORS.length];
  return { color, background: `${color}1f`, borderColor: `${color}55` };
}

function listenersWord(n: number): string {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return "СЛУШАТЕЛЬ";
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return "СЛУШАТЕЛЯ";
  return "СЛУШАТЕЛЕЙ";
}

/* ==================== ЭФИР ==================== */
export function EtherView() {
  const {
    tab,
    status,
    track,
    nextSong,
    history,
    quality,
    setQuality,
    quality32Available,
    recheck32,
    playing,
    connecting,
  } = useRadio();

  return (
    <section className={cn("view", tab === "ether" && "active")}>
      <div className="view-head">
        <div>
          <div className="eyebrow">ОНЛАЙН-ТРАНСЛЯЦИЯ</div>
          <h1 className="view-title">
            ЭФИР<span>.</span>
          </h1>
        </div>
        <span className="live-chip">
          <span className="live-dot" />
          LIVE
        </span>
      </div>

      <div className="now-card">
        <img className="now-cover" src={IMAGES.cover} alt="" draggable={false} />
        <div className="now-info">
          <div className="kicker">СЕЙЧАС ИГРАЕТ</div>
          <div className="now-title">{track.title}</div>
          <div className="now-artist">{track.artist}</div>
        </div>
        <div className="now-side">
          <span className="onair-badge">{connecting ? "CONN" : playing ? "PLAY" : "PAUSE"}</span>
          <div className={cn("eq", (playing || connecting) && "on")}>
            <span />
            <span />
            <span />
            <span />
            <span />
          </div>
        </div>
      </div>

      <div className="next-card">
        <span className="next-index">01</span>
        <div className="next-body">
          <div className="kicker">СЛЕДУЮЩИЙ ТРЕК</div>
          <div className="now-title">{nextSong}</div>
        </div>
        <span className="next-ico">
          <SignalIcon />
        </span>
      </div>

      <div className="panel">
        <div className="panel-head">
          <span className="panel-title">СИГНАЛ / БИТРЕЙТ</span>
          <span className="panel-note">{quality === 128 ? "ВЫСОКИЙ" : "ЭКОНОМНЫЙ"} РЕЖИМ</span>
        </div>
        <div className="channel-grid">
          <button className={cn("channel", quality === 128 && "active")} onClick={() => setQuality(128)}>
            <b>128</b>
            <span>KBPS · ОСНОВНОЙ</span>
          </button>
          <button
            className={cn("channel", quality === 32 && "active", quality32Available === false && "offline")}
            onClick={() => setQuality(32)}
          >
            <b>32</b>
            <span>{quality32Available === false ? "KBPS · НЕДОСТУПЕН" : "KBPS · РЕЗЕРВ"}</span>
          </button>
        </div>
        <div className="tags">
          <span className="tag">ROCK</span>
          <span className="tag">METAL</span>
          <span className="tag">PUNK</span>
          <span className="tag">GRUNGE</span>
          <span className="tag">UNDERGROUND</span>
        </div>
        {quality32Available === false && (
          <div className="panel-foot">
            Резервный поток 32 kbps отключён на стороне станции.
            <button onClick={recheck32}>ПРОВЕРИТЬ СНОВА</button>
          </div>
        )}
      </div>

      <div className="log">
        <div className="log-head">
          <span>ЖУРНАЛ ЭФИРА</span>
          <span>{history.length > 0 ? `${history.length} ЗАПИСЕЙ` : "—"}</span>
        </div>
        {history.length === 0 && (
          <div className="log-row">
            <span className="log-time">--:--</span>
            <span className="log-song">Загрузка истории эфира…</span>
          </div>
        )}
        {history.map((h, i) => (
          <div className="log-row" key={`${h.time}-${i}`}>
            <span className="log-time">{h.time || "--:--"}</span>
            <span className="log-song">{h.song}</span>
          </div>
        ))}
      </div>

      <div className="stream-note">
        ИСТОЧНИК: ОНЛАЙН-ПОТОК · {(status?.djname || "AUTO-DJ").toUpperCase()} · 24/7
      </div>
    </section>
  );
}

/* ==================== РАЦИЯ ==================== */
export function ChatView({
  chat,
  nick,
  onChangeNick,
  online,
}: {
  chat: ReturnType<typeof useChat>;
  nick: string;
  onChangeNick: () => void;
  online: number;
}) {
  const { tab } = useRadio();
  const [text, setText] = useState("");
  const [reply, setReply] = useState<ReplyTo | null>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [sendError, setSendError] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(true);

  useEffect(() => {
    const box = boxRef.current;
    if (box && (stickRef.current || tab === "chat")) box.scrollTop = box.scrollHeight;
  }, [chat.messages, tab]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    setText("");
    setReply(null);
    setEmojiOpen(false);
    setSendError(false);
    try {
      await chat.send(t, reply ?? undefined);
    } catch {
      setSendError(true);
    }
  };

  return (
    <section className={cn("view chat-view", tab === "chat" && "active")}>
      <div className="chat-top">
        <div>
          <div className="chat-title">
            РАЦИЯ<span>.</span>
          </div>
          <div className="chat-sub">ОТКРЫТЫЙ КАНАЛ СВЯЗИ</div>
        </div>
        <span className="chat-online">
          <span className="live-dot" />
          {online} В СЕТИ
        </span>
      </div>

      <div className="nick-card">
        <div className="avatar" style={avatarStyle(nick)}>
          {nick.slice(0, 1).toUpperCase()}
        </div>
        <div className="nick-info">
          <div className="lbl">ТВОЙ ПОЗЫВНОЙ</div>
          <div className="nick">{nick}</div>
        </div>
        <button className="change-btn" onClick={onChangeNick}>
          СМЕНИТЬ
        </button>
      </div>

      <div
        className="chat-stream"
        ref={boxRef}
        onScroll={() => {
          const b = boxRef.current;
          if (b) stickRef.current = b.scrollHeight - b.scrollTop - b.clientHeight < 60;
        }}
      >
        {chat.messages.length === 0 && (
          <div className="chat-empty">
            <div className="ce-ico">
              <RadioIcon />
            </div>
            <b>Тишина в эфире</b>
            <span>
              Стань первым, кто выйдет на связь.
              <br />
              Канал открыт 24/7.
            </span>
          </div>
        )}

        {chat.messages.map(([id, m]) => {
          const mine = m.sid === chat.sid;
          const author = m.nick || "Сталкер";
          return (
            <div key={id} className={cn("msg-wrap", mine && "mine")}>
              <span className="avatar" style={avatarStyle(author)}>
                {author.slice(0, 1).toUpperCase()}
              </span>
              <div className="msg">
                <div className="msg-head">
                  <span className="msg-author">{author}</span>
                  <span className="msg-time">{m.time}</span>
                </div>
                {m.replyTo && (
                  <div className="msg-quote">
                    <b>{m.replyTo.nick}:</b> {m.replyTo.text}
                  </div>
                )}
                <div className="msg-text">{m.text}</div>
                <button
                  className="msg-reply"
                  onClick={() => setReply({ nick: author, text: (m.text || "").slice(0, 60) })}
                >
                  ↳ ОТВЕТИТЬ
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {sendError && <div className="chat-error">НЕ УДАЛОСЬ ОТПРАВИТЬ — ПРОВЕРЬ СВЯЗЬ И ПОПРОБУЙ СНОВА</div>}

      <div className={cn("reply-bar", reply && "visible")}>
        <span>{reply ? `ОТВЕТ ДЛЯ ${reply.nick}: ${reply.text}` : ""}</span>
        <button type="button" onClick={() => setReply(null)} aria-label="Отменить ответ">
          ✕
        </button>
      </div>

      <form className="chat-form" onSubmit={send}>
        <div className={cn("emoji-panel", emojiOpen && "open")}>
          {EMOJIS.map((e) => (
            <button type="button" key={e} className="emoji-item" onClick={() => setText((t) => t + e)}>
              {e}
            </button>
          ))}
        </div>
        <button type="button" className="emoji-btn" onClick={() => setEmojiOpen((o) => !o)} aria-label="Смайлы">
          🙂
        </button>
        <input
          className="chat-input"
          value={text}
          maxLength={240}
          placeholder="Сообщение в эфир…"
          autoComplete="off"
          onChange={(e) => setText(e.target.value)}
        />
        <button type="submit" className="send-btn" aria-label="Отправить">
          <SendIcon />
        </button>
      </form>
    </section>
  );
}

/* ==================== О РАДИО ==================== */
export function BunkerView({ online }: { online: number }) {
  const { tab, status, quality, quality32Available } = useRadio();
  const [copied, setCopied] = useState(false);
  const onAir = isOnAir(status);
  const url = streamUrl(quality, status);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
      } catch {
        /* noop */
      }
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section className={cn("view", tab === "bunker" && "active")}>
      <div className="view-head">
        <div>
          <div className="eyebrow">ИНФОРМАЦИЯ</div>
          <h1 className="view-title">
            О РАДИО<span>.</span>
          </h1>
        </div>
        <span className={cn("live-chip", !onAir && "offline")}>
          <span className={cn("live-dot", !onAir && "off")} />
          {onAir ? "LIVE" : "OFFLINE"}
        </span>
      </div>

      <div className="poster">
        <img className="poster-img" src={IMAGES.room} alt="Night Drive FM" draggable={false} />
        <div className="poster-overlay" />
        <div className="poster-top">
          <span className="stamp">FM · 24/7</span>
          <div className="poster-emblem">ND</div>
        </div>
        <div className="poster-bottom">
          <div className="poster-kicker">ОНЛАЙН-ВЕЩАНИЕ • НОЧНОЙ ГОРОД</div>
          <div className="poster-title">
            NIGHT <span>DRIVE</span>
          </div>
          <div className="poster-sub">СИНТВЕЙВ И ЭЛЕКТРОНИКА • 24/7</div>
        </div>
      </div>

      <p className="about">
        Атмосферное онлайн-радио для ночных поездок и работы. <b>Круглосуточный эфир без рекламы</b>: синтвейв,
        ретровейв, чиллаут и живой чат слушателей.
      </p>

      <div className="stats">
        <div className="stat">
          <div className="stat-label">Поток</div>
          <div className="stat-value">{quality} KBPS MP3</div>
        </div>
        <div className="stat">
          <div className="stat-label">Ведущий</div>
          <div className="stat-value">{(status?.djname || "AUTO-DJ").toUpperCase()}</div>
        </div>
        <div className="stat">
          <div className="stat-label">В эфире</div>
          <div className="stat-value">
            {online} {listenersWord(online)}
          </div>
        </div>
        <div className="stat">
          <div className="stat-label">Статус потока</div>
          <div className={cn("stat-value", onAir ? "green" : "red")}>{onAir ? "АКТИВЕН" : "ОФФЛАЙН"}</div>
        </div>
      </div>

      <div className="spec">
        <div className="spec-row">
          <span className="spec-label">ИСТОЧНИК</span>
          <span className="spec-value">ОНЛАЙН-ПОТОК</span>
        </div>
        <div className="spec-row">
          <span className="spec-label">КАЧЕСТВО</span>
          <span className="spec-value">128 / 32 KBPS</span>
        </div>
        <div className="spec-row">
          <span className="spec-label">РЕЗЕРВ 32 KBPS</span>
          <span
            className={cn(
              "spec-value",
              quality32Available === false ? "off" : quality32Available === true ? "on" : "",
            )}
          >
            {quality32Available === false ? "НЕДОСТУПЕН" : quality32Available === true ? "ДОСТУПЕН" : "ПРОВЕРКА"}
          </span>
        </div>
        <div className="spec-row">
          <span className="spec-label">КОДЕК</span>
          <span className="spec-value">MP3 • STEREO</span>
        </div>
        <div className="spec-row">
          <span className="spec-label">РЕЖИМ</span>
          <span className="spec-value">24/7 • AUTO-DJ</span>
        </div>
      </div>

      <div className="section-label">СВЯЗЬ</div>
      <a href={VK_URL} target="_blank" rel="noopener noreferrer" className="vk-link">
        <span className="vk-mark">VK</span>
        <span className="vk-info">
          <span className="vk-title">Официальное сообщество ВКонтакте</span>
          <span className="vk-sub">ТРЕКИ • ПОДБОРКИ • ЭФИР</span>
        </span>
        <ArrowUpRightIcon />
      </a>

      <button className={cn("copy-btn", copied && "done")} onClick={copy}>
        {copied ? <CheckIcon /> : <CopyIcon />}
        {copied ? "Скопировано" : "Скопировать ссылку на поток"}
      </button>
      <div className="stream-url">{url}</div>

      <div className="footer-note">ОНЛАЙН-РАДИО • 24/7 • NIGHT DRIVE FM</div>
    </section>
  );
}
  
