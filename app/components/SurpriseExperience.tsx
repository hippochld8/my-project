"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  getBatteryFeedback,
  resolveTimeOfDay,
  SURPRISE_CONFIG,
  type CheckInOption,
  type TimeOfDay,
} from "../config";
import { SurpriseAudioPlayer } from "../lib/musicEngine";
import Bouquet3DCanvas, {
  type Bouquet3DController,
} from "./Bouquet3DCanvas";
import CallCenterWidget from "./CallCenterWidget";
import CardFloralDecor from "./CardFloralDecor";
import FireworksCanvas from "./FireworksCanvas";
import QuizWidget from "./QuizWidget";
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
    mainBg: "bg-[#cfe5f7] text-[#132238]",
    heading: "text-[#132238]",
    subtext: "text-[#3b526e]",
    mutedText: "text-[#546d8a]",
    closingText: "text-[#c45a3c]",
    signText: "text-[#2c5c8f]",
    controlBtn:
      "border-[#132238]/14 bg-white/85 text-[#132238] hover:bg-white",
    resetBtn:
      "border-[#132238]/14 bg-white/85 text-[#3b526e] hover:bg-white",
    cardBg: "border-[#132238]/12 bg-white/82 shadow-sm",
    optionIdle:
      "border-[#132238]/10 bg-white/55 text-[#1e3450] hover:border-[#132238]/24 hover:bg-white/85",
    optionSelected:
      "border-[#e06d4f]/55 bg-[#ffe4d6]/80 text-[#132238]",
    divider: "border-[#132238]/10",
    replyText: "text-[#b84c30]",
    batteryFrame: "border-[#132238]/22 bg-white/55",
    sliderTrackBg: "rgba(19, 34, 56, 0.14)",
  },
  afternoon: {
    mainBg: "bg-[#1e1c38] text-[#fff6ec]",
    heading: "text-[#fff6ec]",
    subtext: "text-[#e5d2d6]",
    mutedText: "text-[#ccb4be]",
    closingText: "text-[#ffbe85]",
    signText: "text-[#9ec5ff]",
    controlBtn:
      "border-white/16 bg-[#2a2244]/85 text-[#fff6ec] hover:bg-[#362c56]",
    resetBtn:
      "border-white/16 bg-[#2a2244]/85 text-[#e5d2d6] hover:bg-[#362c56]",
    cardBg: "border-white/14 bg-[#261f42]/80 shadow-sm",
    optionIdle:
      "border-white/12 bg-white/[0.05] text-[#f2e2e4] hover:border-white/26 hover:bg-white/[0.11]",
    optionSelected:
      "border-[#ffaa72]/65 bg-[#ff9b6a]/20 text-[#fff6ec]",
    divider: "border-white/12",
    replyText: "text-[#ffbe85]",
    batteryFrame: "border-white/24 bg-white/[0.06]",
    sliderTrackBg: "rgba(255, 255, 255, 0.16)",
  },
  night: {
    mainBg: "bg-[#0a1020] text-[#f5f3ee]",
    heading: "text-[#f5f3ee]",
    subtext: "text-[#b6c4dc]",
    mutedText: "text-[#8e9fba]",
    closingText: "text-[#ffb074]",
    signText: "text-[#8dc2ff]",
    controlBtn:
      "border-white/14 bg-[#121c36]/85 text-[#f5f3ee] hover:bg-[#1a2748]",
    resetBtn:
      "border-white/14 bg-[#121c36]/85 text-[#c8d5ea] hover:bg-[#1a2748]",
    cardBg: "border-white/12 bg-[#111a31]/82 shadow-sm",
    optionIdle:
      "border-white/10 bg-white/[0.03] text-[#d2dcf0] hover:border-white/22 hover:bg-white/[0.08]",
    optionSelected:
      "border-[#ff9f68]/60 bg-[#ff9f68]/16 text-[#f5f3ee]",
    divider: "border-white/10",
    replyText: "text-[#ffb87c]",
    batteryFrame: "border-white/22 bg-white/[0.05]",
    sliderTrackBg: "rgba(255, 255, 255, 0.14)",
  },
};

function getBatteryColor(level: number): string {
  if (level <= 20) return "#dc6b5a";
  if (level <= 50) return "#e2a43b";
  return "#6ca670";
}

export default function SurpriseExperience() {
  const [isMuted, setIsMuted] = useState(false);
  const [hasInteractedBouquet, setHasInteractedBouquet] = useState(false);
  const [selectedCheckInId, setSelectedCheckInId] = useState<string | null>(
    null
  );
  const [batteryLevel, setBatteryLevel] = useState<number>(60);
  const [hasAdjustedBattery, setHasAdjustedBattery] = useState(false);

  const playerRef = useRef<SurpriseAudioPlayer | null>(null);
  const progressRef = useRef(0);
  const parallaxRef = useRef({ x: 0, y: 0 });
  const bouquetRef = useRef<Bouquet3DController | null>(null);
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

  const selectedOption = useMemo(
    () =>
      preset.checkInOptions.find((opt) => opt.id === selectedCheckInId) ?? null,
    [preset.checkInOptions, selectedCheckInId]
  );

  const sendNotification = useCallback(
    (
      type: "battery" | "checkin" | "quiz" | "weather" | "whatsapp",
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

  const handleSelectCheckIn = useCallback(
    (option: CheckInOption) => {
      setSelectedCheckInId(option.id);
      sendNotification("checkin", option.label);
    },
    [sendNotification]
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

      // Staggered wave entrance for the 3 interactive cards + quiz & call center row
      riseLine(card1Ref.current, p, 0.68, 0.92, 28);
      riseLine(card2Ref.current, p, 0.74, 0.96, 32);
      riseLine(card3Ref.current, p, 0.8, 1.0, 36);
      riseLine(quizCardRef.current, p, 0.82, 1.0, 34);
      riseLine(callCardRef.current, p, 0.84, 1.0, 36);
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

  const handleResetBouquet = useCallback(() => {
    bouquetRef.current?.reset();
  }, []);

  const handleBouquetInteract = useCallback(() => {
    setHasInteractedBouquet(true);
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
        {hasInteractedBouquet && (
          <button
            type="button"
            onClick={handleResetBouquet}
            aria-label="Kembalikan posisi buket"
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
            className="flex w-full max-w-5xl flex-col items-center overflow-x-clip will-change-transform"
            style={{ opacity: 0 }}
          >
            <div className="flex w-full items-end justify-center">
              {/* Left Companion Bouquet (Blush Rose & Lavender) */}
              <div className="-mr-24 translate-y-4 -rotate-6 opacity-95 sm:-mr-16 md:-mr-8">
                <Bouquet3DCanvas
                  variant="left"
                  progressRef={progressRef}
                  parallaxRef={parallaxRef}
                />
              </div>

              {/* Center Main Interactive Bouquet (Sunset Rose & Sky-Blue Hydrangea) */}
              <div className="relative z-10">
                <Bouquet3DCanvas
                  variant="center"
                  progressRef={progressRef}
                  parallaxRef={parallaxRef}
                  controllerRef={bouquetRef}
                  onInteract={handleBouquetInteract}
                />
              </div>

              {/* Right Companion Bouquet (Butter-Cream Rose & Ice-Blue Hydrangea) */}
              <div className="-ml-24 translate-y-4 rotate-6 opacity-95 sm:-ml-16 md:-ml-8">
                <Bouquet3DCanvas
                  variant="right"
                  progressRef={progressRef}
                  parallaxRef={parallaxRef}
                />
              </div>
            </div>

            <p
              className={`mt-1 text-sm ${theme.mutedText}`}
              style={{
                opacity: hasInteractedBouquet ? 0 : 0.85,
                transitionProperty: "opacity",
                transitionDuration: "450ms",
              }}
            >
              Geser buat putar buket, ketuk buat hembusan kelopak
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

                  <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
                    {preset.checkInOptions.map((option) => {
                      const isSelected = selectedCheckInId === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => handleSelectCheckIn(option)}
                          aria-pressed={isSelected}
                          className={`min-h-[44px] rounded-xl border px-3.5 py-2.5 text-left text-sm leading-snug transition-colors duration-200 active:scale-[0.98] ${
                            isSelected ? theme.optionSelected : theme.optionIdle
                          }`}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div
                  aria-live="polite"
                  className={`relative z-10 mt-4 min-h-[2.75rem] border-t pt-3.5 text-center ${theme.divider}`}
                >
                  {selectedOption ? (
                    <p
                      key={selectedOption.id}
                      className={`text-sm leading-relaxed ${theme.replyText}`}
                    >
                      {selectedOption.reply}
                    </p>
                  ) : (
                    <p className={`text-xs leading-relaxed ${theme.mutedText}`}>
                      Pilih salah satu aja ya, Kak
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Row 2: 4-Question Quiz + Call Center Cerita */}
          <div className="mt-4 grid w-full max-w-md grid-cols-1 items-stretch gap-4 lg:mt-5 lg:max-w-5xl lg:grid-cols-2 lg:gap-5">
            <div
              ref={quizCardRef}
              className="will-change-transform"
              style={{ opacity: 0 }}
            >
              <QuizWidget theme={theme} onSubmitAnswers={handleSubmitQuiz} />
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
