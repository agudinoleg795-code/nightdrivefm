import { useEffect, useState } from "react";
import { RadioProvider } from "./store";
import { useChat } from "./hooks/useChat";
import { BottomNav, MiniPlayer, NickModal, TopBar } from "./components/chrome";
import { PlayerView } from "./components/player";
import { BunkerView, ChatView, EtherView } from "./components/views";
import { getNick, saveNick } from "./lib/chat";
import { IMAGES } from "./assets/images";
import { RequestsBox } from "./components/RequestsBox";
function useIsWideOrLandscape() {
  const [isWide, setIsWide] = useState(() =>
    typeof window !== "undefined"
      ? window.innerWidth >= 1024 ||
        (window.innerWidth >= 560 && window.innerWidth > window.innerHeight)
      : false
  );

  useEffect(() => {
    const mq = window.matchMedia(
      "(min-width: 1024px), (min-width: 560px) and (orientation: landscape)"
    );
    const onChange = () => setIsWide(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return isWide;
}

function Shell() {
  const chat = useChat();
  const [nick, setNick] = useState(() => getNick());
  const [nickOpen, setNickOpen] = useState(false);
  const isDesktop = useIsWideOrLandscape();

  return (
    <div className="page-bg" style={{ backgroundImage: `url(${IMAGES.bg})` }}>
      <style>{`
        @media (min-width: 1024px), (min-width: 560px) and (orientation: landscape) {
          .app-shell.desktop-mode {
            max-width: 1480px !important;
            width: 100% !important;
            height: 100dvh !important;
            margin: 0 auto !important;
            display: flex !important;
            flex-direction: column !important;
            overflow: hidden !important;
            border-left: 1px solid rgba(0, 229, 255, 0.2);
            border-right: 1px solid rgba(0, 229, 255, 0.2);
          }

          .desktop-grid {
            display: grid !important;
            grid-template-columns: 1.15fr 1fr 1.15fr;
            gap: 10px;
            padding: 10px;
            flex: 1;
            min-height: 0;
            overflow: hidden;
          }

          @media (min-width: 1024px) {
            .desktop-grid {
              grid-template-columns: 390px 1fr 400px;
              gap: 16px;
              padding: 16px;
            }
          }

          .desktop-col {
            display: flex;
            flex-direction: column;
            gap: 10px;
            min-width: 0;
            min-height: 0;
            overflow-y: auto;
            padding-right: 2px;
            scrollbar-width: thin;
            scrollbar-color: rgba(0, 229, 255, 0.4) transparent;
          }

          .desktop-col > * {
            display: flex !important;
            flex-direction: column !important;
            opacity: 1 !important;
            visibility: visible !important;
            position: static !important;
            transform: none !important;
            padding-bottom: 0 !important;
            min-width: 0 !important;
          }

          .desktop-col-chat > * {
            flex: 1 !important;
            height: 100% !important;
            min-height: 0 !important;
          }
        }

        /* Компактный режим ТОЛЬКО для невысоких горизонтальных экранов (телефон набок) */
        @media (max-height: 550px) and (orientation: landscape) {
          .topbar {
            padding: 4px 10px !important;
          }
          .topbar .status-strip,
          .topbar .ticker,
          .topbar .brand-kicker {
            display: none !important;
          }
          .topbar-row {
            min-height: 32px !important;
            padding: 0 !important;
          }
          .topbar .mark {
            width: 28px !important;
            height: 28px !important;
            font-size: 14px !important;
          }
          .topbar .brand-name {
            font-size: 16px !important;
          }

          .desktop-grid {
            gap: 6px !important;
            padding: 6px !important;
          }

          /* Компактная шапка чата */
          .chat-top {
            padding: 4px 8px !important;
            margin-bottom: 4px !important;
          }
          .chat-title {
            font-size: 15px !important;
            line-height: 1.1 !important;
          }
          .chat-sub {
            display: none !important;
          }
          .nick-card {
            padding: 4px 8px !important;
            margin-bottom: 4px !important;
            min-height: 0 !important;
          }
          .nick-card .avatar {
            width: 24px !important;
            height: 24px !important;
            font-size: 11px !important;
          }
          .nick-card .lbl {
            display: none !important;
          }
          .nick-card .nick {
            font-size: 12px !important;
          }
          .nick-card .change-btn {
            padding: 3px 8px !important;
            font-size: 10px !important;
          }
        }
             
      
     `}</style>
      

      <div className={`app-shell ${isDesktop ? "desktop-mode" : ""}`}>
        <TopBar online={chat.online} />

        {isDesktop ? (
          <main className="desktop-grid">
            {/* Левая колонка: Плеер */}
            <section className="desktop-col desktop-col-player">
              <PlayerView />
            </section>

            {/* Центральная колонка: Эфир + Досье Бункера */}
            <section className="desktop-col desktop-col-center">
              <EtherView /><RequestsBox />
              <BunkerView online={chat.online} />
            </section>

            {/* Правая колонка: Рация (Чат) */}
            <section className="desktop-col desktop-col-chat">
              <ChatView
                chat={chat}
                nick={nick}
                onChangeNick={() => setNickOpen(true)}
                online={chat.online}
              />
            </section>
          </main>
        ) : (
          <>
            <main className="views">
              <PlayerView />
              <EtherView />
              <ChatView
                chat={chat}
                nick={nick}
                onChangeNick={() => setNickOpen(true)}
                online={chat.online}
              />
              <BunkerView online={chat.online} />
            </main>

            <MiniPlayer />
            <BottomNav />
          </>
        )}

        <NickModal
          open={nickOpen}
          onClose={() => setNickOpen(false)}
          onSave={(n) => {
            saveNick(n);
            setNick(n);
          }}
        />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <RadioProvider>
      <Shell />
    </RadioProvider>
  );
}
