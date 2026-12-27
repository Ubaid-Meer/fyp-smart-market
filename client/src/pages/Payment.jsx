import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Field from "../components/Field";
import { formatDateTime, formatTime } from "../utils/format";

const SERVICE_FEE_RATE = 0.05;
const TEST_CARD = "4242 4242 4242 4242";
const DECLINE_CARD = "4000000000000002";

// Shown when the page is opened without a real booking (for screenshots)
const demoBooking = {
  workerName: "Imran Khan",
  category: "Electrician",
  startAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
  endAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000).toISOString(),
  durationHours: 2,
  hourlyRate: 800,
  address: "House 12, Street 4, Hayatabad Phase 3",
};

const METHODS = [
  { id: "cash", label: "Cash on completion", desc: "Pay the worker directly after the job is done", icon: "💵" },
  { id: "jazzcash", label: "JazzCash", desc: "Pay from your JazzCash mobile account", icon: "📱" },
  { id: "easypaisa", label: "Easypaisa", desc: "Pay from your Easypaisa mobile account", icon: "📱" },
  { id: "card", label: "Debit / Credit card", desc: "Visa or Mastercard", icon: "💳" },
];

const emptyCard = { number: "", name: "", expiry: "", cvv: "" };

// ---------- helpers ----------
const formatCardNumber = (v) =>
  v.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();

const formatExpiry = (v) => {
  const d = v.replace(/\D/g, "").slice(0, 4);
  return d.length >= 3 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
};

const luhnValid = (num) => {
  let sum = 0;
  let double = false;
  for (let i = num.length - 1; i >= 0; i--) {
    let d = Number(num[i]);
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return sum % 10 === 0;
};

const expiryValid = (v) => {
  if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(v)) return false;
  const month = Number(v.slice(0, 2));
  const year = 2000 + Number(v.slice(3));
  return new Date(year, month, 1) > new Date(); // valid through the end of that month
};

const maskPhone = (p) => `${p.slice(0, 4)}***${p.slice(-4)}`;

const makeTxnId = () => {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 100000000;
  return `TXN-${String(n).padStart(8, "0")}`;
};

// ---------- page ----------
export default function Payment() {
  const location = useLocation();
  const raw = location.state?.booking;

  const booking = raw
    ? {
        workerName: raw.workerUser?.name || "Worker",
        category: raw.category,
        startAt: raw.startAt,
        endAt: raw.endAt,
        durationHours: raw.durationHours,
        hourlyRate: raw.hourlyRate,
        address: raw.address,
      }
    : demoBooking;

  const subtotal = booking.hourlyRate * booking.durationHours;
  const fee = Math.round(subtotal * SERVICE_FEE_RATE);
  const total = subtotal + fee;

  const [method, setMethod] = useState("cash");
  const [wallet, setWallet] = useState("");
  const [card, setCard] = useState(emptyCard);
  const [step, setStep] = useState("form"); // form | processing | success
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState(null);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const chooseMethod = (id) => {
    setMethod(id);
    setError("");
  };

  const handleCard = (e) => {
    const { name, value } = e.target;
    const formatted =
      name === "number" ? formatCardNumber(value)
      : name === "expiry" ? formatExpiry(value)
      : name === "cvv" ? value.replace(/\D/g, "").slice(0, 4)
      : value;
    setCard({ ...card, [name]: formatted });
    setError("");
  };

  const validate = () => {
    if (method === "jazzcash" || method === "easypaisa") {
      if (!/^03\d{9}$/.test(wallet)) return "Enter a valid mobile number like 03001234567";
    }
    if (method === "card") {
      const digits = card.number.replace(/\s/g, "");
      if (digits.length !== 16 || !luhnValid(digits)) return "Enter a valid 16-digit card number";
      if (card.name.trim().length < 3) return "Enter the name shown on the card";
      if (!expiryValid(card.expiry)) return "Enter a valid expiry date (MM/YY)";
      if (!/^\d{3,4}$/.test(card.cvv)) return "Enter a valid CVV";
    }
    return "";
  };

  const handlePay = (e) => {
    e.preventDefault();
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }

    setError("");
    setStep("processing");

    timer.current = setTimeout(() => {
      const digits = card.number.replace(/\s/g, "");

      // Demo: this special test card is always declined
      if (method === "card" && digits === DECLINE_CARD) {
        setStep("form");
        setError("Your card was declined. Please try another card or payment method.");
        return;
      }

      const detail =
        method === "card" ? `Card •••• ${digits.slice(-4)}`
        : method === "cash" ? "Cash on completion"
        : `${method === "jazzcash" ? "JazzCash" : "Easypaisa"} (${maskPhone(wallet)})`;

      setReceipt({
        id: makeTxnId(),
        detail,
        amount: total,
        paid: method !== "cash",
        at: new Date().toISOString(),
      });

      // Never keep sensitive details around after paying
      setCard(emptyCard);
      setWallet("");
      setStep("success");
    }, 2000);
  };

  // ---------- processing ----------
  if (step === "processing") {
    return (
      <div className="card mx-auto my-16 max-w-md text-center">
        <div className="mx-auto mb-5 h-12 w-12 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
        <h2 className="text-xl font-bold">Processing payment...</h2>
        <p className="mt-2 text-sm text-gray-600">Please do not close or refresh this page.</p>
      </div>
    );
  }

  // ---------- success / receipt ----------
  if (step === "success") {
    return (
      <div className="card mx-auto my-12 max-w-md">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-3xl text-green-600">
          ✓
        </div>
        <h2 className="text-center text-2xl font-bold">
          {receipt.paid ? "Payment successful" : "Booking confirmed"}
        </h2>
        <p className="mt-1 text-center text-sm text-gray-600">
          {receipt.paid
            ? "Your payment has been received."
            : "Please pay the worker in cash once the job is completed."}
        </p>

        <dl className="mt-6 space-y-3 rounded-lg bg-gray-50 p-4 text-sm">
          <Row label="Transaction ID" value={receipt.id} mono />
          <Row label="Worker" value={`${booking.workerName} (${booking.category})`} />
          <Row label="Date" value={formatDateTime(booking.startAt)} />
          <Row label="Payment method" value={receipt.detail} />
          <Row label="Status" value={receipt.paid ? "Paid" : "Pay on completion"} />
          <div className="flex justify-between border-t border-gray-200 pt-3 text-base">
            <dt className="font-semibold">{receipt.paid ? "Amount paid" : "Amount due"}</dt>
            <dd className="font-bold">PKR {receipt.amount.toLocaleString()}</dd>
          </div>
        </dl>

        <p className="mt-3 text-center text-xs text-gray-500">
          Paid on {formatDateTime(receipt.at)}
        </p>

        <Link to="/bookings" className="btn mt-6 w-full text-center">Back to My Bookings</Link>
      </div>
    );
  }

  // ---------- checkout form ----------
  return (
    <div className="mx-auto my-8 max-w-5xl px-4">
      <h1 className="mb-6 text-3xl font-bold">Checkout</h1>

      {/* Demo banner: remove when the real gateway is connected */}
      <div className="mb-6 rounded-md border border-dashed border-yellow-400 bg-yellow-50 p-3 text-sm text-yellow-900">
        <p className="font-semibold uppercase text-xs text-yellow-700">Demo mode</p>
        <p className="mt-1">
          No real payment is made and nothing is saved. Test card:{" "}
          <span className="font-mono font-semibold">{TEST_CARD}</span> (any future expiry, any CVV).
          Card <span className="font-mono font-semibold">4000 0000 0000 0002</span> simulates a decline.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <form onSubmit={handlePay} className="space-y-5 lg:col-span-2">
          <div className="card">
            <h2 className="mb-4 text-lg font-semibold">Payment method</h2>

            <div className="grid gap-3 sm:grid-cols-2">
              {METHODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => chooseMethod(m.id)}
                  className={`flex items-start gap-3 rounded-lg border p-4 text-left transition ${
                    method === m.id
                      ? "border-blue-600 bg-blue-50 ring-2 ring-blue-200"
                      : "border-gray-200 bg-white hover:border-gray-300"
                  }`}
                >
                  <span className="text-2xl">{m.icon}</span>
                  <span>
                    <span className="block text-sm font-semibold text-gray-900">{m.label}</span>
                    <span className="block text-xs text-gray-500">{m.desc}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="card">
            {method === "cash" && (
              <div className="text-sm text-gray-700">
                <h3 className="mb-2 text-lg font-semibold">Cash on completion</h3>
                <p>
                  You will pay <strong>PKR {total.toLocaleString()}</strong> directly to the
                  worker after the job is finished. The final amount may change if you and the
                  worker agree on extra work.
                </p>
              </div>
            )}

            {(method === "jazzcash" || method === "easypaisa") && (
              <div>
                <h3 className="mb-3 text-lg font-semibold">
                  {method === "jazzcash" ? "JazzCash" : "Easypaisa"} account
                </h3>
                <Field label="Mobile account number" hint="You will receive a request on this number to approve the payment.">
                  <input
                    className="input"
                    inputMode="numeric"
                    maxLength={11}
                    placeholder="03001234567"
                    value={wallet}
                    onChange={(e) => {
                      setWallet(e.target.value.replace(/\D/g, ""));
                      setError("");
                    }}
                  />
                </Field>
              </div>
            )}

            {method === "card" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex items-center justify-between sm:col-span-2">
                  <h3 className="text-lg font-semibold">Card details</h3>
                  <button
                    type="button"
                    className="text-xs font-medium text-blue-600 hover:underline"
                    onClick={() =>
                      setCard({ number: TEST_CARD, name: "Ali Khan", expiry: "12/30", cvv: "123" })
                    }
                  >
                    Fill test details
                  </button>
                </div>

                <Field label="Card number" className="sm:col-span-2">
                  <input name="number" className="input font-mono" inputMode="numeric"
                    autoComplete="cc-number" placeholder="1234 5678 9012 3456"
                    value={card.number} onChange={handleCard} />
                </Field>

                <Field label="Name on card" className="sm:col-span-2">
                  <input name="name" className="input" autoComplete="cc-name"
                    placeholder="As printed on the card"
                    value={card.name} onChange={handleCard} />
                </Field>

                <Field label="Expiry date">
                  <input name="expiry" className="input font-mono" inputMode="numeric"
                    autoComplete="cc-exp" placeholder="MM/YY"
                    value={card.expiry} onChange={handleCard} />
                </Field>

                <Field label="CVV">
                  <input name="cvv" type="password" className="input font-mono"
                    inputMode="numeric" autoComplete="cc-csc" placeholder="•••"
                    value={card.cvv} onChange={handleCard} />
                </Field>
              </div>
            )}

            {error && <p className="error-box mt-4">{error}</p>}

            <button className="btn mt-5 w-full py-3 text-base">
              {method === "cash"
                ? "Confirm booking"
                : `Pay PKR ${total.toLocaleString()}`}
            </button>

            <p className="mt-3 text-center text-xs text-gray-500">
              🔒 Your payment details are encrypted and never shared with workers.
            </p>
          </div>
        </form>

        {/* Order summary */}
        <aside className="card self-start">
          <h2 className="mb-4 text-lg font-semibold">Order summary</h2>

          <div className="space-y-3 text-sm">
            <div>
              <p className="font-semibold text-gray-900">{booking.workerName}</p>
              <p className="text-gray-600">{booking.category}</p>
            </div>

            <div>
              <p className="text-xs text-gray-500">When</p>
              <p className="font-medium">
                {formatDateTime(booking.startAt)} – {formatTime(booking.endAt)}
              </p>
            </div>

            <div>
              <p className="text-xs text-gray-500">Address</p>
              <p className="font-medium">{booking.address}</p>
            </div>
          </div>

          <div className="mt-5 space-y-2 border-t border-gray-100 pt-4 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">
                PKR {booking.hourlyRate} × {booking.durationHours} hr
              </span>
              <span>PKR {subtotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Service fee (5%)</span>
              <span>PKR {fee.toLocaleString()}</span>
            </div>
            <div className="flex justify-between border-t border-gray-100 pt-3 text-base font-bold">
              <span>Total</span>
              <span>PKR {total.toLocaleString()}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Row({ label, value, mono }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-gray-500">{label}</dt>
      <dd className={`text-right font-medium text-gray-900 ${mono ? "font-mono" : ""}`}>{value}</dd>
    </div>
  );
}