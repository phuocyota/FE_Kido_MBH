import { getQrOrigin } from "./traceUrl.js";
import { isLotReference } from "./traceInput.js";

export function buildLotTraceUrl({ origin = getQrOrigin(), lotId, serial }) {
  if (!isLotReference(lotId)) throw new Error("Thiếu ID hoặc mã lô hợp lệ để tạo QR.");
  const url = new URL("/qr", origin);
  url.searchParams.set("id", lotId);
  if (serial) url.searchParams.set("serial", String(serial));
  return url.href;
}

// Uppercase and dash-free keeps the QR in compact alphanumeric mode.
export function buildShortLotUrl({ origin = getQrOrigin(), lotId }) {
  return new URL(`/q/${lotId.replaceAll("-", "")}`, origin).href.toUpperCase();
}

export function readShortLotCode(code) {
  const match = /^([0-9a-f]{8})([0-9a-f]{4})([0-9a-f]{4})([0-9a-f]{4})([0-9a-f]{12})$/i.exec(code || "");
  return match ? match.slice(1).join("-").toLowerCase() : "";
}
