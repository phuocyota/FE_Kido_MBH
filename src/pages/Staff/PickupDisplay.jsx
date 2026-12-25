import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import PickupBoard from "../../components/Staff/PickupBoard";
import { getReadyToPickupOrders } from "../../api/orders";
import { getAccessToken } from "../../api/session";
import useOrderSocket from "../../hooks/useOrderSocket";

export default function PickupDisplay() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  const latestRequestRef = useRef(0);

  const loadOrders = useCallback(() => {
    const requestId = ++latestRequestRef.current;

    getReadyToPickupOrders()
      .then((data) => {
        if (requestId !== latestRequestRef.current) return;
        setOrders(data);
        setError("");
      })
      .catch(() => {
        // Token hết hạn: client.js đã xóa phiên đăng nhập
        if (!getAccessToken()) {
          navigate("/cashier/login");
          return;
        }
        if (requestId === latestRequestRef.current) {
          setError("Mất kết nối, đang thử lại...");
        }
      });
  }, [navigate]);

  const { connected } = useOrderSocket({
    onChange: loadOrders,
    onReconnect: loadOrders,
  });

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  // Polling dự phòng, cùng nhịp với màn hình bếp
  useEffect(() => {
    const interval = setInterval(loadOrders, connected ? 30000 : 3000);
    return () => clearInterval(interval);
  }, [loadOrders, connected]);

  return <PickupBoard orders={orders} error={error} />;
}
