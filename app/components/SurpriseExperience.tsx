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

type Phase = "error" | "loading" | "revealed";

const subscribeNoop = () => () => {};
const getSearchSnapshot = () => window.location.search;
const getServerSearchSnapshot = () => "";

export default function SurpriseExperience() {
  const [phase, setPhase] = useState<Phase>("error");
  const [errorLayerVisible, setErrorLayerVisible] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [hasInteractedBouquet, setHasInteractedBouquet] = useState(false);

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

  useEffect(() => {
    const player = new SurpriseAudioPlayer(
      SURPRISE_CONFIG.audioUrl,
      SURPRISE_CONFIG.audioStartSeconds,
      SURPRISE_CONFIG.audioLoopEndSeconds
    );
    playerRef.current = player;
    return () => {
      player.dispose();
      playerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (phase !== "revealed") {
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = "";
      };
    }

    document.body.style.overflow = "";
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });

    const cleanName = recipientName.trim();
    document.title = cleanName ? `Buat Kak ${cleanName}` : "Buat Kakak";

    const tHideError = window.setTimeout(() => {
      setErrorLayerVisible(false);
    }, 680);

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
      slideLine(msgSignRef.current, p, 0.72, 0.98, 30);
    };

    let ticking = false;
    const updateScroll = () => {
      const maxScroll = Math.max(
        window.innerHeight * 0.85,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const p = Math.max(0, Math.min(1, window.scrollY / maxScroll));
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
    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("deviceorientation", onDeviceOrientation, {
      passive: true,
    });
    updateScroll();

    return () => {
      window.clearTimeout(tHideError);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("deviceorientation", onDeviceOrientation);
    };
  }, [phase, recipientName]);

  const handleRetryClick = useCallback(() => {
    if (phase !== "error") return;

    playerRef.current?.startFromTimestamp();

    setPhase("loading");
    window.setTimeout(() => {
      setPhase("revealed");
    }, 700);
  }, [phase]);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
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
    <main className="relative min-h-[100dvh] w-full bg-[#050508] text-[#f5f2eb]">
      {phase === "revealed" && (
        <div className="relative min-h-[100dvh] w-full">
          <FireworksCanvas
            active={phase === "revealed"}
            progressRef={progressRef}
            parallaxRef={parallaxRef}
          />

          <div className="fixed top-[max(1rem,env(safe-area-inset-top))] right-[max(1rem,env(safe-area-inset-right))] z-20 flex items-center gap-2">
            {hasInteractedBouquet && (
              <button
                type="button"
                onClick={handleResetBouquet}
                aria-label="Kembalikan posisi buket"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.08] text-[#d4d2dc] backdrop-blur-md transition-colors duration-200 hover:bg-white/15 active:scale-95"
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
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.08] text-[#f5f2eb] backdrop-blur-md transition-colors duration-200 hover:bg-white/15 active:scale-95"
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

          <div className="relative z-10">
            <section className="flex min-h-[100svh] flex-col items-center justify-center px-6 text-center">
              <div ref={introElRef} className="max-w-sm will-change-transform">
                <h1 className="font-serif text-[clamp(2.5rem,9vw,4.25rem)] leading-[1.06] tracking-[-0.02em] text-[#f5f2eb]">
                  {SURPRISE_CONFIG.stillErrorHeadline}
                </h1>
                <p className="mt-4 text-base leading-relaxed text-[#a8a6b0] sm:text-lg">
                  {SURPRISE_CONFIG.stillErrorSubtext}
                </p>

                <div
                  className="mt-12 flex justify-center text-[#a8a6b0]"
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

            <section className="flex min-h-[100svh] flex-col items-center justify-center px-4 pt-6 pb-[max(3rem,env(safe-area-inset-bottom))] text-center sm:px-6">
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
                  className="mt-1 text-sm text-[#a8a6b0]"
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
                  className="font-serif text-[clamp(2rem,7.2vw,3.25rem)] leading-[1.12] tracking-[-0.02em] text-[#f5f2eb] will-change-transform"
                  style={{ opacity: 0 }}
                >
                  {SURPRISE_CONFIG.bouquetHeadline}
                </h2>
                <p
                  ref={msgLine2Ref}
                  className="mt-4 text-base leading-relaxed text-[#c6c4ce] will-change-transform sm:text-lg"
                  style={{ opacity: 0 }}
                >
                  {SURPRISE_CONFIG.bouquetSubtext}
                </p>
                <p
                  ref={msgLine3Ref}
                  className="mt-3 text-base italic leading-relaxed text-[#e8d5db] will-change-transform sm:text-lg"
                  style={{ opacity: 0 }}
                >
                  {SURPRISE_CONFIG.bouquetClosing}
                </p>

                {displayName && (
                  <p
                    ref={msgSignRef}
                    className="mt-6 font-serif text-xl italic text-[#f3c6d0] will-change-transform sm:text-2xl"
                    style={{ opacity: 0 }}
                  >
                    Buat Kak {displayName}
                  </p>
                )}
              </div>
            </section>
          </div>
        </div>
      )}

      {errorLayerVisible && (
        <div
          className="fixed inset-0 z-30 flex flex-col justify-center bg-[#202124] px-6 py-10 sm:px-12"
          style={{
            opacity: phase === "revealed" ? 0 : 1,
            pointerEvents: phase === "revealed" ? "none" : "auto",
            transitionProperty: "opacity",
            transitionDuration: "650ms",
            transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          <div className="mx-auto w-full max-w-[520px]">
            <div className="mb-6 text-[#9aa0a6]" aria-hidden="true">
              <svg
                width="44"
                height="44"
                viewBox="0 0 48 48"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M12 6H29L38 15V40C38 41.1046 37.1046 42 36 42H12C10.8954 42 10 41.1046 10 40V8C10 6.89543 10.8954 6 12 6Z"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                <path
                  d="M28 6V16H38"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                <circle cx="19" cy="24" r="1.6" fill="currentColor" />
                <circle cx="29" cy="24" r="1.6" fill="currentColor" />
                <path
                  d="M19 33C20.6 30.8 27.4 30.8 29 33"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <h1 className="text-[22px] font-medium leading-snug tracking-[-0.01em] text-[#e8eaed] sm:text-2xl">
              Situs ini tidak dapat dijangkau
            </h1>

            <p className="mt-3 text-[15px] leading-relaxed text-[#9aa0a6]">
              Halaman terlalu lama merespons atau koneksi terputus sementara.
            </p>

            <div className="mt-4 text-[15px] leading-relaxed text-[#9aa0a6]">
              <p>Coba:</p>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>Memeriksa koneksi internet Anda</li>
                <li>Memuat ulang halaman beberapa saat lagi</li>
              </ul>
            </div>

            <p className="mt-5 text-[13px] font-normal tabular-nums tracking-[0.01em] text-[#9aa0a6]">
              {phase === "loading"
                ? "Menghubungkan ulang..."
                : "ERR_CONNECTION_TIMED_OUT"}
            </p>

            <div className="mt-8">
              <button
                type="button"
                onClick={handleRetryClick}
                disabled={phase === "loading"}
                className="inline-flex min-h-[44px] min-w-[128px] items-center justify-center gap-2 rounded-md bg-[#8ab4f8] px-6 py-2.5 text-[14px] font-medium text-[#202124] transition-colors duration-150 hover:bg-[#aecbfa] active:bg-[#669df6] disabled:cursor-wait disabled:opacity-90"
              >
                {phase === "loading" && (
                  <span
                    className="animate-spin-loader inline-block h-4 w-4 rounded-full border-2 border-[#202124]/30 border-t-[#202124]"
                    aria-hidden="true"
                  />
                )}
                <span>{phase === "loading" ? "Memuat ulang..." : "Coba lagi"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
