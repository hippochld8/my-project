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
  resolveTimeOfDay,
  SURPRISE_CONFIG,
  type TimeOfDay,
} from "../config";
import { SurpriseAudioPlayer } from "../lib/musicEngine";
import Bouquet3DCanvas, {
  type Bouquet3DController,
} from "./Bouquet3DCanvas";
import FireworksCanvas from "./FireworksCanvas";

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
}

const THEME_STYLES: Record<TimeOfDay, ThemeStyleTokens> = {
  morning: {
    mainBg: "bg-[#dcecf8] text-[#1d2c42]",
    heading: "text-[#1d2c42]",
    subtext: "text-[#475d78]",
    mutedText: "text-[#5b718c]",
    closingText: "text-[#9c6222]",
    signText: "text-[#6e5694]",
    controlBtn:
      "border-[#1d2c42]/12 bg-white/65 text-[#1d2c42] hover:bg-white/85",
    resetBtn:
      "border-[#1d2c42]/12 bg-white/65 text-[#475d78] hover:bg-white/85",
    cardBg: "border-[#1d2c42]/10 bg-white/60",
    optionIdle:
      "border-[#1d2c42]/10 bg-white/55 text-[#2d415c] hover:border-[#1d2c42]/22 hover:bg-white/85",
    optionSelected:
      "border-[#b8732a]/50 bg-[#f6e4c6]/70 text-[#1d2c42]",
    divider: "border-[#1d2c42]/10",
    replyText: "text-[#8a551c]",
  },
  afternoon: {
    mainBg: "bg-[#241e33] text-[#fbf3ea]",
    heading: "text-[#fbf3ea]",
    subtext: "text-[#e3d2d5]",
    mutedText: "text-[#cbb6bc]",
    closingText: "text-[#fbd09d]",
    signText: "text-[#e6cbf8]",
    controlBtn:
      "border-white/15 bg-white/[0.10] text-[#fbf3ea] hover:bg-white/[0.18]",
    resetBtn:
      "border-white/15 bg-white/[0.10] text-[#e3d2d5] hover:bg-white/[0.18]",
    cardBg: "border-white/14 bg-white/[0.07]",
    optionIdle:
      "border-white/12 bg-white/[0.05] text-[#eee0e2] hover:border-white/26 hover:bg-white/[0.11]",
    optionSelected:
      "border-[#fbd09d]/60 bg-[#fbd09d]/16 text-[#fbf3ea]",
    divider: "border-white/12",
    replyText: "text-[#fbd09d]",
  },
  night: {
    mainBg: "bg-[#121826] text-[#f4efe6]",
    heading: "text-[#f4efe6]",
    subtext: "text-[#b7bfd1]",
    mutedText: "text-[#98a3ba]",
    closingText: "text-[#f5d599]",
    signText: "text-[#d8c4f0]",
    controlBtn:
      "border-white/12 bg-white/[0.08] text-[#f4efe6] hover:bg-white/[0.15]",
    resetBtn:
      "border-white/12 bg-white/[0.08] text-[#d5dce8] hover:bg-white/[0.15]",
    cardBg: "border-white/10 bg-white/[0.04]",
    optionIdle:
      "border-white/10 bg-white/[0.03] text-[#ccd3e3] hover:border-white/22 hover:bg-white/[0.08]",
    optionSelected:
      "border-[#f5d599]/55 bg-[#f5d599]/14 text-[#f4efe6]",
    divider: "border-white/8",
    replyText: "text-[#f5d599]",
  },
};

export default function SurpriseExperience() {
  const [isMuted, setIsMuted] = useState(false);
  const [hasInteractedBouquet, setHasInteractedBouquet] = useState(false);
  const [selectedCheckInId, setSelectedCheckInId] = useState<string | null>(
    null
  );

  const playerRef = useRef<SurpriseAudioPlayer | null>(null);
  const progressRef = useRef(0);
  const parallaxRef = useRef({ x: 0, y: 0 });
  const bouquetRef = useRef<Bouquet3DController | null>(null);

  // Direct DOM refs for 60/120fps zero-rerender scroll parallax
  const introElRef = useRef<HTMLDivElement | null>(null);
  const bouquetWrapRef = useRef<HTMLDivElement | null>(null);
  const msgLine1Ref = useRef<HTMLHeadingElement | null>(null);
  const msgLine2Ref = useRef<HTMLParagraphElement | null>(null);
  const msgLine3Ref = useRef<HTMLParagraphElement | null>(null);
  const msgSignRef = useRef<HTMLParagraphElement | null>(null);
  const checkInRef = useRef<HTMLDivElement | null>(null);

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

  // Sync browser chrome theme-color & body background with active time of day
  useEffect(() => {
    document.body.style.backgroundColor = preset.themeColor;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", preset.themeColor);
    }
  }, [preset.themeColor]);

  // Preload audio & start immediately from 1:29 with fade-in (and silent unlock on first gesture if browser blocks autoplay)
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

    // Attempt immediate autoplay right on page open
    unlockAudio();

    // Silent fallback unlock on first touch, scroll, wheel, or key press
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

  // Scroll & tilt parallax directly via DOM refs (zero React re-renders)
  useEffect(() => {
    const cleanName = recipientName.trim();
    document.title = cleanName
      ? `Daily Reminder · Kak ${cleanName}`
      : "Daily Reminder";

    const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

    const slideLine = (
      el: HTMLElement | null,
      p: number,
      start: number,
      end: number,
      fromX: number
    ) => {
      if (!el) return;
      const raw = Math.max(0, Math.min(1, (p - start) / (end - start)));
      const e = easeOut(raw);
      const x = (1 - e) * fromX;
      el.style.opacity = e.toFixed(3);
      el.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
    };

    const applyParallaxDom = (p: number) => {
      const introOpacity = Math.max(0, 1 - p * 1.65);
      const introY = -p * 56;
      if (introElRef.current) {
        introElRef.current.style.opacity = introOpacity.toFixed(3);
        introElRef.current.style.transform = `translate3d(0, ${introY.toFixed(1)}px, 0)`;
      }

      const bouquetReveal = Math.max(0, Math.min(1, (p - 0.04) / 0.55));
      const bouquetY = (1 - bouquetReveal) * 44;
      if (bouquetWrapRef.current) {
        bouquetWrapRef.current.style.opacity = Math.min(
          1,
          bouquetReveal * 1.4
        ).toFixed(3);
        bouquetWrapRef.current.style.transform = `translate3d(0, ${bouquetY.toFixed(1)}px, 0)`;
      }

      slideLine(msgLine1Ref.current, p, 0.42, 0.78, -42);
      slideLine(msgLine2Ref.current, p, 0.52, 0.86, 42);
      slideLine(msgLine3Ref.current, p, 0.62, 0.94, -36);
      slideLine(msgSignRef.current, p, 0.7, 0.96, 30);

      if (checkInRef.current) {
        const rawCheck = Math.max(0, Math.min(1, (p - 0.74) / 0.26));
        const eCheck = easeOut(rawCheck);
        const yCheck = (1 - eCheck) * 20;
        checkInRef.current.style.opacity = eCheck.toFixed(3);
        checkInRef.current.style.transform = `translate3d(0, ${yCheck.toFixed(1)}px, 0)`;
      }
    };

    let ticking = false;
    const updateScroll = () => {
      const totalScrollable = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const bouquetScrollSpan = Math.min(
        totalScrollable,
        Math.max(window.innerHeight * 0.92, 540)
      );
      const p = Math.max(0, Math.min(1, window.scrollY / bouquetScrollSpan));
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
    window.addEventListener("resize", onScroll, { passive: true });
    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("deviceorientation", onDeviceOrientation, {
      passive: true,
    });
    updateScroll();

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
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

  return (
    <main className={`relative min-h-[100dvh] w-full ${theme.mainBg}`}>
      {/* Adaptive Morning / Sunset / Night Sky Canvas */}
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
            className={`flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-md transition-colors duration-200 active:scale-95 ${theme.resetBtn}`}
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
          className={`flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-md transition-colors duration-200 active:scale-95 ${theme.controlBtn}`}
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

        {/* Section 2: 3D Chamomile & Lavender Bouquet + Message + Mini Check-in */}
        <section className="flex min-h-[100svh] flex-col items-center justify-center px-4 pt-6 pb-[max(4rem,env(safe-area-inset-bottom))] text-center sm:px-6">
          <div
            ref={bouquetWrapRef}
            className="flex w-full max-w-[440px] flex-col items-center will-change-transform"
            style={{ opacity: 0 }}
          >
            <Bouquet3DCanvas
              progressRef={progressRef}
              parallaxRef={parallaxRef}
              controllerRef={bouquetRef}
              onInteract={handleBouquetInteract}
            />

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

          {/* Mini Check-in */}
          <div
            ref={checkInRef}
            className={`mt-10 w-full max-w-sm rounded-2xl border px-5 py-6 text-left backdrop-blur-md will-change-transform sm:mt-12 sm:max-w-md sm:px-6 ${theme.cardBg}`}
            style={{ opacity: 0 }}
          >
            <p
              className={`text-center font-serif text-2xl tracking-[-0.01em] ${theme.heading}`}
            >
              {preset.checkInPrompt}
            </p>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {preset.checkInOptions.map((option) => {
                const isSelected = selectedCheckInId === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setSelectedCheckInId(option.id)}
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

            <div
              aria-live="polite"
              className={`mt-4 min-h-[2.75rem] border-t pt-3.5 text-center ${theme.divider}`}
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
        </section>
      </div>
    </main>
  );
}
