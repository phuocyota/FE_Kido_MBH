import React from "react";

import PickupBoard from "../../components/Staff/PickupBoard";
import { MOCK_ORDERS } from "./mockData";

// Bản xem giao diện của trang /pickup: dữ liệu giả
export default function ReviewPickup() {
  return <PickupBoard orders={MOCK_ORDERS} />;
}
