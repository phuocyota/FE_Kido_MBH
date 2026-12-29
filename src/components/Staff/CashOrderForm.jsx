import React, { useEffect, useRef, useState } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Navigate } from "react-router-dom";
import { createCashOrder } from "../../api/orders";
import { getCashierProducts } from "../../api/products";
import { getTokenPayload } from "../../api/session";
import ProductScanner from "./ProductScanner";

const money = value => `${value.toLocaleString("vi-VN")}đ`;
const field = "min-h-11 min-w-0 rounded-xl border border-slate-300 px-3";

function QuantityInput({ item, onChange }) {
  const burst = useRef(null);

  function edit(event) {
    const value = event.target.value;
    const now = performance.now();
    // A USB scanner can send a valid prefix before the rest of the code.
    if (!burst.current || now - burst.current.time > 100 || event.nativeEvent.inputType?.startsWith("delete")) {
      burst.current = { original: item.quantity };
    }
    const input = burst.current;
    input.time = now;
    if (!/^\d{0,3}$/.test(value)) input.rejected = true;
    onChange(input.rejected ? input.original : value);
  }

  return (
    <input inputMode="numeric" aria-label={`Số lượng ${item.name}`} aria-invalid={!Number(item.quantity)}
      className={`${field} h-11 w-20 text-center font-semibold aria-invalid:border-red-600`}
      value={item.quantity} onChange={edit}
      onFocus={event => { burst.current = null; event.target.select(); }}
      onPaste={event => {
        burst.current = null;
        if (!/^\d{1,3}$/.test(event.clipboardData.getData("text"))) event.preventDefault();
      }} />
  );
}

function ProductGrid({ products, onAdd }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const categories = [...new Set(products.map(p => p.category))];
  const term = search.trim().toLowerCase();
  const matches = products.filter(p => (!category || p.category === category) && p.name.toLowerCase().includes(term));

  return (
    <div className="cash-products space-y-3">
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
    </div>
  );
}

export default function CashOrderForm({ active, onCreated }) {
  const [products, setProducts] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [{ cart, lastScan }, setOrder] = useState({ cart: [], lastScan: null });
  const cartPanel = useRef(null);
  const scannedRow = useRef(null);
  const catalog = useRef(null);
  const [cash, setCash] = useState("");
  const [pending, setPending] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const submitting = useRef(false);
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const amount = Number(cash);
  const canSubmit = cart.length > 0 && cart.every(item => Number(item.quantity) > 0) && cash !== "" && Number.isSafeInteger(amount) && amount >= total && !pending && !saving;
  const cashierId = getTokenPayload()?.userId;

  useEffect(() => {
    const controller = new AbortController();
    getCashierProducts(controller.signal).then(setProducts).catch(error => {
      if (!controller.signal.aborted) setLoadError(error.message);
    });
    return () => controller.abort();
  }, [attempt]);

  // The keyboard and payment errors can both shrink the cart after a scan.
  useEffect(() => {
    const panel = cartPanel.current;
    if (!active || !panel) return;
    const observer = new ResizeObserver(() => {
      if (getComputedStyle(panel).overflowY !== "auto") return;
      const field = document.activeElement;
      if (!panel.contains(field)) scannedRow.current?.scrollIntoView({ block: "nearest" });
      if (field.matches("input") && panel.parentElement.contains(field)) {
        field.scrollIntoView({ block: "nearest" });
      }
    });
    observer.observe(panel);
    return () => observer.disconnect();
  }, [active]);

  useEffect(() => {
    const row = scannedRow.current;
    if (!row) return;
    if (getComputedStyle(cartPanel.current).overflowY === "auto") {
      row.scrollIntoView({ block: "nearest" });
      return;
    }
    const camera = catalog.current.querySelector("video")?.getBoundingClientRect();
    const { top, bottom } = row.getBoundingClientRect();
    const shift = top < 0 ? top : Math.max(0, bottom - window.innerHeight);
    if (camera && (camera.top < shift || camera.bottom - shift > window.innerHeight)) return;
    if (shift) window.scrollBy(0, shift);
  }, [lastScan]);

  function add(product, scanned = false) {
    setOrder(state => {
      const exists = state.cart.some(item => item.id === product.id);
      let cart = state.cart;
      if (!exists) cart = [...cart, { ...product, quantity: "1", note: "" }];
      else if (!scanned) cart = cart.map(item => item.id === product.id
        ? { ...item, quantity: String(Math.min(999, Number(item.quantity) + 1)) } : item);
      if (!scanned) return { ...state, cart };
      const message = exists ? `${product.name} đã có trong giỏ.` : `Đã thêm ${product.name}.`;
      return { cart, lastScan: { id: product.id, message: `${message} Nhập số lượng trong giỏ.` } };
    });
  }

  function update(id, changes) {
    setOrder(state => ({ ...state, cart: state.cart.map(item => item.id === id ? { ...item, ...changes } : item) }));
  }

  function remove(id) {
    setOrder(state => ({
      cart: state.cart.filter(item => item.id !== id),
      lastScan: state.lastScan?.id === id ? null : state.lastScan,
    }));
  }

  async function submit() {
    if (submitting.current || !canSubmit) return;
    submitting.current = true;
    setSaving(true);
    setError("");
    try {
      const items = cart.map(({ id, quantity, note }) => ({ productId: id, quantity: Number(quantity), note: note.trim() || undefined }));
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
      <section ref={catalog} className="cash-catalog min-w-0 space-y-3 rounded-2xl bg-white p-4 shadow-sm">
        {loadError ? <p role="alert" className="text-red-700">Không tải được món. {loadError}
          <button className="ml-2 min-h-11 font-semibold text-blue-700" onClick={() => {
            setLoadError("");
            setAttempt(value => value + 1);
          }}>Thử lại</button>
        </p> :
          !products ? <p>Đang tải món…</p> : (
            <>
              {!saving && <ProductScanner products={products} onScan={product => add(product, true)} scanMessage={lastScan?.message} onPending={setPending} />}
              {!!pending && <p role="status">Đang kiểm tra {pending} mã…</p>}
              <ProductGrid products={products} onAdd={add} />
            </>
          )}
      </section>
      <section className="cash-cart min-w-0 space-y-3 rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="text-lg font-bold">Giỏ hàng</h2>
        <div ref={cartPanel} className="cash-items space-y-3">
          {!cart.length && <p className="text-slate-600">Chưa có món</p>}
          {cart.map(item => (
            <div key={item.id} ref={lastScan?.id === item.id ? scannedRow : null}
              className={`border-b border-slate-200 pb-3 ${lastScan?.id === item.id ? "cash-scanned rounded-xl bg-blue-50 p-2 ring-2 ring-blue-500" : ""}`}>
              <div className="flex justify-between gap-2 font-semibold">
                <span>{item.name}</span><span>{money(item.price * item.quantity)}</span>
              </div>
              <div className="my-1 flex items-center gap-2">
                <button aria-label={`Giảm ${item.name}`} className="rounded-xl bg-slate-100 p-3" disabled={item.quantity <= 1} onClick={() => update(item.id, { quantity: String(item.quantity - 1) })}><Minus size={20} /></button>
                <QuantityInput item={item} onChange={quantity => update(item.id, { quantity })} />
                <button aria-label={`Tăng ${item.name}`} className="rounded-xl bg-slate-100 p-3" disabled={item.quantity === "999"} onClick={() => add(item)}><Plus size={20} /></button>
                <button aria-label={`Xóa ${item.name}`} className="ml-auto p-3 text-red-700" onClick={() => remove(item.id)}><Trash2 size={20} /></button>
              </div>
              {!Number(item.quantity) && <p className="mb-1 text-sm text-red-700">Nhập số lượng từ 1 đến 999.</p>}
              <input aria-label={`Ghi chú ${item.name}`} placeholder="Ghi chú món" className={`${field} w-full`} value={item.note} onChange={e => update(item.id, { note: e.target.value })} />
            </div>
          ))}
        </div>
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
