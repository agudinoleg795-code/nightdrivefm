import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { fetchStatus, parseTrack, STREAM_32, streamUrl, type Quality, type RadioStatus } from "./lib/radio";
import { getNick, postChatMessage } from "./lib/chat";

export type Tab = "player" | "ether" | "chat" | "bunker";

export type SleepState =
  | { kind: "mins"; deadline: number }
  | { kind: "track"; baseline: string }
  | null;

interface RadioContextValue {
  tab: Tab;
  setTab: (t: Tab) => void;
  playing: boolean;
  connecting: boolean;
  togglePlay: () => void;
  quality: Quality;
  setQuality: (q: Quality) => void;
  quality32Available: boolean | null;
  recheck32: () => void;
  volume: number;
  setVolume: (v: number) => void;
  toggleMute: () => void;
  status: RadioStatus | null;
  track: { title: string; artist: string };
  nextSong: string;
  history: { time: string; song: string }[];
  playbackError: string | null;
  notice: string | null;
  dismissNotice: () => void;
  sleep: SleepState;
  sleepRemaining: number;
  armSleepMins: (mins: number) => void;
  armSleepTrack: () => void;
  cancelSleep: () => void;
  audioRef: React.RefObject<HTMLAudioElement | null>;
}

const RadioContext = createContext<RadioContextValue | null>(null);

export function useRadio(): RadioContextValue {
  const ctx = useContext(RadioContext);
  if (!ctx) throw new Error("useRadio must be used inside RadioProvider");
  return ctx;
}

const LOADING_TITLE = "Загрузка эфира...";
const FALLBACK_TEXT = "32 kbps сейчас недоступен — играет основной 128 kbps. Проверим автоматически.";

/** Проверка живого аудиопотока без CORS-ограничений (через media-элемент). */
export function probeAudioStream(url: string, timeoutMs = 7000): Promise<boolean> {
  return new Promise((resolve) => {
    let settled = false;
    const el = new Audio();
    let timer: ReturnType<typeof setTimeout> | undefined;

    const cleanup = () => {
      if (timer) clearTimeout(timer);
      el.removeEventListener("loadedmetadata", onOk);
      el.removeEventListener("canplay", onOk);
      el.removeEventListener("error", onErr);
      try {
        el.pause();
        el.removeAttribute("src");
        el.load();
      } catch {
        /* noop */
      }
    };

    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(ok);
    };

    function onOk() {
      finish(true);
    }
    function onErr() {
      finish(false);
    }

    timer = setTimeout(() => finish(false), timeoutMs);
    el.addEventListener("loadedmetadata", onOk);
    el.addEventListener("canplay", onOk);
    el.addEventListener("error", onErr);
    el.preload = "metadata";
    el.src = `${url}${url.includes("?") ? "&" : "?"}probe=${Date.now()}`;
    el.load();
  });
}

const bust = (url: string) => `${url}${url.includes("?") ? "&" : "?"}nocache=${Date.now()}`;

export function RadioProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const attemptRef = useRef(0);
  const probeRef = useRef<Promise<boolean> | null>(null);

  const [tab, setTab] = useState<Tab>("player");
  const [playing, setPlaying] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [quality, setQualityState] = useState<Quality>(128);
  const [quality32Available, setQuality32Available] = useState<boolean | null>(null);
  const [volume, setVolumeState] = useState(0.85);
  const [status, setStatus] = useState<RadioStatus | null>(null);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [sleep, setSleep] = useState<SleepState>(null);
  const [sleepRemaining, setSleepRemaining] = useState(0);

  const prevVolRef = useRef(0.85);

  const track = useMemo(
    () => (status ? parseTrack(status) : { title: LOADING_TITLE, artist: "NIGHT DRIVE" }),
    [status],
  );

  const stateRef = useRef({
    playing,
    connecting,
    quality,
    volume,
    sleep,
    status,
    trackTitle: track.title,
  });
  useEffect(() => {
    stateRef.current = { playing, connecting, quality, volume, sleep, status, trackTitle: track.title };
  });

  const finishSleep = useCallback(() => {
    attemptRef.current += 1;
    const a = audioRef.current;
    if (a) {
      a.pause();
      a.volume = stateRef.current.volume;
    }
    setSleep(null);
    setSleepRemaining(0);
    setPlaying(false);
    setConnecting(false);
    setPlaybackError(null);
    postChatMessage(`😴 ${getNick()} ушёл спать — сработал таймер сна`).catch(() => {});
  }, []);

  const failPlayback = useCallback(
    (failedQuality: Quality, id: number) => {
      if (attemptRef.current !== id) return;
      attemptRef.current += 1;
      const a = audioRef.current;

      if (failedQuality !== 128) {
        stateRef.current.quality = 128;
        setQuality32Available(false);
        setQualityState(128);
        setNotice(FALLBACK_TEXT);
        if (!a) {
          setConnecting(false);
          setPlaying(false);
          return;
        }
        const nextId = attemptRef.current;
        setConnecting(true);
        setPlaying(false);
        a.src = bust(streamUrl(128, stateRef.current.status));
        a.volume = stateRef.current.volume;
        try {
          a.load();
        } catch {
          /* noop */
        }
        a.play()
          .then(() => {
            if (attemptRef.current !== nextId) return;
            setPlaying(true);
            setConnecting(false);
            setPlaybackError(null);
          })
          .catch(() => {
            if (attemptRef.current !== nextId) return;
            setConnecting(false);
            setPlaying(false);
            setPlaybackError("Основной поток не отвечает. Проверь интернет и попробуй ещё раз.");
          });
        return;
      }

      setConnecting(false);
      setPlaying(false);
      setPlaybackError("Не удалось подключиться к потоку. Проверь интернет и попробуй ещё раз.");
    },
    [],
  );

  const startPlayback = useCallback(
    (q: Quality) => {
      const a = audioRef.current;
      if (!a) return;
      const id = ++attemptRef.current;
      stateRef.current.quality = q;
      stateRef.current.playing = false;
      stateRef.current.connecting = true;
      setPlaybackError(null);
      setPlaying(false);
      setConnecting(true);
      a.src = bust(streamUrl(q, stateRef.current.status));
      a.volume = stateRef.current.volume;
      try {
        a.load();
      } catch {
        /* noop */
      }
      a.play()
        .then(() => {
          if (attemptRef.current !== id) return;
          setPlaying(true);
          setConnecting(false);
        })
        .catch(() => {
          if (attemptRef.current !== id) return;
          failPlayback(q, id);
        });
    },
    [failPlayback],
  );

  // аудио-события
  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const onPlaying = () => {
      setPlaying(true);
      setConnecting(false);
      setPlaybackError(null);
    };
    const onPause = () => setPlaying(false);
    const onError = () => {
      if (!a.error) return;
      if (!stateRef.current.playing && !stateRef.current.connecting) return;
      failPlayback(stateRef.current.quality, attemptRef.current);
    };
    a.addEventListener("playing", onPlaying);
    a.addEventListener("pause", onPause);
    a.addEventListener("error", onError);
    return () => {
      a.removeEventListener("playing", onPlaying);
      a.removeEventListener("pause", onPause);
      a.removeEventListener("error", onError);
    };
  }, [failPlayback]);

  // сторож подключения: если за 9 секунд не заиграло — фолбэк/ошибка
  useEffect(() => {
    if (!connecting) return;
    const id = attemptRef.current;
    const t = setTimeout(() => {
      if (attemptRef.current === id) failPlayback(stateRef.current.quality, id);
    }, 9000);
    return () => clearTimeout(t);
  }, [connecting, failPlayback]);

  const check32 = useCallback((): Promise<boolean> => {
    if (!probeRef.current) {
      // держим уже известный статус, чтобы не мигало «ПРОВЕРКА…»
      setQuality32Available((prev) => (prev === null ? null : prev));
      probeRef.current = probeAudioStream(STREAM_32).then((ok) => {
        setQuality32Available(ok);
        probeRef.current = null;
        return ok;
      });
    }
    return probeRef.current;
  }, []);

  const recheck32 = useCallback(() => {
    void check32().then((ok) => {
      if (ok) setNotice("Резервный поток 32 kbps снова доступен — можно переключить качество.");
      else setNotice(FALLBACK_TEXT);
    });
  }, [check32]);

  // фоновая проверка резервного потока при старте
  useEffect(() => {
    void check32();
  }, [check32]);

  // если резерв лежит — периодически проверяем, не подняли ли его на станции
  useEffect(() => {
    if (quality32Available !== false) return;
    const id = setInterval(() => {
      void check32();
    }, 120000);
    return () => clearInterval(id);
  }, [quality32Available, check32]);

  const togglePlay = useCallback(() => {
    const a = audioRef.current;
    if (!a) return;
    if (stateRef.current.playing || stateRef.current.connecting) {
      attemptRef.current += 1;
      stateRef.current.playing = false;
      stateRef.current.connecting = false;
      a.pause();
      setPlaying(false);
      setConnecting(false);
      setPlaybackError(null);
      return;
    }
    setNotice(null);
    startPlayback(stateRef.current.quality);
  }, [startPlayback]);

  const setQuality = useCallback(
    (q: Quality) => {
      if (q === stateRef.current.quality) return;
      setPlaybackError(null);

      if (q === 128) {
        setNotice(null);
        setQualityState(128);
        if (stateRef.current.playing || stateRef.current.connecting) startPlayback(128);
        return;
      }

      // 32 kbps: сперва честно проверяем маунт, чтобы не ронять эфир
      if (quality32Available === false) {
        // уже знаем, что маунт мёртв — отвечаем мгновенно и перепроверяем в фоне
        setNotice(FALLBACK_TEXT);
        void check32().then((ok) => {
          if (ok) setNotice("Резервный поток 32 kbps снова доступен — нажми «32», чтобы переключиться.");
        });
        return;
      }

      void check32().then((ok) => {
        if (!ok) {
          setNotice(FALLBACK_TEXT);
          return;
        }
        setNotice(null);
        setQualityState(32);
        if (stateRef.current.playing || stateRef.current.connecting) startPlayback(32);
      });
    },
    [check32, quality32Available, startPlayback],
  );

  const setVolume = useCallback((v: number) => {
    setVolumeState(v);
    const a = audioRef.current;
    if (a && !stateRef.current.sleep) a.volume = v;
  }, []);

  const toggleMute = useCallback(() => {
    setVolumeState((prev) => {
      const a = audioRef.current;
      if (prev > 0) {
        prevVolRef.current = prev;
        if (a) a.volume = 0;
        return 0;
      }
      const v = prevVolRef.current || 0.85;
      if (a && !stateRef.current.sleep) a.volume = v;
      return v;
    });
  }, []);

  // опрос статуса
  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const s = await fetchStatus();
        if (alive) setStatus(s);
      } catch {
        /* оффлайн */
      }
    };
    void load();
    const id = setInterval(load, 10000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  // таймер сна: смена трека в режиме «до конца трека»
  useEffect(() => {
    const s = stateRef.current.sleep;
    if (
      s?.kind === "track" &&
      s.baseline !== LOADING_TITLE &&
      track.title !== s.baseline &&
      track.title !== LOADING_TITLE
    ) {
      finishSleep();
    }
  }, [track.title, finishSleep]);

  const armSleepMins = useCallback((mins: number) => {
    setSleep({ kind: "mins", deadline: Date.now() + mins * 60000 });
    setSleepRemaining(mins * 60);
  }, []);

  const armSleepTrack = useCallback(() => {
    setSleep({ kind: "track", baseline: stateRef.current.trackTitle });
  }, []);

  const cancelSleep = useCallback(() => {
    const a = audioRef.current;
    if (a) a.volume = stateRef.current.volume;
    setSleep(null);
    setSleepRemaining(0);
  }, []);

  // тик таймера: отсчёт и затухание за 2 минуты
  useEffect(() => {
    const id = setInterval(() => {
      const s = stateRef.current.sleep;
      if (!s) {
        setSleepRemaining(0);
        return;
      }
      if (s.kind === "mins") {
        const rem = s.deadline - Date.now();
        setSleepRemaining(Math.max(0, Math.ceil(rem / 1000)));
        if (rem <= 0) {
          finishSleep();
          return;
        }
        if (rem <= 120000 && stateRef.current.playing) {
          const a = audioRef.current;
          if (a) a.volume = Math.max(0, stateRef.current.volume * (rem / 120000));
        }
      }
    }, 1000);
    return () => clearInterval(id);
  }, [finishSleep]);

  const nextSong = useMemo(() => {
    const n = status?.nextsongs?.[0]?.song?.trim();
    return n || "Автоподбор эфира Бункер 36";
  }, [status]);

  const history = useMemo(
    () =>
      (status?.songs ?? [])
        .filter((s) => s.song && !/реклам/i.test(s.song))
        .slice(0, 12)
        .map((s) => ({ time: s.time ?? "", song: s.song ?? "" })),
    [status],
  );

  const value: RadioContextValue = {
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
    dismissNotice: () => setNotice(null),
    sleep,
    sleepRemaining,
    armSleepMins,
    armSleepTrack,
    cancelSleep,
    audioRef,
  };

  return (
    <RadioContext.Provider value={value}>
      {children}
      <audio ref={audioRef} preload="none" />
    </RadioContext.Provider>
  );
}
