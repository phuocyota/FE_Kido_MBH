// Replace these async resource methods with axiosInstance calls when the backend is ready.
import { seed } from "../datas/vendingMachineData.js";
import {
  alert,
  byId,
  check,
  move,
  purchase,
  refund,
  row,
  slots,
  syncStock,
  walletEntry,
} from "./vending/domain.js";
const key = "mock.vending.v2";
const listeners = new Set();
let cache;
function publish(db) {
  localStorage.setItem(key, JSON.stringify(db));
  cache = db;
  listeners.forEach((fn) => fn());
}
function snapshot() {
  if (!cache) {
    const raw = globalThis.localStorage?.getItem?.(key);
    try {
      cache = raw && JSON.parse(raw);
    } catch {
      cache = null;
    }
    if (!cache?.machines) cache = seed();
    for (const a of cache.alerts || []) {
      if (a.type === "dispense") a.message = a.message.replace(" Giao dịch đã được hoàn tiền.", "");
    }
  }
  return cache;
}
function refresh(event) {
  if (event.key === key || event.key === null) {
    cache = null;
    listeners.forEach((fn) => fn());
  }
}
function subscribe(fn) {
  if (!listeners.size) {
    const saved = localStorage.getItem(key);
    if (!saved) localStorage.setItem(key, JSON.stringify(snapshot()));
    else if (saved !== JSON.stringify(cache)) cache = null;
    window.addEventListener("storage", refresh);
  }
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
    if (!listeners.size) window.removeEventListener("storage", refresh);
  };
}
// Work on a private copy so a rejected line rolls back the entire document.
function commit(action) {
  const db = structuredClone(snapshot());
  const result = action(db);
  publish(db);
  return result;
}
function save(db, resource, data, unique = []) {
  const items = db[resource];
  const normalize = (v) =>
    String(v ?? "")
      .trim()
      .toLowerCase();
  for (const field of unique)
    check(
      !normalize(data[field]) ||
        !items.some((x) => x.id !== data.id && normalize(x[field]) === normalize(data[field])),
      resource === "machines" ? "Mã máy hoặc số serial đã tồn tại." : "Mã hoặc tên đã tồn tại.",
    );
  if (data.id) {
    const item = byId(items, data.id);
    check(item, "Không tìm thấy dữ liệu.");
    return Object.assign(item, data);
  }
  const item = row(db, data);
  items.unshift(item);
  return item;
}
function machine(db, data) {
  const old = byId(db.machines, data.id);
  if (data.shelves && old) {
    for (const s of slots(old).filter((s) => s.quantity)) {
      const next = slots(data).find((x) => x.code === s.code);
      check(
        next?.productId === s.productId && next.quantity === s.quantity,
        "Hãy thu hồi hàng trước khi đổi sản phẩm hoặc xóa ô " + s.code + ".",
      );
    }
  }
  const m = save(db, "machines", data, ["code", "serial"]);
  const currentCodes = new Set(slots(m).map((s) => s.code));
  for (const a of db.alerts) {
    if (a.machineId === m.id && ["low", "empty"].includes(a.type) && !currentCodes.has(a.slotCode))
      a.status = "RESOLVED";
  }
  for (const s of slots(m)) {
    check(
      Number.isSafeInteger(s.capacity) &&
        s.capacity > 0 &&
        Number.isSafeInteger(s.lowThreshold) &&
        s.lowThreshold >= 0 &&
        (s.priceOverride == null || (Number.isSafeInteger(s.priceOverride) && s.priceOverride > 0)) &&
        Number.isSafeInteger(s.quantity) &&
        s.quantity <= s.capacity &&
        s.quantity >= 0 &&
        (!s.quantity || s.productId),
      "Kiểm tra tồn và sức chứa ô " + s.code + ".",
    );
    syncStock(db, m, s);
  }
  for (const a of db.alerts.filter((x) => x.machineId === m.id && x.type === "offline" && m.status !== "OFFLINE"))
    a.status = "RESOLVED";
  if (
    m.status === "OFFLINE" &&
    !db.alerts.some((a) => a.machineId === m.id && a.type === "offline" && a.status !== "RESOLVED")
  )
    alert(db, m, "offline", m.name + " đang ngoại tuyến.");
  return m;
}
export const vendingMachineApi = {
  snapshot,
  subscribe,
  async list() {
    return snapshot().machines;
  },
  async getById(id) {
    const m = byId(snapshot().machines, id);
    check(m, "Không tìm thấy máy bán hàng.");
    return m;
  },
  async products() {
    return snapshot().products;
  },
  async create(data) {
    return commit((db) => machine(db, { ...data, active: true, lastSeenAt: null }));
  },
  async update(id, patch) {
    return commit((db) => machine(db, { id, ...patch }));
  },
  async saveProduct(data) {
    return commit((db) => {
      check(
        Number.isSafeInteger(data.price) && data.price > 0 && Number.isSafeInteger(data.cost) && data.cost >= 0,
        "Giá sản phẩm không hợp lệ.",
      );
      const stock = byId(db.products, data.id)?.stock ?? 0;
      const product = save(db, "products", { ...data, stock }, ["sku", "barcode"]);
      for (const m of db.machines)
        for (const s of slots(m).filter((s) => s.productId === product.id)) {
          s.productName = product.name;
          syncStock(db, m, s);
        }
    });
  },
  async saveCategory(data) {
    return commit((db) => save(db, "categories", data, ["name"]));
  },
  async remove(resource, id) {
    return commit((db) => {
      check(
        resource === "products"
          ? !byId(db.products, id).stock && !db.machines.some((m) => slots(m).some((s) => s.productId === id))
          : resource === "categories" && !db.products.some((p) => p.categoryId === id),
        "Không thể xóa dữ liệu đang sử dụng hoặc còn tồn kho.",
      );
      db[resource] = db[resource].filter((x) => x.id !== id);
    });
  },
  async stock(lines) {
    check(
      lines.length && lines.every((x) => ["RESTOCK", "IMPORT", "RETURN", "WASTE", "ADJUST"].includes(x.type)),
      "Loại phiếu không hợp lệ.",
    );
    return commit((db) => lines.forEach((line) => move(db, line)));
  },
  async purchase(data) {
    return commit((db) => purchase(db, data));
  },
  async refund(id, reason) {
    return commit((db) => refund(db, byId(db.orders, id), reason));
  },
  async saveCustomer(data) {
    return commit((db) => {
      const customer = save(db, "customers", data, ["code"]);
      if (!data.id) db.wallets.push({ id: customer.id, balance: 0 });
    });
  },
  async issue(customerId, code, replaceId) {
    return commit((db) => {
      const old = byId(db.cards, replaceId);
      check(
        byId(db.customers, customerId)?.active &&
          (!replaceId || (old?.customerId === customerId && old.status !== "REPLACED")),
        "Không thể phát hành thẻ.",
      );
      if (old) old.status = "REPLACED";
      return save(
        db,
        "cards",
        {
          customerId,
          code,
          walletId: customerId,
          allowed: old?.allowed ?? [],
          limit: old?.limit,
          status: "ACTIVE",
        },
        ["code"],
      );
    });
  },
  async card(id, patch) {
    return commit((db) => {
      check(byId(db.cards, id)?.status !== "REPLACED", "Thẻ đã thay thế.");
      save(db, "cards", { id, ...patch });
    });
  },
  async topUp(id, amount, method, note) {
    return commit((db) => {
      const card = byId(db.cards, id);
      check(
        card?.status === "ACTIVE" && byId(db.customers, card.customerId)?.active && amount > 0,
        "Kiểm tra thẻ, khách hàng và số tiền nạp.",
      );
      walletEntry(db, card, "TOP_UP", amount, method, note);
    });
  },
  async ticket(data) {
    return commit((db) => save(db, "tickets", data));
  },
  async alert(id, status) {
    return commit((db) => save(db, "alerts", { id, status }));
  },
  async settings(data) {
    return commit((db) => {
      db.settings = data;
    });
  },
  async reset() {
    publish(seed());
  },
};
