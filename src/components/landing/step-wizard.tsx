"use client";

import Image from "next/image";
import Link from "next/link";
import { Check } from "lucide-react";
import { startTransition, useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import type { LeadFormState } from "@/app/(landing)/welcome/actions";
import { ErrorList } from "@/components/form-parts";
import { Honeypot } from "@/components/landing/lead-form-parts";
import { Turnstile, useCaptcha } from "@/components/turnstile";
import { firstStepWithField, type WizardStep } from "@/lib/domain/leads";

export type WizardLabels = {
  back: string;
  next: string;
  submit: string;
  submitting: string;
  backToGuide: string;
  progress: (current: number, total: number) => string;
};

/** 확인 단계에 보여 줄 입력값 스냅샷 (같은 이름이 여러 개면 배열) */
export type WizardValues = Record<string, string | string[]>;

const initial: LeadFormState = { status: "idle", errors: [], fields: [] };

/**
 * 단계별 등록 화면. 모든 단계를 하나의 form 안에 두고 현재 단계만 보여 준다(마지막에 한 번에 전송).
 * - 브라우저 기본 검사는 단계마다 직접 돌린다(form noValidate — 숨은 단계의 필수칸이 [다음]을 막지 않게)
 * - 제출은 onSubmit 에서 action 을 직접 부른다: form action prop 을 쓰면 React 19 가 제출 뒤 입력값을 지운다
 * - 서버가 필드 오류를 돌려주면 그 필드가 있는 첫 단계로 돌아간다
 */
export function StepWizard({
  steps,
  action,
  labels,
  guideHref,
  renderStep,
  validateStep,
  done,
  lang,
}: {
  steps: readonly WizardStep[];
  action: (state: LeadFormState, fd: FormData) => Promise<LeadFormState>;
  labels: WizardLabels;
  guideHref: string;
  renderStep: (id: string, values: WizardValues) => ReactNode;
  /** 기본 검사로 잡지 못하는 단계 규칙. 문제가 있으면 안내 문구를 돌려준다 */
  validateStep?: (id: string, form: HTMLFormElement) => string | null;
  done: ReactNode;
  lang: "ko" | "ja";
}) {
  const [state, formAction, pending] = useActionState(action, initial);
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<WizardValues>({});
  const [hint, setHint] = useState<string | null>(null);
  const cap = useCaptcha();
  const formRef = useRef<HTMLFormElement>(null);
  const boxes = useRef<(HTMLDivElement | null)[]>([]);
  const moved = useRef(false);
  const last = steps.length - 1;

  // 서버 결과가 필드 오류면 그 단계로 돌아간다 (결과가 바뀔 때 한 번)
  const [seen, setSeen] = useState(state);
  if (seen !== state) {
    setSeen(state);
    const at = state.status === "error" ? firstStepWithField(steps, state.fields) : -1;
    if (at >= 0 && at !== step) setStep(at);
  }

  // 단계가 바뀌면 그 단계의 첫 입력칸으로 포커스 (처음 열 때는 제외)
  useEffect(() => {
    if (!moved.current) return;
    boxes.current[step]?.querySelector<HTMLElement>("input:not([type=hidden]), select, textarea")?.focus();
  }, [step]);

  function snapshot(form: HTMLFormElement): WizardValues {
    const fd = new FormData(form);
    const out: WizardValues = {};
    for (const key of new Set(fd.keys())) {
      const all = fd.getAll(key).filter((v): v is string => typeof v === "string");
      out[key] = all.length > 1 ? all : (all[0] ?? "");
    }
    return out;
  }

  function stepValid(i: number): boolean {
    const box = boxes.current[i];
    const form = formRef.current;
    if (!box || !form) return false;
    for (const el of box.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>("input, select, textarea")) {
      if (!el.checkValidity()) {
        el.reportValidity();
        return false;
      }
    }
    const extra = validateStep?.(steps[i].id, form) ?? null;
    setHint(extra);
    return extra === null;
  }

  function go(i: number) {
    moved.current = true;
    setHint(null);
    if (formRef.current && i === last) setValues(snapshot(formRef.current));
    setStep(i);
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending || !stepValid(step)) return;
    if (step < last) return go(step + 1);
    const fd = new FormData(e.currentTarget);
    startTransition(() => formAction(fd));
  }

  const progress = ((state.status === "done" ? steps.length : step) / steps.length) * 100;

  return (
    <div lang={lang} className="flex min-h-dvh flex-col">
      <header className="grid grid-cols-[auto_1fr_auto] items-center gap-4 px-5 py-4 sm:px-8">
        <Link href={guideHref} className="flex items-center gap-2">
          <Image src="/logo.png" alt="" width={28} height={28} className="size-7 rounded-full" />
          <span className="hidden font-semibold tracking-tight sm:inline">BazaarLink</span>
        </Link>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
          aria-label={labels.progress(Math.min(step + 1, steps.length), steps.length)}
          className="mx-auto h-1 w-full max-w-md overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800"
        >
          <div className="h-full rounded-full bg-violet-600 transition-[width] duration-300" style={{ width: `${progress}%` }} />
        </div>
        <Link
          href={guideHref}
          className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800"
        >
          {labels.backToGuide}
        </Link>
      </header>

      <div className="mx-auto grid w-full max-w-5xl flex-1 gap-10 px-5 pt-6 pb-16 sm:px-8 md:grid-cols-[200px_1fr] md:pt-14">
        <ol className="hidden flex-col md:flex" aria-label={labels.progress(step + 1, steps.length)}>
          {steps.map((s, i) => {
            const complete = state.status === "done" || i < step;
            const current = state.status !== "done" && i === step;
            return (
              <li key={s.id} aria-current={current ? "step" : undefined} className="flex gap-3">
                <span className="flex flex-col items-center">
                  <span
                    className={`flex size-6 items-center justify-center rounded-full border-2 text-xs ${
                      complete
                        ? "border-emerald-500 bg-emerald-500 text-white"
                        : current
                          ? "border-violet-600 text-violet-600"
                          : "border-zinc-300 text-zinc-400 dark:border-zinc-700"
                    }`}
                  >
                    {complete ? <Check aria-hidden className="size-3.5" strokeWidth={3} /> : null}
                  </span>
                  {i < last && <span className="my-1 h-8 w-px bg-zinc-200 dark:bg-zinc-800" />}
                </span>
                <span className={`pt-0.5 text-sm ${current ? "font-semibold text-violet-700 dark:text-violet-400" : "text-zinc-500"}`}>{s.title}</span>
              </li>
            );
          })}
        </ol>

        <div className="w-full max-w-xl">
          {state.status === "done" ? (
            <div role="status" className="flex flex-col gap-5">
              {done}
              <Link href={guideHref} className="text-sm text-zinc-500 underline">
                {labels.backToGuide}
              </Link>
            </div>
          ) : (
            <form ref={formRef} noValidate onSubmit={onSubmit} onChange={() => hint && setHint(null)} className="flex flex-col gap-6">
              <p className="text-xs font-medium text-zinc-500 md:hidden">{labels.progress(step + 1, steps.length)}</p>
              {steps.map((s, i) => (
                <div
                  key={s.id}
                  ref={(el) => {
                    boxes.current[i] = el;
                  }}
                  hidden={i !== step}
                  inert={i !== step}
                  className="flex flex-col gap-5"
                >
                  {renderStep(s.id, values)}
                </div>
              ))}
              <Honeypot />
              {step === last && (
                <>
                  <input type="hidden" name="captchaToken" value={cap.token} />
                  <Turnstile onToken={cap.setToken} resetKey={pending} language={lang} />
                </>
              )}
              {hint && (
                <p role="alert" className="text-sm text-red-600 dark:text-red-400">
                  {hint}
                </p>
              )}
              <ErrorList errors={state.errors} />
              <div className="flex items-center justify-between gap-3 pt-2">
                {step > 0 ? (
                  <button
                    type="button"
                    onClick={() => go(step - 1)}
                    className="rounded-lg border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800"
                  >
                    {labels.back}
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="submit"
                  disabled={pending || (step === last && cap.waiting)}
                  className="rounded-lg bg-zinc-950 px-6 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-40 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
                >
                  {step < last ? labels.next : pending ? labels.submitting : labels.submit}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

/** 단계 제목(질문) + 설명 */
export function StepHeading({ title, desc }: { title: string; desc?: string }) {
  return (
    <div className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">{title}</h1>
      {desc && <p className="text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">{desc}</p>}
    </div>
  );
}

/** 확인 단계의 입력 요약 */
export function Summary({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-xl border border-zinc-200 bg-white p-4 text-sm dark:border-zinc-800 dark:bg-zinc-900">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-zinc-500">{k}</dt>
          <dd className="break-all">{v || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
