import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Page, Panel, Button, Facts, Input, Missing } from "../../components/Vending/common";
import { api, byId, run, useDb, PAYMENT_METHODS } from "../../components/Vending/common/helpers";
import { makeShelf, useVendingBranches } from "../../components/Vending/vendingMachineUtils";
import {
  networkFields,
  clockFields,
  paymentFields,
  validateNetwork,
  newPin,
} from "../../components/Vending/configuration";
import { Methods } from "../../components/Vending/Controls";
import ShelfEditor from "../../components/Vending/ShelfEditor";
import { ShelfGrid } from "../../components/Vending/VendingMachineDisplay";
const steps = [
  "Thay đổi mật khẩu",
  "Thông tin máy",
  "Cấu hình kệ",
  "Cài kết nối mạng",
  "Cài đặt thời gian",
  "Thanh toán",
  "Tự kiểm tra & lưu",
];
const fields = [
  [
    ["pin", "Mật khẩu menu kỹ thuật", "password", { pattern: "[0-9]{8}" }],
    ["repeat", "Nhập lại mật khẩu", "password"],
  ],
  [
    ["name", "Tên máy"],
    ["code", "Mã máy"],
    ["location", "Địa điểm"],
    ["model", "Model"],
    ["serial", "Số serial"],
    ["manager", "Người phụ trách"],
  ],
  [],
  networkFields,
  clockFields,
  paymentFields,
  [],
];
function Wizard({ initial }) {
  const db = useDb(),
    navigate = useNavigate(),
    branches = useVendingBranches();
  const order = initial ? [1, 2, 5, 6] : [0, 1, 2, 3, 4, 5, 6];
  const [index, set] = useState(0),
    [checked, check] = useState(false),
    [error, fail] = useState(""),
    [busy, saving] = useState(false);
  const [draft, update] = useState(
    () =>
      initial || {
        status: "ONLINE",
        shelves: [0, 1, 2].map((i) => makeShelf(i)),
        paymentMethods: ["INTERNAL_CARD", "BANK_CARD"],
        reader: "OK",
        mode: "DHCP",
        zone: "Asia/Ho_Chi_Minh",
        offset: 0,
      },
  );
  const step = order[index],
    back = "machines" + (initial ? "/" + initial.id : "");
  const patch = (data) => {
    update({ ...draft, ...data });
    fail("");
    check(false);
  };
  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    saving(true);
    try {
      if (step === 0) await newPin(draft.pin, draft.repeat);
      if (step === 1) {
        if (fields[1].some(([key]) => !draft[key]?.trim())) throw new Error("Vui lòng nhập đủ thông tin máy.");
        if (
          db.machines.some(
            (m) =>
              m.id !== initial?.id &&
              ["code", "serial"].some((k) => m[k].toLowerCase() === draft[k].trim().toLowerCase()),
          )
        )
          throw new Error("Mã máy hoặc số serial đã tồn tại.");
      }
      if (
        step === 2 &&
        draft.shelves.some((h) => h.slots.some((s) => !Number(s.capacity) || s.lowThreshold === ""))
      )
        throw new Error("Kiểm tra sức chứa và ngưỡng cảnh báo.");
      if (step === 3) validateNetwork(draft);
      if (step === 5 && !draft.paymentMethods.length) throw new Error("Chọn ít nhất một phương thức thanh toán.");
      if (step !== 6) {
        set(index + 1);
        fail("");
        return;
      }
      const { pin, repeat, ...data } = draft;
      for (const [k] of fields[1]) data[k] = data[k].trim();
      data.shelves = data.shelves.map((h) => ({
        ...h,
        slots: h.slots.map((s) => ({
          ...s,
          capacity: +s.capacity,
          lowThreshold: +s.lowThreshold,
          priceOverride: s.priceOverride == null || s.priceOverride === "" ? null : +s.priceOverride,
        })),
      }));
      if (!initial) Object.assign(data, await newPin(pin, repeat), { checked: new Date().toISOString() });
      await run(
        () => (initial ? api.update(initial.id, data) : api.create(data)),
        (m) => navigate("/vending/machines/" + m.id, { replace: true }),
      );
    } catch (err) {
      fail(err.message);
    } finally {
      saving(false);
    }
  };
  const branchOptions = Object.fromEntries(branches.map((b) => [b.id, b.name]));
  if (initial) branchOptions[initial.branchId] = initial.branchName;
  return (
    <Page
      title={initial ? "Chỉnh sửa " + initial.code : "Lắp đặt máy mới"}
      description={
        initial
          ? initial.name + " · " + initial.location
          : "Thiết lập và tự kiểm tra cấu hình máy bán hàng qua 7 bước."
      }
    >
      <Panel
        title={
          "Bước " +
          (index + 1) +
          "/" +
          order.length +
          " · " +
          (initial && step === 6 ? "Kiểm tra & lưu" : steps[step])
        }
      >
        <progress className="w-full accent-blue-600" max={order.length} value={index + 1} />
        <form className="space-y-5" onSubmit={submit}>
          {step === 5 && (
            <Methods value={draft.paymentMethods} onChange={(paymentMethods) => patch({ paymentMethods })} />
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            {fields[step].map(([k, label, type, props]) => (
              <Input
                key={k}
                label={label}
                type={type}
                {...props}
                value={draft[k]}
                onChange={(v) => patch({ [k]: v })}
              />
            ))}
            {step === 1 && (
              <Input
                label="Canteen"
                type={branchOptions}
                value={draft.branchId}
                onChange={(v) =>
                  patch({
                    branchId: branches.find((b) => String(b.id) === v)?.id ?? v,
                    branchName: branchOptions[v],
                  })
                }
              />
            )}
          </div>
          {step === 2 && (
            <ShelfEditor
              shelves={draft.shelves}
              onChange={(shelves) => patch({ shelves })}
              products={db.products}
            />
          )}
          {step === 6 && (
            <>
              <Facts
                data={{
                  ...Object.fromEntries(fields[1].map(([k, l]) => [l, draft[k]])),
                  Canteen: draft.branchName,
                  "Thanh toán": draft.paymentMethods.map((k) => PAYMENT_METHODS[k]).join(", "),
                  "Kết nối mạng": draft.mode,
                  "Máy chủ": draft.server || "Chưa cấu hình",
                  "Múi giờ": draft.zone,
                }}
              />
              <ShelfGrid shelves={draft.shelves} />
              <Button onClick={() => check(true)}>{initial ? "Kiểm tra kết nối" : "Tự kiểm tra"}</Button>
              {checked && (
                <p>
                  Đã kiểm tra {draft.shelves.length} tầng ·{" "}
                  {draft.status === "ONLINE" ? "Kết nối thành công" : "Máy chưa trực tuyến"} ·{" "}
                  {draft.reader === "OK" ? "Đầu đọc sẵn sàng" : "Đầu đọc báo lỗi"}
                </p>
              )}
            </>
          )}
          {error && (
            <p role="alert" className="text-rose-600">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            {index ? (
              <Button
                onClick={() => {
                  set(index - 1);
                  fail("");
                  check(false);
                }}
              >
                Quay lại
              </Button>
            ) : (
              <Button to={back}>Hủy</Button>
            )}
            <Button primary type="submit" disabled={busy || (!initial && step === 6 && !checked)}>
              {step !== 6 ? "Tiếp tục" : initial ? "Lưu cấu hình" : "Hoàn tất lắp đặt"}
            </Button>
          </div>
        </form>
      </Panel>
    </Page>
  );
}
export default function VendingMachineForm() {
  const db = useDb(),
    { id } = useParams(),
    m = byId(db.machines, id);
  return id && !m ? <Missing /> : <Wizard key={id || "new"} initial={m} />;
}
