import test from "node:test";
import assert from "node:assert/strict";
import { vendingMachineApi as api } from "../vendingMachineApi.js";
import { byId, slots, sum } from "./domain.js";

const storage = new Map();
Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: {
    getItem: (key) => storage.get(key),
    setItem: (key, value) => storage.set(key, value),
  },
});
const { snapshot } = api;
const machineId = "VM001",
  cardId = "CARD000028",
  slotCode = "A03";
const buy = { machineId, cardId, slotCode, method: "INTERNAL_CARD" };
const slot = () => slots(byId(snapshot().machines, machineId)).find((x) => x.code === slotCode);
const balance = () => byId(snapshot().wallets, "KH001").balance;
const stock = () => byId(snapshot().products, slot().productId).stock;
test("Mua, hoàn tiền và tiếp hàng cập nhật đúng sổ ví, kho và cảnh báo", async () => {
  await api.reset();
  const before = balance(),
    qty = slot().quantity,
    warehouse = stock();
  const o = await api.purchase(buy);
  assert.equal(balance(), before - o.total);
  assert.equal(slot().quantity, qty - 1);
  assert.equal(snapshot().alerts[0].type, "low");
  assert.equal(snapshot().stockMovements[0].type, "SALE");
  await api.refund(o.id, "Khách yêu cầu");
  assert.equal(balance(), before);
  assert.equal(slot().quantity, qty - 1);
  await assert.rejects(api.refund(o.id, "Lần hai"));
  await api.stock([{ type: "RESTOCK", machineId, slotCode, quantity: 3 }]);
  assert.equal(stock(), warehouse - 3);
  assert.equal(slot().quantity, qty + 2);
  assert.equal(snapshot().alerts[0].status, "RESOLVED");
  assert.deepEqual(JSON.parse(storage.get("mock.vending.v2")), JSON.parse(JSON.stringify(snapshot())));
});
test("Lỗi thanh toán, lỗi xuất hàng và phiếu vượt tồn không làm mất tiền hoặc hàng", async () => {
  await api.reset();
  const before = balance(),
    qty = slot().quantity;
  assert.equal((await api.purchase({ ...buy, scenario: "FAILED" })).status, "FAILED");
  assert.equal((await api.purchase({ ...buy, scenario: "ERROR" })).status, "REFUNDED");
  assert.equal(balance(), before);
  assert.equal(slot().quantity, qty);
  const old = snapshot();
  await assert.rejects(
    api.stock([
      { type: "IMPORT", productId: "p0", quantity: 2 },
      { type: "RESTOCK", machineId, slotCode, quantity: 100 },
    ]),
  );
  assert.equal(snapshot(), old);
  await assert.rejects(api.purchase({ ...buy, machineId: "VM003" }));
});
test("Hạn mức, phạm vi, khóa và cấp lại thẻ giữ ví dùng chung", async () => {
  await api.reset();
  await api.card(cardId, { limit: 1 });
  await assert.rejects(api.purchase(buy));
  await api.card(cardId, { limit: null, allowed: ["VM002"] });
  await assert.rejects(api.purchase(buy));
  await api.card(cardId, { status: "LOCKED" });
  await assert.rejects(api.topUp(cardId, 10000, "CASH"));
  const replacement = await api.issue("KH001", "NEW", cardId);
  assert.equal(byId(snapshot().cards, cardId).status, "REPLACED");
  assert.deepEqual(replacement.allowed, ["VM002"]);
  const before = balance();
  await api.topUp(replacement.id, 10000, "CASH");
  assert.equal(balance(), before + 10000);
  for (const w of snapshot().wallets)
    assert.equal(
      w.balance,
      sum(
        snapshot().walletTransactions.filter((t) => t.walletId === w.id),
        "amount",
      ),
    );
});
test("Phiếu bảo trì, đọc cảnh báo và đặt lại dữ liệu", async () => {
  await api.reset();
  const ticket = await api.ticket({ machineId, description: "Kiểm tra", status: "OPEN" });
  await api.ticket({ id: ticket.id, status: "DONE" });
  assert.equal(snapshot().tickets[0].status, "DONE");
  await api.alert(snapshot().alerts[0].id, "ACKNOWLEDGED");
  assert.equal(snapshot().alerts[0].status, "ACKNOWLEDGED");
  await api.reset();
  assert.equal(snapshot().tickets.length, 4);
  assert.equal(snapshot().orders.length, 78);
});
