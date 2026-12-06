/* Mau nang theo do cao mat troi, dung chung cho cac lop ben trong toa (ruot can, tuong theo ban ve, tang 1, tang 23-26).
   Cung cong thuc voi mat tien (khoi-toa.js setSun): nang thap (binh minh, hoang hon) ngả cam, trua trang trung tinh,
   dem ngả xanh lanh. Tra ve he so nhan cho mau, chua tinh do toi ban dem (moi lop tu nhan nightK rieng).
   alt: do cao mat troi (do); n: muc ban dem 0..1 (facade.setSun tra ve). */
export function mauNang(alt, n) {
  var low = 1 - Math.max(0, Math.min(1, alt / 40));
  low = low * low * (3 - 2 * low);                       /* em dan: chi thuc su cam khi mat troi duoi ~20 do */
  var r = 1, g = 1 - 0.17 * low, b = 1 - 0.40 * low;     /* nang thap: cam nhat, giong uSunCol cua mat tien */
  n = Math.max(0, Math.min(1, n || 0));
  return { r: r + (0.86 - r) * n, g: g + (0.91 - g) * n, b: b + (1.0 - b) * n };
}
