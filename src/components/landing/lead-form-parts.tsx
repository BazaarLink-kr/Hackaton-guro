"use client";

import { inputCls } from "@/components/input-styles";

/** 안내 페이지 폼 공통 부품 */
export function Field({
  label,
  required,
  hint,
  ...props
}: { label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium">
        {label}
        {required && <span className="text-violet-600"> *</span>}
      </span>
      <input className={inputCls} required={required} {...props} />
      {hint && <span className="text-xs text-zinc-500">{hint}</span>}
    </label>
  );
}

export function TextArea({ label, ...props }: { label: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium">{label}</span>
      <textarea className={inputCls} rows={3} {...props} />
    </label>
  );
}

export function Consent({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <label className="flex items-start gap-2 text-sm">
      <input type="checkbox" name={name} required className="mt-1" />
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
