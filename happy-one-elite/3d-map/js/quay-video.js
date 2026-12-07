/* Quay video ngay tren trang (07/12/2026, Nhung chon tu phan so voi Nexus). Tu viet, khong lay code cua ai.
   - Khung doc 9:16 / ngang 16:9 / vuong 1:1: thu ban do vao dung khung do giua man hinh (an het bang dieu khien), ve lai len mot canvas rieng va ghi bang MediaRecorder.
   - Kieu quay: bay vong quanh cho dang xem, bay tu xa vao cho dang xem (chon can truoc thi bay vao can), hoac tu dieu khien (toi da 60 giay).
   - Nhan can, cham can dang chon, nhan thap la chu HTML noi tren ban do nen khong co san trong hinh: doc vi tri tu xem-can.js (style.transform, tinh theo canvas) va ve lai tung khung.
   - Tieu de du an, dia chi, thong tin can dang chon ve o day duoi. Khong gia, khong tinh trang ban, khong logo CDT.
   API: initQuayVideo({ map, dieuHuong, slug, thongTin() -> { ten, diaChi, can: { ma, dong } | null } }) */
export function initQuayVideo(o) {
  var map = o.map, MAU = '#17181c', NHAN = '#85ced1', NHAN_CHU = '#10292b', FONT = "'Be Vietnam Pro', system-ui, sans-serif";
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return null;   /* trinh duyet khong ghi duoc thi khong hien nut */

  var nut = document.createElement('button'); nut.type = 'button'; nut.className = 'dh-auto qv-nut'; nut.innerHTML = '<span class="qv-cham"></span>Quay video';
  (document.getElementById('dh') || document.body).appendChild(nut);

  var st = { khung: 'doc', kieu: 'vong', dai: 15, chu: true };
  var pn = document.createElement('div'); pn.className = 'qv-pn'; pn.hidden = true; document.body.appendChild(pn);
  var bar = document.createElement('div'); bar.className = 'qv-bar'; bar.hidden = true;
  bar.innerHTML = '<span class="qv-cham"></span><b class="qv-tg">00:00</b><button type="button" class="qv-dung">Dừng</button>';
  document.body.appendChild(bar);

  var GOI = { vong: 'Camera bay vòng quanh chỗ đang xem.', vao: 'Camera bay từ xa vào chỗ đang xem. Muốn bay vào một căn thì chọn căn trước.', tay: 'Chị tự kéo, xoay bản đồ, bấm Dừng khi xong (tối đa 60 giây).' };
  function seg(k, ds) { return '<div class="qv-seg" data-k="' + k + '">' + ds.map(function (d) { return '<button type="button" data-v="' + d[0] + '"' + (String(st[k]) === String(d[0]) ? ' class="on"' : '') + '>' + d[1] + '</button>'; }).join('') + '</div>'; }
  function veBang() {
    pn.innerHTML = '<button type="button" class="qv-x" aria-label="Đóng">×</button><h3>Quay video</h3>' +
      '<p class="qv-l">Khung hình</p>' + seg('khung', [['doc', 'Dọc 9:16'], ['ngang', 'Ngang 16:9'], ['vuong', 'Vuông 1:1']]) +
      '<p class="qv-l">Cách quay</p>' + seg('kieu', [['vong', 'Bay vòng'], ['vao', 'Bay vào'], ['tay', 'Tự điều khiển']]) +
      '<p class="qv-goi">' + GOI[st.kieu] + '</p>' +
      (st.kieu === 'tay' ? '' : '<p class="qv-l">Độ dài</p>' + seg('dai', [[10, '10 giây'], [15, '15 giây'], [30, '30 giây']])) +
      '<label class="qv-chk"><input type="checkbox"' + (st.chu ? ' checked' : '') + '> Hiện nhãn căn và tên dự án</label>' +
      '<button type="button" class="btn pri qv-bd">Bắt đầu quay</button>';
    pn.querySelector('.qv-x').onclick = dong;
    pn.querySelectorAll('.qv-seg').forEach(function (s) {
      s.querySelectorAll('button').forEach(function (b) { b.onclick = function () { var v = b.dataset.v; st[s.dataset.k] = s.dataset.k === 'dai' ? +v : v; veBang(); }; });
    });
    pn.querySelector('.qv-chk input').onchange = function (e) { st.chu = e.target.checked; };
    pn.querySelector('.qv-bd').onclick = batDau;
  }
  function mo() { if (dang) return; veBang(); pn.hidden = false; }
  function dong() { pn.hidden = true; if (url) { URL.revokeObjectURL(url); url = null; } }
  nut.addEventListener('click', function () { pn.hidden ? mo() : dong(); });

  /* ---------- ghi hinh ---------- */
  var dang = false, rec = null, khuc = [], cv = null, cx = null, outW = 0, outH = 0, khungCss = null, cam0 = null, camGoc = null, t0 = 0, dai = 0, raf = 0, lanCuoi = 0, url = null, mime = '';
  var labBoxes = function () { return Array.prototype.slice.call(document.querySelectorAll('.xc-labels')); };
  function chonMime() {
    var ds = ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    for (var i = 0; i < ds.length; i++) if (MediaRecorder.isTypeSupported(ds[i])) return ds[i];
    return '';
  }
  function tinhKhung() {
    var W = window.innerWidth, H = window.innerHeight, r = st.khung === 'doc' ? 9 / 16 : (st.khung === 'vuong' ? 1 : 16 / 9);
    var maxW = W - 24, maxH = H - 76, w = maxW, h = w / r;
    if (h > maxH) { h = maxH; w = h * r; }
    w = Math.floor(w); h = Math.floor(h);
    return { left: Math.floor((W - w) / 2), top: 62 + Math.floor((maxH - h) / 2), w: w, h: h };
  }
  function datKhung(k) {
    var mapEl = map.getContainer(), ds = [mapEl].concat(labBoxes());
    ds.forEach(function (e) {
      if (k) { e.style.left = k.left + 'px'; e.style.top = k.top + 'px'; e.style.width = k.w + 'px'; e.style.height = k.h + 'px'; e.style.right = 'auto'; e.style.bottom = 'auto'; }
      else { e.style.left = e.style.top = e.style.width = e.style.height = e.style.right = e.style.bottom = ''; }
    });
    map.resize();
  }
  function batDau() {
    mime = chonMime(); if (!mime) { pn.querySelector('.qv-goi').textContent = 'Trình duyệt này không ghi được video. Chị thử Chrome hoặc Edge bản mới.'; return; }
    pn.hidden = true; dang = true;
    if (o.dieuHuong && o.dieuHuong.stop) o.dieuHuong.stop();
    map.stop();
    var coCao = typeof map.setCenterElevation === 'function' && typeof map.setCenterClampedToGround === 'function';
    camGoc = { center: map.getCenter(), zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing(), padding: map.getPadding(),
      cao: coCao ? map.getCenterElevation() : 0, bam: coCao && map.getCenterClampedToGround ? map.getCenterClampedToGround() : true };
    map.jumpTo({ padding: { top: 0, bottom: 0, left: 0, right: 0 } });   /* trang chua le cho bang danh sach va the can; khung quay hep nen bo le de cho dang xem nam giua */
    /* co can dang chon: lay chinh can do (o do cao tang) lam tam khung va tam xoay, khong thi tang dang boc lot khoi mep tren */
    var tt = o.thongTin ? o.thongTin() : {};
    if (coCao && tt.can && tt.can.ll) {
      var ll = window.TL ? window.TL.ll(tt.can.ll) : tt.can.ll;
      map.setCenterClampedToGround(false); map.setCenterElevation(tt.can.cao || 0); map.jumpTo({ center: ll });
    }
    cam0 = { center: map.getCenter(), zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing() };
    document.body.classList.add('qv-on');
    khungCss = tinhKhung(); datKhung(khungCss);
    var mc = map.getCanvas(), ngan = Math.min(mc.width, mc.height), s = Math.min(1080, Math.max(720, ngan));
    var r = st.khung === 'doc' ? 16 / 9 : (st.khung === 'vuong' ? 1 : 9 / 16);   /* dai / ngan theo chieu doc */
    if (st.khung === 'ngang') { outH = s; outW = Math.round(s * 16 / 9); } else { outW = s; outH = Math.round(s * r); }
    outW -= outW % 2; outH -= outH % 2;
    cv = document.createElement('canvas'); cv.width = outW; cv.height = outH; cx = cv.getContext('2d');
    var luong = cv.captureStream(30);
    rec = new MediaRecorder(luong, { mimeType: mime, videoBitsPerSecond: outW * outH > 1e6 ? 10e6 : 6e6 });
    khuc = []; rec.ondataavailable = function (e) { if (e.data && e.data.size) khuc.push(e.data); };
    rec.onstop = xong;
    dai = st.kieu === 'tay' ? 60 : st.dai;
    bar.hidden = false; capNhatGio(0);
    map.on('render', ve);
    /* doi ban do ve lai o kich thuoc moi roi moi bat dau ghi */
    requestAnimationFrame(function () { requestAnimationFrame(function () { rec.start(250); t0 = performance.now(); lanCuoi = 0; raf = requestAnimationFrame(nhip); }); });
  }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function nhip(now) {
    if (!dang) return;
    var t = (now - t0) / 1000, u = Math.min(1, t / dai);
    capNhatGio(t);
    if (st.kieu === 'vong') {
      var e = u - Math.sin(2 * Math.PI * u) / (2 * Math.PI);   /* deu o giua, cham dan hai dau */
      map.jumpTo({ bearing: cam0.bearing + 8 * dai * e, zoom: cam0.zoom + 0.35 * e, pitch: cam0.pitch < 35 ? 35 + (55 - 35) * Math.min(1, u * 4) : cam0.pitch });
    } else if (st.kieu === 'vao') {
      var a = Math.min(1, u / 0.78), k = ease(a), quay = u > 0.78 ? (u - 0.78) / 0.22 : 0;
      map.jumpTo({ zoom: cam0.zoom - 2.4 * (1 - k), pitch: Math.max(15, cam0.pitch - 25) + (cam0.pitch - Math.max(15, cam0.pitch - 25)) * k, bearing: cam0.bearing - 75 * (1 - k) + 10 * quay });
    } else if (now - lanCuoi > 33) { lanCuoi = now; map.triggerRepaint(); }
    if (u >= 1) { dung(); return; }
    raf = requestAnimationFrame(nhip);
  }
  function capNhatGio(t) {
    function mm(x) { x = Math.floor(x); return (x < 600 ? '0' : '') + Math.floor(x / 60) + ':' + (x % 60 < 10 ? '0' : '') + (x % 60); }
    bar.querySelector('.qv-tg').textContent = mm(t) + (st.kieu === 'tay' ? '' : ' / ' + mm(dai));
  }
  function dung() {
    if (!dang) return;
    dang = false; cancelAnimationFrame(raf); map.off('render', ve);
    if (rec && rec.state !== 'inactive') rec.stop();
    bar.hidden = true; document.body.classList.remove('qv-on'); datKhung(null);
    if (camGoc) {   /* tra camera ve nhu truoc khi quay (do cao tam, le); tu dieu khien thi giu cho nguoi dung dang dung */
      if (typeof map.setCenterElevation === 'function') { map.setCenterElevation(camGoc.cao || 0); map.setCenterClampedToGround(camGoc.bam !== false); }
      map.jumpTo(st.kieu !== 'tay' ? camGoc : { padding: camGoc.padding });
    }
  }
  bar.querySelector('.qv-dung').onclick = dung;
  document.addEventListener('keydown', function (e) { if (dang && e.key === 'Escape') dung(); });
  function xong() {
    var blob = new Blob(khuc, { type: mime.split(';')[0] }); khuc = [];
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(blob);
    var d = new Date(), p2 = function (x) { return (x < 10 ? '0' : '') + x; };
    var tt = o.thongTin ? o.thongTin() : {}, ten = (o.slug || 'du-an') + '-' + (tt.can ? tt.can.ma.replace(/^Căn\s*/, '').replace(/[^A-Za-z0-9.\-]/g, '') : 'toan-canh') + '-' + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + '-' + p2(d.getHours()) + p2(d.getMinutes()) + (mime.indexOf('mp4') >= 0 ? '.mp4' : '.webm');
    pn.innerHTML = '<button type="button" class="qv-x" aria-label="Đóng">×</button><h3>Video đã quay xong</h3>' +
      '<video class="qv-xem qv-' + st.khung + '" src="' + url + '" controls playsinline loop autoplay muted></video>' +
      '<p class="qv-goi">' + outW + ' x ' + outH + ', ' + (blob.size / 1048576).toFixed(1).replace('.', ',') + ' MB, ' + (mime.indexOf('mp4') >= 0 ? 'MP4' : 'WebM') + '</p>' +
      '<div class="card-btns two"><a class="btn pri" download="' + ten + '" href="' + url + '">Tải về máy</a><button type="button" class="btn qv-lai">Quay lại</button></div>';
    pn.hidden = false;
    pn.querySelector('.qv-x').onclick = dong;
    pn.querySelector('.qv-lai').onclick = function () { URL.revokeObjectURL(url); url = null; veBang(); };
  }

  /* ---------- ve moi khung: anh ban do + chu ---------- */
  function xy(el) {   /* vi tri ma xem-can.js dat (px, theo canvas) */
    var m = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(el.style.transform || ''); return m ? [+m[1], +m[2]] : null;
  }
  function tron(x, y, w, h, r) { cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); }
  function ve() {
    if (!dang || !cx) return;
    var mc = map.getCanvas();
    cx.globalAlpha = 1; cx.drawImage(mc, 0, 0, mc.width, mc.height, 0, 0, outW, outH);
    if (!st.chu) return;
    var s = outW / mc.clientWidth;
    /* nhan can: o trang bo tron, so can dam, loai can nho */
    document.querySelectorAll('.xc-labels .xc-lab:not(.off)').forEach(function (el) {
      var p = xy(el); if (!p) return;
      var b = el.querySelector('b'), i = el.querySelector('i'), tb = b ? b.textContent : '', ti = i ? i.textContent : '';
      cx.font = '700 ' + 13 * s + 'px ' + FONT; var w1 = cx.measureText(tb).width;
      cx.font = '500 ' + 9 * s + 'px ' + FONT; var w2 = cx.measureText(ti).width;
      var w = Math.max(w1, w2) + 12 * s, h = 28 * s, x = p[0] * s - w / 2, y = p[1] * s - h / 2;
      cx.globalAlpha = el.classList.contains('dim') ? 0.3 : 1;
      cx.shadowColor = 'rgba(40,20,26,.3)'; cx.shadowBlur = 4 * s; cx.shadowOffsetY = s;
      cx.fillStyle = 'rgba(255,255,255,.92)'; tron(x, y, w, h, 7 * s); cx.fill();
      cx.shadowColor = 'transparent'; cx.textAlign = 'center'; cx.textBaseline = 'alphabetic';
      cx.fillStyle = MAU; cx.font = '700 ' + 13 * s + 'px ' + FONT; cx.fillText(tb, p[0] * s, y + 14 * s);
      cx.fillStyle = '#6b6f78'; cx.font = '500 ' + 9 * s + 'px ' + FONT; cx.fillText(ti, p[0] * s, y + 24.5 * s);
    });
    cx.globalAlpha = 1;
    /* nhan thap */
    document.querySelectorAll('.tw-lab:not(.off)').forEach(function (el) {
      var p = xy(el); if (!p) return;
      cx.font = '700 ' + 12 * s + 'px ' + FONT; var w = cx.measureText(el.textContent).width + 20 * s, h = 22 * s, x = p[0] * s - w / 2, y = p[1] * s - h;
      cx.shadowColor = 'rgba(20,24,35,.22)'; cx.shadowBlur = 10 * s; cx.fillStyle = 'rgba(255,255,255,.95)'; tron(x, y, w, h, h / 2); cx.fill(); cx.shadowColor = 'transparent';
      cx.strokeStyle = 'rgba(23,24,28,.08)'; cx.lineWidth = 1 * s; cx.stroke();
      cx.fillStyle = '#17181c'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(el.textContent, p[0] * s, y + h / 2 + 0.5 * s);
    });
    /* cham can dang chon */
    var dot = document.getElementById('xc-dot');
    if (dot && !dot.hidden && dot.textContent) {
      var q = xy(dot);
      if (q) {
        cx.font = '700 ' + 11 * s + 'px ' + FONT; var dw = Math.max(24 * s, cx.measureText(dot.textContent).width + 14 * s), dh = 24 * s;
        cx.shadowColor = 'rgba(20,24,35,.35)'; cx.shadowBlur = 8 * s; cx.fillStyle = NHAN; tron(q[0] * s - dw / 2, q[1] * s - dh / 2, dw, dh, dh / 2); cx.fill(); cx.shadowColor = 'transparent';
        cx.strokeStyle = '#fff'; cx.lineWidth = 2 * s; cx.stroke();
        cx.fillStyle = NHAN_CHU; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(dot.textContent, q[0] * s, q[1] * s + 0.5 * s);
      }
    }
    /* tieu de duoi khung */
    var tt = o.thongTin ? o.thongTin() : {}, u = Math.min(outW, outH) / 720, pad = 28 * u;
    var gh = (tt.can ? 150 : 118) * u, g = cx.createLinearGradient(0, outH - gh, 0, outH);
    g.addColorStop(0, 'rgba(14,16,22,0)'); g.addColorStop(1, 'rgba(14,16,22,.62)');
    cx.fillStyle = g; cx.fillRect(0, outH - gh, outW, gh);
    cx.textAlign = 'left'; cx.textBaseline = 'alphabetic'; cx.fillStyle = '#fff';
    var y0 = outH - pad - (tt.can ? 48 * u : 0);
    cx.font = '700 ' + 34 * u + 'px ' + FONT; cx.fillText(tt.ten || '', pad, y0 - 24 * u);
    cx.font = '500 ' + 17 * u + 'px ' + FONT; cx.globalAlpha = 0.9; cx.fillText(tt.diaChi || '', pad, y0); cx.globalAlpha = 1;
    if (tt.can) {
      cx.font = '700 ' + 18 * u + 'px ' + FONT; var w0 = cx.measureText(tt.can.ma).width + 22 * u, yc = outH - pad - 22 * u;
      cx.fillStyle = NHAN; tron(pad, yc - 2 * u, w0, 30 * u, 15 * u); cx.fill();
      cx.fillStyle = NHAN_CHU; cx.textBaseline = 'middle'; cx.fillText(tt.can.ma, pad + 11 * u, yc + 13.5 * u); cx.fillStyle = '#fff';
      cx.font = '500 ' + 16 * u + 'px ' + FONT; cx.fillText(tt.can.dong || '', pad + w0 + 12 * u, yc + 13.5 * u);
    }
    cx.textAlign = 'right'; cx.textBaseline = 'alphabetic'; cx.font = '600 ' + 13 * u + 'px ' + FONT; cx.globalAlpha = 0.85; cx.fillStyle = '#fff';
    cx.fillText('Bản demo - Puldigi', outW - pad, outH - pad);
    cx.font = '500 ' + 10 * u + 'px ' + FONT; cx.globalAlpha = 0.75; cx.fillText('© OpenStreetMap contributors', outW - pad, outH - pad - 18 * u); cx.globalAlpha = 1;   /* ghi nguon ban do nen */
  }
  return { dung: dung };
}
