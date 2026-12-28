import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CreditCard, QrCode, UserRound } from "lucide-react";

import bg from "../../assets/anh-can-tin-so-2.webp";
import logo from "../../assets/kido.webp";

import QRVerify from "../../components/FaceId/QRVerify";
import PortalLoginForm from "../../components/PortalLoginForm";
import { loginByCard } from "../../api/auth";
import { saveAuthSession } from "../../api/session";

export default function Welcome() {
  const navigate = useNavigate();
  const [tab, setTab] = useState("card");
  const scanInFlightRef = useRef(false);
  const qrInFlightRef = useRef(false);
  const scanBufferRef = useRef([]);

  const normalizeCardId = (value) => {
    const raw = String(value || "").trim();
    const numericValue = raw.replace(/\D/g, "");

    return numericValue;
  };

  const handleCardScan = async (data) => {
    const cardId = normalizeCardId(data);

    if (cardId.length < 6 || scanInFlightRef.current) return;

    try {
      scanInFlightRef.current = true;
      const authData = await loginByCard(cardId);

      saveAuthSession(authData);

      const student = {
        id: authData.userId,
        cardId,
        userType: authData.userType,
        name: authData.studentFullName || authData.fullName,
        avatar: authData.avatar,
        school: authData.school,
        class: authData.class,
        balance: authData.walletBalance,
        debtLimit: authData.debtLimit,
      };

      localStorage.setItem("student", JSON.stringify(student));

      navigate("/order", {
        state: {
          type: "student",
          student,
        },
      });
    } catch (error) {
      alert(
        `Thẻ ${cardId}: ${
          error?.message || "Thông tin đăng nhập không hợp lệ"
        }`
      );
    } finally {
      scanInFlightRef.current = false;
    }
  };

  const handleQrPaymentScan = async (value) => {
    const cardId = String(value || "").trim();

    if (!cardId) {
      alert("QR không hợp lệ");
      return;
    }

    if (qrInFlightRef.current) return;

    try {
      qrInFlightRef.current = true;
      const authData = await loginByCard(cardId);

      saveAuthSession(authData);
      const student = {
        id: authData.userId,
        cardId,
        userType: authData.userType,
        name: authData.studentFullName || authData.fullName,
        avatar: authData.avatar,
        school: authData.school,
        class: authData.class,
        balance: authData.walletBalance,
        debtLimit: authData.debtLimit,
      };

      localStorage.setItem("student", JSON.stringify(student));
      localStorage.removeItem("amount");

      navigate("/order", {
        state: {
          type: "student",
          student,
        },
      });
    } catch (error) {
      alert(error?.message || "QR thanh toán không hợp lệ");
    } finally {
      qrInFlightRef.current = false;
    }
  };

  // Face login disabled: QR-only flow.
  // const handleFaceLoginSuccess = (student) => {
  //   navigate("/order", {
  //     state: {
  //       type: "student",
  //       student,
  //     },
  //   });
  // };

  useEffect(() => {
    const SCAN_RESET_MS = 500;
    const MIN_CARD_LENGTH = 6;
    const CARD_KEY_PATTERN = /^[0-9]$/;

    const handleKeyDown = (e) => {
      const target = e.target;
      const isEditable =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if (isEditable || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;

      if (CARD_KEY_PATTERN.test(e.key)) {
        const now = Date.now();
        const last = scanBufferRef.current[scanBufferRef.current.length - 1];

        if (last && now - last.time > SCAN_RESET_MS) {
          scanBufferRef.current = [];
        }

        scanBufferRef.current.push({ key: e.key, time: now });
        return;
      }

      if (e.key === "Enter") {
        const chars = scanBufferRef.current;
        scanBufferRef.current = [];

        if (chars.length < MIN_CARD_LENGTH) return;

        e.preventDefault();
        e.stopPropagation();
        handleCardScan(chars.map((item) => item.key).join(""));
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);

    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, []);

  const tabs = [
    { key: "card", label: "Quẹt thẻ", icon: <CreditCard size={22} aria-hidden="true" /> },
    { key: "qr", label: "Mã QR", icon: <QrCode size={22} aria-hidden="true" /> },
    { key: "account", label: "Tài khoản", icon: <UserRound size={22} aria-hidden="true" /> },
  ];

  return (
    <div
      className="safe-page relative flex h-dvh w-full overflow-y-auto bg-cover bg-center"
      style={{
        backgroundImage: `linear-gradient(rgba(23, 37, 84, 0.35), rgba(23, 37, 84, 0.35)), url(${bg})`,
      }}
    >
      <div className="m-auto w-full max-w-[480px] rounded-3xl bg-white p-6 text-center text-slate-900 shadow-2xl sm:p-8">
        <img
          src={logo}
          alt="Kido"
          className="mx-auto h-24 w-24 rounded-2xl object-cover"
        />
        <h1 className="mt-4 text-3xl font-bold">Chào em!</h1>
        <p className="mt-1 text-lg text-slate-600">Chọn cách đăng nhập</p>

        {/* TAB */}
        <div className="mt-6 grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1">
          {tabs.map(({ key, label, icon }) => (
            <button
              key={key}
              type="button"
              aria-pressed={tab === key}
              onClick={() => setTab(key)}
              className={`flex min-h-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl text-base font-semibold transition-colors ${
                tab === key
                  ? "bg-blue-600 text-white"
                  : "text-slate-600 active:bg-slate-200"
              }`}
            >
              {icon}
              {label}
            </button>
          ))}
        </div>

        {tab === "card" && (
          <div className="mt-4 rounded-2xl bg-blue-50 px-6 py-8">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-blue-600 text-white ring-8 ring-blue-200 motion-safe:animate-pulse">
              <CreditCard size={44} aria-hidden="true" />
            </div>
            <p className="mt-6 text-2xl font-bold">Đưa thẻ vào máy đọc</p>
            <p className="mt-2 text-base text-slate-600">
              Giữ thẻ yên một chút, thực đơn sẽ tự hiện ra.
            </p>
          </div>
        )}

        {tab === "qr" && (
          <div className="mt-4">

            <QRVerify
              onSuccess={(data) => {
                handleQrPaymentScan(data?.value);
              }}
            />

          </div>
        )}

        {tab === "account" && <PortalLoginForm embedded />}

        {/* Face ID disabled: QR-only flow */}
        {/* {tab === "face" && (
          <div className="mt-4">
            <FaceVerify
              mode="face"
              onSuccess={handleFaceLoginSuccess}
            />
          </div>
        )} */}
      </div>
    </div>
  );
}
