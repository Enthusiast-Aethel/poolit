import { useState, useMemo } from "react";
import api from "../../api/client";
import { useToast } from "../Toast";
import { Modal, Field, inputCls, btnPrimary, btnSecondary } from "../ui";
import { kes } from "../../utils/format";
import { isoDate } from "../../utils/dates";

const PAYMENT_TYPES = [
  { code: "contribution", label: "Contribution", type: "monthly" },
  { code: "loan_repayment", label: "Loan repayment", type: "loan" },
  { code: "welfare", label: "Welfare", type: "welfare" },
];

export default function SinglePaymentTab({ activeChama, members, contributionTypes, onSuccess, onClose }) {
  const toast = useToast();
  const [member, setMember] = useState("");
  const [paymentType, setPaymentType] = useState("contribution");
  const [amount, setAmount] = useState("");
  const [paidOn, setPaidOn] = useState(isoDate());
  const [referenceCode, setReferenceCode] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const activeType = useMemo(() => PAYMENT_TYPES.find(t => t.code === paymentType), [paymentType]);

  const handleSubmit = async () => {
    setSubmitError("");
    if (!member) return setSubmitError("Select the member who made the payment.");
    if (!amount || Number(amount) <= 0) return setSubmitError("Enter a valid amount.");

    setSubmitting(true);
    try {
      const typeId = contributionTypes.find(t => t.code === paymentType)?._id;
      const payload = {
        memberId: member,
        contributionType: paymentType,
        amount: Number(amount),
        paymentDate: paidOn,
        referenceCode: referenceCode.trim().toUpperCase() || undefined,
        notes: notes.trim() || undefined,
        year: new Date(paidOn).getFullYear(),
        month: activeType?.type === "monthly" ? new Date(paidOn).getMonth() + 1 : undefined,
      };

      const res = await api.post(`/chamas/${activeChama._id}/contributions/bulk`, {
        paymentDate: paidOn,
        contributionType: paymentType,
        rows: [payload],
      });

      if (res.data.errors?.length) {
        setSubmitError(res.data.errors.map(e => e.message).join(", "));
      } else {
        toast(`${kes(res.data.totalAmount || Number(amount))} recorded`);
        onSuccess();
        onClose();
      }
    } catch (e) {
      setSubmitError(e.response?.data?.message || "Could not record the payment.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <Field label="Member">
        <select className={inputCls} value={member} onChange={e => setMember(e.target.value)}>
          <option value="">Select a member…</option>
          {members.filter(m => m.isActive).map(m => (
            <option key={m._id} value={m._id}>
              {m.memberNo ? `#${m.memberNo} · ` : ""}{m.name}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Payment type">
        <select className={inputCls} value={paymentType} onChange={e => setPaymentType(e.target.value)}>
          {PAYMENT_TYPES.map(t => (
            <option key={t.code} value={t.code}>{t.label}</option>
          ))}
        </select>
      </Field>

      <Field label="Amount (KES)">
        <input type="number" min="1" className={inputCls} value={amount} onChange={e => setAmount(e.target.value)} />
      </Field>

      <Field label="Payment date">
        <input type="date" className={inputCls} value={paidOn} onChange={e => setPaidOn(e.target.value)} />
      </Field>

      <Field label="Reference code (M-Pesa/Bank)" hint="e.g. SJK4L9X2QP">
        <input className={inputCls} value={referenceCode} onChange={e => setReferenceCode(e.target.value)} placeholder="Reference code" />
      </Field>

      <Field label="Notes (optional)">
        <textarea rows={2} className={`${inputCls} h-auto py-2`} value={notes} onChange={e => setNotes(e.target.value)} />
      </Field>

      {submitError && (
        <p role="alert" className="p-3 rounded-lg bg-error-container text-on-error-container font-body-sm">
          {submitError}
        </p>
      )}

      <div className="flex justify-end gap-3 pt-2">
        <button className={btnSecondary} onClick={onClose}>Cancel</button>
        <button className={btnPrimary} onClick={handleSubmit} disabled={submitting}>
          {submitting ? "Recording…" : "Record payment"}
        </button>
      </div>
    </div>
  );
}