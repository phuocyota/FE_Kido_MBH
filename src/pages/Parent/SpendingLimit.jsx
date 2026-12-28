import { useEffect, useRef, useState } from "react";
import { getSpendingLimit, updateSpendingLimit } from "../../api/parent";

const inputClass = "mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 font-normal text-gray-800 focus:border-blue-500 focus:outline-none";
const primaryButton = "w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60";
const formatMoney = (amount) => amount.toLocaleString("vi-VN") + "đ";
const periods = [
  { name: "dailyLimit", label: "Mỗi ngày", period: "Hôm nay", spent: "spentToday" },
  { name: "monthlyLimit", label: "Mỗi tháng", period: "Tháng này", spent: "spentThisMonth" },
];

const errorMessage = (err, fallback) =>
  err instanceof TypeError ? "Không thể kết nối. Vui lòng thử lại." : err.message || fallback;

function SpendingSummary({ period, spent, limit }) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap justify-between gap-1 text-sm">
        <span>{period}</span>
        <strong>{formatMoney(spent)} / {limit === null ? "Không giới hạn" : formatMoney(limit)}</strong>
      </div>
      {limit !== null && (
        <div className="h-2 overflow-hidden rounded-full bg-gray-200">
          <div
            className={spent >= limit ? "h-full bg-rose-500" : "h-full bg-blue-600"}
            style={{ width: limit === 0 ? "100%" : Math.min(100, spent / limit * 100) + "%" }}
          />
        </div>
      )}
    </div>
  );
}

export default function SpendingLimit() {
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [amounts, setAmounts] = useState({});
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const submitting = useRef(false);

  const applyLimits = (result) => {
    setData(result);
    setAmounts({
      dailyLimit: String(result.dailyLimit ?? ""),
      monthlyLimit: String(result.monthlyLimit ?? ""),
    });
  };

  useEffect(() => {
    const controller = new AbortController();
    getSpendingLimit(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) applyLimits(result);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setLoadError(errorMessage(err, "Không tải được hạn mức chi tiêu."));
      });
    return () => controller.abort();
  }, [loadAttempt]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting.current) return;

    setError("");
    setSaved(false);
    setPassword("");
    const { dailyLimit, monthlyLimit } = amounts;
    if ([dailyLimit, monthlyLimit].some((value) => !/^\d*$/.test(value) || Number(value) > 1_000_000_000)) {
      setError("Vui lòng nhập số nguyên từ 0 đến 1.000.000.000đ hoặc để trống.");
      return;
    }
    if (!password) {
      setError("Vui lòng nhập mật khẩu tài khoản.");
      return;
    }

    submitting.current = true;
    setSaving(true);
    try {
      const result = await updateSpendingLimit({
        dailyLimit: dailyLimit === "" ? null : Number(dailyLimit),
        monthlyLimit: monthlyLimit === "" ? null : Number(monthlyLimit),
        password,
      });
      applyLimits(result);
      setSaved(true);
    } catch (err) {
      setError(errorMessage(err, "Không lưu được hạn mức chi tiêu."));
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-5 pb-20 md:pb-8">
      <h1 className="text-xl font-bold text-gray-800">Hạn mức chi tiêu</h1>
      <p className="rounded-3xl bg-gradient-to-r from-blue-600 to-indigo-600 p-4 text-sm leading-6 text-white shadow-lg sm:p-5">
        Hạn mức áp dụng cho đơn trả bằng ví và trích nợ tự động. Đơn trả bằng tiền mặt hoặc MoMo không bị chặn.
      </p>
      <div className="space-y-4 rounded-3xl border border-white/60 bg-white/70 p-4 text-gray-800 shadow-sm sm:p-6">
        {loadError ? (
          <>
            <p role="alert" className="text-sm text-red-700">{loadError}</p>
            <button type="button" className={primaryButton} onClick={() => {
              setLoadError("");
              setLoadAttempt((attempt) => attempt + 1);
            }}>
              Thử lại
            </button>
          </>
        ) : !data ? (
          <p role="status" className="text-sm text-gray-600">Đang tải hạn mức chi tiêu...</p>
        ) : (
          <>
            <h2 className="font-semibold">Đã chi / Hạn mức</h2>
            {periods.map(({ name, period, spent }) => (
              <SpendingSummary key={name} period={period} spent={data[spent]} limit={data[name]} />
            ))}
            <form onSubmit={handleSubmit} onChange={() => { setSaved(false); setError(""); }}>
              <fieldset disabled={saving} className="space-y-4 border-t border-gray-200 pt-4">
                <h2 className="font-semibold">Đặt hạn mức</h2>
                <p className="text-sm text-gray-700">
                  Để trống nếu không giới hạn. Nhập <strong>0</strong> để chặn tất cả đơn trả bằng ví và trích nợ tự động.
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {periods.map(({ name, label }) => (
                    <label key={name} className="text-sm font-medium">
                      {label} (đ)
                      <input
                        name={name}
                        inputMode="numeric"
                        placeholder="Không giới hạn"
                        value={amounts[name]}
                        onChange={(event) => setAmounts({ ...amounts, [name]: event.target.value })}
                        className={inputClass}
                      />
                    </label>
                  ))}
                </div>
                <label className="block text-sm font-medium">
                  Mật khẩu tài khoản
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className={inputClass}
                  />
                </label>
                <p className="text-sm text-gray-600">
                  Vì thẻ học sinh cũng có thể dùng để đăng nhập, phụ huynh cần nhập mật khẩu để thay đổi hạn mức.
                </p>
                {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
                {saved && <p role="status" className="text-sm font-medium text-green-700">Đã lưu hạn mức chi tiêu.</p>}
                <div className="pr-14 md:pr-0">
                  <button type="submit" className={primaryButton}>{saving ? "Đang lưu..." : "Lưu hạn mức"}</button>
                </div>
              </fieldset>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
