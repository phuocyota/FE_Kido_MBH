import { Link } from "react-router-dom";
import React, { useState } from "react";

import { Page, Panel, Table, Tag, Tabs, Button, Entity, Filters } from "../../components/Vending/common";
import {
  useDb,
  byId,
  day,
  today,
  date,
  slots,
  slotState,
  sum,
  revenue,
  money,
  options,
  locations,
  machineOptions,
  topMethods,
  useFilters,
  range,
  inventory,
  csv,
  PAYMENT_METHODS,
} from "../../components/Vending/common/helpers";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Refrigerator, Wallet, ShoppingCart, TriangleAlert } from "lucide-react";
import { MACHINE_STATUSES } from "../../components/Vending/vendingMachineUtils";
const groups = ["Theo ngày", "Theo máy", "Theo SKU", "Theo phương thức"];
function aggregate(db, orders, group) {
  const totals = new Map();
  for (const o of orders) {
    if (o.dispenseStatus !== "SUCCESS") continue;
    const name = [day(o.createdAt), byId(db.machines, o.machineId)?.code, o.sku, PAYMENT_METHODS[o.method]][group];
    const x = totals.get(name) || { name, quantity: 0, gross: 0, refunded: 0, net: 0 };
    x.quantity += o.quantity;
    x.gross += o.total;
    if (o.status === "REFUNDED") x.refunded += o.total;
    x.net = x.gross - x.refunded;
    totals.set(name, x);
  }
  return [...totals.values()].sort((a, b) => a.name.localeCompare(b.name));
}
function dailySeries(rows, { from, to }) {
  if (!from || !to) return rows;
  const end = Date.parse(to);
  const length = Math.min(366, Math.max(0, (end - Date.parse(from)) / 86400000 + 1));
  const amounts = new Map(rows.map((x) => [x.name, x.net]));
  return Array.from({ length }, (_, i) => {
    const name = day(end - (length - i - 1) * 86400000);
    return { name, net: amounts.get(name) ?? 0 };
  });
}
function Chart({ data, line }) {
  const Container = line ? AreaChart : BarChart;
  return (
    <div className="h-64 min-w-0">
      {data.length ? (
        <ResponsiveContainer width="100%" height="100%">
          <Container data={data} margin={{ top: 12, right: 20, left: 8 }}>
            <CartesianGrid vertical={false} stroke="#e2e8f0" />
            <XAxis
              dataKey="name"
              tickFormatter={(s) => (/^\d{4}-/.test(s) ? s.slice(5) : s)}
              fontSize={11}
              tickLine={false}
            />
            <YAxis
              tickFormatter={(v) => v / 1000 + "k"}
              fontSize={11}
              width={48}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip formatter={(v) => [money(v), "Doanh thu thuần"]} />
            {line ? (
              <Area type="monotone" dataKey="net" stroke="#2563eb" strokeWidth={2} fill="#dbeafe" />
            ) : (
              <Bar dataKey="net" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            )}
          </Container>
        </ResponsiveContainer>
      ) : (
        <p className="pt-20 text-center text-slate-500">Không có dữ liệu phù hợp</p>
      )}
    </div>
  );
}
function MachineChart({ machines }) {
  const items = ["ONLINE", "OFFLINE", "MAINTENANCE", "ERROR"]
    .map((k, i) => ({
      name: MACHINE_STATUSES[k],
      value: machines.filter((m) => m.status === k).length,
      color: ["#10b981", "#f43f5e", "#f59e0b", "#64748b"][i],
    }))
    .filter((x) => x.value);
  return (
    <Panel title="Tình trạng máy">
      <div className="relative h-44">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={items} dataKey="value" innerRadius={55} outerRadius={78}>
              {items.map((x) => (
                <Cell key={x.name} fill={x.color} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-content-center text-xl font-bold">
          {machines.length} máy
        </div>
      </div>
      {items.map((x) => (
        <div className="flex justify-between" key={x.name}>
          <span>
            <span style={{ color: x.color }}>●</span> {x.name}
          </span>
          <b>{x.value}</b>
        </div>
      ))}
    </Panel>
  );
}
export function Dashboard() {
  const db = useDb(),
    [group, set] = useState(0),
    [period, change] = useState(0),
    filter = useFilters({ from: today(6), to: today() });
  const machines = db.machines.filter(
    (m) => m.active && (!filter.values.location || m.location === filter.values.location),
  );
  const orders = db.orders.filter((o) => filter.matches(o)),
    success = orders.filter((o) => o.status === "SUCCESS");
  const low = machines.flatMap((m) =>
    slots(m)
      .filter((s) => ["low", "empty"].includes(slotState(db, s)))
      .map((s) => ({ m, s })),
  );
  low.sort((a, b) => a.s.quantity - b.s.quantity);
  const { location = "" } = filter.values;
  const transactions = "transactions?" + new URLSearchParams(filter.values);
  const alerts = "alerts?" + new URLSearchParams({ location, group: "stock", status: "pending" });
  const links = [
    "machines?" + new URLSearchParams({ location }),
    "transactions?" + new URLSearchParams({ location, from: today(), to: today() }),
    transactions + "&status=SUCCESS",
    alerts,
  ];
  const chart = aggregate(db, orders, [0, 1, 3][group]);
  const empty = low.filter((x) => !x.s.quantity).length;
  const cards = [
    [
      Refrigerator,
      "Máy đang hoạt động",
      machines.length,
      ["ONLINE", "OFFLINE", "MAINTENANCE"]
        .map((k) => machines.filter((m) => m.status === k).length + " " + MACHINE_STATUSES[k].toLowerCase())
        .join(" · "),
    ],
    [
      Wallet,
      "Doanh thu hôm nay",
      money(
        revenue(
          db.orders.filter(
            (o) =>
              day(o.createdAt) === today() && (!filter.values.location || o.location === filter.values.location),
          ),
        ),
      ),
      "Doanh thu thuần sau hoàn tiền",
    ],
    [
      ShoppingCart,
      "Đơn thành công",
      success.length,
      sum(
        orders.filter((o) => o.dispenseStatus === "SUCCESS"),
        "quantity",
      ) + " sản phẩm đã xuất",
    ],
    [TriangleAlert, "Ô cần tiếp hàng", low.length, empty + " hết hàng · " + (low.length - empty) + " sắp hết"],
  ];
  return (
    <Page
      title="Bảng điều khiển"
      description="Tổng quan doanh thu và tình trạng vận hành các điểm bán."
      actions={<Filters filter={filter} fields={[["location", "Tất cả địa điểm", locations(db)], ...range]} />}
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([icon, label, value, detail], i) => {
          const Icon = icon;
          return (
            <Link
              to={"/vending/" + links[i]}
              key={label}
              className="erp-stat space-y-2 hover:ring-1 hover:ring-blue-300"
            >
              <Icon
                size={32}
                className={
                  "rounded-lg p-1.5 " +
                  [
                    "bg-blue-50 text-blue-600",
                    "bg-emerald-50 text-emerald-600",
                    "bg-violet-50 text-violet-600",
                    "bg-orange-50 text-orange-600",
                  ][i]
                }
              />
              <div className="text-sm font-medium text-slate-500">{label}</div>
              <div className="text-2xl font-bold text-slate-900">{value}</div>
              <p className="text-xs text-slate-500">{detail}</p>
            </Link>
          );
        })}
      </div>
      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <Panel
          title="Doanh thu"
          action={
            <Tabs
              items={["7 ngày", "30 ngày"]}
              value={period}
              onChange={(i) => {
                change(i);
                filter.set({ ...filter.values, from: today(i ? 29 : 6), to: today() });
              }}
            />
          }
        >
          <Tabs items={["Theo ngày", "Theo máy", "Thanh toán"]} value={group} onChange={set} />
          <Chart data={group ? chart : dailySeries(chart, filter.values)} line={!group} />
        </Panel>
        <MachineChart machines={machines} />
        <Panel
          title="Giao dịch gần đây"
          action={
            <Button small to={transactions}>
              Xem tất cả
            </Button>
          }
        >
          <Table
            paginate={false}
            rows={orders.slice(0, 5)}
            columns={{
              "Sản phẩm": (o) => (
                <Button small to={"transactions/" + o.id}>
                  {o.productName}
                </Button>
              ),
              "Máy bán hàng": (o) => (
                <Entity kind="machines" id={o.machineId}>
                  {byId(db.machines, o.machineId)?.name}
                </Entity>
              ),
              "Số tiền": (o) => money(o.total),
              "Trạng thái": (o) => <Tag value={o.status} />,
              "Thời gian": (o) => date(o.createdAt),
            }}
          />
        </Panel>
        <Panel
          title="Cảnh báo tồn kho"
          action={
            <Button small to={alerts}>
              Xem tất cả
            </Button>
          }
        >
          {low.length
            ? low.slice(0, 5).map(({ m, s }) => (
                <div
                  className="flex items-center justify-between border-b border-slate-100 pb-3"
                  key={m.id + s.code}
                >
                  <div>
                    <Button small to={"inventory/restock?machineId=" + m.id + "&slotCode=" + s.code}>
                      {s.productName}
                    </Button>
                    <p className="text-xs text-slate-500">
                      {m.code} · {s.code}
                    </p>
                  </div>
                  <Tag value={slotState(db, s)}>{s.quantity ? "Còn " + s.quantity : "Hết hàng"}</Tag>
                </div>
              ))
            : "Không có cảnh báo"}
        </Panel>
      </div>
    </Page>
  );
}
const tabs = ["Doanh thu", "Tồn kho", "Nạp tiền", "Hoàn tiền"];
function Report({ tab }) {
  const db = useDb(),
    filter = useFilters(tab === 1 ? {} : { from: today(29), to: today() }),
    [group, set] = useState(0);
  const machine = ["machineId", "Máy bán hàng", machineOptions(db)],
    product = ["productId", "Sản phẩm", options(db.products)];
  const fields =
    tab === 1
      ? [machine, product]
      : tab === 2
      ? [
          ...range,
          ["method", "Phương thức nạp", topMethods],
          ["cardId", "Thẻ nội bộ", options(db.cards, (c) => c.code)],
        ]
      : [...range, machine, ["method", "Phương thức", PAYMENT_METHODS], product];
  let rows, columns, total;
  if (tab === 0) {
    rows = aggregate(
      db,
      db.orders.filter((o) => filter.matches(o)),
      group,
    );
    columns = {
      [groups[group]]: "name",
      "Đã xuất": "quantity",
      "Doanh số gộp": "gross",
      "Đã hoàn": "refunded",
      "Doanh thu thuần": "net",
    };
  } else if (tab === 1) {
    rows = inventory(db, filter.values.machineId)
      .filter((p) => !filter.values.productId || p.id === filter.values.productId)
      .map((p) => ({
        ...p,
        machine: byId(db.machines, filter.values.machineId)?.code || "Tất cả máy",
        all: p.stock + p.inMachines,
      }));
    columns = {
      SKU: "sku",
      "Sản phẩm": "name",
      "Đơn vị": "unit",
      "Kho tổng": "stock",
      Máy: "machine",
      "Tồn tại máy": "inMachines",
      "Tổng tồn": "all",
    };
  } else if (tab === 2) {
    rows = db.walletTransactions
      .filter((t) => t.type === "TOP_UP" && filter.matches(t))
      .map((t) => ({
        ...t,
        code: byId(db.cards, t.cardId)?.code,
        method: topMethods[t.method],
        time: date(t.createdAt),
      }));
    columns = {
      "Mã giao dịch": "id",
      "Mã thẻ": "code",
      "Số tiền": "amount",
      Trước: "before",
      Sau: "after",
      "Phương thức": "method",
      "Thao tác bởi": "operator",
      "Ghi chú": "note",
      "Thời gian": "time",
    };
    total = "Tổng nạp";
  } else {
    rows = db.refunds
      .map((r) => ({ ...byId(db.orders, r.orderId), ...r, time: date(r.createdAt) }))
      .filter((r) => filter.matches(r))
      .map((r) => ({ ...r, method: PAYMENT_METHODS[r.method] }));
    columns = {
      "Mã hoàn": "id",
      "Mã đơn": "orderId",
      "Phương thức": "method",
      "Số tiền": "amount",
      "Lý do": "reason",
      "Ngày hoàn": "time",
    };
    total = "Tổng theo ngày hoàn";
  }
  const display = Object.fromEntries(
    Object.entries(columns).map(([label, k]) => [
      label,
      ["gross", "refunded", "net", "amount", "before", "after"].includes(k)
        ? (x) => money(x[k])
        : k === "orderId"
        ? (x) => (
            <Button small to={"transactions/" + x.orderId}>
              {x.orderId}
            </Button>
          )
        : k === "code"
        ? (x) => <Entity kind="cards" id={x.cardId} />
        : k,
    ]),
  );
  return (
    <>
      <Filters filter={filter} fields={fields}>
        <Button
          primary
          onClick={() =>
            csv(tabs[tab], [Object.keys(columns), ...rows.map((x) => Object.values(columns).map((k) => x[k]))])
          }
        >
          Xuất CSV
        </Button>
      </Filters>
      {!tab && (
        <>
          <Tabs items={groups} value={group} onChange={set} />
          <b>Doanh thu thuần {groups[group].toLowerCase()}</b>
          <p className="text-xs text-slate-500">Hoàn tiền được tính vào ngày bán của đơn đã xuất hàng.</p>
          <Chart data={rows} />
        </>
      )}
      {total && (
        <h3 className="font-bold">
          {total} · {money(sum(rows, "amount"))}
        </h3>
      )}
      <Table key={JSON.stringify(filter.values) + group} rows={rows} columns={display} />
    </>
  );
}
export function Reports() {
  const [tab, set] = useState(0);
  return (
    <Page title="Báo cáo" description="Phân tích doanh thu, tồn kho, nạp tiền và hoàn tiền.">
      <Panel>
        <Tabs items={tabs} value={tab} onChange={set} />
        <Report key={tab} tab={tab} />
      </Panel>
    </Page>
  );
}
