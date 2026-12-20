import React, { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import PageHeader from "../../Management/PageHeader";
import { MockBadge } from "../VendingMachineDisplay";
import { INPUT_CLASS, PRIMARY_BUTTON, SECONDARY_BUTTON, MACHINE_STATUSES } from "../vendingMachineUtils";
import { run, status, useDb, byId } from "./helpers";
export function Page({ title, description, actions, children }) {
  const db = useDb();
  return (
    <div className="erp-page space-y-4 text-sm">
      <PageHeader
        title={title}
        eyebrow={db.settings.name}
        description={description}
        actions={
          <>
            <MockBadge />
            {actions}
          </>
        }
      />
      {children}
    </div>
  );
}
export function Panel({ title, action, children }) {
  return (
    <section className="erp-panel min-w-0 space-y-4 p-4">
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold text-slate-900">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
export function Button({ to, primary, small, danger, children, ...props }) {
  const className =
    (small
      ? "cursor-pointer font-semibold text-blue-600 hover:underline "
      : primary
      ? PRIMARY_BUTTON
      : SECONDARY_BUTTON) +
    (danger ? " !text-rose-600" : "") +
    " whitespace-nowrap disabled:opacity-50";
  return to ? (
    <Link className={className} to={"/vending/" + to} {...props}>
      {children}
    </Link>
  ) : (
    <button className={className} type="button" {...props}>
      {children}
    </button>
  );
}
export function Entity({ kind, id, children }) {
  const db = useDb(),
    item = byId(db[kind === "transactions" ? "orders" : kind], id);
  return item ? (
    <Button small to={kind + "/" + id}>
      {children || item.code}
    </Button>
  ) : (
    "—"
  );
}
export function Tag({ value, children }) {
  const color = ["ONLINE", "ACTIVE", "SUCCESS", "PAID", "DONE", "RESOLVED", "available", "true"].includes(
    String(value),
  )
    ? "bg-emerald-50 text-emerald-700"
    : ["OFFLINE", "HIGH", "ERROR", "empty", "FAILED", "LOCKED"].includes(value)
    ? "bg-rose-50 text-rose-700"
    : ["WARNING", "low", "MAINTENANCE", "OPEN", "MEDIUM"].includes(value)
    ? "bg-amber-50 text-amber-800"
    : ["ACKNOWLEDGED", "REFUNDED", "IN_PROGRESS"].includes(value)
    ? "bg-blue-50 text-blue-700"
    : "bg-slate-100 text-slate-600";
  return (
    <span
      className={
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-1 text-xs font-semibold " + color
      }
    >
      <span className="size-1.5 rounded-full bg-current" />
      {children || status[value] || MACHINE_STATUSES[value] || value}
    </span>
  );
}
export function Tabs({ items, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-x-4 border-b border-slate-100">
      {items.map((label, i) => (
        <button
          type="button"
          key={label}
          aria-pressed={value === i}
          className="cursor-pointer border-b-2 border-transparent py-2 font-semibold text-slate-500 aria-pressed:border-blue-600 aria-pressed:text-blue-600"
          onClick={() => onChange(i)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
export function Table({ rows, columns, paginate = true, prepare }) {
  const [page, set] = useState(1),
    [size, resize] = useState(10);
  const last = Math.max(1, Math.ceil(rows.length / size)),
    current = Math.min(last, page);
  const visible = paginate ? rows.slice((current - 1) * size, current * size) : rows;
  return (
    <div className="min-w-0">
      <div className="overflow-x-auto rounded-lg">
        <table className="erp-data-table text-left">
          <thead>
            <tr>
              {Object.keys(columns).map((k) => (
                <th key={k} className="whitespace-nowrap">
                  {k}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(prepare ? visible.map(prepare) : visible).map((r, i) => (
              <tr key={r.id ?? i} className="border-b border-slate-100">
                {Object.entries(columns).map(([k, render]) => (
                  <td className="whitespace-nowrap p-3" key={k}>
                    {(typeof render === "function" ? render(r) : r[render]) ?? "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="p-8 text-center text-slate-500">Không có dữ liệu phù hợp</p>}
      </div>
      {paginate && (
        <div className="mt-4 flex flex-wrap items-center justify-end gap-3 text-xs">
          {rows.length} kết quả
          <Button disabled={current === 1} onClick={() => set(current - 1)} aria-label="Trang trước">
            <ChevronLeft size={15} />
          </Button>
          {current} / {last}
          <Button disabled={current === last} onClick={() => set(current + 1)} aria-label="Trang sau">
            <ChevronRight size={15} />
          </Button>
          <select
            className="rounded-lg border border-slate-200 p-2"
            value={size}
            onChange={(e) => {
              resize(+e.target.value);
              set(1);
            }}
          >
            {[10, 20, 50, 100].map((n) => (
              <option key={n} value={n}>
                {n} / trang
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
export function Input({ label, type = "text", value, onChange, optional = false, ...props }) {
  const select = typeof type === "object",
    checkbox = type === "checkbox";
  const common = {
    className: checkbox ? "size-4 accent-blue-600" : INPUT_CLASS,
    "aria-label": label,
    required: !optional && !checkbox,
    onChange: (e) =>
      onChange(
        checkbox
          ? e.target.checked
          : type === "number" && e.target.value !== ""
          ? Number(e.target.value)
          : e.target.value,
      ),
    ...props,
  };
  return (
    <label
      className={
        "min-w-0 text-sm font-medium " + (checkbox ? "flex items-center gap-2" : "grid content-start gap-1.5")
      }
    >
      <span>
        {label}
        {common.required && <span className="text-rose-500"> *</span>}
      </span>
      {select ? (
        <select {...common} value={value ?? ""}>
          <option value="">{optional ? "Tất cả / bỏ trống" : "Chọn"}</option>
          {Object.entries(type).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      ) : type === "textarea" ? (
        <textarea {...common} value={value ?? ""} />
      ) : (
        <input {...common} type={type} {...(checkbox ? { checked: !!value } : { value: value ?? "" })} />
      )}
    </label>
  );
}
export function Filters({ filter, fields, children }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {fields.map(([k, label, type]) => {
        const props = {
          "aria-label": label,
          className: INPUT_CLASS + " !w-auto max-w-full",
          value: filter.values[k] ?? "",
          onChange: (e) => filter.set({ ...filter.values, [k]: e.target.value }),
        };
        return typeof type === "object" ? (
          <select key={k} {...props}>
            <option value="">{label}</option>
            {Object.entries(type).map(([v, text]) => (
              <option key={v} value={v}>
                {text}
              </option>
            ))}
          </select>
        ) : (
          <input key={k} type={type || "search"} placeholder={label} title={label} {...props} />
        );
      })}
      {children}
    </div>
  );
}
export function Modal({ title, close, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      className="m-auto max-h-[90vh] w-[min(94vw,680px)] rounded-2xl p-5 text-sm text-slate-700 shadow-xl backdrop:bg-slate-900/40"
    >
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-lg font-bold">{title}</h2>
        <button type="button" aria-label="Đóng" onClick={close}>
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Form({ initial = {}, fields, save, close, submit = "Lưu", disabled = false, children }) {
  const [data, set] = useState(initial),
    [error, fail] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy || disabled) return;
        setBusy(true);
        fail("");
        await run(
          () => {
            const payload = { ...data };
            for (const [k, label, type, props] of fields)
              if (typeof payload[k] === "string" && type !== "password") {
                payload[k] = payload[k].trim();
                if (!payload[k] && !props?.optional) throw new Error("Vui lòng nhập " + label);
              }
            return save(payload);
          },
          close,
          fail,
        );
        setBusy(false);
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map(([k, label, type, props]) => (
          <Input
            key={k}
            label={label}
            type={type}
            {...props}
            value={data[k]}
            onChange={(v) => set({ ...data, [k]: v })}
          />
        ))}
      </div>
      {error && (
        <p role="alert" className="rounded-lg bg-rose-50 p-3 text-rose-700">
          {error}
        </p>
      )}
      {typeof children === "function" ? children(data, set) : children}
      <div className="flex justify-end gap-2">
        {close && <Button onClick={() => close()}>Hủy</Button>}
        <Button primary type="submit" disabled={busy || disabled}>
          {submit}
        </Button>
      </div>
    </form>
  );
}
export function Facts({ data }) {
  return (
    <dl className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
      {Object.entries(data).map(([label, v]) => (
        <div key={label}>
          <dt className="mb-1 text-xs text-slate-500">{label}</dt>
          <dd className="break-words font-semibold">{v ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
export function Missing() {
  return (
    <Page title="Không tìm thấy dữ liệu">
      <Link to="/vending">Về tổng quan</Link>
    </Page>
  );
}
