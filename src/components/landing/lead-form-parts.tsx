"use client";

/** 등록 화면 입력칸 — 앱 화면 입력칸(input-styles)보다 크게 */
export const landingInputCls =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-[15px] outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100 dark:border-zinc-700 dark:bg-zinc-950 dark:focus:ring-violet-950";

/** 안내 페이지 폼 공통 부품 */
export function Field({
  label,
  required,
  hint,
  ...props
}: { label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="font-medium">
        {label}
        {required && <span className="text-violet-600"> *</span>}
      </span>
      <input className={landingInputCls} required={required} {...props} />
      {hint && <span className="text-xs text-zinc-500">{hint}</span>}
    </label>
  );
}

export function TextArea({ label, ...props }: { label: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium">{label}</span>
      <textarea className={landingInputCls} rows={3} {...props} />
    </label>
  );
}

export function Consent({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <label className="flex items-start gap-2.5 text-sm leading-relaxed">
      <input type="checkbox" name={name} required className="mt-1 size-4 accent-violet-600" />
      <span>{children}</span>
    </label>
  );
}

/** 봇만 채우는 숨은 입력칸. 사람에게는 보이지 않고 스크린리더도 건너뛴다 */
export function Honeypot() {
  return (
    <div aria-hidden className="hidden">
      <label>
        Website
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  );
}

export function DoneMessage({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
      {children}
    </p>
  );
}

/** 카드형 선택지 (라디오·체크박스). 선택되면 테두리·배경이 강조된다 */
export function ChoiceCard({
  type,
  name,
  value,
  label,
  desc,
  required,
  defaultChecked,
}: {
  type: "radio" | "checkbox";
  name: string;
  value: string;
  label: string;
  desc?: string;
  required?: boolean;
  defaultChecked?: boolean;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3 text-[15px] transition-colors hover:border-zinc-300 has-[:checked]:border-violet-500 has-[:checked]:bg-violet-50/60 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700 dark:has-[:checked]:border-violet-500 dark:has-[:checked]:bg-violet-950/40">
      <input type={type} name={name} value={value} required={required} defaultChecked={defaultChecked} className="mt-1 size-4 accent-violet-600" />
      <span className="flex flex-col gap-0.5">
        <span className="font-medium">{label}</span>
        {desc && <span className="text-sm text-zinc-500">{desc}</span>}
      </span>
    </label>
  );
}
