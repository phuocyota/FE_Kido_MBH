import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

import CashOrders from "../../components/Staff/CashOrders";
import PendingOrders from "../../components/Staff/PendingOrders";
import DoneOrders from "../../components/Staff/DoneOrders";
import StaffHeader from "../../components/Staff/StaffHeader";
import bgCantin from "../../assets/anh-can-tin-so-2.webp";
import { MOCK_ORDERS } from "./mockData";

// Bản xem giao diện của trang /kitchen: dữ liệu giả, các nút chỉ đổi state cục bộ
export default function ReviewKitchen() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState(MOCK_ORDERS);

  const moveTo = (order, status) =>
    setOrders((prev) => prev.map((o) => (o.orderKey === order.orderKey ? { ...o, status } : o)));
  const remove = (order) =>
    setOrders((prev) => prev.filter((o) => o.orderKey !== order.orderKey));

  return (
    <div
      className="h-screen flex flex-col bg-cover bg-center"
      style={{ backgroundImage: `url(${bgCantin})` }}
    >
      <StaffHeader
        fullName="Nhân viên Review"
        avatar="https://i.pravatar.cc/150?img=5"
        onLogout={() => navigate("/review")}
      />

      <div className="flex flex-1 min-h-0 overflow-hidden">
        <CashOrders
          orders={orders.filter((o) => o.status === "cash")}
          onSelect={() => {}}
          onPaid={(order) => moveTo(order, "pending")}
        />
        <PendingOrders
          orders={orders.filter((o) => o.status === "pending")}
          onSelect={() => {}}
          onDone={(order) => moveTo(order, "done")}
        />
        <DoneOrders
          orders={orders.filter((o) => o.status === "done")}
          onSelect={() => {}}
          onPickup={remove}
        />
      </div>

      <button
        onClick={() => setOrders(MOCK_ORDERS)}
        className="fixed bottom-4 right-4 z-50 rounded-full bg-gray-800/80 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-gray-900"
      >
        ↺ Reset dữ liệu giả
      </button>
    </div>
  );
}
