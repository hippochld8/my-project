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
    id: "hobby",
    shortLabel: "Hobi",
    question: "Hobi kakak ngapain sih?",
    placeholder: "Misal nonton, dengerin musik, baca, atau rebahan...",
  },
  {
    id: "color",
    shortLabel: "Warna favorit",
    question: "Warna favorit kakak apa?",
    placeholder: "Misal biru, krem, hitam, pastel...",
  },
  {
    id: "sport",
    shortLabel: "Olahraga",
    question: "Suka olahraga ga? kalau suka, olahraga apa?",
    placeholder: "Misal lari, badminton, gym, atau tim nonton aja...",
  },
  {
    id: "food",
    shortLabel: "Makanan & minuman",
    question: "Makanan dan minuman favorit kakak apa?",
    placeholder: "Misal dimsum, mie ayam, es matcha, kopi susu...",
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
    hobby: "",
    color: "",
    sport: "",
    food: "",
  });
  const [submitted, setSubmitted] = useState(false);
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

    const filledCount = QUIZ_QUESTIONS.filter(
      (q) => (answers[q.id] ?? "").trim().length > 0
    ).length;

    if (filledCount === 0) {
      setHint("Isi minimal satu jawaban dulu ya, Kak.");
      return;
    }

    const summaryLines = QUIZ_QUESTIONS.map((q, idx) => {
      const text = (answers[q.id] ?? "").trim() || "-";
      return `${idx + 1}. ${q.shortLabel}: ${text}`;
    }).join("\n");

    onSubmitAnswers(summaryLines);
    setSubmitted(true);
    setHint(null);
  };

  const handleReset = () => {
    setSubmitted(false);
    setStep(0);
    setHint(null);
  };

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded-2xl border px-5 py-6 text-left transition-transform duration-300 lg:hover:-translate-y-0.5 sm:px-7 ${theme.cardBg}`}
    >
      <CardFloralDecor variant="garland" />
      <div className="relative z-10 flex items-center justify-between gap-3">
        <p
          className={`font-serif text-2xl tracking-[-0.01em] ${theme.heading}`}
        >
          Iseng nanya dikit ya, Kak
        </p>
        {!submitted && (
          <span className={`text-xs font-medium tabular-nums ${theme.mutedText}`}>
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
                    ? "bg-current opacity-90"
                    : hasVal
                      ? "bg-current opacity-50"
                      : "bg-current opacity-15"
                } ${theme.replyText}`}
              />
            );
          })}
        </div>
      )}

      {submitted ? (
        <div className="relative z-10 mt-4">
          <p className={`text-sm leading-relaxed ${theme.replyText}`}>
            Makasih udah dijawab, Kak! Lumayan banget nih buat bahan update besok biar makin pas.
          </p>

          <div
            className={`mt-4 grid grid-cols-1 gap-2 border-t pt-4 sm:grid-cols-2 ${theme.divider}`}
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
        <form onSubmit={handleNextOrSubmit} className="relative z-10 mt-5">
          <label
            htmlFor={`quiz-${current.id}`}
            className={`block text-base font-medium leading-snug ${theme.heading}`}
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
            className={`mt-3 min-h-[46px] w-full rounded-xl border px-4 text-sm outline-none transition-colors duration-200 placeholder:opacity-60 ${theme.optionIdle}`}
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
  );
}
