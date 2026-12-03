"use client";

/**
 * HTML5 Audio controller that preloads the user's MP3 and begins playback
 * cleanly at a specific timestamp (default 2:48 / 168s) on the first user
 * gesture, with smooth fade-in and clean looping before the outro chatter.
 */
export class SurpriseAudioPlayer {
  private audio: HTMLAudioElement | null = null;
  private fadeTimer: number | null = null;
  private startAt: number;
  private loopEndAt: number;
  private targetVolume = 0.72;
  private isMuted = false;
  private isPlaying = false;

  constructor(url: string, startSeconds = 158, loopEndSeconds = 201) {
    this.startAt = startSeconds;
    this.loopEndAt = loopEndSeconds;

    if (typeof window === "undefined") return;

    const audio = new Audio(url);
    audio.preload = "auto";
    audio.volume = 0;

    audio.addEventListener("loadedmetadata", () => {
      if (!this.isPlaying && Number.isFinite(audio.duration)) {
        const clamped = Math.min(this.startAt, Math.max(0, audio.duration - 5));
        audio.currentTime = clamped;
      }
    });

    audio.addEventListener("timeupdate", () => {
      if (this.loopEndAt > this.startAt && audio.currentTime >= this.loopEndAt) {
        audio.currentTime = this.startAt;
        if (!audio.paused) {
          this.fadeTo(this.isMuted ? 0 : this.targetVolume, 1400, 0.08);
        }
      }
    });

    audio.addEventListener("ended", () => {
      audio.currentTime = this.startAt;
      void audio.play().catch(() => {});
    });

    this.audio = audio;
  }

  public startFromTimestamp(): void {
    const audio = this.audio;
    if (!audio) return;

    this.isPlaying = true;

    const seekAndPlay = () => {
      try {
        if (
          !Number.isFinite(audio.duration) ||
          this.startAt < audio.duration - 1
        ) {
          audio.currentTime = this.startAt;
        }
      } catch {
        // Seek will apply on loadedmetadata fallback below
      }

      audio.muted = this.isMuted;
      audio.volume = 0;

      const playPromise = audio.play();
      if (playPromise) {
        playPromise
          .then(() => {
            if (Math.abs(audio.currentTime - this.startAt) > 2) {
              try {
                audio.currentTime = this.startAt;
              } catch {
                // Ignore if browser restricts mid-play seek
              }
            }
            this.fadeTo(this.isMuted ? 0 : this.targetVolume, 2400, 0);
          })
          .catch(() => {});
      }
    };

    if (audio.readyState >= 1) {
      seekAndPlay();
    } else {
      // Trigger play synchronously inside user gesture, then seek once metadata arrives
      audio.muted = this.isMuted;
      audio.volume = 0;
      void audio.play().catch(() => {});
      audio.addEventListener(
        "loadedmetadata",
        () => {
          seekAndPlay();
        },
        { once: true }
      );
    }
  }

  private fadeTo(target: number, durationMs: number, fromVolume?: number): void {
    const audio = this.audio;
    if (!audio) return;

    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }

    const startVol = fromVolume !== undefined ? fromVolume : audio.volume;
    audio.volume = Math.max(0, Math.min(1, startVol));

    const steps = Math.max(1, Math.round(durationMs / 40));
    let currentStep = 0;

    this.fadeTimer = window.setInterval(() => {
      currentStep += 1;
      const t = Math.min(1, currentStep / steps);
      // Smooth cubic ease-in-out curve for a gentle musical fade-in
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const next = startVol + (target - startVol) * eased;
      audio.volume = Math.max(0, Math.min(1, next));
      if (t >= 1 && this.fadeTimer !== null) {
        window.clearInterval(this.fadeTimer);
        this.fadeTimer = null;
      }
    }, 40);
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    const audio = this.audio;
    if (!audio) return;

    audio.muted = muted;
    if (!muted) {
      if (audio.paused && this.isPlaying) {
        void audio.play().catch(() => {});
      }
      this.fadeTo(this.targetVolume, 350);
    } else {
      this.fadeTo(0, 200);
    }
  }

  public dispose(): void {
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    if (this.audio) {
      this.audio.pause();
      this.audio.src = "";
      this.audio = null;
    }
    this.isPlaying = false;
  }
}
