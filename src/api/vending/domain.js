export const byId = (rows, id) => rows.find((x) => x.id === id);
export const slots = (m) => m.shelves.flatMap((s) => s.slots);
export const sum = (rows, field) => rows.reduce((n, r) => n + r[field], 0);
export const fill = (m) => Math.round((100 * sum(slots(m), "quantity")) / sum(slots(m), "capacity")) || 0;
export const day = (date) => new Date(new Date(date).getTime() + 7 * 3600000).toISOString().slice(0, 10);
export const today = (ago = 0) => day(Date.now() - ago * 86400000);
export const slotState = (db, s) =>
  !s.productId
    ? "unassigned"
    : !s.active || !byId(db.products, s.productId)?.active
    ? "inactive"
    : !s.quantity
    ? "empty"
    : s.quantity <= s.lowThreshold
    ? "low"
    : "available";
export function check(ok, message) {
  if (!ok) throw new Error(message);
}
export function row(db, values, createdAt = new Date().toISOString()) {
  return { id: "DEMO-" + String(++db.sequence).padStart(6, "0"), createdAt, ...values };
}
export function alert(db, m, type, message, slotCode, createdAt) {
  db.alerts.unshift(
    row(
      db,
      {
        machineId: m.id,
        type,
        message,
        slotCode,
        status: "OPEN",
        severity: ["low", "device"].includes(type) ? "WARNING" : "ERROR",
      },
      createdAt,
    ),
  );
}
export function syncStock(db, m, s, time) {
  const type = slotState(db, s);
  const open = db.alerts.find(
    (a) =>
      a.machineId === m.id &&
      a.slotCode === s.code &&
      ["low", "empty"].includes(a.type) &&
      a.status !== "RESOLVED",
  );
  if (open?.type === type && open.quantity === s.quantity) return;
  if (open) open.status = "RESOLVED";
  if (["low", "empty"].includes(type)) {
    alert(
      db,
      m,
      type,
      type === "low" ? "Ô " + s.code + " còn " + s.quantity + " sản phẩm." : "Ô " + s.code + " đã hết hàng.",
      s.code,
      time,
    );
    db.alerts[0].quantity = s.quantity;
  }
}
export function move(db, { type, machineId, slotCode, productId, quantity, note }, time) {
  const m = byId(db.machines, machineId),
    s = m && slots(m).find((x) => x.code === slotCode);
  const p = byId(db.products, s ? s.productId : productId);
  check(
    p && (!machineId || s) && (!["SALE", "RESTOCK", "RETURN"].includes(type) || s),
    "Chọn sản phẩm hoặc ô hợp lệ.",
  );
  check(
    Number.isSafeInteger(quantity) && quantity !== 0 && (type === "ADJUST" || quantity > 0),
    "Số lượng không hợp lệ.",
  );
  check(!["WASTE", "ADJUST"].includes(type) || note?.trim(), "Vui lòng nhập lý do.");
  check(type !== "RESTOCK" || (s.active && p.active), "Ô hoặc sản phẩm đã ngừng bán.");
  const warehouseBefore = p.stock,
    slotBefore = s?.quantity;
  const delta = ["RETURN", "SALE", "WASTE"].includes(type) ? -quantity : quantity;
  if (s) {
    s.quantity += delta;
    check(s.quantity >= 0 && s.quantity <= s.capacity, "Số lượng vượt tồn hoặc sức chứa ô.");
    if (["RESTOCK", "RETURN"].includes(type)) p.stock -= delta;
    syncStock(db, m, s, time);
  } else p.stock += delta;
  check(p.stock >= 0 && Number.isSafeInteger(p.stock), "Tồn kho tổng không hợp lệ.");
  db.stockMovements.unshift(
    row(
      db,
      {
        type,
        machineId,
        machineCode: m?.code,
        slotCode,
        productId: p.id,
        sku: p.sku,
        quantity,
        note,
        warehouseBefore,
        warehouseAfter: p.stock,
        slotBefore,
        slotAfter: s?.quantity,
        operator: "Admin demo",
      },
      time,
    ),
  );
}
export function walletEntry(db, card, type, amount, method, note, time) {
  const wallet = byId(db.wallets, card.walletId);
  const before = wallet.balance;
  check(
    Number.isSafeInteger(amount) && Number.isSafeInteger(before + amount) && before + amount >= 0,
    "Số dư ví không đủ hoặc số tiền không hợp lệ.",
  );
  wallet.balance += amount;
  db.walletTransactions.unshift(
    row(
      db,
      {
        walletId: wallet.id,
        cardId: card.id,
        type,
        amount,
        before,
        after: wallet.balance,
        method,
        note,
        operator: "Admin demo",
      },
      time,
    ),
  );
}
export function refund(db, o, reason, time) {
  check(o?.status === "SUCCESS" && reason?.trim(), "Đơn không thể hoàn tiền hoặc thiếu lý do.");
  o.status = o.paymentStatus = "REFUNDED";
  db.refunds.unshift(row(db, { orderId: o.id, amount: o.total, reason }, time));
  if (o.cardId) walletEntry(db, byId(db.cards, o.cardId), "REFUND", o.total, o.method, o.id, time);
}
export function purchase(
  db,
  { machineId, slotCode, cardId, method, scenario = "SUCCESS" },
  time = new Date().toISOString(),
) {
  const m = byId(db.machines, machineId);
  check(m?.active && m.status === "ONLINE" && !m.exited, "Máy chưa sẵn sàng.");
  const s = slots(m).find((x) => x.code === slotCode);
  check(s && ["low", "available"].includes(slotState(db, s)), "Ô không còn hàng hoặc đã ngừng bán.");
  check(
    m.paymentMethods.includes(method) && (method === "QR" || m.reader !== "ERROR"),
    "Phương thức thanh toán chưa sẵn sàng.",
  );
  const p = byId(db.products, s.productId),
    total = s.priceOverride ?? p.price;
  const card = method === "INTERNAL_CARD" ? byId(db.cards, cardId) : null;
  if (method === "INTERNAL_CARD") {
    check(
      card?.status === "ACTIVE" && byId(db.customers, card.customerId)?.active,
      "Thẻ hoặc khách hàng không hoạt động.",
    );
    check(!card.allowed.length || card.allowed.includes(m.id), "Thẻ không được sử dụng tại máy này.");
    const spent = sum(
      db.orders.filter((o) => o.cardId === cardId && day(o.createdAt) === day(time) && o.status === "SUCCESS"),
      "total",
    );
    check(!card.limit || spent + total <= card.limit, "Vượt hạn mức ngày.");
  }
  const paid = scenario !== "FAILED",
    dispensed = paid && scenario === "SUCCESS" && !s.motorError;
  const o = row(
    db,
    {
      machineId,
      location: m.location,
      slotCode,
      productId: p.id,
      sku: p.sku,
      productName: p.name,
      cost: p.cost,
      quantity: 1,
      total,
      method,
      cardId: card?.id,
      customerId: card?.customerId,
      paymentStatus: paid ? "PAID" : "FAILED",
      dispenseStatus: !paid ? "NOT_ATTEMPTED" : dispensed ? "SUCCESS" : "FAILED",
      status: paid ? "SUCCESS" : "FAILED",
    },
    time,
  );
  db.orders.unshift(o);
  if (paid && card) walletEntry(db, card, "PURCHASE", -total, method, o.id, time);
  if (dispensed) move(db, { type: "SALE", machineId, slotCode, quantity: 1, note: "Bán hàng " + o.id }, time);
  else if (paid) {
    refund(db, o, "Lỗi xuất hàng", time);
    alert(db, m, "dispense", "Lỗi xuất hàng tại ô " + slotCode + ". Giao dịch đã được hoàn tiền.", slotCode, time);
  }
  return o;
}
