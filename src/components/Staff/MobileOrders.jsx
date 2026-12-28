import React, { useState } from "react";
import { Clock3 } from "lucide-react";
import OrderCountdown from "./OrderCountdown";

const tabs = {
  cash: {
    label: "Thu tiền", action: "Thu tiền", empty: "Không có đơn cần thu tiền",
    color: "text-orange-800", active: "bg-orange-50 border-orange-600",
    badge: "bg-orange-100", button: "bg-orange-700",
  },
  pending: {
    label: "Chờ làm", action: "Hoàn thành món", empty: "Không có đơn chờ làm",
    color: "text-blue-800", active: "bg-blue-50 border-blue-600",
    badge: "bg-blue-100", button: "bg-blue-600",
  },
  done: {
    label: "Chờ lấy", action: "Giao món", empty: "Không có đơn chờ lấy",
    color: "text-emerald-800", active: "bg-emerald-50 border-emerald-600",
    badge: "bg-emerald-100", button: "bg-emerald-700",
  },
};

function MobileOrder({ order, onSelect, onAction }) {
  const tab = tabs[order.status];
  return (
    <article className="rounded-2xl bg-white p-3 text-sm text-slate-700 shadow-sm ring-1 ring-slate-200">
      <button className="block w-full text-left [overflow-wrap:anywhere]" onClick={() => onSelect(order)}>
        <span className="flex items-center gap-2">
          <strong className={`text-xl ${tab.color}`}>#{order.id}</strong>
          <span className="flex-1 truncate font-semibold">{order.studentName || "Không tên"}</span>
          <strong className="text-base text-slate-950">{order.total.toLocaleString("vi-VN")}đ</strong>
        </span>
        <span className="mt-1 line-clamp-2">
          {order.items.map(item => `${item.qty}×\u00a0${item.name}`).join(", ")}
        </span>
        {order.items.map(item => item.note && (
          <span key={item.id} className="mt-1.5 block rounded-lg bg-amber-50 px-2 py-1 text-amber-900">
            <span className="inline-block max-w-[45%] truncate align-bottom">{item.name}</span>: <strong>{item.note}</strong>
          </span>
        ))}
        <span className="mt-2 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1">
            <Clock3 size={15} className="shrink-0" aria-hidden /> {order.pickupType || "Tại quầy"}
          </span>
          {order.status === "pending" && <OrderCountdown compact createdAt={order.createdAt} />}
        </span>
      </button>
      <button
        className={`mt-2 min-h-11 w-full rounded-xl text-base font-semibold text-white active:brightness-90 ${tab.button}`}
        onClick={() => onAction(order)}
      >
        {tab.action}
      </button>
    </article>
  );
}

export default function MobileOrders({ groups, onSelect, onDone, onPickup }) {
  const [status, setStatus] = useState("cash");
  const actions = { cash: onSelect, pending: onDone, done: onPickup };
  return (
    <section className="mobile-orders flex min-h-0 flex-1 flex-col bg-slate-100">
      <nav aria-label="Trạng thái đơn" className="grid shrink-0 grid-cols-3 bg-white text-sm font-semibold shadow-sm">
        {Object.entries(tabs).map(([key, tab]) => (
          <button
            key={key}
            aria-pressed={key === status}
            className={`flex min-h-13 items-center justify-center gap-1.5 border-b-[3px] ${tab.color} ${key === status ? tab.active : "border-transparent"}`}
            onClick={() => setStatus(key)}
          >
            {tab.label}
            <span className={`min-w-6 rounded-full px-1 py-0.5 tabular-nums ${tab.badge}`}>{groups[key].length}</span>
          </button>
        ))}
      </nav>
      <div key={status} className="flex-1 space-y-3 overflow-y-auto overscroll-contain p-3">
        {groups[status].map(order => (
          <MobileOrder key={order.orderKey} order={order} onSelect={onSelect} onAction={actions[status]} />
        ))}
        {!groups[status].length && <p className="mt-16 text-center text-slate-600">{tabs[status].empty}</p>}
      </div>
    </section>
  );
}
