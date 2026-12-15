"use client";

import {
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import CardFloralDecor from "./CardFloralDecor";

interface WeatherData {
  location: string;
  temp: number;
  feelsLike: number;
  tempMin: number;
  tempMax: number;
  condition: string;
  kind: "clear" | "cloudy" | "rain" | "storm";
  rainChance: number;
  tomorrowCondition: string;
  tomorrowRain: number;
  advice: string;
}

interface WeatherWidgetTheme {
  cardBg: string;
  heading: string;
  subtext: string;
  mutedText: string;
  divider: string;
  replyText: string;
  optionIdle: string;
  optionSelected: string;
}

interface WeatherWidgetProps {
  theme: WeatherWidgetTheme;
  onWeatherChecked?: (summary: string) => void;
}

const STORAGE_KEY = "daily-reminder-weather-city";
const subscribeNoop = () => () => {};
const getSavedCitySnapshot = () => {
  try {
    return window.localStorage.getItem(STORAGE_KEY)?.trim() ?? "";
  } catch {
    return "";
  }
};
const getServerSavedCitySnapshot = () => "";

function WeatherIcon({ kind }: { kind: WeatherData["kind"] }) {
  if (kind === "clear") {
    return (
      <svg
        width="26"
        height="26"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2" />
        <path d="M12 20v2" />
        <path d="m4.93 4.93 1.41 1.41" />
        <path d="m17.66 17.66 1.41 1.41" />
        <path d="M2 12h2" />
        <path d="M20 12h2" />
        <path d="m6.34 17.66-1.41 1.41" />
        <path d="m19.07 4.93-1.41 1.41" />
      </svg>
    );
  }
  if (kind === "cloudy") {
    return (
      <svg
        width="26"
        height="26"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
      </svg>
    );
  }
  if (kind === "storm") {
    return (
      <svg
        width="26"
        height="26"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M6 16.326A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 .5 8.973" />
        <path d="m13 12-3 5h4l-3 5" />
      </svg>
    );
  }
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
      <path d="M8 19v1" />
      <path d="M8 14v1" />
      <path d="M16 19v1" />
      <path d="M16 14v1" />
      <path d="M12 21v1" />
      <path d="M12 16v1" />
    </svg>
  );
}

export default function WeatherWidget({
  theme,
  onWeatherChecked,
}: WeatherWidgetProps) {
  const savedCity = useSyncExternalStore(
    subscribeNoop,
    getSavedCitySnapshot,
    getServerSavedCitySnapshot
  );
  const [draftCity, setDraftCity] = useState<string | null>(null);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const cityInput = draftCity ?? savedCity;

  const fetchWeatherByQuery = useCallback(async (query: string, saveCity?: string) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/weather?${query}`);
      const data = (await res.json()) as WeatherData & {
        ok?: boolean;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setErrorMsg(
          data.error ?? "Gagal ambil info cuaca, coba lagi ya, Kak."
        );
        return;
      }
      setWeather(data);
      onWeatherChecked?.(`${data.location} (${data.temp}°C, ${data.condition})`);
      if (saveCity) {
        try {
          window.localStorage.setItem(STORAGE_KEY, saveCity);
        } catch {
          // Ignore storage quota errors
        }
      }
    } catch {
      setErrorMsg("Koneksi lagi kurang stabil, coba lagi bentar ya, Kak.");
    } finally {
      setLoading(false);
    }
  }, [onWeatherChecked]);

  // Automatically load weather for her previously saved city on mount
  useEffect(() => {
    if (!savedCity) return;
    let cancelled = false;

    const loadInitial = async () => {
      try {
        const res = await fetch(
          `/api/weather?city=${encodeURIComponent(savedCity)}`
        );
        const data = (await res.json()) as WeatherData & { ok?: boolean };
        if (!cancelled && res.ok && data.ok) {
          setWeather(data);
        }
      } catch {
        // Silent fail on initial background load
      }
    };

    void loadInitial();
    return () => {
      cancelled = true;
    };
  }, [savedCity]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleaned = cityInput.trim();
    if (!cleaned) {
      setErrorMsg("Tulis nama kotanya dulu ya, Kak.");
      return;
    }
    void fetchWeatherByQuery(`city=${encodeURIComponent(cleaned)}`, cleaned);
  };

  const handleUseLocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setErrorMsg("Browser-nya ga dukung deteksi lokasi, tulis nama kota aja ya, Kak.");
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(4);
        const lon = pos.coords.longitude.toFixed(4);
        void fetchWeatherByQuery(`lat=${lat}&lon=${lon}`);
      },
      () => {
        setLoading(false);
        setErrorMsg("Izin lokasinya belum aktif, tulis nama kota aja ya, Kak.");
      },
      { timeout: 8000 }
    );
  };

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded-2xl border px-5 py-6 text-left transition-transform duration-300 lg:hover:-translate-y-1 sm:px-6 ${theme.cardBg}`}
    >
      <CardFloralDecor variant="top-bloom" />
      <div className="relative z-10">
        <p
          className={`text-center font-serif text-2xl tracking-[-0.01em] ${theme.heading}`}
        >
          Cek cuaca di tempat Kakak
        </p>

        <form onSubmit={handleSubmit} className="mt-4 flex items-center gap-2">
          <input
            type="text"
            value={cityInput}
            onChange={(e) => setDraftCity(e.target.value)}
            placeholder="Tulis kota, misal Bandung"
            aria-label="Nama kota untuk cek cuaca"
            className={`min-h-[44px] min-w-0 flex-1 rounded-xl border px-3.5 text-sm outline-none transition-colors duration-200 placeholder:opacity-60 ${theme.optionIdle}`}
          />
          <button
            type="submit"
            disabled={loading}
            className={`min-h-[44px] shrink-0 rounded-xl border px-3.5 text-sm font-medium transition-colors duration-200 active:scale-[0.98] disabled:opacity-50 ${theme.optionSelected}`}
          >
            {loading ? "..." : "Cek"}
          </button>
          <button
            type="button"
            onClick={handleUseLocation}
            disabled={loading}
            aria-label="Pakai lokasiku sekarang"
            title="Pakai lokasiku"
            className={`flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl border transition-colors duration-200 active:scale-[0.98] disabled:opacity-50 ${theme.optionIdle}`}
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
          </button>
        </form>

        {errorMsg && (
          <p className={`mt-3 text-center text-xs leading-relaxed ${theme.replyText}`}>
            {errorMsg}
          </p>
        )}

        {weather && (
          <div className="mt-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className={`shrink-0 ${theme.replyText}`}>
                  <WeatherIcon kind={weather.kind} />
                </div>
                <div className="min-w-0">
                  <p className={`truncate text-sm font-semibold ${theme.heading}`}>
                    {weather.location}
                  </p>
                  <p className={`text-xs ${theme.subtext}`}>
                    {weather.condition} · Hujan {weather.rainChance}%
                  </p>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <p className={`font-serif text-3xl leading-none tabular-nums ${theme.heading}`}>
                  {weather.temp}°C
                </p>
                <p className={`mt-1 text-[11px] tabular-nums ${theme.mutedText}`}>
                  {weather.tempMin}° / {weather.tempMax}°
                </p>
              </div>
            </div>

            <p className={`mt-2.5 text-xs ${theme.mutedText}`}>
              Besok: {weather.tomorrowCondition} (hujan {weather.tomorrowRain}%)
            </p>
          </div>
        )}
      </div>

      {weather ? (
        <div
          key={weather.location + weather.temp}
          aria-live="polite"
          className={`animate-flip-in-3d relative z-10 mt-4 border-t pt-3.5 text-center ${theme.divider}`}
        >
          <p className={`text-sm leading-relaxed ${theme.replyText}`}>
            {weather.advice}
          </p>
        </div>
      ) : (
        !errorMsg && (
          <div className={`relative z-10 mt-4 border-t pt-3.5 text-center ${theme.divider}`}>
            <p className={`text-xs leading-relaxed ${theme.mutedText}`}>
              Atur lokasi dulu biar bisa cek cuaca dan dapet saran buat hari ini ya, Kak
            </p>
          </div>
        )
      )}
    </div>
  );
}
