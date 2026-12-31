import assert from "node:assert/strict";
import test from "node:test";
import { layoutBody, machineBody } from "../src/pages/Vending/mapping.js";

test("full layout preserves order, nulls, zero and false, excluding response fields", () => {
  const slot = { code: "A1", productId: "p", quantity: 1, capacity: 5, lowThreshold: 0, active: true };
  const empty = { ...slot, code: "B1", productId: null, quantity: 0, active: false };
  assert.deepEqual(
    layoutBody([
      { label: " A ", slots: [{ ...slot, id: "s", productName: "Nước" }] },
      { label: "B", slots: [{ ...empty, productId: "" }] },
    ]),
    {
      shelves: [
        { label: "A", slots: [slot] },
        { label: "B", slots: [empty] },
      ],
    },
  );
  assert.deepEqual(layoutBody([]), { shelves: [] });
});

test("machine secret is passed verbatim on create and omitted on edit", () => {
  const form = { name: "New", secret: " 0123456789ABC!~? " };
  assert.equal(machineBody(form, null).secret, form.secret);
  assert.deepEqual(machineBody(form, { name: "Old" }), { name: "New" });
});

test("machine code is omitted on create and editable on PATCH", () => {
  const form = { code: "VM002" };
  assert.equal(Object.hasOwn(machineBody(form, null), "code"), false);
  assert.deepEqual(machineBody(form, { code: "VM001" }), form);
});

test("PATCH includes changed fields and explicit clears only", () => {
  const original = { id: "m", code: "VM", name: "A", location: "B", shelves: [] };
  assert.deepEqual(machineBody({ ...original, name: " C ", location: "" }, original), {
    name: "C",
    location: null,
  });
});
