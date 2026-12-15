"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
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
import CareCheckWidget from "./CareCheckWidget";
import CheerButtonWidget from "./CheerButtonWidget";
import FireworksCanvas from "./FireworksCanvas";
import Hero3DShowcase, { type Hero3DController } from "./Hero3DShowcase";
import HopeCapsuleWidget from "./HopeCapsuleWidget";
import MoodColorWidget from "./MoodColorWidget";
import QuickNavSidebar from "./QuickNavSidebar";
import QuizWidget from "./QuizWidget";
import SecretEnvelopeWidget from "./SecretEnvelopeWidget";
import SongRequestWidget from "./SongRequestWidget";
import Tilt3DCard from "./Tilt3DCard";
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
    mainBg: "bg-[#2b82e3] text-[#0f2447]",
    heading: "text-[#0f2447]",
    subtext: "text-[#1e3a68]",
    mutedText: "text-[#35568a]",
    closingText: "text-[#b87300]",
    signText: "text-[#164b9e]",
    controlBtn:
      "border-[#0f2447]/15 bg-white/88 text-[#0f2447] hover:bg-white",
    resetBtn:
      "border-[#0f2447]/15 bg-white/88 text-[#1e3a68] hover:bg-white",
    cardBg: "border-[#0f2447]/12 bg-white/86 shadow-sm",
    optionIdle:
      "border-[#0f2447]/14 bg-white/80 text-[#0f2447] hover:border-[#2563eb]/45 hover:bg-white",
    optionSelected:
      "border-[#eab308]/80 bg-[#fde047]/35 text-[#0f2447]",
    divider: "border-[#0f2447]/12",
    replyText: "text-[#b46900]",
    batteryFrame: "border-[#0f2447]/22 bg-white/75",
    sliderTrackBg: "rgba(15, 36, 71, 0.14)",
  },
  afternoon: {
    mainBg: "bg-[#16489a] text-[#fffdf5]",
    heading: "text-[#fffdf5]",
    subtext: "text-[#e6f0ff]",
    mutedText: "text-[#c4daf8]",
    closingText: "text-[#ffe066]",
    signText: "text-[#93d5ff]",
    controlBtn:
      "border-white/20 bg-[#102c60]/85 text-[#fffdf5] hover:bg-[#173c7e]",
    resetBtn:
      "border-white/20 bg-[#102c60]/85 text-[#e6f0ff] hover:bg-[#173c7e]",
    cardBg: "border-white/18 bg-[#0e2754]/82 shadow-sm",
    optionIdle:
      "border-white/16 bg-white/[0.08] text-[#f2f7ff] hover:border-[#ffe066]/55 hover:bg-white/[0.14]",
    optionSelected:
      "border-[#ffe066]/80 bg-[#ffd60a]/24 text-[#fffdf5]",
    divider: "border-white/16",
    replyText: "text-[#ffe066]",
    batteryFrame: "border-white/26 bg-white/[0.08]",
    sliderTrackBg: "rgba(255, 255, 255, 0.2)",
  },
  night: {
    mainBg: "bg-[#0b1c40] text-[#f7f9ff]",
    heading: "text-[#f7f9ff]",
    subtext: "text-[#cddcf5]",
    mutedText: "text-[#9cb4dc]",
    closingText: "text-[#ffd84d]",
    signText: "text-[#7dd3fc]",
    controlBtn:
      "border-white/16 bg-[#0d1f45]/88 text-[#f7f9ff] hover:bg-[#152e63]",
    resetBtn:
      "border-white/16 bg-[#0d1f45]/88 text-[#cddcf5] hover:bg-[#152e63]",
    cardBg: "border-white/14 bg-[#0c1d3e]/84 shadow-sm",
    optionIdle:
      "border-white/14 bg-white/[0.05] text-[#e6f0ff] hover:border-[#ffd84d]/50 hover:bg-white/[0.11]",
    optionSelected:
      "border-[#ffd84d]/75 bg-[#ffd60a]/20 text-[#f7f9ff]",
    divider: "border-white/14",
    replyText: "text-[#ffd84d]",
    batteryFrame: "border-white/24 bg-white/[0.07]",
    sliderTrackBg: "rgba(255, 255, 255, 0.16)",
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
  const lenisRef = useRef<Lenis | null>(null);
  const progressRef = useRef(0);
  const parallaxRef = useRef({ x: 0, y: 0 });
  const heroRef = useRef<Hero3DController | null>(null);
  const lastNotifiedBatteryRef = useRef<number | null>(null);
  const batteryNotifyTimerRef = useRef<number | null>(null);

  // Direct DOM refs for GSAP ScrollTrigger + Lenis 3D parallax
  const mainRef = useRef<HTMLElement | null>(null);
  const section1Ref = useRef<HTMLElement | null>(null);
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
  const envelopeCardRef = useRef<HTMLDivElement | null>(null);
  const careCardRef = useRef<HTMLDivElement | null>(null);
  const capsuleCardRef = useRef<HTMLDivElement | null>(null);
  const moodCardRef = useRef<HTMLDivElement | null>(null);
  const cheerCardRef = useRef<HTMLDivElement | null>(null);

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
      type:
        | "visit"
        | "battery"
        | "checkin"
        | "quiz"
        | "weather"
        | "whatsapp"
        | "song"
        | "cheer"
        | "envelope"
        | "capsule"
        | "care"
        | "mood",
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

  const handleCheerTap = useCallback(
    (summary: string) => {
      sendNotification("cheer", summary);
    },
    [sendNotification]
  );

  const handleOpenEnvelope = useCallback(
    (summary: string) => {
      sendNotification("envelope", summary);
    },
    [sendNotification]
  );

  const handleUpdateCare = useCallback(
    (summary: string) => {
      sendNotification("care", summary);
    },
    [sendNotification]
  );

  const handleSelectMood = useCallback(
    (moodLabel: string) => {
      sendNotification("mood", moodLabel);
    },
    [sendNotification]
  );

  const handleSaveHope = useCallback(
    (hopeText: string) => {
      sendNotification("capsule", hopeText);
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

  // Send a single notification per session when she opens the web page
  useEffect(() => {
    try {
      const key = "daily-reminder-visit-notified";
      if (window.sessionStorage.getItem(key)) return;
      window.sessionStorage.setItem(key, "1");
    } catch {
      // Proceed even if sessionStorage is restricted
    }
    sendNotification("visit", "Web dibuka");
  }, [sendNotification]);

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

  // Lenis smooth scroll + GSAP ScrollTrigger 3D parallax (frame-locked, zero jitter)
  useEffect(() => {
    const cleanName = recipientName.trim();
    document.title = cleanName
      ? `Daily Reminder · Kak ${cleanName}`
      : "Daily Reminder";

    gsap.registerPlugin(ScrollTrigger);

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const lenis = reducedMotion
      ? null
      : new Lenis({
          duration: 1.1,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
          syncTouch: false,
        });

    const onLenisScroll = () => {
      ScrollTrigger.update();
    };
    const onGsapTick = (time: number) => {
      lenis?.raf(time * 1000);
    };

    if (lenis) {
      lenisRef.current = lenis;
      lenis.on("scroll", onLenisScroll);
      gsap.ticker.add(onGsapTick);
      gsap.ticker.lagSmoothing(0);
    }

    const ctx = gsap.context(() => {
      // Master scroll progress tracker synced with Lenis for 3D bouquet & background canvas
      ScrollTrigger.create({
        trigger: mainRef.current,
        start: "top top",
        end: () => `+=${Math.max(window.innerHeight * 0.92, 540)}`,
        scrub: true,
        onUpdate: (self) => {
          progressRef.current = self.progress;
        },
      });

      if (reducedMotion) {
        const allEls = [
          introElRef.current,
          bouquetWrapRef.current,
          msgLine1Ref.current,
          msgLine2Ref.current,
          msgLine3Ref.current,
          msgNoteRef.current,
          msgSignRef.current,
          card1Ref.current,
          card2Ref.current,
          card3Ref.current,
          quizCardRef.current,
          songCardRef.current,
          callCardRef.current,
          envelopeCardRef.current,
          careCardRef.current,
          capsuleCardRef.current,
          moodCardRef.current,
          cheerCardRef.current,
        ].filter(Boolean);
        gsap.set(allEls, { opacity: 1, y: 0, rotateX: 0, scale: 1 });
        progressRef.current = 1;
        return;
      }

      // Section 1 Intro: 3D parallax lift-out on scroll (initial load reveal handled by CSS animate-flip-in-3d)
      if (introElRef.current && section1Ref.current) {
        gsap.fromTo(
          introElRef.current,
          {
            y: 0,
            rotateX: 0,
            scale: 1,
            opacity: 1,
            transformPerspective: 1000,
          },
          {
            y: -82,
            rotateX: 16,
            scale: 0.9,
            opacity: 0,
            transformPerspective: 1000,
            ease: "none",
            scrollTrigger: {
              trigger: section1Ref.current,
              start: "top top",
              end: "bottom 25%",
              scrub: 0.6,
            },
          }
        );
      }

      // 3D Bouquet Stage: smooth scrubbed 3D perspective entrance
      if (bouquetWrapRef.current) {
        gsap.fromTo(
          bouquetWrapRef.current,
          {
            y: 56,
            rotateX: 14,
            scale: 0.9,
            opacity: 0,
            transformPerspective: 1100,
          },
          {
            y: 0,
            rotateX: 0,
            scale: 1,
            opacity: 1,
            ease: "power2.out",
            scrollTrigger: {
              trigger: bouquetWrapRef.current,
              start: "top 95%",
              end: "top 35%",
              scrub: 0.65,
            },
          }
        );
      }

      // Message lines: staggered 3D perspective rise
      const messageEls = [
        msgLine1Ref.current,
        msgLine2Ref.current,
        msgLine3Ref.current,
        msgNoteRef.current,
        msgSignRef.current,
      ].filter((el): el is HTMLHeadingElement | HTMLParagraphElement =>
        Boolean(el)
      );

      messageEls.forEach((el, idx) => {
        gsap.fromTo(
          el,
          {
            y: 34 + idx * 4,
            rotateX: 18,
            scale: 0.94,
            opacity: 0,
            transformPerspective: 1000,
          },
          {
            y: 0,
            rotateX: 0,
            scale: 1,
            opacity: 1,
            duration: 0.75,
            ease: "power3.out",
            scrollTrigger: {
              trigger: el,
              start: "top 90%",
              end: "bottom 8%",
              toggleActions: "play reverse play reverse",
            },
          }
        );
      });

      // All 6 interactive cards: pronounced 3D perspective flip-in entrance
      const cardEls = [
        card1Ref.current,
        card2Ref.current,
        card3Ref.current,
        quizCardRef.current,
        songCardRef.current,
        callCardRef.current,
        envelopeCardRef.current,
        careCardRef.current,
        capsuleCardRef.current,
        moodCardRef.current,
        cheerCardRef.current,
      ].filter((el): el is HTMLDivElement => Boolean(el));

      cardEls.forEach((el, idx) => {
        const colOffset = (idx % 3) - 1; // -1 left, 0 center, +1 right
        gsap.fromTo(
          el,
          {
            y: 70,
            rotateX: 26,
            rotateY: colOffset * -12,
            scale: 0.88,
            opacity: 0,
            transformPerspective: 1000,
          },
          {
            y: 0,
            rotateX: 0,
            rotateY: 0,
            scale: 1,
            opacity: 1,
            duration: 0.85,
            delay: (idx % 3) * 0.09,
            ease: "back.out(1.2)",
            scrollTrigger: {
              trigger: el,
              start: "top 88%",
              end: "bottom 8%",
              toggleActions: "play reverse play reverse",
            },
          }
        );
      });

      ScrollTrigger.refresh();
    }, mainRef);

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

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("deviceorientation", onDeviceOrientation, {
      passive: true,
    });

    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("deviceorientation", onDeviceOrientation);
      ctx.revert();
      if (lenis) {
        lenisRef.current = null;
        gsap.ticker.remove(onGsapTick);
        lenis.off("scroll", onLenisScroll);
        lenis.destroy();
      }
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

  const handleNavigateSection = useCallback((targetId: string) => {
    const el = document.getElementById(targetId);
    if (!el) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset: -76, duration: 1.0 });
    } else {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, []);

  const displayName = recipientName.trim();
  const batteryColor = getBatteryColor(batteryLevel);

  return (
    <main ref={mainRef} className={`relative min-h-[100dvh] w-full ${theme.mainBg}`}>
      {/* Adaptive Sage Matcha / Honey Butter / Forest Pine Sky Canvas */}
      <FireworksCanvas
        active={true}
        timeOfDay={timeOfDay}
        progressRef={progressRef}
        parallaxRef={parallaxRef}
      />

      {/* Top-left Quick Navigation Sidebar Menu */}
      <QuickNavSidebar theme={theme} onNavigate={handleNavigateSection} />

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
        <section
          ref={section1Ref}
          className="flex min-h-[100svh] flex-col items-center justify-center px-6 text-center"
        >
          <div ref={introElRef} className="max-w-sm will-change-transform">
            <div className="animate-flip-in-3d">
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
          </div>
        </section>

        {/* Section 2: 3D Mini Sunflower & Baby's Breath Bouquet + Message + Interactive Cards */}
        <section className="flex min-h-[100svh] flex-col items-center justify-center px-4 pt-6 pb-[max(4rem,env(safe-area-inset-bottom))] text-center sm:px-6">
          <div
            id="sec-hero"
            ref={bouquetWrapRef}
            className="flex w-full max-w-md flex-col items-center will-change-transform"
          >
            <Hero3DShowcase
              progressRef={progressRef}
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
              Geser buat putar 3D, ketuk buat ganti warna buket & efek love
            </p>
          </div>

          <div className="mt-5 max-w-sm overflow-x-clip px-2 sm:mt-6 sm:max-w-md">
            <h2
              ref={msgLine1Ref}
              className={`font-serif text-[clamp(2rem,7.2vw,3.25rem)] leading-[1.12] tracking-[-0.02em] will-change-transform ${theme.heading}`}
            >
              {preset.bouquetHeadline}
            </h2>
            <p
              ref={msgLine2Ref}
              className={`mt-4 text-base leading-relaxed will-change-transform sm:text-lg ${theme.subtext}`}
            >
              {preset.bouquetSubtext}
            </p>
            <p
              ref={msgLine3Ref}
              className={`mt-3 font-serif text-xl italic leading-relaxed will-change-transform sm:text-2xl ${theme.closingText}`}
            >
              {preset.bouquetClosing}
            </p>
            <p
              ref={msgNoteRef}
              className={`mt-2.5 text-xs italic leading-relaxed will-change-transform sm:text-sm ${theme.mutedText}`}
            >
              {preset.bouquetNote}
            </p>

            {displayName && (
              <p
                ref={msgSignRef}
                className={`mt-5 font-serif text-xl italic will-change-transform sm:text-2xl ${theme.signText}`}
              >
                Buat Kak {displayName}
              </p>
            )}
          </div>

          {/* Interactive Cards: Horizontal 3-Column Bento on Desktop, Stacked on Mobile */}
          <div className="mt-10 grid w-full max-w-md grid-cols-1 items-stretch gap-4 sm:mt-12 lg:max-w-5xl lg:grid-cols-3 lg:gap-5">
            {/* Card 1: Battery Energy Slider */}
            <div
              id="sec-battery"
              ref={card1Ref}
              className="will-change-transform"
            >
              <Tilt3DCard>
                <div
                  className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded-2xl border px-5 py-6 text-center sm:px-6 ${theme.cardBg}`}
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
                    <p
                      key={Math.floor(batteryLevel / 20)}
                      className={`animate-flip-in-3d text-sm leading-relaxed ${theme.replyText}`}
                    >
                      {getBatteryFeedback(batteryLevel)}
                    </p>
                  ) : (
                    <p className={`text-xs leading-relaxed ${theme.mutedText}`}>
                      Geser aja sesuai energi hari ini ya, Kak
                    </p>
                  )}
                </div>
              </div>
              </Tilt3DCard>
            </div>

            {/* Card 2: Weather Forecast & Advice */}
            <div
              id="sec-weather"
              ref={card2Ref}
              className="will-change-transform"
            >
              <Tilt3DCard>
                <WeatherWidget
                  theme={theme}
                  onWeatherChecked={handleWeatherChecked}
                />
              </Tilt3DCard>
            </div>

            {/* Card 3: Mini Check-in */}
            <div
              id="sec-checkin"
              ref={card3Ref}
              className="will-change-transform"
            >
              <Tilt3DCard>
                <div
                  className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded-2xl border px-5 py-6 text-left sm:px-6 ${theme.cardBg}`}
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
                    <div
                      key={submittedCheckIn}
                      className="animate-flip-in-3d space-y-1"
                    >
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
              </Tilt3DCard>
            </div>
          </div>

          {/* Row 2: 4-Question Quiz + Titip Lagu + Call Center Cerita */}
          <div className="mt-4 grid w-full max-w-md grid-cols-1 items-stretch gap-4 lg:mt-5 lg:max-w-5xl lg:grid-cols-3 lg:gap-5">
            <div
              id="sec-quiz"
              ref={quizCardRef}
              className="will-change-transform"
            >
              <Tilt3DCard>
                <QuizWidget theme={theme} onSubmitAnswers={handleSubmitQuiz} />
              </Tilt3DCard>
            </div>

            <div
              id="sec-song"
              ref={songCardRef}
              className="will-change-transform"
            >
              <Tilt3DCard>
                <SongRequestWidget
                  theme={theme}
                  onSubmitSong={handleSubmitSong}
                />
              </Tilt3DCard>
            </div>

            <div
              id="sec-call"
              ref={callCardRef}
              className="will-change-transform"
            >
              <Tilt3DCard>
                <CallCenterWidget
                  theme={theme}
                  onAction={handleWhatsAppAction}
                />
              </Tilt3DCard>
            </div>
          </div>

          {/* Row 3: Personal Care Row (Amplop Surat 3D + Mini Care Check + Kapsul Harapan) */}
          <div className="mt-4 grid w-full max-w-md grid-cols-1 items-stretch gap-4 lg:mt-5 lg:max-w-5xl lg:grid-cols-3 lg:gap-5">
            <div id="sec-envelope" ref={envelopeCardRef} className="will-change-transform">
              <Tilt3DCard>
                <SecretEnvelopeWidget
                  theme={theme}
                  onOpenEnvelope={handleOpenEnvelope}
                />
              </Tilt3DCard>
            </div>

            <div id="sec-care" ref={careCardRef} className="will-change-transform">
              <Tilt3DCard>
                <CareCheckWidget
                  theme={theme}
                  onUpdateCare={handleUpdateCare}
                />
              </Tilt3DCard>
            </div>

            <div id="sec-capsule" ref={capsuleCardRef} className="will-change-transform">
              <Tilt3DCard>
                <HopeCapsuleWidget
                  theme={theme}
                  onSaveHope={handleSaveHope}
                />
              </Tilt3DCard>
            </div>
          </div>

          {/* Row 4: Warna Mood Hari Ini + Tombol Butuh Semangat! */}
          <div className="mt-4 grid w-full max-w-md grid-cols-1 items-stretch gap-4 lg:mt-5 lg:max-w-4xl lg:grid-cols-2 lg:gap-5">
            <div id="sec-mood" ref={moodCardRef} className="will-change-transform">
              <Tilt3DCard>
                <MoodColorWidget
                  theme={theme}
                  onSelectMood={handleSelectMood}
                />
              </Tilt3DCard>
            </div>

            <div id="sec-cheer" ref={cheerCardRef} className="will-change-transform">
              <Tilt3DCard>
                <CheerButtonWidget theme={theme} onCheerTap={handleCheerTap} />
              </Tilt3DCard>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
