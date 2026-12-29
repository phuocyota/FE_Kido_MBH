import React from "react";
import { LogOut, Monitor, ReceiptText } from "lucide-react";
import { Link } from "react-router-dom";
import { getTokenRole } from "../../api/session";
import header1 from "../../assets/header1.png";
import header2 from "../../assets/header2.png";
import header3 from "../../assets/header3.png";
import header4 from "../../assets/header4.webp";

export default function StaffHeader({
  fullName,
  avatar,
  onLogout,
  ordersPath = getTokenRole() === "cashier" ? "/cashier/orders" : null,
}) {
  return (
    <div className="safe-header staff-header h-[70px] shrink-0 bg-blue-700 text-white flex items-center justify-between overflow-hidden">

      {/* Banner */}
      <div className="max-md:hidden flex-1 overflow-hidden relative h-[70px]">
        <div className="flex animate-marquee whitespace-nowrap">
          <img src={header1} className="h-[70px] object-cover" />
          <img src={header2} className="h-[70px] object-cover" />
          <img src={header1} className="h-[70px] object-cover" />
          <img src={header2} className="h-[70px] object-cover" />
          <img src={header3} className="h-[70px] object-cover" />
          <img src={header4} className="h-[70px] object-cover" />
          <img src={header3} className="h-[70px] object-cover" />
          <img src={header4} className="h-[70px] object-cover" />
        </div>
      </div>

      {/* Nhân viên */}
      <div className="max-md:w-full max-md:gap-2 max-md:px-3 flex items-center gap-3 px-4 bg-blue-700 z-10">

        <img
          src={avatar || "https://i.pravatar.cc/150"}
          alt=""
          className="max-md:size-8 w-10 h-10 rounded-full border-2 border-white object-cover"
        />

        <div className="max-md:min-w-0 max-md:flex-1 text-sm">
          <p className="max-md:truncate max-md:text-base font-semibold">
            {fullName || "Nhân viên"}
          </p>

          <p className="max-md:hidden text-yellow-300 font-bold">
            Nhân viên căn tin
          </p>
        </div>

        {ordersPath && (
          <Link
            to={ordersPath}
            aria-label="Đơn hàng"
            className="staff-action shrink-0 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50"
          >
            <ReceiptText className="md:hidden" size={21} aria-hidden />
            <span className="max-md:hidden">Đơn hàng</span>
          </Link>
        )}

        <Link
          to="/pickup"
          target="_blank"
          aria-label="Màn hình gọi số"
          className="staff-action ml-2 bg-white text-blue-700 hover:bg-blue-50 px-4 py-2 rounded-xl text-sm font-semibold"
        >
          <Monitor className="md:hidden" size={21} aria-hidden />
          <span className="max-md:hidden">Màn hình gọi số</span>
        </Link>

        <button
          onClick={onLogout}
          aria-label="Đăng xuất"
          className="staff-action ml-2 bg-red-500 hover:bg-red-600 px-4 py-2 rounded-xl text-sm font-semibold"
        >
          <LogOut className="md:hidden" size={21} aria-hidden />
          <span className="max-md:hidden">Đăng xuất</span>
        </button>

      </div>

    </div>
  );
}
