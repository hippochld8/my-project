"use client";

import { useState, type FormEvent } from "react";
import CardFloralDecor from "./CardFloralDecor";

interface QuizQuestion {
  id: string;
  shortLabel: string;
  question: string;
  placeholder: string;
}

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: "comfort",
    shortLabel: "Comfort food",
    question:
      "Kalau lagi capek banget, makanan atau minuman apa yang selalu berhasil naikin mood Kakak?",
    placeholder: "Misal mie kuah, es matcha, kopi susu...",
  },
  {
    id: "dreamday",
    shortLabel: "Hari libur ideal",
    question:
      "Kalau dikasih 1 hari libur full tanpa deadline sama sekali, Kakak pengen ngapain aja?",
    placeholder: "Misal tidur puas, jalan sore, nonton, atau kulineran...",
  },
  {
    id: "time",
    shortLabel: "Tim pagi / malam",
    question:
      "Kakak lebih tim produktif pagi atau tim begadang malam nih? Kenapa?",
    placeholder: "Tulis tim mana sama alasannya dikit...",
  },
  {
    id: "wishlist",
    shortLabel: "Pengen dicoba",
    question:
      "Ada ga satu tempat atau hal baru yang dari dulu pengen banget Kakak cobain?",
    placeholder: "Misal kafe lucu, kota tertentu, atau aktivitas seru...",
  },
];

interface QuizWidgetTheme {
  cardBg: string;
  heading: string;
  subtext: string;
  mutedText: string;
  divider: string;
  replyText: string;
  optionIdle: string;
  optionSelected: string;
}

interface QuizWidgetProps {
  theme: QuizWidgetTheme;
  onSubmitAnswers: (formattedSummary: string) => void;
}

export default function QuizWidget({
  theme,
  onSubmitAnswers,
}: QuizWidgetProps) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({
    comfort: "",
    dreamday: "",
    time: "",
    wishlist: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [filledCount, setFilledCount] = useState(0);
  const [hint, setHint] = useState<string | null>(null);

  const current = QUIZ_QUESTIONS[step];
  const isLastStep = step === QUIZ_QUESTIONS.length - 1;
  const currentAnswer = answers[current.id] ?? "";

  const handleChange = (val: string) => {
    setHint(null);
    setAnswers((prev) => ({ ...prev, [current.id]: val }));
  };

  const handleNextOrSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isLastStep) {
      setStep((prev) => prev + 1);
      setHint(null);
      return;
    }

    const count = QUIZ_QUESTIONS.filter(
      (q) => (answers[q.id] ?? "").trim().length > 0
    ).length;

    if (count === 0) {
      setHint("Isi minimal satu pertanyaan random dulu ya, Kak.");
      return;
    }

    const summaryLines = QUIZ_QUESTIONS.map((q, idx) => {
      const text = (answers[q.id] ?? "").trim() || "-";
      return `${idx + 1}. ${q.shortLabel}: ${text}`;
    }).join("\n");

    onSubmitAnswers(summaryLines);
    setFilledCount(count);
    setSubmitted(true);
    setHint(null);
  };

  const handleReset = () => {
    setSubmitted(false);
    setStep(0);
    setHint(null);
  };

  const feedbackMessage =
    filledCount === QUIZ_QUESTIONS.length
      ? "Wih mantap dijawab semua! Seru banget sih baca jawaban random Kakak, semoga harinya makin asik ya!"
      : "Makasih udah sempetin jawab pertanyaan random ini, Kak! Lumayan banget buat hiburan ringan hari ini.";

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded-2xl border px-5 py-6 text-left sm:px-6 ${theme.cardBg}`}
    >
      <CardFloralDecor variant="garland" />
      <div className="relative z-10">
        <div className="flex items-center justify-between gap-3">
          <p
            className={`font-serif text-2xl tracking-[-0.01em] ${theme.heading}`}
          >
            Iseng nanya dikit ya, Kak
          </p>
          {!submitted && (
            <span
              className={`shrink-0 text-xs font-medium tabular-nums ${theme.mutedText}`}
            >
              {step + 1} / {QUIZ_QUESTIONS.length}
            </span>
          )}
        </div>

        {/* Subtle step progress bar */}
        {!submitted && (
          <div className="mt-3 flex gap-1.5" aria-hidden="true">
            {QUIZ_QUESTIONS.map((q, idx) => {
              const hasVal = (answers[q.id] ?? "").trim().length > 0;
              const isActive = idx === step;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setStep(idx);
                    setHint(null);
                  }}
                  aria-label={`Pertanyaan ${idx + 1}: ${q.question}`}
                  className={`h-1.5 flex-1 rounded-full transition-opacity duration-200 ${
                    isActive
                      ? "bg-current opacity-95"
                      : hasVal
                        ? "bg-current opacity-55"
                        : "bg-current opacity-20"
                  } ${theme.replyText}`}
                />
              );
            })}
          </div>
        )}

        {submitted ? (
          <div key="quiz-summary" className="animate-flip-in-3d mt-4">
            <p className={`text-sm leading-relaxed font-medium ${theme.replyText}`}>
              {feedbackMessage}
            </p>

            <div
              className={`mt-4 grid grid-cols-1 gap-2 border-t pt-4 ${theme.divider}`}
            >
              {QUIZ_QUESTIONS.map((q) => (
                <div
                  key={q.id}
                  className={`rounded-xl border px-3.5 py-2.5 ${theme.optionIdle}`}
                >
                  <p className={`text-[11px] font-medium ${theme.mutedText}`}>
                    {q.shortLabel}
                  </p>
                  <p className={`mt-0.5 text-sm ${theme.heading}`}>
                    {(answers[q.id] ?? "").trim() || "-"}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={handleReset}
                className={`min-h-[40px] rounded-xl border px-4 text-xs font-medium transition-colors duration-200 active:scale-[0.98] ${theme.optionIdle}`}
              >
                Ubah jawaban
              </button>
            </div>
          </div>
        ) : (
          <form
            key={`quiz-step-${step}`}
            onSubmit={handleNextOrSubmit}
            className="animate-flip-in-3d mt-5"
          >
            <label
              htmlFor={`quiz-${current.id}`}
              className={`block text-sm leading-relaxed font-medium sm:text-base ${theme.heading}`}
            >
              {current.question}
            </label>

            <input
              id={`quiz-${current.id}`}
              type="text"
              value={currentAnswer}
              onChange={(e) => handleChange(e.target.value)}
              placeholder={current.placeholder}
              maxLength={140}
              className={`mt-3 min-h-[44px] w-full rounded-xl border px-3.5 text-sm outline-none transition-colors duration-200 placeholder:opacity-60 ${theme.optionIdle}`}
            />

            {hint && (
              <p className={`mt-2.5 text-xs ${theme.replyText}`}>{hint}</p>
            )}

            <div className="mt-4 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setStep((prev) => Math.max(0, prev - 1));
                  setHint(null);
                }}
                disabled={step === 0}
                className={`min-h-[42px] rounded-xl border px-4 text-sm transition-colors duration-200 active:scale-[0.98] disabled:opacity-35 ${theme.optionIdle}`}
              >
                Balik
              </button>

              <button
                type="submit"
                className={`min-h-[42px] rounded-xl border px-5 text-sm font-medium transition-colors duration-200 active:scale-[0.98] ${theme.optionSelected}`}
              >
                {isLastStep ? "Kirim jawaban" : "Lanjut"}
              </button>
            </div>
          </form>
        )}
      </div>

      {!submitted && (
        <div
          className={`relative z-10 mt-4 min-h-[2.75rem] border-t pt-3.5 text-center ${theme.divider}`}
        >
          <p className={`text-xs leading-relaxed ${theme.mutedText}`}>
            Jawab santai aja ya Kak, ga ada yang salah kok
          </p>
        </div>
      )}
    </div>
  );
}
