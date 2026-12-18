import React, { useEffect, useState } from "react";
import { Eye, Pencil, Plus, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { vendingMachineApi } from "../../api/vendingMachineApi";
import PageHeader from "../../components/Management/PageHeader";
import { MachineStatusBadge, MockBadge } from "../../components/VendingMachines/VendingMachineDisplay";
import { MACHINE_PATH, MACHINE_STATUSES, PRIMARY_BUTTON, formatDateTime, useVendingBranches } from "../../components/VendingMachines/vendingMachineUtils";

const COLUMNS = ["Máy", "Canteen", "Địa điểm", "Model / Serial", "Trạng thái", "Tồn kho", "Đồng bộ cuối", "Thao tác"];

function StockProgress({ shelves }) {
  const slots = shelves.flatMap((shelf) => shelf.slots);
  const quantity = slots.reduce((total, slot) => total + slot.quantity, 0);
  const capacity = slots.reduce((total, slot) => total + slot.capacity, 0);
  const percent = capacity ? Math.round(100 * quantity / capacity) : 0;
  return (
    <div className="min-w-20" title={`${quantity}/${capacity} sản phẩm`}>
      <span className="text-xs font-semibold tabular-nums">{percent}%</span>
      <progress aria-label="Tỷ lệ tồn kho" className="block h-2 w-full accent-blue-600" value={percent} max={100} />
    </div>
  );
}

export default function VendingMachineList() {
  const branches = useVendingBranches();
  const [branchId, setBranchId] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [result, setResult] = useState(null);
  const branchOptions = new Map((result?.machineBranches ?? []).map((branch) => [String(branch.id), branch]));
  branches.forEach((branch) => branchOptions.set(String(branch.id), branch));

  useEffect(() => {
    let cancelled = false;
    vendingMachineApi.list({ branchId, status, search }).then((machines) => {
      if (cancelled) return;
      setResult((previous) => ({
        machines,
        machineBranches: branchId || status || search
          ? previous?.machineBranches
          : machines
            .filter((machine) => machine.branchId && machine.branchName)
            .map((machine) => ({ id: machine.branchId, name: machine.branchName })),
      }));
    }).catch(() => {
      if (!cancelled) setResult({ error: "Không thể tải danh sách máy bán hàng." });
    });
    return () => { cancelled = true; };
  }, [branchId, status, search]);

  return (
    <div className="erp-page">
      <PageHeader title="Máy bán hàng" actions={
        <>
          <MockBadge />
          <Link className={PRIMARY_BUTTON} to={`${MACHINE_PATH}/create`}><Plus size={16} /> Thêm máy</Link>
        </>
      } />
      <section className="erp-panel overflow-hidden">
        <div className="erp-toolbar">
          <label className="erp-search relative min-w-56 flex-1">
            <Search aria-hidden="true" size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input aria-label="Tìm máy bán hàng" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm theo tên, mã máy, serial, địa điểm" className="w-full pl-9 pr-3" />
          </label>
          <select aria-label="Lọc theo trạng thái" className="px-3" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">Tất cả trạng thái</option>
            {Object.entries(MACHINE_STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <select aria-label="Lọc theo canteen" className="max-w-full px-3" value={branchId} onChange={(event) => setBranchId(event.target.value)}>
            <option value="">Tất cả canteen</option>
            {Array.from(branchOptions.values(), (branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="erp-data-table min-w-[840px] text-left">
            <thead>
              <tr>{COLUMNS.map((label) => <th key={label} scope="col">{label}</th>)}</tr>
            </thead>
            <tbody>
              {result?.machines?.length ? result.machines.map((machine) => (
                <tr key={machine.id} className="border-t border-slate-100">
                  <td className="p-3">
                    <Link to={`${MACHINE_PATH}/${machine.id}`} className="font-semibold text-blue-700 hover:underline">{machine.name}</Link>
                    <p className="mt-0.5 text-xs text-slate-500">{machine.code}</p>
                  </td>
                  <td className="p-3">{branchOptions.get(String(machine.branchId))?.name || machine.branchName || "—"}</td>
                  <td className="p-3">{machine.location}</td>
                  <td className="p-3">
                    <p>{machine.model || "—"}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{machine.serial}</p>
                  </td>
                  <td className="p-3"><MachineStatusBadge status={machine.status} active={machine.active} /></td>
                  <td className="p-3"><StockProgress shelves={machine.shelves} /></td>
                  <td className="p-3">{formatDateTime(machine.lastSeenAt)}</td>
                  <td className="p-3">
                    <div className="flex gap-3 whitespace-nowrap text-xs font-semibold text-blue-700">
                      <Link className="inline-flex items-center gap-1 hover:underline" to={`${MACHINE_PATH}/${machine.id}`}><Eye size={14} /> Xem</Link>
                      <Link className="inline-flex items-center gap-1 hover:underline" to={`${MACHINE_PATH}/${machine.id}/edit`}><Pencil size={14} /> Sửa</Link>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={COLUMNS.length} className="p-8 text-center text-slate-500" role="status">
                    {result?.error || (result ? "Không tìm thấy máy bán hàng." : "Đang tải danh sách máy bán hàng…")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
