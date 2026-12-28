import React from "react";
import logo from "../../assets/kido.webp";

// Màn hình TV không cuộn được nên chỉ hiện số đơn vừa một màn hình
const MAX_ORDERS = 12;
const MAX_ITEMS = 3;

const doneTime = (order) => new Date(order.updatedAt || order.createdAt).getTime();

export default function PickupBoard({ orders, error }) {
  const sorted = [...orders].sort((a, b) => doneTime(b) - doneTime(a));
  const hiddenCount = sorted.length - MAX_ORDERS;

  return (
    <div className="flex h-dvh flex-col bg-blue-50 text-slate-900">
      <header className="safe-header pickup-header flex shrink-0 items-center gap-5 bg-blue-700 text-white">
        <img src={logo} alt="Kido" className="h-16 w-16 rounded-xl object-cover" />
        <h1 className="text-3xl font-bold xl:text-5xl">Mời các em đến lấy món</h1>
        {error && (
          <p role="alert" className="ml-auto rounded-xl bg-red-600 px-4 py-2 text-lg font-semibold">
            {error}
          </p>
        )}
      </header>

      {sorted.length === 0 ? (
        <p className="safe-pickup-empty m-auto text-center text-3xl font-semibold text-slate-600 xl:text-5xl">
          Chưa có món nào xong, các em chờ chút nhé
        </p>
      ) : (
        <ul className="safe-body pickup-grid grid min-h-0 flex-1 grid-cols-2 grid-rows-6 gap-4 p-4 lg:grid-cols-4 lg:grid-rows-3">
          {sorted.slice(0, MAX_ORDERS).map((order, index) => (
            <li
              key={order.orderKey}
              className={`flex min-h-0 flex-col overflow-hidden rounded-2xl p-3 shadow-md 2xl:p-4 ${
                index === 0 ? "bg-amber-300" : "bg-white"
              }`}
            >
              <p className="truncate text-5xl font-bold leading-none text-blue-800 2xl:text-8xl">
                #{order.id}
              </p>
              <ul className="mt-2 text-lg font-semibold leading-snug 2xl:text-3xl">
                {order.items.slice(0, MAX_ITEMS).map((item) => (
                  <li key={item.id} className="truncate">
                    {item.qty}× {item.name}
                  </li>
                ))}
                {order.items.length > MAX_ITEMS && (
                  <li>và {order.items.length - MAX_ITEMS} món khác</li>
                )}
              </ul>
            </li>
          ))}
        </ul>
      )}

      {hiddenCount > 0 && (
        <p className="safe-body shrink-0 pb-4 text-center text-2xl font-semibold text-slate-700">
          Còn {hiddenCount} đơn khác đang chờ lấy
        </p>
      )}
    </div>
  );
}
