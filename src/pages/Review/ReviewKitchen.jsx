import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

import { KitchenContent } from "../Staff/Kitchen";
import StaffHeader from "../../components/Staff/StaffHeader";
import bgCantin from "../../assets/anh-can-tin-so-2.webp";
import { MOCK_ORDERS } from "./mockData";

// Bản xem giao diện của trang /kitchen: dữ liệu giả, các nút chỉ đổi state cục bộ
export default function ReviewKitchen() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState(MOCK_ORDERS);

  const [confirmModal, setConfirmModal] = useState(null);
  const moveTo = (order, status) =>
    setOrders((prev) => prev.map((o) => (o.orderKey === order.orderKey ? { ...o, status } : o)));
  const remove = (order) =>
    setOrders((prev) => prev.filter((o) => o.orderKey !== order.orderKey));

  return (
    <div
      className="h-dvh flex flex-col bg-cover bg-center"
      style={{ backgroundImage: `url(${bgCantin})` }}
    >
      <StaffHeader
        ordersPath={null}
        fullName="Nhân viên Review"
        avatar="https://i.pravatar.cc/150?img=5"
        onLogout={() => navigate("/review")}
      />

      <KitchenContent
        orders={orders}
        confirmModal={confirmModal}
        setConfirmModal={setConfirmModal}
        updateOrder={(order, action) => {
          if (action === "remove" || action === "cancel") remove(order);
          else moveTo(order, action);
          setConfirmModal(null);
        }}
      />

      <button
        onClick={() => setOrders(MOCK_ORDERS)}
        className="safe-reset fixed bottom-4 right-4 z-40 rounded-full bg-gray-800/80 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-gray-900"
      >
        ↺ Reset dữ liệu giả
      </button>
    </div>
  );
}
