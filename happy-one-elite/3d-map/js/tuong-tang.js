/* Tuong, loi thang, hanh lang tang dien hinh dung theo net ban ve CDT (06/12/2026).
   Du lieu: data/tuong-tang.json, sinh boi cong-cu/tuong-ban-ve.ps1 tu trang 12 e-leaflet CDT (2 kieu tang xen ke: chan 8-20, le 9-21).
   Moi kieu: tuong / loi / hanh_lang la danh sach [vien ngoai, lo...] theo met (x = Dong, y = Bac, goc = tam hai thap, giong can-3d.js); nen = vien hai thap.
   Dung: tuong va loi thang la khoi dung tu 0 len H (cung chieu cao tuong ruot can), hanh lang va nen la tam phang.
   Mau bake vao dinh (MeshBasicMaterial) de khong phu thuoc chieu mat (ma tran lop MapLibre lat truc y).
   Tach thap A / B bang mat phang cat (clippingPlanes) theo duong tach thap, giong ban-ve-san truoc day.
   Thang may / thang bo / hop ky thuat / phong rac: data/thang-tang.json (cong-cu/thang-tang.py), dung o ham thang() ben duoi.
   API: taoTuongTang({ H }) -> { nhom: {A, B}, nap(url) -> Promise, co(ten), dat(ten) -> true neu tang co ban ve, dem(k) }. */
import * as THREE from '../vendor/three.module.min.js';

var MAU = { tuong: '#f3efe8', tuongDinh: '#5d4c41', hanhLang: '#ece6da', nen: '#e3dccf',
  /* 07/12 Nhung bao "to mau": moi cong nang mot mau nhat de doc ra ngay - thang may aqua (hop mau nhan Aqua Splash), thang bo + thoat hiem san ho, phong rac xanh la, hop ky thuat tim khoi, san loi aqua rat nhat */
  nocCabin: '#9fd6d9', nocCabinTrong: '#7cc4c8', cuaThang: '#b9c3c7', khungCua: '#8fa1a6', buc: '#f4c3b2', bucMat: '#d9927c', tayVin: '#8a9399',
  hop: '#c9c2e2', hopDinh: '#ddd8ef', phongRac: '#d4ecc9', ongRac: '#b9c3c7', ongRacDinh: '#d3dade', canhCua: '#c9a77d', canhCuaDinh: '#d9bb92', sanLoi: '#e6f4f4' };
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


/* ---- thang may, thang bo, hop ky thuat, phong rac (data/thang-tang.json) ---- */
function bil(q, u, v) { var a = q[0], b = q[1], c = q[2], d = q[3]; return [(1 - u) * (1 - v) * a[0] + u * (1 - v) * b[0] + u * v * c[0] + (1 - u) * v * d[0], (1 - u) * (1 - v) * a[1] + u * (1 - v) * b[1] + u * v * c[1] + (1 - u) * v * d[1]]; }
function vong(q, u0, u1, v0, v1) { return [bil(q, u0, v0), bil(q, u1, v0), bil(q, u1, v1), bil(q, u0, v1)]; }
function dai(a, b) { return Math.hypot(b[0] - a[0], b[1] - a[1]); }
/* tay vin mong: thanh nghieng tu P0 (cao za) den P1 (cao zb) */
function tayVin(B, P0, P1, za, zb, hex) {
  var dx = P1[0] - P0[0], dy = P1[1] - P0[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * 0.022, ny = dx / L * 0.022, t = 0.022, c = rgb(hex), c2 = rgb(hex, 0.8);
  var a0 = [P0[0] + nx, P0[1] + ny], b0 = [P0[0] - nx, P0[1] - ny], a1 = [P1[0] + nx, P1[1] + ny], b1 = [P1[0] - nx, P1[1] - ny];
  function quad(p, q, r, s, zp, zq, zr, zs, col) { B.v(p[0], p[1], zp, col); B.v(q[0], q[1], zq, col); B.v(r[0], r[1], zr, col); B.v(p[0], p[1], zp, col); B.v(r[0], r[1], zr, col); B.v(s[0], s[1], zs, col); }
  quad(a0, b0, b1, a1, za, za, zb, zb, c);
  quad(a0, a1, a1, a0, za, zb, zb - t, za - t, c2);
  quad(b0, b1, b1, b0, za, zb, zb - t, za - t, c2);
}
function thangMay(B, m, H) {
  var n = m.n, k = m.cua, q = [m.q[k % 4], m.q[(k + 1) % 4], m.q[(k + 2) % 4], m.q[(k + 3) % 4]], L = dai(q[0], q[1]), gu = 0.06 / L, ep = 0.015 / L;
  for (var i = 0; i < n; i++) {
    var u0 = i / n, u1 = (i + 1) / n, a = u0 + (i === 0 ? ep : gu), b = u1 - (i === n - 1 ? ep : gu);
    khoi(B, [vong(q, a, b, 0.06, 0.97)], 0.03, 0.05, MAU.nocCabin, MAU.nocCabin);                      /* noc cabin */
    mat(B, [vong(q, a + (b - a) * 0.2, b - (b - a) * 0.2, 0.3, 0.8)], 0.056, rgb(MAU.nocCabinTrong));   /* nap kiem tra tren noc */
    var m1 = (a + b) / 2, g = 0.012 / L, kc = 0.05 / L;
    khoi(B, [vong(q, a + kc * 1.2, m1 - g, 0, 0.045)], 0.03, H * 0.8, MAU.cuaThang, MAU.cuaThang);       /* hai canh cua inox */
    khoi(B, [vong(q, m1 + g, b - kc * 1.2, 0, 0.045)], 0.03, H * 0.8, MAU.cuaThang, MAU.cuaThang);
    khoi(B, [vong(q, a, a + kc, 0, 0.05)], 0.03, H * 0.86, MAU.khungCua, MAU.khungCua);                  /* khung cua manh */
    khoi(B, [vong(q, b - kc, b, 0, 0.05)], 0.03, H * 0.86, MAU.khungCua, MAU.khungCua);
    if (i > 0) khoi(B, [vong(q, u0 - gu * 0.5, u0 + gu * 0.5, 0.0, 1)], 0, H * 0.98, MAU.tuong, MAU.tuongDinh);   /* vach giua hai gieng */
  }
}
function thangBo(B, t, H) {
  var q = t.q, sl = t.chieu_nghi || 0.27, Ls = dai(q[0], q[3]), nb = t.buc || Math.max(6, Math.min(12, Math.round((1 - sl) * Ls / 0.29)));
  var Zl = H * 0.48, Zt = H * 0.98, t1 = [0.035, 0.465], t2 = [0.535, 0.965];
  khoi(B, [vong2(q, 0.0, sl, 0.035, 0.965)], 0, Zl, MAU.bucMat, MAU.buc);                    /* chieu nghi */
  for (var i = 0; i < nb; i++) {
    var sa = 1 - (1 - sl) * i / nb, sb = 1 - (1 - sl) * (i + 1) / nb;                          /* ve len: tu cua vao den chieu nghi */
    khoi(B, [vong2(q, sb, sa, t1[0], t1[1])], 0, Zl * (i + 1) / nb, MAU.bucMat, MAU.buc);
    var sc = sl + (1 - sl) * i / nb, sd = sl + (1 - sl) * (i + 1) / nb;                        /* ve hai: tu chieu nghi len tang tren */
    khoi(B, [vong2(q, sc, sd, t2[0], t2[1])], 0, Zl + (Zt - Zl) * (i + 1) / nb, MAU.bucMat, MAU.buc);
  }
  khoi(B, [vong2(q, sl, 1, 0.47, 0.53)], 0, Zt, MAU.tuong, MAU.tuongDinh);                    /* vach giua hai ve */
  var oc = 0.2;
  tayVin(B, pt(q, 1, 0.455), pt(q, sl, 0.455), 0 + oc, Zl + oc, MAU.tayVin);
  tayVin(B, pt(q, sl, 0.545), pt(q, 1, 0.545), Zl + oc, Zt + 0.1, MAU.tayVin);
}
function pt(q, s, t) { return bilS(q, s, t); }
function bilS(q, s, t) { var a = q[0], b = q[1], c = q[2], d = q[3], r = []; for (var k = 0; k < 2; k++) r[k] = a[k] + s * (d[k] - a[k]) + t * (b[k] - a[k]) + s * t * (c[k] - b[k] - d[k] + a[k]); return r; }
function vong2(q, s0, s1, t0, t1) { return [bilS(q, s0, t0), bilS(q, s0, t1), bilS(q, s1, t1), bilS(q, s1, t0)]; }
function phongRac(B, r, H) {
  mat(B, [r.room], 0.036, rgb(MAU.phongRac));
  khoi(B, [r.ong], 0.03, H * 0.92, MAU.ongRac, MAU.ongRacDinh);                                 /* ong do rac */
  var o = r.ong, c = [(o[0][0] + o[2][0]) / 2, (o[0][1] + o[2][1]) / 2], ho = o.map(function (p) { return [c[0] + (p[0] - c[0]) * 0.55, c[1] + (p[1] - c[1]) * 0.55]; });
  mat(B, [ho], H * 0.92 + 0.004, rgb(MAU.tayVin));                                              /* mieng ong */
  var a = r.cua[0], b = r.cua[1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * 0.03, ny = dx / L * 0.03;
  khoi(B, [[[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]]], 0.03, H * 0.78, MAU.canhCua, MAU.canhCuaDinh);   /* canh cua dang mo */
}

export function taoTuongTang(opts) {
  opts = opts || {};
  var H = opts.H || 1.2, D = null, T = null, hinh = {}, dang = null, kDem = 1, kNang = { r: 1, g: 1, b: 1 };
  var nhom = { A: new THREE.Group(), B: new THREE.Group() };
  var mats = [];
  function to(m) { m.color.setRGB(kDem * kNang.r, kDem * kNang.g, kDem * kNang.b); }
  function lamMat(plane) { var m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, clippingPlanes: [plane] }); to(m); mats.push(m); return m; }
  var mA = null, mB = null;
  function dung(k) {
    var B = new Buf();
    (D.nen || []).forEach(function (r) { mat(B, [r], 0.006, rgb(MAU.nen)); });
    k.hanh_lang.forEach(function (n) { mat(B, n, 0.03, rgb(MAU.hanhLang)); });
    k.loi.forEach(function (n) { mat(B, n, 0.03, rgb(MAU.sanLoi)); });   /* loi thang: san sang, dung chi tiet ben duoi */
    if (T) {
      T.may.forEach(function (m) { thangMay(B, m, H); });
      T.thang.forEach(function (t) { thangBo(B, t, H); });
      (T.hop || []).forEach(function (h) { khoi(B, [h.q], 0, H * 0.9, MAU.hop, MAU.hopDinh); });
      (T.phong_rac || []).forEach(function (r) { phongRac(B, r, H); });
    }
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
      var pT = fetch('data/thang-tang.json').then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
      api._p = Promise.all([fetch(url || 'data/tuong-tang.json').then(function (r) { if (!r.ok) throw new Error('khong co tuong-tang'); return r.json(); }), pT]).then(function (rs) {
        var d = rs[0]; T = rs[1]; D = d;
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
