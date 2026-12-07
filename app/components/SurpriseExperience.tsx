"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { SURPRISE_CONFIG } from "../config";
import { SurpriseAudioPlayer } from "../lib/musicEngine";
import Bouquet3DCanvas, {
  type Bouquet3DController,
} from "./Bouquet3DCanvas";
import FireworksCanvas from "./FireworksCanvas";

const subscribeNoop = () => () => {};
const getSearchSnapshot = () => window.location.search;
const getServerSearchSnapshot = () => "";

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
      SURPRISE_CONFIG.checkInOptions.find(
        (opt) => opt.id === selectedCheckInId
      ) ?? null,
    [selectedCheckInId]
  );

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
      window.removeEventListener("scroll", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
    };

    // Attempt immediate autoplay right on page open
    unlockAudio();
    const retryTimer = window.setTimeout(unlockAudio, 260);

    // Silent fallback unlock on first interaction for mobile browsers with strict autoplay rules
    window.addEventListener("pointerdown", unlockAudio, { passive: true });
    window.addEventListener("pointerup", unlockAudio, { passive: true });
    window.addEventListener("touchstart", unlockAudio, { passive: true });
    window.addEventListener("touchend", unlockAudio, { passive: true });
    window.addEventListener("click", unlockAudio, { passive: true });
    window.addEventListener("scroll", unlockAudio, { passive: true });
    window.addEventListener("keydown", unlockAudio, { passive: true });

    return () => {
      window.clearTimeout(retryTimer);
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
      // Base the 0..1 bouquet reveal on the first viewport transition so the bouquet
      // finishes blooming cleanly before the user scrolls down to the Mini Check-in.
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
    <main className="relative min-h-[100dvh] w-full bg-[#121826] text-[#f4efe6]">
      {/* Calm Midnight Navy-Slate Night Sky, Warm Fireflies & Slow Shooting Stars */}
      <FireworksCanvas
        active={true}
        progressRef={progressRef}
        parallaxRef={parallaxRef}
      />

      {/* Top-right Quiet Dark-Glass Controls */}
      <div className="fixed top-[max(1rem,env(safe-area-inset-top))] right-[max(1rem,env(safe-area-inset-right))] z-20 flex items-center gap-2">
        {hasInteractedBouquet && (
          <button
            type="button"
            onClick={handleResetBouquet}
            aria-label="Kembalikan posisi buket"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/12 bg-white/[0.08] text-[#d5dce8] backdrop-blur-md transition-colors duration-200 hover:bg-white/[0.15] active:scale-95"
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
          className="flex h-11 w-11 items-center justify-center rounded-full border border-white/12 bg-white/[0.08] text-[#f4efe6] backdrop-blur-md transition-colors duration-200 hover:bg-white/[0.15] active:scale-95"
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
        {/* Section 1: Calm Evening Opening Screen */}
        <section className="flex min-h-[100svh] flex-col items-center justify-center px-6 text-center">
          <div ref={introElRef} className="max-w-sm will-change-transform">
            <h1 className="font-serif text-[clamp(2.5rem,9vw,4.25rem)] leading-[1.06] tracking-[-0.02em] text-[#f4efe6]">
              {SURPRISE_CONFIG.introHeadline}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-[#b7bfd1] sm:text-lg">
              {SURPRISE_CONFIG.introSubtext}
            </p>

            <div
              className="mt-12 flex flex-col items-center text-[#9ba5bc]"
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
              className="mt-1 text-sm text-[#98a3ba]"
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
              className="font-serif text-[clamp(2rem,7.2vw,3.25rem)] leading-[1.12] tracking-[-0.02em] text-[#f4efe6] will-change-transform"
              style={{ opacity: 0 }}
            >
              {SURPRISE_CONFIG.bouquetHeadline}
            </h2>
            <p
              ref={msgLine2Ref}
              className="mt-4 text-base leading-relaxed text-[#b7bfd1] will-change-transform sm:text-lg"
              style={{ opacity: 0 }}
            >
              {SURPRISE_CONFIG.bouquetSubtext}
            </p>
            <p
              ref={msgLine3Ref}
              className="mt-3 font-serif text-xl italic leading-relaxed text-[#f5d599] will-change-transform sm:text-2xl"
              style={{ opacity: 0 }}
            >
              {SURPRISE_CONFIG.bouquetClosing}
            </p>

            {displayName && (
              <p
                ref={msgSignRef}
                className="mt-5 font-serif text-xl italic text-[#d8c4f0] will-change-transform sm:text-2xl"
                style={{ opacity: 0 }}
              >
                Buat Kak {displayName}
              </p>
            )}
          </div>

          {/* Mini Check-in */}
          <div
            ref={checkInRef}
            className="mt-10 w-full max-w-sm rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-6 text-left backdrop-blur-md will-change-transform sm:mt-12 sm:max-w-md sm:px-6"
            style={{ opacity: 0 }}
          >
            <p className="text-center font-serif text-2xl tracking-[-0.01em] text-[#f4efe6]">
              {SURPRISE_CONFIG.checkInPrompt}
            </p>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {SURPRISE_CONFIG.checkInOptions.map((option) => {
                const isSelected = selectedCheckInId === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setSelectedCheckInId(option.id)}
                    aria-pressed={isSelected}
                    className={`min-h-[44px] rounded-xl border px-3.5 py-2.5 text-left text-sm leading-snug transition-colors duration-200 active:scale-[0.98] ${
                      isSelected
                        ? "border-[#f5d599]/55 bg-[#f5d599]/14 text-[#f4efe6]"
                        : "border-white/10 bg-white/[0.03] text-[#ccd3e3] hover:border-white/22 hover:bg-white/[0.08]"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            <div
              aria-live="polite"
              className="mt-4 min-h-[2.75rem] border-t border-white/8 pt-3.5 text-center"
            >
              {selectedOption ? (
                <p
                  key={selectedOption.id}
                  className="text-sm leading-relaxed text-[#f5d599]"
                >
                  {selectedOption.reply}
                </p>
              ) : (
                <p className="text-xs leading-relaxed text-[#8d98b0]">
                  Pilih salah satu aja buat tutup hari ini
                </p>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
