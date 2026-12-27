import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";

const OTP_LENGTH = 6;
const RESEND_SECONDS = 60;
const MAX_ATTEMPTS = 3;

// Random 6-digit code (demo only, a real OTP must be generated on the server)
const generateOtp = () => {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1000000;
  return String(n).padStart(OTP_LENGTH, "0");
};

const maskPhone = (p) => `${p.slice(0, 4)}***${p.slice(-4)}`;

export default function VerifyOtp() {
  const location = useLocation();
  const phone = location.state?.phone || "03001234567";

  const [otp, setOtp] = useState(generateOtp);
  const [code, setCode] = useState(Array(OTP_LENGTH).fill(""));
  const [seconds, setSeconds] = useState(RESEND_SECONDS);
  const [attemptsLeft, setAttemptsLeft] = useState(MAX_ATTEMPTS);
  const [error, setError] = useState("");
  const [verified, setVerified] = useState(false);
  const inputs = useRef([]);

  // Resend countdown
  useEffect(() => {
    if (seconds <= 0 || verified) return;
    const timer = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds, verified]);

  const locked = attemptsLeft === 0;

  const focusBox = (i) => inputs.current[i]?.focus();

  const handleChange = (i, value) => {
    const digit = value.replace(/\D/g, "").slice(-1);
    const next = [...code];
    next[i] = digit;
    setCode(next);
    setError("");
    if (digit && i < OTP_LENGTH - 1) focusBox(i + 1);
  };

  const handleKeyDown = (i, e) => {
    if (e.key === "Backspace" && !code[i] && i > 0) {
      const next = [...code];
      next[i - 1] = "";
      setCode(next);
      focusBox(i - 1);
    } else if (e.key === "ArrowLeft" && i > 0) {
      focusBox(i - 1);
    } else if (e.key === "ArrowRight" && i < OTP_LENGTH - 1) {
      focusBox(i + 1);
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const digits = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, OTP_LENGTH);
    if (!digits) return;

    const next = Array(OTP_LENGTH).fill("");
    digits.split("").forEach((d, idx) => (next[idx] = d));
    setCode(next);
    setError("");
    focusBox(Math.min(digits.length, OTP_LENGTH - 1));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const entered = code.join("");

    if (entered.length < OTP_LENGTH) {
      setError("Please enter all 6 digits");
      return;
    }

    if (entered === otp) {
      setVerified(true);
      return;
    }

    const left = attemptsLeft - 1;
    setAttemptsLeft(left);
    setCode(Array(OTP_LENGTH).fill(""));
    setError(
      left === 0
        ? "Too many wrong attempts. Please request a new code."
        : `Incorrect code. ${left} attempt${left > 1 ? "s" : ""} left.`
    );
    if (left > 0) focusBox(0);
  };

  const handleResend = () => {
    setOtp(generateOtp());
    setCode(Array(OTP_LENGTH).fill(""));
    setAttemptsLeft(MAX_ATTEMPTS);
    setSeconds(RESEND_SECONDS);
    setError("");
    focusBox(0);
  };

  if (verified) {
    return (
      <div className="card mx-auto my-12 max-w-md text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-3xl text-green-600">
          ✓
        </div>
        <h2 className="text-2xl font-bold">Phone verified</h2>
        <p className="mt-2 text-gray-600">
          Your number <strong>{maskPhone(phone)}</strong> has been verified
          successfully.
        </p>
        <Link to="/dashboard" className="btn mt-6 w-full">
          Continue to Dashboard
        </Link>
      </div>
    );
  }

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");

  return (
    <div className="card mx-auto my-12 max-w-md">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-blue-100 text-2xl">
        🔒
      </div>

      <h2 className="text-center text-2xl font-bold">Verify your phone</h2>
      <p className="mt-2 text-center text-sm text-gray-600">
        We sent a 6-digit code to <strong>{maskPhone(phone)}</strong>. Enter it
        below to continue.
      </p>

      {/* Demo box: remove this when the real SMS is connected */}
      <div className="mt-5 rounded-md border border-dashed border-yellow-400 bg-yellow-50 p-3 text-center">
        <p className="text-xs font-semibold uppercase text-yellow-700">
          Demo mode
        </p>
        <p className="mt-1 font-mono text-2xl font-bold tracking-widest text-yellow-900">
          {otp.slice(0, 3)} {otp.slice(3)}
        </p>
        <p className="mt-1 text-xs text-yellow-700">
          This code is shown for testing only. SMS delivery will be added later.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-6">
        <div className="flex justify-between gap-2" onPaste={handlePaste}>
          {code.map((digit, i) => (
            <input
              key={i}
              ref={(el) => (inputs.current[i] = el)}
              type="text"
              inputMode="numeric"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              maxLength={1}
              value={digit}
              disabled={locked}
              autoFocus={i === 0}
              onFocus={(e) => e.target.select()}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              aria-label={`Digit ${i + 1}`}
              className="h-12 w-12 rounded-md border border-gray-300 bg-white text-center text-xl font-semibold outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-200 disabled:bg-gray-100"
            />
          ))}
        </div>

        {error && <p className="error-box mt-4 text-center">{error}</p>}

        <button className="btn mt-5 w-full" disabled={locked}>
          Verify
        </button>
      </form>

      <div className="mt-5 text-center text-sm text-gray-600">
        {seconds > 0 && !locked ? (
          <p>
            Resend code in{" "}
            <span className="font-semibold text-gray-900">
              {mm}:{ss}
            </span>
          </p>
        ) : (
          <p>
            Didn't get the code?{" "}
            <button
              type="button"
              onClick={handleResend}
              className="font-medium text-blue-600 hover:underline"
            >
              Resend code
            </button>
          </p>
        )}
      </div>
    </div>
  );
}