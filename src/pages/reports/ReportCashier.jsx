import React, { useCallback, useState } from "react";
import { ChevronDown } from "lucide-react";
import { reportApi } from "../../api";
import PageHeader from "../../components/Management/PageHeader";
import OrderDetailModal from "../../components/Orders/OrderDetailModal";
import { getVietnamDateKey } from "../../components/reports/reportEndDay/reportData";
import { Button, Input, Panel, Table } from "../../components/Vending/common/ui";
import { useResource } from "../Vending/resources";

const actionLabels = {
  CREATE: "Tạo đơn",
  PAYMENT: "Thu tiền",
  COMPLETE: "Giao đơn",
  CANCEL: "Hủy đơn",
  REFUND: "Hoàn tiền",
  UPDATE: "Cập nhật trạng thái",
};

const time = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  hour: "2-digit",
  minute: "2-digit",
});
const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });

function Cashier({ cashier, defaultExpanded, onOpen }) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const columns = {
    "Mã đơn": (order) => <Button small onClick={() => onOpen(order.id)}>{order.orderCode}</Button>,
    "Khách hàng": (order) => <span className="whitespace-normal break-words">{order.customerName || "Khách lẻ"}</span>,
    "Thao tác": (order) => order.actions.map(({ action, at }, index) => (
      <div key={index}>
        {actionLabels[action]} <span className="tabular-nums text-slate-500">{time.format(new Date(at))}</span>
      </div>
    )),
    "Tổng tiền": (order) => <strong>{money.format(order.totalAmount)}</strong>,
  };

  return (
    <Panel>
      <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}
        className="flex w-full cursor-pointer items-center gap-3 text-left">
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
          <strong className="min-w-0 break-words">{cashier.name}</strong>
          <span className="rounded-full bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700">
            {cashier.orderCount} đơn
          </span>
          <span className="w-full text-slate-500 tabular-nums sm:ml-auto sm:w-auto">
            {time.format(new Date(cashier.firstAt))} – {time.format(new Date(cashier.lastAt))}
          </span>
        </span>
        <ChevronDown aria-hidden="true" size={18} className={expanded ? "rotate-180" : ""} />
      </button>
      {expanded && (
        <div className="max-md:[&_thead]:hidden max-md:[&_tr]:grid max-md:[&_tr]:py-2 max-md:[&_td]:min-w-0 max-md:[&_td]:px-1 max-md:[&_td]:py-1">
          <Table rows={cashier.orders} columns={columns} paginate={false} />
        </div>
      )}
    </Panel>
  );
}

export default function ReportCashier() {
  const today = getVietnamDateKey();
  const [day, setDay] = useState(today);
  const [orderId, setOrderId] = useState(null);
  const report = useResource(useCallback(() => reportApi.getCashierOrders(day, day), [day]));
  const cashiers = report.data?.cashiers;

  return (
    <div className="erp-page space-y-4 text-sm">
      <PageHeader title="Thu ngân theo ngày" />
      <div className="max-w-xs">
        <Input label="Ngày" type="date" value={day} max={today}
          onChange={(value) => value && value <= today && setDay(value)} />
      </div>
      {report.loading ? <p role="status">Đang tải…</p> : report.error ? (
        <div role="alert" className="space-y-2 break-words text-red-700">
          <p>{report.error}</p>
          <Button onClick={report.retry}>Thử lại</Button>
        </div>
      ) : cashiers.length ? cashiers.map((cashier) => (
        <Cashier key={cashier.id} cashier={cashier} defaultExpanded={cashiers.length === 1} onOpen={setOrderId} />
      )) : (
        <Panel>Không có thu ngân nào thao tác đơn trong ngày này.</Panel>
      )}
      {orderId != null && <OrderDetailModal orderId={orderId} onClose={() => setOrderId(null)} />}
    </div>
  );
}
