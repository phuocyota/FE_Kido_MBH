import ProductImage from "../../components/Vending/ProductImage";
import React, { useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import {
  Page,
  Panel,
  Table,
  Tag,
  Tabs,
  Button,
  Entity,
  Filters,
  Form,
  Input,
  Modal,
  Facts,
  Missing,
} from "../../components/Vending/common";
import {
  useDb,
  api,
  byId,
  date,
  slots,
  slotState,
  fill,
  revenue,
  money,
  options,
  locations,
  useFilters,
  run,
  PAYMENT_METHODS,
} from "../../components/Vending/common/helpers";

import { Refrigerator } from "lucide-react";
import { MACHINE_STATUSES } from "../../components/Vending/vendingMachineUtils";
import { Orders } from "./Transactions";
import { Movements } from "./Inventory";
import { AlertsTable, Tickets, AdImage } from "./Operations";
import Controls, { Payment } from "../../components/Vending/Controls";
function Progress({ m }) {
  return (
    <div className="flex items-center gap-2">
      <progress className="h-2 min-w-16 flex-1 accent-blue-600" value={fill(m)} max={100} />
      {fill(m)}%
    </div>
  );
}
export function Machines() {
  const db = useDb(),
    [view, set] = useState(0),
    [params] = useSearchParams(),
    filter = useFilters({ location: params.get("location") || "" });
  const rows = db.machines.filter((m) =>
    filter.matches({ ...m, status: m.active ? m.status : "INACTIVE" }, [m.name, m.code, m.serial, m.branchName]),
  );
  const columns = {
    "Máy bán hàng": (m) => (
      <div className="flex items-center gap-2">
        <Refrigerator className="text-blue-500" size={22} />
        <div>
          <Entity kind="machines" id={m.id}>
            {m.name}
          </Entity>
          <div className="text-xs text-slate-500">{m.code}</div>
        </div>
      </div>
    ),
    "Địa điểm": (m) => (
      <>
        {m.location}
        {m.location !== m.branchName && <div>{m.branchName}</div>}
      </>
    ),
    "Model / Serial": (m) => (
      <>
        {m.model}
        <div>{m.serial}</div>
      </>
    ),
    "Kết nối": (m) => <Tag value={m.active ? m.status : "INACTIVE"} />,
    "Lấp đầy": (m) => <Progress m={m} />,
    "Doanh thu thuần": (m) => money(revenue(db.orders.filter((o) => o.machineId === m.id))),
    "Đồng bộ cuối": (m) => date(m.lastSeenAt),
    "Thao tác": (m) => (
      <Button small to={"machines/" + m.id + "/edit"}>
        Sửa
      </Button>
    ),
  };
  return (
    <Page
      title="Máy bán hàng"
      description="Theo dõi trạng thái và cấu hình từng điểm bán."
      actions={
        <Button primary to="machines/new">
          + Thêm máy
        </Button>
      }
    >
      <Panel>
        <Filters
          filter={filter}
          fields={[
            ["q", "Tìm tên, mã máy, serial…"],
            ["status", "Trạng thái", MACHINE_STATUSES],
            ["location", "Địa điểm", locations(db)],
          ]}
        >
          <Tabs items={["Bảng", "Thẻ"]} value={view} onChange={set} />
        </Filters>
        {view ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {rows.map((m) => (
              <Panel key={m.id} title={columns["Máy bán hàng"](m)} action={columns["Thao tác"](m)}>
                {columns["Kết nối"](m)}
                <p>
                  {m.location} · {m.model} · {m.serial}
                </p>
                <Progress m={m} />
                <p>Doanh thu thuần {columns["Doanh thu thuần"](m)}</p>Đồng bộ cuối {date(m.lastSeenAt)}
              </Panel>
            ))}
          </div>
        ) : (
          <Table key={JSON.stringify(filter.values)} rows={rows} columns={columns} />
        )}
      </Panel>
    </Page>
  );
}
function Grid({ m, choose, selected, filter, simulator }) {
  const db = useDb();
  return (
    <div className="space-y-3 rounded-xl bg-slate-100 p-3">
      <b>Mặt trước máy bán hàng</b>
      {m.shelves.map((shelf) => (
        <div key={shelf.label}>
          <h3 className="mb-2 text-xs font-semibold">Tầng {shelf.label}</h3>
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            {shelf.slots.map((s) => {
              const state = slotState(db, s),
                p = byId(db.products, s.productId);
              if (filter && filter !== state) return null;
              return (
                <button
                  type="button"
                  key={s.code}
                  disabled={simulator && !["available", "low"].includes(state)}
                  aria-pressed={selected === s.code}
                  className="flex cursor-pointer flex-col gap-2 rounded-lg border border-slate-200 bg-white p-3 text-left text-xs hover:border-blue-400 aria-pressed:ring-2 aria-pressed:ring-blue-500 disabled:cursor-default disabled:opacity-60"
                  onClick={() => choose(s.code)}
                >
                  <div className="flex w-full flex-wrap items-center justify-between">
                    <b>{s.code}</b>
                    <Tag value={state} />
                  </div>
                  {p ? <ProductImage large image={p.image} /> : <span className="h-14" />}
                  {p?.name || "Ô trống"}
                  <b>{p ? money(s.priceOverride ?? p.price) : "—"}</b>
                  <span>
                    Tồn {s.quantity}/{s.capacity}
                  </span>
                  <progress
                    max={s.capacity}
                    value={s.quantity}
                    className={"h-2 w-full " + (state === "low" ? "accent-amber-500" : "accent-emerald-500")}
                  />
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
function Shelves({ m }) {
  const db = useDb(),
    [code, set] = useState(""),
    [filter, change] = useState(""),
    close = () => set("");
  const s = slots(m).find((x) => x.code === code),
    path = "inventory/restock?machineId=" + m.id + "&slotCode=" + code;
  const last = db.stockMovements.find((x) => x.machineId === m.id && x.slotCode === code && x.type === "RESTOCK");
  return (
    <>
      <div className="flex flex-wrap items-end gap-3">
        <Input
          label="Trạng thái ô"
          optional
          value={filter}
          onChange={change}
          type={{
            available: "Còn hàng",
            low: "Sắp hết",
            empty: "Hết hàng",
            inactive: "Ngừng bán",
            unassigned: "Chưa gán",
          }}
        />
        <Button to={path}>Tiếp hàng</Button>
      </div>
      <Grid m={m} choose={set} filter={filter} />
      {s && (
        <Modal title={"Cấu hình ô " + code} close={close}>
          <p className="mb-4">
            Tồn hiện tại {s.quantity}/{s.capacity} · Tiếp hàng gần nhất {last ? date(last.createdAt) : "—"}
          </p>
          <Form
            initial={s}
            fields={[
              ["productId", "Sản phẩm", options(db.products), { optional: true, disabled: !!s.quantity }],
              ["capacity", "Sức chứa", "number", { min: Math.max(1, s.quantity) }],
              ["lowThreshold", "Ngưỡng cảnh báo", "number", { min: 0 }],
              ["priceOverride", "Giá bán riêng (VNĐ)", "number", { min: 1, optional: true }],
              ["motorError", "Động cơ báo lỗi", "checkbox"],
              ["active", "Cho phép bán", "checkbox"],
            ]}
            save={(x) =>
              api.update(m.id, {
                shelves: m.shelves.map((h) => ({
                  ...h,
                  slots: h.slots.map((a) =>
                    a.code === code
                      ? {
                          ...x,
                          priceOverride: x.priceOverride || null,
                          productName: byId(db.products, x.productId)?.name,
                        }
                      : a,
                  ),
                })),
              })
            }
            close={close}
            submit="Lưu cấu hình ô"
          >
            <div className="flex gap-2">
              <Button to={path}>Tiếp hàng</Button>
              <Button to={path + "&type=RETURN"}>Thu hồi</Button>
            </div>
          </Form>
          <h3 className="my-3 font-bold">Giao dịch gần đây</h3>
          {db.orders
            .filter((o) => o.machineId === m.id && o.slotCode === code)
            .slice(0, 5)
            .map((o) => (
              <div key={o.id}>
                <Button small to={"transactions/" + o.id}>
                  {o.id} · {date(o.createdAt)} · {money(o.total)}
                </Button>
              </div>
            ))}
        </Modal>
      )}
    </>
  );
}
export function Machine() {
  const { id } = useParams(),
    db = useDb(),
    m = byId(db.machines, id),
    [params, set] = useSearchParams();
  if (!m) return <Missing />;
  const tab = Number(params.get("tab")) || 0,
    orders = db.orders.filter((o) => o.machineId === id),
    alerts = db.alerts.filter((a) => a.machineId === id),
    path = "machines/" + id;
  const { INACTIVE, ...states } = MACHINE_STATUSES;
  return (
    <Page
      title={m.name}
      description={[m.code, m.branchName, m.location !== m.branchName && m.location].filter(Boolean).join(" · ")}
      actions={
        <>
          <Tag value={m.active ? m.status : "INACTIVE"} />
          <Button to={path + "/edit"}>Sửa cấu hình</Button>
          <Button primary to={path + "/simulator"}>
            Mô phỏng mua hàng
          </Button>
        </>
      }
    >
      <Panel>
        <Tabs
          items={[
            "Tổng quan",
            "Điều khiển TCN",
            "Kệ sản phẩm",
            "Thanh toán",
            "Lịch sử mua hàng",
            "Lịch sử tiếp hàng",
            "Bảo trì & sự cố",
            "Cài đặt",
          ]}
          value={tab}
          onChange={(i) => set({ tab: i })}
        />
        {tab === 0 && (
          <>
            <Facts
              data={{
                "Mã máy": m.code,
                "Địa điểm": m.location,
                Model: m.model,
                Serial: m.serial,
                "Phụ trách": m.manager,
                "Đồng bộ cuối": date(m.lastSeenAt),
                "Số ô": slots(m).length,
                "Doanh thu thuần": money(revenue(orders)),
                "Cảnh báo đang mở": alerts.filter((a) => a.status !== "RESOLVED").length,
                "Thanh toán": m.paymentMethods.map((k) => PAYMENT_METHODS[k]).join(", "),
              }}
            />
            Mức lấp đầy
            <Progress m={m} />
          </>
        )}
        {tab === 1 && <Controls m={m} onTab={(i) => set({ tab: i })} />}
        {tab === 2 && <Shelves m={m} />}
        {tab === 3 && <Payment m={m} />}
        {tab === 4 && <Orders rows={orders} />}
        {tab === 5 && (
          <Movements rows={db.stockMovements.filter((x) => x.machineId === id && x.type !== "SALE")} />
        )}
        {tab === 6 && (
          <>
            <Panel
              title="Phiếu bảo trì"
              action={
                <Button small to={"maintenance?machineId=" + id}>
                  Quản lý phiếu
                </Button>
              }
            >
              <Tickets rows={db.tickets.filter((t) => t.machineId === id)} />
            </Panel>
            <Panel title="Cảnh báo tại máy">
              <AlertsTable rows={alerts} />
            </Panel>
          </>
        )}
        {tab === 7 && (
          <div className="flex flex-wrap items-end gap-3">
            <Input
              label="Trạng thái vận hành mô phỏng"
              type={states}
              value={m.status}
              onChange={(status) => status && run(() => api.update(id, { status }))}
            />
            <Button
              danger={m.active}
              onClick={() =>
                confirm("Thay đổi trạng thái hoạt động của máy?") &&
                run(() => api.update(id, { active: !m.active }))
              }
            >
              {m.active ? "Ngừng hoạt động" : "Kích hoạt"}
            </Button>
          </div>
        )}
      </Panel>
    </Page>
  );
}
export function Simulator() {
  const db = useDb(),
    { id } = useParams(),
    m = byId(db.machines, id),
    [code, set] = useState(""),
    [order, result] = useState(null);
  if (!m) return <Missing />;
  const ready = m.active && m.status === "ONLINE" && !m.exited && m.paymentMethods.length > 0;
  const available = slots(m).filter((s) => ["available", "low"].includes(slotState(db, s)));
  const choices = Object.fromEntries(
    available.map((s) => [
      s.code,
      s.code + " · " + s.productName + " · " + money(s.priceOverride ?? byId(db.products, s.productId).price),
    ]),
  );
  return (
    <Page
      title="Mô phỏng mua hàng"
      description={m.code + " · " + m.name + " · " + m.location}
      actions={<Button to={"machines/" + id}>Về chi tiết máy</Button>}
    >
      {m.ad && <AdImage url={m.ad} />}
      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <Grid m={m} choose={set} selected={code} simulator />
        <Panel title="Giỏ hàng mô phỏng">
          {!ready && (
            <p role="alert" className="rounded-lg bg-amber-50 p-3 text-amber-800">
              Máy cần trực tuyến, ứng dụng đang chạy và có phương thức thanh toán.
            </p>
          )}
          {!available.length && <p>Máy không còn sản phẩm đang bán.</p>}
          <Input label="Sản phẩm đang bán" type={choices} value={code} onChange={set} />
          <Form
            initial={{ method: m.paymentMethods[0], scenario: "SUCCESS" }}
            fields={[
              ["method", "Thanh toán", Object.fromEntries(m.paymentMethods.map((k) => [k, PAYMENT_METHODS[k]]))],
              [
                "scenario",
                "Kịch bản",
                { SUCCESS: "Thành công", FAILED: "Thanh toán thất bại", ERROR: "Đã thanh toán, lỗi xuất hàng" },
              ],
            ]}
            save={async (x) => {
              const o = await api.purchase({ ...x, machineId: id, slotCode: code });
              result(o.id);
              set("");
            }}
            disabled={!ready || !choices[code]}
            submit="Xác nhận mua hàng"
          >
            {(x, update) =>
              x.method === "INTERNAL_CARD" && (
                <Input
                  label="Thẻ nội bộ"
                  type={options(
                    db.cards.filter(
                      (c) =>
                        c.status === "ACTIVE" &&
                        byId(db.customers, c.customerId)?.active &&
                        (!c.allowed.length || c.allowed.includes(id)),
                    ),
                    (c) =>
                      c.code +
                      " · " +
                      byId(db.customers, c.customerId).name +
                      " · " +
                      money(byId(db.wallets, c.walletId).balance),
                  )}
                  value={x.cardId}
                  onChange={(cardId) => update({ ...x, cardId })}
                />
              )
            }
          </Form>
          {order && (
            <div className="space-x-2">
              <Button small to={"transactions/" + order}>
                {order}
              </Button>
              <Tag value={byId(db.orders, order)?.status}>
                {
                  {
                    SUCCESS: "Đã xuất hàng thành công",
                    REFUNDED: "Xuất hàng lỗi. Đã hoàn tiền.",
                    FAILED: "Thanh toán thất bại",
                  }[byId(db.orders, order)?.status]
                }
              </Tag>
            </div>
          )}
        </Panel>
      </div>
    </Page>
  );
}
