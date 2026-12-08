import { useEffect, useState, type CSSProperties } from "react";
import { useRadio } from "../store";
import { cn } from "../utils/cn";
import { IMAGES } from "../assets/images";
import {
  ChevronRightIcon,
  MoonIcon,
  MuteIcon,
  PauseIcon,
  PlayIcon,
  SignalIcon,
  VolIcon,
} from "./icons";

const WAVE = [
  7, 12, 8, 15, 10, 6, 13, 9, 16, 7, 11, 6, 14, 10, 17, 8, 12, 6, 15, 9, 13, 7, 16, 10, 8, 14, 11, 6,
];

export function PlayerView() {
  const {
    tab,
    setTab,
    playing,
    connecting,
    togglePlay,
    quality,
    setQuality,
    quality32Available,
    recheck32,
    volume,
    setVolume,
    toggleMute,
    status,
    track,
    nextSong,
    history,
    playbackError,
    notice,
    dismissNotice,
    sleep,
    sleepRemaining,
    armSleepMins,
    armSleepTrack,
    cancelSleep,
  } = useRadio();

  const [sleepMenuOpen, setSleepMenuOpen] = useState(false);

  useEffect(() => {
    if (!sleepMenuOpen) return;
    const close = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (!t.closest(".sleep-menu") && !t.closest(".sleep-btn")) setSleepMenuOpen(false);
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [sleepMenuOpen]);

  const sleepLabel = !sleep
    ? "СОН"
    : sleep.kind === "track"
      ? "ТРЕК"
      : `${String(Math.floor(sleepRemaining / 60)).padStart(2, "0")}:${String(sleepRemaining % 60).padStart(2, "0")}`;

  const connLabel = playbackError
    ? "ОШИБКА СВЯЗИ"
    : connecting
      ? "ПОДКЛЮЧЕНИЕ…"
      : playing
        ? "В ЭФИРЕ"
        : "ПАУЗА";

  return (
    <section className={cn("view", tab === "player" && "active")}>
      <div className={cn("hero", (playing || connecting) && "playing")}>
        <img className="hero-img" src={IMAGES.stage} alt="Подземная сцена БУНКЕР 36" draggable={false} />
        <div className="hero-shade" />
        <span className="hc tl" />
        <span className="hc tr" />
        <span className="hc bl" />
        <span className="hc br" />

        <div className="hero-top">
          <span className="chip-live">
            <span className="live-dot" />
            LIVE
          </span>
          <span className="chip-code">MP3 · {quality} KBPS</span>
        </div>

        <div className="hero-body">
          <div className="hero-text">
            <div className="hero-kicker">СЕЙЧАС В ЭФИРЕ</div>
            <div className="hero-title">{track.title}</div>
            <div className="hero-artist">{track.artist}</div>
          </div>
          <div className="hero-cover-wrap">
            <div className="hero-vinyl" />
            <img className="hero-cover" src={IMAGES.cover} alt="Обложка БУНКЕР 36" draggable={false} />
          </div>
        </div>
      </div>

      <div className="signal-row">
        <span className="signal-label">СИГНАЛ</span>
        <div className={cn("signal-wave", (playing || connecting) && "on")}>
          {WAVE.map((h, i) => (
            <span key={i} style={{ height: `${h}px`, animationDelay: `${-i * 0.055}s` } as CSSProperties} />
          ))}
        </div>
        <span className="signal-dj">{status?.djname?.toUpperCase() || "AUTO-DJ"}</span>
      </div>

      {playbackError ? (
        <div className="stream-alert err">
          <span className="sa-text">{playbackError}</span>
          <span className="sa-actions">
            <button onClick={togglePlay}>ПОВТОРИТЬ</button>
          </span>
        </div>
      ) : notice ? (
        <div className="stream-alert info">
          <span className="sa-text">{notice}</span>
          <span className="sa-actions">
            <button onClick={recheck32}>ПРОВЕРИТЬ</button>
            <button className="sa-x" onClick={dismissNotice} aria-label="Закрыть">
              ✕
            </button>
          </span>
        </div>
      ) : null}

      <div className={cn("deck", (playing || connecting) && "playing")}>
        <div className="deck-head">
          <span>ДЕКА · NIGHT DRIVE</span>
          <span className={cn("deck-state", connecting && "wait", playing && "on", playbackError && "err")}>
            {connLabel}
          </span>
          <div className={cn("vu", (playing || connecting) && "on")}>
            {Array.from({ length: 9 }).map((_, i) => (
              <i key={i} />
            ))}
          </div>
        </div>

        <div className="deck-main">
          <div className="deck-side">
            <span className="micro">БИТРЕЙТ</span>
            <div className="q-toggle">
              <button className={cn("q-btn", quality === 128 && "active")} onClick={() => setQuality(128)}>
                128
              </button>
              <button
                className={cn(
                  "q-btn",
                  quality === 32 && "active",
                  quality32Available === false && "unavailable",
                )}
                onClick={() => setQuality(32)}
                title={quality32Available === false ? "Поток 32 kbps сейчас отключён на сервере станции" : "Резервный поток 32 kbps"}
              >
                32
              </button>
            </div>
            {quality32Available === false && <span className="q-hint bad">РЕЗЕРВ OFFLINE</span>}
            {quality32Available === null && <span className="q-hint">ПРОВЕРКА…</span>}
          </div>

          <div className="play-wrap">
            <span className={cn("play-ring", connecting && "fast")} />
            <button
              className={cn("play-btn", !playing && !connecting && "paused")}
              onClick={togglePlay}
              aria-label={playing ? "Пауза" : connecting ? "Подключение" : "Слушать радио"}
              aria-busy={connecting}
            >
              {connecting ? <span className="btn-spin" /> : playing ? <PauseIcon /> : <PlayIcon />}
            </button>
          </div>

          <div className="deck-side right">
            <span className="micro">ТАЙМЕР СНА</span>
            <div className="sleep-wrap">
              <div className={cn("sleep-menu", sleepMenuOpen && "open")}>
                <div className="sm-note">ОТКЛЮЧИТЬ ЭФИР ЧЕРЕЗ</div>
                {[15, 30, 60].map((m) => (
                  <button
                    key={m}
                    onClick={() => {
                      armSleepMins(m);
                      setSleepMenuOpen(false);
                    }}
                  >
                    {m} минут
                  </button>
                ))}
                <button
                  onClick={() => {
                    armSleepTrack();
                    setSleepMenuOpen(false);
                  }}
                >
                  До конца трека
                </button>
              </div>
              <button
                className={cn("sleep-btn", sleep && "armed")}
                onClick={() => {
                  if (sleep) {
                    cancelSleep();
                    setSleepMenuOpen(false);
                  } else {
                    setSleepMenuOpen((o) => !o);
                  }
                }}
                aria-label="Таймер сна"
              >
                <MoonIcon />
                <span className="sl-text">{sleepLabel}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="deck-vol">
          <button className="vol-btn" onClick={toggleMute} aria-label="Звук">
            {volume === 0 ? <MuteIcon /> : <VolIcon />}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={volume}
            className="vol-slider"
            style={{ "--vol": `${Math.round(volume * 100)}%` } as CSSProperties}
            onChange={(e) => setVolume(parseFloat(e.target.value))}
            aria-label="Громкость"
          />
          <span className="vol-value">{Math.round(volume * 100)}%</span>
        </div>
      </div>

      <div className="queue">
        <div className="queue-head">
          <span className="next-kicker">ОЧЕРЕДЬ ЭФИРА</span>
          <button className="queue-all" onClick={() => setTab("ether")}>
            ВЕСЬ ЭФИР <ChevronRightIcon />
          </button>
        </div>
        <button className="queue-row" onClick={() => setTab("ether")}>
          <span className="queue-idx">01</span>
          <span className="queue-name">{nextSong}</span>
          <SignalIcon />
        </button>
        <button className="queue-row" onClick={() => setTab("ether")}>
          <span className="queue-idx">02</span>
          <span className="queue-name">{history[0]?.song || "Подбор трека в процессе"}</span>
          <span className="queue-tag">ИГРАЛ</span>
        </button>
      </div>
        {typeof navigator !== "undefined" && !navigator.userAgent.includes("wv") && (
          <a
            href="https://github.com/agudinoleg795-code/bunker36fm/raw/main/bunker36%20(1).apk"
            download="bunker36 (1).apk"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              marginTop: "12px",
              padding: "12px 16px",
              background: "linear-gradient(180deg, #ff6a00 0%, #d94800 100%)",
              color: "#0b0b0b",
              fontWeight: 800,
              fontSize: "12px",
              letterSpacing: "1.2px",
              textTransform: "uppercase",
              textDecoration: "none",
              borderRadius: "6px",
              border: "1px solid #ff8c3a",
              boxShadow: "0 0 14px rgba(255, 90, 0, 0.3)",
            }}
          >
            📲 СКАЧАТЬ ПРИЛОЖЕНИЕ (ANDROID APK)
          </a>
        )}
      
      <div className="player-note">ПРЯМОЙ ОНЛАЙН-ПОТОК · БЕЗ РЕКЛАМЫ · 24/7</div>
    </section>
  );
}
