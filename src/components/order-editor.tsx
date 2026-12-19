"use client";

import { useState, useTransition } from "react";
import { READ_ONLY_TITLE, ReadOnlyHint, useReadOnly } from "@/components/read-only";
import { addReceipt, deleteReceipt, saveOrder } from "@/app/(app)/deals/actions";
import { inputCls } from "@/components/input-styles";
import { CURRENCIES, PAYMENT_LABEL, derivePayment, formatMoney, type Currency, type PaymentStatus } from "@/lib/domain/deal";
import { PAYMENT_HINT } from "@/lib/domain/hints";

export type ReceiptView = { id: string; amount: number; receivedAt: string; note: string | null };
export type OrderView = {
  id: string;
  quoteId: string | null;
  quantity: number;
  unitPrice: number | null;
  currency: string;
  orderedAt: string;
  shippedAt: string | null;
  invoiceAmount: number | null;
  invoicedAt: string | null;
  dueDate: string | null;
  note: string | null;
  receipts: ReceiptView[];
};
export type QuoteOption = { id: string; label: string; unitPrice: number | null; currency: string };

export const PAYMENT_TONE: Record<PaymentStatus, string> = {
  PENDING: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
  INVOICED: "bg-sky-100 text-sky-800 dark:bg-sky-900 dark:text-sky-200",
  PARTIALLY_PAID: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
  PAID: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
  OVERDUE: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
};

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  return (
    <span title={PAYMENT_HINT[status]} className={`cursor-help rounded px-1.5 py-0.5 text-xs font-medium ${PAYMENT_TONE[status]}`}>
      {PAYMENT_LABEL[status]}
    </span>
  );
}

const dash = <span className="text-zinc-400">미입력</span>;

/** 제안 기록 단위 발주 목록 + 대금 회수(입금) 기록 */
export function OrderEditor({
  outreachId,
  orders,
  quotes,
  today,
}: {
  outreachId: string;
  orders: OrderView[];
  quotes: QuoteOption[];
  today: string;
}) {
  const [editing, setEditing] = useState<string | "new" | null>(null);

  return (
    <div className="flex flex-col gap-3">
      {orders.length === 0 && editing !== "new" && <p className="text-sm text-zinc-500">아직 발주가 없습니다.</p>}
      {orders.map((o, i) =>
        editing === o.id ? (
          <OrderForm key={o.id} outreachId={outreachId} order={o} quotes={quotes} onDone={() => setEditing(null)} />
        ) : (
          <OrderCard key={o.id} order={o} index={orders.length - i} today={today} onEdit={() => setEditing(o.id)} />
        ),
      )}
      {editing === "new" ? (
        <OrderForm outreachId={outreachId} quotes={quotes} onDone={() => setEditing(null)} />
      ) : (
        <button
          type="button"
          onClick={() => setEditing("new")}
          className="self-start rounded-full border border-dashed border-zinc-400 px-3 py-1.5 text-sm text-zinc-600 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-900"
        >
          + 발주 추가
        </button>
      )}
    </div>
  );
}

function OrderCard({ order: o, index, today, onEdit }: { order: OrderView; index: number; today: string; onEdit: () => void }) {
  const pay = derivePayment(o, today);
  return (
    <div className="rounded-xl border border-zinc-200 p-3 text-sm dark:border-zinc-800">
      <div className="flex items-start justify-between gap-2">
        <p className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-zinc-500">발주 #{index}</span>
          <b>{o.quantity.toLocaleString()}개</b>
          <span className="text-zinc-500">× {o.unitPrice !== null ? formatMoney(o.unitPrice, o.currency) : "단가 미입력"}</span>
          <PaymentBadge status={pay.status} />
        </p>
        <button
          type="button"
          onClick={onEdit}
          className="rounded-md border border-zinc-300 px-2 py-0.5 text-xs hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          수정
        </button>
      </div>
      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-4">
        <Item label="발주일">{o.orderedAt}</Item>
        <Item label="출고일">{o.shippedAt ?? <span className="text-zinc-400">미출고</span>}</Item>
        <Item label="청구액">{o.invoiceAmount !== null ? formatMoney(o.invoiceAmount, o.currency) : dash}</Item>
        <Item label="입금 예정일">{o.dueDate ?? dash}</Item>
        <Item label="입금 합계">{formatMoney(pay.paid, o.currency)}</Item>
        <Item label="미수금">{pay.outstanding !== null ? formatMoney(pay.outstanding, o.currency) : <span className="text-zinc-400">청구액 미입력</span>}</Item>
      </dl>
      {o.note && <p className="mt-2 whitespace-pre-line text-xs text-zinc-600 dark:text-zinc-400">{o.note}</p>}
      <Receipts order={o} />
    </div>
  );
}

function Receipts({ order }: { order: OrderView }) {
  const [amount, setAmount] = useState("");
  const [receivedAt, setReceivedAt] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const readOnly = useReadOnly();
  const [pending, startTransition] = useTransition();

  const run = (fn: () => Promise<{ ok: boolean; errors?: string[] }>, reset = false) => {
    setErrors([]);
    startTransition(async () => {
      const r = await fn();
      if (!r.ok) setErrors(r.errors ?? []);
      else if (reset) {
        setAmount("");
        setReceivedAt("");
      }
    });
  };

  return (
    <div className={`mt-3 border-t border-zinc-100 pt-2 dark:border-zinc-800 ${pending ? "opacity-60" : ""}`}>
      <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">입금 기록</p>
      {order.receipts.length > 0 && (
        <ul className="mt-1 flex flex-col gap-0.5 text-xs">
          {order.receipts.map((r) => (
            <li key={r.id} className="flex items-center gap-2">
              <span className="tabular-nums">{r.receivedAt}</span>
              <b>{formatMoney(r.amount, order.currency)}</b>
              {r.note && <span className="text-zinc-500">{r.note}</span>}
              <button
                type="button"
                onClick={() => confirm("이 입금 기록을 삭제할까요?") && run(() => deleteReceipt(r.id))}
                disabled={readOnly}
                className="text-zinc-400 hover:text-red-600"
              >
                삭제
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
        {/* inputCls는 w-full이라 폭은 감싸는 요소로 고정 */}
        <span className="w-36">
          <input
            className={`${inputCls} text-xs`}
            inputMode="decimal"
            placeholder={`입금액 (${order.currency})`}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </span>
        <span className="w-40">
          <input type="date" aria-label="입금일" className={`${inputCls} text-xs`} value={receivedAt} onChange={(e) => setReceivedAt(e.target.value)} />
        </span>
        <button
          type="button"
          disabled={!amount || !receivedAt || readOnly}
          onClick={() => run(() => addReceipt({ orderId: order.id, amount, receivedAt }), true)}
          className="rounded-md bg-zinc-900 px-2 py-1 text-xs text-white disabled:opacity-40 dark:bg-white dark:text-zinc-900"
        >
          입금 추가
        </button>
        <ReadOnlyHint />
        {errors.map((e) => (
          <span key={e} className="text-xs text-red-600">
            {e}
          </span>
        ))}
      </div>
    </div>
  );
}

function OrderForm({
  outreachId,
  order,
  quotes,
  onDone,
}: {
  outreachId: string;
  order?: OrderView;
  quotes: QuoteOption[];
  onDone: () => void;
}) {
  const [v, setV] = useState({
    quoteId: order?.quoteId ?? "",
    quantity: order?.quantity.toString() ?? "",
    unitPrice: order?.unitPrice?.toString() ?? "",
    currency: (order?.currency ?? "JPY") as Currency,
    orderedAt: order?.orderedAt ?? "",
    shippedAt: order?.shippedAt ?? "",
    invoiceAmount: order?.invoiceAmount?.toString() ?? "",
    invoicedAt: order?.invoicedAt ?? "",
    dueDate: order?.dueDate ?? "",
    note: order?.note ?? "",
  });
  const [errors, setErrors] = useState<string[]>([]);
  const readOnly = useReadOnly();
  const [pending, startTransition] = useTransition();
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((s) => ({ ...s, [k]: e.target.value }));

  // 수량×단가 계산값은 '제안'으로만 보여주고, 누르면 청구액에 넣는다 (자동 입력하지 않음)
  const qty = Number(v.quantity);
  const price = Number(v.unitPrice);
  const computed = v.quantity && v.unitPrice && qty > 0 && price >= 0 ? Math.round(qty * price * 100) / 100 : null;

  return (
    <form
      className="flex flex-col gap-3 rounded-xl border border-violet-300 p-3 text-sm dark:border-violet-800"
      onSubmit={(e) => {
        e.preventDefault();
        setErrors([]);
        startTransition(async () => {
          const r = await saveOrder(order?.id ?? null, { outreachId, ...v });
          if (r.ok) onDone();
          else setErrors(r.errors);
        });
      }}
    >
      {quotes.length > 0 && (
        <Field label="근거 견적 (선택)">
          <select
            className={inputCls}
            value={v.quoteId}
            onChange={(e) => {
              const q = quotes.find((x) => x.id === e.target.value);
              setV((s) => ({
                ...s,
                quoteId: e.target.value,
                ...(q && !s.unitPrice && q.unitPrice !== null ? { unitPrice: q.unitPrice.toString(), currency: q.currency as Currency } : {}),
              }));
            }}
          >
            <option value="">선택 안 함</option>
            {quotes.map((q) => (
              <option key={q.id} value={q.id}>
                {q.label}
              </option>
            ))}
          </select>
        </Field>
      )}
      <div className="grid gap-3 sm:grid-cols-4">
        <Field label="수량 (개) *">
          <input className={inputCls} inputMode="numeric" value={v.quantity} onChange={set("quantity")} />
        </Field>
        <Field label="단가">
          <input className={inputCls} inputMode="decimal" value={v.unitPrice} onChange={set("unitPrice")} />
        </Field>
        <Field label="통화">
          <select className={inputCls} value={v.currency} onChange={set("currency")}>
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="발주일 *">
          <input type="date" className={inputCls} value={v.orderedAt} onChange={set("orderedAt")} />
        </Field>
        <Field label="출고(선적)일">
          <input type="date" className={inputCls} value={v.shippedAt} onChange={set("shippedAt")} />
        </Field>
        <Field label="청구액">
          <input className={inputCls} inputMode="decimal" value={v.invoiceAmount} onChange={set("invoiceAmount")} />
          {computed !== null && String(computed) !== v.invoiceAmount && (
            <button
              type="button"
              onClick={() => setV((s) => ({ ...s, invoiceAmount: String(computed) }))}
              className="text-left text-[11px] text-violet-700 hover:underline dark:text-violet-300"
            >
              수량×단가 {formatMoney(computed, v.currency)} 넣기
            </button>
          )}
        </Field>
        <Field label="청구일">
          <input type="date" className={inputCls} value={v.invoicedAt} onChange={set("invoicedAt")} />
        </Field>
        <Field label="입금 예정일">
          <input type="date" className={inputCls} value={v.dueDate} onChange={set("dueDate")} />
        </Field>
      </div>
      <Field label="메모">
        <textarea className={inputCls} rows={2} value={v.note} onChange={set("note")} />
      </Field>
      {errors.length > 0 && (
        <ul className="rounded-lg bg-red-50 p-2 text-xs text-red-700 dark:bg-red-950 dark:text-red-300">
          {errors.map((e) => (
            <li key={e}>・{e}</li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={pending || readOnly}
          title={readOnly ? READ_ONLY_TITLE : undefined}
          className="rounded-lg bg-zinc-900 px-3 py-1.5 font-medium text-white disabled:opacity-50 dark:bg-white dark:text-zinc-900"
        >
          {pending ? "저장 중..." : order ? "수정 저장" : "발주 저장"}
        </button>
        <button type="button" onClick={onDone} className="rounded-lg border border-zinc-300 px-3 py-1.5 dark:border-zinc-700">
          취소
        </button>
        <ReadOnlyHint />
      </div>
    </form>
  );
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-zinc-500">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-medium">{label}</span>
      {children}
    </label>
  );
}
