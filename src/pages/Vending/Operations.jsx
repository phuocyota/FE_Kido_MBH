import React, { useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Page,
  Panel,
  Table,
  Tag,
  Button,
  Entity,
  Filters,
  Form,
  Input,
  Modal,
} from "../../components/Vending/common";
import {
  useDb,
  api,
  byId,
  date,
  locations,
  machineOptions,
  useFilters,
  run,
} from "../../components/Vending/common/helpers";

const alertTypes = {
  low: "Sắp hết hàng",
  empty: "Hết hàng",
  offline: "Mất kết nối",
  device: "Thiết bị",
  dispense: "Lỗi xuất hàng",
};
const priorities = { HIGH: "Cao", MEDIUM: "Vừa", LOW: "Thấp" },
  states = { OPEN: "Mới mở", IN_PROGRESS: "Đang xử lý", DONE: "Hoàn tất" };
export function AlertsTable({ rows }) {
  const db = useDb();
  return (
    <Table
      rows={rows}
      columns={{
        "Cảnh báo": (a) => (
          <>
            <b>{a.message}</b>
            <div className="text-xs text-slate-500">{alertTypes[a.type]}</div>
          </>
        ),
        "Máy / ô": (a) => (
          <>
            <Entity kind="machines" id={a.machineId} /> {a.slotCode}
          </>
        ),
        "Mức độ": (a) => <Tag value={a.severity} />,
        "Trạng thái": (a) => <Tag value={a.status} />,
        "Thời gian": (a) => date(a.createdAt),
        "Thao tác": (a) =>
          a.status !== "RESOLVED" && (
            <div className="flex gap-3">
              {a.status === "OPEN" && (
                <Button small onClick={() => run(() => api.alert(a.id, "ACKNOWLEDGED"))}>
                  Đánh dấu đã đọc
                </Button>
              )}
              {["low", "empty"].includes(a.type) ? (
                <Button small to={"inventory/restock?machineId=" + a.machineId + "&slotCode=" + a.slotCode}>
                  Tiếp hàng
                </Button>
              ) : a.type === "offline" && byId(db.machines, a.machineId).status === "OFFLINE" ? (
                <Button small to={"machines/" + a.machineId + "?tab=7"}>
                  Kiểm tra kết nối
                </Button>
              ) : (
                <Button
                  small
                  onClick={() => confirm("Đóng cảnh báo đã xử lý?") && run(() => api.alert(a.id, "RESOLVED"))}
                >
                  Xác nhận xử lý
                </Button>
              )}
            </div>
          ),
      }}
    />
  );
}
export function Alerts() {
  const db = useDb(),
    [params] = useSearchParams(),
    filter = useFilters(
      Object.fromEntries(["location", "group", "status", "machineId"].map((k) => [k, params.get(k) || ""])),
    );
  const rows = db.alerts.filter((a) => {
    const m = byId(db.machines, a.machineId);
    return filter.matches(
      {
        ...a,
        location: m.location,
        group: ["low", "empty"].includes(a.type) ? "stock" : "device",
        status: filter.values.status === "pending" && a.status !== "RESOLVED" ? "pending" : a.status,
      },
      [a.message, m.code, m.name],
    );
  });
  return (
    <Page
      title="Cảnh báo"
      description="Theo dõi lỗi thiết bị, mất kết nối và mức tồn tại máy."
      actions={<Button to="maintenance">Phiếu bảo trì</Button>}
    >
      <Panel>
        <Filters
          filter={filter}
          fields={[
            ["q", "Tìm nội dung, mã máy…"],
            [
              "status",
              "Trạng thái",
              { pending: "Đang mở", OPEN: "Chưa xử lý", ACKNOWLEDGED: "Đã đọc", RESOLVED: "Đã xử lý" },
            ],
            ["group", "Nhóm", { stock: "Tồn kho", device: "Thiết bị" }],
            ["type", "Loại cảnh báo", alertTypes],
            ["machineId", "Máy bán hàng", machineOptions(db)],
            ["location", "Địa điểm", locations(db)],
            ["severity", "Mức độ", { WARNING: "Cảnh báo", ERROR: "Lỗi" }],
          ]}
        />
        <AlertsTable key={JSON.stringify(filter.values)} rows={rows} />
      </Panel>
    </Page>
  );
}
export function Tickets({ rows, edit }) {
  return (
    <Table
      rows={rows}
      columns={{
        "Mã phiếu": "id",
        Máy: (x) => <Entity kind="machines" id={x.machineId} />,
        "Mô tả": "description",
        "Kỹ thuật viên": "technician",
        "Ưu tiên": (x) => <Tag value={x.priority} />,
        "Trạng thái": (x) => <Tag value={x.status}>{states[x.status]}</Tag>,
        "Ngày tạo": (x) => date(x.createdAt),
        ...(edit && {
          "Thao tác": (x) => (
            <Button small onClick={() => edit(x)}>
              Cập nhật
            </Button>
          ),
        }),
      }}
    />
  );
}
export function Maintenance() {
  const db = useDb(),
    [params] = useSearchParams(),
    filter = useFilters({ machineId: params.get("machineId") || "" }),
    [edit, set] = useState(null),
    close = () => set(null);
  const fields = [
    ["machineId", "Máy bán hàng", machineOptions(db)],
    ["status", "Trạng thái", states],
    ["priority", "Ưu tiên", priorities],
  ];
  return (
    <Page
      title="Bảo trì"
      description="Tạo phiếu và theo dõi tiến độ xử lý tại từng máy."
      actions={
        <Button
          primary
          onClick={() => set({ machineId: filter.values.machineId, priority: "MEDIUM", status: "OPEN" })}
        >
          + Tạo phiếu
        </Button>
      }
    >
      <Panel>
        <Filters filter={filter} fields={[["q", "Tìm phiếu, kỹ thuật viên…"], ...fields]} />
        <Tickets
          key={JSON.stringify(filter.values)}
          rows={db.tickets.filter((t) => filter.matches(t, [t.id, t.technician, t.description]))}
          edit={set}
        />
      </Panel>
      {edit && (
        <Modal title={edit.id ? "Cập nhật phiếu bảo trì" : "Tạo phiếu bảo trì"} close={close}>
          <Form
            initial={edit}
            fields={[...fields, ["technician", "Kỹ thuật viên mô phỏng"], ["description", "Mô tả", "textarea"]]}
            save={api.ticket}
            close={close}
            submit="Lưu phiếu"
          />
        </Modal>
      )}
    </Page>
  );
}
export function Settings() {
  const db = useDb(),
    [revision, refresh] = useState(0);
  return (
    <Page title="Cài đặt" description="Tùy chỉnh tên ứng dụng và quy tắc mặc định cho dữ liệu mô phỏng.">
      <Panel title="Cấu hình chung">
        <Form
          key={revision}
          initial={db.settings}
          fields={[
            ["name", "Tên hiển thị"],
            ["threshold", "Ngưỡng tồn mặc định cho ô mới", "number", { min: 0 }],
          ]}
          save={api.settings}
          submit="Lưu cài đặt"
        />
      </Panel>
      <Panel title="Khôi phục dữ liệu demo">
        <p>Thay toàn bộ dữ liệu và cấu hình hiện tại bằng bộ dữ liệu mẫu mới.</p>
        <Button
          danger
          onClick={() =>
            confirm("Xóa mọi thay đổi của Máy bán hàng trong trình duyệt này?") &&
            run(api.reset, () => refresh(revision + 1))
          }
        >
          Đặt lại dữ liệu
        </Button>
      </Panel>
    </Page>
  );
}
export function AdImage({ url }) {
  const [failed, set] = useState(false);
  return !url ? (
    <p>Máy chưa có ảnh quảng cáo.</p>
  ) : failed ? (
    <p>Không tải được ảnh. Hãy kiểm tra đường dẫn ảnh HTTPS.</p>
  ) : (
    <img
      src={url}
      referrerPolicy="no-referrer"
      onError={() => set(true)}
      alt="Ảnh quảng cáo trên máy"
      className="max-h-60 w-full rounded-xl object-contain"
    />
  );
}
export function Advertising() {
  const db = useDb(),
    [params] = useSearchParams(),
    [id, set] = useState(params.get("machineId") || db.machines[0]?.id),
    m = byId(db.machines, id);
  return (
    <Page
      title="Quảng cáo"
      description="Cấu hình ảnh cho từng máy và xem cách ảnh hiển thị trên màn hình mua hàng mô phỏng."
      actions={m && <Button to={"machines/" + id + "/simulator"}>Xem màn hình máy</Button>}
    >
      <Panel>
        <Input label="Máy bán hàng" value={id} type={machineOptions(db)} onChange={set} />
        {m && (
          <>
            <AdImage key={m.ad} url={m.ad} />
            <Form
              key={id}
              initial={{ ad: m.ad || "" }}
              fields={[
                [
                  "ad",
                  "Đường dẫn ảnh quảng cáo",
                  "url",
                  { optional: true, pattern: "https://.+", placeholder: "https://example.com/quang-cao.jpg" },
                ],
              ]}
              save={(x) => api.update(id, x)}
              submit="Lưu ảnh quảng cáo"
            >
              Dùng liên kết HTTPS. Để trống rồi lưu để gỡ ảnh khỏi máy.
            </Form>
          </>
        )}
      </Panel>
    </Page>
  );
}
