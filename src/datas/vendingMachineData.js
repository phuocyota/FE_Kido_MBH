import { alert, move, purchase, refund, slots, syncStock, walletEntry } from "../api/vending/domain.js";
export function seed() {
  const db = {
    sequence: 100,
    settings: { name: "Vending Admin", threshold: 2 },
    categories: ["Đồ uống", "Bánh & đồ ăn nhẹ", "Đồ ăn đóng gói"].map((name, i) => ({
      id: "cat" + i,
      name,
      active: true,
    })),
    orders: [],
    refunds: [],
    alerts: [],
    wallets: [],
    cards: [],
    walletTransactions: [],
    stockMovements: [],
    tickets: [],
  };
  const time = (days) => new Date(Date.now() - days * 86400000).toISOString();
  db.products = [
    "Coca Cola 330ml",
    "Pepsi 330ml",
    "Sting 330ml",
    "Aquafina 500ml",
    "Oreo",
    "Oishi tôm cay",
    "Lay’s",
    "Poca",
    "Chocopie",
    "Bánh mì đóng gói",
    "Milo 180ml",
    "Trà xanh",
  ].map((name, i) => {
    const price = [12, 12, 10, 7, 15, 8, 15, 10, 12, 15, 12, 10][i] * 1000;
    return {
      id: "p" + i,
      name,
      sku: "SP" + String(i + 1).padStart(3, "0"),
      barcode: String(893000001001 + i),
      price,
      cost: [8000, 8000, 6500, 4000, 10000, 5000, 10000, 6500, 8000, 10000, 8000, 6500][i],
      categoryId: "cat" + (i < 4 || i >= 10 ? 0 : i === 9 ? 2 : 1),
      unit: i < 3 ? "Lon" : i === 3 || i === 11 ? "Chai" : i === 10 ? "Hộp" : "Gói",
      image: [
        "cola",
        "blue",
        "orange",
        "water",
        "cookie",
        "snack",
        "yellow",
        "snack",
        "cookie",
        "bread",
        "milk",
        "water",
      ][i],
      stock: [120, 100, 90, 150, 85, 80, 70, 75, 60, 40, 90, 100][i],
      active: true,
    };
  });
  db.machines = ["Trường Tiểu học A", "Văn phòng B", "Trung tâm Anh ngữ C", "Khu thể thao D", "Thư viện E"].map(
    (location, i) => ({
      id: "VM00" + (i + 1),
      code: "VM00" + (i + 1),
      name: "Máy bán hàng 0" + (i + 1),
      branchId: "demo-" + i,
      branchName: location,
      location,
      serial: "VP-2600" + (i + 1),
      manager: "Quản lý khu vực " + (i + 1),
      model: i % 2 ? "VendPro Plus" : "VendPro S",
      status: "ONLINE",
      active: true,
      lastSeenAt: time(i === 2 ? 1 : i === 3 ? 9 : 0),
      paymentMethods: ["INTERNAL_CARD", "BANK_CARD", "QR"],
      terminal: "TERM-00" + (i + 1),
      reader: "OK",
      mode: "DHCP",
      zone: "Asia/Ho_Chi_Minh",
      offset: 0,
      shelves: ["A", "B", "C"].map((label, j) => ({
        label,
        slots: Array.from({ length: 4 }, (_, k) => {
          const n = j * 4 + k,
            p = db.products[i ? (n + i) % 12 : n === 11 ? 12 : n];
          return {
            code: label + "0" + (k + 1),
            productId: p?.id,
            productName: p?.name,
            quantity: i ? 4 + ((n + i) % 4) : [8, 6, 2, 10, 7, 0, 4, 2, 6, 5, 8, 0][n],
            capacity: n >= 4 && n !== 7 ? 8 : 10,
            lowThreshold: 2,
            active: true,
          };
        }),
      })),
    }),
  );
  for (const m of db.machines) for (const s of slots(m)) s.quantity = Math.min(s.quantity, s.capacity);
  db.customers = [
    "Nguyễn Văn A",
    "Trần Minh B",
    "Lê Thanh C",
    "Phạm Thu D",
    "Hoàng Gia E",
    "Vũ Ngọc F",
    "Đặng Minh G",
    "Bùi Anh H",
    "Đỗ Linh I",
    "Ngô Tú K",
  ].map((name, i) => {
    const id = "KH" + String(i + 1).padStart(3, "0");
    db.wallets.push({ id, balance: 0 });
    return { id, code: id, name, group: ["Học sinh", "Nhân viên", "Khách"][i % 3], active: true };
  });
  for (let i = 0; i < 12; i++) {
    const customerId = db.customers[i === 11 ? 8 : i % 10].id,
      code = "CARD0000" + (28 + i);
    const card = {
      id: code,
      code,
      customerId,
      walletId: customerId,
      status: i === 8 ? "REPLACED" : i === 9 ? "LOCKED" : "ACTIVE",
      allowed: [],
    };
    db.cards.push(card);
    if (i < 10) walletEntry(db, card, "TOP_UP", 130000, "TRANSFER", "Số dư đầu kỳ", time(30));
    if (i !== 9) walletEntry(db, card, "TOP_UP", 20000, "CASH", "Nạp tại quầy", time(30));
  }
  for (let i = 0; i < 78; i++) {
    const m = db.machines[(i * 3 + 3) % 5],
      s = slots(m)[[0, 1, 3, 4, 6, 8, 9, 10][i % 8]],
      created = time(Math.floor(((77 - i) * 30) / 78));
    const order = purchase(
      db,
      {
        machineId: m.id,
        slotCode: s.code,
        method: m.paymentMethods[i % 3],
        cardId: db.cards[i % 8].id,
        scenario: i % 17 === 0 ? "FAILED" : i % 19 === 0 ? "ERROR" : "SUCCESS",
      },
      created,
    );
    if (order.status === "SUCCESS") {
      if (i % 13 === 0) refund(db, order, "Khách yêu cầu", created);
      move(db, { type: "IMPORT", productId: s.productId, quantity: 1, note: "Bổ sung sau bán" }, created);
      move(
        db,
        { type: "RESTOCK", machineId: m.id, slotCode: s.code, quantity: 1, note: "Bổ sung sau bán" },
        created,
      );
    }
  }
  db.machines[0].paymentMethods.pop();
  db.machines[2].status = "OFFLINE";
  db.machines[3].status = "MAINTENANCE";
  alert(db, db.machines[3], "device", "Đến hạn bảo dưỡng đầu đọc và bộ xuất hàng.");
  alert(db, db.machines[2], "offline", "Máy bán hàng 03 đang ngoại tuyến.");
  for (const s of slots(db.machines[0])) syncStock(db, db.machines[0], s);
  db.tickets = [
    "Kiểm tra kết nối mạng tại điểm đặt máy",
    "Bảo trì định kỳ và vệ sinh khay xuất hàng",
    "Kiểm tra khe đọc thẻ nội bộ",
    "Căn chỉnh đường xoắn ô bán đồ uống",
  ].map((description, i) => ({
    id: "BT00" + (i + 1),
    machineId: db.machines[[2, 3, 0, 4][i]].id,
    description,
    technician: "Kỹ thuật viên " + ["An", "Bình", "Chi", "Dũng"][i],
    priority: ["HIGH", "MEDIUM", "LOW", "MEDIUM"][i],
    status: ["OPEN", "IN_PROGRESS", "DONE", "DONE"][i],
    createdAt: time(0),
  }));
  return db;
}
