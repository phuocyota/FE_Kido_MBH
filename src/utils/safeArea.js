// Read current CSS env() values on each placement, including after rotation.
export function safeViewport() {
  const style = getComputedStyle(document.documentElement);
  const inset = (side) => parseFloat(style.getPropertyValue(`--safe-${side}`)) || 0;
  const left = inset("left");
  const right = window.innerWidth - inset("right");
  const top = inset("top");
  const bottom = window.innerHeight - inset("bottom");
  return { left, right, top, bottom, width: right - left };
}
