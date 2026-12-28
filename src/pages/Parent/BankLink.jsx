import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import BankLinkInfo, { RegistrationFee } from "./BankLinkInfo";
import { Landmark } from "lucide-react";
import {
  cancelAutoDebitAccount,
  confirmAutoDebitAccount,
  confirmAutoDebitCancellation,
  getMyAutoDebitAccount,
  registerAutoDebitAccount,
} from "../../api/autoDebit";

const BANK_CODE = "970422";
const emptyForm = {
  cardType: "0",
  sourceNumber: "",
  sourceName: "",
  nationalId: "",
  phoneNumber: "",
  email: "",
  acceptTerms: false,
};

const accountNumberPattern = /^[0-9A-Za-z]{6,25}$/;
const otpPattern = /^[0-9A-Za-z]{4,20}$/;
const inputClass = "mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 font-normal text-gray-800 focus:border-blue-500 focus:outline-none";
const primaryButton = "w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60";

export default function BankLink() {
  const [termsOpen, setTermsOpen] = useState(false);
  const [account, setAccount] = useState(undefined);
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [form, setForm] = useState(emptyForm);
  const [confirmUnlink, setConfirmUnlink] = useState(false);
  const [otpStep, setOtpStep] = useState(null);
  const [otp, setOtp] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const submitting = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    getMyAutoDebitAccount(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setAccount(result);
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setLoadError(err.message || "Không tải được thông tin liên kết ngân hàng.");
        }
      });
    return () => controller.abort();
  }, [loadAttempt]);

  const expiresAt = otpStep?.expiresAt;
  useEffect(() => {
    if (expiresAt == null) return;

    const timer = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining === 0) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [expiresAt]);

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const setTermsAccepted = (acceptTerms) => {
    setForm((current) => ({ ...current, acceptTerms }));
  };

  const applyAccountResult = (result, unlinking) => {
    if (result.otpRequired) {
      const seconds = result.otpExpiresInSeconds;
      setSecondsLeft(seconds);
      setOtpStep({
        id: result.id,
        unlinking,
        triesLeft: result.otpTryTimes,
        expiresAt: seconds == null ? null : Date.now() + seconds * 1000,
      });
    } else if (unlinking ? result.status === "CANCELLED" : result.status === "ACTIVE") {
      setAccount(unlinking ? null : result);
      setOtpStep(null);
      setNotice(unlinking ? "Đã hủy liên kết ngân hàng." : "Đã liên kết ngân hàng.");
    } else {
      throw new Error(unlinking ? "Chưa hủy được liên kết ngân hàng." : "Chưa liên kết được ngân hàng.");
    }
    setConfirmUnlink(false);
  };

  const submit = async (request) => {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError("");
    setNotice("");

    try {
      await request();
    } catch (err) {
      const message = err.message || "Không thực hiện được yêu cầu. Vui lòng thử lại.";
      if (otpStep && /^EPAY (13|14):/.test(message)) {
        setOtpStep(null);
        setError(`${message} Vui lòng bắt đầu lại yêu cầu ${otpStep.unlinking ? "hủy liên kết" : "liên kết"}.`);
      } else {
        setError(message);
      }
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  const handleRegister = (event) => {
    event.preventDefault();
    if (submitting.current) return;

    const sourceName = form.sourceName.trim();
    const email = form.email.trim();
    if (!accountNumberPattern.test(form.sourceNumber)) {
      setError("Số tài khoản hoặc số thẻ phải có từ 6 đến 25 ký tự chữ hoặc số.");
    } else if (!sourceName || sourceName.length > 100) {
      setError("Tên chủ tài khoản hoặc chủ thẻ phải có từ 1 đến 100 ký tự.");
    } else if (!accountNumberPattern.test(form.nationalId)) {
      setError("Số CCCD phải có từ 6 đến 25 ký tự chữ hoặc số.");
    } else if (!/^[0-9]{9,12}$/.test(form.phoneNumber)) {
      setError("Số điện thoại phải có từ 9 đến 12 chữ số.");
    } else if (email && (email.length > 100 ||
      event.currentTarget.elements.email.validity.typeMismatch ||
      !/\.[^.]+$/.test(email.split("@")[1] || ""))) {
      setError("Email phải hợp lệ và có tối đa 100 ký tự.");
    } else if (!form.acceptTerms) {
      setError("Vui lòng đồng ý điều khoản trích nợ tự động của EPAY.");
    } else {
      void submit(async () => {
        const result = await registerAutoDebitAccount({
          bankCode: BANK_CODE,
          cardType: form.cardType,
          sourceNumber: form.sourceNumber,
          sourceName,
          nationalId: form.nationalId,
          phoneNumber: form.phoneNumber,
          ...(email ? { email } : {}),
          acceptTerms: true,
        });
        setForm(emptyForm);
        applyAccountResult(result, false);
      });
    }
  };

  const handleOtp = (event) => {
    event.preventDefault();
    if (submitting.current) return;

    if (!otpPattern.test(otp)) {
      setOtp("");
      setError("Mã OTP phải có từ 4 đến 20 ký tự chữ hoặc số.");
      return;
    }

    void submit(async () => {
      try {
        const confirm = otpStep.unlinking ? confirmAutoDebitCancellation : confirmAutoDebitAccount;
        const result = await confirm(otpStep.id, otp);
        applyAccountResult(result, otpStep.unlinking);
      } finally {
        setOtp("");
      }
    });
  };

  const sourceLabel = form.cardType === "0" ? "Số tài khoản" : "Số thẻ";
  const fields = [
    { name: "sourceNumber", label: sourceLabel, maxLength: 25 },
    { name: "sourceName", label: "Tên chủ tài khoản hoặc chủ thẻ", maxLength: 100 },
    { name: "nationalId", label: "Số CCCD", maxLength: 25 },
    { name: "phoneNumber", label: "Số điện thoại đăng ký với ngân hàng", maxLength: 12, type: "tel" },
    { name: "email", label: "Email (không bắt buộc)", maxLength: 100, type: "email" },
  ];

  return (
    <div className="mx-auto max-w-xl space-y-5 pb-20 md:pb-8">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-gray-800">Liên kết ngân hàng</h1>
        <Link
          to="/bank-link/guide"
          className="shrink-0 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-blue-700 shadow-sm"
        >
          Hướng dẫn
        </Link>
      </div>
      {termsOpen && (
        <BankLinkInfo
          onClose={() => setTermsOpen(false)}
          onAccept={() => setTermsAccepted(true)}
        />
      )}
      <div className="flex items-start gap-4 rounded-3xl bg-gradient-to-r from-blue-600 to-indigo-600 p-4 text-white shadow-lg sm:p-5">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20">
          <Landmark size={24} />
        </span>
        <p className="text-sm leading-6">
          Sau khi liên kết, thanh toán bằng ví hoặc “Quẹt thẻ” sẽ trích tiền trực tiếp từ tài khoản ngân hàng đã liên kết thay cho số dư ví.
        </p>
      </div>

      <div className="space-y-4 rounded-3xl border border-white/60 bg-white/70 p-4 shadow-sm sm:p-6">
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        {notice && <p role="status" className="text-sm font-medium text-green-700">{notice}</p>}
        {loadError ? (
          <>
            <p role="alert" className="text-sm text-red-700">{loadError}</p>
            <button
              type="button"
              className={primaryButton}
              onClick={() => {
                setLoadError("");
                setLoadAttempt((attempt) => attempt + 1);
              }}
            >
              Thử lại
            </button>
          </>
        ) : account === undefined ? (
          <p role="status" className="text-sm text-gray-600">Đang tải thông tin liên kết...</p>
        ) : otpStep ? (
          <form onSubmit={handleOtp} autoComplete="off">
            <fieldset disabled={busy} className="space-y-4">
              <h2 className="font-semibold text-gray-800">
                {otpStep.unlinking ? "Xác nhận hủy liên kết" : "Xác nhận liên kết"}
              </h2>
              <label className="block text-sm font-medium text-gray-700">
                Mã OTP do ngân hàng gửi
                <input
                  className={inputClass}
                  value={otp}
                  maxLength={20}
                  autoComplete="off"
                  onChange={(event) => setOtp(event.target.value)}
                />
              </label>
              {otpStep.triesLeft != null && (
                <p className="text-sm text-gray-700">Số lần nhập OTP còn lại: {otpStep.triesLeft}</p>
              )}
              {secondsLeft != null && (
                <p className="text-sm text-gray-600">Thời gian còn lại của mã OTP: {secondsLeft} giây</p>
              )}
              <button type="submit" className={primaryButton}>
                {busy ? "Đang xác nhận..." : "Xác nhận OTP"}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setOtp("");
                  setError("");
                  setOtpStep(null);
                }}
                className="w-full rounded-xl bg-white px-4 py-2 text-sm font-semibold text-gray-700 disabled:opacity-60"
              >
                Không nhận được mã? Làm lại
              </button>
            </fieldset>
          </form>
        ) : account ? (
          <>
            <div className="space-y-1 text-gray-800">
              <h2 className="font-semibold">MB Bank •••• {account.sourceNumberLast4}</h2>
              <p className="break-words text-sm text-gray-600">{account.sourceName}</p>
            </div>
            {confirmUnlink ? (
              <div className="space-y-3 rounded-xl bg-red-50 p-3">
                <p className="text-sm text-gray-800">Bạn có chắc muốn hủy liên kết tài khoản ngân hàng này?</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmUnlink(false)}
                    className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-gray-700 disabled:opacity-60"
                  >
                    Quay lại
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => submit(async () => {
                      const result = await cancelAutoDebitAccount(account.id);
                      applyAccountResult(result, true);
                    })}
                    className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                  >
                    {busy ? "Đang xử lý..." : "Xác nhận hủy"}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setNotice("");
                  setConfirmUnlink(true);
                }}
                className="rounded-xl bg-red-50 px-4 py-2 font-semibold text-red-700 hover:bg-red-100"
              >
                Hủy liên kết
              </button>
            )}
          </>
        ) : (
          <form noValidate autoComplete="off" onSubmit={handleRegister}>
            <fieldset disabled={busy} className="space-y-4">
              <p className="text-sm font-medium text-gray-700">
                Ngân hàng hỗ trợ <span className="ml-2 font-semibold text-gray-800">MB Bank</span>
              </p>
              <label className="block text-sm font-medium text-gray-700">
                Liên kết bằng
                <select name="cardType" value={form.cardType} onChange={updateField} className={inputClass}>
                  <option value="0">Số tài khoản</option>
                  <option value="1">Số thẻ</option>
                </select>
              </label>
              {fields.map(({ name, label, maxLength, type = "text" }) => (
                <label key={name} className="block text-sm font-medium text-gray-700">
                  {label}
                  <input
                    name={name}
                    type={type}
                    value={form[name]}
                    maxLength={maxLength}
                    onChange={updateField}
                    className={inputClass}
                  />
                </label>
              ))}
              <RegistrationFee />
              <div className="flex items-start gap-2 text-sm text-gray-700">
                <input
                  id="acceptTerms"
                  type="checkbox"
                  name="acceptTerms"
                  checked={form.acceptTerms}
                  aria-labelledby="terms-label"
                  onChange={() => form.acceptTerms ? setTermsAccepted(false) : setTermsOpen(true)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-blue-600"
                />
                <span id="terms-label">
                  <label htmlFor="acceptTerms">Tôi đã đọc và đồng ý với </label>
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    className="inline text-left font-semibold text-blue-700 underline underline-offset-2"
                    onClick={() => setTermsOpen(true)}
                  >
                    Điều kiện và Điều khoản sử dụng dịch vụ hỗ trợ thu hộ thông qua trích nợ tự động của EPAY
                  </button>
                  <label htmlFor="acceptTerms"> và phí đăng ký 1.100đ.</label>
                </span>
              </div>
              <div className="space-y-2">
                <button
                  type="submit"
                  disabled={!form.acceptTerms}
                  aria-describedby={!form.acceptTerms ? "terms-hint" : undefined}
                  className={primaryButton}
                >
                  {busy ? "Đang gửi yêu cầu..." : "Liên kết ngân hàng"}
                </button>
                {!form.acceptTerms && (
                  <p id="terms-hint" className="text-center text-sm text-gray-600">
                    Vui lòng đọc và đồng ý điều khoản để tiếp tục.
                  </p>
                )}
              </div>
            </fieldset>
          </form>
        )}
      </div>
    </div>
  );
}
