// Buttons act on the finger lifting, not on the synthetic click that follows it. Mobile browsers can swallow
// that click (a second tap inside the double-tap window becomes a double-tap gesture), which loses taps on
// buttons pressed quickly in a row, like Add Kin twice. Mouse and keyboard still use click.
// The click that follows a touch is ignored on every pressable control, not just the one touched: when a tap
// hides its button (Fight! turning into Pause), the click would otherwise land on whatever appears underneath.
const SUPPRESS_CLICK_MS = 700;
let lastTouch = -Infinity;

export function onPress(el: HTMLElement, fn: () => void): void {
  el.addEventListener("pointerup", (e) => {
    if (e.pointerType === "mouse") return;
    const r = el.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
    lastTouch = e.timeStamp;
    fn();
  });
  el.addEventListener("click", (e) => {
    if (e.timeStamp - lastTouch < SUPPRESS_CLICK_MS) return;
    fn();
  });
}
