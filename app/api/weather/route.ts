import { NextResponse } from "next/server";

interface GeoResult {
  name: string;
  admin1?: string;
  country?: string;
  latitude: number;
  longitude: number;
}

interface ForecastResponse {
  current?: {
    temperature_2m?: number;
    apparent_temperature?: number;
    weather_code?: number;
    is_day?: number;
  };
  daily?: {
    weather_code?: number[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    precipitation_probability_max?: number[];
  };
}

function describeWeatherCode(code: number): {
  label: string;
  kind: "clear" | "cloudy" | "rain" | "storm";
} {
  if (code === 0 || code === 1) {
    return { label: "Cerah", kind: "clear" };
  }
  if (code === 2) {
    return { label: "Cerah berawan", kind: "clear" };
  }
  if (code === 3 || code === 45 || code === 48) {
    return { label: "Mendung", kind: "cloudy" };
  }
  if (
    (code >= 51 && code <= 67) ||
    (code >= 80 && code <= 82)
  ) {
    return {
      label: code >= 63 || code >= 81 ? "Hujan lumayan deras" : "Gerimis / hujan ringan",
      kind: "rain",
    };
  }
  if (code >= 95) {
    return { label: "Hujan petir", kind: "storm" };
  }
  return { label: "Berawan", kind: "cloudy" };
}

function buildWeatherAdvice(
  kind: "clear" | "cloudy" | "rain" | "storm",
  temp: number,
  rainChance: number
): string {
  if (kind === "storm") {
    return "Cuacanya lagi lumayan ekstrem nih. Kalau ga penting banget, mending di dalem ruangan dulu ya, Kak. Stay safe!";
  }
  if (kind === "rain" || rainChance >= 65) {
    return "Lagi rawan hujan nih, jangan lupa bawa payung atau jas hujan ya, Kak. Abis ini paling cocok nyari makanan atau minuman yang anget.";
  }
  if (temp >= 32) {
    return "Lumayan terik nih hari ini. Jangan lupa pake sunscreen sama minum air putih yang banyak, es kopi ga dihitung ya, Kak.";
  }
  if (kind === "cloudy" || rainChance >= 35) {
    return "Langitnya lagi mendung adem nih, enak buat santai. Tetep sedia payung kecil aja ya buat jaga-jaga kalau tiba-tiba gerimis.";
  }
  if (temp <= 23) {
    return "Udaranya lagi adem banget nih. Pake jaket tipis atau hoodie biar nyaman, cocok banget sambil nyeduh minuman anget.";
  }
  return "Cuacanya lagi enak banget buat beraktivitas. Semoga mood-nya juga ikut cerah ya hari ini, Kak.";
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const cityQuery = (searchParams.get("city") ?? "").trim();
  const latParam = searchParams.get("lat");
  const lonParam = searchParams.get("lon");

  let lat: number | null = null;
  let lon: number | null = null;
  let locationLabel = "Lokasimu";

  try {
    if (cityQuery) {
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          cityQuery.slice(0, 64)
        )}&count=1&language=id&format=json`,
        { cache: "no-store" }
      );
      if (!geoRes.ok) {
        return NextResponse.json(
          { ok: false, error: "Gagal nyari lokasi, coba bentar lagi ya, Kak." },
          { status: 502 }
        );
      }
      const geoData = (await geoRes.json()) as { results?: GeoResult[] };
      const first = geoData.results?.[0];
      if (!first) {
        return NextResponse.json(
          {
            ok: false,
            error:
              "Kotanya ga ketemu nih, coba cek ejaannya atau pakai nama kota terdekat ya, Kak.",
          },
          { status: 404 }
        );
      }
      lat = first.latitude;
      lon = first.longitude;
      locationLabel = first.admin1 && first.admin1 !== first.name
        ? `${first.name}, ${first.admin1}`
        : first.name;
    } else if (latParam && lonParam) {
      const parsedLat = Number(latParam);
      const parsedLon = Number(lonParam);
      if (
        !Number.isFinite(parsedLat) ||
        !Number.isFinite(parsedLon) ||
        parsedLat < -90 ||
        parsedLat > 90 ||
        parsedLon < -180 ||
        parsedLon > 180
      ) {
        return NextResponse.json(
          { ok: false, error: "Koordinat lokasi tidak valid." },
          { status: 400 }
        );
      }
      lat = parsedLat;
      lon = parsedLon;
      locationLabel = "Lokasimu sekarang";
    } else {
      return NextResponse.json(
        { ok: false, error: "Masukkan nama kota dulu ya, Kak." },
        { status: 400 }
      );
    }

    const forecastRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=2`,
      { cache: "no-store" }
    );

    if (!forecastRes.ok) {
      return NextResponse.json(
        { ok: false, error: "Gagal ambil data cuaca, coba lagi ya, Kak." },
        { status: 502 }
      );
    }

    const forecast = (await forecastRes.json()) as ForecastResponse;
    const temp = Math.round(forecast.current?.temperature_2m ?? 26);
    const feelsLike = Math.round(forecast.current?.apparent_temperature ?? temp);
    const code = forecast.current?.weather_code ?? 0;
    const rainChance = Math.round(
      forecast.daily?.precipitation_probability_max?.[0] ?? 0
    );
    const tempMax = Math.round(forecast.daily?.temperature_2m_max?.[0] ?? temp);
    const tempMin = Math.round(forecast.daily?.temperature_2m_min?.[0] ?? temp);
    const tomorrowCode = forecast.daily?.weather_code?.[1] ?? code;
    const tomorrowRain = Math.round(
      forecast.daily?.precipitation_probability_max?.[1] ?? 0
    );

    const currentDesc = describeWeatherCode(code);
    const tomorrowDesc = describeWeatherCode(tomorrowCode);
    const advice = buildWeatherAdvice(currentDesc.kind, temp, rainChance);

    return NextResponse.json({
      ok: true,
      location: locationLabel,
      temp,
      feelsLike,
      tempMin,
      tempMax,
      condition: currentDesc.label,
      kind: currentDesc.kind,
      rainChance,
      tomorrowCondition: tomorrowDesc.label,
      tomorrowRain,
      advice,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Lagi ada gangguan jaringan, coba lagi bentar ya, Kak." },
      { status: 500 }
    );
  }
}
