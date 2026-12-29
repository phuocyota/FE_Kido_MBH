import React, { useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Plus, RefreshCw } from "lucide-react";
import { Link, Navigate } from "react-router-dom";
import { getBranchOrders } from "../../api/orders";
import { getAccessToken } from "../../api/session";
import { ORDER_STATUS_BE } from "../../constants/orderStatus";
import useOrderSocket from "../../hooks/useOrderSocket";
import CashOrderForm from "../../components/Staff/CashOrderForm";
import "./CashierOrders.css";

const statuses = {
  PENDING_PAYMENT: "Chờ thanh toán", PENDING: "Chờ xử lý", PREPARING: "Đang chế biến",
  READY_TO_PICKUP: "Chờ lấy món", DONE: "Hoàn thành", CANCELLED: "Đã hủy",
  REFUNDED: "Đã hoàn tiền", DRAFT: "Bản nháp", WAITING: "Đang chờ",
  READY: "Sẵn sàng", RECEIVED: "Đã nhận", COMPLETED: "Đã hoàn tất",
};
const statusNames = Object.fromEntries(Object.entries(ORDER_STATUS_BE).map(([name, code]) => [code, name]));
const methods = {
  CASH: "Tiền mặt", WALLET: "Ví", CARD: "Thẻ", BANK_TRANSFER: "Chuyển khoản",
  MOMO: "MoMo", QR: "QR", AUTO_DEBIT: "Trích nợ tự động",
};
const payments = {
  PAID: "Đã thanh toán", UNPAID: "Chưa thanh toán", PARTIAL: "Thanh toán một phần", REFUNDED: "Đã hoàn tiền",
};

function OrderRow({ order }) {
  const status = statusNames[order.status] ?? order.status;
  return (
    <details className="rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 [overflow-wrap:anywhere]">
      <summary className="cursor-pointer list-none p-4 hover:bg-blue-50 rounded-2xl">
        <div className="flex items-center gap-3">
          <strong className="text-lg text-blue-700">#{order.id}</strong>
          <span className="flex-1 truncate">{order.studentName || "Khách lẻ"}</span>
          <strong>{order.total.toLocaleString("vi-VN")}đ</strong>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
          <span>{new Date(order.createdAt).toLocaleString("vi-VN")}</span>
          <span className="rounded-lg bg-blue-50 px-2 py-1 font-semibold text-blue-800">{statuses[status] ?? status}</span>
        </div>
      </summary>
      <div className="space-y-2 border-t border-slate-200 p-4">
        {order.items.map(item => (
          <div key={item.id}>
            <div className="flex justify-between gap-3">
              <span>{item.qty} × {item.name}</span>
              <span>{(item.price * item.qty).toLocaleString("vi-VN")}đ</span>
            </div>
            {item.note && <p className="text-sm text-amber-800">{item.note}</p>}
          </div>
        ))}
        {order.note && <p>Ghi chú: {order.note}</p>}
        <p className="font-semibold">{methods[order.paymentMethod] ?? order.paymentMethod ?? "Chưa chọn phương thức"} · {payments[order.paymentStatus] ?? order.paymentStatus ?? "Chưa rõ"}</p>
      </div>
    </details>
  );
}

export default function CashierOrders() {
  const [query, setQuery] = useState({ page: 1, status: "" });
  const [result, setResult] = useState(null);
  const [view, setView] = useState("list");
  const [receipt, setReceipt] = useState(null);
  const creating = view === "create";
  const page = useRef(null);
  const refresh = () => setQuery(prev => ({ ...prev }));
  useOrderSocket({ onChange: refresh, onReconnect: refresh });

  // Android Chrome can resize only the visual viewport when the keyboard opens.
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!creating || !viewport) return;
    const root = page.current;
    const resize = () => root.style.setProperty("--visible-height", `${viewport.height}px`);
    resize();
    viewport.addEventListener("resize", resize);
    return () => viewport.removeEventListener("resize", resize);
  }, [creating]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    getBranchOrders(query, signal).then(data => {
      if (signal.aborted) return;
      if (data.page > data.pages) setQuery({ ...query, page: data.pages });
      else setResult({ ...data, query });
    }).catch(error => {
      if (!signal.aborted) setResult({ error: error.message, query });
    });
    return () => controller.abort();
  }, [query]);

  if (!getAccessToken()) return <Navigate to="/cashier/login" replace />;
  // Giữ chi tiết đang mở khi socket làm mới cùng một trang.
  const loading = result?.query.page !== query.page || result.query.status !== query.status;
  const showList = () => {
    setView("draft");
    setQuery({ page: 1, status: "" });
  };

  return (
    <div ref={page} className={`cashier min-h-dvh bg-slate-100 text-slate-900 ${creating ? "cashier-create" : ""}`}>
      <header className="safe-header bg-blue-700 text-white">
        <div className="mx-auto flex max-w-6xl items-center gap-2 p-3">
          <Link to="/kitchen" aria-label="Về bếp" className="flex h-11 min-w-11 items-center justify-center gap-2 rounded-xl bg-white/15 md:px-3">
            <ArrowLeft size={20} /><span className="hidden md:inline">Về bếp</span>
          </Link>
          <h1 className="flex-1 font-bold md:text-xl">{creating ? "Tạo đơn" : "Đơn hàng chi nhánh"}</h1>
          <button className="flex min-h-11 items-center gap-1 rounded-xl bg-white px-3 text-sm font-semibold text-blue-700"
            onClick={() => {
              if (creating) showList();
              else { setReceipt(null); setView("create"); }
            }}>
            {creating ? "Danh sách" : view === "draft" ? "Tiếp tục tạo đơn" : <><Plus size={18} /> Tạo đơn</>}
          </button>
        </div>
      </header>
      <main className="safe-body p-3">
        {view !== "list" && (
          <CashOrderForm active={creating} onCreated={order => {
            setReceipt(order);
            setView("list");
            setQuery({ page: 1, status: "" });
          }} />
        )}
        {!creating && (
          <section className="cashier-list mx-auto max-w-3xl space-y-3">
            {receipt && (
              <p role="status" className="rounded-xl bg-emerald-100 p-4 font-bold text-emerald-900">
                Đã tạo đơn #{receipt.orderNumber ?? receipt.id} · Tiền thối lại {Number(receipt.changeAmount).toLocaleString("vi-VN")}đ
              </p>
            )}
            <div className="flex gap-2">
              <select aria-label="Trạng thái đơn" className="min-w-0 flex-1 rounded-xl bg-white px-3" value={query.status}
                onChange={e => setQuery({ page: 1, status: e.target.value })}>
                <option value="">Tất cả trạng thái</option>
                {Object.entries(statuses).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
              <button className="flex h-11 items-center gap-2 rounded-xl bg-white px-3 font-semibold text-blue-700" onClick={refresh}>
                <RefreshCw size={17} /> Làm mới
              </button>
            </div>
            {loading ? <p role="status">Đang tải đơn hàng…</p> :
              result.error ? <p role="alert" className="text-red-700">Không tải được đơn hàng. {result.error}</p> :
              !result.orders.length ? <p className="py-10 text-center">Chưa có đơn hàng</p> : (
                <>
                  <div className="cashier-orders space-y-3">
                    {result.orders.map(order => <OrderRow key={order.orderKey} order={order} />)}
                  </div>
                  <nav className="flex items-center justify-between text-sm">
                    <button aria-label="Trang trước" disabled={result.page <= 1} onClick={() => setQuery({ ...query, page: result.page - 1 })} className="rounded-xl bg-white p-3 disabled:opacity-40"><ChevronLeft size={20} /></button>
                    Trang {result.page}/{result.pages} · {result.total} đơn
                    <button aria-label="Trang sau" disabled={result.page >= result.pages} onClick={() => setQuery({ ...query, page: result.page + 1 })} className="rounded-xl bg-white p-3 disabled:opacity-40"><ChevronRight size={20} /></button>
                  </nav>
                </>
              )}
          </section>
        )}
      </main>
    </div>
  );
}
