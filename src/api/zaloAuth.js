import { fetch } from "./client";
import { API } from "./endpoint";

let sequence = 0;

export async function requestZaloToken(signal) {
  if (window.parent === window) throw new Error("Không ở trong Zalo");

  const requestId = `${Date.now()}-${++sequence}`;
  let timer;
  let onMessage;
  let onAbort;
  try {
    return await new Promise((resolve, reject) => {
      onMessage = ({ source, data }) => {
        if (
          source !== window.parent ||
          data?.type !== "KIDO_ZALO_TOKEN_RESULT" ||
          data.requestId !== requestId
        ) return;

        if (data.error || typeof data.accessToken !== "string" || !data.accessToken) {
          reject(new Error("Không lấy được phiên Zalo"));
          return;
        }
        resolve(data.accessToken);
      };

      onAbort = () => reject(new Error("Hết thời gian chờ Zalo"));
      if (signal?.aborted) return onAbort();
      signal?.addEventListener("abort", onAbort);
      window.addEventListener("message", onMessage);
      timer = setTimeout(onAbort, 10000);
      window.parent.postMessage({ type: "KIDO_ZALO_TOKEN_REQUEST", requestId }, "*");
    });
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
    window.removeEventListener("message", onMessage);
  }
}

async function post(url, body, signal) {
  const accessToken = await requestZaloToken(signal);
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ accessToken, portal: "cashier", ...body }),
    signal,
  }, null);
  const result = await response.json();
  if (!response.ok || !result?.success) throw new Error("Yêu cầu Zalo thất bại");
  return result.data;
}

export const getZaloAccounts = (signal) => post(API.AUTH.ZALO_ACCOUNTS, {}, signal);
export const loginZalo = (userId) => post(API.AUTH.ZALO_LOGIN, { userId });
export const linkZalo = (username, password, signal) =>
  post(API.AUTH.ZALO_LINK, { username, password }, signal);
export const unlinkZalo = (userId) => post(API.AUTH.ZALO_UNLINK, { userId });
