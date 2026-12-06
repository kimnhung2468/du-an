/* San tang dang boc = chinh anh mat bang CDT (06/12/2026).
   Du lieu: data/ban-ve-tang.json, sinh boi cong-cu/ban-ve-tang.ps1 tu trang 12 e-leaflet CDT (2 kieu tang dien hinh xen ke).
   Moi kieu: anh mau (jpg) + mat na vien toa (png, trang = trong toa) + 4 goc anh theo met.
   Toa do cuc bo giong khoi-toa.js / can-3d.js: x = Dong, y = Bac (met), goc = tam hai thap.
   API: taoBanVe(map) -> { group, co(ten), dat(ten, hienA, hienB) -> true neu tang co ban ve, dem(0..1) }.
   Anh chi nap khi bat tang do lan dau. */
import * as THREE from '../vendor/three.module.min.js';

export function taoBanVe(map) {
  var group = new THREE.Group(), D = null, tex = {}, dang = null, cho = null;
  var U = { map: { value: null }, mask: { value: null }, uShowA: { value: 1 }, uShowB: { value: 1 }, uSplit: { value: 0 }, uCS: { value: new THREE.Vector2(1, 0) }, uNight: { value: 0 } };
  var mat = new THREE.ShaderMaterial({
    uniforms: U, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv; varying vec2 vP; void main(){ vUv = uv; vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: [
      'uniform sampler2D map, mask; uniform float uShowA, uShowB, uSplit, uNight; uniform vec2 uCS; varying vec2 vUv; varying vec2 vP;',
      'void main(){',
      '  float isB = dot(vP, uCS) < uSplit ? 0.0 : 1.0;',
      '  if ((isB < 0.5 && uShowA < 0.5) || (isB > 0.5 && uShowB < 0.5)) discard;',
      '  if (texture2D(mask, vUv).r < 0.5) discard;',
      '  gl_FragColor = vec4(texture2D(map, vUv).rgb * mix(1.0, 0.72, uNight), 1.0);',
      '}'].join('\n')
  });
  var mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat); mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.visible = false; group.add(mesh);
  function anh(url) { var t = new THREE.TextureLoader().load(url, function () { map.triggerRepaint(); }); t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; return t; }
  function tim(ten) { var b = null; if (D && ten !== null && ten !== undefined) D.ban.forEach(function (x) { if (x.tang.indexOf(String(ten)) >= 0) b = x; }); return b; }
  var api = {
    group: group,
    nap: fetch('data/ban-ve-tang.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      D = d; if (!D) return;
      var ph = (D.xoay_bac_deg || 0) * Math.PI / 180; U.uCS.value.set(Math.cos(ph), Math.sin(ph)); U.uSplit.value = D.tach_thap_x_m || 0;
      if (cho) { var c = cho; cho = null; if (c.cb) c.cb(api.dat(c.ten, c.a, c.b)); }
    }).catch(function () {}),
    co: function (ten) { return !!tim(ten); },
    /* bat ban ve cho tang ten; tra ve true neu tang co ban ve. cb (neu co) goi lai khi du lieu nap xong muon */
    dat: function (ten, hienA, hienB, cb) {
      if (!D) { cho = { ten: ten, a: hienA, b: hienB, cb: cb }; mesh.visible = false; return false; }
      var b = tim(ten);
      if (!b) { mesh.visible = false; return false; }
      if (!tex[b.ten]) tex[b.ten] = { map: anh(b.anh), mask: anh(b.mat_na) };
      if (dang !== b.ten) {
        var g = b.goc, z = 0.035, geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute([g[0][0], g[0][1], z, g[1][0], g[1][1], z, g[2][0], g[2][1], z, g[3][0], g[3][1], z], 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2));
        geo.setIndex([0, 2, 1, 0, 3, 2]);
        mesh.geometry.dispose(); mesh.geometry = geo; dang = b.ten;
      }
      U.map.value = tex[b.ten].map; U.mask.value = tex[b.ten].mask;
      U.uShowA.value = hienA ? 1 : 0; U.uShowB.value = hienB ? 1 : 0;
      mesh.visible = true; map.triggerRepaint(); return true;
    },
    tat: function () { mesh.visible = false; },
    dem: function (n) { U.uNight.value = n; }
  };
  return api;
}
