import React, { useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import {
  Page,
  Panel,
  Table,
  Tag,
  Button,
  Entity,
  Filters,
  Form,
  Modal,
  Facts,
  Missing,
} from "../../components/Vending/common";
import {
  useDb,
  api,
  byId,
  date,
  money,
  locations,
  machineOptions,
  status,
  useFilters,
  range,
  PAYMENT_METHODS,
} from "../../components/Vending/common/helpers";

function orderFields(db, o) {
  return {
    "Máy bán hàng": (
      <Entity kind="machines" id={o.machineId}>
        {byId(db.machines, o.machineId)?.name}
      </Entity>
    ),
    "Địa điểm lúc bán": o.location,
    "Sản phẩm lúc bán": o.productName,
    SKU: o.sku,
    "Ô hàng": o.slotCode,
    "Số lượng": o.quantity,
    "Đơn giá lúc bán": money(o.total),
    "Giá vốn lúc bán": money(o.cost),
    "Tổng tiền": money(o.total),
    "Phương thức": PAYMENT_METHODS[o.method],
    "Khách hàng": (
      <Entity kind="customers" id={o.customerId}>
        {byId(db.customers, o.customerId)?.name}
      </Entity>
    ),
    Thẻ: <Entity kind="cards" id={o.cardId} />,
    "Thanh toán": <Tag value={o.paymentStatus} />,
    "Xuất hàng": (
      <Tag value={o.dispenseStatus}>
        {o.dispenseStatus === "SUCCESS" ? "Đã xuất hàng" : o.dispenseStatus === "FAILED" ? "Lỗi xuất hàng" : null}
      </Tag>
    ),
    "Trạng thái": <Tag value={o.status} />,
  };
}
function OrderDetails({ o }) {
  const db = useDb(),
    id = o.id,
    refund = db.refunds.find((r) => r.orderId === id);
  return (
    <div className="space-y-4">
      {" "}
      <Panel>
        <Facts data={{ "Mã đơn": id, ...orderFields(db, o) }} />
      </Panel>
      <Panel title="Tiến trình giao dịch">
        <ol className="ml-3 list-disc space-y-4 marker:text-blue-500">
          <li>Tạo đơn · {date(o.createdAt)}</li>
          <li>
            Thanh toán {o.paymentStatus === "FAILED" ? "thất bại" : "thành công"} · {date(o.createdAt)}
          </li>
          {o.dispenseStatus !== "NOT_ATTEMPTED" && (
            <li>
              {orderFields(db, o)["Xuất hàng"]} · {date(o.createdAt)}
            </li>
          )}
          {refund && (
            <li>
              Hoàn {money(refund.amount)} · {refund.reason} · {date(refund.createdAt)}
            </li>
          )}
        </ol>
      </Panel>
    </div>
  );
}
export function Orders({ rows }) {
  const db = useDb(),
    [selected, select] = useState(null);
  const current = byId(db.orders, selected);
  return (
    <>
      <Table
        rows={rows}
        prepare={(o) => ({ ...o, details: orderFields(db, o) })}
        columns={{
          "Mã đơn": (o) => (
            <Entity kind="transactions" id={o.id}>
              {o.id}
            </Entity>
          ),
          "Máy / địa điểm": (o) => (
            <>
              {o.details["Máy bán hàng"]}
              <div>{o.location}</div>
            </>
          ),
          "Sản phẩm / ô": (o) => (
            <>
              {o.productName}
              <div className="text-xs text-slate-500">
                {o.sku} · {o.slotCode}
              </div>
            </>
          ),
          "Khách / thẻ": (o) => (
            <>
              {o.details["Khách hàng"]}
              <div>{o.details["Thẻ"]}</div>
            </>
          ),
          "Phương thức": (o) => PAYMENT_METHODS[o.method],
          "Số tiền": (o) => money(o.total),
          "Thanh toán": (o) => <Tag value={o.paymentStatus} />,
          "Xuất hàng": (o) => o.details["Xuất hàng"],
          "Trạng thái đơn": (o) => <Tag value={o.status} />,
          "Thời gian": (o) => date(o.createdAt),
          "Thao tác": (o) => (
            <Button small onClick={() => select(o.id)}>
              Xem nhanh
            </Button>
          ),
        }}
      />
      {current && (
        <Modal title={"Đơn " + current.id} close={() => select(null)}>
          <OrderDetails o={current} />
          <div className="mt-4 flex justify-end">
            <Button primary to={"transactions/" + current.id}>
              Mở chi tiết
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
export function Transactions() {
  const db = useDb(),
    [params] = useSearchParams(),
    filter = useFilters(
      Object.fromEntries(
        ["machineId", "from", "to", "status", "method", "location"].map((k) => [k, params.get(k) || ""]),
      ),
    );
  return (
    <Page title="Giao dịch" description="Tra cứu đơn mua, kết quả thanh toán, xuất hàng và hoàn tiền.">
      <Panel>
        <Filters
          filter={filter}
          fields={[
            ["q", "Tìm mã đơn, SKU, mã thẻ…"],
            ...range,
            ["machineId", "Máy bán hàng", machineOptions(db)],
            ["location", "Địa điểm", locations(db)],
            ["method", "Phương thức", PAYMENT_METHODS],
            [
              "status",
              "Trạng thái",
              { SUCCESS: status.SUCCESS, REFUNDED: status.REFUNDED, FAILED: status.FAILED },
            ],
          ]}
        />
        <Orders
          key={JSON.stringify(filter.values)}
          rows={db.orders.filter((o) =>
            filter.matches(o, [o.id, o.sku, o.productName, byId(db.cards, o.cardId)?.code]),
          )}
        />
      </Panel>
    </Page>
  );
}
export function Transaction() {
  const { id } = useParams(),
    db = useDb(),
    o = byId(db.orders, id);
  const [show, set] = useState(false),
    close = () => set(false);
  if (!o) return <Missing />;
  return (
    <Page
      title={"Đơn " + id}
      description={byId(db.machines, o.machineId)?.name + " · " + date(o.createdAt)}
      actions={
        <>
          <Button to="transactions">Về giao dịch</Button>
          {o.status === "SUCCESS" && (
            <Button danger onClick={() => set(true)}>
              Hoàn tiền
            </Button>
          )}
        </>
      }
    >
      <OrderDetails o={o} />
      {show && (
        <Modal title="Hoàn tiền toàn phần" close={close}>
          <Form
            fields={[["reason", "Lý do hoàn tiền", "textarea"]]}
            submit="Xác nhận hoàn tiền"
            save={(x) => api.refund(id, x.reason)}
            close={close}
          >
            Khoản hoàn {money(o.total)} được ghi vào lịch sử giao dịch. Tồn kho giữ nguyên vì khách đã nhận hàng.
          </Form>
        </Modal>
      )}
    </Page>
  );
}
