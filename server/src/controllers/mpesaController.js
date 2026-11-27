import MpesaTransaction from "../models/MpesaTransaction.js";
import User from "../models/User.js";
import Contribution from "../models/Contribution.js";
import ContributionType from "../models/ContributionType.js";
import Fine from "../models/Fine.js";
import Loan from "../models/Loan.js";
import Repayment from "../models/Repayment.js";
import { asyncHandler, HttpError } from "../middleware/errors.js";
import { normalizePhone } from "../utils/phone.js";
import { notifyLater } from "../services/notify.js";
import { getSavings } from "../utils/savings.js";

const MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const n = (v) => Math.round(v).toLocaleString("en-KE");
const round = (v) => Math.round(v * 100) / 100;

const baseUrl = () =>
  process.env.MPESA_ENV === "production"
    ? "https://api.safaricom.co.ke"
    : "https://sandbox.safaricom.co.ke";

// Format +254712345678 -> 254712345678 for Safaricom API
function toDarajaPhone(phone) {
  const norm = normalizePhone(phone);
  if (!norm) return null;
  return norm.replace(/^\+/, "");
}

function getTimestamp() {
  const now = new Date();
  const pad = (x) => String(x).padStart(2, "0");
  return (
    now.getFullYear() +
    pad(now.getMonth() + 1) +
    pad(now.getDate()) +
    pad(now.getHours()) +
    pad(now.getMinutes()) +
    pad(now.getSeconds())
  );
}

async function getAccessToken() {
  const key = process.env.MPESA_CONSUMER_KEY;
  const secret = process.env.MPESA_CONSUMER_SECRET;
  if (!key || !secret) throw new HttpError(500, "M-Pesa API credentials are not configured");

  const auth = Buffer.from(`${key}:${secret}`).toString("base64");
  const res = await fetch(`${baseUrl()}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${auth}` },
  });
  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new HttpError(502, "Failed to authenticate with Safaricom Daraja");
  }
  return data.access_token;
}

/**
 * Credits the confirmed M-Pesa payment into the right ledger (Contribution, Fine, Loan, Registration)
 */
async function settleCompletedPayment(tx) {
  if (!tx.member) {
    tx.status = "unmatched";
    await tx.save();
    return;
  }

  const ref = tx.mpesaReceiptNumber;
  const paidOn = tx.transactionDate || new Date();
  const year = tx.year || paidOn.getFullYear();
  const month = tx.month || paidOn.getMonth() + 1;

  // 1. Loan Repayment
  if (tx.category === "loan") {
    const loan = tx.loan
      ? await Loan.findById(tx.loan)
      : await Loan.findOne({ member: tx.member, status: "active" }).sort("createdAt");

    if (loan && loan.status === "active") {
      if (ref && (await Repayment.findOne({ reference: ref }))) return;

      const balance = round(loan.totalPayable - loan.totalPaid);
      const payAmount = Math.min(tx.amount, balance);
      let remaining = payAmount;

      for (const inst of loan.schedule) {
        if (remaining <= 0) break;
        const due = round(inst.total - inst.paid);
        if (due <= 0) continue;
        const pay = Math.min(remaining, due);
        inst.paid = round(inst.paid + pay);
        inst.status = inst.paid >= inst.total ? "paid" : "partial";
        remaining = round(remaining - pay);
      }

      loan.totalPaid = round(loan.totalPaid + payAmount);
      if (loan.totalPaid >= loan.totalPayable) loan.status = "cleared";
      await loan.save();

      await Repayment.create({
        loan: loan._id,
        member: loan.member,
        amount: payAmount,
        paidOn,
        reference: ref,
      });

      notifyLater("repaymentReceived", loan.member, {
        amount: n(payAmount),
        loanNo: loan.loanNo || "your loan",
        balance: n(loan.totalPayable - loan.totalPaid),
      });
      return;
    }
  }

  // 2. Fine Settlement
  if (tx.category === "fine") {
    const fine = tx.fine
      ? await Fine.findById(tx.fine)
      : await Fine.findOne({ member: tx.member, status: "unpaid" }).sort("dateIssued");

    if (fine && fine.status === "unpaid") {
      fine.status = "paid";
      fine.paidOn = paidOn;
      fine.note = [fine.note, ref ? `Paid via M-Pesa (${ref})` : "Paid via M-Pesa"]
        .filter(Boolean)
        .join(" · ");
      await fine.save();
      return;
    }
  }

  // 3. Contribution (Monthly Savings, Welfare, Registration, or any custom ContributionType)
  if (ref && (await Contribution.findOne({ reference: ref }))) return;

  let cType = tx.contributionType
    ? await ContributionType.findById(tx.contributionType)
    : await ContributionType.findOne({ code: tx.category, isActive: true });

  // Fallback to default monthly savings type if category wasn't matched
  if (!cType) {
    cType = await ContributionType.findOne({ code: "monthly", isActive: true });
  }
  if (!cType) return;

  const contrib = await Contribution.create({
    member: tx.member,
    type: cType._id,
    amount: tx.amount,
    year,
    month: cType.frequency === "monthly" ? month : undefined,
    paidOn,
    reference: ref,
  });

  if (cType.code === "registration") {
    await User.findByIdAndUpdate(tx.member, { registrationPaid: true });
  }

  notifyLater("contributionReceived", tx.member, async () => ({
    amount: n(tx.amount),
    type: cType.name,
    period: contrib.month ? ` for ${MONTH[contrib.month - 1]} ${contrib.year}` : "",
    savings: n(await getSavings(tx.member)),
  }));
}

// POST /api/mpesa/stkpush (Authenticated Member)
export const initiateStkPush = asyncHandler(async (req, res) => {
  const { phone, amount, category = "monthly", month, year, loanId, fineId } = req.body;
  const payAmount = Math.round(Number(amount));
  if (!(payAmount >= 1)) throw new HttpError(400, "Enter a valid amount (minimum KES 1)");

  const darajaPhone = toDarajaPhone(phone || req.user.phone);
  if (!darajaPhone) throw new HttpError(400, "Enter a valid Kenyan M-Pesa phone number");

  const code = String(category).toLowerCase().trim();
  let cType = null;
  if (!["loan", "fine"].includes(code)) {
    cType = await ContributionType.findOne({ code, isActive: true });
    if (!cType) throw new HttpError(400, "Selected payment category is invalid or inactive");
  }

  const token = await getAccessToken();
  const timestamp = getTimestamp();
  const shortCode = process.env.MPESA_SHORTCODE;
  const passkey = process.env.MPESA_PASSKEY;
  const password = Buffer.from(`${shortCode}${passkey}${timestamp}`).toString("base64");

  const txType = process.env.MPESA_TRANSACTION_TYPE || "CustomerPayBillOnline";
  const partyB =
    txType === "CustomerBuyGoodsOnline" && process.env.MPESA_TILL_NUMBER
      ? process.env.MPESA_TILL_NUMBER
      : shortCode;

  const accountRef = `${req.user.memberNo || "MEMBER"}-${code}`.slice(0, 12).toUpperCase();

  const payload = {
    BusinessShortCode: shortCode,
    Password: password,
    Timestamp: timestamp,
    TransactionType: txType,
    Amount: payAmount,
    PartyA: darajaPhone,
    PartyB: partyB,
    PhoneNumber: darajaPhone,
    CallBackURL: process.env.MPESA_CALLBACK_URL,
    AccountReference: accountRef,
    TransactionDesc: `PoolIt ${code}`.slice(0, 13),
  };

  const stkRes = await fetch(`${baseUrl()}/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const stkData = await stkRes.json();
  if (!stkRes.ok || stkData.ResponseCode !== "0") {
    throw new HttpError(
      502,
      stkData.errorMessage || stkData.ResponseDescription || "Safaricom rejected the STK push request"
    );
  }

  const tx = await MpesaTransaction.create({
    member: req.user._id,
    phone: `+${darajaPhone}`,
    amount: payAmount,
    category: code,
    contributionType: cType?._id,
    month: month ? Number(month) : new Date().getMonth() + 1,
    year: year ? Number(year) : new Date().getFullYear(),
    loan: loanId || undefined,
    fine: fineId || undefined,
    channel: "stk",
    merchantRequestID: stkData.MerchantRequestID,
    checkoutRequestID: stkData.CheckoutRequestID,
    accountReference: accountRef,
    status: "pending",
  });

  res.status(201).json({
    message: "STK Push sent. Enter your M-Pesa PIN on your phone.",
    checkoutRequestID: tx.checkoutRequestID,
    transactionId: tx._id,
  });
});

// GET /api/mpesa/status/:checkoutRequestID (Frontend polls this to confirm payment)
export const checkStkStatus = asyncHandler(async (req, res) => {
  const tx = await MpesaTransaction.findOne({
    checkoutRequestID: req.params.checkoutRequestID,
    member: req.user._id,
  }).select("status mpesaReceiptNumber amount category resultDesc");

  if (!tx) throw new HttpError(404, "Payment request not found");
  res.json(tx);
});

// POST /api/mpesa/callback (Public webhook called by Safaricom after STK Push)
export const stkCallback = asyncHandler(async (req, res) => {
  const cb = req.body?.Body?.stkCallback;
  if (!cb?.CheckoutRequestID) return res.json({ ResultCode: 0, ResultDesc: "Accepted" });

  const tx = await MpesaTransaction.findOne({ checkoutRequestID: cb.CheckoutRequestID });
  if (!tx || tx.status === "completed") {
    return res.json({ ResultCode: 0, ResultDesc: "Accepted" });
  }

  tx.rawPayload = req.body;
  tx.resultDesc = cb.ResultDesc;

  if (cb.ResultCode !== 0) {
    tx.status = "failed";
    await tx.save();
    return res.json({ ResultCode: 0, ResultDesc: "Accepted" });
  }

  const items = cb.CallbackMetadata?.Item || [];
  const meta = Object.fromEntries(items.map((i) => [i.Name, i.Value]));

  tx.status = "completed";
  tx.mpesaReceiptNumber = meta.MpesaReceiptNumber;
  if (meta.Amount) tx.amount = Number(meta.Amount);
  tx.transactionDate = new Date();
  await tx.save();

  await settleCompletedPayment(tx);
  res.json({ ResultCode: 0, ResultDesc: "Accepted" });
});

// POST /api/mpesa/c2b/register (Admin registers Paybill/Till C2B URLs with Safaricom once)
export const registerC2BUrls = asyncHandler(async (req, res) => {
  const token = await getAccessToken();
  const resRegister = await fetch(`${baseUrl()}/mpesa/c2b/v1/registerurl`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      ShortCode: process.env.MPESA_SHORTCODE,
      ResponseType: "Completed",
      ConfirmationURL: process.env.MPESA_C2B_CONFIRMATION_URL,
      ValidationURL: process.env.MPESA_C2B_VALIDATION_URL,
    }),
  });
  const data = await resRegister.json();
  res.json(data);
});

// POST /api/mpesa/c2b/validation (Public Safaricom C2B Validation)
export const c2bValidation = (req, res) => {
  res.json({ ResultCode: 0, ResultDesc: "Accepted" });
};

// POST /api/mpesa/c2b/confirmation (Public Safaricom C2B Paybill/Till Confirmation)
export const c2bConfirmation = asyncHandler(async (req, res) => {
  const { TransID, TransAmount, MSISDN, BillRefNumber } = req.body;
  if (!TransID) return res.json({ ResultCode: 0, ResultDesc: "Accepted" });

  // Prevent duplicate processing
  const existing = await MpesaTransaction.findOne({ mpesaReceiptNumber: TransID.toUpperCase() });
  if (existing) return res.json({ ResultCode: 0, ResultDesc: "Accepted" });

  // Parse Account Number (e.g. "104#WELFARE", "104-LOAN", or "104")
  const rawRef = String(BillRefNumber || "").trim();
  const [memberToken, categoryToken] = rawRef.split(/[#\-:/\s]+/);
  const category = (categoryToken || "monthly").toLowerCase();

  // Match member by Member Number first, then by normalized phone number
  let member = null;
  if (memberToken) {
    member = await User.findOne({
      memberNo: new RegExp(`^${memberToken.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"),
      isActive: true,
    });
  }
  const normPhone = normalizePhone(MSISDN);
  if (!member && normPhone) {
    member = await User.findOne({ phone: normPhone, isActive: true });
  }

  const cType = !["loan", "fine"].includes(category)
    ? await ContributionType.findOne({ code: category, isActive: true })
    : null;

  const tx = await MpesaTransaction.create({
    member: member?._id,
    phone: normPhone || String(MSISDN),
    amount: Number(TransAmount),
    category,
    contributionType: cType?._id,
    channel: "c2b",
    mpesaReceiptNumber: TransID.toUpperCase(),
    accountReference: rawRef,
    transactionDate: new Date(),
    status: member ? "completed" : "unmatched",
    rawPayload: req.body,
  });

  if (member) {
    await settleCompletedPayment(tx);
  }

  res.json({ ResultCode: 0, ResultDesc: "Accepted" });
});

// GET /api/mpesa/transactions (Admin audit log of all STK & C2B payments, including unmatched)
export const listTransactions = asyncHandler(async (req, res) => {
  const filter = req.query.status ? { status: req.query.status } : {};
  const list = await MpesaTransaction.find(filter)
    .populate("member", "name memberNo phone")
    .populate("contributionType", "name code")
    .sort("-createdAt")
    .limit(100);
  res.json(list);
});