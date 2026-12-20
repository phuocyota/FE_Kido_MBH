import React, { useState } from "react";
import { INPUT_CLASS, SECONDARY_BUTTON, makeShelf } from "./vendingMachineUtils";

const SLOT_FIELDS = [
  { name: "capacity", label: "Sức chứa", min: 1 },
  { name: "quantity", label: "Tồn", min: 0 },
  { name: "lowThreshold", label: "Ngưỡng cảnh báo", min: 0 },
  { name: "priceOverride", label: "Giá bán riêng (₫)", min: 1 },
];

function CountSelect({ label, value, max, onChange }) {
  return (
    <label className="flex items-center gap-2 whitespace-nowrap text-sm font-medium">
      {label}
      <select
        className={`${INPUT_CLASS} !w-fit`}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      >
        {Array.from({ length: max }, (_, index) => (
          <option key={index + 1} value={index + 1}>
            {index + 1}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function ShelfEditor({ shelves, onChange, products, productsLoading }) {
  const [activeShelf, setActiveShelf] = useState(0);
  const shelfIndex = Math.min(activeShelf, shelves.length - 1);
  const shelf = shelves[shelfIndex];

  const resizeShelves = (count) => {
    setActiveShelf(Math.min(shelfIndex, count - 1));
    onChange(Array.from({ length: count }, (_, index) => shelves[index] ?? makeShelf(index)));
  };

  const replaceShelf = (index, shelf) => {
    onChange(shelves.map((item, itemIndex) => (itemIndex === index ? shelf : item)));
  };

  const updateSlot = (shelfIndex, code, patch) => {
    const shelf = shelves[shelfIndex];
    replaceShelf(shelfIndex, {
      ...shelf,
      slots: shelf.slots.map((slot) => (slot.code === code ? { ...slot, ...patch } : slot)),
    });
  };

  return (
    <div className="space-y-4">
      <CountSelect label="Số tầng" value={shelves.length} max={10} onChange={resizeShelves} />
      {productsLoading && (
        <p role="status" className="text-sm text-slate-500">
          Đang tải danh sách sản phẩm…
        </p>
      )}
      <div className="flex flex-wrap gap-2" aria-label="Chọn tầng để cấu hình">
        {shelves.map((item, index) => (
          <button
            type="button"
            key={item.label}
            aria-pressed={index === shelfIndex}
            className={`${SECONDARY_BUTTON} aria-pressed:border-blue-200 aria-pressed:bg-blue-50 aria-pressed:text-blue-700`}
            onClick={() => setActiveShelf(index)}
          >
            Tầng {item.label}
          </button>
        ))}
      </div>
      <section key={shelf.label} className="rounded-xl border border-slate-200">
        <div className="flex items-center justify-between gap-3 rounded-t-xl bg-slate-50 px-4 py-2">
          <h3 className="text-sm font-semibold text-slate-900">Tầng {shelf.label}</h3>
          <CountSelect
            label={`Số ô tầng ${shelf.label}`}
            value={shelf.slots.length}
            max={12}
            onChange={(count) => replaceShelf(shelfIndex, makeShelf(shelfIndex, shelf, count))}
          />
        </div>
        <div className="overflow-x-auto">
          <table className="erp-data-table min-w-[760px] text-left">
            <thead>
              <tr>
                <th scope="col">Ô</th>
                <th scope="col" className="w-[30%]">
                  Sản phẩm
                </th>
                {SLOT_FIELDS.map(({ name, label }) => (
                  <th scope="col" key={name}>
                    {label}
                  </th>
                ))}
                <th scope="col" className="whitespace-nowrap">
                  Cho phép bán
                </th>
              </tr>
            </thead>
            <tbody>
              {shelf.slots.map((slot) => {
                const missingProduct =
                  slot.productId && !products.some((product) => String(product.id) === String(slot.productId));
                return (
                  <tr key={slot.code} className="border-t border-slate-100">
                    <th scope="row" className="px-3 py-2 font-semibold">
                      {slot.code}
                    </th>
                    <td className="px-2 py-2">
                      <select
                        disabled={slot.quantity > 0}
                        aria-label={`Sản phẩm ô ${slot.code}`}
                        className={INPUT_CLASS}
                        value={slot.productId ?? ""}
                        onChange={(event) => {
                          const product = products.find((item) => String(item.id) === event.target.value);
                          updateSlot(shelfIndex, slot.code, {
                            productId: product?.id ?? null,
                            productName: product?.name ?? "",
                          });
                        }}
                      >
                        <option value="">Chưa gán</option>
                        {missingProduct && (
                          <option value={slot.productId}>{slot.productName || "Sản phẩm đã gán"}</option>
                        )}
                        {products.map((product) => (
                          <option key={product.id} value={product.id}>
                            {product.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    {SLOT_FIELDS.map(({ name, label, min }) => (
                      <td key={name} className="px-2 py-2">
                        <input
                          aria-label={`${label} ô ${slot.code}`}
                          disabled={name === "quantity"}
                          type="number"
                          min={name === "capacity" ? Math.max(1, slot.quantity) : min}
                          max={name === "quantity" ? slot.capacity : undefined}
                          step="1"
                          className={INPUT_CLASS}
                          value={slot[name] ?? ""}
                          onChange={(event) => updateSlot(shelfIndex, slot.code, { [name]: event.target.value })}
                        />
                      </td>
                    ))}
                    <td className="px-3 py-2 text-center">
                      <input
                        type="checkbox"
                        aria-label={`Cho phép bán ô ${slot.code}`}
                        className="size-4 accent-blue-600"
                        checked={slot.active}
                        onChange={(event) => updateSlot(shelfIndex, slot.code, { active: event.target.checked })}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
