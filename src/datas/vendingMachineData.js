const paymentMethods = ["INTERNAL_CARD", "BANK_QR"];

function makeDemoShelf(label, products) {
  return {
    label,
    slots: products.map(([productName, quantity], index) => ({
      code: label + (index + 1),
      productId: productName ? "demo-" + label.toLowerCase() + (index + 1) : null,
      productName,
      capacity: 10,
      quantity,
      lowThreshold: 2,
      priceOverride: null,
      active: true,
    })),
  };
}

export const vendingMachineData = {
  machines: [
    {
      id: "demo-1",
      branchId: "demo-branch-1",
      branchName: "Căn tin Nguyễn Du",
      name: "Máy bán hàng sảnh A",
      code: "VM-001",
      location: "Tầng trệt, cạnh cửa sảnh A",
      model: "KIDO VM-24",
      serial: "KVM240001",
      manager: "Nguyễn Thị Lan",
      status: "ONLINE",
      active: true,
      paymentMethods,
      lastSeenAt: "2026-12-18T02:42:00Z",
      shelves: [
        makeDemoShelf("A", [["Nước suối", 8], ["Sữa tươi", 2], ["Trà đào", 0]]),
        makeDemoShelf("B", [["Bánh quy", 6], ["Bánh mì", 4], ["", 0]]),
      ],
    },
    {
      id: "demo-2",
      branchId: "demo-branch-2",
      branchName: "Căn tin Lê Quý Đôn",
      name: "Máy bán hàng khu thể thao",
      code: "VM-002",
      location: "Lối vào nhà thi đấu",
      model: "KIDO VM-36",
      serial: "KVM360002",
      manager: "Trần Minh Anh",
      status: "MAINTENANCE",
      active: true,
      paymentMethods: ["INTERNAL_CARD", "CASH"],
      lastSeenAt: "2026-12-17T08:20:00Z",
      shelves: [
        makeDemoShelf("A", [["Nước suối", 7], ["Sữa tươi", 5]]),
        makeDemoShelf("B", [["Bánh quy", 3], ["", 0]]),
      ],
    },
  ],
  transactions: [
    { id: "GD-003", machineId: "demo-1", occurredAt: "2026-12-18T02:39:00Z", slotCode: "A1", productName: "Nước suối", amount: 7000, paymentMethod: "INTERNAL_CARD" },
    { id: "GD-002", machineId: "demo-1", occurredAt: "2026-12-18T02:15:00Z", slotCode: "B1", productName: "Bánh quy", amount: 12000, paymentMethod: "BANK_QR" },
    { id: "GD-001", machineId: "demo-2", occurredAt: "2026-12-17T07:56:00Z", slotCode: "A2", productName: "Sữa tươi", amount: 10000, paymentMethod: "CASH" },
  ],
  alerts: [
    { id: "CB-003", machineId: "demo-1", occurredAt: "2026-12-18T02:35:00Z", title: "Hết hàng", description: "Ô A3 đã hết Trà đào.", severity: "ERROR" },
    { id: "CB-002", machineId: "demo-1", occurredAt: "2026-12-18T02:25:00Z", title: "Tồn kho thấp", description: "Ô A2 còn 2 hộp Sữa tươi.", severity: "WARNING" },
    { id: "CB-001", machineId: "demo-2", occurredAt: "2026-12-17T08:20:00Z", title: "Bảo trì máy", description: "Máy đang được kiểm tra định kỳ.", severity: "WARNING" },
  ],
};
