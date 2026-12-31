import { useEffect, useRef } from "react";
import { checkAutoDebitAccount } from "../../api/autoDebit";

const POLL_INTERVAL = 3000;
const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
const isHttps = (link) => /^https:\/\//.test(link || "");

export default function ZaloPayConfirm({ account, onLinked, onFailed, onRestart }) {
  const callbacks = useRef({ onLinked, onFailed });
  useEffect(() => {
    callbacks.current = { onLinked, onFailed };
  });

  useEffect(() => {
    const controller = new AbortController();
    let checking = false;
    let timer = setTimeout(check, POLL_INTERVAL);

    async function check() {
      if (checking || controller.signal.aborted) return;
      checking = true;
      clearTimeout(timer);
      try {
        const result = await checkAutoDebitAccount(account.id, controller.signal);
        if (controller.signal.aborted) return;
        if (result?.status === "ACTIVE") return callbacks.current.onLinked(result);
        if (result?.status === "FAILED") {
          return callbacks.current.onFailed("Chưa liên kết được ví Zalopay. Vui lòng làm lại.");
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        // Chỉ lỗi EPAY mới là kết quả cuối; lỗi mạng thì hỏi tiếp.
        if (/^EPAY /.test(err.message)) return callbacks.current.onFailed(err.message);
      } finally {
        checking = false;
      }
      timer = setTimeout(check, POLL_INTERVAL);
    }

    const checkWhenVisible = () => {
      if (document.visibilityState === "visible") void check();
    };
    document.addEventListener("visibilitychange", checkWhenVisible);
    return () => {
      controller.abort();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", checkWhenVisible);
    };
  }, [account.id]);

  const openInApp = isMobile && isHttps(account.confirmDeepLink);
  const link = openInApp ? account.confirmDeepLink : account.confirmLink;

  return (
    <div className="space-y-4">
      <h2 className="font-semibold text-gray-800">Xác nhận trong Zalopay</h2>
      <p className="text-sm leading-6 text-gray-700">
        {openInApp
          ? "Bấm nút bên dưới để mở ứng dụng Zalopay và xác nhận liên kết, sau đó quay lại trang này."
          : "Bấm nút bên dưới để mở trang Zalopay, rồi dùng ứng dụng Zalopay trên điện thoại quét mã QR và xác nhận liên kết."}
      </p>
      {isHttps(link) && (
        <a
          href={link}
          {...(openInApp ? {} : { target: "_blank", rel: "noopener noreferrer" })}
          className="block w-full rounded-xl bg-blue-600 px-4 py-3 text-center font-semibold text-white transition hover:bg-blue-700"
        >
          {openInApp ? "Mở ứng dụng Zalopay" : "Mở trang quét mã QR"}
        </a>
      )}
      <p role="status" className="text-center text-sm text-gray-600">Đang chờ xác nhận từ Zalopay...</p>
      <button
        type="button"
        onClick={onRestart}
        className="w-full rounded-xl bg-white px-4 py-2 text-sm font-semibold text-gray-700"
      >
        Làm lại
      </button>
    </div>
  );
}
