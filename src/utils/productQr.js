export function readLotReference(value) {
  const input = value.trim();
  const compact = input.match(/^([a-f\d]{8})([a-f\d]{4})([a-f\d]{4})([a-f\d]{4})([a-f\d]{12})$/i);
  if (compact) return compact.slice(1).join("-").toLowerCase();
  let reference = input.replace(/^MBH:(LOT|UNIT):/i, "");
  if (/^https?:\/\//i.test(input)) {
    if (!URL.canParse(input)) return null;
    const url = new URL(input);
    const short = url.pathname.match(/^\/q\/([a-f\d]{32})\/?$/i);
    if (short) return readLotReference(short[1]);
    reference = url.searchParams.get("lotId") || url.searchParams.get("unitId") || url.searchParams.get("id");
  }
  return reference && /^[\p{L}\p{N}][\p{L}\p{N}_.-]{0,199}$/u.test(reference) ? reference : null;
}

const vietnamDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });

export function isLotExpired(expiresAt, now) {
  if (!expiresAt) return false;
  if (/^\d{4}-\d{2}-\d{2}$/.test(expiresAt)) {
    return expiresAt < vietnamDate.format(now);
  }
  return Date.parse(expiresAt) < now;
}
