import React, { useCallback, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { vendingMachineApi as api } from "../../api";
import PageHeader from "../../components/Management/PageHeader";
import { Button, Facts, Input, Panel, Table } from "../../components/Vending/common/ui";
import { machineBody } from "./mapping";
import { branches, machineById, useMutation, useResource } from "./resources";
import LayoutEditor from "./LayoutEditor";

const statuses = { ACTIVE: "Hoạt động", MAINTENANCE: "Bảo trì", INACTIVE: "Ngừng hoạt động" };

function LoadState({ resource }) {
  if (resource.loading) return <p role="status">Đang tải…</p>;
  return (
    <div role="alert" className="space-y-2 whitespace-pre-line text-red-700">
      <p>{resource.error}</p>
      <Button onClick={resource.retry}>Thử lại</Button>
    </div>
  );
}

function Page({ children, ...header }) {
  return (
    <div className="erp-page space-y-4 text-sm">
      <PageHeader {...header} />
      {children}
    </div>
  );
}

export function MachineList({ branchId, writable, isAdmin }) {
  const [filters, setFilters] = useState({ branchId, status: "", page: 1, size: 10 });
  const [search, setSearch] = useState("");
  const options = useResource(useCallback(() => branches(branchId), [branchId]));
  const list = useResource(useCallback(() => api.getAll(filters), [filters]));
  const { pending, run } = useMutation();
  const filter = (changes) => setFilters({ ...filters, page: 1, ...changes });
  const query = search.trim().toLowerCase();
  const rows = list.data?.filter(
    (m) =>
      (!branchId || m.branchId === branchId) &&
      [m.name, m.code, m.serialNumber, m.branchName, m.location, m.model].some((v) =>
        v?.toLowerCase().includes(query),
      ),
  );
  const last = Math.max(1, list.data?.totalPages || 1);

  function remove(machine) {
    if (!window.confirm(`Xóa máy ${machine.name} (${machine.code})?`)) return;
    run(async () => {
      await api.delete(machine.id);
      toast.success("Đã xóa máy");
      if (list.data.length === 1 && filters.page > 1) filter({ page: filters.page - 1 });
      else list.retry();
    });
  }

  const columns = {
    "Máy bán hàng": (m) => (
      <>
        <Button small to={"machines/" + m.id}>
          {m.name}
        </Button>
        <div className="text-xs text-slate-500">{m.code}</div>
      </>
    ),
    "Chi nhánh": (m) => (
      <>
        {m.branchName}
        <div className="text-xs text-slate-500">{m.location}</div>
      </>
    ),
    "Trạng thái": (m) => statuses[m.status],
    "Số khay": "slotCount",
    "Khay sắp hết": "lowSlotCount",
    "Model / Serial": (m) => (
      <>
        {m.model || "—"}
        <div>{m.serialNumber}</div>
      </>
    ),
  };
  if (writable)
    columns["Thao tác"] = (m) => (
      <div className="flex gap-4">
        <Button small to={`machines/${m.id}/edit`}>
          Sửa
        </Button>
        {isAdmin && (
          <Button small danger disabled={pending} onClick={() => remove(m)}>
            Xóa
          </Button>
        )}
      </div>
    );

  return (
    <Page
      title="Máy bán hàng"
      actions={
        isAdmin && (
          <Button primary to="machines/new">
            + Thêm máy
          </Button>
        )
      }
    >
      <Panel>
        <div className="grid gap-3 md:grid-cols-3">
          <Input
            label="Tìm trong trang"
            type="search"
            optional
            value={search}
            onChange={setSearch}
            placeholder="Tên, mã máy, địa điểm…"
          />
          {options.data ? (
            <Input
              label="Chi nhánh"
              type={options.data}
              emptyLabel="Tất cả"
              optional
              disabled={!!branchId}
              value={filters.branchId}
              onChange={(branchId) => filter({ branchId })}
            />
          ) : (
            <LoadState resource={options} />
          )}
          <Input
            label="Trạng thái"
            type={statuses}
            optional
            value={filters.status}
            onChange={(status) => filter({ status })}
          />
        </div>
        {rows ? (
          <>
            <Table rows={rows} columns={columns} paginate={false} />
            <div className="flex flex-wrap items-center justify-end gap-3">
              {list.data.total} máy
              <Button disabled={filters.page === 1} onClick={() => filter({ page: filters.page - 1 })}>
                Trang trước
              </Button>
              {filters.page} / {last}
              <Button disabled={filters.page >= last} onClick={() => filter({ page: filters.page + 1 })}>
                Trang sau
              </Button>
            </div>
          </>
        ) : (
          <LoadState resource={list} />
        )}
      </Panel>
    </Page>
  );
}

export function MachineForm({ branchId }) {
  const { id } = useParams();
  const resource = useResource(
    useCallback(
      () => Promise.all([branches(branchId), id ? machineById(id, branchId) : null]),
      [branchId, id],
    ),
  );
  return (
    <Page title={id ? "Chỉnh sửa máy" : "Thêm máy"}>
      <Panel>
        {resource.data ? (
          <Fields options={resource.data[0]} machine={resource.data[1]} branchId={branchId} />
        ) : (
          <LoadState resource={resource} />
        )}
      </Panel>
    </Page>
  );
}

function Fields({ options, machine, branchId }) {
  const [form, setForm] = useState(machine || { branchId, status: "ACTIVE" });
  const navigate = useNavigate();
  const { pending, run } = useMutation();
  const field = (key) => ({ value: form[key], onChange: (value) => setForm({ ...form, [key]: value }) });
  const body = machineBody(form, machine);
  function generateSecret() {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    field("secret").onChange(Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(""));
  }
  async function copySecret() {
    try {
      await navigator.clipboard.writeText(form.secret);
      toast.success("Đã sao chép khóa máy");
    } catch {
      toast.error("Không thể sao chép khóa máy. Vui lòng sao chép thủ công.");
    }
  }
  function submit(event) {
    event.preventDefault();
    run(async () => {
      const saved = machine ? await api.update(machine.id, body) : await api.create(body);
      toast.success(machine ? "Đã lưu máy" : `Đã thêm máy ${saved.code}`);
      navigate("/vending/machines/" + saved.id, { replace: true });
    });
  }
  return (
    <form onSubmit={submit}>
      <fieldset disabled={pending} className="grid min-w-0 gap-4 md:grid-cols-2">
        {machine ? (
          <Input label="Mã máy" maxLength={50} pattern=".*\S.*" {...field("code")} />
        ) : (
          <div className="min-w-0 space-y-2 md:col-span-2">
            <div className="grid items-end gap-2 md:grid-cols-[1fr_auto]">
              <Input
                label="Khóa máy"
                pattern="^[\x21-\x7e]{16,128}$"
                minLength={16}
                maxLength={128}
                autoComplete="off"
                title="Nhập 16–128 ký tự ASCII in được (từ ! đến ~), không có khoảng trắng."
                {...field("secret")}
              />
              <div className="flex flex-wrap gap-2">
                <Button onClick={generateSecret}>Tạo ngẫu nhiên</Button>
                <Button onClick={copySecret} disabled={!form.secret}>Sao chép</Button>
              </div>
            </div>
            <p className="text-xs text-slate-500">
              Sao chép khóa để nhập vào máy bán hàng. Sau khi lưu sẽ không xem lại được. Mã máy được tự sinh sau khi lưu.
            </p>
          </div>
        )}
        <Input label="Tên máy" maxLength={255} pattern=".*\S.*" {...field("name")} />
        <Input label="Chi nhánh" type={options} disabled={!!branchId} {...field("branchId")} />
        <Input label="Trạng thái" type={statuses} {...field("status")} />
        <Input label="Địa điểm" optional {...field("location")} />
        <Input label="Model" optional {...field("model")} />
        <Input label="Serial" optional {...field("serialNumber")} />
        <div className="flex items-end justify-end gap-2">
          <Button to={machine ? "machines/" + machine.id : "machines"}>Hủy</Button>
          <Button primary type="submit" disabled={pending || !Object.keys(body).length}>
            Lưu máy
          </Button>
        </div>
      </fieldset>
    </form>
  );
}

export function MachineDetail({ writable, branchId }) {
  const { id } = useParams();
  const resource = useResource(useCallback(() => machineById(id, branchId), [id, branchId]));
  const m = resource.data;
  if (!m) return <LoadState resource={resource} />;
  return (
    <Page
      title={m.name}
      description={m.code}
      actions={
        <>
          <Button to="machines">Danh sách máy</Button>
          {writable && (
            <Button primary to={`machines/${id}/edit`}>
              Sửa máy
            </Button>
          )}
        </>
      }
    >
      <Panel>
        <Facts
          data={{
            "Chi nhánh": m.branchName,
            "Địa điểm": m.location,
            "Trạng thái": statuses[m.status],
            Model: m.model,
            Serial: m.serialNumber,
          }}
        />
      </Panel>
      <LayoutEditor machine={m} writable={writable} />
    </Page>
  );
}
