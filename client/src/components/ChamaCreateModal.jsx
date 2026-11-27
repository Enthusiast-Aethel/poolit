import { useState } from "react";
import { Modal, Field, inputCls, btnPrimary, btnSecondary } from "./ui";
import Icon from "./Icon";
import { useChama } from "../context/ChamaContext";

export default function ChamaCreateModal({ onClose, onCreated }) {
  const [form, setForm] = useState({
    name: "",
    description: "",
    contributionAmount: "",
    contributionFrequency: "monthly",
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const { createChama } = useChama();

  const submit = async () => {
    setErr("");
    if (!form.name.trim()) {
      setErr("Chama name is required");
      return;
    }

    setSaving(true);
    try {
      await createChama({
        name: form.name,
        description: form.description,
        contributionAmount: Number(form.contributionAmount),
        contributionFrequency: form.contributionFrequency,
      });
      if (onCreated) onCreated();
    } catch (e) {
      setErr(e.response?.data?.message || "Could not create Chama");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal 
      title="Create a new Chama" 
      subtitle="Start your savings group"
      icon="groups"
      onClose={onClose}
      footer={
        <>
          <button className={btnSecondary} onClick={onClose}>Cancel</button>
          <button className={btnPrimary} onClick={submit} disabled={saving}>
            {saving ? "Creating…" : "Create Chama"}
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4">
        <Field label="Chama name" hint="What is your group called?">
          <input
            className={inputCls}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g. Kilele Wealth Builders"
          />
        </Field>
        
        <Field label="Description (optional)">
          <textarea
            className={`${inputCls} h-20 resize-y`}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="A brief description of your group..."
          />
        </Field>
        
        <Field label="Monthly contribution (KES)">
          <input
            type="number"
            min="1"
            className={inputCls}
            value={form.contributionAmount}
            onChange={(e) => setForm({ ...form, contributionAmount: e.target.value })}
            placeholder="5000"
          />
        </Field>
        
        <Field label="Contribution frequency">
          <select
            className={inputCls}
            value={form.contributionFrequency}
            onChange={(e) => setForm({ ...form, contributionFrequency: e.target.value })}
          >
            <option value="monthly">Monthly</option>
            <option value="weekly">Weekly</option>
          </select>
        </Field>
        
        {err && (
          <p role="alert" className="p-3 rounded-lg bg-error-container text-on-error-container font-body-sm">
            {err}
          </p>
        )}
      </div>
    </Modal>
  );
}