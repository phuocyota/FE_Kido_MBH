import React, { useCallback, useEffect, useRef, useState } from "react";
import { Eye, EyeOff, User, Lock } from "lucide-react";
import { Mail } from "lucide-react";
import logo from "../../assets/kido.webp";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
// import RegisterFace from "../../components/FaceId/RegisterFace";
import { buildAssetUrl } from "../../api/client";
import defaultAvatar from "../../assets/avatar.png";
import { getZaloAccounts, loginZalo, linkZalo, unlinkZalo } from "../../api/zaloAuth";
import bgImage from "../../assets/anh-can-tin-so-2.webp";
import { loginByCard, loginCashier } from "../../api/auth";
import { isKitchenToken, saveAuthSession } from "../../api/session";

// 👉 import component Face (bạn đã làm ở trên)

export default function Login() {
  const navigate = useNavigate();

  const [tab, setTab] = useState("account");

  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const scanBufferRef = useRef([]);
  const inMiniApp = window.parent !== window;
  const [accounts, setAccounts] = useState([]);
  const [remember, setRemember] = useState(false);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);

  useEffect(() => {
    if (!inMiniApp) return;
    const controller = new AbortController();
    getZaloAccounts(controller.signal)
      .then((items) => {
        if (!controller.signal.aborted && Array.isArray(items)) {
          setAccounts(items.filter((item) => item?.userId != null));
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [inMiniApp]);

  const handleLoginCashier = async (userId) => {
    if (inFlight.current) return;
    const viaZalo = userId != null;
    inFlight.current = true;
    setBusy(true);
    try {
      const authData = viaZalo
        ? await loginZalo(userId)
        : await loginCashier({ username, password });

      if (!authData?.accessToken || !isKitchenToken(authData.accessToken)) {
        throw new Error("Tài khoản không có quyền bếp");
      }

      saveAuthSession(authData);
      localStorage.setItem("isLogin", "true");
      localStorage.setItem("userId", authData.userId);
      localStorage.setItem("userType", authData.userType);
      localStorage.setItem("deviceId", authData.deviceId);
      localStorage.setItem("fullName", authData.fullName);
      localStorage.setItem("avatar", authData.avatar || "");

      if (!viaZalo && inMiniApp && remember) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        try {
          await linkZalo(username.trim(), password, controller.signal);
        } catch {
          // Liên kết là tùy chọn, vẫn tiếp tục với phiên vừa đăng nhập.
        } finally {
          clearTimeout(timer);
        }
      }

      toast.success("Đăng nhập thành công");
      navigate("/kitchen");
    } catch (error) {
      toast.error(viaZalo ? "Không thể đăng nhập bằng Zalo" : error?.message || "Đăng nhập thất bại");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  const handleUnlink = async ({ userId, fullName }) => {
    if (inFlight.current || !window.confirm(`Gỡ liên kết Zalo của ${fullName}?`)) return;
    inFlight.current = true;
    setBusy(true);
    try {
      const result = await unlinkZalo(userId);
      if (result?.linked !== false) throw new Error();
      setAccounts((items) => items.filter((item) => item.userId !== userId));
    } catch {
      toast.error("Không thể gỡ liên kết Zalo");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  const handleCardLogin = useCallback(async (cardId) => {
    const normalizedCardId = String(cardId || "").trim();

    if (!normalizedCardId || inFlight.current) return;

    try {
      inFlight.current = true;
      setBusy(true);
      const authData = await loginByCard(normalizedCardId);

      if (!authData?.accessToken) {
        throw new Error("Dang nhap the thanh cong nhung thieu accessToken");
      }

      saveAuthSession(authData);
      toast.success("Dang nhap bang the thanh cong");
      navigate("/");
    } catch (error) {
      toast.error(error?.message || "The chua duoc gan tai khoan");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }, [navigate]);

  useEffect(() => {
    const SCAN_RESET_MS = 500;
    const MIN_CARD_LENGTH = 3;
    const CARD_KEY_PATTERN = /^[a-z0-9]$/i;

    const onKeyDown = (event) => {
      if (
        event.target instanceof HTMLElement &&
        event.target.closest("input, textarea, select, [contenteditable]")
      ) {
        scanBufferRef.current = [];
        return;
      }

      if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;

      const now = Date.now();

      if (event.key === "Enter") {
        const chars = scanBufferRef.current;
        scanBufferRef.current = [];
        const cardId = chars.map((item) => item.key).join("").trim();

        if (cardId.length < MIN_CARD_LENGTH) return;

        event.preventDefault();
        event.stopPropagation();
        handleCardLogin(cardId);
        return;
      }

      if (!CARD_KEY_PATTERN.test(event.key)) return;

      const last = scanBufferRef.current[scanBufferRef.current.length - 1];
      if (last && now - last.time > SCAN_RESET_MS) {
        scanBufferRef.current = [];
      }

      scanBufferRef.current.push({ key: event.key, time: now });
    };

    window.addEventListener("keydown", onKeyDown, true);

    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, [handleCardLogin]);

  return (
    <div
  className="safe-page [--page-y:0px] [--page-x:1rem] min-h-dvh flex items-center justify-center bg-cover bg-center"
  style={{
    backgroundImage: `url(${bgImage})`,
  }}
>
      <div className="bg-white w-full max-w-md rounded-2xl shadow-md p-6 sm:p-8">

        {/* LOGO */}
        <div className="flex flex-col items-center mb-6">
          <div className="w-20 h-20 rounded-full overflow-hidden shadow">
            <img src={logo} alt="kido" className="w-full h-full object-cover" />
          </div>
          <div className="text-lg font-semibold text-gray-800 mt-3">
            Đăng nhập hệ thống nhân viên căn tin
          </div>
        </div>

        {/* 🔥 TAB */}
        <div className="flex mb-5 border-b">
          <button
            onClick={() => setTab("account")}
            className={`flex-1 py-2 text-sm font-medium ${tab === "account"
              ? "border-b-2 border-blue-600 text-blue-600"
              : "text-gray-500"
              }`}
          >
            <User size={16} className="inline mr-1" />
            Tài khoản
          </button>

          {/* Face ID disabled: QR-only flow */}
          {/* <button
            onClick={() => setTab("face")}
            className={`flex-1 py-2 text-sm font-medium ${tab === "face"
              ? "border-b-2 border-blue-600 text-blue-600"
              : "text-gray-500"
              }`}
          >
            <ScanFace size={16} className="inline mr-1" />
            Face ID
          </button> */}
        </div>

        {/* ================= TAB CONTENT ================= */}

        {inMiniApp && accounts.length > 0 && (
          <section className="mb-5 space-y-2">
            <h2 className="text-sm font-semibold text-gray-700">Tiếp tục với Zalo</h2>
            {accounts.map((account) => (
              <div key={account.userId} className="flex items-center rounded-xl bg-blue-50">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleLoginCashier(account.userId)}
                  className="flex min-w-0 flex-1 items-center gap-3 p-3 text-left disabled:opacity-60"
                >
                  <img
                    src={buildAssetUrl(account.avatar) || defaultAvatar}
                    alt=""
                    className="size-10 shrink-0 rounded-full object-cover"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-blue-800">{account.fullName}</span>
                    <span className="block truncate text-xs text-gray-600">{account.email}</span>
                  </span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleUnlink(account)}
                  className="p-3 text-sm text-gray-600 hover:text-red-600 disabled:opacity-60"
                >
                  Gỡ
                </button>
              </div>
            ))}
          </section>
        )}

        {/* 🧑‍💻 LOGIN ACCOUNT */}
        {tab === "account" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleLoginCashier();
            }}
            className="space-y-5"
          >
            {/* USERNAME */}
<div className="relative">
  <Mail size={18} className="absolute left-0 top-2 text-gray-400" />

  <input
    type="text"
    placeholder="Email nhân viên"
    className="w-full border-b border-gray-300 focus:outline-none focus:border-blue-500 py-2 pl-7 text-sm"
    value={username}
    onChange={(e) => setUsername(e.target.value)}
  />
</div>

            {/* PASSWORD */}
            <div className="relative">
              <Lock size={18} className="absolute left-0 top-2 text-gray-400" />

              <input
                type={showPassword ? "text" : "password"}
                placeholder="Mật khẩu"
                className="w-full border-b border-gray-300 focus:outline-none focus:border-blue-500 py-2 pl-7 pr-10 text-sm"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />

              <div
                className="absolute right-0 top-2 cursor-pointer text-gray-500"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </div>
            </div>

            {inMiniApp && (
              <label className="flex items-start gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={remember}
                  disabled={busy}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                <span>
                  Lần sau đăng nhập bằng Zalo
                  <small className="block text-xs text-gray-500">Chỉ bật khi đây là Zalo của riêng bạn</small>
                </span>
              </label>
            )}

            <div className="text-right">
              <span className="text-sm text-blue-600 cursor-pointer hover:underline">
                Quên mật khẩu?
              </span>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full bg-blue-600 text-white py-3 rounded-xl font-medium hover:bg-blue-700 transition disabled:opacity-60"
            >
              Đăng nhập
            </button>
          </form>
        )}

        {/* 😊 FACE ID disabled: QR-only flow */}
        {/* {tab === "face" && (
          <RegisterFace
            onSuccess={() => {
              toast.success("Login bằng Face thành công 🎉");
              navigate("/");
            }}
          />
        )} */}
      </div>
    </div>
  );
}
