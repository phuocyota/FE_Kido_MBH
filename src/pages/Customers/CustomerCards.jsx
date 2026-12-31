import React, { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { studentCardApi as api } from "../../api";
import { getTokenPayload } from "../../api/authSession";
import PageHeader from "../../components/Management/PageHeader";
import { Button, Input, Panel, Table } from "../../components/Vending/common/ui";
import { INPUT_CLASS } from "../../components/Vending/styles";
import { useMutation, useResource } from "../Vending/resources";

function AddCardModal({ customer, pending, onClose, onSave }) {
  const [uid, setUid] = useState("");
  const [number, setNumber] = useState("");

  function save() {
    const body = { customerId: customer.customerId, cardUid: uid.trim() };
    if (number.trim()) body.cardNumber = number.trim();
    onSave(body);
  }

  return (
    <div className="safe-modal safe-form fixed inset-0 z-[9000] flex items-center justify-center bg-black/50 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="add-card-title"
        className="w-full max-w-md overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl">
        <h2 id="add-card-title" className="border-b border-gray-200 bg-blue-50/50 px-6 py-4 text-lg font-bold text-blue-900">
          Thêm thẻ
        </h2>
        <div className="safe-form-body space-y-4 p-6">
          <p className="break-words font-semibold">{customer.fullName} ({customer.customerCode})</p>
          <Input label="Mã thẻ" autoFocus maxLength={64} disabled={pending} value={uid}
            onChange={setUid} placeholder="Quẹt thẻ hoặc nhập mã" />
          <Input label="Số in trên thẻ (nếu khác)" optional maxLength={64} disabled={pending}
            value={number} onChange={setNumber} />
          <div className="flex justify-end gap-2">
            <Button disabled={pending} onClick={onClose}>Hủy</Button>
            <Button primary disabled={pending || !uid.trim()} onClick={save}>Lưu</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CardStatus({ card }) {
  const [now] = useState(Date.now);
  const expired = card.expiredAt && Date.parse(card.expiredAt) < now;
  const active = card.status === "ACTIVE";
  const color = expired ? "bg-amber-100 text-amber-800" : active
    ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600";
  return (
    <span className={`whitespace-nowrap rounded-full px-2 py-1 text-xs font-medium ${color}`}>
      {expired ? "Hết hạn" : active ? "Hoạt động" : "Đã khóa"}
    </span>
  );
}

function CardList() {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ keyword: "", page: 1, size: 10 });
  const [customer, setCustomer] = useState(null);
  const list = useResource(useCallback(() => api.getStudents(filters), [filters]));
  const { pending, run } = useMutation();
  const last = Math.max(1, list.data?.totalPages || 1);

  useEffect(() => {
    if (list.error) toast.error(list.error);
  }, [list.error]);

  function change(request, message) {
    run(async () => {
      await request();
      toast.success(message);
      setCustomer(null);
      list.retry();
    });
  }

  function toggle(card, name) {
    const lock = card.status === "ACTIVE";
    if (lock && !window.confirm(`Khóa thẻ ${card.cardUid} của ${name}? Thẻ sẽ không thanh toán được.`)) return;
    change(() => api.updateStatus(card.id, lock ? "INACTIVE" : "ACTIVE"), lock ? "Đã khóa thẻ" : "Đã mở khóa thẻ");
  }

  function unlink(card, name) {
    if (!window.confirm(`Gỡ thẻ ${card.cardUid} khỏi ${name}? Số dư ví và lịch sử không đổi.`)) return;
    change(() => api.delete(card.id), "Đã gỡ thẻ");
  }

  const columns = {
    "Khách hàng": (row) => (
      <div className="whitespace-normal break-words font-semibold">
        {row.fullName}
        <div className="text-xs font-normal text-slate-500">{row.customerCode}</div>
      </div>
    ),
    "Mã học sinh": (row) => <><span className="md:hidden">Mã học sinh · </span>{row.studentCode || "—"}</>,
    "SĐT": (row) => <><span className="md:hidden">SĐT · </span>{row.phone || "—"}</>,
    "Thẻ": (row) => (
      <div className="space-y-2">
        {!row.cards.length && <p className="text-slate-500">Chưa có thẻ</p>}
        {row.cards.map((card) => (
          <div key={card.id} className="flex flex-wrap items-center gap-3">
            <div className="min-w-0 flex-1 whitespace-normal break-all font-medium">
              {card.cardUid}
              {card.cardNumber && <div className="text-xs text-slate-500">Số in · {card.cardNumber}</div>}
            </div>
            <CardStatus card={card} />
            <Button small disabled={pending} onClick={() => toggle(card, row.fullName)}>
              {card.status === "ACTIVE" ? "Khóa" : "Mở khóa"}
            </Button>
            <Button small danger disabled={pending} onClick={() => unlink(card, row.fullName)}>Gỡ</Button>
          </div>
        ))}
        <Button small disabled={pending} onClick={() => setCustomer(row)}>+ Thêm thẻ</Button>
      </div>
    ),
  };

  return (
    <>
      <Panel>
        <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(event) => {
          event.preventDefault();
          setFilters({ ...filters, keyword: search.trim(), page: 1 });
        }}>
          <input type="search" className={INPUT_CLASS} aria-label="Tìm khách hàng"
            placeholder="Tên, mã khách, SĐT hoặc quẹt thẻ" value={search}
            onChange={(event) => setSearch(event.target.value)} />
          <Button primary type="submit" disabled={pending || list.loading}>Tìm kiếm</Button>
        </form>
        {list.loading ? <p role="status">Đang tải…</p> : list.error ? (
          <div role="alert" className="space-y-2 break-words text-red-700">
            <p>{list.error}</p>
            <Button onClick={list.retry}>Thử lại</Button>
          </div>
        ) : (
          <>
            <div className="max-md:[&_thead]:hidden max-md:[&_tr]:grid max-md:[&_tr]:py-3 max-md:[&_td]:min-w-0 max-md:[&_td]:px-1 max-md:[&_td]:py-1">
              <Table rows={list.data} columns={columns} paginate={false} />
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2 text-xs">
              <span className="mr-auto">{list.data.total} kết quả</span>
              <Button disabled={pending || filters.page === 1}
                onClick={() => setFilters({ ...filters, page: filters.page - 1 })}>Trước</Button>
              {filters.page} / {last}
              <Button disabled={pending || filters.page >= last}
                onClick={() => setFilters({ ...filters, page: filters.page + 1 })}>Sau</Button>
            </div>
          </>
        )}
      </Panel>
      {customer && <AddCardModal customer={customer} pending={pending} onClose={() => setCustomer(null)}
        onSave={(body) => change(() => api.create(body), "Đã thêm thẻ")} />}
    </>
  );
}

export default function CustomerCards() {
  const token = getTokenPayload();
  const role = token?.userType || token?.role || localStorage.getItem("role");
  return (
    <div className="erp-page space-y-4 text-sm">
      <PageHeader title="Quản lý thẻ" />
      {role === "ADMIN" || role === "MANAGER" ? <CardList /> : (
        <p role="alert">Chỉ quản trị viên và quản lý được quản lý thẻ.</p>
      )}
    </div>
  );
}
