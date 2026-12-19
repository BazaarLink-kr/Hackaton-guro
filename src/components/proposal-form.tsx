"use client";

import { useState, useTransition } from "react";
import { READ_ONLY_TITLE, ReadOnlyHint, useReadOnly } from "@/components/read-only";
import { createProposal } from "@/app/(app)/proposals/actions";
import { inputCls } from "@/components/input-styles";
import { ErrorList, Field, Grid, Section, primaryBtnCls } from "@/components/form-parts";
import type { SenderInfo } from "@/lib/domain/types";

export type ProposalProduct = { assessmentId: string; name: string; version: number; score: number };
export type ProposalBuyer = { id: string; label: string };
type Sender = Record<keyof SenderInfo, string>;

/** 1단계 ③ 제안 — 검증된 제품 + 대상 바이어 + 발신자 → 한/일 초안 생성 (+ 제안 기록) */
export function ProposalForm({
  products,
  buyers,
  initialAssessmentId,
  initialBuyerId,
  parentOutreachId,
  sender: initialSender,
}: {
  products: ProposalProduct[];
  buyers: ProposalBuyer[];
  initialAssessmentId: string;
  initialBuyerId: string;
  /** 신규 제안: 원 제안의 바이어로 고정 */
  parentOutreachId: string | null;
  sender: Sender;
}) {
  const [assessmentId, setAssessmentId] = useState(initialAssessmentId);
  const [buyerId, setBuyerId] = useState(initialBuyerId);
  const [sender, setSender] = useState(initialSender);
  const [errors, setErrors] = useState<string[]>([]);
  const readOnly = useReadOnly();
  const [pending, startTransition] = useTransition();
  const setS = (key: keyof Sender) => (v: string) => setSender((s) => ({ ...s, [key]: v }));

  function submit() {
    setErrors([]);
    if (!assessmentId) return setErrors(["제안할 제품을 골라 주세요."]);
    startTransition(async () => {
      const res = await createProposal({ assessmentId, sender, buyerId: buyerId || null, parentOutreachId });
      if (res && !res.ok) setErrors(res.errors);
    });
  }

  return (
    <form
      className="flex max-w-4xl flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <Section title="1. 어떤 제품을, 누구에게?" desc="팔릴지 확인을 마친 제품만 고를 수 있어요. 가장 최근 확인 결과로 제안서를 만들어요.">
        <Grid>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">제품 *</span>
            <select className={inputCls} value={assessmentId} onChange={(e) => setAssessmentId(e.target.value)} disabled={!!parentOutreachId}>
              <option value="">선택</option>
              {products.map((p) => (
                <option key={p.assessmentId} value={p.assessmentId}>
                  {p.name} — {p.score}점 (v{p.version})
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">보낼 바이어</span>
            <select className={inputCls} value={buyerId} onChange={(e) => setBuyerId(e.target.value)} disabled={!!parentOutreachId}>
              <option value="">나중에 고르기 (제안서만 만들기)</option>
              {buyers.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label}
                </option>
              ))}
            </select>
            <span className="text-xs text-zinc-500">바이어를 고르면 그 바이어에게 보낼 준비가 함께 돼요.</span>
          </label>
        </Grid>
      </Section>

      <Section title="2. 보내는 사람 (우리 회사) 정보" desc="지난번에 쓴 값을 불러왔어요. 비워 두면 일본어 제안서에 【会社名】처럼 빈칸 표시가 들어가요.">
        <Grid cols={3}>
          <Field label="회사명" value={sender.company} onChange={setS("company")} />
          <Field label="담당자명" value={sender.name} onChange={setS("name")} />
          <Field label="직함" value={sender.title} onChange={setS("title")} />
          <Field label="이메일" value={sender.email} onChange={setS("email")} />
          <Field label="전화" value={sender.phone} onChange={setS("phone")} />
          <Field label="웹사이트" value={sender.website} onChange={setS("website")} />
        </Grid>
      </Section>

      <ErrorList errors={errors} />
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending || products.length === 0 || readOnly} title={readOnly ? READ_ONLY_TITLE : undefined} className={primaryBtnCls}>
          {pending ? "만드는 중..." : "제안서 만들기"}
        </button>
        <ReadOnlyHint />
      </div>
    </form>
  );
}
