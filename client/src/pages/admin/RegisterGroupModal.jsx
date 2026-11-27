import { useState } from "react";
import api from "../../api/client";
import Icon from "../../components/Icon";

const INITIAL_FORM = {
  name: "",
  registrationNumber: "",
  contributionAmount: 2000,
  contributionFrequency: "monthly",
  lateFineAmount: 200,
  absentFineAmount: 500,
  chairpersonName: "",
  chairpersonPhone: "",
  temporaryPassword: "",
};

export default function RegisterGroupModal({ open, onClose, onSuccess }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.post("/super-admin/chamas", {
        ...form,
        contributionAmount: Number(form.contributionAmount),
        lateFineAmount: Number(form.lateFineAmount),
        absentFineAmount: Number(form.absentFineAmount),
      });
      setForm(INITIAL_FORM);
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to register group.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
      <div className="w-full max-w-xl rounded-2xl bg-surface-container-lowest shadow-xl border border-outline-variant/30 overflow-hidden">
        <div className="bg-[#093E3B] px-6 py-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2.5">
            <Icon name="domain_add" className="text-[#C89B3C] text-[22px]" />
            <h2 className="font-headline-sm text-headline-sm font-bold">Register New Chama Group</h2>
          </div>
          <button type="button" onClick={onClose} className="text-white/80 hover:text-white">
            <Icon name="close" className="text-[22px]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl bg-error-container text-on-error-container font-body-sm text-body-sm font-medium">
              {error}
            </div>
          )}

          {/* Group Details */}
          <div>
            <p className="font-label-sm text-label-sm uppercase tracking-wider font-bold text-[#136B64] mb-3">
              1. Group Details & Rules
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block font-label-md text-label-md font-semibold mb-1">Chama / Group Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kilele Wealth Builders"
                  value={form.name}
                  onChange={(e) => update("name", e.target.value)}
                  className="w-full rounded-xl border border-outline-variant px-3.5 py-2.5 bg-surface"
                />
              </div>

              <div>
                <label className="block font-label-md text-label-md font-semibold mb-1">Registration No.</label>
                <input
                  type="text"
                  placeholder="e.g. CHM-2026-004"
                  value={form.registrationNumber}
                  onChange={(e) => update("registrationNumber", e.target.value)}
                  className="w-full rounded-xl border border-outline-variant px-3.5 py-2.5 bg-surface"
                />
              </div>

              <div>
                <label className="block font-label-md text-label-md font-semibold mb-1">Frequency</label>
                <select
                  value={form.contributionFrequency}
                  onChange={(e) => update("contributionFrequency", e.target.value)}
                  className="w-full rounded-xl border border-outline-variant px-3.5 py-2.5 bg-surface"
                >
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>

              <div>
                <label className="block font-label-md text-label-md font-semibold mb-1">Contribution (KES) *</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={form.contributionAmount}
                  onChange={(e) => update("contributionAmount", e.target.value)}
                  className="w-full rounded-xl border border-outline-variant px-3.5 py-2.5 bg-surface"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-label-md text-label-md font-semibold mb-1">Late Fine</label>
                  <input
                    type="number"
                    min="0"
                    value={form.lateFineAmount}
                    onChange={(e) => update("lateFineAmount", e.target.value)}
                    className="w-full rounded-xl border border-outline-variant px-3 py-2.5 bg-surface"
                  />
                </div>
                <div>
                  <label className="block font-label-md text-label-md font-semibold mb-1">Absent Fine</label>
                  <input
                    type="number"
                    min="0"
                    value={form.absentFineAmount}
                    onChange={(e) => update("absentFineAmount", e.target.value)}
                    className="w-full rounded-xl border border-outline-variant px-3 py-2.5 bg-surface"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Chairperson Assignment */}
          <div className="pt-2 border-t border-outline-variant/40">
            <p className="font-label-sm text-label-sm uppercase tracking-wider font-bold text-[#136B64] mb-3">
              2. Initial Chairperson Account
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block font-label-md text-label-md font-semibold mb-1">Chairperson Name *</label>
                <input
                  type="text"
                  required
                  placeholder="Full name"
                  value={form.chairpersonName}
                  onChange={(e) => update("chairpersonName", e.target.value)}
                  className="w-full rounded-xl border border-outline-variant px-3.5 py-2.5 bg-surface"
                />
              </div>

              <div>
                <label className="block font-label-md text-label-md font-semibold mb-1">Phone Number *</label>
                <input
                  type="tel"
                  required
                  placeholder="+2547..."
                  value={form.chairpersonPhone}
                  onChange={(e) => update("chairpersonPhone", e.target.value)}
                  className="w-full rounded-xl border border-outline-variant px-3.5 py-2.5 bg-surface"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-label-md text-label-md font-semibold mb-1">
                  Temporary Password <span className="text-on-surface-variant font-normal">(required if new user)</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Chama@2026"
                  value={form.temporaryPassword}
                  onChange={(e) => update("temporaryPassword", e.target.value)}
                  className="w-full rounded-xl border border-outline-variant px-3.5 py-2.5 bg-surface"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-outline-variant/40">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl font-label-lg text-label-lg font-semibold text-on-surface-variant hover:bg-surface-container"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#093E3B] hover:bg-[#136B64] text-white font-label-lg text-label-lg font-bold disabled:opacity-60 transition-colors"
            >
              <Icon name="check_circle" className="text-[20px] text-[#C89B3C]" />
              {submitting ? "Registering..." : "Create Group & Assign Chair"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}