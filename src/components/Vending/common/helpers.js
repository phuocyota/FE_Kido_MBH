import { useState, useSyncExternalStore } from "react";
import toast from "react-hot-toast";
import { vendingMachineApi as api } from "../../../api/vendingMachineApi";
import { day, slots, sum } from "../../../api/vending/domain";
import { currency, PAYMENT_METHODS } from "../vendingMachineUtils";
export { api, PAYMENT_METHODS };
export { byId, day, fill, slots, slotState, sum, today } from "../../../api/vending/domain";
export { formatDateTime as date } from "../vendingMachineUtils";
export const money = (n) => currency.format(n);
export const useDb = () => useSyncExternalStore(api.subscribe, api.snapshot, api.snapshot);
export const options = (items, label = (x) => x.name) => Object.fromEntries(items.map((x) => [x.id, label(x)]));
export const machineOptions = (db) => options(db.machines, (m) => m.code + " · " + m.location);
export const locations = (db) => Object.fromEntries(db.machines.map((m) => [m.location, m.location]));
export const activeOptions = { true: "Hoạt động", false: "Ngừng hoạt động" };
export const topMethods = { CASH: "Tiền mặt", TRANSFER: "Chuyển khoản" };
export const movementTypes = {
  IMPORT: "Nhập kho",
  RESTOCK: "Tiếp hàng",
  RETURN: "Thu hồi",
  ADJUST: "Điều chỉnh",
  WASTE: "Hủy hàng",
  SALE: "Bán hàng",
};
export const status = {
  ACTIVE: "Hoạt động",
  LOCKED: "Đã khóa",
  REPLACED: "Đã thay thế",
  SUCCESS: "Thành công",
  FAILED: "Thất bại",
  REFUNDED: "Đã hoàn tiền",
  PAID: "Đã thanh toán",
  NOT_ATTEMPTED: "Chưa xuất hàng",
  OPEN: "Chưa xử lý",
  ACKNOWLEDGED: "Đã đọc",
  RESOLVED: "Đã xử lý",
  DONE: "Hoàn tất",
  IN_PROGRESS: "Đang xử lý",
  available: "Còn hàng",
  low: "Sắp hết",
  empty: "Hết hàng",
  inactive: "Ngừng bán",
  unassigned: "Chưa gán",
  HIGH: "Cao",
  MEDIUM: "Vừa",
  LOW: "Thấp",
  ERROR: "Lỗi",
  WARNING: "Cảnh báo",
  ...activeOptions,
};
export function useFilters(initial = {}) {
  const [values, set] = useState(initial);
  function matches(row, terms = []) {
    return Object.entries(values).every(([key, v]) => {
      if (!v) return true;
      if (key === "q") return terms.join(" ").toLocaleLowerCase("vi").includes(v.trim().toLocaleLowerCase("vi"));
      if (key === "from") return day(row.createdAt) >= v;
      if (key === "to") return day(row.createdAt) <= v;
      return String(row[key]) === v;
    });
  }
  return { values, set, matches };
}
export const range = [
  ["from", "Từ ngày", "date"],
  ["to", "Đến ngày", "date"],
];
export const inventory = (db, machineId) => {
  const counts = new Map();
  for (const m of db.machines.filter((m) => !machineId || m.id === machineId))
    for (const s of slots(m)) counts.set(s.productId, (counts.get(s.productId) || 0) + s.quantity);
  return db.products.map((p) => ({ ...p, inMachines: counts.get(p.id) || 0 }));
};
export const revenue = (orders) =>
  sum(
    orders.filter((o) => o.status === "SUCCESS" && o.dispenseStatus === "SUCCESS"),
    "total",
  );
export async function run(action, done, onError) {
  try {
    const result = await action();
    toast.success("Đã lưu thay đổi");
    done?.(result);
  } catch (e) {
    if (onError) onError(e.message);
    else toast.error(e.message);
  }
}
export function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function csv(name, rows) {
  const quote = (v) => {
    const str = String(v ?? "");
    return '"' + (typeof v === "string" && /^\s*[=+@-]/.test(str) ? "'" : "") + str.replaceAll('"', '""') + '"';
  };
  download(
    name + ".csv",
    "\uFEFF" + rows.map((r) => r.map(quote).join(",")).join("\r\n"),
    "text/csv;charset=utf-8",
  );
}
