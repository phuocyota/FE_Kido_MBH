import React, { useState, useRef, useEffect, useEffectEvent } from "react";
import bg from "../../assets/can-tin-so.png";
import { useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import defaultAvatar from "../../assets/avatar.png";
import { buildAssetUrl } from "../../api/client";
import { getZaloAccounts, loginZalo, linkZalo, unlinkZalo } from "../../api/zaloAuth";
import { loginPortal } from "../../api/auth";
import { saveStudentSession } from "../../utils/ssoHandoff";
import { transferSession } from "../../utils/ssoPortal";

const logo = "/kido.jpg";

async function linkIfNeeded(accounts, userId, username, password) {
      let controller;
      let timer;
      try {
            controller = new AbortController();
            // Dùng chung hạn 5 giây nếu danh sách tài khoản vẫn đang tải.
            const timeout = new Promise((_, reject) => {
                  timer = setTimeout(reject, 5000);
            });
            const students = await Promise.race([accounts, timeout]);
            if (students.some((item) => String(item.userId) === String(userId))) return;

            const result = await Promise.race([
                  linkZalo(username.trim(), password, controller.signal),
                  timeout,
            ]);
            if (!result?.linked) throw new Error();
      } catch {
            controller?.abort();
            console.error("Không thể liên kết tài khoản Zalo");
      } finally {
            clearTimeout(timer);
      }
}

export default function Login() {
      const [username, setUsername] = useState("");
      const [password, setPassword] = useState("");
      const [showPass, setShowPass] = useState(false);
      const [loading, setLoading] = useState(false);

      const inMiniApp = window.parent !== window;
      const { state } = useLocation();
      const [remember, setRemember] = useState(true);
      const [students, setStudents] = useState([]);
      const [zaloBusy, setZaloBusy] = useState(false);
      const accounts = useRef(null);
      const formRevision = useRef(0);
      const inputRef = useRef(null);
      const navigate = useNavigate();

      // 🎯 auto focus
      useEffect(() => {
            inputRef.current?.focus();
      }, []);

      const finishLogin = (data) => {
            saveStudentSession(data.userId, data.accessToken);
            toast.success("Đăng nhập thành công 🎉");
            navigate("/");
      };

      const handleZaloLogin = async (userId, automatic = false) => {
            const revision = formRevision.current;
            setZaloBusy(true);
            try {
                  const data = await loginZalo(userId);
                  if (!inputRef.current || revision !== formRevision.current) return;
                  if (data?.userType !== "STUDENT" || !data.accessToken) throw new Error();
                  finishLogin(data);
            } catch {
                  if (!automatic && revision === formRevision.current) toast.error("Không thể đăng nhập bằng Zalo");
            } finally {
                  setZaloBusy(false);
            }
      };

      const showAccounts = useEffectEvent((items) => {
            setStudents(items);
            if (items.length === 1 && !state?.loggedOut && formRevision.current === 0) {
                  handleZaloLogin(items[0].userId, true);
            }
      });

      useEffect(() => {
            if (!inMiniApp) return;
            let active = true;
            accounts.current = getZaloAccounts()
                  .then((items) => Array.isArray(items) ? items.filter((item) => item?.userId != null) : [])
                  .catch(() => []);
            accounts.current.then((items) => {
                  if (active) showAccounts(items);
            });
            return () => { active = false; };
      }, [inMiniApp]);

      const handleUnlink = async ({ userId, fullName }) => {
            if (!window.confirm(`Gỡ liên kết Zalo của ${fullName}?`)) return;
            setZaloBusy(true);
            try {
                  const result = await unlinkZalo(userId);
                  if (result?.linked !== false) throw new Error();
                  const remaining = students.filter((item) => item.userId !== userId);
                  accounts.current = Promise.resolve(remaining);
                  setStudents(remaining);
            } catch {
                  toast.error("Không thể gỡ liên kết Zalo");
            } finally {
                  setZaloBusy(false);
            }
      };

      const handleLogin = async () => {
            formRevision.current += 1;
            if (!username.trim() || !password) {
                  toast.error("Vui lòng nhập đầy đủ thông tin");
                  return;
            }

            try {
                  setLoading(true);

                  const data = await loginPortal({
                        username,
                        password,
                        deviceId: "device-12345",
                  });

                  if (data.userType !== "STUDENT") {
                        const message = transferSession(data);
                        if (message) toast.error(message);
                        return;
                  }

                  if (inMiniApp && remember) {
                        await linkIfNeeded(accounts.current, data.userId, username, password);
                  }
                  finishLogin(data);
            } catch (error) {
                  toast.error(error?.status === 401
                        ? "Tài khoản hoặc mật khẩu không đúng"
                        : "Không kết nối được. Vui lòng thử lại.");
            } finally {
                  setLoading(false);
            }
      };
      return (
            <div
                  className="safe-page min-h-dvh flex items-center justify-center bg-cover bg-center relative"
                  style={{ backgroundImage: `url(${bg})` }}
            >
                  {/* overlay nhẹ */}
                  <div className="absolute inset-0 bg-white/30"></div>

                  {/* CARD */}
                  <div className="safe-card relative w-[360px] bg-white rounded-3xl p-8
        shadow-[0_30px_80px_rgba(0,0,0,0.25)] border border-white/40
        transition-all duration-300"
                  >

                        {/* LOGO */}
                        <div className="flex flex-col items-center mb-6">
                              <div className="p-2 bg-white rounded-full  ">
                                    <img src={logo} className="w-16 h-16 rounded-full" />
                              </div>

                              <h1 className="text-2xl font-bold text-gray-800 mt-3">
                                    Căn Tin Số
                              </h1>
                              <p className="text-sm text-gray-500">

                                    Hệ thống quản lý chi tiêu của học sinh
                              </p>
                        </div>

                        {students.length > 0 && (
                              <section className="mb-5 space-y-2">
                                    <h2 className="text-sm font-semibold text-gray-700">Tiếp tục với Zalo</h2>
                                    {students.map((student) => (
                                          <div key={student.userId} className="flex items-center rounded-xl bg-blue-50">
                                                <button
                                                      disabled={loading || zaloBusy}
                                                      onClick={() => handleZaloLogin(student.userId)}
                                                      className="flex min-w-0 flex-1 items-center gap-3 p-3 text-left disabled:opacity-60"
                                                >
                                                      <img src={buildAssetUrl(student.avatar) || defaultAvatar} alt="" className="size-10 rounded-full object-cover" />
                                                      <span className="min-w-0">
                                                            <span className="block truncate text-sm font-semibold text-blue-800">{student.fullName}</span>
                                                            <span className="block truncate text-xs text-gray-600">{student.className}</span>
                                                      </span>
                                                </button>
                                                <button
                                                      disabled={loading || zaloBusy}
                                                      onClick={() => handleUnlink(student)}
                                                      className="p-3 text-xs text-gray-600 hover:text-red-600"
                                                >
                                                      Gỡ
                                                </button>
                                          </div>
                                    ))}
                              </section>
                        )}

                        {/* INPUT */}
                        <div className="space-y-4" onChangeCapture={() => { formRevision.current += 1; }}>

                              {/* Mã học sinh hoặc email */}
                              <input
                                    ref={inputRef}
                                    type="text"
                                    placeholder="Mã học sinh hoặc email"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 
              focus:ring-2 focus:ring-blue-500 outline-none transition"
                                    onKeyDown={(e) => {
                                          if (e.key === "Enter" && !loading) {
                                                handleLogin();
                                          }
                                    }}
                              />

                              {/* Password + icon */}
                              <div className="relative">
                                    <input
                                          type={showPass ? "text" : "password"}
                                          placeholder="Mật khẩu"
                                          value={password}
                                          onChange={(e) => setPassword(e.target.value)}
                                          className="w-full px-4 py-3 rounded-xl border border-gray-200 
                focus:ring-2 focus:ring-blue-500 outline-none transition pr-10"
                                          onKeyDown={(e) => {
                                                if (e.key === "Enter" && !loading) {
                                                      handleLogin();
                                                }
                                          }}
                                    />

                                    {/* 👁️ icon */}
                                    <button
                                          type="button"
                                          onClick={() => setShowPass(!showPass)}
                                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-blue-500"
                                    >
                                          {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                                    </button>
                              </div>
                        </div>

                        {inMiniApp && (
                              <label className="mt-4 flex items-center gap-2 text-sm text-gray-700">
                                    <input
                                          type="checkbox"
                                          checked={remember}
                                          onChange={(e) => setRemember(e.target.checked)}
                                    />
                                    Lần sau đăng nhập bằng Zalo
                              </label>
                        )}

                        {/* Quên mật khẩu */}
                        <div className="text-right mt-2">
                              <button
                                    className="text-sm text-blue-600 hover:underline"
                                    onClick={() => toast("Liên hệ nhà trường để cấp lại mật khẩu")}
                              >
                                    Quên mật khẩu?
                              </button>
                        </div>

                        {/* BUTTON */}
                        <button
                              onClick={handleLogin}
                              disabled={loading}
                              className={`w-full mt-5 py-3 rounded-xl font-semibold text-white
            flex items-center justify-center gap-2
            transition-all
            ${loading
                                          ? "bg-blue-400 cursor-not-allowed"
                                          : "bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 active:scale-95"
                                    }`}
                        >
                              {loading && <Loader2 className="animate-spin" size={18} />}
                              {loading ? "Đang đăng nhập..." : "Đăng nhập"}
                        </button>

                        {/* FOOTER */}
                        <p className="text-center text-xs text-gray-400 mt-5">
                              Hệ thống quản lý căn tin học sinh
                        </p>
                  </div>
            </div>
      );
}
