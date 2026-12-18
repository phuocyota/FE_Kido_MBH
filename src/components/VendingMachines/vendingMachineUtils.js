import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { branchApi } from "../../api/branchApi";
import { productApi } from "../../api/productApi";

export const MACHINE_PATH = "/vending-machines";
export const MACHINE_STATUSES = {
  ONLINE: "Trực tuyến",
  OFFLINE: "Ngoại tuyến",
  MAINTENANCE: "Bảo trì",
  ERROR: "Lỗi",
  INACTIVE: "Ngừng hoạt động",
};

export const PAYMENT_METHODS = {
  INTERNAL_CARD: "Thẻ/ví học sinh",
  BANK_QR: "QR ngân hàng",
  CASH: "Tiền mặt",
};

export const INPUT_CLASS = "min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100";
export const PRIMARY_BUTTON = "inline-flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50";
export const SECONDARY_BUTTON = "inline-flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

const dateTime = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" });
export const currency = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });

export function formatDateTime(value) {
  return value ? dateTime.format(new Date(value)) : "Chưa đồng bộ";
}

export function useVendingBranches() {
  const [branches, setBranches] = useState([]);

  useEffect(() => {
    let cancelled = false;
    branchApi.getAll().then((data) => {
      if (!Array.isArray(data)) throw new Error();
      if (!cancelled) setBranches(data);
    }).catch(() => {
      if (!cancelled) toast.error("Không thể tải danh sách canteen.");
    });
    return () => { cancelled = true; };
  }, []);

  return branches;
}

export async function loadVendingProducts() {
  const products = [];
  const size = 100;
  for (let page = 1; ; page += 1) {
    const items = await productApi.getAll({ page, size });
    if (!Array.isArray(items)) throw new Error("Dữ liệu sản phẩm không hợp lệ.");
    products.push(...items);
    if (items.length === 0 || (items.total !== undefined
      ? products.length >= Number(items.total)
      : items.length < size)) return products;
  }
}

export function makeShelf(index, previous, slotCount = previous?.slots.length ?? 1) {
  const label = String.fromCharCode(65 + index);
  return {
    label,
    slots: Array.from({ length: slotCount }, (_, slotIndex) => previous?.slots[slotIndex] ?? {
      code: label + (slotIndex + 1),
      productId: null,
      productName: "",
      capacity: 10,
      quantity: 0,
      lowThreshold: 2,
      priceOverride: null,
      active: true,
    }),
  };
}
