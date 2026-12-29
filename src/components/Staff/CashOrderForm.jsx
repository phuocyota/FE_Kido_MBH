import React, { useEffect, useRef, useState } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Navigate } from "react-router-dom";
import { createCashOrder } from "../../api/orders";
import { getCashierProducts } from "../../api/products";
import { getTokenPayload } from "../../api/session";
import ProductScanner from "./ProductScanner";

const money = value => `${value.toLocaleString("vi-VN")}đ`;
const field = "min-h-11 min-w-0 rounded-xl border border-slate-300 px-3";

function ProductGrid({ products, onAdd }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const categories = [...new Set(products.map(p => p.category))];
  const term = search.trim().toLowerCase();
  const matches = products.filter(p => (!category || p.category === category) && p.name.toLowerCase().includes(term));

  return (
    <>
      <div className="flex gap-2">
        <input className={`${field} flex-1`} type="search" placeholder="Tìm tên món" aria-label="Tìm tên món" value={search} onChange={e => setSearch(e.target.value)} />
        <select className={`${field} max-w-[48%]`} aria-label="Danh mục" value={category} onChange={e => setCategory(e.target.value)}>
          <option value="">Tất cả danh mục</option>
          {categories.map(name => <option key={name}>{name}</option>)}
        </select>
      </div>
      <div className="grid max-h-[38dvh] grid-cols-2 gap-2 overflow-y-auto md:grid-cols-3 lg:max-h-[55dvh]">
        {matches.map(product => (
          <button key={product.id} onClick={() => onAdd(product)} className="rounded-xl border border-slate-200 p-3 text-left font-semibold hover:border-blue-500 active:bg-blue-50">
            {product.image && <img loading="lazy" src={product.image} alt="" className="mb-2 h-20 w-full rounded-lg object-cover" />}
            {product.name}
            <span className="block text-blue-700">{money(product.price)}</span>
          </button>
        ))}
        {!matches.length && <p className="col-span-full text-slate-600">Không có món phù hợp</p>}
      </div>
    </>
  );
}

export default function CashOrderForm({ active, onCreated }) {
  const [products, setProducts] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [cart, setCart] = useState([]);
  const [cash, setCash] = useState("");
  const [pending, setPending] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const submitting = useRef(false);
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const amount = Number(cash);
  const canSubmit = cart.length > 0 && cash !== "" && Number.isSafeInteger(amount) && amount >= total && !pending && !saving;
  const cashierId = getTokenPayload()?.userId;

  useEffect(() => {
    const controller = new AbortController();
    getCashierProducts(controller.signal).then(setProducts).catch(error => {
      if (!controller.signal.aborted) setLoadError(error.message);
    });
    return () => controller.abort();
  }, [attempt]);

  function add(product) {
    setCart(prev => prev.some(item => item.id === product.id)
      ? prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item)
      : [...prev, { ...product, quantity: 1, note: "" }]);
  }

  function update(id, changes) {
    setCart(prev => prev.map(item => item.id === id ? { ...item, ...changes } : item)
      .filter(item => item.quantity > 0));
  }

  async function submit() {
    if (submitting.current || !canSubmit) return;
    submitting.current = true;
    setSaving(true);
    setError("");
    try {
      const items = cart.map(({ id, quantity, note }) => ({ productId: id, quantity, note: note.trim() || undefined }));
      const order = await createCashOrder(cashierId, items, amount);
      onCreated({ ...order, changeAmount: order.changeAmount ?? amount - total });
    } catch (failure) {
      setError(failure.status >= 500 || (!failure.status && !failure.response)
        ? "Mất kết nối. Hãy kiểm tra danh sách đơn hàng trước khi thử lại để tránh tạo đơn trùng."
        : failure.message);
      submitting.current = false;
      setSaving(false);
    }
  }

  if (!cashierId) return <Navigate to="/cashier/login" replace />;
  if (!active) return null;

  return (
    <fieldset disabled={saving} className="mx-auto grid min-w-0 max-w-6xl items-start gap-3 [overflow-wrap:anywhere] lg:grid-cols-[1fr_24rem]">
      <section className="min-w-0 space-y-3 rounded-2xl bg-white p-4 shadow-sm">
        {loadError ? <p role="alert" className="text-red-700">Không tải được món. {loadError}
          <button className="ml-2 min-h-11 font-semibold text-blue-700" onClick={() => {
            setLoadError("");
            setAttempt(value => value + 1);
          }}>Thử lại</button>
        </p> :
          !products ? <p>Đang tải món…</p> : (
            <>
              {!saving && <ProductScanner products={products} onAdd={add} onPending={setPending} />}
              {!!pending && <p role="status">Đang kiểm tra {pending} mã…</p>}
              <ProductGrid products={products} onAdd={add} />
            </>
          )}
      </section>
      <section className="min-w-0 space-y-3 rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="text-lg font-bold">Giỏ hàng</h2>
        {!cart.length && <p className="text-slate-600">Chưa có món</p>}
        {cart.map(item => (
          <div key={item.id} className="border-b border-slate-200 pb-3">
            <div className="flex justify-between gap-2 font-semibold">
              <span>{item.name}</span><span>{money(item.price * item.quantity)}</span>
            </div>
            <div className="my-1 flex items-center gap-2">
              <button aria-label={`Giảm ${item.name}`} className="rounded-xl bg-slate-100 p-3" onClick={() => update(item.id, { quantity: item.quantity - 1 })}><Minus size={20} /></button>
              <strong className="min-w-6 text-center">{item.quantity}</strong>
              <button aria-label={`Tăng ${item.name}`} className="rounded-xl bg-slate-100 p-3" onClick={() => add(item)}><Plus size={20} /></button>
              <button aria-label={`Xóa ${item.name}`} className="ml-auto p-3 text-red-700" onClick={() => update(item.id, { quantity: 0 })}><Trash2 size={20} /></button>
            </div>
            <input aria-label={`Ghi chú ${item.name}`} placeholder="Ghi chú món" className={`${field} w-full`} value={item.note} onChange={e => update(item.id, { note: e.target.value })} />
          </div>
        ))}
        <div className="flex justify-between text-lg font-bold text-blue-800">Tổng tiền <span>{money(total)}</span></div>
        <label className="block" htmlFor="cash">Tiền mặt khách đưa (đ)</label>
        <div className="flex gap-2">
          <input id="cash" inputMode="numeric" className={`${field} flex-1`} value={cash} onChange={e => {
            if (/^\d{0,15}$/.test(e.target.value)) setCash(e.target.value);
          }} />
          <button className="rounded-xl bg-blue-50 px-3 text-sm font-semibold text-blue-800" onClick={() => setCash(String(total))}>Đúng số tiền</button>
        </div>
        {amount < total ? <p className="text-amber-800">Còn thiếu {money(total - amount)}</p> :
          <p className="font-semibold text-emerald-700">Tiền thối lại {money(amount - total)}</p>}
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <button className="min-h-12 w-full rounded-xl bg-blue-700 font-bold text-white disabled:bg-slate-400" disabled={!canSubmit} onClick={submit}>
          {saving ? "Đang tạo đơn…" : "Xác nhận tạo đơn"}
        </button>
      </section>
    </fieldset>
  );
}
