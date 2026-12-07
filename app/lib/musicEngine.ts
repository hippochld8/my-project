"use client";

/**
 * HTML5 Audio controller that preloads the user's MP3, attempts immediate
 * autoplay from 1:29 (89s) with a smooth fade-in (retrying on loadedmetadata
 * and canplay without race conditions), gently fades out before 1:57 (117s),
 * and reliably pauses/stops whenever the page is minimized, backgrounded, or
 * closed inside mobile browsers & Instagram WebView.
 */
export class SurpriseAudioPlayer {
  private audio: HTMLAudioElement | null = null;
  private fadeTimer: number | null = null;
  private startingPromise: Promise<boolean> | null = null;
  private startAt: number;
  private loopEndAt: number;
  private fadeOutSeconds = 2.6;
  private targetVolume = 0.72;
  private isMuted = false;
  private isPlaying = false;
  private isFadingOut = false;
  private pausedByLifecycle = false;
  private cleanupLifecycle: (() => void) | null = null;

  constructor(url: string, startSeconds = 89, loopEndSeconds = 117) {
    this.startAt = startSeconds;
    this.loopEndAt = loopEndSeconds;

    if (typeof window === "undefined") return;

    const audio = new Audio(url);
    audio.preload = "auto";
    audio.autoplay = true;
    audio.setAttribute("playsinline", "");
    audio.setAttribute("webkit-playsinline", "");
    audio.volume = 0;

    audio.addEventListener("loadedmetadata", () => {
      if (!this.isPlaying && Number.isFinite(audio.duration)) {
        const clamped = Math.min(this.startAt, Math.max(0, audio.duration - 5));
        audio.currentTime = clamped;
      }
      if (!this.isPlaying && !document.hidden) {
        void this.tryStartFromTimestamp();
      }
    });

    audio.addEventListener("canplay", () => {
      if (!this.isPlaying && !document.hidden) {
        void this.tryStartFromTimestamp();
      }
    });

    audio.addEventListener("timeupdate", () => {
      if (document.hidden) {
        this.pauseForBackground();
        return;
      }
      if (this.loopEndAt > this.startAt) {
        if (audio.currentTime >= this.loopEndAt) {
          this.isFadingOut = false;
          audio.currentTime = this.startAt;
          if (!audio.paused && !this.isMuted) {
            this.fadeTo(this.targetVolume, 2200, 0);
          }
        } else if (
          !this.isFadingOut &&
          !this.isMuted &&
          !audio.paused &&
          audio.currentTime >= this.loopEndAt - this.fadeOutSeconds
        ) {
          this.isFadingOut = true;
          const remainingMs = Math.max(
            250,
            (this.loopEndAt - audio.currentTime) * 1000
          );
          this.fadeTo(0, remainingMs);
        }
      }
    });

    audio.addEventListener("ended", () => {
      if (document.hidden || !this.isPlaying) return;
      audio.currentTime = this.startAt;
      void audio.play().catch(() => {});
    });

    this.audio = audio;
    this.attachLifecycleListeners();
  }

  private attachLifecycleListeners(): void {
    const onVisibilityChange = () => {
      if (document.hidden || document.visibilityState !== "visible") {
        this.pauseForBackground();
      } else {
        this.resumeFromForeground();
      }
    };

    const onBlur = () => {
      // Instagram WebView (X close) & mobile app-switcher reliably fire blur
      this.pauseForBackground();
    };

    const onFocus = () => {
      if (!document.hidden && document.visibilityState === "visible") {
        this.resumeFromForeground();
      }
    };

    const onPageHide = () => {
      this.hardStop();
    };

    const onPageShow = () => {
      if (!document.hidden && document.visibilityState === "visible") {
        this.resumeFromForeground();
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    document.addEventListener("webkitvisibilitychange", onVisibilityChange);
    document.addEventListener("freeze", onPageHide);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("pageshow", onPageShow);
    window.addEventListener("beforeunload", onPageHide);
    window.addEventListener("unload", onPageHide);

    this.cleanupLifecycle = () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      document.removeEventListener("webkitvisibilitychange", onVisibilityChange);
      document.removeEventListener("freeze", onPageHide);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("beforeunload", onPageHide);
      window.removeEventListener("unload", onPageHide);
    };
  }

  private clearFade(): void {
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
  }

  private pauseForBackground(): void {
    const audio = this.audio;
    if (!audio || !this.isPlaying) return;

    this.clearFade();
    this.isFadingOut = false;
    if (!audio.paused) {
      this.pausedByLifecycle = true;
    }
    audio.volume = 0;
    audio.pause();
  }

  private hardStop(): void {
    const audio = this.audio;
    if (!audio) return;

    this.clearFade();
    this.isFadingOut = false;
    if (this.isPlaying) {
      this.pausedByLifecycle = true;
    }
    audio.volume = 0;
    audio.muted = true;
    audio.pause();
  }

  private resumeFromForeground(): void {
    const audio = this.audio;
    if (!audio || !this.isPlaying || !this.pausedByLifecycle) return;

    this.pausedByLifecycle = false;
    this.isFadingOut = false;
    audio.muted = this.isMuted;

    if (
      audio.currentTime < this.startAt ||
      (this.loopEndAt > this.startAt && audio.currentTime >= this.loopEndAt - 1)
    ) {
      audio.currentTime = this.startAt;
    }

    if (this.isMuted) {
      audio.volume = 0;
      return;
    }

    audio.volume = 0;
    const playPromise = audio.play();
    if (playPromise) {
      playPromise
        .then(() => {
          if (document.hidden) {
            this.pauseForBackground();
            return;
          }
          this.fadeTo(this.targetVolume, 650, 0);
        })
        .catch(() => {});
    }
  }

  /**
   * Synchronously invokes audio.play() (preserving browser user-gesture
   * activation) and seeks to startAt with a smooth fade-in.
   */
  public tryStartFromTimestamp(): Promise<boolean> {
    const audio = this.audio;
    if (!audio || document.hidden) return Promise.resolve(false);
    if (this.isPlaying && !audio.paused) return Promise.resolve(true);
    if (this.startingPromise) return this.startingPromise;

    this.pausedByLifecycle = false;
    this.isFadingOut = false;

    const applySeek = () => {
      try {
        if (
          !Number.isFinite(audio.duration) ||
          this.startAt < audio.duration - 1
        ) {
          audio.currentTime = this.startAt;
        }
      } catch {
        // Ignore if metadata not yet loaded
      }
    };

    if (audio.readyState >= 1) {
      applySeek();
    } else {
      audio.addEventListener("loadedmetadata", applySeek, { once: true });
    }

    audio.muted = this.isMuted;
    audio.volume = 0;

    // Call play() synchronously before any await so browser gesture tokens remain valid
    const playPromise = audio.play();
    const attempt = Promise.resolve(playPromise)
      .then(() => {
        if (document.hidden) {
          this.isPlaying = true;
          this.pauseForBackground();
          return false;
        }
        this.isPlaying = true;
        if (Math.abs(audio.currentTime - this.startAt) > 2) {
          applySeek();
        }
        this.fadeTo(this.isMuted ? 0 : this.targetVolume, 2200, 0);
        return true;
      })
      .catch(() => {
        this.isPlaying = false;
        return false;
      })
      .finally(() => {
        this.startingPromise = null;
      });

    this.startingPromise = attempt;
    return attempt;
  }

  public startFromTimestamp(): void {
    void this.tryStartFromTimestamp();
  }

  private fadeTo(target: number, durationMs: number, fromVolume?: number): void {
    const audio = this.audio;
    if (!audio) return;

    this.clearFade();

    const startVol = fromVolume !== undefined ? fromVolume : audio.volume;
    audio.volume = Math.max(0, Math.min(1, startVol));

    const steps = Math.max(1, Math.round(durationMs / 40));
    let currentStep = 0;

    this.fadeTimer = window.setInterval(() => {
      if (document.hidden || audio.paused) {
        this.clearFade();
        return;
      }
      currentStep += 1;
      const t = Math.min(1, currentStep / steps);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const next = startVol + (target - startVol) * eased;
      audio.volume = Math.max(0, Math.min(1, next));
      if (t >= 1) {
        this.clearFade();
      }
    }, 40);
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    this.isFadingOut = false;
    const audio = this.audio;
    if (!audio) return;

    audio.muted = muted;
    if (!muted) {
      if (audio.paused && this.isPlaying && !document.hidden) {
        void audio.play().catch(() => {});
      }
      this.fadeTo(this.targetVolume, 350);
    } else {
      this.fadeTo(0, 200);
    }
  }

  public dispose(): void {
    this.clearFade();
    this.startingPromise = null;
    this.cleanupLifecycle?.();
    this.cleanupLifecycle = null;
    if (this.audio) {
      this.audio.pause();
      this.audio.src = "";
      this.audio = null;
    }
    this.isPlaying = false;
    this.pausedByLifecycle = false;
  }
}
