import React, { useState } from "react";
import { useParams } from "react-router-dom";
import {
  Page,
  Panel,
  Table,
  Tag,
  Tabs,
  Button,
  Entity,
  Filters,
  Form,
  Input,
  Modal,
  Facts,
  Missing,
} from "../../components/Vending/common";
import {
  useDb,
  api,
  byId,
  date,
  sum,
  money,
  options,
  activeOptions,
  topMethods,
  useFilters,
  range,
  run,
  PAYMENT_METHODS,
} from "../../components/Vending/common/helpers";

import { Orders } from "./Transactions";
const groups = { "Học sinh": "Học sinh", "Nhân viên": "Nhân viên", Khách: "Khách" };
const cardStatuses = { ACTIVE: "Hoạt động", LOCKED: "Đã khóa", REPLACED: "Đã thay thế" };
function wallet(db, id) {
  const history = db.walletTransactions.filter((t) => t.walletId === id);
  const top = sum(
      history.filter((t) => t.type === "TOP_UP"),
      "amount",
    ),
    balance = byId(db.wallets, id).balance;
  return { "Số dư ví": money(balance), "Tổng nạp": money(top), "Tổng chi ròng": money(top - balance) };
}
function WalletTable({ rows }) {
  return (
    <Table
      rows={rows}
      columns={{
        "Mã giao dịch": "id",
        Thẻ: (t) => <Entity kind="cards" id={t.cardId} />,
        Loại: (t) => ({ TOP_UP: "Nạp tiền", PURCHASE: "Mua hàng", REFUND: "Hoàn tiền" })[t.type],
        "Số tiền": (t) => money(t.amount),
        "Số dư trước": (t) => money(t.before),
        "Số dư sau": (t) => money(t.after),
        "Phương thức": (t) => topMethods[t.method] || PAYMENT_METHODS[t.method],
        "Ghi chú": "note",
        "Thao tác bởi": "operator",
        "Thời gian": (t) => date(t.createdAt),
      }}
    />
  );
}
export function TopUps() {
  const db = useDb(),
    filter = useFilters();
  return (
    <Page
      title="Lịch sử nạp tiền"
      description="Theo dõi các khoản nạp và số dư trước, sau giao dịch."
      actions={<Button to="cards">Về thẻ & ví</Button>}
    >
      <Panel>
        <Filters
          filter={filter}
          fields={[["q", "Tìm mã giao dịch, mã thẻ…"], ...range, ["method", "Phương thức", topMethods]]}
        />
        <WalletTable
          key={JSON.stringify(filter.values)}
          rows={db.walletTransactions.filter(
            (t) => t.type === "TOP_UP" && filter.matches(t, [t.id, byId(db.cards, t.cardId)?.code]),
          )}
        />
      </Panel>
    </Page>
  );
}
function CardTable({ rows, topUp }) {
  const db = useDb();
  return (
    <Table
      rows={rows}
      prepare={(c) => ({ ...c, summary: wallet(db, c.walletId) })}
      columns={{
        "Mã thẻ": (c) => <Entity kind="cards" id={c.id} />,
        "Chủ thẻ": (c) => (
          <Entity kind="customers" id={c.customerId}>
            {byId(db.customers, c.customerId).name}
          </Entity>
        ),
        ...Object.fromEntries(["Số dư ví", "Tổng nạp", "Tổng chi ròng"].map((k) => [k, (c) => c.summary[k]])),
        "Hạn mức ngày": (c) => (c.limit ? money(c.limit) : "Không giới hạn"),
        "Phạm vi": (c) => c.allowed.map((id) => byId(db.machines, id)?.code).join(", ") || "Tất cả máy",
        "Trạng thái": (c) => <Tag value={c.status} />,
        ...(topUp && {
          "Thao tác": (c) =>
            c.status === "ACTIVE" && (
              <Button small onClick={() => topUp(c)}>
                Nạp tiền
              </Button>
            ),
        }),
      }}
    />
  );
}
function Dialog({ dialog, close }) {
  const db = useDb();
  if (!dialog) return null;
  const { customer, card, type } = dialog;
  if (type === "customer")
    return (
      <Modal title={customer ? "Sửa khách hàng" : "Thêm khách hàng"} close={close}>
        <Form
          initial={customer || { active: true }}
          fields={[
            ["code", "Mã khách hàng"],
            ["name", "Họ và tên"],
            ["group", "Nhóm", groups],
            ["active", "Hoạt động", "checkbox"],
          ]}
          close={close}
          save={api.saveCustomer}
        />
      </Modal>
    );
  if (type === "issue")
    return (
      <Modal title={card ? "Cấp lại thẻ" : "Phát hành thẻ"} close={close}>
        <Form
          initial={{ customerId: card?.customerId || customer?.id }}
          fields={[
            [
              "customerId",
              "Khách hàng",
              options(
                db.customers.filter((x) => x.active),
                (c) => c.code + " · " + c.name,
              ),
              { disabled: !!card || !!customer },
            ],
            ["code", card ? "Mã thẻ mới" : "Mã thẻ"],
          ]}
          save={(x) => api.issue(x.customerId, x.code, card?.id)}
          close={close}
          submit={card ? "Xác nhận cấp lại" : "Phát hành"}
        >
          {card && "Thẻ " + card.code + " sẽ bị vô hiệu hóa. Thẻ mới dùng chung ví và hạn mức hiện tại."}
        </Form>
      </Modal>
    );
  return (
    <Modal title="Nạp tiền vào ví" close={close}>
      <Form
        initial={{ cardId: card?.id, method: "CASH" }}
        fields={[
          [
            "cardId",
            "Thẻ nội bộ",
            options(
              db.cards.filter((c) => c.status === "ACTIVE"),
              (c) => c.code + " · " + byId(db.customers, c.customerId).name,
            ),
            { disabled: !!card },
          ],
          ["amount", "Số tiền (VNĐ)", "number", { min: 1 }],
          ["method", "Phương thức", topMethods],
          ["note", "Ghi chú", "text", { optional: true }],
        ]}
        save={(x) => api.topUp(x.cardId, x.amount, x.method, x.note)}
        close={close}
        submit="Xác nhận nạp tiền"
      >
        {(x) => {
          const balance = byId(db.wallets, byId(db.cards, x.cardId)?.walletId)?.balance;
          return (
            balance != null && (
              <Facts
                data={{ "Số dư trước": money(balance), "Số dư dự kiến": money(balance + (+x.amount || 0)) }}
              />
            )
          );
        }}
      </Form>
    </Modal>
  );
}
export function Accounts({ customers = false }) {
  const db = useDb(),
    filter = useFilters(),
    [dialog, set] = useState(null);
  const topUp = (card) => set({ type: "top", card }),
    edit = (customer) => set({ type: "customer", customer });
  return (
    <Page
      title={customers ? "Khách hàng" : "Thẻ & ví"}
      description={
        customers
          ? "Quản lý hồ sơ và theo dõi ví của từng khách hàng."
          : "Quản lý thẻ nội bộ và số dư ví của khách hàng."
      }
      actions={
        customers ? (
          <Button primary onClick={() => edit()}>
            + Thêm khách hàng
          </Button>
        ) : (
          <>
            <Button to="cards/top-ups">Lịch sử nạp</Button>
            <Button onClick={() => topUp()}>+ Nạp tiền</Button>
            <Button primary onClick={() => set({ type: "issue" })}>
              Phát hành thẻ
            </Button>
          </>
        )
      }
    >
      <Panel>
        <Filters
          filter={filter}
          fields={
            customers
              ? [
                  ["q", "Tìm tên, mã khách hàng…"],
                  ["group", "Nhóm", groups],
                  ["active", "Trạng thái", activeOptions],
                ]
              : [
                  ["q", "Tìm mã thẻ, chủ thẻ…"],
                  ["status", "Trạng thái", cardStatuses],
                ]
          }
        />
        {customers ? (
          <Table
            key={JSON.stringify(filter.values)}
            rows={db.customers.filter((c) => filter.matches(c, [c.name, c.code]))}
            columns={{
              "Khách hàng": (c) => (
                <>
                  <Entity kind="customers" id={c.id}>
                    {c.name}
                  </Entity>
                  <div>{c.code}</div>
                </>
              ),
              Nhóm: "group",
              "Số dư ví": (c) => money(byId(db.wallets, c.id).balance),
              "Số thẻ": (c) => db.cards.filter((x) => x.customerId === c.id).length,
              "Trạng thái": (c) => <Tag value={c.active} />,
              "Thao tác": (c) => (
                <Button small onClick={() => edit(c)}>
                  Sửa
                </Button>
              ),
            }}
          />
        ) : (
          <CardTable
            key={JSON.stringify(filter.values)}
            rows={db.cards.filter((c) => filter.matches(c, [c.code, byId(db.customers, c.customerId).name]))}
            topUp={topUp}
          />
        )}
      </Panel>
      <Dialog dialog={dialog} close={() => set(null)} />
    </Page>
  );
}
export function Account({ customers = false }) {
  const db = useDb(),
    { id } = useParams(),
    [dialog, set] = useState(null),
    [tab, select] = useState(0);
  const card = customers ? null : byId(db.cards, id),
    customer = byId(db.customers, customers ? id : card?.customerId);
  if (!customer) return <Missing />;
  const issue = () => set({ type: "issue", customer, card }),
    active = card?.status === "ACTIVE";
  const history = <WalletTable rows={db.walletTransactions.filter((t) => t.walletId === customer.id)} />;
  return (
    <Page
      title={card?.code || customer.name}
      description={card ? "Chủ thẻ · " + customer.name : customer.code + " · " + customer.group}
      actions={
        customers ? (
          <>
            <Button onClick={() => set({ type: "customer", customer })}>Sửa khách hàng</Button>
            <Button primary onClick={issue}>
              Phát hành thẻ
            </Button>
          </>
        ) : (
          card.status !== "REPLACED" && (
            <>
              {active && (
                <Button primary onClick={() => set({ type: "top", card })}>
                  Nạp tiền
                </Button>
              )}
              <Button onClick={issue}>Cấp lại</Button>
              <Button
                danger={active}
                onClick={() =>
                  confirm(active ? "Khóa thẻ mua hàng và nạp tiền?" : "Mở khóa thẻ?") &&
                  run(() => api.card(id, { status: active ? "LOCKED" : "ACTIVE" }))
                }
              >
                {active ? "Khóa thẻ" : "Mở khóa"}
              </Button>
            </>
          )
        )
      }
    >
      <div className={card ? "grid gap-4 lg:grid-cols-2" : ""}>
        <Panel title="Ví khách hàng" action={<Tag value={card?.status ?? customer.active} />}>
          <Facts data={wallet(db, customer.id)} />
          {card && (
            <Button small to={"customers/" + customer.id}>
              Xem khách hàng
            </Button>
          )}
        </Panel>
        {card && card.status !== "REPLACED" && (
          <Panel title="Chính sách thẻ">
            <Form
              key={id}
              initial={card}
              fields={[
                [
                  "limit",
                  "Hạn mức ngày (VNĐ)",
                  "number",
                  { min: 1, optional: true, placeholder: "Không giới hạn" },
                ],
              ]}
              submit="Lưu hạn mức"
              save={(x) => api.card(id, { limit: x.limit, allowed: x.allowed })}
            >
              {(x, update) => (
                <fieldset className="flex flex-wrap gap-3">
                  <legend className="mb-2">Máy được phép (để trống để dùng mọi máy)</legend>
                  {db.machines.map((m) => (
                    <Input
                      key={m.id}
                      type="checkbox"
                      label={m.code}
                      value={x.allowed.includes(m.id)}
                      onChange={(v) =>
                        update({ ...x, allowed: v ? [...x.allowed, m.id] : x.allowed.filter((a) => a !== m.id) })
                      }
                    />
                  ))}
                </fieldset>
              )}
            </Form>
          </Panel>
        )}
      </div>
      {card ? (
        <Panel title="Lịch sử ví liên kết">{history}</Panel>
      ) : (
        <Panel>
          <Tabs items={["Thẻ nội bộ", "Lịch sử ví", "Đơn mua hàng"]} value={tab} onChange={select} />
          {tab === 0 ? (
            <CardTable rows={db.cards.filter((c) => c.customerId === id)} />
          ) : tab === 1 ? (
            history
          ) : (
            <Orders rows={db.orders.filter((o) => o.customerId === id)} />
          )}
        </Panel>
      )}
      <Dialog dialog={dialog} close={() => set(null)} />
    </Page>
  );
}
