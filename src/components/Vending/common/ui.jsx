import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { INPUT_CLASS, PRIMARY_BUTTON, SECONDARY_BUTTON } from "../styles";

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
export function Input({ label, type = "text", value, onChange, optional = false, emptyLabel, ...props }) {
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
          <option value="">{emptyLabel ?? (optional ? "Tất cả / bỏ trống" : "Chọn")}</option>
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
