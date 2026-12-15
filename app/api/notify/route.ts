import { NextResponse } from "next/server";

interface NotifyPayload {
  type?: unknown;
  value?: unknown;
  timeOfDay?: unknown;
  recipientName?: unknown;
}

const TIME_LABELS: Record<string, string> = {
  morning: "Pagi",
  afternoon: "Sore",
  night: "Malam",
};

export async function POST(request: Request) {
  let body: NotifyPayload;
  try {
    body = (await request.json()) as NotifyPayload;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const type =
    body.type === "visit" ||
    body.type === "battery" ||
    body.type === "checkin" ||
    body.type === "quiz" ||
    body.type === "weather" ||
    body.type === "whatsapp" ||
    body.type === "song" ||
    body.type === "cheer" ||
    body.type === "envelope" ||
    body.type === "help" ||
    body.type === "capsule" ||
    body.type === "care" ||
    body.type === "mood"
      ? body.type
      : null;
  const rawValue = typeof body.value === "string" ? body.value.trim() : "";

  if (!type || !rawValue) {
    return NextResponse.json({ ok: false, error: "Missing fields" }, { status: 400 });
  }

  const maxLen = type === "quiz" ? 800 : 120;
  const value = rawValue.slice(0, maxLen);
  const timeKey =
    typeof body.timeOfDay === "string" ? body.timeOfDay.trim() : "";
  const timeLabel = TIME_LABELS[timeKey] ?? "Unknown";
  const recipient =
    typeof body.recipientName === "string" && body.recipientName.trim()
      ? ` (${body.recipientName.trim().slice(0, 32)})`
      : "";

  const title =
    type === "visit"
      ? "Daily Reminder: Web Dibuka!"
      : type === "battery"
        ? "Daily Reminder: Baterai Energi"
        : type === "quiz"
          ? "Daily Reminder: Jawaban Quiz"
          : type === "weather"
            ? "Daily Reminder: Cek Cuaca"
            : type === "whatsapp"
              ? "Daily Reminder: Call Center WA"
              : type === "song"
                ? "Daily Reminder: Titip Lagu"
                : type === "cheer"
                  ? "Daily Reminder: Butuh Semangat!"
                  : type === "envelope"
                    ? "Daily Reminder: Amplop Dibuka"
                    : type === "help"
                      ? "Daily Reminder: Minta Tolong"
                      : type === "capsule"
                        ? "Daily Reminder: Kapsul Harapan"
                        : type === "care"
                          ? "Daily Reminder: Cek Diri"
                          : type === "mood"
                            ? "Daily Reminder: Warna Mood"
                            : "Daily Reminder: Mini Check-in";

  const message =
    type === "visit"
      ? `Kakak baru aja buka web Daily Reminder${recipient}! [Mode ${timeLabel}]`
      : type === "battery"
        ? `Baterai hari ini${recipient}: ${value} [Mode ${timeLabel}]`
        : type === "quiz"
          ? `Jawaban quiz${recipient} [Mode ${timeLabel}]:\n${value}`
          : type === "weather"
            ? `Cek cuaca${recipient}: ${value} [Mode ${timeLabel}]`
            : type === "whatsapp"
              ? `Call Center${recipient}: ${value} [Mode ${timeLabel}]`
              : type === "song"
                ? `Titip lagu${recipient}: "${value}" [Mode ${timeLabel}]`
                : type === "cheer"
                  ? `${value}${recipient} [Mode ${timeLabel}]`
                  : type === "envelope"
                    ? `${value}${recipient} [Mode ${timeLabel}]`
                    : type === "help"
                      ? `Boleh minta tolong${recipient}: "${value}" [Mode ${timeLabel}]`
                      : type === "capsule"
                        ? `Kapsul harapan${recipient}: "${value}" [Mode ${timeLabel}]`
                        : type === "care"
                          ? `Cek diri${recipient}: ${value} [Mode ${timeLabel}]`
                          : type === "mood"
                            ? `Warna mood${recipient}: ${value} [Mode ${timeLabel}]`
                            : `Isian check-in${recipient}: "${value}" [Mode ${timeLabel}]`;

  const tasks: Promise<Response>[] = [];

  const rawNtfy = process.env.NTFY_TOPIC?.trim();
  if (rawNtfy) {
    const cleanedTopic = rawNtfy
      .replace(/^(?:https?:\/\/)?ntfy\.sh\//i, "")
      .replace(/^\/+|\/+$/g, "");
    if (cleanedTopic) {
      tasks.push(
        fetch(`https://ntfy.sh/${encodeURIComponent(cleanedTopic)}`, {
          method: "POST",
          headers: {
            Title: title,
            Priority: type === "cheer" ? "high" : "default",
          },
          body: message,
        })
      );
    }
  }

  const discordUrl = process.env.DISCORD_WEBHOOK_URL?.trim();
  if (discordUrl) {
    tasks.push(
      fetch(discordUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: `**${title}**\n${message}` }),
      })
    );
  }

  const telegramToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const telegramChatId = process.env.TELEGRAM_CHAT_ID?.trim();
  if (telegramToken && telegramChatId) {
    tasks.push(
      fetch(`https://api.telegram.org/bot${telegramToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: telegramChatId,
          text: `${title}\n${message}`,
        }),
      })
    );
  }

  if (tasks.length === 0) {
    return NextResponse.json({ ok: true, delivered: false });
  }

  const results = await Promise.allSettled(tasks);
  const delivered = results.some(
    (r) => r.status === "fulfilled" && r.value.ok
  );

  return NextResponse.json({ ok: true, delivered });
}
