import React from "react";
import { currency } from "./vendingMachineUtils";

export function MockBadge() {
  return (
    <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
      Dữ liệu mô phỏng
    </span>
  );
}

export function ShelfGrid({ shelves }) {
  return (
    <div className="space-y-4">
      {shelves.map((shelf) => (
        <div key={shelf.label}>
          <h3 className="mb-2 text-sm font-semibold text-slate-700">Tầng {shelf.label}</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
            {shelf.slots.map((slot) => {
              const empty = Number(slot.quantity) === 0;
              const low = Number(slot.quantity) <= Number(slot.lowThreshold);
              let tone = "border-slate-200 bg-slate-50";
              let state = "";
              if (!slot.active) state = "Tắt bán";
              else if (slot.productId && empty) {
                tone = "border-rose-200 bg-rose-50";
                state = "Hết hàng";
              } else if (slot.productId && low) {
                tone = "border-amber-200 bg-amber-50";
                state = "Tồn thấp";
              }
              return (
                <div key={slot.code} className={`min-w-0 rounded-lg border p-3 text-xs ${tone}`}>
                  <div className="flex flex-wrap items-center justify-between gap-1 text-slate-600">
                    <span className="font-bold text-slate-900">{slot.code}</span>
                    <span>
                      {slot.quantity}/{slot.capacity}
                    </span>
                  </div>
                  <p className="mt-1 break-words font-medium text-slate-700">{slot.productName || "Chưa gán"}</p>
                  {slot.priceOverride != null && slot.priceOverride !== "" && (
                    <p className="mt-1 text-slate-600">Giá riêng {currency.format(slot.priceOverride)}</p>
                  )}
                  {state && <p className="mt-1 font-medium text-slate-600">{state}</p>}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
