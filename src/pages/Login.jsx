import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ChevronRight, Eye, EyeOff, Utensils, Wallet } from "lucide-react";
import bg from "../assets/anh-can-tin-so-2.webp";
import logo from "../assets/kido.webp";
import { loginPortal } from "../api/auth";
import { isKitchenToken, saveAuthSession } from "../api/session";
import { transferSession } from "../utils/ssoPortal";

const inputClass = "mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100";
const choiceClass = "flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-blue-100 bg-blue-50 p-4 text-left text-blue-700 hover:bg-blue-100";

export default function Login() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [studentAuth, setStudentAuth] = useState(null);

  const handleLogin = async (event) => {
    event.preventDefault();
    if (loading) return;
    if (!username.trim() || !password) {
      setError("Vui lòng nhập tài khoản và mật khẩu");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const authData = await loginPortal({ username, password });
      setPassword("");
      setShowPassword(false);

      if (authData.userType === "STUDENT") {
        setStudentAuth(authData);
      } else if (authData.userType === "CASHIER") {
        if (!isKitchenToken(authData.accessToken)) {
          setError("Tài khoản chưa được cấp quyền vào trang nào");
          return;
        }
        saveAuthSession({ ...authData, deviceId: authData.deviceId || "web-browser" });
        localStorage.setItem("avatar", authData.avatar || "");
        navigate("/kitchen");
      } else {
        setError(transferSession(authData));
      }
    } catch (err) {
      setError(err.status === 401
        ? "Tài khoản hoặc mật khẩu không đúng"
        : "Không kết nối được. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  const handleOrder = () => {
    const student = {
      id: studentAuth.userId,
      cardId: studentAuth.cardId,
      userType: studentAuth.userType,
      name: studentAuth.studentFullName || studentAuth.fullName,
      avatar: studentAuth.avatar,
      school: studentAuth.school,
      class: studentAuth.class,
      balance: studentAuth.walletBalance,
      debtLimit: studentAuth.debtLimit,
    };

    try {
      saveAuthSession(studentAuth);
      localStorage.setItem("student", JSON.stringify(student));
      navigate("/order", { state: { type: "student", student } });
    } catch {
      setError("Không lưu được phiên đăng nhập. Vui lòng thử lại.");
    }
  };

  return (
    <div
      className="relative flex h-dvh w-full overflow-y-auto bg-cover bg-center p-4"
      style={{
        backgroundImage: `linear-gradient(rgba(23, 37, 84, 0.35), rgba(23, 37, 84, 0.35)), url(${bg})`,
      }}
    >
      <div className="m-auto w-full max-w-[480px] rounded-3xl bg-white p-6 text-center text-slate-900 shadow-2xl sm:p-8">
        <img src={logo} alt="Kido" className="mx-auto h-24 w-24 rounded-2xl object-cover" />
        <h1 className="mt-4 text-2xl font-bold sm:text-3xl">
          {studentAuth ? "Bạn muốn làm gì?" : "Đăng nhập"}
        </h1>
        {studentAuth ? (
          <div className="mt-6 space-y-3">
            <button type="button" className={choiceClass} onClick={handleOrder}>
              <Utensils aria-hidden="true" />
              <span className="flex-1">
                <strong className="block text-lg">Đặt món</strong>
                <span className="text-sm text-slate-600">Chọn món từ thực đơn</span>
              </span>
              <ChevronRight aria-hidden="true" />
            </button>
            <button type="button" className={choiceClass} onClick={() => setError(transferSession(studentAuth))}>
              <Wallet aria-hidden="true" />
              <span className="flex-1">
                <strong className="block text-lg">Phụ huynh</strong>
                <span className="text-sm text-slate-600">Xem chi tiêu, nạp tiền</span>
              </span>
              <ChevronRight aria-hidden="true" />
            </button>
            <button
              type="button"
              className="mx-auto flex cursor-pointer items-center gap-2 py-3 text-sm font-semibold text-blue-700"
              onClick={() => {
                setStudentAuth(null);
                setUsername("");
                setError("");
              }}
            >
              <ArrowLeft size={18} aria-hidden="true" />
              Đăng nhập tài khoản khác
            </button>
          </div>
        ) : (
          <form onSubmit={handleLogin} className="mt-6 space-y-4 text-left font-semibold">
            <label className="block">
              Tài khoản
              <input
                className={inputClass}
                autoComplete="username"
                autoCapitalize="none"
                placeholder="Email hoặc mã học sinh"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                disabled={loading}
              />
            </label>
            <div>
              <label htmlFor="password">Mật khẩu</label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  className={`${inputClass} pr-12`}
                  autoComplete="current-password"
                  placeholder="Nhập mật khẩu"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  disabled={loading}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 mt-2 cursor-pointer px-4 text-slate-500"
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full cursor-pointer rounded-xl bg-blue-600 py-3 text-lg text-white hover:bg-blue-700 disabled:cursor-wait disabled:opacity-70"
            >
              {loading ? "Đang đăng nhập…" : "Đăng nhập"}
            </button>
          </form>
        )}
        {error && <p role="alert" className="mt-4 text-red-600">{error}</p>}
      </div>
    </div>
  );
}
