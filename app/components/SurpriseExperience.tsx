"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import {
  getBatteryFeedback,
  getCheckInFeedback,
  resolveTimeOfDay,
  SURPRISE_CONFIG,
  type TimeOfDay,
} from "../config";
import { SurpriseAudioPlayer } from "../lib/musicEngine";
import CallCenterWidget from "./CallCenterWidget";
import CardFloralDecor from "./CardFloralDecor";
import FireworksCanvas from "./FireworksCanvas";
import Hero3DShowcase, { type Hero3DController } from "./Hero3DShowcase";
import QuizWidget from "./QuizWidget";
import SongRequestWidget from "./SongRequestWidget";
import WeatherWidget from "./WeatherWidget";

const subscribeNoop = () => () => {};
const getSearchSnapshot = () => window.location.search;
const getServerSearchSnapshot = () => "";
const getTimeOfDaySnapshot = (): TimeOfDay =>
  resolveTimeOfDay(window.location.search, new Date().getHours());
const getServerTimeOfDaySnapshot = (): TimeOfDay => "night";

interface ThemeStyleTokens {
  mainBg: string;
  heading: string;
  subtext: string;
  mutedText: string;
  closingText: string;
  signText: string;
  controlBtn: string;
  resetBtn: string;
  cardBg: string;
  optionIdle: string;
  optionSelected: string;
  divider: string;
  replyText: string;
  batteryFrame: string;
  sliderTrackBg: string;
}

const THEME_STYLES: Record<TimeOfDay, ThemeStyleTokens> = {
  morning: {
    mainBg: "bg-[#fff4d6] text-[#171722]",
    heading: "text-[#171722]",
    subtext: "text-[#3f3d52]",
    mutedText: "text-[#636078]",
    closingText: "text-[#e53935]",
    signText: "text-[#1e64c8]",
    controlBtn:
      "border-[#171722]/15 bg-white/88 text-[#171722] hover:bg-white",
    resetBtn:
      "border-[#171722]/15 bg-white/88 text-[#3f3d52] hover:bg-white",
    cardBg: "border-[#171722]/12 bg-white/84 shadow-sm",
    optionIdle:
      "border-[#171722]/12 bg-white/75 text-[#1f1e2e] hover:border-[#e53935]/40 hover:bg-white",
    optionSelected:
      "border-[#e53935]/70 bg-[#ff3b30]/14 text-[#171722]",
    divider: "border-[#171722]/12",
    replyText: "text-[#d93025]",
    batteryFrame: "border-[#171722]/22 bg-white/70",
    sliderTrackBg: "rgba(23, 23, 34, 0.14)",
  },
  afternoon: {
    mainBg: "bg-[#211028] text-[#fff8f0]",
    heading: "text-[#fff8f0]",
    subtext: "text-[#f0d8df]",
    mutedText: "text-[#d4b6c4]",
    closingText: "text-[#ffd60a]",
    signText: "text-[#7dd3fc]",
    controlBtn:
      "border-white/18 bg-[#311738]/88 text-[#fff8f0] hover:bg-[#411e4a]",
    resetBtn:
      "border-white/18 bg-[#311738]/88 text-[#f0d8df] hover:bg-[#411e4a]",
    cardBg: "border-white/16 bg-[#2a1432]/84 shadow-sm",
    optionIdle:
      "border-white/14 bg-white/[0.06] text-[#f7e7ec] hover:border-[#ffd60a]/45 hover:bg-white/[0.12]",
    optionSelected:
      "border-[#ffd60a]/75 bg-[#ff3b30]/28 text-[#fff8f0]",
    divider: "border-white/14",
    replyText: "text-[#ffd60a]",
    batteryFrame: "border-white/24 bg-white/[0.07]",
    sliderTrackBg: "rgba(255, 255, 255, 0.18)",
  },
  night: {
    mainBg: "bg-[#0d0e16] text-[#f8f7f2]",
    heading: "text-[#f8f7f2]",
    subtext: "text-[#c7cadb]",
    mutedText: "text-[#959ab2]",
    closingText: "text-[#ffd60a]",
    signText: "text-[#38bdf8]",
    controlBtn:
      "border-white/16 bg-[#181928]/88 text-[#f8f7f2] hover:bg-[#23253a]",
    resetBtn:
      "border-white/16 bg-[#181928]/88 text-[#c7cadb] hover:bg-[#23253a]",
    cardBg: "border-white/14 bg-[#161726]/86 shadow-sm",
    optionIdle:
      "border-white/12 bg-white/[0.04] text-[#e2e5f2] hover:border-[#ffd60a]/45 hover:bg-white/[0.10]",
    optionSelected:
      "border-[#ff4d42]/75 bg-[#ff3b30]/24 text-[#f8f7f2]",
    divider: "border-white/12",
    replyText: "text-[#ffd60a]",
    batteryFrame: "border-white/24 bg-white/[0.06]",
    sliderTrackBg: "rgba(255, 255, 255, 0.15)",
  },
};

function getBatteryColor(level: number): string {
  if (level <= 20) return "#dc6b5a";
  if (level <= 50) return "#e2a43b";
  return "#6ca670";
}

export default function SurpriseExperience() {
  const [isMuted, setIsMuted] = useState(false);
  const [hasInteractedHero, setHasInteractedHero] = useState(false);
  const [checkInInput, setCheckInInput] = useState("");
  const [submittedCheckIn, setSubmittedCheckIn] = useState<string | null>(null);
  const [batteryLevel, setBatteryLevel] = useState<number>(75);
  const [hasAdjustedBattery, setHasAdjustedBattery] = useState(false);

  const playerRef = useRef<SurpriseAudioPlayer | null>(null);
  const progressRef = useRef(0);
  const parallaxRef = useRef({ x: 0, y: 0 });
  const heroRef = useRef<Hero3DController | null>(null);
  const lastNotifiedBatteryRef = useRef<number | null>(null);
  const batteryNotifyTimerRef = useRef<number | null>(null);

  // Direct DOM refs for 60/120fps zero-rerender scroll parallax
  const introElRef = useRef<HTMLDivElement | null>(null);
  const bouquetWrapRef = useRef<HTMLDivElement | null>(null);
  const msgLine1Ref = useRef<HTMLHeadingElement | null>(null);
  const msgLine2Ref = useRef<HTMLParagraphElement | null>(null);
  const msgLine3Ref = useRef<HTMLParagraphElement | null>(null);
  const msgNoteRef = useRef<HTMLParagraphElement | null>(null);
  const msgSignRef = useRef<HTMLParagraphElement | null>(null);
  const card1Ref = useRef<HTMLDivElement | null>(null);
  const card2Ref = useRef<HTMLDivElement | null>(null);
  const card3Ref = useRef<HTMLDivElement | null>(null);
  const quizCardRef = useRef<HTMLDivElement | null>(null);
  const songCardRef = useRef<HTMLDivElement | null>(null);
  const callCardRef = useRef<HTMLDivElement | null>(null);

  const search = useSyncExternalStore(
    subscribeNoop,
    getSearchSnapshot,
    getServerSearchSnapshot
  );

  const timeOfDay = useSyncExternalStore(
    subscribeNoop,
    getTimeOfDaySnapshot,
    getServerTimeOfDaySnapshot
  );

  const preset = SURPRISE_CONFIG.presets[timeOfDay];
  const theme = THEME_STYLES[timeOfDay];

  const recipientName = useMemo(() => {
    const params = new URLSearchParams(search);
    const nameParam =
      params.get("untuk") ?? params.get("nama") ?? params.get("to");
    if (nameParam && nameParam.trim().length > 0) {
      return nameParam.trim().slice(0, 32);
    }
    return SURPRISE_CONFIG.recipientName;
  }, [search]);

  const sendNotification = useCallback(
    (
      type: "battery" | "checkin" | "quiz" | "weather" | "whatsapp" | "song",
      value: string
    ) => {
      try {
        void fetch("/api/notify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type,
            value,
            timeOfDay,
            recipientName: recipientName.trim(),
          }),
          keepalive: true,
        }).catch(() => {});
      } catch {
        // Never interrupt the user experience if notification fails
      }
    },
    [timeOfDay, recipientName]
  );

  const handleSubmitCheckIn = useCallback(
    (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const trimmed = checkInInput.trim();
      if (!trimmed) return;
      setSubmittedCheckIn(trimmed);
      sendNotification("checkin", trimmed);
      setCheckInInput("");
    },
    [checkInInput, sendNotification]
  );

  const handleSubmitQuiz = useCallback(
    (formattedSummary: string) => {
      sendNotification("quiz", formattedSummary);
    },
    [sendNotification]
  );

  const handleWeatherChecked = useCallback(
    (summary: string) => {
      sendNotification("weather", summary);
    },
    [sendNotification]
  );

  const handleWhatsAppAction = useCallback(
    (actionLabel: string) => {
      sendNotification("whatsapp", actionLabel);
    },
    [sendNotification]
  );

  const handleSubmitSong = useCallback(
    (songSummary: string) => {
      sendNotification("song", songSummary);
    },
    [sendNotification]
  );

  const commitBatteryNotification = useCallback(
    (level: number) => {
      if (batteryNotifyTimerRef.current !== null) {
        window.clearTimeout(batteryNotifyTimerRef.current);
        batteryNotifyTimerRef.current = null;
      }
      if (lastNotifiedBatteryRef.current === level) return;
      lastNotifiedBatteryRef.current = level;
      sendNotification("battery", `${level}%`);
    },
    [sendNotification]
  );

  const handleBatteryChange = useCallback(
    (nextLevel: number) => {
      setBatteryLevel(nextLevel);
      setHasAdjustedBattery(true);

      if (batteryNotifyTimerRef.current !== null) {
        window.clearTimeout(batteryNotifyTimerRef.current);
      }
      batteryNotifyTimerRef.current = window.setTimeout(() => {
        commitBatteryNotification(nextLevel);
      }, 750);
    },
    [commitBatteryNotification]
  );

  useEffect(() => {
    return () => {
      if (batteryNotifyTimerRef.current !== null) {
        window.clearTimeout(batteryNotifyTimerRef.current);
      }
    };
  }, []);

  // Sync browser chrome theme-color & body background with active time of day
  useEffect(() => {
    document.body.style.backgroundColor = preset.themeColor;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", preset.themeColor);
    }
  }, [preset.themeColor]);

  // Preload audio & start immediately with fade-in (and silent unlock on first gesture)
  useEffect(() => {
    const player = new SurpriseAudioPlayer(
      SURPRISE_CONFIG.audioUrl,
      SURPRISE_CONFIG.audioStartSeconds,
      SURPRISE_CONFIG.audioLoopEndSeconds
    );
    playerRef.current = player;

    let unlocked = false;
    const unlockAudio = () => {
      if (unlocked) return;
      void player.tryStartFromTimestamp().then((started) => {
        if (started) {
          unlocked = true;
          removeGestureListeners();
        }
      });
    };

    const removeGestureListeners = () => {
      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("pointerup", unlockAudio);
      window.removeEventListener("touchstart", unlockAudio);
      window.removeEventListener("touchend", unlockAudio);
      window.removeEventListener("click", unlockAudio);
      window.removeEventListener("wheel", unlockAudio);
      window.removeEventListener("scroll", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
    };

    unlockAudio();

    window.addEventListener("pointerdown", unlockAudio, { passive: true });
    window.addEventListener("pointerup", unlockAudio, { passive: true });
    window.addEventListener("touchstart", unlockAudio, { passive: true });
    window.addEventListener("touchend", unlockAudio, { passive: true });
    window.addEventListener("click", unlockAudio, { passive: true });
    window.addEventListener("wheel", unlockAudio, { passive: true });
    window.addEventListener("scroll", unlockAudio, { passive: true });
    window.addEventListener("keydown", unlockAudio, { passive: true });

    return () => {
      removeGestureListeners();
      player.dispose();
      playerRef.current = null;
    };
  }, []);

  // Scroll & tilt parallax directly via DOM refs (blur-to-sharp rise text reveal)
  useEffect(() => {
    const cleanName = recipientName.trim();
    document.title = cleanName
      ? `Daily Reminder · Kak ${cleanName}`
      : "Daily Reminder";

    const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

    const riseLine = (
      el: HTMLElement | null,
      p: number,
      start: number,
      end: number,
      fromY: number
    ) => {
      if (!el) return;
      const raw = Math.max(0, Math.min(1, (p - start) / (end - start)));
      const e = easeOut(raw);
      const y = (1 - e) * fromY;
      el.style.opacity = e.toFixed(3);
      el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
    };

    const applyParallaxDom = (p: number) => {
      const introOpacity = Math.max(0, 1 - p * 1.6);
      const introY = -p * 74;
      const introScale = 1 - p * 0.06;
      if (introElRef.current) {
        introElRef.current.style.opacity = introOpacity.toFixed(3);
        introElRef.current.style.transform = `translate3d(0, ${introY.toFixed(1)}px, 0) scale(${introScale.toFixed(3)})`;
      }

      const bouquetReveal = Math.max(0, Math.min(1, (p - 0.04) / 0.52));
      const bouquetY = (1 - bouquetReveal) * 56;
      const bouquetScale = 0.92 + bouquetReveal * 0.08;
      if (bouquetWrapRef.current) {
        bouquetWrapRef.current.style.opacity = Math.min(
          1,
          bouquetReveal * 1.45
        ).toFixed(3);
        bouquetWrapRef.current.style.transform = `translate3d(0, ${bouquetY.toFixed(1)}px, 0) scale(${bouquetScale.toFixed(3)})`;
      }

      riseLine(msgLine1Ref.current, p, 0.36, 0.7, 26);
      riseLine(msgLine2Ref.current, p, 0.46, 0.78, 24);
      riseLine(msgLine3Ref.current, p, 0.56, 0.86, 20);
      riseLine(msgNoteRef.current, p, 0.6, 0.88, 18);
      riseLine(msgSignRef.current, p, 0.64, 0.9, 18);

      // Staggered wave entrance for Row 1 + Row 2 interactive cards
      riseLine(card1Ref.current, p, 0.68, 0.92, 28);
      riseLine(card2Ref.current, p, 0.74, 0.96, 32);
      riseLine(card3Ref.current, p, 0.8, 1.0, 36);
      riseLine(quizCardRef.current, p, 0.82, 1.0, 34);
      riseLine(songCardRef.current, p, 0.84, 1.0, 36);
      riseLine(callCardRef.current, p, 0.86, 1.0, 38);
    };

    let ticking = false;
    let cachedBouquetSpan = 540;

    const measureScrollSpan = () => {
      const totalScrollable = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      cachedBouquetSpan = Math.min(
        totalScrollable,
        Math.max(window.innerHeight * 0.92, 540)
      );
    };

    const updateScroll = () => {
      const p = Math.max(0, Math.min(1, window.scrollY / cachedBouquetSpan));
      progressRef.current = p;
      applyParallaxDom(p);
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateScroll);
      }
    };

    const onResize = () => {
      measureScrollSpan();
      onScroll();
    };

    const onMouseMove = (e: MouseEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      parallaxRef.current.x = Math.max(-1, Math.min(1, nx));
      parallaxRef.current.y = Math.max(-1, Math.min(1, ny));
    };

    const onDeviceOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      const nx = Math.max(-1, Math.min(1, e.gamma / 28));
      const ny = Math.max(-1, Math.min(1, (e.beta - 45) / 28));
      parallaxRef.current.x = nx;
      parallaxRef.current.y = ny;
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("deviceorientation", onDeviceOrientation, {
      passive: true,
    });
    measureScrollSpan();
    updateScroll();

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("deviceorientation", onDeviceOrientation);
    };
  }, [recipientName]);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (!next) {
        void playerRef.current?.tryStartFromTimestamp();
      }
      playerRef.current?.setMuted(next);
      return next;
    });
  }, []);

  const handleResetHero = useCallback(() => {
    heroRef.current?.reset();
  }, []);

  const handleHeroInteract = useCallback(() => {
    setHasInteractedHero(true);
  }, []);

  const displayName = recipientName.trim();
  const batteryColor = getBatteryColor(batteryLevel);

  return (
    <main className={`relative min-h-[100dvh] w-full ${theme.mainBg}`}>
      {/* Adaptive Sage Matcha / Honey Butter / Forest Pine Sky Canvas */}
      <FireworksCanvas
        active={true}
        timeOfDay={timeOfDay}
        progressRef={progressRef}
        parallaxRef={parallaxRef}
      />

      {/* Top-right Quiet Adaptive Controls */}
      <div className="fixed top-[max(1rem,env(safe-area-inset-top))] right-[max(1rem,env(safe-area-inset-right))] z-20 flex items-center gap-2">
        {hasInteractedHero && (
          <button
            type="button"
            onClick={handleResetHero}
            aria-label="Kembalikan posisi foto 3D"
            className={`flex h-11 w-11 items-center justify-center rounded-full border transition-colors duration-200 active:scale-95 ${theme.resetBtn}`}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
            </svg>
          </button>
        )}

        <button
          type="button"
          onClick={handleToggleMute}
          aria-label={isMuted ? "Nyalakan musik" : "Matikan musik"}
          aria-pressed={isMuted}
          className={`flex h-11 w-11 items-center justify-center rounded-full border transition-colors duration-200 active:scale-95 ${theme.controlBtn}`}
        >
          {isMuted ? (
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              <line x1="22" y1="9" x2="16" y2="15" />
              <line x1="16" y1="9" x2="22" y2="15" />
            </svg>
          ) : (
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
          )}
        </button>
      </div>

      {/* Scrollable Parallax Content */}
      <div className="relative z-10">
        {/* Section 1: Time-Aware Opening Screen */}
        <section className="flex min-h-[100svh] flex-col items-center justify-center px-6 text-center">
          <div ref={introElRef} className="max-w-sm will-change-transform">
            <h1
              className={`font-serif text-[clamp(2.5rem,9vw,4.25rem)] leading-[1.06] tracking-[-0.02em] ${theme.heading}`}
            >
              {preset.introHeadline}
            </h1>
            <p
              className={`mt-4 text-base leading-relaxed sm:text-lg ${theme.subtext}`}
            >
              {preset.introSubtext}
            </p>

            <div
              className={`mt-12 flex flex-col items-center ${theme.mutedText}`}
              aria-hidden="true"
            >
              <svg
                className="animate-scroll-nudge h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 5v14" />
                <path d="m19 12-7 7-7-7" />
              </svg>
            </div>
          </div>
        </section>

        {/* Section 2: 3D Mini Sunflower & Baby's Breath Bouquet + Message + Interactive Cards */}
        <section className="flex min-h-[100svh] flex-col items-center justify-center px-4 pt-6 pb-[max(4rem,env(safe-area-inset-bottom))] text-center sm:px-6">
          <div
            ref={bouquetWrapRef}
            className="flex w-full max-w-md flex-col items-center will-change-transform"
            style={{ opacity: 0 }}
          >
            <Hero3DShowcase
              parallaxRef={parallaxRef}
              controllerRef={heroRef}
              onInteract={handleHeroInteract}
            />

            <p
              className={`mt-1 text-sm ${theme.mutedText}`}
              style={{
                opacity: hasInteractedHero ? 0 : 0.85,
                transitionProperty: "opacity",
                transitionDuration: "450ms",
              }}
            >
              Geser buat putar 3D, ketuk buat efek konfeti perayaan
            </p>
          </div>

          <div className="mt-5 max-w-sm overflow-x-clip px-2 sm:mt-6 sm:max-w-md">
            <h2
              ref={msgLine1Ref}
              className={`font-serif text-[clamp(2rem,7.2vw,3.25rem)] leading-[1.12] tracking-[-0.02em] will-change-transform ${theme.heading}`}
              style={{ opacity: 0 }}
            >
              {preset.bouquetHeadline}
            </h2>
            <p
              ref={msgLine2Ref}
              className={`mt-4 text-base leading-relaxed will-change-transform sm:text-lg ${theme.subtext}`}
              style={{ opacity: 0 }}
            >
              {preset.bouquetSubtext}
            </p>
            <p
              ref={msgLine3Ref}
              className={`mt-3 font-serif text-xl italic leading-relaxed will-change-transform sm:text-2xl ${theme.closingText}`}
              style={{ opacity: 0 }}
            >
              {preset.bouquetClosing}
            </p>
            <p
              ref={msgNoteRef}
              className={`mt-2.5 text-xs italic leading-relaxed will-change-transform sm:text-sm ${theme.mutedText}`}
              style={{ opacity: 0 }}
            >
              {preset.bouquetNote}
            </p>

            {displayName && (
              <p
                ref={msgSignRef}
                className={`mt-5 font-serif text-xl italic will-change-transform sm:text-2xl ${theme.signText}`}
                style={{ opacity: 0 }}
              >
                Buat Kak {displayName}
              </p>
            )}
          </div>

          {/* Interactive Cards: Horizontal 3-Column Bento on Desktop, Stacked on Mobile */}
          <div className="mt-10 grid w-full max-w-md grid-cols-1 items-stretch gap-4 sm:mt-12 lg:max-w-5xl lg:grid-cols-3 lg:gap-5">
            {/* Card 1: Battery Energy Slider */}
            <div
              ref={card1Ref}
              className="will-change-transform"
              style={{ opacity: 0 }}
            >
              <div
                className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded-2xl border px-5 py-6 text-center transition-transform duration-300 lg:hover:-translate-y-1 sm:px-6 ${theme.cardBg}`}
              >
                <CardFloralDecor variant="corners" />
                <div className="relative z-10">
                  <p
                    className={`font-serif text-2xl tracking-[-0.01em] ${theme.heading}`}
                  >
                    {preset.batteryPrompt}
                  </p>

                  {/* Visual Battery Bar */}
                  <div className="mt-5 flex items-center justify-center gap-1.5">
                    <div
                      className={`relative h-12 w-full max-w-[230px] overflow-hidden rounded-xl border-2 p-1 ${theme.batteryFrame}`}
                    >
                      <div
                        className="h-full rounded-lg"
                        style={{
                          width: `${Math.max(4, batteryLevel)}%`,
                          backgroundColor: batteryColor,
                          transitionProperty: "width, background-color",
                          transitionDuration: "180ms",
                        }}
                      />
                      <span
                        className={`pointer-events-none absolute inset-0 flex items-center justify-center text-sm font-semibold tabular-nums ${
                          batteryLevel >= 45
                            ? "text-white drop-shadow-xs"
                            : theme.heading
                        }`}
                      >
                        {batteryLevel}%
                      </span>
                    </div>
                    <div
                      className="h-5 w-1.5 rounded-r-sm opacity-60"
                      style={{ backgroundColor: batteryColor }}
                      aria-hidden="true"
                    />
                  </div>

                  <div className="mt-4 px-1">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={batteryLevel}
                      aria-label="Persentase baterai energi hari ini"
                      onChange={(e) => handleBatteryChange(Number(e.target.value))}
                      onPointerUp={() => commitBatteryNotification(batteryLevel)}
                      onTouchEnd={() => commitBatteryNotification(batteryLevel)}
                      onKeyUp={() => commitBatteryNotification(batteryLevel)}
                      className="battery-slider w-full"
                      style={{
                        color: batteryColor,
                        background: `linear-gradient(to right, ${batteryColor} 0%, ${batteryColor} ${batteryLevel}%, ${theme.sliderTrackBg} ${batteryLevel}%, ${theme.sliderTrackBg} 100%)`,
                        borderRadius: "9999px",
                        height: "10px",
                      }}
                    />
                  </div>
                </div>

                <div
                  aria-live="polite"
                  className={`relative z-10 mt-4 min-h-[2.75rem] border-t pt-3.5 text-center ${theme.divider}`}
                >
                  {hasAdjustedBattery ? (
                    <p className={`text-sm leading-relaxed ${theme.replyText}`}>
                      {getBatteryFeedback(batteryLevel)}
                    </p>
                  ) : (
                    <p className={`text-xs leading-relaxed ${theme.mutedText}`}>
                      Geser aja sesuai energi hari ini ya, Kak
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Card 2: Weather Forecast & Advice */}
            <div
              ref={card2Ref}
              className="will-change-transform"
              style={{ opacity: 0 }}
            >
              <WeatherWidget
                theme={theme}
                onWeatherChecked={handleWeatherChecked}
              />
            </div>

            {/* Card 3: Mini Check-in */}
            <div
              ref={card3Ref}
              className="will-change-transform"
              style={{ opacity: 0 }}
            >
              <div
                className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded-2xl border px-5 py-6 text-left transition-transform duration-300 lg:hover:-translate-y-1 sm:px-6 ${theme.cardBg}`}
              >
                <CardFloralDecor variant="diagonal" />
                <div className="relative z-10">
                  <p
                    className={`text-center font-serif text-2xl tracking-[-0.01em] ${theme.heading}`}
                  >
                    {preset.checkInPrompt}
                  </p>

                  <form
                    onSubmit={handleSubmitCheckIn}
                    className="mt-4 flex flex-col gap-2.5"
                  >
                    <textarea
                      rows={3}
                      value={checkInInput}
                      onChange={(e) => setCheckInInput(e.target.value)}
                      placeholder="Tulis aja di sini ya, Kak... misal pengen jajan, tidur seharian, atau mau cerita"
                      maxLength={140}
                      aria-label="Tulis apa yang lagi dibutuhkan sekarang"
                      className={`w-full resize-none rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed outline-none transition-colors duration-200 placeholder:opacity-60 ${theme.optionIdle}`}
                    />
                    <button
                      type="submit"
                      disabled={checkInInput.trim().length === 0}
                      className={`min-h-[44px] w-full rounded-xl border px-4 text-sm font-medium transition-colors duration-200 active:scale-[0.98] disabled:opacity-45 ${theme.optionSelected}`}
                    >
                      Kirim
                    </button>
                  </form>
                </div>

                <div
                  aria-live="polite"
                  className={`relative z-10 mt-4 min-h-[2.75rem] border-t pt-3.5 text-center ${theme.divider}`}
                >
                  {submittedCheckIn ? (
                    <div className="space-y-1">
                      <p className={`text-xs ${theme.mutedText}`}>
                        Terkirim: &ldquo;{submittedCheckIn}&rdquo;
                      </p>
                      <p className={`text-sm leading-relaxed ${theme.replyText}`}>
                        {getCheckInFeedback(submittedCheckIn)}
                      </p>
                    </div>
                  ) : (
                    <p className={`text-xs leading-relaxed ${theme.mutedText}`}>
                      Isi bebas aja ya, Kak, nanti langsung masuk notif
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Row 2: 4-Question Quiz + Titip Lagu + Call Center Cerita */}
          <div className="mt-4 grid w-full max-w-md grid-cols-1 items-stretch gap-4 lg:mt-5 lg:max-w-5xl lg:grid-cols-3 lg:gap-5">
            <div
              ref={quizCardRef}
              className="will-change-transform"
              style={{ opacity: 0 }}
            >
              <QuizWidget theme={theme} onSubmitAnswers={handleSubmitQuiz} />
            </div>

            <div
              ref={songCardRef}
              className="will-change-transform"
              style={{ opacity: 0 }}
            >
              <SongRequestWidget
                theme={theme}
                onSubmitSong={handleSubmitSong}
              />
            </div>

            <div
              ref={callCardRef}
              className="will-change-transform"
              style={{ opacity: 0 }}
            >
              <CallCenterWidget
                theme={theme}
                onAction={handleWhatsAppAction}
              />
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
