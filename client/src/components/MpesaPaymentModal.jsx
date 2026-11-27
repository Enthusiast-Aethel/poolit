import { useEffect, useState } from "react";
import api from "../api/client";
import Icon from "./Icon";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

export default function MpesaPaymentModal({
  onClose,
  defaultPhone = "",
  defaultCategory = "monthly",
  defaultAmount = "",
  onSuccess,
}) {
  const now = new Date();
  const [types, setTypes] = useState([]);
  const [category, setCategory] = useState(defaultCategory);
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [amount, setAmount] = useState(defaultAmount);
  const [phone, setPhone] = useState(defaultPhone);

  const [step, setStep] = useState("form"); // "form" | "waiting" | "success"
  const [statusText, setStatusText] = useState("");
  const [receipt, setReceipt] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get("/contribution-types")
      .then((res) => {
        const active = res.data.filter((t) => t.isActive);
        setTypes(active);
        if (!defaultAmount) {
          const match = active.find((t) => t.code === defaultCategory);
          if (match?.amount) setAmount(match.amount);
        }
      })
      .catch(() => {});
  }, [defaultCategory, defaultAmount]);

  const selectedType = types.find((t) => t.code === category);

  const handleCategoryChange = (e) => {
    const code = e.target.value;
    setCategory(code);
    const found = types.find((t) => t.code === code);
    if (found?.amount > 0) setAmount(found.amount);
  };

  const pollStatus = (checkoutRequestID) => {
    let attempts = 0;
    const interval = setInterval(async () => {
      attempts += 1;
      try {
        const { data } = await api.get(`/mpesa/status/${checkoutRequestID}`);
        if (data.status === "completed") {
          clearInterval(interval);
          setReceipt(data.mpesaReceiptNumber || "Confirmed");
          setStep("success");
          if (onSuccess) onSuccess(data);
        } else if (data.status === "failed") {
          clearInterval(interval);
          setStep("form");
          setErrorMsg(data.resultDesc || "Payment was cancelled or failed on your phone.");
        } else if (attempts >= 20) {
          clearInterval(interval);
          setStep("form");
          setErrorMsg("Timed out waiting for M-Pesa confirmation. If you entered your PIN, your balance will update shortly.");
        }
      } catch {
        // continue polling
      }
    }, 3000);
  };

  const handlePay = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);
    try {
      const { data } = await api.post("/mpesa/stkpush", {
        phone: phone.trim(),
        amount: Number(amount),
        category,
        month: selectedType?.frequency === "monthly" ? Number(month) : undefined,
        year: Number(year),
      });
      setStatusText(data.message);
      setStep("waiting");
      pollStatus(data.checkoutRequestID);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to send M-Pesa prompt.");
    } finally {
      setLoading(false);
    }
  };

  if (step === "waiting") {
    return (
      <div className="p-6 bg-surface rounded-2xl shadow-xl flex flex-col items-center text-center gap-4 w-full max-w-md">
        <div className="w-14 h-14 rounded-full bg-primary-container text-surface-bright flex items-center justify-center animate-pulse">
          <Icon name="phone_iphone" className="text-[28px]" />
        </div>
        <h3 className="font-headline-sm text-headline-sm font-bold text-on-surface">Check Your Phone</h3>
        <p className="font-body-md text-body-md text-on-surface-variant">{statusText}</p>
        <p className="font-label-sm text-label-sm text-outline">Waiting for Safaricom confirmation…</p>
        <button type="button" onClick={onClose} className="mt-2 px-4 py-2 rounded-xl border border-outline/30 font-label-md text-on-surface-variant">
          Close
        </button>
      </div>
    );
  }

  if (step === "success") {
    return (
      <div className="p-6 bg-surface rounded-2xl shadow-xl flex flex-col items-center text-center gap-4 w-full max-w-md">
        <div className="w-14 h-14 rounded-full bg-surface-container-high text-on-tertiary-container flex items-center justify-center">
          <Icon name="check_circle" fill className="text-[32px]" />
        </div>
        <h3 className="font-headline-sm text-headline-sm font-bold text-on-surface">Payment Received!</h3>
        <p className="font-body-md text-body-md text-on-surface-variant">
          KES {Number(amount).toLocaleString("en-KE")} has been posted to your account.
        </p>
        <div className="px-3 py-1.5 rounded-lg bg-surface-container-low font-label-md font-bold text-on-surface">
          Receipt: {receipt}
        </div>
        <button type="button" onClick={onClose} className="w-full h-12 rounded-xl bg-primary text-surface-bright font-label-lg font-bold">
          Done
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handlePay} className="p-6 bg-surface rounded-2xl shadow-xl flex flex-col gap-4 w-full max-w-md">
      <div className="flex items-center justify-between">
        <h3 className="font-headline-sm text-headline-sm font-bold text-on-surface">Lipa Na M-Pesa</h3>
        <button type="button" onClick={onClose} className="text-on-surface-variant hover:text-on-surface">
          <Icon name="close" className="text-[22px]" />
        </button>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-error-container text-on-error-container font-body-sm text-body-sm">
          {errorMsg}
        </div>
      )}

      {/* Payment Type */}
      <div className="flex flex-col gap-1">
        <label className="font-label-sm text-label-sm font-bold text-on-surface-variant">What are you paying for?</label>
        <select
          value={category}
          onChange={handleCategoryChange}
          className="p-3 rounded-xl border border-outline/30 bg-surface-container-low text-on-surface font-body-md"
        >
          {types.map((t) => (
            <option key={t._id} value={t.code}>
              {t.name} {t.amount > 0 ? `(KES ${t.amount.toLocaleString("en-KE")})` : ""}
            </option>
          ))}
          <option value="loan">Loan Repayment</option>
          <option value="fine">Fine Payment</option>
        </select>
      </div>

      {/* Month & Year selector for monthly contributions */}
      {selectedType?.frequency === "monthly" && (
        <div className="grid grid-cols-2 gap-2">
          <div className="flex flex-col gap-1">
            <label className="font-label-sm text-label-sm font-bold text-on-surface-variant">Month</label>
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="p-3 rounded-xl border border-outline/30 bg-surface-container-low text-on-surface"
            >
              {MONTHS.map((m, idx) => (
                <option key={m} value={idx + 1}>{m}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="font-label-sm text-label-sm font-bold text-on-surface-variant">Year</label>
            <input
              type="number"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="p-3 rounded-xl border border-outline/30 bg-surface-container-low text-on-surface"
            />
          </div>
        </div>
      )}

      {/* Phone Number */}
      <div className="flex flex-col gap-1">
        <label className="font-label-sm text-label-sm font-bold text-on-surface-variant">M-Pesa Phone Number</label>
        <input
          type="tel"
          placeholder="e.g. 0712345678"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="p-3 rounded-xl border border-outline/30 bg-surface-container-low text-on-surface"
          required
        />
      </div>

      {/* Amount */}
      <div className="flex flex-col gap-1">
        <label className="font-label-sm text-label-sm font-bold text-on-surface-variant">Amount (KES)</label>
        <input
          type="number"
          min="1"
          placeholder="Enter amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="p-3 rounded-xl border border-outline/30 bg-surface-container-low text-on-surface"
          required
        />
      </div>

      <div className="flex gap-2 mt-2">
        <button type="button" onClick={onClose} className="flex-1 h-12 rounded-xl border border-outline/30 font-label-lg font-bold text-on-surface-variant">
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading}
          className="flex-1 h-12 rounded-xl bg-primary text-surface-bright font-label-lg font-bold flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-50"
        >
          <Icon name="bolt" className="text-[18px]" />
          {loading ? "Sending..." : "Pay Now"}
        </button>
      </div>
    </form>
  );
}