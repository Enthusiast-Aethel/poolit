import { useState, useMemo } from "react";
import api from "../../api/client";
import { useToast } from "../Toast";
import { Field, inputCls, btnPrimary, btnSecondary } from "../ui";
import { FINE_REASONS } from "../IssueFineModal";
import { kes } from "../../utils/format";

const Pill = ({ tone, children }) => (
  <span className={`inline-flex px-2 py-0.5 rounded-full font-label-sm text-[11px] font-bold ${
    tone === "bad" ? "bg-error-container text-on-error-container" :
    tone === "good" ? "bg-tertiary-fixed text-on-tertiary-fixed-variant" :
    tone === "warn" ? "bg-warning-container text-on-warning-container" :
    "bg-surface-container text-on-surface-variant"
  }`}>{children}</span>
);

const STATUS = { unpaid: ["bad", "Unpaid"], paid: ["good", "Paid"], waived: ["neutral", "Waived"] };

export default function FinesQueueTab({ activeChama, fines, onSuccess, onClose }) {
  const toast = useToast();
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [action, setAction] = useState("settle");
  const [referenceCode, setReferenceCode] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("M-Pesa");
  const [waivedReason, setWaivedReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const unpaidFines = useMemo(() => fines.filter(f => f.status === "unpaid"), [fines]);
  const selectedFines = unpaidFines.filter(f => selectedIds.has(f._id));
  const totalAmount = useMemo(() => selectedFines.reduce((s, f) => s + f.amount, 0), [selectedFines]);

  const handleSelect = (id, checked) => {
    const newSelected = new Set(selectedIds);
    if (checked) newSelected.add(id);
    else newSelected.delete(id);
    setSelectedIds(newSelected);
  };

  const handleSubmit = async () => {
    setSubmitError("");
    if (selectedIds.size === 0) {
      setSubmitError("Select at least one fine.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        action,
        fineIds: Array.from(selectedIds),
        ...(action === "settle" && { referenceCode, paymentMethod }),
        ...(action === "waive" && { waivedReason }),
      };
      const res = await api.patch(`/chamas/${activeChama._id}/fines/bulk-resolve`, payload);
      
      if (res.data.errors?.length) {
        setSubmitError(res.data.errors.map(e => e.message).join(", "));
      } else {
        toast(`${res.data.totalResolved} fines resolved`);
        onSuccess(); onClose();
      }
    } catch (e) {
      setSubmitError(e.response?.data?.message || "Could not resolve fines.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 mb-4">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={selectedIds.size > 0} onChange={() => {}} />
          <span className="font-label-md">Select all</span>
        </label>
        <select className={inputCls} value={action} onChange={e => setAction(e.target.value)}>
          <option value="settle">Settle</option>
          <option value="waive">Waive</option>
        </select>
      </div>

      {selectedFines.length === 0 && unpaidFines.length > 0 && (
        <div className="rounded-xl bg-warning-container p-4">
          <p className="font-body-md text-on-warning-container">
            No fines selected. Please select fines from the list above.
          </p>
        </div>
      )}

      {unpaidFines.length === 0 && (
        <div className="text-center py-8 text-on-surface-variant">
          <p>No unpaid fines in this Chama.</p>
        </div>
      )}

      {unpaidFines.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-surface-container">
              <tr>
                <th className="px-3 py-2 font-label-sm text-label-sm"><input type="checkbox" /></th>
                <th className="px-3 py-2 font-label-sm text-label-sm">Member</th>
                <th className="px-3 py-2 font-label-sm text-label-sm">Reason</th>
                <th className="px-3 py-2 font-label-sm text-label-sm">Amount</th>
                <th className="px-3 py-2 font-label-sm text-label-sm">Issued</th>
              </tr>
            </thead>
            <tbody>
              {unpaidFines.map(f => (
                <tr key={f._id} className="border-b border-outline-variant/20">
                  <td className="px-3 py-2">
                    <input type="checkbox" checked={selectedIds.has(f._id)} onChange={e => handleSelect(f._id, e.target.checked)} />
                  </td>
                  <td className="px-3 py-2 font-body-md">{f.member?.name}</td>
                  <td className="px-3 py-2 font-label-sm text-label-sm">{FINE_REASONS[f.reason] || f.reason}</td>
                  <td className="px-3 py-2 font-bold">{kes(f.amount)}</td>
                  <td className="px-3 py-2 text-on-surface-variant">{new Date(f.dateIssued).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {action === "settle" && selectedFines.length > 0 && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Reference code (M-Pesa/Bank)">
              <input className={inputCls} value={referenceCode} onChange={e => setReferenceCode(e.target.value)} placeholder="e.g. SJK4L9X2QP" />
            </Field>
            <Field label="Payment method">
              <select className={inputCls} value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)}>
                <option value="M-Pesa">M-Pesa</option>
                <option value="Bank transfer">Bank transfer</option>
                <option value="Cash">Cash</option>
              </select>
            </Field>
          </div>
        </>
      )}

      {action === "waive" && selectedFines.length > 0 && (
        <Field label="Waived reason">
          <textarea rows={2} className={`${inputCls} h-auto py-2`} value={waivedReason} onChange={e => setWaivedReason(e.target.value)} />
        </Field>
      )}

      {submitError && (
        <p role="alert" className="p-3 rounded-lg bg-error-container text-on-error-container font-body-sm">{submitError}</p>
      )}

      <div className="flex items-center justify-between pt-4 border-t border-outline-variant/30">
        <p className="font-label-md text-label-md">
          Selected: <span className="font-bold">{selectedIds.size}</span> fines | Total: <span className="font-bold">{kes(totalAmount)}</span>
        </p>
        <div className="flex gap-3">
          <button className={btnSecondary} onClick={onClose}>Cancel</button>
          <button className={btnPrimary} onClick={handleSubmit} disabled={submitting || selectedIds.size === 0}>
            {submitting ? "Resolving…" : "Resolve fines"}
          </button>
        </div>
      </div>
    </div>
  );
}
