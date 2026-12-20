import ProductImage from "../../components/Vending/ProductImage";
import React, { useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Page, Panel, Table, Button, Entity, Filters, Input } from "../../components/Vending/common";
import {
  useDb,
  api,
  byId,
  date,
  slots,
  options,
  machineOptions,
  movementTypes,
  useFilters,
  range,
  inventory,
  run,
  csv,
} from "../../components/Vending/common/helpers";

export function Inventory() {
  const db = useDb(),
    filter = useFilters();
  const { machineId } = filter.values;
  const rows = inventory(db, machineId).filter((p) => filter.matches({ ...p, machineId }, [p.name, p.sku]));
  return (
    <Page
      title="Kho hàng"
      description="Tra cứu số lượng trong kho tổng và tại từng điểm bán."
      actions={
        <>
          <Button to="inventory/history">Lịch sử kho</Button>
          <Button primary to="inventory/restock">
            + Thao tác tồn kho
          </Button>
        </>
      }
    >
      <Panel>
        <Filters
          filter={filter}
          fields={[
            ["q", "Tìm sản phẩm, SKU…"],
            ["categoryId", "Danh mục", options(db.categories)],
            ["machineId", "Tất cả máy", machineOptions(db)],
          ]}
        />
        <Table
          key={JSON.stringify(filter.values)}
          rows={rows}
          columns={{
            "Sản phẩm": (p) => (
              <>
                <ProductImage image={p.image} />
                <b>{p.name}</b> · {p.sku}
              </>
            ),
            "Đơn vị": "unit",
            "Kho tổng": "stock",
            [machineId ? "Tồn tại máy đã chọn" : "Tồn tại các máy"]: "inMachines",
            "Tổng tồn": (p) => p.stock + p.inMachines,
            "Thao tác": (p) => (
              <Button small to={"inventory/restock?type=IMPORT&productId=" + p.id}>
                Nhập kho
              </Button>
            ),
          }}
        />
      </Panel>
    </Page>
  );
}
const historyColumns = {
  "Mã phiếu": (x) => x.id,
  Loại: (x) => movementTypes[x.type],
  "Máy / ô": (x) => (x.machineId ? (x.machineCode || x.machineId) + " / " + x.slotCode : "Kho tổng"),
  SKU: (x) => x.sku,
  "Số lượng": (x) => x.quantity,
  "Kho trước / sau": (x) => x.warehouseBefore + " → " + x.warehouseAfter,
  "Ô trước / sau": (x) => (x.slotCode ? x.slotBefore + " → " + x.slotAfter : "—"),
  "Thao tác bởi": (x) => x.operator,
  "Ghi chú": (x) => x.note,
  "Thời gian": (x) => date(x.createdAt),
};
export function Movements({ rows }) {
  return (
    <Table
      rows={rows}
      columns={{
        ...historyColumns,
        "Máy / ô": (x) =>
          x.machineId ? (
            <Entity kind="machines" id={x.machineId}>
              {historyColumns["Máy / ô"](x)}
            </Entity>
          ) : (
            "Kho tổng"
          ),
      }}
    />
  );
}
export function History() {
  const db = useDb(),
    filter = useFilters();
  const rows = db.stockMovements.filter((x) => filter.matches(x, [x.id, x.sku, x.note]));
  return (
    <Page
      title="Lịch sử kho"
      description="Theo dõi từng biến động tại kho tổng và tại máy."
      actions={<Button to="inventory">Về kho hàng</Button>}
    >
      <Panel>
        <Filters
          filter={filter}
          fields={[
            ["q", "Tìm mã phiếu, SKU, ghi chú…"],
            ["type", "Loại biến động", movementTypes],
            ["machineId", "Máy bán hàng", machineOptions(db)],
            ...range,
          ]}
        >
          <Button
            onClick={() =>
              csv("lich-su-kho", [
                Object.keys(historyColumns),
                ...rows.map((x) => Object.values(historyColumns).map((f) => f(x))),
              ])
            }
          >
            Xuất CSV
          </Button>
        </Filters>
        <Movements key={JSON.stringify(filter.values)} rows={rows} />
      </Panel>
    </Page>
  );
}
export function Restock() {
  const db = useDb(),
    [params] = useSearchParams(),
    navigate = useNavigate();
  const { SALE, ...types } = movementTypes;
  const [type, setType] = useState(Object.hasOwn(types, params.get("type")) ? params.get("type") : "RESTOCK");
  const [scope, setScope] = useState("warehouse"),
    [note, setNote] = useState(""),
    [lines, set] = useState([Object.fromEntries(params)]);
  const reason = ["WASTE", "ADJUST"].includes(type),
    machine = reason ? scope === "machine" : type !== "IMPORT";
  return (
    <Page title="Thao tác tồn kho" description="Lập phiếu nhập, tiếp hàng, thu hồi hoặc điều chỉnh.">
      <Panel>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (confirm("Xác nhận cập nhật tồn và ghi lịch sử?"))
              run(
                () =>
                  api.stock(
                    lines.map((x) => ({
                      type,
                      note,
                      quantity: x.quantity,
                      ...(machine ? { machineId: x.machineId, slotCode: x.slotCode } : { productId: x.productId }),
                    })),
                  ),
                () => navigate("/vending/inventory/history"),
              );
          }}
        >
          <div className="flex gap-3">
            <Input
              label="Loại phiếu"
              type={types}
              value={type}
              onChange={(v) => {
                setType(v);
                set([{}]);
              }}
            />
            {reason && (
              <Input
                label="Vị trí tồn"
                type={{ warehouse: "Kho tổng", machine: "Ô trong máy" }}
                value={scope}
                onChange={(v) => {
                  setScope(v);
                  set([{}]);
                }}
              />
            )}
          </div>
          {lines.map((x, i) => {
            const m = byId(db.machines, x.machineId),
              available = m ? slots(m).filter((s) => s.productId) : [],
              s = available.find((a) => a.code === x.slotCode),
              p = byId(db.products, machine ? s?.productId : x.productId);
            const patch = (data) => set(lines.map((item, j) => (j === i ? { ...item, ...data } : item)));
            return (
              <div key={i} className="space-y-3 rounded-xl border border-slate-200 p-4">
                <div className="flex justify-between">
                  <b>Dòng hàng {i + 1}</b>
                  {lines.length > 1 && (
                    <Button small danger onClick={() => set(lines.filter((_, j) => j !== i))}>
                      Bỏ dòng hàng
                    </Button>
                  )}
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  {machine ? (
                    <>
                      <Input
                        label="Máy bán hàng"
                        type={machineOptions(db)}
                        value={x.machineId}
                        onChange={(machineId) => patch({ machineId, slotCode: "" })}
                      />
                      <Input
                        label="Ô hàng"
                        disabled={!m}
                        type={Object.fromEntries(available.map((a) => [a.code, a.code + " · " + a.productName]))}
                        value={x.slotCode}
                        onChange={(slotCode) => patch({ slotCode })}
                      />
                    </>
                  ) : (
                    <Input
                      label="Sản phẩm"
                      type={options(db.products, (p) => p.sku + " · " + p.name)}
                      value={x.productId}
                      onChange={(productId) => patch({ productId })}
                    />
                  )}
                  <Input
                    label={type === "ADJUST" ? "Mức thay đổi (+/−)" : "Số lượng"}
                    type="number"
                    min={type === "ADJUST" ? undefined : 1}
                    value={x.quantity}
                    onChange={(quantity) => patch({ quantity })}
                  />
                </div>
                {p && (
                  <p className="text-xs text-slate-500">
                    Kho tổng {p.stock}{" "}
                    {s && " · Tồn ô " + s.quantity + " · Còn trống " + (s.capacity - s.quantity)}
                  </p>
                )}
              </div>
            );
          })}
          <Button onClick={() => set([...lines, {}])}>+ Thêm dòng hàng</Button>
          <Input
            label={reason ? "Lý do" : "Ghi chú, hạn dùng gần nhất (nếu có)"}
            type="textarea"
            optional={!reason}
            value={note}
            onChange={setNote}
          />
          <div className="flex justify-end gap-2">
            <Button to="inventory">Hủy</Button>
            <Button primary type="submit">
              Lưu phiếu
            </Button>
          </div>
        </form>
      </Panel>
    </Page>
  );
}
