import { fetch } from "./client";
import { API } from "./endpoint";

// Dùng fetch có Bearer để lỗi đăng ký nền không chuyển trang về đăng nhập.
const post = async (path, body) => {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const res = await response.json();
  if (!response.ok || res.success === false) {
    throw new Error(res.message || "Không đăng ký được đơn COD với Zalo");
  }
  return res.data;
};

const createZaloOrder = async (params, requestId) => {
  let timer;
  let onMessage;
  try {
    return await new Promise((resolve, reject) => {
      onMessage = ({ source, data }) => {
        if (
          source !== window.parent ||
          data?.type !== "KIDO_ZALO_COD_RESULT" ||
          data.requestId !== requestId
        ) return;

        if (data.error || !data.zaloOrderId) {
          reject(new Error(data.error || "Thiếu mã đơn Zalo"));
          return;
        }
        resolve(data.zaloOrderId);
      };

      window.addEventListener("message", onMessage);
      timer = setTimeout(() => reject(new Error("Zalo COD timeout")), 30000);
      window.parent.postMessage({ type: "KIDO_ZALO_COD_CREATE", requestId, params }, "*");
    });
  } finally {
    clearTimeout(timer);
    window.removeEventListener("message", onMessage);
  }
};

export const registerZaloCodOrder = async (orderId) => {
  if (window.parent === window) return;

  const params = await post(API.ZALO_CHECKOUT.COD_PARAMS(orderId));
  const zaloOrderId = await createZaloOrder(params, orderId);
  return post(API.ZALO_CHECKOUT.LINK(orderId), { zaloOrderId });
};
