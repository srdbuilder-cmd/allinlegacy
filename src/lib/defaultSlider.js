export function sliderSpan(defaultRef, { minFloor = 0, maxCap, integer = false } = {}) {
  const ref = Number(defaultRef);
  if (!Number.isFinite(ref) || ref <= 0) {
    return { min: minFloor, max: maxCap ?? Math.max(minFloor + 1, 100) };
  }
  let min = ref * 0.5;
  let max = ref * 2;
  if (integer) {
    min = Math.floor(min);
    max = Math.ceil(max);
    if (min < 1) min = 1;
  }
  min = Math.max(minFloor, min);
  if (maxCap != null) max = Math.min(maxCap, max);
  if (max <= min) max = min + (integer ? 1 : 0.5);
  return { min, max };
}