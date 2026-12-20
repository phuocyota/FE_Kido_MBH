export const networkFields = [
  ["mode", "Cấp địa chỉ IP", { DHCP: "Tự động (DHCP)", STATIC: "IP tĩnh" }],
  ["ip", "Địa chỉ IPv4", "text", { optional: true }],
  ["server", "Địa chỉ máy chủ", "url", { optional: true, pattern: "https?://.+" }],
];
export const clockFields = [
  [
    "zone",
    "Múi giờ",
    { "Asia/Ho_Chi_Minh": "Việt Nam (UTC+07:00)", UTC: "UTC", "Asia/Tokyo": "Tokyo (UTC+09:00)" },
  ],
  ["offset", "Điều chỉnh đồng hồ (phút)", "number", { min: -1440, max: 1440 }],
];
export const paymentFields = [
  ["terminal", "Mã terminal mô phỏng", "text", { optional: true }],
  ["reader", "Đầu đọc thẻ", { OK: "Sẵn sàng", ERROR: "Lỗi mô phỏng" }],
];
export function validateNetwork(x) {
  if (x.mode === "STATIC" && (!/^\d{1,3}(\.\d{1,3}){3}$/.test(x.ip) || x.ip.split(".").some((v) => +v > 255)))
    throw new Error("Nhập địa chỉ IPv4 hợp lệ.");
}
export async function pinHash(pin, salt) {
  const bytes = new TextEncoder().encode(salt + pin);
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))).join("-");
}
export async function newPin(pin, repeat) {
  if (!/^\d{8}$/.test(pin) || pin === "00000000") throw new Error("Nhập 8 chữ số khác mật khẩu mặc định.");
  if (pin !== repeat) throw new Error("Mật khẩu xác nhận chưa khớp.");
  const salt = crypto.randomUUID();
  return { salt, pinHash: await pinHash(pin, salt) };
}
