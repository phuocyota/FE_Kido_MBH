import React from "react";
import { Link } from "react-router-dom";

const PAGES = [
  { to: "/review/order", label: "Màn hình đặt món (học sinh)", note: "Dữ liệu giả, không cần quẹt thẻ" },
  { to: "/review/kitchen", label: "Màn hình bếp / thu ngân", note: "Dữ liệu giả, không cần đăng nhập" },
  { to: "/review/pickup", label: "Màn hình gọi số (TV)", note: "Dữ liệu giả, không cần đăng nhập" },
  { to: "/", label: "Trang chào (quét thẻ / QR)", note: "Trang thật, vốn không cần đăng nhập" },
  { to: "/cashier/login", label: "Đăng nhập thu ngân", note: "Trang thật" },
];

export default function ReviewIndex() {
  return (
    <div className="safe-page [--page-y:2rem] min-h-dvh bg-gray-100">
      <div className="max-w-xl mx-auto bg-white rounded-2xl shadow p-6">
        <h1 className="text-2xl font-bold mb-1">Review giao diện</h1>
        <p className="text-sm text-gray-500 mb-6">
          Các trang /review/* dùng dữ liệu giả, không gọi API và không cần đăng nhập.
        </p>
        <ul className="space-y-3">
          {PAGES.map((p) => (
            <li key={p.to}>
              <Link
                to={p.to}
                className="block rounded-xl border border-gray-200 px-4 py-3 hover:bg-blue-50 hover:border-blue-300"
              >
                <p className="font-semibold text-blue-700">{p.label}</p>
                <p className="text-xs text-gray-500">{p.to} — {p.note}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
