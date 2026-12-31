export function machineBody(form, original) {
  const body = {};
  for (const key of ["code", "name", "branchId", "location", "serialNumber", "model", "status"]) {
    if (!original && key === "code") continue;
    const value = form[key]?.trim() || null;
    if (!original || value !== (original[key] ?? null)) body[key] = value;
  }
  if (!original) body.secret = form.secret;
  return body;
}

export function layoutBody(shelves) {
  return {
    shelves: shelves.map(({ label, slots }) => ({
      label: label.trim(),
      slots: slots.map(({ code, productId, quantity, capacity, lowThreshold, active }) => ({
        code: code.trim(),
        productId: productId || null,
        quantity,
        capacity,
        lowThreshold,
        active,
      })),
    })),
  };
}
