import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { branchApi } from "../../api/branchApi";
import { vendingMachineApi } from "../../api/vendingMachineApi";

export const MACHINE_STATUSES = {
  ONLINE: "Trực tuyến",
  OFFLINE: "Ngoại tuyến",
  MAINTENANCE: "Bảo trì",
  ERROR: "Lỗi",
  INACTIVE: "Ngừng hoạt động",
};

export const PAYMENT_METHODS = {
  INTERNAL_CARD: "Thẻ nội bộ",
  BANK_CARD: "Thẻ ngân hàng",
  QR: "Mã QR",
};

export { INPUT_CLASS, PRIMARY_BUTTON, SECONDARY_BUTTON } from "./styles";

const dateTime = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" });
export const currency = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });

export function formatDateTime(value) {
  return value ? dateTime.format(new Date(value)) : "Chưa đồng bộ";
}

export function useVendingBranches() {
  const [branches, setBranches] = useState([]);

  useEffect(() => {
    let cancelled = false;
    branchApi
      .getAll()
      .then((data) => {
        if (!Array.isArray(data)) throw new Error();
        if (!cancelled) setBranches(data);
      })
      .catch(() => {
        if (!cancelled) toast.error("Không thể tải danh sách canteen.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return branches;
}

export function makeShelf(index, previous, slotCount = previous?.slots.length ?? 4) {
  const label = String.fromCharCode(65 + index);
  return {
    label,
    slots: Array.from(
      { length: slotCount },
      (_, slotIndex) =>
        previous?.slots[slotIndex] ?? {
          code: label + String(slotIndex + 1).padStart(2, "0"),
          productId: null,
          productName: "",
          capacity: 10,
          quantity: 0,
          lowThreshold: vendingMachineApi.snapshot().settings.threshold,
          priceOverride: null,
          active: true,
        },
    ),
  };
}
