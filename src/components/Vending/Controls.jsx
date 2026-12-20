import React, { useState } from "react";
import { Button, Form, Input, Facts, Modal } from "./common";
import { api, date, download, money, PAYMENT_METHODS, revenue, run, slots, useDb } from "./common/helpers";
import { networkFields, clockFields, paymentFields, newPin, pinHash, validateNetwork } from "./configuration";
export function Methods({ value, onChange }) {
  return (
    <fieldset className="flex flex-wrap gap-4">
      <legend className="mb-2">Phương thức chấp nhận</legend>
      {Object.entries(PAYMENT_METHODS).map(([k, label]) => (
        <Input
          key={k}
          type="checkbox"
          label={label}
          value={value.includes(k)}
          onChange={(v) => onChange(v ? [...value, k] : value.filter((a) => a !== k))}
        />
      ))}
    </fieldset>
  );
}
export function Payment({ m }) {
  return (
    <Form
      initial={{ reader: m.reader, terminal: m.terminal, paymentMethods: m.paymentMethods }}
      fields={paymentFields}
      submit="Lưu thanh toán"
      save={(x) => {
        if (!x.paymentMethods.length) throw new Error("Chọn ít nhất một phương thức.");
        return api.update(m.id, x);
      }}
    >
      {(x, set) => (
        <Methods value={x.paymentMethods} onChange={(paymentMethods) => set({ ...x, paymentMethods })} />
      )}
    </Form>
  );
}
const groups = {
  "Doanh thu và hộp tiền": ["01 Thông tin doanh thu", "07 Hộp tiền"],
  "Hàng hóa và giá": ["02 Thông tin sản phẩm", "03 Cài giá sản phẩm"],
  "Phần cứng": ["04 Mở khóa động cơ", "05 Kiểm tra động cơ", "25 Bộ điều khiển"],
  "Kết nối và thanh toán": ["26 Thanh toán ví (Visa)", "37 Cài kết nối mạng", "38 Cài đặt thời gian"],
  "Bảo mật và quản trị": ["21 Thay đổi mật khẩu", "29 Sao lưu cấu hình", "23 Admin – Xóa dữ liệu"],
  "Hệ thống": [
    "22 Cập nhật phần mềm",
    "24 Quảng cáo & hình ảnh",
    "30 Hỗ trợ từ xa – Xóa dữ liệu",
    "28 Tự kiểm tra máy",
    "27 Nhật ký máy",
    "26 Thoát ứng dụng",
  ],
};
function Command({ m, title, close }) {
  const db = useDb(),
    orders = db.orders.filter((o) => o.machineId === m.id);
  const [now] = useState(() => Date.now());
  const code = title.slice(0, 2);
  const save = (patch) =>
    api.update(m.id, { logs: [date(new Date()) + " · " + title, ...(m.logs || [])].slice(0, 100), ...patch });
  const action = (label, patch, danger = false) => (
    <Button
      danger={danger}
      onClick={() => {
        if (!danger || confirm(label + "?")) run(() => save(typeof patch === "function" ? patch() : patch));
      }}
    >
      {label}
    </Button>
  );
  const reset = action("Xóa dữ liệu vận hành", { cash: 0, logs: [], checked: null, unlocked: [] }, true);
  if (code === "01")
    return (
      <>
        <Facts
          data={{
            "Doanh thu thuần": money(revenue(orders)),
            "Đơn thành công": orders.filter((o) => o.status === "SUCCESS").length,
            "Đơn đã hoàn tiền": orders.filter((o) => o.status === "REFUNDED").length,
          }}
        />
        <Button to={"transactions?machineId=" + m.id}>Xem giao dịch của máy</Button>
      </>
    );
  if (code === "07")
    return (
      <div className="space-y-4">
        <b>Số tiền trong hộp {money(m.cash || 0)}</b>
        <Form
          initial={{ acceptCash: m.acceptCash }}
          fields={[["acceptCash", "Bộ nhận tiền mô phỏng", "checkbox"]]}
          save={save}
          submit="Lưu trạng thái nhận tiền"
        />
        <Form
          fields={[["amount", "Tiền thử đưa vào hộp (₫)", "number", { min: 1 }]]}
          save={(x) => {
            if (!m.acceptCash) throw new Error("Bộ nhận tiền đang tắt.");
            return save({ cash: (m.cash || 0) + x.amount });
          }}
          submit="Ghi nhận tiền thử"
        />
        {action("Xóa hộp tiền", { cash: 0 }, true)}
      </div>
    );
  if (["04", "05"].includes(code))
    return (
      <Form
        fields={[
          [
            "slot",
            "Ô hàng",
            Object.fromEntries(
              slots(m).map((s) => [s.code, s.code + " · " + (s.motorError ? "Báo lỗi" : "Sẵn sàng")]),
            ),
          ],
        ]}
        submit={title.slice(3)}
        save={({ slot }) => {
          const s = slots(m).find((x) => x.code === slot);
          if (code === "05")
            return save({
              motorResult: slot + (s.motorError ? " · Phát hiện lỗi động cơ" : " · Động cơ hoạt động bình thường"),
            });
          return save({
            unlocked: [...new Set([...(m.unlocked || []), slot])],
            motorResult: slot + " · Đã mở khóa",
          });
        }}
      >
        {m.motorResult}
      </Form>
    );
  if (code === "21")
    return (
      <Form
        fields={[
          ["old", "Mật khẩu hiện tại", "password"],
          ["pin", "Mật khẩu mới", "password"],
          ["repeat", "Xác nhận mật khẩu mới", "password"],
        ]}
        close={close}
        save={async (x) => {
          if (m.pinHash ? (await pinHash(x.old, m.salt)) !== m.pinHash : x.old !== "00000000")
            throw new Error("Mật khẩu hiện tại không đúng.");
          return save(await newPin(x.pin, x.repeat));
        }}
      />
    );
  if (code === "29") {
    const { board, mode, ip, server, zone, offset, paymentMethods, reader, terminal } = m;
    return (
      <Button
        onClick={() =>
          download(
            m.code + ".json",
            JSON.stringify(
              { board: board || "TCN mặc định", mode, ip, server, zone, offset, paymentMethods, reader, terminal },
              null,
              2,
            ),
            "application/json",
          )
        }
      >
        Tải cấu hình JSON
      </Button>
    );
  }
  if (code === "23") return reset;
  if (code === "30")
    return (
      <div className="flex gap-3">
        {action(m.support ? "Đóng phiên hỗ trợ" : "Mở phiên hỗ trợ", { support: !m.support })}
        {m.support && reset}
      </div>
    );
  if (code === "28")
    return (
      <div className="space-y-3">
        {action("Chạy tự kiểm tra", () => ({ checked: new Date().toISOString() }))}
        {m.checked && (
          <>
            <p>Lần kiểm tra gần nhất {date(m.checked)}</p>
            <Facts
              data={{
                "Kết nối": m.status === "ONLINE" ? "Đạt" : "Cần kiểm tra",
                "Đầu đọc": m.reader === "OK" ? "Đạt" : "Cần kiểm tra",
                "Động cơ": slots(m).some((s) => s.motorError) ? "Cần kiểm tra" : "Đạt",
                "Ứng dụng": m.exited ? "Đã thoát" : "Đang chạy",
              }}
            />
          </>
        )}
      </div>
    );
  if (code === "27")
    return m.logs?.length ? m.logs.map((l, i) => <p key={i}>{l}</p>) : "Máy chưa có nhật ký vận hành";
  if (code === "26")
    return action(m.exited ? "Mở lại ứng dụng" : "Thoát ứng dụng", { exited: !m.exited }, !m.exited);
  const fields = {
    25: [["board", "Loại bo mạch", { "TCN mặc định": "TCN mặc định", "TCN Pro": "TCN Pro" }]],
    22: [["version", "Phiên bản phần mềm"]],
    37: networkFields,
    38: clockFields,
  }[code];
  return (
    <Form
      initial={Object.fromEntries(fields.map(([k]) => [k, m[k]]))}
      fields={fields}
      close={close}
      save={(x) => {
        if (code === "37") validateNetwork(x);
        return save(x);
      }}
    >
      {code === "38" &&
        "Giờ trên máy " + new Date(now + m.offset * 60000).toLocaleString("vi-VN", { timeZone: m.zone })}
    </Form>
  );
}
export default function Controls({ m, onTab }) {
  const [query, search] = useState(""),
    [title, open] = useState(""),
    close = () => open("");
  return (
    <div className="space-y-4">
      <div className="flex justify-between">
        <b>Điều khiển TCN · {m.code}</b>
        <Button onClick={() => open("28 Tự kiểm tra máy")}>Tự kiểm tra máy</Button>
      </div>
      {!m.pinHash && (
        <div className="flex flex-wrap justify-between rounded-lg bg-amber-50 p-3 text-amber-900">
          Máy đang sử dụng mật khẩu mặc định 00000000
          <Button small onClick={() => open("21 Thay đổi mật khẩu")}>
            Đổi mật khẩu
          </Button>
        </div>
      )}
      <Facts
        data={{
          "Bo mạch": m.board || "TCN mặc định",
          "Nhận tiền": m.acceptCash ? "Sẵn sàng" : "Không nhận",
          "Máy chủ": m.status === "ONLINE" ? "Đã kết nối" : "Mất kết nối",
          "Hàng chờ": "0 thao tác",
          "Ứng dụng máy": m.exited ? "Đã thoát" : "Đang chạy",
        }}
      />
      <Input label="Tìm theo số hoặc tên mục" optional type="search" value={query} onChange={search} />
      {Object.entries(groups).map(([label, items]) => {
        const visible = items.filter((t) => t.toLowerCase().includes(query.toLowerCase()));
        return visible.length ? (
          <section key={label}>
            <h3 className="mb-2 font-semibold">{label}</h3>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {visible.map((t) => (
                <Button
                  key={t}
                  to={t.startsWith("24") ? "advertising?machineId=" + m.id : undefined}
                  onClick={() =>
                    t.startsWith("02") || t.startsWith("03") ? onTab(2) : t.includes("Visa") ? onTab(3) : open(t)
                  }
                >
                  {t}
                </Button>
              ))}
            </div>
          </section>
        ) : null;
      })}
      {title && (
        <Modal title={title} close={close}>
          <Command m={m} title={title} close={close} />
        </Modal>
      )}
    </div>
  );
}
