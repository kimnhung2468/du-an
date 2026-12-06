/* Tuong, loi thang, hanh lang tang dien hinh dung theo net ban ve CDT (06/12/2026).
   Du lieu: data/tuong-tang.json, sinh boi cong-cu/tuong-ban-ve.ps1 tu trang 12 e-leaflet CDT (2 kieu tang xen ke: chan 8-20, le 9-21).
   Moi kieu: tuong / loi / hanh_lang la danh sach [vien ngoai, lo...] theo met (x = Dong, y = Bac, goc = tam hai thap, giong can-3d.js); nen = vien hai thap.
   Dung: tuong va loi thang la khoi dung tu 0 len H (cung chieu cao tuong ruot can), hanh lang va nen la tam phang.
   Mau bake vao dinh (MeshBasicMaterial) de khong phu thuoc chieu mat (ma tran lop MapLibre lat truc y).
   Tach thap A / B bang mat phang cat (clippingPlanes) theo duong tach thap, giong ban-ve-san truoc day.
   API: taoTuongTang({ H }) -> { nhom: {A, B}, nap(url) -> Promise, co(ten), dat(ten) -> true neu tang co ban ve, dem(k) }. */
import * as THREE from '../vendor/three.module.min.js';

var MAU = { tuong: '#f3efe8', tuongDinh: '#5d4c41', loi: '#6a6d72', loiDinh: '#43464b', hanhLang: '#ece6da', nen: '#e3dccf' };
var LD = [-0.45, -0.6];   /* huong nang (giong can-3d.js) de to dam mat ben */

function rgb(hex, f) { var c = new THREE.Color(hex); f = f || 1; return [c.r * f, c.g * f, c.b * f]; }
function dtKy(r) { var a = 0; for (var i = 0; i < r.length; i++) { var p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; }

function Buf() { this.p = []; this.c = []; }
Buf.prototype.v = function (x, y, z, c) { this.p.push(x, y, z); this.c.push(c[0], c[1], c[2]); };
Buf.prototype.geo = function () {
  var g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
  return g;
};

/* mat phang (co lo) o cao z */
function mat(B, nhom, z, col) {
  var ngoai = nhom[0].slice(); if (dtKy(ngoai) < 0) ngoai.reverse();
  var lo = nhom.slice(1).map(function (h) { h = h.slice(); if (dtKy(h) > 0) h.reverse(); return h; });
  var tat = [ngoai].concat(lo).reduce(function (a, r) { return a.concat(r); }, []);
  var tr = THREE.ShapeUtils.triangulateShape(ngoai.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), lo.map(function (h) { return h.map(function (p) { return new THREE.Vector2(p[0], p[1]); }); }));
  tr.forEach(function (t) { for (var k = 0; k < 3; k++) { var p = tat[t[k]]; B.v(p[0], p[1], z, col); } });
}
/* khoi dung: mat tren + mat ben moi vong (vien ngoai va lo), mat ben to theo huong nang */
function khoi(B, nhom, z0, z1, hex, topHex) {
  mat(B, nhom, z1, rgb(topHex));
  nhom.forEach(function (r, i) {
    var q = r.slice(), a = dtKy(q); if ((i === 0 && a < 0) || (i > 0 && a > 0)) q.reverse();   /* vien ngoai nguoc chieu kim dong ho, lo cung chieu: phap tuyen (dy,-dx) luon huong ra khoi khoi */
    for (var j = 0; j < q.length; j++) {
      var p = q[j], s = q[(j + 1) % q.length], dx = s[0] - p[0], dy = s[1] - p[1], L = Math.hypot(dx, dy); if (L < 1e-4) continue;
      var nx = dy / L, ny = -dx / L, f = 0.72 + 0.26 * Math.max(0, (nx * LD[0] + ny * LD[1]) / 0.75), c = rgb(hex, f);
      B.v(p[0], p[1], z0, c); B.v(s[0], s[1], z0, c); B.v(s[0], s[1], z1, c);
      B.v(p[0], p[1], z0, c); B.v(s[0], s[1], z1, c); B.v(p[0], p[1], z1, c);
    }
  });
}

export function taoTuongTang(opts) {
  opts = opts || {};
  var H = opts.H || 1.2, D = null, hinh = {}, dang = null, kDem = 1, kNang = { r: 1, g: 1, b: 1 };
  var nhom = { A: new THREE.Group(), B: new THREE.Group() };
  var mats = [];
  function to(m) { m.color.setRGB(kDem * kNang.r, kDem * kNang.g, kDem * kNang.b); }
  function lamMat(plane) { var m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, clippingPlanes: [plane] }); to(m); mats.push(m); return m; }
  var mA = null, mB = null;
  function dung(k) {
    var B = new Buf();
    (D.nen || []).forEach(function (r) { mat(B, [r], 0.006, rgb(MAU.nen)); });
    k.hanh_lang.forEach(function (n) { mat(B, n, 0.03, rgb(MAU.hanhLang)); });
    k.loi.forEach(function (n) { khoi(B, n, 0, H * 0.98, MAU.loi, MAU.loiDinh); });
    k.tuong.forEach(function (n) { khoi(B, n, 0, H, MAU.tuong, MAU.tuongDinh); });
    var g = B.geo(), a = new THREE.Mesh(g, mA), b = new THREE.Mesh(g, mB);
    [a, b].forEach(function (m) { m.frustumCulled = false; m.visible = false; m.renderOrder = 1; });
    nhom.A.add(a); nhom.B.add(b);
    return { a: a, b: b, tris: B.p.length / 9 };
  }
  function tim(ten) { var r = null; if (D && ten !== null && ten !== undefined) D.kieu.forEach(function (k) { if (k.tang.indexOf(String(ten)) >= 0) r = k; }); return r; }
  var api = {
    nhom: nhom,
    nap: function (url) {
      if (api._p) return api._p;
      api._p = fetch(url || 'data/tuong-tang.json').then(function (r) { if (!r.ok) throw new Error('khong co tuong-tang'); return r.json(); }).then(function (d) {
        D = d;
        var ph = (D.xoay_bac_deg || 0) * Math.PI / 180, u = new THREE.Vector3(Math.cos(ph), Math.sin(ph), 0), s = D.tach_thap_x_m || 0;
        mA = lamMat(new THREE.Plane(u.clone().negate(), s));    /* giu dot(p,u) <= s: thap A */
        mB = lamMat(new THREE.Plane(u.clone(), -s));            /* giu dot(p,u) >= s: thap B */
        return true;
      }).catch(function (e) { console.warn('Tuong theo ban ve khong nap duoc, giu tuong ruot can', e); D = null; return false; });
      return api._p;
    },
    co: function (ten) { return !!tim(ten); },
    /* hien tuong cua tang ten (dung hinh lan dau); tra ve true neu tang co ban ve */
    dat: function (ten) {
      var k = tim(ten);
      for (var n in hinh) { hinh[n].a.visible = false; hinh[n].b.visible = false; }
      if (!k) { dang = null; return false; }
      if (!hinh[k.ten]) { hinh[k.ten] = dung(k); }
      hinh[k.ten].a.visible = true; hinh[k.ten].b.visible = true; dang = k.ten;
      return true;
    },
    /* k: do toi ban dem; c: mau nang {r,g,b} (mau-nang.js), bo trong thi giu mau cu */
    dem: function (k, c) { kDem = k; if (c) kNang = c; mats.forEach(to); }
  };
  return api;
}
