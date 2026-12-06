/* Ti le that cua du an (06/12/2026, Nhung chon "Thu nho 2% trong JS").
   Do bang kich thuoc ghi trong e-leaflet CDT (can A-08: 8,0 x 9,5 m tang 1, 8,0 x 10,9 m tang 2) va khop 12 loi thang
   giua e-leaflet va anh VXG: du lieu sinh tu cong-cu/*.py dang to hon that khoang 2,1% (m_px 0,013936 thay vi ~0,01365).
   Thay vi chay lai ca chuoi Python, thu nho deu moi thu cua du an quanh ghim CDT (diem neo that duy nhat):
     - lop 3D (khoi-toa, can-3d, noi-that, canh-quan, duong-xe, tang-1, mat-tien): goc lon0/lat0 qua TL.ll, x y nhan TL.s, z giu nguyen
     - nguon ban do cua du an (TL.NGUON): toa do qua TL.ll khi addSource / setData
     - nhan ma can (xem-can.js) va ghim tien ich noi khu (tien-ich.js): toa do qua TL.ll
   Khong dong: nha xung quanh, ket noi, ha tang, ngoai khu, chi duong (du lieu ngoai, toa do that).
   Bo thu nho: dat TL.s = 1 (hoac sua goc o may nha: nhan m_px trong cong-cu/khoi-toa.py roi chay lai cac script). */
var S = 0.979, G = [106.73996577608058, 10.858274582755953];   // G = ghim CDT, trung data/vi-tri.json
function ll(p) { var o = [G[0] + S * (p[0] - G[0]), G[1] + S * (p[1] - G[1])]; for (var i = 2; i < p.length; i++) o.push(p[i]); return o; }
function toaDo(c) { return typeof c[0] === 'number' ? ll(c) : c.map(toaDo); }
function hinh(g) { if (!g) return g; if (g.type === 'GeometryCollection') return Object.assign({}, g, { geometries: g.geometries.map(hinh) }); return Object.assign({}, g, { coordinates: toaDo(g.coordinates) }); }
function gj(d) {
  if (!d || typeof d !== 'object') return d;
  if (d.type === 'FeatureCollection') return Object.assign({}, d, { features: d.features.map(gj) });
  if (d.type === 'Feature') return Object.assign({}, d, { geometry: hinh(d.geometry) });
  return hinh(d);
}
var NGUON = { tang: 1, can: 1, truc: 1, ranh: 1, 'mat-bang-trai': 1, 'can-mo': 1, 'duong-xe': 1 };
var TL = { s: S, G: G, ll: ll, gj: gj, NGUON: NGUON };
window.TL = TL;
var ml = window.maplibregl;
if (ml && ml.Map && !ml.Map.prototype.__tiLe) {
  var add = ml.Map.prototype.addSource;
  ml.Map.prototype.addSource = function (id, src) {
    if (NGUON[id] && src && S !== 1) {
      src = Object.assign({}, src);
      if (src.type === 'image' && src.coordinates) src.coordinates = src.coordinates.map(ll);
      else if (src.type === 'geojson' && src.data && typeof src.data === 'object') src.data = gj(src.data);
    }
    var r = add.call(this, id, src);
    if (NGUON[id] && src && src.type === 'geojson' && S !== 1) {
      var so = this.getSource(id), sd = so.setData.bind(so);
      so.setData = function (d, x) { return sd(typeof d === 'object' ? gj(d) : d, x); };
    }
    return r;
  };
  ml.Map.prototype.__tiLe = true;
}
export default TL;
