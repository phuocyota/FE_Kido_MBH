import React, { useCallback, useState } from "react";
import toast from "react-hot-toast";
import { vendingMachineApi } from "../../api";
import { Button, Input, Panel } from "../../components/Vending/common/ui";
import { layoutBody } from "./mapping";
import { productsForBranch, useMutation, useResource } from "./resources";

const newSlot = () => ({
  code: "",
  productId: null,
  quantity: 0,
  capacity: 10,
  lowThreshold: 2,
  active: true,
});

function Slot({ slot, products, writable, change, remove }) {
  const field = (key) => ({ value: slot[key], onChange: (value) => change({ ...slot, [key]: value }) });
  const options =
    slot.productId && !products[slot.productId]
      ? { ...products, [slot.productId]: slot.productName || slot.productId }
      : products;
  return (
    <div className="grid min-w-0 grid-cols-2 items-end gap-3 rounded-xl bg-slate-50 p-3 md:grid-cols-4 xl:grid-cols-[1fr_2fr_1fr_1fr_1fr_auto_auto]">
      <Input label="Mã khay" maxLength={20} pattern=".*\S.*" {...field("code")} />
      <Input
        label="Sản phẩm"
        type={options}
        emptyLabel="Không có sản phẩm"
        optional
        {...field("productId")}
      />
      <Input label="Số lượng" type="number" min={0} {...field("quantity")} />
      <Input label="Sức chứa" type="number" min={1} {...field("capacity")} />
      <Input label="Ngưỡng sắp hết" type="number" min={0} {...field("lowThreshold")} />
      <Input label="Bật khay" type="checkbox" {...field("active")} />
      {writable && (
        <Button danger disabled={!remove} onClick={remove}>
          Xóa khay
        </Button>
      )}
    </div>
  );
}

export default function LayoutEditor({ machine, writable }) {
  const [shelves, setShelves] = useState(machine.shelves);
  const [saved, setSaved] = useState(machine.shelves);
  const { pending, run } = useMutation();
  const products = useResource(
    useCallback(
      async () => (writable ? productsForBranch(machine.branchId) : {}),
      [machine.branchId, writable],
    ),
  );
  const dirty = shelves !== saved;
  const replace = (index, shelf) => setShelves(shelves.map((item, i) => (i === index ? shelf : item)));

  function submit(event) {
    event.preventDefault();
    if (!dirty || !writable) return;
    run(async () => {
      const result = await vendingMachineApi.saveShelves(machine.id, layoutBody(shelves));
      setShelves(result.shelves);
      setSaved(result.shelves);
      toast.success("Đã lưu sơ đồ");
    });
  }

  return (
    <Panel title="Sơ đồ kệ và khay">
      <p>Số lượng nhập thủ công, không làm thay đổi tồn kho chi nhánh.</p>
      {products.loading && <p role="status">Đang tải sản phẩm…</p>}
      {products.error && (
        <div role="alert" className="space-y-2 whitespace-pre-line text-red-700">
          <p>{products.error}</p>
          <Button onClick={products.retry}>Thử lại</Button>
        </div>
      )}
      <form onSubmit={submit}>
        <fieldset disabled={!writable || pending || !products.data} className="min-w-0 space-y-5">
          {!shelves.length && <p className="text-slate-500">Chưa có kệ.</p>}
          {shelves.map((shelf, i) => {
            const { slots } = shelf;
            const update = (slots) => replace(i, { ...shelf, slots });
            return (
              <section key={i} className="space-y-3 border-t border-slate-200 pt-4">
                <div className="flex flex-wrap items-end gap-2">
                  <Input
                    label="Tên kệ"
                    value={shelf.label}
                    maxLength={20}
                    pattern=".*\S.*"
                    onChange={(label) => replace(i, { ...shelf, label })}
                  />
                  {writable && (
                    <>
                      <Button onClick={() => update([...slots, newSlot()])}>+ Thêm khay</Button>
                      <Button
                        danger
                        onClick={() => {
                          if (window.confirm("Xóa kệ và tất cả khay trên kệ này?"))
                            setShelves(shelves.filter((_, index) => index !== i));
                        }}
                      >
                        Xóa kệ
                      </Button>
                    </>
                  )}
                </div>
                {slots.map((slot, j) => (
                  <Slot
                    key={j}
                    slot={slot}
                    writable={writable}
                    products={products.data || {}}
                    change={(next) => update(slots.map((item, index) => (index === j ? next : item)))}
                    remove={
                      slots.length > 1 ? () => update(slots.filter((_, index) => index !== j)) : undefined
                    }
                  />
                ))}
              </section>
            );
          })}
          {writable && (
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button onClick={() => setShelves([...shelves, { label: "", slots: [newSlot()] }])}>
                + Thêm kệ
              </Button>
              <Button disabled={!dirty} onClick={() => setShelves(saved)}>
                Hoàn tác
              </Button>
              <Button primary disabled={!dirty || pending} type="submit">
                {pending ? "Đang lưu…" : "Lưu sơ đồ"}
              </Button>
            </div>
          )}
        </fieldset>
      </form>
    </Panel>
  );
}
