import { useEffect, useState, type ReactNode } from "react";
import { useRadio, type Tab } from "../store";
import { getNick } from "../lib/chat";
import { cn } from "../utils/cn";
import { IMAGES } from "../assets/images";
import {
  ChatIcon,
  DiscIcon,
  HeadphonesIcon,
  InfoIcon,
  ListIcon,
  PauseIcon,
  PlayIcon,
} from "./icons";

function Ticker() {
  const group = (
    <div className="ticker-group" aria-hidden="true">
      <span>ОНЛАЙН-ЭФИР 24/7</span>
      <i className="ticker-sep" />
      <b>SYNTHWAVE / RELAX / LO-FI</b>
      <i className="ticker-sep" />
      <span>AUTO-DJ</span>
      <i className="ticker-sep" />
      <span>128 / 32 KBPS</span>
      <i className="ticker-sep" />
      <b>НОЧНОЙ ДРАЙВ</b>
      <i className="ticker-sep" />
      <span>NIGHT DRIVE FM</span>
      <i className="ticker-sep" />
    </div>
  );

  return (
    <div className="ticker">
      <div className="ticker-track">
        {group}
        {group}
      </div>
    </div>
  );
}

export function TopBar({ online }: { online: number }) {
  const { status, quality } = useRadio();
  const onAir = status ? Number(status.online) === 1 : true;
  const [clock, setClock] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setClock(new Date()), 20000);
    return () => clearInterval(id);
  }, []);

  const hhmm = `${String(clock.getHours()).padStart(2, "0")}:${String(clock.getMinutes()).padStart(2, "0")}`;

  return (
    <header className="topbar">
      <div className="topbar-row">
        <div className="mark">ND</div>
        <div className="brand-copy">
          <div className="brand-kicker">ОНЛАЙН-РАДИО • 24/7</div>
          <div className="brand-name">
            NIGHT <em>DRIVE</em>
          </div>
        </div>
        <div className="top-actions">
          <span className="live-badge">
            <span className={cn("live-dot", !onAir && "off")} />
            {onAir ? "LIVE" : "OFF"}
          </span>
          <span className="listeners" title="Слушателей в сети">
            <HeadphonesIcon />
            <span>{online}</span>
          </span>
        </div>
      </div>

      <div className="status-strip">
        <div className="status-cell">
          <span>ЭФИР</span>
          <b className={onAir ? "lime" : "red"}>{onAir ? "В ЭФИРЕ" : "ОФФЛАЙН"}</b>
        </div>
        <div className="status-cell">
          <span>ПОТОК</span>
          <b className="orange">{quality} KBPS</b>
        </div>
        <div className="status-cell">
          <span>СЕЙЧАС</span>
          <b>{hhmm}</b>
        </div>
      </div>

      <Ticker />
    </header>
  );
}

const NAV: { id: Tab; label: string; icon: ReactNode }[] = [
  { id: "player", label: "Плеер", icon: <DiscIcon /> },
  { id: "ether", label: "Эфир", icon: <ListIcon /> },
  { id: "chat", label: "Чат", icon: <ChatIcon /> },
  { id: "bunker", label: "О радио", icon: <InfoIcon /> },
];

export function BottomNav() {
  const { tab, setTab } = useRadio();

  return (
    <nav className="bottom-nav">
      {NAV.map((n) => (
        <button key={n.id} className={cn("nav-item", tab === n.id && "active")} onClick={() => setTab(n.id)}>
          <span className="nav-ico">{n.icon}</span>
          <span>{n.label}</span>
        </button>
      ))}
    </nav>
  );
}

export function MiniPlayer() {
  const { tab, setTab, playing, togglePlay, track } = useRadio();

  if (tab === "player") return null;

  return (
    <div className="dock">
      <img className="dock-cover" src={IMAGES.cover} alt="" draggable={false} />
      <div className="dock-info" onClick={() => setTab("player")}>
        <div className="dock-title">{track.title}</div>
        <div className="dock-sub">{track.artist} • онлайн</div>
      </div>
      <div className={cn("dock-vu", playing && "on")}>
        <i />
        <i />
        <i />
        <i />
      </div>
      <button className="dock-play" onClick={togglePlay} aria-label={playing ? "Пауза" : "Слушать"}>
        {playing ? <PauseIcon /> : <PlayIcon />}
      </button>
    </div>
  );
}

export function NickModal({
  open,
  onClose,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (n: string) => void;
}) {
  const [val, setVal] = useState("");

  useEffect(() => {
    if (open) setVal(getNick());
  }, [open]);

  if (!open) return null;

  const submit = () => {
    const v = val.trim();
    if (v) onSave(v);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-kicker">ВХОД В ЭФИРНЫЙ ЧАТ</div>
        <div className="modal-title">Твой никнейм</div>
        <input
          className="modal-input"
          value={val}
          maxLength={22}
          placeholder="Например: NightRider"
          autoFocus
          onChange={(e) => setVal(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") submit();
          }}
        />
        <div className="modal-actions">
          <button className="btn-sec" onClick={onClose}>
            Отмена
          </button>
          <button className="btn-pri" onClick={submit}>
            Сохранить
          </button>
        </div>
      </div>
    </div>
  );
}
