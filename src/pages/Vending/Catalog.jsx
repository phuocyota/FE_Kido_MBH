import ProductImage from "../../components/Vending/ProductImage";
import React, { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Page, Panel, Table, Tag, Button, Filters, Form, Modal } from "../../components/Vending/common";
import {
  useDb,
  api,
  money,
  options,
  activeOptions,
  useFilters,
  run,
} from "../../components/Vending/common/helpers";

export function Catalog({ categories = false }) {
  const db = useDb(),
    [params] = useSearchParams(),
    filter = useFilters({ categoryId: params.get("categoryId") || "" });
  const [edit, set] = useState(null),
    close = () => set(null);
  const resource = categories ? "categories" : "products",
    name = categories ? "danh mục" : "sản phẩm";
  const actions = (x) => (
    <div className="flex gap-4">
      <Button small onClick={() => set(x)}>
        Sửa
      </Button>
      <Button small danger onClick={() => confirm("Xóa " + x.name + "?") && run(() => api.remove(resource, x.id))}>
        Xóa
      </Button>
    </div>
  );
  const categoryOptions = options(db.categories);
  const rows = db[resource].filter((x) => filter.matches(x, [x.name, x.sku, x.barcode]));
  return (
    <Page
      title={categories ? "Danh mục sản phẩm" : "Sản phẩm"}
      description={categories ? "Sắp xếp sản phẩm theo nhóm hàng." : "Quản lý SKU, danh mục và giá bán."}
      actions={
        <>
          <Button to={categories ? "products" : "products/categories"}>
            {categories ? "Danh sách sản phẩm" : "Danh mục"}
          </Button>
          <Button
            primary
            onClick={() => set(categories ? { active: true } : { active: true, image: "cola", unit: "Gói" })}
          >
            + Thêm {name}
          </Button>
        </>
      }
    >
      <Panel>
        <Filters
          filter={filter}
          fields={[
            ["q", categories ? "Tìm kiếm…" : "Tìm tên, SKU, barcode…"],
            ...(categories ? [] : [["categoryId", "Danh mục", categoryOptions]]),
            ["active", "Trạng thái", activeOptions],
          ]}
        />
        <Table
          key={JSON.stringify(filter.values)}
          rows={rows}
          columns={{
            ...(categories
              ? {
                  "Danh mục": "name",
                  "Số sản phẩm": (c) => (
                    <Button small to={"products?categoryId=" + c.id}>
                      {db.products.filter((x) => x.categoryId === c.id).length}
                    </Button>
                  ),
                }
              : {
                  "Sản phẩm": (p) => (
                    <>
                      <ProductImage image={p.image} />
                      <b>{p.name}</b>
                      <div className="text-xs text-slate-500">{p.sku}</div>
                    </>
                  ),
                  Barcode: "barcode",
                  "Danh mục": (p) => categoryOptions[p.categoryId],
                  "Giá nhập": (p) => money(p.cost),
                  "Giá bán mặc định": (p) => money(p.price),
                  "Đơn vị": "unit",
                }),
            "Trạng thái": (x) => <Tag value={x.active} />,
            "Thao tác": actions,
          }}
        />
      </Panel>
      {edit && (
        <Modal title={(edit.id ? "Sửa " : "Thêm ") + name} close={close}>
          <Form
            initial={edit}
            close={close}
            save={categories ? api.saveCategory : api.saveProduct}
            fields={[
              ["name", "Tên " + name],
              ...(categories
                ? []
                : [
                    ["sku", "SKU"],
                    ["barcode", "Barcode"],
                    ["categoryId", "Danh mục", categoryOptions],
                    ["unit", "Đơn vị"],
                    ["cost", "Giá nhập (VNĐ)", "number", { min: 0 }],
                    ["price", "Giá bán mặc định (VNĐ)", "number", { min: 1 }],
                    [
                      "image",
                      "Ảnh minh họa",
                      {
                        cola: "Lon đỏ",
                        blue: "Lon xanh",
                        orange: "Lon cam",
                        water: "Chai xanh",
                        cookie: "Gói bánh",
                        snack: "Gói snack",
                        yellow: "Gói vàng",
                        bread: "Bánh mì",
                        milk: "Hộp sữa",
                      },
                    ],
                  ]),
              ["active", "Hoạt động", "checkbox"],
            ]}
          />
        </Modal>
      )}
    </Page>
  );
}
