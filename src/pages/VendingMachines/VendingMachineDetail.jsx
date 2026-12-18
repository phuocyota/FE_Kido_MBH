import React, { useEffect, useState } from "react";
import { ArrowLeft, Pencil, Power } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { vendingMachineApi } from "../../api/vendingMachineApi";
import PageHeader from "../../components/Management/PageHeader";
import { MachineStatusBadge, MockBadge, ShelfGrid } from "../../components/VendingMachines/VendingMachineDisplay";
import {
  MACHINE_PATH, PAYMENT_METHODS, PRIMARY_BUTTON, SECONDARY_BUTTON, currency, formatDateTime,
} from "../../components/VendingMachines/vendingMachineUtils";

const TRANSACTION_COLUMNS = ["Thời gian", "Ô", "Sản phẩm", "Thanh toán", "Số tiền"];

function RecentTransactions({ transactions }) {
  return (
    <section className="erp-panel min-w-0 overflow-hidden">
      <h2 className="border-b border-slate-100 px-4 py-3 font-semibold text-slate-900">Giao dịch gần đây</h2>
      {transactions.length ? (
        <div className="overflow-x-auto">
          <table className="erp-data-table min-w-[520px] text-left">
            <thead>
              <tr>{TRANSACTION_COLUMNS.map((label) => <th key={label} scope="col">{label}</th>)}</tr>
            </thead>
            <tbody>
              {transactions.map((item) => (
                <tr key={item.id} className="border-t border-slate-100">
                  <td className="p-3">{formatDateTime(item.occurredAt)}</td>
                  <td className="p-3 font-semibold">{item.slotCode}</td>
                  <td className="p-3">{item.productName}</td>
                  <td className="p-3">{PAYMENT_METHODS[item.paymentMethod]}</td>
                  <td className="p-3 font-semibold">{currency.format(item.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="p-4 text-sm text-slate-500">Chưa có giao dịch.</p>}
    </section>
  );
}

function MachineAlerts({ alerts }) {
  return (
    <section className="erp-panel min-w-0">
      <h2 className="border-b border-slate-100 px-4 py-3 font-semibold text-slate-900">Cảnh báo</h2>
      {alerts.length ? (
        <ul className="divide-y divide-slate-100 px-4">
          {alerts.map((alert) => (
            <li key={alert.id} className="py-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${alert.severity === "ERROR" ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-800"}`}>{alert.title}</span>
                <span className="text-xs text-slate-500">{formatDateTime(alert.occurredAt)}</span>
              </div>
              <p className="mt-1.5">{alert.description}</p>
            </li>
          ))}
        </ul>
      ) : <p className="p-4 text-sm text-slate-500">Chưa có cảnh báo.</p>}
    </section>
  );
}

function MachineDetail({ id }) {
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const machine = result?.machine;

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      vendingMachineApi.getById(id),
      vendingMachineApi.listTransactions(id),
      vendingMachineApi.listAlerts(id),
    ]).then(([machine, transactions, alerts]) => {
      if (!cancelled) setResult({ machine, transactions, alerts });
    }).catch((error) => {
      if (!cancelled) setResult({ error: error.message === "Không tìm thấy máy bán hàng."
        ? error.message
        : "Không thể tải thông tin máy bán hàng." });
    });
    return () => { cancelled = true; };
  }, [id]);

  const toggleActive = async () => {
    const active = !machine.active;
    try {
      setSaving(true);
      const updated = await vendingMachineApi.setActive(id, active);
      setResult((current) => ({ ...current, machine: updated }));
      toast.success(active ? "Đã kích hoạt máy bán hàng." : "Đã ngừng hoạt động máy bán hàng.");
    } catch {
      toast.error("Không thể cập nhật trạng thái máy bán hàng.");
    } finally {
      setSaving(false);
    }
  };

  const info = machine && [
    ["Canteen", machine.branchName],
    ["Mã máy", machine.code],
    ["Địa điểm", machine.location],
    ["Phụ trách", machine.manager],
    ["Model / Serial", [machine.model, machine.serial].filter(Boolean).join(" / ")],
    ["Đồng bộ cuối", formatDateTime(machine.lastSeenAt)],
    ["Số ô", machine.shelves.reduce((sum, shelf) => sum + shelf.slots.length, 0)],
    ["Thanh toán", machine.paymentMethods.map((method) => PAYMENT_METHODS[method]).join(", ")],
  ];

  return (
    <div className="erp-page">
      <PageHeader
        title={machine?.name || "Chi tiết máy bán hàng"}
        actions={
          <>
            <MockBadge />
            {machine && <MachineStatusBadge status={machine.status} active={machine.active} />}
            <Link to={MACHINE_PATH} className={SECONDARY_BUTTON}><ArrowLeft size={16} /> Danh sách</Link>
            {machine && (
              <>
                <Link to={`${MACHINE_PATH}/${id}/edit`} className={PRIMARY_BUTTON}><Pencil size={15} /> Sửa</Link>
                <button type="button" className={SECONDARY_BUTTON} disabled={saving} onClick={toggleActive}>
                  <Power size={16} /> {machine.active ? "Ngừng hoạt động" : "Kích hoạt"}
                </button>
              </>
            )}
          </>
        }
      />
      {machine ? (
        <div className="space-y-4">
          <section className="erp-panel p-4 md:p-5">
            <h2 className="mb-3 font-semibold text-slate-900">Thông tin máy</h2>
            <dl className="grid grid-cols-2 gap-4 text-sm lg:grid-cols-4">
              {info.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-slate-500">{label}</dt>
                  <dd className="mt-1 break-words font-semibold text-slate-800">{value ?? "—"}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="erp-panel p-4 md:p-5">
            <h2 className="mb-3 font-semibold text-slate-900">Cấu hình kệ</h2>
            <ShelfGrid shelves={machine.shelves} />
          </section>
          <div className="grid gap-4 xl:grid-cols-[3fr_2fr]">
            <RecentTransactions transactions={result.transactions} />
            <MachineAlerts alerts={result.alerts} />
          </div>
        </div>
      ) : (
        <p role="status" className="erp-panel p-5 text-sm text-slate-600">{result?.error || "Đang tải thông tin máy…"}</p>
      )}
    </div>
  );
}

export default function VendingMachineDetail() {
  const { id } = useParams();
  return <MachineDetail key={id} id={id} />;
}
