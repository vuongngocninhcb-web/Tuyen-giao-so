/* App Tuyên giáo số Cao Bằng - giao diện (chạy trên GitHub Pages, cài được thành app).
   Dữ liệu lấy từ máy chủ Apps Script (config.js: API). Không lưu mật khẩu trên máy; chỉ lưu mã phiên
   và bản sao số liệu lần tải gần nhất để xem khi mạng yếu. */
(function () {
  'use strict';
  var CF = window.TGS_CONFIG || {}, API = CF.API || '', XEM_THU = !API;
  var K_PHIEN = 'tgs-phien', K_SAO = 'tgs-sao-', K_AN_NUT = 'tgs-an-nut-cai';
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var lien = function (u) { return /^https:\/\//.test(String(u || '')) ? esc(u) : ''; };
  var S = { phien: null, du: null, tab: '', loc: 'chua' };
  try { S.phien = JSON.parse(localStorage.getItem(K_PHIEN) || 'null'); } catch (e) {}

  /* ---------------- Gọi máy chủ ---------------- */
  function goi(fn, a) {
    if (XEM_THU) return new Promise(function (ok) { ok(XT.goi(fn, a)); });
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: fn, t: S.phien && S.phien.t, a: a || {} }), redirect: 'follow' })
      .then(function (r) { if (!r.ok) throw new Error('Máy chủ trả lỗi ' + r.status); return r.json(); })
      .then(function (r) {
        if (!r.ok && r.hetPhien) { dangXuatMay(); throw new Error(r.loi); }
        if (!r.ok && r.doiMK) { manDoiMK(true); throw new Error(r.loi); }
        if (!r.ok) throw new Error(r.loi || 'Có lỗi.');
        return r.kq;
      });
  }
  function bao(s) { var b = $('baoNhanh'); b.textContent = s; b.hidden = false; clearTimeout(bao.t); bao.t = setTimeout(function () { b.hidden = true; }, 3500); }
  function luuPhien(p) { if (!S.phien || !p || S.phien.t !== p.t) { S.tab = ''; S.ckNhom = ''; S.tc = S.ti = S.ql = null; S.vbMuc = ''; S.tvD = {}; S.lkD = {}; S.tinSo = 9; S.hnD = {}; S.slD = {}; } S.phien = p; try { localStorage.setItem(K_PHIEN, JSON.stringify(p)); } catch (e) {} }
  function dangXuatMay() { try { localStorage.removeItem(K_PHIEN); } catch (e) {} S.phien = null; S.du = null; S.tab = ''; S.tc = S.ti = S.ql = null; manCongKhai(); }

  /* ---------------- Đăng nhập ---------------- */
  function manDangNhap(loi) {
    $('thanhDuoi').hidden = true; $('nutDN').hidden = true; $('mang').hidden = true; $('phuDe').textContent = 'Ban Tuyên giáo Tỉnh uỷ Cao Bằng';
    var h = '<form class="dn" id="fDN" autocomplete="on"><h1>Đăng nhập</h1><p class="goiY">Tài khoản do Văn phòng Ban Tuyên giáo Tỉnh uỷ cấp cho từng đảng bộ, cán bộ của Ban.</p>'
      + '<label for="tenDN">Tên đăng nhập</label><input id="tenDN" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required>'
      + '<label for="matKhau">Mật khẩu</label><input id="matKhau" name="password" type="password" autocomplete="current-password" required>'
      + '<p class="loi" id="loiDN">' + esc(loi || '') + '</p><button class="nut rong" type="submit">Đăng nhập</button>'
      + (XEM_THU ? '<h2>Xem thử (dữ liệu minh hoạ)</h2><div class="loc"><button type="button" data-xt="dv">Đảng bộ</button><button type="button" data-xt="ban">Ban Tuyên giáo</button><button type="button" data-xt="tt">Thường trực Tỉnh uỷ</button></div>' : '')
      + '<p class="chan">Quên mật khẩu: liên hệ Văn phòng Ban để được đặt lại.</p><p class="chan"><a href="#" id="veCK">Quay lại thông tin công khai</a></p></form>';
    $('noiDung').innerHTML = h;
    $('veCK').onclick = function (e) { e.preventDefault(); S.tab = ''; manCongKhai(); };
    $('fDN').addEventListener('submit', function (e) {
      e.preventDefault();
      var b = e.target.querySelector('button[type=submit]'); b.disabled = true; $('loiDN').textContent = '';
      goi('dangNhap', { tenDN: $('tenDN').value.trim(), matKhau: $('matKhau').value })
        .then(function (k) { luuPhien({ t: k.t, user: k.user }); if (k.user.phaiDoiMK) manDoiMK(true); else taiTrangChu(); })
        .catch(function (err) { $('loiDN').textContent = err.message; b.disabled = false; });
    });
    [].forEach.call(document.querySelectorAll('[data-xt]'), function (b) {
      b.addEventListener('click', function () { var k = XT.goi('dangNhap', { tenDN: 'xt-' + b.dataset.xt }); luuPhien({ t: k.t, user: k.user }); taiTrangChu(); });
    });
  }
  function manDoiMK(batBuoc) {
    moThe(batBuoc ? 'Đổi mật khẩu trước khi dùng' : 'Đổi mật khẩu',
      '<form id="fMK"><p class="goiY">Mật khẩu mới ít nhất 8 ký tự, có cả chữ và số.</p><label for="mkCu">Mật khẩu hiện tại</label><input id="mkCu" type="password" autocomplete="current-password" required>'
      + '<label for="mkMoi">Mật khẩu mới</label><input id="mkMoi" type="password" autocomplete="new-password" required>'
      + '<label for="mkMoi2">Nhập lại mật khẩu mới</label><input id="mkMoi2" type="password" autocomplete="new-password" required><p class="loi" id="loiMK"></p>'
      + '<button class="nut rong" type="submit">Lưu mật khẩu mới</button></form>', !batBuoc);
    $('fMK').addEventListener('submit', function (e) {
      e.preventDefault();
      if ($('mkMoi').value !== $('mkMoi2').value) { $('loiMK').textContent = 'Hai lần nhập mật khẩu mới không giống nhau.'; return; }
      goi('doiMatKhau', { cu: $('mkCu').value, moi: $('mkMoi').value }).then(function () {
        if (S.phien && S.phien.user) { S.phien.user.phaiDoiMK = false; luuPhien(S.phien); }
        dongThe(); bao('Đã đổi mật khẩu.'); taiTrangChu();
      }).catch(function (err) { $('loiMK').textContent = err.message; });
    });
  }

  /* ---------------- Trang chủ ---------------- */
  function taiTrangChu() {
    if (!S.phien) return manDangNhap();
    if (S.xemNhu) { ve(); return Promise.resolve(); }
    var u = S.phien.user || {};
    $('phuDe').textContent = u.hoTen || ''; $('nutDN').hidden = true;
    var sao = null; try { sao = JSON.parse(localStorage.getItem(K_SAO + u.tenDN) || 'null'); } catch (e) {}
    if (sao && !S.du) { S.du = sao; ve(); }
    else if (!S.du) $('noiDung').innerHTML = '<div class="cho">Đang tải số liệu...</div>';
    return goi('trangChu').then(function (d) {
      S.du = d; $('mang').hidden = true;
      try { localStorage.setItem(K_SAO + u.tenDN, JSON.stringify(d)); } catch (e) {}
      ve(); moLienKet();
      if (d.dv) { kiemThongBao.luc = Date.now(); kiemThongBao(); }
    }).catch(function (err) {
      if (!S.phien) return;
      if (S.du) { var m = $('mang'); m.textContent = 'Chưa tải được số liệu mới (' + err.message + '). Đang xem số liệu lúc ' + S.du.luc + '.'; m.hidden = false; }
      else $('noiDung').innerHTML = '<div class="cho">' + esc(err.message) + '<br><br><button class="nut" id="thuLai">Thử lại</button></div>';
      var t = $('thuLai'); if (t) t.onclick = taiTrangChu;
    });
  }
  function tabs(ds) {
    var n = $('thanhDuoi'); n.hidden = false;
    if (!S.tab || !ds.some(function (x) { return x[0] === S.tab; })) S.tab = ds[0][0];
    n.innerHTML = ds.map(function (x) { return '<button type="button" data-tab="' + x[0] + '"' + (x[0] === S.tab ? ' aria-current="page"' : '') + '>' + esc(x[1]) + (x[2] ? '<span class="so">' + x[2] + '</span>' : '') + '</button>'; }).join('');
    [].forEach.call(n.querySelectorAll('button'), function (b) { b.onclick = function () { S.tab = b.dataset.tab; ve(); scrollTo(0, 0); }; });
    var hien = n.querySelector('[aria-current=page]');
    if (hien && n.scrollWidth > n.clientWidth) { var l = hien.offsetLeft - (n.clientWidth - hien.offsetWidth) / 2; try { n.scrollTo({ left: l }); } catch (e) { n.scrollLeft = l; } }
  }
  var TAB_CK = ['tin', 'vb', 'so', 'thi', 'pa'];
  function laQT(d) { return d && d.user && d.user.vaiTro === 'QUAN_TRI' && !S.xemNhu; }
  function tatCN(d) { return (d && d.tat) || (S.ck && S.ck.tat) || []; }
  function bat(d, k) { return laQT(d) || tatCN(d).indexOf(k) < 0; }
  function nhanTat(d, k, ten) { return laQT(d) && tatCN(d).indexOf(k) >= 0 ? ten + ' (tắt)' : ten; }
  function dsCK(d) {
    return [['tin', 'Tin tức'], ['vb', 'Lịch, văn bản và tài liệu'], ['so', 'Số liệu'], ['thi', 'Cuộc thi, khảo sát'], ['pa', 'Phản ánh']]
      .filter(function (x) { return bat(d, 'cong.' + x[0]); }).map(function (x) { return [x[0], nhanTat(d, 'cong.' + x[0], x[1])]; });
  }
  function dsTab(d) {
    var rieng = [], lay = function (nhom, ds) { return ds.filter(function (x) { return bat(d, nhom + '.' + x[0]); }).map(function (x) { return [x[0], nhanTat(d, nhom + '.' + x[0], x[1]), x[2]]; }); };
    if (d.dv) rieng = lay('dv', [['viec', 'Việc cần làm', d.dv.viec.length || ''], ['tc', 'Tra cứu'], ['ti', 'Tiện ích']]);
    else if (d.tt) rieng = bat(d, 'tt.so') ? [['tdg', 'Theo dõi, đánh giá']] : [];
    else if (d.ban) {
      var b = d.ban;
      rieng = lay('ban', [['tq', 'Tổng quan'], ['nv', 'Nhiệm vụ', (b.viecCuaToi && b.viecCuaToi.length) || ''], ['ud', 'Ứng dụng'], ['ql', 'Quản lý']]);
      if (b.quyen && b.quyen.quanTri && !S.xemNhu) rieng.push(['qt', 'Quản trị']);
    }
    return dsCK(d).concat(rieng, [['tk', 'Tài khoản']]);
  }
  function ve() {
    if (!S.phien || (S.xemNhu && S.xemNhu.vai === 'CK')) return manCongKhai();
    var d = S.du; if (!d) return;
    tabs(dsTab(d)); veGhiChuXem();
    if (TAB_CK.indexOf(S.tab) >= 0 && !(d.dv && (S.tab === 'thi' || S.tab === 'pa'))) return veCKTrongApp(d);
    if (d.dv) return veDangBo(d);
    if (d.tt) return veThuongTruc(d);
    return veBan(d);
  }
  function veCKTrongApp(d) {
    var o = $('noiDung'), tab = S.tab, p = S.phien;
    if (S.ck) veCK(o, tab, true); else o.innerHTML = '<div class="cho">Đang tải thông tin...</div>';
    taiCK().then(function () { if (S.phien === p && S.tab === tab && $('noiDung') === o) veCK(o, tab, true); }).catch(function (e) { if (!S.ck) o.innerHTML = '<p class="loi">' + esc(e.message) + '</p>'; });
  }
  /* Quản trị xem màn hình của nhóm khác (chỉ xem) */
  function veGhiChuXem() {
    var m = $('mang');
    if (!S.xemNhu) { if (m.dataset.xem) { m.hidden = true; delete m.dataset.xem; } return; }
    m.dataset.xem = '1'; m.hidden = false;
    m.innerHTML = 'Quản trị đang xem màn hình: <b>' + esc(S.xemNhu.ten) + '</b> (chỉ xem). <button type="button" class="nut phu nho" id="thoatXem">Thoát</button>';
    $('thoatXem').onclick = thoatXem;
  }
  function xemNhu(vai, maDonVi, ten) {
    if (vai === 'CK') { S.duThat = S.du; S.xemNhu = { vai: 'CK', ten: 'Công khai (người dân)' }; S.tab = 'tin'; return ve(); }
    bao('Đang mở màn hình...');
    goi('xemNhu', { vai: vai, maDonVi: maDonVi }).then(function (d) {
      S.duThat = S.duThat || S.du; S.du = d; S.xemNhu = { vai: vai, maDonVi: maDonVi, ten: ten }; S.tc = S.ti = null; S.tcLoc = ''; S.tab = ''; ve(); scrollTo(0, 0);
    }).catch(function (e) { bao(e.message); });
  }
  function thoatXem() {
    if (S.duThat) S.du = S.duThat;
    S.duThat = null; S.xemNhu = null; S.tc = S.ti = null; S.tab = 'qt';
    $('mang').hidden = true; delete $('mang').dataset.xem; $('phuDe').textContent = (S.phien.user || {}).hoTen || ''; $('nutDN').hidden = true; ve(); scrollTo(0, 0);
  }
  function chan(d) {
    return '<p class="chan">Số liệu đến ' + esc(d.luc) + ' · Phiên bản ' + esc(CF.PHIEN_BAN || d.ver) + (XEM_THU ? ' · Xem thử, dữ liệu minh hoạ' : '') + '</p>';
  }

  /* ---------------- Đảng bộ ---------------- */
  function theViec(v, i, nhom) {
    return '<button type="button" class="the1" data-viec="' + nhom + ':' + i + '"><span class="ph">' + esc(v.tenPhanHe || '') + '</span><span class="t">' + esc(v.tieuDe) + '</span>'
      + '<span class="hang"><span class="m">' + esc(v.loi ? v.moTa : (v.han ? 'Hạn ' + v.han : (v.nopLuc ? 'Nộp lúc ' + v.nopLuc : ''))) + '</span>' + (v.trangThai ? '<span class="nhan ' + esc(v.mau) + '">' + esc(v.trangThai) + '</span>' : '') + '</span></button>';
  }
  function veDangBo(d) {
    var dv = d.dv;
    var h = '';
    if (S.tab === 'viec') {
      h += '<h2>Việc cần làm của ' + esc(dv.donVi.ten) + '</h2>';
      h += dv.viec.length ? dv.viec.map(function (v, i) { return theViec(v, i, 'viec'); }).join('') : '<div class="the1"><span class="t">Hiện không có việc cần nộp.</span><span class="m">Khi Ban gửi hướng dẫn, mở đợt học tập, quán triệt hoặc đến kỳ báo cáo kỷ niệm, việc sẽ hiện ở đây.</span></div>';
      h += '<h2>Đã nộp, đã xác nhận</h2>' + (dv.xong.length ? dv.xong.map(function (v, i) { return theViec(v, i, 'xong'); }).join('') : '<p class="goiY">Chưa có.</p>');
    } else if (S.tab === 'tc') { h += veTraCuu(d); if (!S.tc) return;
    } else if (S.tab === 'ti') { h += veTienIch(d, 'ti'); if (!S.ti) return;
    } else if (S.tab === 'thi') { h += veTienIch(d, 'thi'); if (!S.ti) return;
    } else if (S.tab === 'pa') { h += veTienIch(d, 'pa'); if (!S.ti) return;
    } else if (S.tab === 'tin') {
      h += '<div id="vungTin"><div class="cho">Đang tải tin...</div></div>';
      setTimeout(function () { var o = $('vungTin'); if (S.ck && o) veCK(o, 'tin', true); taiCK().then(function () { var o2 = $('vungTin'); if (o2) veCK(o2, 'tin', true); }).catch(function (e) { var o3 = $('vungTin'); if (o3 && !S.ck) o3.innerHTML = '<p class="loi">' + esc(e.message) + '</p>'; }); }, 0);
    } else if (S.tab === 'hd') {
      h += '<h2>Hướng dẫn, văn bản của Ban</h2>' + (dv.huongDan.length ? dv.huongDan.map(function (t) {
        return '<div class="the1"><span class="t">' + esc(t.tieuDe) + '</span><span class="m">' + esc((t.soKyHieu ? 'Số ' + t.soKyHieu : '') + (t.ngayBH ? ', ngày ' + t.ngayBH : '')) + '</span>'
          + (t.noiDung ? '<span class="m">' + esc(t.noiDung) + '</span>' : '') + (lien(t.link) ? '<a href="' + lien(t.link) + '" target="_blank" rel="noopener">Mở văn bản</a>' : '') + '</div>';
      }).join('') : '<p class="goiY">Chưa có văn bản.</p>');
    } else h += veTaiKhoan(d);
    $('noiDung').innerHTML = h + chan(d);
    ganViec(dv);
  }
  function ganViec(dv) {
    [].forEach.call(document.querySelectorAll('[data-viec]'), function (b) {
      b.onclick = function () { var p = b.dataset.viec.split(':'); moViec(dv[p[0]][+p[1]]); };
    });
  }
  function dsVanBan(v) {
    return (v.vanBan || []).filter(function (x) { return x.soKyHieu || x.trichYeu; }).map(function (x) {
      return '<p class="vb">' + (lien(x.link) ? '<a href="' + lien(x.link) + '" target="_blank" rel="noopener">' : '') + esc((x.soKyHieu || '') + (x.ngay ? ', ngày ' + x.ngay : '') + (x.trichYeu ? ': ' + x.trichYeu : '')) + (lien(x.link) ? '</a>' : '') + '</p>';
    }).join('');
  }
  function tepInput() { return '<label for="tep">Tệp báo cáo (PDF, Word, Excel, ảnh; tối đa 10 MB)</label><input id="tep" type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png">'; }
  function docTep() {
    var f = $('tep') && $('tep').files[0];
    if (!f) return Promise.resolve(null);
    if (f.size > 10 * 1024 * 1024) return Promise.reject(new Error('Tệp lớn hơn 10 MB.'));
    return new Promise(function (ok, loi) { var r = new FileReader(); r.onload = function () { ok({ ten: f.name, loai: f.type, base64: String(r.result).split(',')[1] }); }; r.onerror = function () { loi(new Error('Không đọc được tệp.')); }; r.readAsDataURL(f); });
  }
  function guiForm(fn, layDuLieu) {
    var f = $('fViec'), b = f.querySelector('button[type=submit]'), l = $('loiViec');
    f.addEventListener('submit', function (e) {
      e.preventDefault(); b.disabled = true; l.textContent = '';
      Promise.resolve().then(layDuLieu).then(function (a) { return goi(fn, a); })
        .then(function (k) { dongThe(); bao((k && k.lan) || 'Đã gửi.'); S.du = null; taiTrangChu(); })
        .catch(function (err) { l.textContent = err.message; b.disabled = false; });
    });
  }
  function moViec(v) {
    if (v.loi) return moThe(v.tieuDe, '<p>' + esc(v.moTa) + '</p>');
    var d = v.daNop || {}, h = '<p class="goiY">' + esc(v.moTa || '') + '</p>' + dsVanBan(v);
    if (v.mau_nhap === 'LICH') {
      h += '<form id="fViec"><div class="luoi2"><div><label for="soHoatDong">Số hoạt động</label><input id="soHoatDong" inputmode="numeric" value="' + esc(d.soHoatDong) + '"></div>'
        + '<div><label for="soNguoi">Số lượt người tham gia</label><input id="soNguoi" inputmode="numeric" value="' + esc(d.soNguoi) + '"></div>'
        + '<div><label for="soTinBai">Số tin, bài</label><input id="soTinBai" inputmode="numeric" value="' + esc(d.soTinBai) + '"></div></div>'
        + '<label for="tomTat">Tóm tắt kết quả</label><textarea id="tomTat">' + esc(d.tomTat) + '</textarea>' + tepInput()
        + (d.tepTen ? '<p class="goiY">Đã có tệp: ' + esc(d.tepTen) + '. Chọn tệp mới nếu muốn thay.</p>' : '')
        + '<p class="loi" id="loiViec"></p><button class="nut rong" type="submit">' + (v.xong ? 'Cập nhật báo cáo' : 'Nộp báo cáo') + '</button></form>';
      moThe(v.tieuDe, h);
      guiForm('nopKyNiem', function () { return docTep().then(function (t) { return { ma: v.ma, nam: v.nam, soHoatDong: $('soHoatDong').value, soNguoi: $('soNguoi').value, soTinBai: $('soTinBai').value, tomTat: $('tomTat').value, tep: t }; }); });
    } else if (v.mau_nhap === 'HOC') {
      var so = d.so || {}, suaDuoc = v.suaDuoc !== false;
      h += '<form id="fViec">' + (v.truong || []).map(function (x) {
        if (x[0] === 'ttHN' || x[0] === 'ttNguoi') { if (v.cachTinh !== 'tt+tr+cs' && !so[x[0]]) return ''; }
        return '<label for="so_' + x[0] + '">' + esc(x[1]) + '</label><input id="so_' + x[0] + '" data-so="' + x[0] + '" inputmode="numeric" value="' + esc(so[x[0]] || '') + '"' + (suaDuoc ? '' : ' disabled') + '>';
      }).join('')
        + (v.soDangVienThamChieu ? '<p class="goiY">Số đảng viên tham chiếu của đơn vị: ' + esc(v.soDangVienThamChieu) + '. Lệch nhiều thì ghi lý do.</p>' : '')
        + '<p class="goiY" id="tyLe"></p><label for="lyDoLech">Lý do lệch số đảng viên (nếu có)</label><input id="lyDoLech" value="' + esc(d.lyDoLech || '') + '">'
        + (v.vanBan || []).map(function (x) { return '<label for="cth_' + esc(x.id) + '">Văn bản cụ thể hoá: ' + esc(x.tenNgan || x.ten) + '</label><input id="cth_' + esc(x.id) + '" data-cth="' + esc(x.id) + '" placeholder="Số, ngày văn bản của đơn vị" value="' + esc((d.cth || {})[x.id] || '') + '">'; }).join('')
        + '<p class="loi" id="loiViec"></p>' + (suaDuoc ? '<button class="nut rong" type="submit">' + (v.xong ? 'Cập nhật kết quả' : 'Gửi kết quả') + '</button>' : '<p class="goiY">Đợt đã hết hạn sửa.</p>') + '</form>';
      moThe(v.tieuDe, h);
      var tinh = function () {
        var g = function (k) { var e = $('so_' + k); return e ? +String(e.value).replace(/\D/g, '') || 0 : 0; };
        var tg = (v.cachTinh === 'tt+tr+cs' ? g('ttNguoi') : 0) + g('trNguoi') + g('csNguoi'), tong = g('tongSoDV');
        $('tyLe').textContent = tong ? 'Số tham gia: ' + tg + '/' + tong + ' (' + (Math.round(tg / tong * 1000) / 10) + '%)' : '';
      };
      $('fViec').addEventListener('input', tinh); tinh();
      if (suaDuoc) guiForm('luuHocTap', function () {
        var s = {}, c = {};
        [].forEach.call(document.querySelectorAll('[data-so]'), function (e) { s[e.dataset.so] = e.value; });
        [].forEach.call(document.querySelectorAll('[data-cth]'), function (e) { c[e.dataset.cth] = e.value; });
        return { ma: v.ma, so: s, cth: c, lyDoLech: $('lyDoLech').value };
      });
    } else if (v.mau_nhap === 'NQ') {
      h += '<form id="fViec"><label for="tomTat">Tóm tắt kết quả thực hiện</label><textarea id="tomTat">' + esc(d.tomTat) + '</textarea>' + tepInput()
        + (d.tepTen ? '<p class="goiY">Đã có tệp: ' + esc(d.tepTen) + '.</p>' : '') + '<p class="loi" id="loiViec"></p><button class="nut rong" type="submit">' + (v.xong ? 'Cập nhật báo cáo' : 'Nộp báo cáo') + '</button></form>';
      moThe(v.tieuDe, h);
      guiForm('nopBaoCao', function () { return docTep().then(function (t) { return { ma: v.ma, tomTat: $('tomTat').value, tep: t }; }); });
    } else if (v.mau_nhap === 'TB') {
      h += (lien(v.link) ? '<p><a class="nut phu" href="' + lien(v.link) + '" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;text-decoration:none">Mở văn bản</a></p>' : '')
        + '<form id="fViec"><p class="loi" id="loiViec"></p>' + (v.xong ? '<p class="goiY">Đã xác nhận lúc ' + esc(d.luc) + '.</p>' : '<button class="nut rong" type="submit">Xác nhận đã nhận văn bản</button>') + '</form>';
      moThe(v.tieuDe, h);
      if (!v.xong) guiForm('xacNhan', function () { return { ma: v.ma }; });
    }
  }

  /* ---------------- Ban Tuyên giáo ---------------- */
  function veBan(d) {
    var b = d.ban, u = d.user, qt = b.quyen && b.quyen.quanTri, taoTB = b.quyen && b.quyen.taoTB;
    var h = '';
    if (S.tab === 'tq') {
      var cham = b.muc.filter(function (m) { return m.quaHan; }).length;
      var nv = b.nv || {}, dm = nv.dem || {};
      h += '<div class="chiSo"><div class="cs"><b>' + b.soDonVi + '</b><span>đảng bộ trực thuộc</span></div>'
        + '<div class="cs' + (cham ? ' bad' : '') + '"><b>' + cham + '</b><span>mục quá hạn, đơn vị chưa nộp đủ</span></div>'
        + '<div class="cs' + (dm.cham ? ' bad' : '') + '"><b>' + (dm.cham || 0) + '</b><span>nhiệm vụ của Ban chậm tiến độ</span></div>'
        + '<div class="cs' + (dm.sap ? ' warn' : '') + '"><b>' + (dm.sap || 0) + '</b><span>nhiệm vụ sắp đến hạn</span></div></div>';
      h += '<h2>Đơn vị nộp số liệu</h2>' + (b.muc.length ? b.muc.map(function (m, i) {
        if (m.loi) return '<div class="the1"><span class="t bad">' + esc(m.tieuDe) + '</span></div>';
        var p = m.tong ? Math.round(m.da / m.tong * 100) : 0;
        return '<button type="button" class="the1" data-muc="' + i + '"><span class="ph">' + esc(m.tenPhanHe) + '</span><span class="t">' + esc(m.tieuDe) + '</span>'
          + '<span class="hang"><span class="m">' + esc(m.da + '/' + m.tong + ' đơn vị' + (m.tyLe !== undefined && m.tyLe !== '' ? ' · tỷ lệ tham gia ' + m.tyLe + '%' : '') + (m.han ? ' · hạn ' + m.han : '')) + '</span>'
          + (m.quaHan ? '<span class="nhan bad">Quá hạn</span>' : '') + '</span><span class="thanh"><i style="width:' + p + '%"></i></span></button>';
      }).join('') : '<p class="goiY">Chưa có mục nào đang mở.</p>');
      if (b.nqMoc && b.nqMoc.length) h += '<h2>Mốc sơ kết, tổng kết nghị quyết sắp đến</h2>' + b.nqMoc.map(function (m) {
        return '<div class="the1"><span class="t">' + esc(m.loaiMoc + ': ' + m.vanBan) + '</span><span class="m">' + esc(m.noiDung) + '</span><span class="hang"><span class="m">' + esc((m.phong || '') + ' · hạn ' + m.han) + '</span><span class="nhan ' + (m.conNgay < 0 ? 'bad' : m.conNgay <= 15 ? 'warn' : '') + '">' + (m.conNgay < 0 ? 'Quá hạn ' + (-m.conNgay) + ' ngày' : 'Còn ' + m.conNgay + ' ngày') + '</span></span></div>';
      }).join('');
      if (b.chot && b.chot.length) h += '<h2>Số liệu đã chốt (Thường trực Tỉnh uỷ xem được)</h2>' + dsChot(b.chot);
    } else if (S.tab === 'nv') {
      var nv2 = b.nv || {};
      if (nv2.loi) h += '<p class="loi">' + esc(nv2.loi) + '</p>';
      h += '<h2>Việc của tôi (' + esc(u.tenVaiTro) + ')</h2>';
      var vt = b.viecCuaToi || [];
      if (vt.loi) h += '<p class="loi">' + esc(vt.loi) + '</p>';
      else h += vt.length ? vt.map(function (n, i) {
        return '<button type="button" class="the1" data-nv="' + i + '"><span class="ph">' + esc(n.phong + ' · ' + n.ky) + '</span><span class="t">' + esc(n.noiDung) + '</span><span class="hang"><span class="m">' + esc((n.canBo ? n.canBo + ' · ' : '') + (n.han ? 'hạn ' + n.han : 'không có hạn')) + '</span><span class="nhan ' + (/Quá|Chậm/i.test(n.trangThai) ? 'bad' : /Sắp/.test(n.trangThai) ? 'warn' : '') + '">' + esc(n.trangThai) + '</span></span></button>';
      }).join('') : '<p class="goiY">Không có việc đang mở.</p>';
      if (nv2.canXuLy && nv2.canXuLy.length) h += '<h2>Cần xử lý ngay (toàn Ban)</h2>' + nv2.canXuLy.map(function (n) {
        return '<div class="the1"><span class="ph">' + esc(n.phong) + '</span><span class="t">' + esc(n.noiDung) + '</span><span class="hang"><span class="m">' + esc(n.han ? 'hạn ' + n.han : '') + '</span><span class="nhan bad">' + esc(n.trangThai) + '</span></span></div>';
      }).join('');
    } else if (S.tab === 'ud') {
      var ud = b.ungDung || { ds: [], linhVuc: [] };
      h += (d.banDoUrl ? '<h2>Dư luận xã hội</h2><div class="ud"><a href="' + lien(d.banDoUrl) + '" target="_blank" rel="noopener"><b>Bản đồ số thông tin trên không gian mạng - dư luận xã hội</b><span>Mở bản đồ</span></a></div>' : '');
      (ud.linhVuc || []).forEach(function (lv) {
        var ds2 = ud.ds.filter(function (a) { return a.linhVuc === lv.ma && a.ma !== 'TH07'; });
        if (!ds2.length) return;
        h += '<h2>' + esc(lv.ten) + '</h2><div class="ud">' + ds2.map(function (a) { return '<a href="' + lien(a.link) + '" target="_blank" rel="noopener"><b>' + esc(a.ten) + '</b><span>' + esc(a.moTa || '') + '</span></a>'; }).join('') + '</div>';
      });
      if (ud.loi) h += '<p class="loi">' + esc(ud.loi) + '</p>';
    } else if (S.tab === 'ql') {
      h += veQuanLy(d); if (S.qlLoc !== 'gui' && !(!S.qlLoc && taoTB) && !S.ql) return;
    } else if (S.tab === 'qt') {
      h += veQuanTri(d); if (!S.cn) return;
    } else h += veTaiKhoan(d, qt);
    $('noiDung').innerHTML = h + chan(d);
    [].forEach.call(document.querySelectorAll('[data-muc]'), function (x) { x.onclick = function () { moMuc(b.muc[+x.dataset.muc]); }; });
    [].forEach.call(document.querySelectorAll('[data-nv]'), function (x) { x.onclick = function () { moNhiemVu(b.viecCuaToi[+x.dataset.nv]); }; });
    ganChot();
    if (S.tab === 'tk' && qt) ganQuanTri();
  }
  function dsChot(ds) {
    return ds.map(function (c) { return '<button type="button" class="the1" data-chot="' + esc(c.id) + '"><span class="t">' + esc(c.tieuDe) + '</span><span class="m">' + esc(c.tom) + '</span><span class="m">Chốt lúc ' + esc(c.chotLuc) + '</span></button>'; }).join('');
  }
  function ganChot() {
    [].forEach.call(document.querySelectorAll('[data-chot]'), function (x) {
      x.onclick = function () {
        goi('xemChot', { id: x.dataset.chot }).then(function (c) {
          var du = c.duLieu || {};
          moThe(c.tieuDe, '<p>' + esc(du.tom) + '</p><p class="goiY">Chốt lúc ' + esc(c.chotLuc) + ' bởi ' + esc(c.chotBoi) + '</p>' + bangDV(du.donVi, du.cot, du.dong));
        }).catch(function (e) { bao(e.message); });
      };
    });
  }
  function bangDV(ten, cot, dong) {
    return '<div class="cuon"><table class="bang"><thead><tr><th>Đơn vị</th>' + (cot || []).map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>'
      + (ten || []).map(function (t, i) { return '<tr><td>' + esc(t) + '</td>' + (dong[i] || []).map(function (v) { return '<td>' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  }
  function moMuc(m) {
    moThe(m.tieuDe, '<div class="cho">Đang tải danh sách đơn vị...</div>');
    goi('chiTiet', { phanHe: m.phanHe, ma: m.ma, nam: m.nam }).then(function (ct) {
      var loc = 'chua', veBang = function () {
        var dong = ct.dong.filter(function (x) { return loc === 'tat' || (loc === 'chua' ? !x.xong : x.xong); });
        return '<div class="cuon"><table class="bang"><thead><tr><th>Đơn vị</th>' + ct.cot.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>'
          + dong.map(function (x) { return '<tr><td>' + esc(x.ten) + (x.tomTat ? '<div class="goiY">' + esc(x.tomTat.slice(0, 300)) + '</div>' : '') + '</td>' + x.o.map(function (v) { return '<td>' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('')
          + '</tbody></table></div>' + (dong.length ? '' : '<p class="goiY">Không có đơn vị.</p>');
      };
      var chua = ct.dong.filter(function (x) { return !x.xong; });
      var h = '<p>' + esc(ct.tom) + '</p><div class="loc"><button type="button" data-loc="chua" aria-pressed="true">Chưa nộp (' + chua.length + ')</button><button type="button" data-loc="da" aria-pressed="false">Đã nộp (' + (ct.dong.length - chua.length) + ')</button><button type="button" data-loc="tat" aria-pressed="false">Tất cả</button></div>'
        + '<div id="bangCT">' + veBang() + '</div><div class="loc">'
        + '<button type="button" id="saoChua">Sao chép tên đơn vị chưa nộp</button><button type="button" id="taiCSV">Tải bảng (Excel)</button>'
        + (S.du.ban.quyen.taoTB ? '<button type="button" id="nutChot">Chốt số liệu cho Thường trực Tỉnh uỷ</button>' : '') + '</div>';
      $('theThan').innerHTML = h;
      [].forEach.call($('theThan').querySelectorAll('[data-loc]'), function (b) {
        b.onclick = function () { loc = b.dataset.loc; [].forEach.call($('theThan').querySelectorAll('[data-loc]'), function (x) { x.setAttribute('aria-pressed', x === b); }); $('bangCT').innerHTML = veBang(); };
      });
      $('saoChua').onclick = function () {
        var s = m.tieuDe + '\nĐơn vị chưa nộp (' + chua.length + '):\n' + chua.map(function (x, i) { return (i + 1) + '. ' + x.ten; }).join('\n');
        (navigator.clipboard ? navigator.clipboard.writeText(s) : Promise.reject()).then(function () { bao('Đã sao chép danh sách.'); }).catch(function () { bao('Máy không cho sao chép tự động.'); });
      };
      $('taiCSV').onclick = function () {
        var rows = [['Đơn vị'].concat(ct.cot)].concat(ct.dong.map(function (x) { return [x.ten].concat(x.o); }));
        var csv = '\ufeff' + rows.map(function (r) { return r.map(function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n');
        var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = ct.tieuDe.slice(0, 80) + '.csv'; a.click();
      };
      var nc = $('nutChot');
      if (nc) nc.onclick = function () {
        nc.disabled = true;
        goi('chotSoLieu', { phanHe: m.phanHe, ma: m.ma, nam: m.nam }).then(function () { bao('Đã chốt. Thường trực Tỉnh uỷ xem được bản số liệu này.'); dongThe(); S.du = null; taiTrangChu(); })
          .catch(function (e) { bao(e.message); nc.disabled = false; });
      };
    }).catch(function (e) { $('theThan').innerHTML = '<p class="loi">' + esc(e.message) + '</p>'; });
  }
  function moNhiemVu(n) {
    moThe('Nhiệm vụ', '<p>' + esc(n.noiDung) + '</p><p class="goiY">' + esc(n.phong + (n.canBo ? ' · ' + n.canBo : '') + (n.han ? ' · hạn ' + n.han : '') + ' · ' + n.trangThai) + '</p>'
      + '<form id="fViec"><label for="ngayHT">Ngày hoàn thành</label><input id="ngayHT" type="date"><label for="vanBanKQ">Văn bản kết quả (số, ký hiệu)</label><input id="vanBanKQ">'
      + '<label for="ketQuaNV">Kết quả</label><input id="ketQuaNV" placeholder="Hoàn thành"><p class="loi" id="loiViec"></p><button class="nut rong" type="submit">Đánh dấu hoàn thành</button></form>');
    var d = new Date(); $('ngayHT').value = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    guiForm('xongNhiemVu', function () { return { ma: n.ma, ngayHT: $('ngayHT').value, vanBan: $('vanBanKQ').value, ketQua: $('ketQuaNV').value }; });
  }
  function chonDV(b, id) {
    return '<label for="' + id + '">Gửi đến</label><select id="' + id + '"><option value="Tất cả">Tất cả 62 đảng bộ</option><option value="_khoi">Các đảng bộ khối cơ quan tỉnh</option><option value="_xa">Các đảng bộ xã, phường</option>'
      + (b.dsDonVi || []).map(function (d) { return '<option value="' + esc(d.ma) + '">' + esc(d.ten) + '</option>'; }).join('') + '</select>';
  }
  function giaTriDV(b, v) {
    if (v === '_khoi') return b.dsDonVi.filter(function (d) { return !/xã|phường/i.test(d.khoi); }).map(function (d) { return d.ma; }).join(',');
    if (v === '_xa') return b.dsDonVi.filter(function (d) { return /xã|phường/i.test(d.khoi); }).map(function (d) { return d.ma; }).join(',');
    return v;
  }
  function veGui(b) {
    return '<h2>Gửi hướng dẫn, văn bản đến đảng bộ</h2><form id="fTB" class="the1"><label for="tbTieuDe">Tên văn bản (trích yếu)</label><input id="tbTieuDe" required>'
      + '<div class="luoi2"><div><label for="tbSo">Số, ký hiệu</label><input id="tbSo" placeholder="…-HD/BTGTU"></div><div><label for="tbNgay">Ngày ban hành</label><input id="tbNgay" type="date"></div></div>'
      + '<label for="tbLink">Đường dẫn văn bản (Google Drive...)</label><input id="tbLink" placeholder="https://"><label for="tbND">Nội dung cần lưu ý</label><textarea id="tbND"></textarea>'
      + chonDV(b, 'tbDoi') + '<p class="loi" id="loiTB"></p><button class="nut" type="submit">Gửi đến đảng bộ</button></form>'
      + '<h2>Yêu cầu đảng bộ báo cáo kết quả thực hiện nghị quyết, chỉ thị, kết luận</h2><form id="fYC" class="the1">'
      + '<label for="ycVB">Văn bản</label><select id="ycVB"><option value="">(Không gắn văn bản)</option>' + (b.vanBanNQ || []).map(function (v) { return '<option value="' + esc(v.id) + '">' + esc(v.ten) + '</option>'; }).join('') + '</select>'
      + '<label for="ycTieuDe">Tiêu đề yêu cầu</label><input id="ycTieuDe" required placeholder="Báo cáo sơ kết ..."><label for="ycND">Nội dung, đề cương</label><textarea id="ycND"></textarea>'
      + '<label for="ycHan">Hạn nộp</label><input id="ycHan" type="date" required>' + chonDV(b, 'ycDoi') + '<p class="loi" id="loiYC"></p><button class="nut" type="submit">Gửi yêu cầu</button></form>'
      + '<p class="goiY">Đợt học tập, quán triệt và sự kiện kỷ niệm vẫn tạo ở ứng dụng gốc; nền tảng tự đưa thành việc cần làm của đảng bộ.</p>';
  }
  function ganGui(b) {
    var gan = function (fId, lId, fn, lay) {
      $(fId).addEventListener('submit', function (e) {
        e.preventDefault(); var nut = e.target.querySelector('button'); nut.disabled = true; $(lId).textContent = '';
        goi(fn, lay()).then(function () { bao('Đã gửi.'); e.target.reset(); nut.disabled = false; S.du = null; taiTrangChu(); }).catch(function (err) { $(lId).textContent = err.message; nut.disabled = false; });
      });
    };
    gan('fTB', 'loiTB', 'taoThongBao', function () { return { tieuDe: $('tbTieuDe').value, soKyHieu: $('tbSo').value, ngayBH: $('tbNgay').value, link: $('tbLink').value.trim(), noiDung: $('tbND').value, doiTuong: giaTriDV(b, $('tbDoi').value) }; });
    gan('fYC', 'loiYC', 'taoYeuCau', function () { return { vbId: $('ycVB').value, tieuDe: $('ycTieuDe').value, noiDung: $('ycND').value, han: $('ycHan').value, doiTuong: giaTriDV(b, $('ycDoi').value) }; });
  }

  /* ---------------- Thường trực Tỉnh uỷ ---------------- */
  function veThuongTruc(d) {
    var h = '', tt = d.tt;
    if (S.tab === 'tdg') {
      h += '<h2>Số liệu công tác tuyên giáo đã chốt</h2><p class="goiY">Ban Tuyên giáo Tỉnh uỷ chốt số liệu sau khi các đảng bộ nộp; bấm vào từng mục để xem theo đơn vị.</p>'
        + (tt.chot.length ? dsChot(tt.chot) : '<p class="goiY">Chưa có số liệu được chốt.</p>');
      if (tt.phanAnh) {
        var dm = tt.phanAnh.dem || {};
        h += '<h2>Phản ánh, kiến nghị</h2><div class="chiSo"><div class="cs"><b>' + tt.phanAnh.tong + '</b><span>tổng số phản ánh</span></div>' + Object.keys(dm).map(function (k2) { return '<div class="cs' + (k2 === 'Chờ duyệt' && dm[k2] ? ' warn' : '') + '"><b>' + dm[k2] + '</b><span>' + esc(k2) + '</span></div>'; }).join('') + '</div>'
          + dsHtml(tt.phanAnh.moiNhat, function (p) { return '<div class="the1"><span class="ph">' + esc([p.tenDonVi, p.linhVuc, p.luc].filter(String).join(' · ')) + '</span><span class="t">' + esc(p.noiDung) + '</span><span class="nhan">' + esc(p.trangThai) + '</span></div>'; }, 'Chưa có phản ánh.');
      }
      if (tt.khaoSat && tt.khaoSat.length) h += '<h2>Khảo sát nhanh</h2>' + tt.khaoSat.map(veKQKS).join('');
      if (tt.chucNang) h += '<h2>Chức năng theo dõi, chỉ đạo</h2><p class="goiY">' + esc(tt.chucNang) + '</p>';
      if (d.banDoUrl) h += '<h2>Dư luận xã hội</h2><div class="ud"><a href="' + lien(d.banDoUrl) + '" target="_blank" rel="noopener"><b>Bản đồ số thông tin trên không gian mạng - dư luận xã hội</b><span>Mở bản đồ</span></a></div>';
    } else h += veTaiKhoan(d);
    $('noiDung').innerHTML = h + chan(d);
    ganChot();
  }

  /* ================= MÀN HÌNH CÔNG KHAI (không cần đăng nhập) ================= */
  var K_CK = 'tgs-congkhai', LINH_VUC_PA = ['Chính trị, tư tưởng', 'Xây dựng Đảng, hệ thống chính trị', 'Kinh tế, đời sống', 'Đất đai, tài nguyên, môi trường', 'Văn hoá, xã hội', 'Giáo dục', 'Y tế', 'Giao thông, hạ tầng', 'An ninh, trật tự', 'Khác'];
  function dsHtml(ds, fn, rong) { return ds && ds.length ? ds.map(fn).join('') : '<p class="goiY">' + esc(rong || 'Chưa có.') + '</p>'; }
  function moNgoai(u, chu) { return lien(u) ? '<a href="' + lien(u) + '" target="_blank" rel="noopener">' + esc(chu || 'Mở') + '</a>' : ''; }
  function chip(ds, hien, thuoc) {
    return '<div class="loc">' + ds.map(function (x) { return '<button type="button" ' + thuoc + '="' + esc(x[0]) + '" aria-pressed="' + (x[0] === hien) + '">' + esc(x[1]) + (x[2] ? ' (' + x[2] + ')' : '') + '</button>'; }).join('') + '</div>';
  }
  function ganChip(thuoc, fn) { [].forEach.call(document.querySelectorAll('[' + thuoc + ']'), function (b) { b.onclick = function () { fn(b.getAttribute(thuoc)); }; }); }
  function taiCK(ep) {
    if (!S.ck) { try { S.ck = JSON.parse(localStorage.getItem(K_CK) || 'null'); } catch (e) {} }
    if (S.ck && !ep && S.ckLuc && Date.now() - S.ckLuc < 120000) return Promise.resolve(S.ck);
    return goi('congKhai').then(function (d) { S.ck = d; S.ckLuc = Date.now(); try { localStorage.setItem(K_CK, JSON.stringify(d)); } catch (e) {} return d; });
  }
  function manCongKhai() {
    var xem = !!(S.phien && S.xemNhu);
    $('phuDe').textContent = 'Thông tin công khai';
    $('nutDN').hidden = xem;
    var ds = dsCK({ tat: S.ck && S.ck.tat });
    if (!ds.length) ds = [['tin', 'Tin tức']];
    if (!S.tab || !ds.some(function (x) { return x[0] === S.tab; })) S.tab = ds[0][0];
    tabs(ds); veGhiChuXem();
    if (S.ck) veCK($('noiDung'), S.tab, xem); else $('noiDung').innerHTML = '<div class="cho">Đang tải thông tin...</div>';
    taiCK().then(function () { if (!S.phien || (S.xemNhu && S.xemNhu.vai === 'CK')) { tabs(dsCK({ tat: S.ck.tat }).length ? dsCK({ tat: S.ck.tat }) : ds); veCK($('noiDung'), S.tab, xem); } }).catch(function (e) {
      if (S.phien && !xem) return;
      if (S.ck) { var m = $('mang'); m.textContent = 'Chưa tải được thông tin mới (' + e.message + ').'; m.hidden = false; }
      else $('noiDung').innerHTML = '<div class="cho">' + esc(e.message) + '<br><br><button class="nut" id="thuLaiCK">Thử lại</button></div>';
      var t = $('thuLaiCK'); if (t) t.onclick = manCongKhai;
    });
  }
  function theTin(t) {
    return '<a class="tin" href="' + lien(t.link) + '" target="_blank" rel="noopener">' + (lien(t.anh) ? '<img loading="lazy" alt="" src="' + lien(t.anh) + '">' : '<span class="khongAnh"></span>')
      + '<span class="nd"><b>' + (t.ghim ? '<span class="ghim">Cần đọc</span> ' : '') + esc(t.tieuDe) + '</b><span class="m">' + esc([t.nguon, t.chuyenMuc, t.ngay].filter(String).join(' · ')) + '</span></span></a>';
  }
  function veTin(d, loc) {
    var nhom = [['', 'Tất cả'], ['Tin tức', 'Tin tức'], ['Văn bản', 'Văn bản mới'], ['Đất và người', 'Đất và người, lịch sử']];
    var bd = d.banDo && bat(d, 'tin.bd') ? d.banDo : null;
    if (bd) nhom.push(['_bd', nhanTat(d, 'tin.bd', 'Bản đồ số dư luận xã hội')]);
    if (loc === '_bd' && bd) return chip(nhom, loc, 'data-nhom') + veBanDo(bd);
    var ds = (d.tin || []).filter(function (t) { return !loc || t.nhom === loc; }), so = S.tinSo || 9;
    return chip(nhom, loc || '', 'data-nhom') + '<div class="dsTin">' + dsHtml(ds.slice(0, so), theTin, 'Chưa có tin.') + '</div>'
      + (ds.length > so ? '<button type="button" class="nut phu rong xemThem" id="tinThem">Xem thêm tin (còn ' + (ds.length - so) + ' tin)</button>' : '')
      + '<p class="goiY">Tin, bài lấy từ Trang thông tin điện tử Tuyên giáo Cao Bằng và Cổng thông tin điện tử Tỉnh uỷ Cao Bằng; bấm vào tin để đọc bài gốc.</p>';
  }
  function veBanDo(bd) {
    return '<h2>' + esc(bd.ten) + '</h2><div class="the1 banDo"><span class="m">' + esc(bd.moTa || '') + '</span>'
      + (lien(bd.url) ? '<a class="nut rong nutLink" href="' + lien(bd.url) + '" target="_blank" rel="noopener">Mở Bản đồ số</a>' : '<span class="goiY">Chưa có đường dẫn Bản đồ số.</span>')
      + '</div><p class="goiY">Bản đồ số do Ban Tuyên giáo Tỉnh uỷ xây dựng, mở ở trang riêng.</p>';
  }
  function dongLich(e) {
    return '<div class="the1"><span class="ph">' + esc(e.ngay + (e.nhom ? ' · ' + e.nhom : '')) + '</span><span class="t">' + esc(e.ten) + '</span>'
      + (e.hoatDong ? '<span class="m">' + esc(e.hoatDong) + '</span>' : '') + dsVanBan(e) + '</div>';
  }
  function dongVB(v) {
    return '<div class="the1"><span class="t">' + esc((v.soKyHieu ? v.soKyHieu + (v.ngay ? ', ngày ' + v.ngay : '') + ': ' : (v.ngay ? v.ngay + ': ' : '')) + (v.trichYeu || '')) + '</span>'
      + '<span class="hang"><span class="m">' + esc([v.loai, v.coQuan].filter(String).join(' · ')) + '</span>' + moNgoai(v.link, 'Mở văn bản') + '</span></div>';
  }
  function dongTL(t) {
    return '<div class="the1"><span class="ph">' + esc(t.loai + (t.thang ? ' · ' + t.thang : '')) + '</span><span class="t">' + esc(t.tieuDe) + '</span>' + (t.moTa ? '<span class="m">' + esc(t.moTa) + '</span>' : '')
      + '<span class="hang"><span></span>' + moNgoai(t.link, 'Mở tài liệu') + '</span></div>';
  }
  function linkVaoThi(c) {
    var ht = (c.heThong || []).filter(function (x) { return lien(x); });
    return ht.length ? ht[Math.floor(Math.random() * ht.length)] : c.link;
  }
  function dongCT(c) {
    var tt = c.trangThai || 'Mở', vao = tt === 'Mở' ? linkVaoThi(c) : '';
    return '<div class="the1"><span class="ph"><span class="nhan' + (tt === 'Mở' ? ' ok' : tt === 'Sắp mở' ? ' warn' : '') + '">' + esc(tt) + '</span></span><span class="t">' + esc(c.ten) + '</span>' + (c.moTa ? '<span class="m">' + esc(c.moTa) + '</span>' : '')
      + ((c.tuNgay || c.denNgay) && String(c.moTa || '').indexOf(c.denNgay || c.tuNgay) < 0 ? '<span class="m">' + esc((c.tuNgay ? 'Từ ' + c.tuNgay + ' ' : '') + (c.denNgay ? 'đến ' + c.denNgay : '')) + '</span>' : '')
      + '<span class="hang">' + (lien(c.trangCT) ? '<a href="' + lien(c.trangCT) + '" target="_blank" rel="noopener">Trang cuộc thi</a>' : '<span></span>')
      + (lien(vao) ? '<a class="nut" href="' + lien(vao) + '" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;text-decoration:none">Vào thi</a>' : '') + '</span></div>';
  }
  function veKQKS(k) {
    return '<div class="the1"><span class="t">' + esc(k.tieuDe) + '</span><span class="m">' + esc(k.soPhieu + ' phiếu trả lời') + '</span>' + (k.ketQua || []).map(function (c) {
      if (c.loai === 'chu') return '<span class="m">' + esc(c.noiDung) + ': ' + c.soYKien + ' ý kiến</span>';
      var tong = Object.keys(c.dem).reduce(function (s, x) { return s + c.dem[x]; }, 0) || 1;
      return '<span class="m"><b>' + esc(c.noiDung) + '</b></span>' + Object.keys(c.dem).map(function (x) {
        var p = Math.round(c.dem[x] / tong * 100); return '<span class="m">' + esc(x) + ': ' + c.dem[x] + ' (' + p + '%)</span><span class="thanh"><i style="width:' + p + '%"></i></span>';
      }).join('');
    }).join('') + '</div>';
  }
  /* ================= LỊCH, VĂN BẢN VÀ TÀI LIỆU ================= */
  var MUC_VB = [['lich', 'Lịch kỷ niệm'], ['vb', 'Văn bản'], ['tl', 'Tài liệu tuyên truyền'], ['hn', 'Tài liệu các hội nghị'], ['bt', 'Bản tin Thông báo nội bộ'], ['kho', 'Kho tư liệu số']];
  function dangNhapTV() { return !!(S.phien && S.du && !(S.xemNhu && S.xemNhu.vai === 'CK')); }
  function duTV() { return dangNhapTV() ? S.du : { tat: S.ck && S.ck.tat }; }
  function taiTV(khoa, fn, a, kho) {
    kho = kho || (S.tvD = S.tvD || {});
    if (kho[khoa] || (S.tvDang = S.tvDang || {})[fn + khoa]) return kho[khoa] || null;
    S.tvDang[fn + khoa] = 1;
    goi(fn, a || {}).then(function (d) { kho[khoa] = d; }).catch(function (e) { kho[khoa] = { loi: e.message, ds: [], vanBan: [], taiLieu: [], banTin: [] }; })
      .then(function () { delete S.tvDang[fn + khoa]; if (S.vbVe) S.vbVe(); });
    return null;
  }
  function veThuVien(d) {
    var du = duTV(), ds = MUC_VB.filter(function (x) { return bat(du, 'vb.' + x[0]); }).map(function (x) { return [x[0], nhanTat(du, 'vb.' + x[0], x[1])]; });
    if (!ds.length) return '<p class="goiY">Chưa có nội dung.</p>';
    if (!S.vbMuc || !ds.some(function (x) { return x[0] === S.vbMuc; })) S.vbMuc = ds[0][0];
    var m = S.vbMuc, h = chip(ds, m, 'data-vbm');
    if (m === 'lich') return h + veLichKN();
    if (m === 'kho') return h + veKho();
    if (m === 'hn') return h + veHoiNghi();
    var dn = dangNhapTV(), t = taiTV(dn ? 'dn' : 'ck', dn ? 'thuVien' : 'thuVienCK');
    if (!t) return h + '<div class="cho">Đang tải...</div>';
    if (typeof t.loi === 'string') { delete S.tvD[dn ? 'dn' : 'ck']; return h + '<p class="loi">' + esc(t.loi) + '</p>'; }
    if (t.loi && t.loi.length && d && S.du && S.du.ban) h += '<p class="loi">' + esc(t.loi.join(' ')) + '</p>';
    if (m === 'vb') {
      var cong = (d.tin || []).filter(function (x) { return x.nhom === 'Văn bản'; }).map(function (x) { return { trichYeu: x.tieuDe, ngay: x.ngay, loai: 'Cổng TTĐT Tỉnh uỷ', link: x.link }; });
      var loai = [['', 'Tất cả'], ['Thông báo', 'Thông báo'], ['Hướng dẫn', 'Hướng dẫn'], ['Kế hoạch', 'Kế hoạch'], ['_khac', 'Loại khác']];
      return h + '<h2>Văn bản của Ban Tuyên giáo Tỉnh uỷ</h2>' + chip(loai, S.vbLoai || '', 'data-vbl') + '<input id="timTV" placeholder="Tìm số, ký hiệu, trích yếu" value="' + esc(S.vbTim || '') + '">'
        + '<div id="dsTV"></div><p class="goiY">Danh mục lấy từ sổ văn bản đi của Ban. Văn bản đã gắn tệp thì có nút Mở văn bản.</p>'
        + (cong.length ? '<h2>Văn bản mới trên Cổng TTĐT Tỉnh uỷ</h2>' + cong.map(dongVB).join('') : '');
    }
    if (m === 'tl') return h + '<h2>Tài liệu tuyên truyền</h2><input id="timTV" placeholder="Tìm tài liệu" value="' + esc(S.vbTim || '') + '"><div id="dsTV"></div>'
      + '<p class="goiY">Gồm văn bản định hướng tuyên truyền miệng, văn bản gửi tài liệu tuyên truyền của Ban và tài liệu Văn phòng Ban đăng.</p>';
    if (m === 'bt') return h + '<h2>Bản tin Thông báo nội bộ</h2><div class="dsBT">' + dsHtml(t.banTin, theBT, 'Chưa có bản tin.') + '</div>'
      + '<p class="goiY">Bản tin phát hành hằng tháng; bấm Đọc bản tin để mở tệp PDF trên Cổng thông tin điện tử Tỉnh uỷ.</p>';
    return h;
  }
  function theBT(b) {
    return '<div class="the1 bt">' + (lien(b.anh) ? '<img loading="lazy" alt="" src="' + lien(b.anh) + '">' : '<span class="biaBT">Số ' + esc(b.so) + '</span>')
      + '<span class="t">' + esc(b.tieuDe) + '</span><span class="hang">' + moNgoai(b.pdf, 'Đọc bản tin') + moNgoai(b.link, 'Trang gốc') + '</span></div>';
  }
  function locTV(ds, q, loai) {
    q = boDauJ(q || '');
    return ds.filter(function (v) {
      if (loai === '_khac') { if (['Thông báo', 'Hướng dẫn', 'Kế hoạch'].indexOf(v.loai) >= 0) return false; } else if (loai && v.loai !== loai) return false;
      return !q || boDauJ([v.soKyHieu, v.trichYeu, v.tieuDe, v.moTa, v.ten, v.danhMuc].join(' ')).indexOf(q) >= 0;
    });
  }
  function boDauJ(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase(); }
  function veDsPhanTrang(el, ds, fn, rong, n) {
    var so = S.tvSo || n;
    el.innerHTML = dsHtml(ds.slice(0, so), fn, rong) + (ds.length > so ? '<button type="button" class="nut phu rong xemThem" id="tvThem">Xem thêm (còn ' + (ds.length - so) + ')</button>' : '')
      + (ds.length ? '<p class="goiY">' + ds.length + ' mục.</p>' : '');
    var b = $('tvThem'); if (b) b.onclick = function () { S.tvSo = so + n; veDsPhanTrang(el, ds, fn, rong, n); };
  }
  function ganThuVien(d) {
    ganChip('data-vbm', function (v) { S.vbMuc = v; S.vbTim = ''; S.tvSo = 0; S.vbVe(); });
    ganChip('data-vbl', function (v) { S.vbLoai = v; S.tvSo = 0; S.vbVe(); });
    ganChip('data-lkc', function (v) { S.lk.che = v; S.vbVe(); });
    [].forEach.call(document.querySelectorAll('[data-lkd]'), function (b) {
      b.onclick = function () {
        var L = S.lk, k = +b.dataset.lkd, nay = new Date();
        if (!k) { L.nam = nay.getFullYear(); L.thang = nay.getMonth() + 1; } else { L.thang += k; if (L.thang < 1) { L.thang = 12; L.nam--; } if (L.thang > 12) { L.thang = 1; L.nam++; } }
        S.vbVe();
      };
    });
    var ln = $('lkNam'); if (ln) ln.onchange = function () { S.lk.nam = +ln.value; S.vbVe(); };
    var lx = $('lkXem'); if (lx) lx.onclick = function () { var a = +$('lkTu').value, b = +$('lkDen').value; S.lk.tu = Math.min(a, b); S.lk.den = Math.min(Math.max(a, b), Math.min(a, b) + 9); S.vbVe(); };
    var el = $('dsTV'), tim = $('timTV'), m = S.vbMuc;
    if (el && tim) {
      var t = m === 'kho' ? S.kho : m === 'hn' ? (S.hnD || {})[dangNhapTV() ? 'dn' : 'ck'] : (S.tvD || {})[dangNhapTV() ? 'dn' : 'ck'];
      var veLai = function () {
        S.vbTim = tim.value;
        if (m === 'vb') veDsPhanTrang(el, locTV(t.vanBan || [], tim.value, S.vbLoai || ''), dongVB, 'Không có văn bản phù hợp.', 20);
        else if (m === 'tl') veDsPhanTrang(el, locTV(t.taiLieu || [], tim.value, ''), dongTL, 'Chưa có tài liệu.', 20);
        else if (m === 'hn') { S.hnNhom = $('hnNhom').value; veDsPhanTrang(el, locTV((t.ds || []).filter(function (x) { return !S.hnNhom || x.nhom === S.hnNhom; }), tim.value, ''), dongHN, 'Không có hội nghị phù hợp.', 20); }
        else if (m === 'kho') { var dm = $('khoDM').value; S.khoDM = dm; veDsPhanTrang(el, locTV((t.ds || []).filter(function (x) { return !dm || x.danhMuc === dm; }), tim.value, ''), dongKho, 'Không có tài liệu phù hợp.', 30); }
      };
      tim.oninput = function () { S.tvSo = 0; veLai(); };
      var dm = $('khoDM'); if (dm) dm.onchange = function () { S.tvSo = 0; veLai(); };
      var hnn = $('hnNhom'); if (hnn) hnn.onchange = function () { S.tvSo = 0; veLai(); };
      if (m === 'hn') el.onclick = function (e) { var b = e.target.closest('[data-hn]'); if (!b) return; var x = (t.ds || []).filter(function (y) { return y.id === b.dataset.hn; })[0]; if (x) moHoiNghi(x); };
      veLai();
    }
  }
  /* Số liệu công khai: thẻ số lớn, biểu đồ cột theo đơn vị */
  function soVN(n) { return (+n || 0).toLocaleString('vi-VN'); }
  function theSo(ds) { return '<div class="chiSo">' + ds.map(function (x) { return '<div class="cs"><b>' + esc(x[0]) + '</b><span>' + esc(x[1]) + '</span></div>'; }).join('') + '</div>'; }
  function bieuDo(dong, cot, i, n, khoa) {
    var ds = dong.slice().sort(function (a, b) { return (+b[i + 1] || 0) - (+a[i + 1] || 0); }), max = Math.max.apply(null, ds.map(function (r) { return +r[i + 1] || 0; }).concat([1]));
    var hien = (S.slDu || {})[khoa] ? ds : ds.slice(0, n || 15);
    return '<div class="bieuDo" role="img" aria-label="' + esc(cot[i]) + ' theo đơn vị">' + hien.map(function (r) {
      var v = +r[i + 1] || 0; return '<div class="cot"><span class="ten">' + esc(r[0]) + '</span><span class="thanh"><i style="width:' + Math.max(1, Math.round(v / max * 100)) + '%"></i></span><span class="gt">' + esc(soVN(v)) + (cot[i].indexOf('%') >= 0 ? '%' : '') + '</span></div>';
    }).join('') + '</div>' + (ds.length > hien.length ? '<button type="button" class="nut phu rong xemThem" data-sldu="' + esc(khoa) + '">Xem đủ ' + ds.length + ' đơn vị</button>' : '');
  }
  function chonCot(cot, i, khoa) {
    return cot.length > 1 ? '<div class="loc">' + cot.map(function (c, j) { return '<button type="button" data-slc="' + esc(khoa) + '|' + j + '" aria-pressed="' + (j === i) + '">' + esc(c) + '</button>'; }).join('') + '</div>' : '';
  }
  function chonMuc(ds, khoa, ten) {
    var i = Math.min((S.slChon || {})[khoa] || 0, ds.length - 1);
    return { i: i, h: ds.length > 1 ? '<label for="slm_' + khoa + '">' + esc(ten) + '</label><select id="slm_' + khoa + '" data-slm="' + khoa + '">' + ds.map(function (x, j) { return '<option value="' + j + '"' + (j === i ? ' selected' : '') + '>' + esc(x.ten + (x.ngay ? ' (' + x.ngay + ')' : '')) + '</option>'; }).join('') + '</select>' : '' };
  }
  function veSoLieu(d) {
    var dn = dangNhapTV(), t = taiTV(dn ? 'dn' : 'ck', dn ? 'soLieu' : 'soLieuCK', {}, (S.slD = S.slD || {}));
    var h = '<h2>Số liệu công tác tuyên giáo</h2>';
    if (!t) return h + '<div class="cho">Đang tính số liệu...</div>';
    if (typeof t.loi === 'string') { delete S.slD[dn ? 'dn' : 'ck']; return h + '<p class="loi">' + esc(t.loi) + '</p>'; }
    var muc = [['tq', 'Tổng quan'], ['hoc', 'Học tập, quán triệt'], ['kn', 'Tuyên truyền kỷ niệm'], ['ct', 'Cuộc thi'], ['tl', 'Tài liệu'], ['ks', 'Khảo sát']];
    var m = S.slMuc || 'tq', c = S.slCot || {};
    h += chip(muc, m, 'data-slmuc');
    var nhom = function (ds, khoa, tenChon, the, rong) {
      if (!ds.length) return '<p class="goiY">' + esc(rong) + '</p>';
      var ch = chonMuc(ds, khoa, tenChon), x = ds[ch.i], ci = Math.min(c[khoa] || 0, x.cot.length - 1);
      return ch.h + '<h3>' + esc(x.ten) + '</h3>' + theSo(the(x)) + (x.giai && x.giai.length ? '<div class="the1"><span class="t">Giải tập thể</span>' + x.giai.map(function (g) { return '<span class="m"><b>Giải ' + esc(g[0]) + ':</b> ' + esc(g[1]) + '</span>'; }).join('') + '</div>' : '')
        + '<h3>Theo đơn vị (' + x.dong.length + ' đơn vị)</h3>' + chonCot(x.cot, ci, khoa) + bieuDo(x.dong, x.cot, ci, 15, khoa + ci + '_' + ch.i) + (x.nguon ? '<p class="goiY">Nguồn: ' + esc(x.nguon) + '</p>' : '');
    };
    var theHoc = function (x) { return [[soVN(x.thamGia), 'cán bộ, đảng viên tham gia'], [soVN(x.tyLe) + '%', 'tỷ lệ tham gia'], [x.soDV + '/' + t.soDonVi, 'đơn vị đã gửi kết quả'], [soVN(x.tong), 'tổng số cán bộ, đảng viên']]; };
    var theKN = function (x) { return [[soVN(x.soHoatDong), 'hoạt động tuyên truyền'], [soVN(x.soNguoi), 'lượt người tham gia'], [soVN(x.soTinBai), 'tin, bài'], [x.soDV + '/' + t.soDonVi, 'đơn vị đã báo cáo']]; };
    var theCT = function (x) { return [[soVN(x.soNguoi), 'người dự thi'], [soVN(x.soLuot), 'lượt dự thi'], [soVN(x.soDat), x.nhanDat || 'bài đạt điểm tối đa'], [String(x.dong.length), 'đơn vị có người dự thi']]; };
    if (m === 'tq') {
      var tq = [];
      if (t.hoc[0]) tq.push([soVN(t.hoc[0].tyLe) + '%', 'tỷ lệ tham gia ' + t.hoc[0].ten.replace(/^Học tập, quán triệt Đợt/, 'học tập, quán triệt đợt')]);
      if (t.kyNiem[0]) tq.push([soVN(t.kyNiem[0].soNguoi), 'lượt người dự hoạt động ' + t.kyNiem[0].ten.replace(/^Kỷ niệm/, 'kỷ niệm')]);
      if (t.cuocThi[0]) tq.push([soVN(t.cuocThi[0].soNguoi), 'người dự ' + t.cuocThi[0].ten.replace(/^Cuộc thi/, 'cuộc thi')]);
      if (t.hoc[0]) tq.splice(1, 0, [soVN(t.hoc[0].thamGia), 'cán bộ, đảng viên tham gia ' + t.hoc[0].ten.replace(/^Học tập, quán triệt Đợt/, 'đợt')]);
      var tong = t.taiLieu.reduce(function (s2, x) { return s2 + (+x[1] || 0); }, 0); if (tong) tq.push([soVN(tong), 'văn bản, tài liệu, sách trên app']);
      h += tq.length ? theSo(tq) : '<p class="goiY">Chưa có số liệu.</p>';
      h += '<p class="goiY">Số liệu tự tính từ kết quả các đảng bộ gửi trên app và dữ liệu của Ban; bấm từng mục để xem theo đơn vị.</p>';
      if ((d.soLieu || []).length) h += '<h3>Bản số liệu Ban đã chốt</h3>' + d.soLieu.map(function (s2) { return '<div class="the1"><span class="t">' + esc(s2.tieuDe) + '</span><span class="m">' + esc(s2.tom) + '</span><span class="m">Công khai lúc ' + esc(s2.luc) + '</span></div>'; }).join('');
    } else if (m === 'hoc') h += nhom(t.hoc, 'hoc', 'Đợt học tập, quán triệt', theHoc, 'Chưa có kết quả học tập, quán triệt.');
    else if (m === 'kn') h += nhom(t.kyNiem, 'kn', 'Ngày kỷ niệm', theKN, 'Chưa có báo cáo tuyên truyền kỷ niệm.');
    else if (m === 'ct') h += nhom(t.cuocThi, 'ct', 'Cuộc thi', theCT, 'Chưa có kết quả cuộc thi được công khai.');
    else if (m === 'tl') {
      var mx = Math.max.apply(null, t.taiLieu.map(function (x) { return +x[1] || 0; }).concat([1]));
      h += theSo(t.taiLieu.slice(0, 4).map(function (x) { return [soVN(x[1]), x[0]]; })) + '<div class="bieuDo">' + t.taiLieu.map(function (x) { return '<div class="cot"><span class="ten">' + esc(x[0]) + '</span><span class="thanh"><i style="width:' + Math.max(1, Math.round(x[1] / mx * 100)) + '%"></i></span><span class="gt">' + esc(soVN(x[1])) + '</span></div>'; }).join('') + '</div>'
        + '<p class="goiY">Số mục đang hiện trong mục Lịch, văn bản và tài liệu.</p>';
    } else if (m === 'ks') h += t.khaoSat.length ? t.khaoSat.map(veKQKS).join('') : '<p class="goiY">Chưa có kết quả khảo sát.</p>';
    if (dn && t.loi && t.loi.length && S.du && S.du.ban) h += '<p class="loi">' + esc(t.loi.join(' ')) + '</p>';
    return h + '<p class="goiY">Số liệu tính lúc ' + esc(t.luc) + '.</p>';
  }
  function ganSoLieu() {
    ganChip('data-slmuc', function (v) { S.slMuc = v; S.vbVe(); });
    [].forEach.call(document.querySelectorAll('[data-slc]'), function (b) { b.onclick = function () { var p = b.dataset.slc.split('|'); S.slCot = S.slCot || {}; S.slCot[p[0]] = +p[1]; S.vbVe(); }; });
    [].forEach.call(document.querySelectorAll('[data-slm]'), function (e) { e.onchange = function () { S.slChon = S.slChon || {}; S.slChon[e.dataset.slm] = +e.value; S.vbVe(); }; });
    [].forEach.call(document.querySelectorAll('[data-sldu]'), function (b) { b.onclick = function () { S.slDu = S.slDu || {}; S.slDu[b.dataset.sldu] = 1; S.vbVe(); }; });
  }
  /* Tài liệu các hội nghị */
  function maQR(url, co) {
    try { var q = qrcode(0, 'M'); q.addData(url); q.make(); return q.createDataURL(co || 5, 2); } catch (e) { return ''; }
  }
  function veHoiNghi() {
    var dn = dangNhapTV(), t = taiTV(dn ? 'dn' : 'ck', dn ? 'hoiNghi' : 'hoiNghiCK', {}, (S.hnD = S.hnD || {}));
    if (!t) return '<div class="cho">Đang tải...</div>';
    if (typeof t.loi === 'string') { delete S.hnD[dn ? 'dn' : 'ck']; return '<p class="loi">' + esc(t.loi) + '</p>'; }
    return '<h2>Tài liệu các hội nghị</h2><div class="luoi2"><div><label for="hnNhom">Nhóm</label><select id="hnNhom"><option value="">Tất cả hội nghị</option>'
      + (t.nhom || []).map(function (x) { return '<option' + (x === S.hnNhom ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select></div>'
      + '<div><label for="timTV">Tìm</label><input id="timTV" placeholder="Tên hội nghị" value="' + esc(S.vbTim || '') + '"></div></div><div id="dsTV"></div>'
      + '<p class="goiY">Bấm vào từng hội nghị để xem tệp tài liệu, mã QR dẫn tới tài liệu gốc.</p>';
  }
  function dongHN(x) {
    var n = (x.tep || []).length;
    return '<button type="button" class="the1" data-hn="' + esc(x.id) + '"><span class="ph">' + esc([x.nhom, x.ngay].filter(String).join(' · ')) + '</span><span class="t">' + esc(x.ten) + '</span>'
      + '<span class="hang"><span class="m">' + esc(n ? n + ' tệp kèm theo' : 'Thư mục tài liệu gốc') + (x.phamVi === 'Đăng nhập' ? ' · chỉ tài khoản đăng nhập' : '') + '</span><span class="nhan">Xem tài liệu</span></span></button>';
  }
  function moHoiNghi(x) {
    var qr = lien(x.linkGoc) ? maQR(x.linkGoc, 6) : '';
    moThe('Tài liệu hội nghị', '<p class="ph">' + esc([x.nhom, x.ngay].filter(String).join(' · ')) + '</p><h3>' + esc(x.ten) + '</h3>' + (x.moTa ? '<p>' + esc(x.moTa) + '</p>' : '')
      + ((x.tep || []).length ? '<h3>Tệp kèm theo</h3>' + x.tep.map(function (f, i) { return '<div class="the1"><span class="hang"><span class="t">' + (i + 1) + '. ' + esc(f.ten) + '</span>' + moNgoai(f.link, 'Mở tệp') + '</span></div>'; }).join('') : '')
      + (lien(x.linkGoc) ? '<a class="nut rong nutLink" href="' + lien(x.linkGoc) + '" target="_blank" rel="noopener">Mở tài liệu gốc</a>' : '')
      + (qr ? '<div class="qr"><img alt="Mã QR tài liệu gốc" src="' + qr + '"></div><p class="goiY" style="text-align:center">Quét mã để mở tài liệu gốc của hội nghị</p><a class="nut phu rong" download="ma-qr-hoi-nghi.png" href="' + qr + '">Tải mã QR</a>' : ''));
  }
  /* Lịch kỷ niệm: theo tháng, cả năm, giai đoạn */
  function veLichKN() {
    var nay = new Date(), Y0 = nay.getFullYear();
    var L = S.lk || (S.lk = { che: 'thang', nam: Y0, thang: nay.getMonth() + 1, tu: 2026, den: 2030 });
    var gd = L.che === 'gd', tu = gd ? L.tu : L.nam, den = gd ? L.den : L.nam, dn = dangNhapTV();
    var h = chip([['thang', 'Theo tháng'], ['nam', 'Cả năm'], ['gd', 'Giai đoạn']], L.che, 'data-lkc'), nam = [];
    for (var y = Y0 - 5; y <= Y0 + 10; y++) nam.push(y);
    var opt = function (v) { return nam.map(function (y) { return '<option' + (y === v ? ' selected' : '') + '>' + y + '</option>'; }).join(''); };
    if (L.che === 'thang') h += '<div class="lkDk"><button type="button" class="nut phu nho" data-lkd="-1" aria-label="Tháng trước">‹</button><b>Tháng ' + L.thang + '/' + L.nam + '</b><button type="button" class="nut phu nho" data-lkd="1" aria-label="Tháng sau">›</button><button type="button" class="nut phu nho" data-lkd="0">Tháng này</button></div>';
    else if (L.che === 'nam') h += '<div class="lkDk"><label for="lkNam">Năm</label><select id="lkNam">' + opt(L.nam) + '</select></div>';
    else h += '<div class="lkDk"><label for="lkTu">Từ năm</label><select id="lkTu">' + opt(L.tu) + '</select><label for="lkDen">đến năm</label><select id="lkDen">' + opt(L.den) + '</select><button type="button" class="nut nho" id="lkXem">Xem</button></div><p class="goiY">Xem tối đa 10 năm.</p>';
    var d = taiTV((dn ? 'd' : 'c') + tu + '-' + den, dn ? 'lichKNdn' : 'lichKN', { tu: tu, den: den }, S.lkD = S.lkD || {});
    if (!d) return h + '<div class="cho">Đang tải lịch...</div>';
    if (typeof d.loi === 'string') { delete S.lkD[(dn ? 'd' : 'c') + tu + '-' + den]; return h + '<p class="loi">' + esc(d.loi) + '</p>'; }
    var ds = d.ds || [];
    if (L.che === 'thang') {
      ds = ds.filter(function (e) { return e.nam === L.nam && e.thang === L.thang; });
      return h + '<h2>Kỷ niệm trong tháng ' + L.thang + '/' + L.nam + '</h2>' + dsHtml(ds, dongLK, 'Tháng này chưa có ngày kỷ niệm trong lịch.');
    }
    var nhomNam = {};
    ds.forEach(function (e) { (nhomNam[e.nam] = nhomNam[e.nam] || []).push(e); });
    return h + Object.keys(nhomNam).sort().map(function (y) {
      var th = {}; nhomNam[y].forEach(function (e) { var k = e.thang || 0; (th[k] = th[k] || []).push(e); });
      return (gd ? '<h2>Năm ' + y + ' (' + nhomNam[y].length + ' ngày kỷ niệm)</h2>' : '<h2>Năm ' + y + ': ' + nhomNam[y].length + ' ngày kỷ niệm</h2>')
        + Object.keys(th).sort(function (a, b) { return (+a || 99) - (+b || 99); }).map(function (k) { return '<h3 class="lkThang">' + (+k ? 'Tháng ' + k : 'Chưa xác định ngày, tháng') + '</h3>' + th[k].map(dongLK).join(''); }).join('');
    }).join('') + (ds.length ? '' : '<p class="goiY">Chưa có ngày kỷ niệm.</p>');
  }
  function dongLK(e) {
    var nhan = [e.tron, e.chuaDuyet ? 'Chưa duyệt' : ''].filter(String);
    var con = e.conNgay == null || e.conNgay < 0 || e.conNgay > 60 ? '' : (e.conNgay === 0 ? 'Hôm nay' : 'Còn ' + e.conNgay + ' ngày');
    return '<div class="the1"><span class="ph">' + esc([e.ngay || (e.thang ? 'Tháng ' + e.thang + '/' + e.nam + ', chưa rõ ngày' : 'Năm ' + e.nam + ', chưa rõ ngày'), e.nhom].filter(String).join(' · ')) + '</span>'
      + '<span class="t">' + esc(e.ten) + '</span>'
      + (nhan.length || con ? '<span class="hang"><span>' + nhan.map(function (x) { return '<span class="nhan">' + esc(x) + '</span>'; }).join(' ') + '</span><span class="m">' + esc(con) + '</span></span>' : '')
      + (e.hoatDong ? '<span class="m">Hoạt động: ' + esc(e.hoatDong) + '</span>' : '') + (e.diaPhuong ? '<span class="m">Địa phương chủ trì: ' + esc(e.diaPhuong) + '</span>' : '')
      + (e.canCu ? '<span class="m">Căn cứ: ' + esc(e.canCu) + '</span>' : '') + dsVanBan(e) + '</div>';
  }
  /* Kho tư liệu số (Thư viện số) */
  function veKho() {
    var k = S.kho; if (!k) { taiTV('kho', 'khoTuLieu', {}, S.khoT = S.khoT || {}); k = S.kho = (S.khoT || {}).kho || null; }
    if (!k) return '<div class="cho">Đang tải kho tư liệu...</div>';
    if (typeof k.loi === 'string') { S.kho = null; delete S.khoT.kho; return '<p class="loi">' + esc(k.loi) + '</p>'; }
    var dm = []; (k.ds || []).forEach(function (x) { if (x.danhMuc && dm.indexOf(x.danhMuc) < 0) dm.push(x.danhMuc); });
    return '<h2>Kho tư liệu số</h2><p class="goiY">Sách, tài liệu, công trình lịch sử trong Thư viện số Cao Bằng (' + (k.ds || []).length + ' đầu sách, tài liệu).</p>'
      + '<div class="luoi2"><div><label for="khoDM">Danh mục</label><select id="khoDM"><option value="">Tất cả danh mục</option>' + dm.map(function (x) { return '<option' + (x === S.khoDM ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select></div>'
      + '<div><label for="timTV">Tìm</label><input id="timTV" placeholder="Tên sách, tài liệu" value="' + esc(S.vbTim || '') + '"></div></div><div id="dsTV"></div>'
      + (lien(k.url) ? '<a class="nut phu rong nutLink" href="' + lien(k.url) + '" target="_blank" rel="noopener">Mở Thư viện số đầy đủ</a>' : '');
  }
  function dongKho(x) {
    return '<div class="the1"><span class="ph">' + esc([x.danhMuc, x.loai, x.nam].filter(String).join(' · ')) + '</span><span class="t">' + esc(x.ten) + '</span>'
      + '<span class="hang">' + moNgoai(x.link, 'Xem trang sách') + moNgoai(x.pdf, 'Tệp PDF') + '</span></div>';
  }
  function veCK(o, tab, trongApp) {
    var d = S.ck || {}, h = '';
    S.vbVe = function () { if (S.tab === tab && $('noiDung') === o) veCK(o, tab, trongApp); };
    if (tab === 'tin') h = veTin(d, S.ckNhom || '');
    else if (tab === 'vb') h = veThuVien(d);
    else if (tab === 'so') {
      h = veSoLieu(d);
    } else if (tab === 'thi') {
      h = '<h2>Cuộc thi</h2>' + dsHtml(d.cuocThi, dongCT, 'Hiện chưa có cuộc thi.') + ((d.cuocThi || []).some(function (c) { return (c.heThong || []).length > 1; }) ? '<p class="goiY">Cuộc thi có nhiều hệ thống thi: bấm Vào thi, app tự chia người dự thi vào một hệ thống.</p>' : '')
        + '<h2>Khảo sát nhanh</h2>' + dsHtml(d.khaoSat, function (k, i) { return '<button type="button" class="the1" data-ks="' + i + '"><span class="t">' + esc(k.tieuDe) + '</span><span class="m">' + esc((k.moTa || '') + (k.denNgay ? ' Hạn: ' + k.denNgay + '.' : '')) + '</span><span class="nhan">Trả lời</span></button>'; }, 'Hiện chưa có khảo sát.');
    } else if (tab === 'pa') {
      h = '<h2>Gửi phản ánh, kiến nghị</h2><button type="button" class="nut rong" id="nutPA">Viết phản ánh, kiến nghị</button>'
        + '<p class="goiY">Phản ánh về tình hình tư tưởng, dư luận xã hội, thông tin trên mạng liên quan tỉnh Cao Bằng. Ban Tuyên giáo Tỉnh uỷ xem xét, trả lời; chỉ công khai phản ánh đã trả lời, không công khai họ tên, số điện thoại người gửi.</p>'
        + '<h2>Phản ánh đã trả lời</h2>' + dsHtml(d.phanAnh, function (p) { return '<div class="the1"><span class="ph">' + esc((p.linhVuc || 'Phản ánh') + ' · ' + p.luc) + '</span><span class="t">' + esc(p.noiDung) + '</span><span class="m"><b>Trả lời:</b> ' + esc(p.traLoi) + '</span></div>'; }, 'Chưa có.');
    }
    o.innerHTML = h + (trongApp ? '' : '<p class="chan">Thông tin đến ' + esc(d.luc || '') + ' · <a href="#" id="veDN">Đăng nhập dành cho đảng bộ, cán bộ</a></p>');
    ganChip('data-nhom', function (v) { S.ckNhom = v; S.tinSo = 9; veCK(o, tab, trongApp); });
    var tt = $('tinThem'); if (tt) tt.onclick = function () { S.tinSo = (S.tinSo || 9) + 9; veCK(o, tab, trongApp); };
    if (tab === 'vb') ganThuVien(d);
    if (tab === 'so') ganSoLieu();
    [].forEach.call(o.querySelectorAll('[data-ks]'), function (b) { b.onclick = function () { moKhaoSat(d.khaoSat[+b.dataset.ks], false); }; });
    var p = $('nutPA'); if (p) p.onclick = function () { moPhanAnh(false); };
    var v = $('veDN'); if (v) v.onclick = function (e) { e.preventDefault(); manDangNhap(); };
  }
  function oNguoiGui() {
    return '<label class="chon"><input type="checkbox" id="anDanh"> Gửi ẩn danh (không ghi họ tên, số điện thoại)</label><div id="oTen"><div class="luoi2"><div><label for="hoTen">Họ tên</label><input id="hoTen" autocomplete="name"></div>'
      + '<div><label for="sdt">Số điện thoại</label><input id="sdt" inputmode="tel" autocomplete="tel"></div></div><p class="goiY">Họ tên, số điện thoại chỉ Ban Tuyên giáo Tỉnh uỷ xem để liên hệ khi cần, không công khai.</p></div>'
      + '<input id="web" name="web" tabindex="-1" autocomplete="off" class="anHT" aria-hidden="true">';
  }
  function ganNguoiGui() { var a = $('anDanh'); if (a) a.onchange = function () { $('oTen').hidden = a.checked; }; }
  function layNguoiGui() { return { anDanh: $('anDanh').checked, hoTen: $('hoTen').value.trim(), sdt: $('sdt').value.trim(), web: $('web').value }; }
  function guiThe(fn, lay, xong) {
    var f = $('fViec'), b = f.querySelector('button[type=submit]'), l = $('loiViec');
    f.addEventListener('submit', function (e) {
      e.preventDefault(); b.disabled = true; l.textContent = '';
      Promise.resolve().then(lay).then(function (a) { return goi(fn, a); })
        .then(function (k) { dongThe(); bao((k && k.lan) || 'Đã gửi.'); if (xong) xong(k); })
        .catch(function (err) { l.textContent = err.message; b.disabled = false; });
    });
  }
  function moPhanAnh(laDangBo) {
    moThe('Phản ánh, kiến nghị', '<form id="fViec">' + (laDangBo ? '<p class="goiY">Phản ánh gửi dưới tên đơn vị ' + esc(S.du.dv.donVi.ten) + '.</p>' : oNguoiGui())
      + '<label for="paLV">Lĩnh vực</label><select id="paLV">' + LINH_VUC_PA.map(function (x) { return '<option>' + esc(x) + '</option>'; }).join('') + '</select>'
      + '<label for="paDB">Địa bàn (xã, phường)</label><input id="paDB"><label for="paND">Nội dung phản ánh, kiến nghị</label><textarea id="paND" required minlength="20"></textarea>'
      + '<label for="paLink">Đường dẫn bài viết, video liên quan (nếu có)</label><input id="paLink" placeholder="https://" inputmode="url">'
      + '<p class="loi" id="loiViec"></p><button class="nut rong" type="submit">Gửi phản ánh</button></form>');
    ganNguoiGui();
    guiThe(laDangBo ? 'guiPhanAnh' : 'guiPhanAnhCK', function () {
      var a = { linhVuc: $('paLV').value, diaBan: $('paDB').value, noiDung: $('paND').value, link: $('paLink').value.trim() };
      if (!laDangBo) { var n = layNguoiGui(); for (var k in n) a[k] = n[k]; }
      return a;
    }, function () { if (laDangBo) { S.ti = null; ve(); } });
  }
  function moKhaoSat(k, laDangBo) {
    var h = '<form id="fViec">' + (k.moTa ? '<p class="goiY">' + esc(k.moTa) + '</p>' : '') + k.cauHoi.map(function (c) {
      var ten = 'q_' + c.id;
      if (c.loai === 'chu') return '<label for="' + ten + '">' + esc(c.noiDung) + '</label><textarea id="' + ten + '" data-cau="' + c.id + '" data-loai="chu"></textarea>';
      return '<fieldset class="cau" data-cau="' + c.id + '" data-loai="' + c.loai + '"><legend>' + esc(c.noiDung) + (c.loai === 'nhieu' ? ' (chọn nhiều)' : '') + '</legend>'
        + c.luaChon.map(function (x, j) { return '<label class="chon"><input type="' + (c.loai === 'nhieu' ? 'checkbox' : 'radio') + '" name="' + ten + '" value="' + esc(x) + '"> ' + esc(x) + '</label>'; }).join('') + '</fieldset>';
    }).join('') + (laDangBo ? (k.daTraLoi ? '<p class="goiY">Đơn vị đã trả lời; gửi lại sẽ thay phiếu cũ.</p>' : '') : oNguoiGui())
      + '<p class="loi" id="loiViec"></p><button class="nut rong" type="submit">Gửi phiếu</button></form>';
    moThe(k.tieuDe, h); ganNguoiGui();
    guiThe(laDangBo ? 'traLoiKhaoSat' : 'traLoiKhaoSatCK', function () {
      var tl = {};
      [].forEach.call($('theThan').querySelectorAll('[data-cau]'), function (e) {
        if (e.dataset.loai === 'chu') tl[e.dataset.cau] = e.value;
        else tl[e.dataset.cau] = [].map.call(e.querySelectorAll('input:checked'), function (x) { return x.value; });
      });
      var a = { id: k.id, traLoi: tl };
      if (!laDangBo) { var n = layNguoiGui(); for (var q in n) a[q] = n[q]; }
      return a;
    }, function () { if (laDangBo) { S.ti = null; ve(); } });
  }

  /* ================= ĐẢNG BỘ: TRA CỨU, TIỆN ÍCH ================= */
  function taiRieng(khoa, fn, veLai) {
    if (S[khoa]) return true;
    $('noiDung').innerHTML = '<div class="cho">Đang tải...</div>';
    goi(fn, S.xemNhu && S.xemNhu.maDonVi ? { maDonVi: S.xemNhu.maDonVi } : {}).then(function (d) { S[khoa] = d; veLai(); }).catch(function (e) { $('noiDung').innerHTML = '<p class="loi">' + esc(e.message) + '</p><button class="nut" id="thuLaiR">Thử lại</button>'; $('thuLaiR').onclick = veLai; });
    return false;
  }
  function veTraCuu(d) {
    if (!taiRieng('tc', 'traCuu', function () { ve(); })) return '';
    var t = S.tc, loc = S.tcLoc || 'lich', h = chip([['lich', 'Lịch kỷ niệm'], ['hoc', 'Học tập, quán triệt'], ['nq', 'Nghị quyết'], ['vb', 'Văn bản'], ['tl', 'Tài liệu'], ['hd', 'Hướng dẫn của Ban']], loc, 'data-tc');
    if (loc === 'lich') h += '<h2>Lịch kỷ niệm năm nay và hướng dẫn tuyên truyền</h2>' + dsHtml(t.lich, function (e) { return dongLich(e).replace('</span><span class="t">', (e.canBaoCao === 'Có' ? ' · Có báo cáo' : '') + '</span><span class="t">'); }, t.loiLich || 'Chưa có sự kiện.');
    else if (loc === 'hoc') h += '<h2>Các đợt học tập, quán triệt</h2>' + dsHtml(t.hoc, function (o) { return '<div class="the1"><span class="ph">' + esc(o.trangThai + (o.hanNop ? ' · hạn ' + o.hanNop : '')) + '</span><span class="t">' + esc(o.ten) + '</span>' + o.vanBan.map(function (v) { return '<span class="m">' + esc(v) + '</span>'; }).join('') + '</div>'; }, t.loiHoc || 'Chưa có đợt.');
    else if (loc === 'nq') h += '<h2>Nghị quyết, chỉ thị, kết luận đang theo dõi</h2>' + dsHtml(t.nq, function (v) { return '<div class="the1"><span class="ph">' + esc(v.cap || '') + '</span><span class="t">' + esc(v.ten) + '</span><span class="m">' + esc(v.trichYeu) + '</span>' + moNgoai(v.link, 'Mở văn bản') + '</div>'; }, t.loiNQ || 'Chưa có.');
    else if (loc === 'vb') h += '<h2>Tra cứu văn bản</h2><input id="timVB" placeholder="Tìm số, ký hiệu, trích yếu"><div id="dsVB">' + dsHtml(t.vanBan, dongVB, 'Chưa có văn bản.') + '</div><p class="goiY">Chỉ có văn bản không mật.</p>';
    else if (loc === 'tl') h += '<h2>Tài liệu sinh hoạt chi bộ, tuyên truyền</h2>' + dsHtml(t.taiLieu, dongTL, 'Chưa có tài liệu.');
    else h += '<h2>Hướng dẫn, văn bản của Ban</h2>' + dsHtml(t.huongDan, function (x) { return dongVB({ soKyHieu: x.soKyHieu, ngay: x.ngayBH, trichYeu: x.tieuDe + (x.noiDung ? '. ' + x.noiDung : ''), link: x.link }); }, 'Chưa có văn bản.');
    setTimeout(function () {
      ganChip('data-tc', function (v) { S.tcLoc = v; ve(); });
      var tv = $('timVB'); if (tv) tv.oninput = function () { var q = tv.value.toLowerCase(); $('dsVB').innerHTML = dsHtml(t.vanBan.filter(function (v) { return !q || ((v.soKyHieu || '') + ' ' + (v.trichYeu || '')).toLowerCase().indexOf(q) >= 0; }), dongVB, 'Không thấy.'); };
    }, 0);
    return h;
  }
  function kyNay(lui) { var d = new Date(); d.setMonth(d.getMonth() - (lui || 0)); return ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear(); }
  function veTienIch(d, phan) {
    if (!taiRieng('ti', 'tienIch', function () { ve(); })) return '';
    var t = S.ti, h = '';
    if (phan === 'thi') {
      h += '<h2>Cuộc thi</h2>' + dsHtml(t.cuocThi, dongCT, 'Hiện chưa có cuộc thi.');
      h += '<h2>Khảo sát</h2>' + dsHtml(t.khaoSat, function (k, i) { return '<button type="button" class="the1" data-ksd="' + i + '"><span class="t">' + esc(k.tieuDe) + '</span><span class="hang"><span class="m">' + esc(k.denNgay ? 'Hạn ' + k.denNgay : '') + '</span><span class="nhan ' + (k.daTraLoi ? 'ok' : 'warn') + '">' + (k.daTraLoi ? 'Đã trả lời' : 'Chưa trả lời') + '</span></span></button>'; }, 'Hiện chưa có khảo sát.');
      if (S.ck && (S.ck.ketQuaKS || []).length) h += '<h2>Kết quả khảo sát</h2>' + S.ck.ketQuaKS.map(veKQKS).join('');
    } else if (phan === 'pa') {
      h += '<h2>Phản ánh tình hình dư luận</h2><button type="button" class="nut rong" id="nutPAD">Gửi phản ánh dư luận</button>'
        + '<h2>Phản ánh của đơn vị</h2>' + dsHtml(t.phanAnh, function (p) { return '<div class="the1"><span class="ph">' + esc(p.luc) + '</span><span class="t">' + esc(String(p.noiDung).slice(0, 200)) + '</span><span class="hang"><span class="m">' + esc(p.traLoi ? 'Trả lời: ' + p.traLoi : '') + '</span><span class="nhan">' + esc(p.trangThai) + '</span></span></div>'; }, 'Chưa gửi phản ánh.')
        + (S.ck && (S.ck.phanAnh || []).length ? '<h2>Phản ánh đã trả lời (công khai)</h2>' + S.ck.phanAnh.map(function (p) { return '<div class="the1"><span class="ph">' + esc((p.linhVuc || 'Phản ánh') + ' · ' + p.luc) + '</span><span class="t">' + esc(p.noiDung) + '</span><span class="m"><b>Trả lời:</b> ' + esc(p.traLoi) + '</span></div>'; }).join('') : '');
    }
    if (phan !== 'ti') {
      setTimeout(function () {
        [].forEach.call(document.querySelectorAll('[data-ksd]'), function (b) { b.onclick = function () { moKhaoSat(t.khaoSat[+b.dataset.ksd], true); }; });
        var pd = $('nutPAD'); if (pd) pd.onclick = function () { moPhanAnh(true); };
        if (!S.ck) taiCK().then(function () { if (S.tab === phan) ve(); }).catch(function () {});
      }, 0);
      return h;
    }
    if ((t.ungDung || []).length || t.banDoUrl) h += '<h2>Ứng dụng dùng chung</h2><div class="ud">' + t.ungDung.map(function (a) { return '<a href="' + lien(a.link) + '" target="_blank" rel="noopener"><b>' + esc(a.ten) + '</b><span>' + esc(a.moTa || '') + '</span></a>'; }).join('')
      + (t.banDoUrl ? '<a href="' + lien(t.banDoUrl) + '" target="_blank" rel="noopener"><b>Bản đồ số thông tin trên không gian mạng - dư luận xã hội</b><span>Xem tình hình dư luận trên địa bàn</span></a>' : '') + '</div>';
    h += '<h2>Báo cáo tình hình tư tưởng</h2><button type="button" class="nut rong" id="nutTH">Gửi báo cáo tình hình tư tưởng kỳ ' + kyNay() + '</button>'
      + dsHtml(t.tinhHinh, function (x) { return '<div class="the1"><span class="ph">Kỳ ' + esc(x.ky) + ' · gửi lúc ' + esc(x.nopLuc) + '</span><span class="m">' + esc(String(x.noiDung || '').slice(0, 300)) + (x.tepTen ? ' (kèm tệp ' + esc(x.tepTen) + ')' : '') + '</span></div>'; }, 'Chưa gửi kỳ nào.');
    h += '<h2>Báo cáo viên của đơn vị</h2>' + dsHtml(t.baoCaoVien, function (b, i) { return '<button type="button" class="the1" data-bcv="' + i + '"><span class="t">' + esc(b.hoTen) + '</span><span class="m">' + esc([b.chucVu, b.sdt].filter(String).join(' · ')) + '</span></button>'; }, 'Chưa khai báo báo cáo viên.')
      + '<button type="button" class="nut phu" id="nutBCV">Thêm báo cáo viên</button>';
    setTimeout(function () {
      [].forEach.call(document.querySelectorAll('[data-bcv]'), function (b) { b.onclick = function () { moBCV(t.baoCaoVien[+b.dataset.bcv]); }; });
      $('nutBCV').onclick = function () { moBCV(null); };
      $('nutTH').onclick = moTinhHinh;
    }, 0);
    return h;
  }
  function moBCV(b) {
    b = b || {};
    moThe(b.id ? 'Sửa báo cáo viên' : 'Thêm báo cáo viên', '<form id="fViec"><label for="bvTen">Họ tên</label><input id="bvTen" required value="' + esc(b.hoTen) + '"><label for="bvCV">Chức vụ, đơn vị công tác</label><input id="bvCV" value="' + esc(b.chucVu) + '">'
      + '<label for="bvSdt">Số điện thoại</label><input id="bvSdt" inputmode="tel" value="' + esc(b.sdt) + '"><p class="loi" id="loiViec"></p><button class="nut rong" type="submit">Lưu</button>'
      + (b.id ? '<button class="nut phu rong" type="button" id="xoaBCV" style="margin-top:8px">Xoá khỏi danh sách</button>' : '') + '</form>');
    guiThe('luuBaoCaoVien', function () { return { id: b.id, hoTen: $('bvTen').value, chucVu: $('bvCV').value, sdt: $('bvSdt').value }; }, function () { S.ti = null; ve(); });
    var x = $('xoaBCV'); if (x) x.onclick = function () { x.disabled = true; goi('luuBaoCaoVien', { id: b.id, xoa: true }).then(function (k) { dongThe(); bao(k.lan); S.ti = null; ve(); }).catch(function (e) { $('loiViec').textContent = e.message; x.disabled = false; }); };
  }
  function moTinhHinh() {
    moThe('Báo cáo tình hình tư tưởng', '<form id="fViec"><label for="thKy">Kỳ báo cáo</label><select id="thKy">' + [0, 1, 2].map(function (i) { return '<option>' + kyNay(i) + '</option>'; }).join('') + '</select>'
      + '<label for="thND">Tình hình tư tưởng của cán bộ, đảng viên, Nhân dân; dư luận nổi lên; kiến nghị</label><textarea id="thND" style="min-height:160px"></textarea>' + tepInput()
      + '<p class="goiY">Gửi lại cùng kỳ sẽ thay báo cáo cũ.</p><p class="loi" id="loiViec"></p><button class="nut rong" type="submit">Gửi báo cáo</button></form>');
    guiThe('nopTinhHinh', function () { return docTep().then(function (tep) { return { ky: $('thKy').value, noiDung: $('thND').value, tep: tep }; }); }, function () { S.ti = null; ve(); });
  }

  /* ================= BAN: QUẢN LÝ NỘI DUNG ================= */
  function veQuanLy(d) {
    var b = d.ban, q = b.quyen || {}, loc = S.qlLoc || (q.taoTB ? 'gui' : 'pa');
    if (loc === 'gui') return chipQL(b, loc) + (q.taoTB ? veGui(b) : '');
    if (!taiRieng('ql', 'quanLy', function () { ve(); })) return '';
    var Q = S.ql, sua = q.quanLyND, h = chipQL(b, loc);
    var nutTT = function (kieu, x, tt) { return sua ? '<button type="button" class="nut phu nho" data-tt="' + kieu + '|' + esc(x.id) + '|' + tt + '">' + esc(tt === 'Ẩn' ? 'Ẩn' : tt === 'Hiển thị' ? 'Hiện lại' : tt === 'Đóng' ? 'Đóng' : 'Mở lại') + '</button>' : ''; };
    if (loc === 'tin') {
      h += (sua ? '<form id="fTin" class="the1"><label for="tinLink">Dán đường dẫn bài viết (Trang TTĐT Tuyên giáo, Cổng TTĐT Tỉnh uỷ hoặc trang khác)</label><input id="tinLink" placeholder="https://" inputmode="url" required>'
        + '<label for="tinTD">Tiêu đề (để trống thì tự đọc từ bài)</label><input id="tinTD"><label class="chon"><input type="checkbox" id="tinGhim"> Ghim lên đầu (tin cần đọc)</label><p class="loi" id="loiTin"></p>'
        + '<div class="loc"><button class="nut" type="submit">Thêm tin</button><button class="nut phu" type="button" id="layNgay">Lấy tin mới ngay</button></div></form>' : '')
        + '<h2>Tin đang có</h2>' + dsHtml(Q.tin, function (t) {
          return '<div class="the1' + (t.an === 'CÓ' ? ' mo' : '') + '"><span class="ph">' + esc([t.nguon, t.chuyenMuc, t.ngay, t.themBoi].filter(String).join(' · ')) + (t.an === 'CÓ' ? ' · Đã ẩn' : '') + '</span><span class="t">' + moNgoai(t.link, t.tieuDe) + '</span>'
            + (sua ? '<div class="loc"><button type="button" class="nut phu nho" data-tin="' + esc(t.id) + '|ghim|' + (t.ghim === 'CÓ' ? '0' : '1') + '">' + (t.ghim === 'CÓ' ? 'Bỏ ghim' : 'Ghim') + '</button>'
              + '<button type="button" class="nut phu nho" data-tin="' + esc(t.id) + '|tb|1">Ghim và báo đảng bộ</button><button type="button" class="nut phu nho" data-tin="' + esc(t.id) + '|an|' + (t.an === 'CÓ' ? '0' : '1') + '">' + (t.an === 'CÓ' ? 'Hiện lại' : 'Ẩn') + '</button></div>' : '') + '</div>';
        }, 'Chưa có tin. Bấm Lấy tin mới ngay.')
        + '<h2>Nguồn tin tự động (mỗi giờ)</h2><div class="cuon"><table class="bang"><thead><tr><th>Chuyên mục</th><th>Lần cuối</th><th>Kết quả</th></tr></thead><tbody>' + Q.nguonTin.map(function (n) { return '<tr><td>' + esc(n.ten) + '</td><td>' + esc(n.layCuoi) + '</td><td>' + esc(n.ketQua) + '</td></tr>'; }).join('') + '</tbody></table></div>'
        + '<p class="goiY">Thêm, tắt chuyên mục ở trang NguonTin của Google Sheet nền tảng.</p>';
    } else if (loc === 'pa') {
      var cho = Q.phanAnh.filter(function (p) { return p.trangThai === 'Chờ duyệt'; });
      h += '<h2>Phản ánh, kiến nghị (' + cho.length + ' chờ duyệt)</h2>' + dsHtml(Q.phanAnh, function (p, i) {
        return '<button type="button" class="the1" data-pa="' + i + '"><span class="ph">' + esc(p.kenh + ' · ' + (p.tenDonVi || (p.anDanh === 'CÓ' ? 'Ẩn danh' : p.hoTen)) + ' · ' + p.luc) + '</span><span class="t">' + esc(String(p.noiDung).slice(0, 220)) + '</span>'
          + '<span class="hang"><span class="m">' + esc([p.linhVuc, p.diaBan].filter(String).join(' · ')) + (p.banDo ? ' · đã chuyển Bản đồ' : '') + (p.congKhai === 'CÓ' ? ' · đang công khai' : '') + '</span><span class="nhan ' + (p.trangThai === 'Chờ duyệt' ? 'warn' : p.trangThai === 'Đã trả lời' ? 'ok' : '') + '">' + esc(p.trangThai) + '</span></span></button>';
      }, 'Chưa có phản ánh.');
    } else if (loc === 'ks') {
      h += (sua ? '<button type="button" class="nut rong" id="taoKS">Tạo khảo sát nhanh</button>' : '') + '<h2>Khảo sát</h2>' + dsHtml(Q.khaoSat, function (k) {
        return '<div class="the1"><span class="ph">' + esc(k.doiTuong + ' · ' + k.trangThai + (k.denNgay ? ' · hạn ' + k.denNgay : '') + (k.congKhaiKQ === 'CÓ' ? ' · công khai kết quả' : '')) + '</span><span class="t">' + esc(k.tieuDe) + '</span><span class="m">' + k.soPhieu + ' phiếu</span>'
          + '<div class="loc"><button type="button" class="nut phu nho" data-kqks="' + esc(k.id) + '">Xem kết quả</button>' + nutTT('KS', k, k.trangThai === 'Mở' ? 'Đóng' : 'Mở')
          + (sua ? '<button type="button" class="nut phu nho" data-ckks="' + esc(k.id) + '|' + (k.congKhaiKQ === 'CÓ' ? '0' : '1') + '">' + (k.congKhaiKQ === 'CÓ' ? 'Thôi công khai kết quả' : 'Công khai kết quả') + '</button>' : '') + '</div></div>';
      }, 'Chưa có khảo sát.');
    } else if (loc === 'ct') {
      h += (sua ? '<form id="fND" class="the1" data-kieu="CT"><label for="ndTen">Tên cuộc thi</label><input id="ndTen" name="ten" required><label for="ndMoTa">Mô tả</label><input id="ndMoTa" name="moTa">'
        + '<label for="ndLink">Đường dẫn vào thi (trên hệ thống thi trắc nghiệm)</label><input id="ndLink" name="link" placeholder="https://" required><div class="luoi2"><div><label for="ndTu">Từ ngày</label><input id="ndTu" name="tuNgay" type="date"></div><div><label for="ndDen">Đến ngày</label><input id="ndDen" name="denNgay" type="date"></div></div>'
        + '<label class="chon"><input type="checkbox" name="congKhai" checked> Hiện ở màn hình công khai</label><p class="loi" id="loiND"></p><button class="nut" type="submit">Thêm cuộc thi</button></form>' : '')
        + '<h2>Cuộc thi</h2>' + dsHtml(Q.cuocThi, function (c) { return '<div class="the1"><span class="ph">' + esc(c.trangThai + (c.congKhai === 'CÓ' ? ' · công khai' : ' · chỉ đảng bộ')) + '</span><span class="t">' + moNgoai(c.link, c.ten) + '</span><span class="m">' + esc((c.tuNgay || '') + (c.denNgay ? ' đến ' + c.denNgay : '')) + '</span><div class="loc">' + nutTT('CT', c, c.trangThai === 'Mở' ? 'Đóng' : 'Mở') + '</div></div>'; }, 'Chưa có cuộc thi.');
    } else if (loc === 'tl') {
      h += (sua ? '<form id="fND" class="the1" data-kieu="TL"><label for="ndLoai">Loại tài liệu</label><select id="ndLoai" name="loai">' + Q.loaiTaiLieu.map(function (x) { return '<option>' + esc(x) + '</option>'; }).join('') + '</select>'
        + '<label for="ndTD">Tên tài liệu</label><input id="ndTD" name="tieuDe" required><label for="ndMT">Mô tả</label><input id="ndMT" name="moTa"><div class="luoi2"><div><label for="ndTh">Tháng (MM/yyyy)</label><input id="ndTh" name="thang" placeholder="01/2027"></div><div><label for="ndL">Đường dẫn (Google Drive...)</label><input id="ndL" name="link" placeholder="https://" required></div></div>'
        + '<label class="chon"><input type="checkbox" name="congKhai"> Công khai (ai cũng xem được)</label><p class="loi" id="loiND"></p><button class="nut" type="submit">Thêm tài liệu</button></form>' : '')
        + '<h2>Tài liệu</h2>' + dsHtml(Q.taiLieu, function (t) { return '<div class="the1"><span class="ph">' + esc(t.loai + (t.thang ? ' · ' + t.thang : '') + (t.congKhai === 'CÓ' ? ' · công khai' : ' · nội bộ đảng bộ') + (t.trangThai === 'Ẩn' ? ' · đã ẩn' : '')) + '</span><span class="t">' + moNgoai(t.link, t.tieuDe) + '</span><div class="loc">' + nutTT('TL', t, t.trangThai === 'Ẩn' ? 'Hiển thị' : 'Ẩn') + '</div></div>'; }, 'Chưa có tài liệu.');
    } else if (loc === 'vb') {
      h += (sua ? '<form id="fND" class="the1" data-kieu="VBT"><p class="goiY">Không đưa văn bản mật lên nền tảng.</p><div class="luoi2"><div><label for="vbSo">Số, ký hiệu</label><input id="vbSo" name="soKyHieu"></div><div><label for="vbNg">Ngày ban hành</label><input id="vbNg" name="ngay" type="date"></div>'
        + '<div><label for="vbLoai">Loại văn bản</label><input id="vbLoai" name="loai" placeholder="Hướng dẫn, Kế hoạch..."></div><div><label for="vbCQ">Cơ quan ban hành</label><input id="vbCQ" name="coQuan"></div></div>'
        + '<label for="vbTY">Trích yếu</label><input id="vbTY" name="trichYeu" required><label for="vbL">Đường dẫn</label><input id="vbL" name="link" placeholder="https://"><label for="vbPV">Phạm vi</label><select id="vbPV" name="phamVi"><option>Đảng bộ</option><option>Công khai</option></select>'
        + '<p class="loi" id="loiND"></p><button class="nut" type="submit">Thêm văn bản</button></form>' : '')
        + '<h2>Văn bản tra cứu</h2>' + dsHtml(Q.vanBan, function (v) { return '<div class="the1"><span class="ph">' + esc(v.phamVi + (v.trangThai === 'Ẩn' ? ' · đã ẩn' : '')) + '</span>' + dongVB(v).replace(/^<div class="the1">|<\/div>$/g, '') + '<div class="loc">' + nutTT('VBT', v, v.trangThai === 'Ẩn' ? 'Hiển thị' : 'Ẩn') + '</div></div>'; }, 'Chưa có văn bản.');
    } else if (loc === 'so') {
      var ck = {}; Q.congKhai.forEach(function (c) { if (c.trangThai !== 'Ẩn') ck[c.id] = 1; });
      h += '<h2>Công khai số liệu đã chốt</h2><p class="goiY">Chỉ phần tóm tắt được công khai; số liệu từng đơn vị chỉ Ban và Thường trực Tỉnh uỷ xem.</p>' + dsHtml(b.chot, function (c) {
        return '<div class="the1"><span class="t">' + esc(c.tieuDe) + '</span><span class="m">' + esc(c.tom) + '</span><span class="hang"><span class="m">Chốt lúc ' + esc(c.chotLuc) + '</span>'
          + (sua ? '<button type="button" class="nut phu nho" data-ckso="' + esc(c.id) + '|' + (ck[c.id] ? '0' : '1') + '">' + (ck[c.id] ? 'Thôi công khai' : 'Công khai') + '</button>' : (ck[c.id] ? '<span class="nhan ok">Đang công khai</span>' : '')) + '</span></div>';
      }, 'Chưa có bản chốt. Chốt số liệu ở thẻ Tổng quan.');
    } else if (loc === 'bcv') {
      var tong = Q.baoCaoVien.reduce(function (s, x) { return s + x.ds.length; }, 0), co = Q.baoCaoVien.filter(function (x) { return x.ds.length; }).length;
      h += '<h2>Báo cáo viên của 62 đảng bộ</h2><p class="goiY">' + tong + ' báo cáo viên; ' + co + '/' + Q.baoCaoVien.length + ' đơn vị đã khai báo.</p><div class="loc"><button type="button" id="csvBCV">Tải danh sách (Excel)</button></div>'
        + '<div class="cuon"><table class="bang"><thead><tr><th>Đơn vị</th><th>Báo cáo viên</th></tr></thead><tbody>' + Q.baoCaoVien.map(function (x) { return '<tr><td>' + esc(x.ten) + '</td><td>' + (x.ds.length ? x.ds.map(function (b2) { return esc(b2.hoTen + (b2.chucVu ? ', ' + b2.chucVu : '') + (b2.sdt ? ', ' + b2.sdt : '')); }).join('<br>') : '<span class="warn">Chưa khai báo</span>') + '</td></tr>'; }).join('') + '</tbody></table></div>';
    } else if (loc === 'th') {
      var th = Q.tinhHinh, xong = th.dong.filter(function (x) { return x.xong; });
      h += '<h2>Báo cáo tình hình tư tưởng kỳ ' + esc(th.ky) + '</h2><p class="goiY">' + xong.length + '/' + th.dong.length + ' đơn vị đã gửi.</p>'
        + '<div class="cuon"><table class="bang"><thead><tr><th>Đơn vị</th><th>Tình hình</th></tr></thead><tbody>' + th.dong.map(function (x) { return '<tr><td>' + esc(x.ten) + '</td><td>' + (x.xong ? esc(x.noiDung) + '<div class="goiY">Gửi lúc ' + esc(x.nopLuc) + (x.tepId ? ' · <a href="https://drive.google.com/file/d/' + encodeURIComponent(x.tepId) + '/view" target="_blank" rel="noopener">Tệp</a>' : '') + '</div>' : '<span class="warn">Chưa gửi</span>') + '</td></tr>'; }).join('') + '</tbody></table></div>';
    }
    setTimeout(function () { ganQuanLy(b); }, 0);
    return h;
  }
  function chipQL(b, loc) {
    var cho = S.ql ? S.ql.phanAnh.filter(function (p) { return p.trangThai === 'Chờ duyệt'; }).length : '';
    var ds = (b.quyen.taoTB ? [['gui', 'Gửi đảng bộ']] : []).concat([['tin', 'Tin tức'], ['pa', 'Phản ánh', cho], ['ks', 'Khảo sát'], ['ct', 'Cuộc thi'], ['tl', 'Tài liệu'], ['vb', 'Văn bản'], ['so', 'Công khai số liệu'], ['bcv', 'Báo cáo viên'], ['th', 'Tình hình tư tưởng']]);
    setTimeout(function () { ganChip('data-ql', function (v) { S.qlLoc = v; ve(); }); }, 0);
    return chip(ds, loc, 'data-ql') + (loc !== 'gui' && S.ql ? '<div class="loc"><button type="button" id="taiLaiQL">Tải lại</button></div>' : '');
  }
  function lamQL(fn, a, nut) {
    if (nut) nut.disabled = true;
    return goi(fn, a).then(function (k) { bao((k && k.lan) || 'Đã lưu.'); S.ql = null; S.ckLuc = 0; ve(); }).catch(function (e) { bao(e.message); if (nut) nut.disabled = false; });
  }
  function ganQuanLy(b) {
    if (S.qlLoc === 'gui' || (!S.qlLoc && b.quyen.taoTB)) { ganGui(b); return; }
    var Q = S.ql; if (!Q) return;
    var tl = $('taiLaiQL'); if (tl) tl.onclick = function () { S.ql = null; ve(); };
    var ft = $('fTin'); if (ft) ft.addEventListener('submit', function (e) { e.preventDefault(); $('loiTin').textContent = ''; var n = ft.querySelector('button[type=submit]'); n.disabled = true; goi('themTin', { link: $('tinLink').value.trim(), tieuDe: $('tinTD').value, ghim: $('tinGhim').checked }).then(function (k) { bao(k.lan); S.ql = null; S.ckLuc = 0; ve(); }).catch(function (er) { $('loiTin').textContent = er.message; n.disabled = false; }); });
    var ln = $('layNgay'); if (ln) ln.onclick = function () { ln.textContent = 'Đang lấy tin...'; lamQL('layTinNgay', {}, ln); };
    [].forEach.call(document.querySelectorAll('[data-tin]'), function (x) { x.onclick = function () { var p = x.dataset.tin.split('|'), a = { id: p[0] }; if (p[1] === 'ghim') a.ghim = p[2] === '1'; else if (p[1] === 'an') a.an = p[2] === '1'; else { a.ghim = true; a.thongBao = true; } lamQL('suaTin', a, x); }; });
    [].forEach.call(document.querySelectorAll('[data-tt]'), function (x) { x.onclick = function () { var p = x.dataset.tt.split('|'); lamQL('doiTrangThaiND', { kieu: p[0], id: p[1], trangThai: p[2] }, x); }; });
    [].forEach.call(document.querySelectorAll('[data-ckks]'), function (x) { x.onclick = function () { var p = x.dataset.ckks.split('|'); lamQL('doiTrangThaiND', { kieu: 'KS', id: p[0], congKhaiKQ: p[1] === '1' }, x); }; });
    [].forEach.call(document.querySelectorAll('[data-ckso]'), function (x) { x.onclick = function () { var p = x.dataset.ckso.split('|'); lamQL('congKhaiChot', { id: p[0], bat: p[1] === '1' }, x); }; });
    [].forEach.call(document.querySelectorAll('[data-kqks]'), function (x) { x.onclick = function () { goi('ketQuaKhaoSat', { id: x.dataset.kqks }).then(function (k) { moThe('Kết quả khảo sát', veKQKS(k)); }).catch(function (e) { bao(e.message); }); }; });
    [].forEach.call(document.querySelectorAll('[data-pa]'), function (x) { x.onclick = function () { moXuLyPA(Q.phanAnh[+x.dataset.pa], b.quyen.quanLyND); }; });
    var tk = $('taoKS'); if (tk) tk.onclick = moTaoKS;
    var fn = $('fND'); if (fn) fn.addEventListener('submit', function (e) {
      e.preventDefault(); var a = { kieu: fn.dataset.kieu }, n = fn.querySelector('button[type=submit]');
      [].forEach.call(fn.querySelectorAll('[name]'), function (i) { a[i.name] = i.type === 'checkbox' ? i.checked : i.value.trim(); });
      n.disabled = true; $('loiND').textContent = '';
      goi('luuNoiDung', a).then(function (k) { bao(k.lan); S.ql = null; S.ckLuc = 0; S.tc = null; ve(); }).catch(function (er) { $('loiND').textContent = er.message; n.disabled = false; });
    });
    var cb = $('csvBCV'); if (cb) cb.onclick = function () {
      var rows = [['Đơn vị', 'Họ tên', 'Chức vụ, đơn vị công tác', 'Số điện thoại']];
      Q.baoCaoVien.forEach(function (x) { if (!x.ds.length) rows.push([x.ten, '', '', '']); x.ds.forEach(function (b2) { rows.push([x.ten, b2.hoTen, b2.chucVu, b2.sdt]); }); });
      taiCSVTep(rows, 'Danh sach bao cao vien');
    };
  }
  function taiCSVTep(rows, ten) {
    var csv = '\ufeff' + rows.map(function (r) { return r.map(function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = ten + '.csv'; a.click();
  }
  function moXuLyPA(p, sua) {
    var h = '<p class="goiY">' + esc(p.kenh + ' · ' + p.luc) + '</p><p>' + esc(p.noiDung) + '</p>'
      + '<div class="cuon"><table class="bang"><tbody><tr><th>Người gửi</th><td>' + esc(p.tenDonVi || (p.anDanh === 'CÓ' ? 'Ẩn danh' : p.hoTen + (p.sdt ? ', ' + p.sdt : ''))) + '</td></tr>'
      + '<tr><th>Lĩnh vực</th><td>' + esc(p.linhVuc) + '</td></tr><tr><th>Địa bàn</th><td>' + esc(p.diaBan) + '</td></tr>' + (lien(p.link) ? '<tr><th>Đường dẫn</th><td>' + moNgoai(p.link, 'Mở (kiểm tra trước khi mở)') + '</td></tr>' : '')
      + (p.xuLyBoi ? '<tr><th>Xử lý</th><td>' + esc(p.xuLyBoi + ', ' + p.xuLyLuc) + '</td></tr>' : '') + '</tbody></table></div>';
    if (sua) h += '<form id="fViec"><label for="paTT">Trạng thái</label><select id="paTT">' + S.ql.trangThaiPA.map(function (x) { return '<option' + (x === p.trangThai ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>'
      + '<label for="paTL">Trả lời của Ban</label><textarea id="paTL">' + esc(p.traLoi) + '</textarea>'
      + '<label class="chon"><input type="checkbox" id="paCK"' + (p.congKhai === 'CÓ' ? ' checked' : '') + '> Công khai phản ánh và trả lời (không kèm tên, số điện thoại)</label>'
      + '<label class="chon"><input type="checkbox" id="paBD"' + (p.banDo ? ' checked disabled' : '') + '> ' + (p.banDo ? 'Đã chuyển sang Bản đồ số lúc ' + esc(p.banDo) : 'Chuyển sang Bản đồ số thông tin trên không gian mạng (chờ duyệt ở Bản đồ)') + '</label>'
      + '<p class="loi" id="loiViec"></p><button class="nut rong" type="submit">Lưu</button></form>';
    else h += p.traLoi ? '<p><b>Trả lời:</b> ' + esc(p.traLoi) + '</p>' : '';
    moThe('Phản ánh, kiến nghị', h);
    if (sua) guiThe('xuLyPhanAnh', function () { return { id: p.id, trangThai: $('paTT').value, traLoi: $('paTL').value, congKhai: $('paCK').checked, chuyenBanDo: !p.banDo && $('paBD').checked }; }, function () { S.ql = null; S.ckLuc = 0; ve(); });
  }
  function moTaoKS() {
    moThe('Tạo khảo sát nhanh', '<form id="fViec"><label for="ksTD">Tên khảo sát</label><input id="ksTD" required><label for="ksMT">Mô tả, hướng dẫn</label><input id="ksMT">'
      + '<label for="ksCH">Câu hỏi (mỗi dòng một câu)</label><textarea id="ksCH" style="min-height:150px" placeholder="Câu hỏi | Lựa chọn 1; Lựa chọn 2; Lựa chọn 3"></textarea>'
      + '<p class="goiY">Câu chọn một: <i>Câu hỏi | Có; Không</i>. Câu chọn nhiều: thêm <i>[nhiều]</i> ở đầu dòng. Câu trả lời tự do: chỉ ghi câu hỏi.</p>'
      + '<div class="luoi2"><div><label for="ksDT">Đối tượng</label><select id="ksDT"><option value="Cả hai">Công khai và đảng bộ</option><option value="Công khai">Chỉ công khai</option><option value="Đảng bộ">Chỉ 62 đảng bộ</option></select></div>'
      + '<div><label for="ksDen">Đến ngày</label><input id="ksDen" type="date"></div></div><p class="loi" id="loiViec"></p><button class="nut rong" type="submit">Tạo khảo sát</button></form>');
    guiThe('luuNoiDung', function () { return { kieu: 'KS', tieuDe: $('ksTD').value, moTa: $('ksMT').value, cauHoi: $('ksCH').value, doiTuong: $('ksDT').value, denNgay: $('ksDen').value }; }, function () { S.ql = null; S.ckLuc = 0; ve(); });
  }

  /* ================= THÔNG BÁO TRÊN MÁY ================= */
  var K_TB = 'tgs-tb-da-xem-';
  function coTB() { return 'Notification' in window && 'serviceWorker' in navigator; }
  function kiemThongBao() {
    if (!S.phien || !S.du || !S.du.dv || S.xemNhu || !coTB()) return;
    goi('thongBaoMoi').then(function (ds) {
      var k = K_TB + S.phien.user.tenDN, cu = null; try { cu = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) {}
      var ids = ds.map(function (t) { return t.id; });
      try { localStorage.setItem(k, JSON.stringify(ids.concat(cu || []).slice(0, 100))); } catch (e) {}
      if (!cu || Notification.permission !== 'granted') return;
      var moi = ds.filter(function (t) { return cu.indexOf(t.id) < 0; });
      if (!moi.length) return;
      navigator.serviceWorker.ready.then(function (r) {
        moi.slice(0, 3).forEach(function (t) { r.showNotification('Tuyên giáo số: văn bản mới của Ban', { body: t.tieuDe, tag: 'tgs-' + t.id, icon: 'android-chrome-192x192.png', badge: 'android-chrome-192x192.png' }); });
      });
      S.du = null; taiTrangChu();
    }).catch(function () {});
  }
  function batThongBao() {
    if (!coTB()) { bao('Máy, trình duyệt này không hỗ trợ thông báo.'); return; }
    Notification.requestPermission().then(function (q) { bao(q === 'granted' ? 'Đã bật thông báo. App báo khi Ban gửi văn bản mới, lúc app đang mở hoặc vừa mở.' : 'Chưa cho phép thông báo; bật lại trong cài đặt trình duyệt.'); ve(); });
  }
  setInterval(function () { if (document.visibilityState === 'visible') kiemThongBao(); }, 15 * 60 * 1000);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && S.du && S.du.dv && Date.now() - (kiemThongBao.luc || 0) > 5 * 60 * 1000) { kiemThongBao.luc = Date.now(); kiemThongBao(); } });

  /* ================= QUẢN TRỊ: BẬT TẮT CHỨC NĂNG, XEM MÀN HÌNH CÁC NHÓM ================= */
  function veQuanTri(d) {
    if (!taiRieng('cn', 'caiDatCN', function () { ve(); })) return '';
    var c = S.cn, b = d.ban, nhom = [];
    c.ds.forEach(function (x) { if (nhom.indexOf(x[1]) < 0) nhom.push(x[1]); });
    var h = '<h2>Xem màn hình của từng nhóm</h2><div class="the1"><p class="goiY">Xem đúng như người dùng nhóm đó thấy (chỉ xem, không nộp, gửi thay).</p>'
      + '<div class="loc"><button type="button" id="xemCK">Công khai (người dân)</button><button type="button" id="xemTT">Thường trực Tỉnh uỷ</button></div>'
      + '<label for="xemDV">Đảng bộ</label><div class="hangNhap"><select id="xemDV">' + (b.dsDonVi || []).map(function (x) { return '<option value="' + esc(x.ma) + '">' + esc(x.ten) + '</option>'; }).join('') + '</select><button type="button" class="nut" id="xemDVnut">Xem</button></div>'
      + '<p class="goiY">Màn hình của Ban là màn hình anh đang dùng.</p></div>';
    h += '<div class="luuCN" id="ttCN" role="status">Mỗi thay đổi được lưu ngay khi bấm.</div>';
    h += '<h2>Bật, tắt chức năng</h2><div class="the1">' + nhom.map(function (n) {
      return '<fieldset class="cau"><legend>' + esc(n) + '</legend>' + c.ds.filter(function (x) { return x[1] === n; }).map(function (x) {
        return '<label class="chon"><input type="checkbox" data-cn="' + esc(x[0]) + '"' + (c.tat.indexOf(x[0]) < 0 ? ' checked' : '') + '> ' + esc(x[2]) + '</label>';
      }).join('') + '</fieldset>';
    }).join('') + '<p class="goiY">Chức năng chung hiện ở mọi màn hình (công khai, đảng bộ, Ban, Thường trực). Quản trị luôn thấy đủ để kiểm tra; mục đang tắt ghi chữ (tắt).</p>'
      + '<label class="chon"><input type="checkbox" id="lichDuyet"' + (c.lichChiDaDuyet ? ' checked' : '') + '> Lịch kỷ niệm chỉ hiện sự kiện đã duyệt ở ứng dụng Lịch kỷ niệm</label></div>';
    h += '<h2>Tin tức: lấy tin và hiển thị</h2><div class="the1"><label class="chon"><input type="checkbox" id="layTinBat"' + (c.layTinBat ? ' checked' : '') + '> Tự lấy tin mỗi giờ từ các trang, cổng dưới đây</label>'
      + '<div class="cuon"><table class="bang"><thead><tr><th>Lấy tin</th><th>Hiện</th><th>Trang, chuyên mục</th><th>Lần cuối</th></tr></thead><tbody>' + c.nguon.map(function (n) {
        return '<tr><td><input type="checkbox" data-nguon="' + esc(n.ma) + '"' + (n.bat ? ' checked' : '') + ' aria-label="Lấy tin ' + esc(n.ten) + '"></td>'
          + '<td><input type="checkbox" data-hien="' + esc(n.ma) + '"' + (n.hien !== false ? ' checked' : '') + ' aria-label="Hiện tin ' + esc(n.ten) + '"></td><td>' + esc(n.ten) + '</td><td>' + esc(n.layCuoi) + (n.ketQua ? '<div class="goiY">' + esc(n.ketQua) + '</div>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>'
      + '<p class="goiY">Lấy tin: máy chủ đọc chuyên mục đó. Hiện: tin của chuyên mục đó hiện ở mọi màn hình; bỏ chọn ở dòng Trang nhất là ẩn toàn bộ tin của trang, cổng đó.</p>'
      + '<div class="loc"><button class="nut phu" type="button" id="layNgayQT">Lấy tin ngay</button></div></div>';
    h += '<h2>Văn bản đi hiện trên app</h2><div class="the1"><p class="goiY">Thông báo, Hướng dẫn, Kế hoạch tự hiện với tài khoản đăng nhập. Công văn và loại khác chỉ hiện khi anh chọn. Màn Công khai chỉ hiện văn bản chọn ở cột Công khai.</p>'
      + '<div class="luoi2"><div><label for="qvLoai">Loại</label><select id="qvLoai">' + [['', 'Tất cả'], ['Thông báo', 'Thông báo'], ['Hướng dẫn', 'Hướng dẫn'], ['Kế hoạch', 'Kế hoạch'], ['Công văn', 'Công văn'], ['Báo cáo', 'Báo cáo'], ['Tờ trình', 'Tờ trình'], ['Quyết định', 'Quyết định'], ['_chon', 'Đã chọn, đã sửa'], ['_tl', 'Tài liệu tuyên truyền']].map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === (S.qv && S.qv.loai) ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select></div>'
      + '<div><label for="qvTim">Tìm</label><input id="qvTim" placeholder="Số, ký hiệu, trích yếu" value="' + esc(S.qv && S.qv.q || '') + '"></div></div>'
      + '<div id="qvDs"><div class="cho">Đang tải sổ văn bản đi...</div></div></div>';
    h += '<h2>Tài liệu các hội nghị</h2><div class="the1"><p class="goiY">Thêm hội nghị mới, gắn lần lượt các tệp kèm theo và đường dẫn gốc; app tạo mã QR dẫn tới đường dẫn gốc. Bỏ chọn cột Hiện là ẩn hội nghị ở mọi màn hình.</p>'
      + '<button type="button" class="nut rong" id="qhThem">Thêm hội nghị</button><div id="qhDs"><div class="cho">Đang tải...</div></div></div>';
    h += '<h2>Cuộc thi, khảo sát</h2><div class="the1"><p class="goiY">Cột Hiện: cuộc thi hiện ở mục Cuộc thi, khảo sát của mọi màn hình. Nút Vào thi chỉ hiện khi trạng thái là Mở; có nhiều hệ thống thi thì app chia ngẫu nhiên.</p>'
      + '<button type="button" class="nut rong" id="qcThem">Tạo cuộc thi mới</button><div id="qcDs"><div class="cho">Đang tải...</div></div></div>';
    setTimeout(function () {
      $('qhThem').onclick = function () { moFormHN(null); };
      $('qcThem').onclick = function () { moFormCT(null); };
      taiQH(); taiQC();
      $('xemCK').onclick = function () { xemNhu('CK'); };
      $('xemTT').onclick = function () { xemNhu('THUONG_TRUC', '', 'Thường trực Tỉnh uỷ'); };
      $('xemDVnut').onclick = function () { var sel = $('xemDV'); xemNhu('DANG_BO', sel.value, sel.options[sel.selectedIndex].text); };
      $('layNgayQT').onclick = function () { var n = $('layNgayQT'); n.disabled = true; n.textContent = 'Đang lấy tin...'; goi('layTinNgay').then(function (k) { bao(k.lan); S.cn = null; S.ckLuc = 0; ve(); }).catch(function (e) { bao(e.message); n.disabled = false; }); };
      var luu = function (a, el) {
        var tt = $('ttCN'); tt.textContent = 'Đang lưu...'; tt.className = 'luuCN';
        [].forEach.call(document.querySelectorAll('#noiDung input[type=checkbox]'), function (x) { x.disabled = true; });
        goi('luuCaiDatCN', a).then(function (k) {
          tt.textContent = k.lan; tt.className = 'luuCN ok';
          if (a.tat) { S.du.tat = a.tat; c.tat = a.tat; tabs(dsTab(S.du)); }
          if (a.layTinBat !== undefined) c.layTinBat = a.layTinBat;
          if (a.lichChiDaDuyet !== undefined) c.lichChiDaDuyet = a.lichChiDaDuyet;
          if (a.nguon) c.nguon.forEach(function (n) { if (n.ma in a.nguon) n.bat = a.nguon[n.ma]; });
          if (a.hien) c.nguon.forEach(function (n) { if (n.ma in a.hien) n.hien = a.hien[n.ma]; });
          S.ckLuc = 0; S.tvD = {}; S.lkD = {}; S.kho = null; S.khoT = {}; S.hnD = {}; S.slD = {};
        }).catch(function (er) { tt.textContent = 'Chưa lưu được: ' + er.message; tt.className = 'luuCN bad'; if (el) el.checked = !el.checked; })
          .then(function () { [].forEach.call(document.querySelectorAll('#noiDung input[type=checkbox]'), function (x) { x.disabled = false; }); });
      };
      [].forEach.call(document.querySelectorAll('[data-cn]'), function (x) {
        x.onchange = function () { luu({ tat: [].filter.call(document.querySelectorAll('[data-cn]'), function (y) { return !y.checked; }).map(function (y) { return y.dataset.cn; }) }, x); };
      });
      $('layTinBat').onchange = function () { luu({ layTinBat: this.checked }, this); };
      $('lichDuyet').onchange = function () { luu({ lichChiDaDuyet: this.checked }, this); };
      [].forEach.call(document.querySelectorAll('[data-nguon]'), function (x) { x.onchange = function () { var o = {}; o[x.dataset.nguon] = x.checked; luu({ nguon: o }, x); }; });
      [].forEach.call(document.querySelectorAll('[data-hien]'), function (x) { x.onchange = function () { var o = {}; o[x.dataset.hien] = x.checked; luu({ hien: o }, x); }; });
      var tai = function () {
        S.qv = { loai: $('qvLoai').value, q: $('qvTim').value };
        var a = S.qv.loai === '_tl' ? { chiTL: true, q: S.qv.q } : { loai: S.qv.loai, q: S.qv.q };
        goi('dsVanBanDi', a).then(function (k) { if ($('qvDs')) veQV(k); }).catch(function (e) { if ($('qvDs')) $('qvDs').innerHTML = '<p class="loi">' + esc(e.message) + '</p>'; });
      };
      $('qvLoai').onchange = tai; var th; $('qvTim').oninput = function () { clearTimeout(th); th = setTimeout(tai, 400); };
      tai();
    }, 0);
    return h;
  }
  function ttLuu(chu, loai) { var tt = $('ttCN'); if (tt) { tt.textContent = chu; tt.className = 'luuCN' + (loai ? ' ' + loai : ''); } }
  function taiQH() { goi('dsHoiNghiQT').then(function (k) { S.qh = k; if ($('qhDs')) veQH(k); }).catch(function (e) { if ($('qhDs')) $('qhDs').innerHTML = '<p class="loi">' + esc(e.message) + '</p>'; }); }
  function veQH(k) {
    var el = $('qhDs');
    el.innerHTML = '<p class="goiY">' + k.ds.length + ' hội nghị.</p><div class="cuon"><table class="bang"><thead><tr><th>Hiện</th><th>Hội nghị</th><th>Tệp</th></tr></thead><tbody>' + k.ds.map(function (x) {
      return '<tr><td><input type="checkbox" data-qh="' + esc(x.id) + '"' + (x.trangThai !== 'Ẩn' ? ' checked' : '') + ' aria-label="Hiện ' + esc(x.ten) + '"></td><td><div class="goiY">' + esc([x.nhom, x.ngay, x.phamVi].filter(String).join(' · ')) + '</div>' + esc(x.ten)
        + '<div><a href="#" data-qhs="' + esc(x.id) + '">Sửa, thêm tệp</a></div></td><td>' + (x.tep || []).length + '</td></tr>';
    }).join('') + '</tbody></table></div>';
    [].forEach.call(el.querySelectorAll('[data-qh]'), function (x) {
      x.onchange = function () {
        x.disabled = true; ttLuu('Đang lưu...');
        goi('luuHoiNghi', { id: x.dataset.qh, trangThai: x.checked ? 'Hiển thị' : 'Ẩn' }).then(function (r) { ttLuu(r.lan, 'ok'); S.hnD = {}; })
          .catch(function (er) { ttLuu('Chưa lưu được: ' + er.message, 'bad'); x.checked = !x.checked; }).then(function () { x.disabled = false; });
      };
    });
    [].forEach.call(el.querySelectorAll('[data-qhs]'), function (x) { x.onclick = function (e) { e.preventDefault(); moFormHN(k.ds.filter(function (y) { return y.id === x.dataset.qhs; })[0]); }; });
  }
  function moFormHN(x) {
    x = x || { nhom: (S.qh && S.qh.nhom[0]) || '', tep: [], phamVi: 'Công khai' };
    var nhom = (S.qh && S.qh.nhom) || [], tep = (x.tep || []).slice(), ngay = String(x.ngay || '').split('/');
    var hangTep = function () {
      return tep.map(function (f, i) { return '<div class="hangTep" data-i="' + i + '"><input data-tt="ten" placeholder="Tên tệp" value="' + esc(f.ten || '') + '"><input data-tt="link" inputmode="url" placeholder="https://" value="' + esc(f.link || '') + '"><button type="button" class="nut phu nho" data-xoa="' + i + '" aria-label="Bỏ tệp ' + (i + 1) + '">Bỏ</button></div>'; }).join('');
    };
    moThe(x.id ? 'Sửa hội nghị' : 'Thêm hội nghị', '<form id="fViec"><label for="hnN">Nhóm</label><select id="hnN">' + nhom.map(function (n) { return '<option' + (n === x.nhom ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select>'
      + '<label for="hnT">Tên hội nghị</label><textarea id="hnT" required>' + esc(x.ten || '') + '</textarea><div class="luoi2"><div><label for="hnNg">Ngày</label><input id="hnNg" type="date" value="' + (ngay.length === 3 ? esc(ngay[2] + '-' + ngay[1] + '-' + ngay[0]) : '') + '"></div>'
      + '<div><label for="hnPV">Phạm vi</label><select id="hnPV"><option' + (x.phamVi !== 'Đăng nhập' ? ' selected' : '') + '>Công khai</option><option' + (x.phamVi === 'Đăng nhập' ? ' selected' : '') + '>Đăng nhập</option></select></div></div>'
      + '<label for="hnMT">Mô tả (nếu có)</label><input id="hnMT" value="' + esc(x.moTa || '') + '"><label for="hnL">Đường dẫn gốc tài liệu hội nghị (thư mục Drive, trang web)</label><input id="hnL" inputmode="url" placeholder="https://" value="' + esc(x.linkGoc || '') + '">'
      + '<div id="hnQR"></div><h3>Tệp kèm theo</h3><div id="hnTep">' + hangTep() + '</div><button type="button" class="nut phu rong" id="hnThemTep">Thêm tệp</button>'
      + '<p class="goiY">Mỗi tệp gồm tên và đường dẫn (Google Drive, Cổng TTĐT...). Người xem mở được tệp khi đường dẫn cho phép họ xem. Không đưa tài liệu mật lên nền tảng.</p>'
      + '<p class="loi" id="loiViec"></p><button class="nut rong" type="submit">' + (x.id ? 'Lưu hội nghị' : 'Thêm hội nghị') + '</button></form>');
    var docTep = function () { [].forEach.call($('hnTep').querySelectorAll('.hangTep'), function (r) { var i = +r.dataset.i; tep[i] = { ten: r.querySelector('[data-tt=ten]').value, link: r.querySelector('[data-tt=link]').value.trim() }; }); };
    var veTep = function () { $('hnTep').innerHTML = hangTep(); [].forEach.call($('hnTep').querySelectorAll('[data-xoa]'), function (b) { b.onclick = function () { docTep(); tep.splice(+b.dataset.xoa, 1); veTep(); }; }); };
    var veQR = function () { var u = $('hnL').value.trim(), q = /^https:\/\//.test(u) ? maQR(u, 4) : ''; $('hnQR').innerHTML = q ? '<div class="qr"><img alt="Mã QR đường dẫn gốc" src="' + q + '"></div><a class="nut phu rong" download="ma-qr-hoi-nghi.png" href="' + q + '">Tải mã QR</a>' : ''; };
    veTep(); veQR(); $('hnL').oninput = veQR;
    $('hnThemTep').onclick = function () { docTep(); tep.push({ ten: '', link: '' }); veTep(); var r = $('hnTep').lastChild; if (r) r.querySelector('input').focus(); };
    guiThe('luuHoiNghi', function () {
      docTep();
      return { id: x.id || '', nhom: $('hnN').value, ten: $('hnT').value, ngay: $('hnNg').value, phamVi: $('hnPV').value, moTa: $('hnMT').value, linkGoc: $('hnL').value.trim(),
        tep: tep.filter(function (f) { return f.link || f.ten; }) };
    }, function () { S.hnD = {}; taiQH(); });
  }
  function taiQC() { goi('dsCuocThiQT').then(function (k) { S.qc = k; if ($('qcDs')) veQC(k); }).catch(function (e) { if ($('qcDs')) $('qcDs').innerHTML = '<p class="loi">' + esc(e.message) + '</p>'; }); }
  function veQC(k) {
    var el = $('qcDs');
    el.innerHTML = '<div class="cuon"><table class="bang"><thead><tr><th>Hiện</th><th>Cuộc thi</th><th>Trạng thái</th><th>Công khai kết quả</th></tr></thead><tbody>' + k.ds.map(function (c) {
      return '<tr><td><input type="checkbox" data-qc="' + esc(c.id) + '"' + (c.hien ? ' checked' : '') + ' aria-label="Hiện ' + esc(c.ten) + '"></td><td>' + esc(c.ten)
        + '<div class="goiY">' + esc([c.tuNgay && 'Từ ' + c.tuNgay, c.denNgay && 'đến ' + c.denNgay, c.soHeThong ? c.soHeThong + ' hệ thống thi' : (c.link ? '1 đường dẫn vào thi' : 'chưa có đường dẫn vào thi')].filter(Boolean).join(' · ')) + '</div>'
        + '<div><a href="#" data-qcs="' + esc(c.id) + '">Sửa</a></div></td><td><select data-qct="' + esc(c.id) + '" aria-label="Trạng thái ' + esc(c.ten) + '">' + k.trangThai.map(function (t) { return '<option' + (t === c.trangThaiGoc ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select>'
        + (c.trangThai !== c.trangThaiGoc ? '<div class="goiY">Đang hiện: ' + esc(c.trangThai) + ' (quá ngày kết thúc)</div>' : '') + '</td>'
        + '<td>' + (c.coKetQua ? '<input type="checkbox" data-qck="' + esc(c.id) + '"' + (c.congKhaiKQ ? ' checked' : '') + ' aria-label="Công khai kết quả ' + esc(c.ten) + '">' : '<span class="goiY">Chưa nhập</span>') + '</td></tr>';
    }).join('') + '</tbody></table></div>';
    var luuCT = function (a, el2, hoan) {
      el2.disabled = true; ttLuu('Đang lưu...');
      goi('luuCuocThi', a).then(function (r) { ttLuu(r.lan, 'ok'); S.ckLuc = 0; S.slD = {}; taiQC(); }).catch(function (er) { ttLuu('Chưa lưu được: ' + er.message, 'bad'); hoan(); }).then(function () { el2.disabled = false; });
    };
    [].forEach.call(el.querySelectorAll('[data-qc]'), function (x) { x.onchange = function () { luuCT({ id: x.dataset.qc, hien: x.checked }, x, function () { x.checked = !x.checked; }); }; });
    [].forEach.call(el.querySelectorAll('[data-qck]'), function (x) { x.onchange = function () { luuCT({ id: x.dataset.qck, congKhaiKQ: x.checked }, x, function () { x.checked = !x.checked; }); }; });
    [].forEach.call(el.querySelectorAll('[data-qct]'), function (x) { var cu = x.value; x.onchange = function () { luuCT({ id: x.dataset.qct, trangThai: x.value }, x, function () { x.value = cu; }); }; });
    [].forEach.call(el.querySelectorAll('[data-qcs]'), function (x) { x.onclick = function (e) { e.preventDefault(); moFormCT(k.ds.filter(function (y) { return y.id === x.dataset.qcs; })[0]); }; });
  }
  function docKQ() {
    var tach = function (v) { return String(v).split(/[\r\n]+/).map(function (l) { return l.split(/\s*[|\t]\s*/).map(function (x) { return x.trim(); }); }).filter(function (r) { return r[0]; }); };
    var dv = tach($('kqDV').value), g = tach($('kqGiai').value);
    if (!$('kqLuot').value && !$('kqNguoi').value && !dv.length) return '';
    return { soLuot: $('kqLuot').value, soNguoi: $('kqNguoi').value, soDat: $('kqDat').value, nhanDat: $('kqNhan').value, nguon: $('kqNguon').value, giai: g, donVi: dv };
  }
  function moFormCT(c) {
    c = c || { trangThaiGoc: 'Sắp mở', heThong: [] };
    var kq = c.ketQuaNhap || {};
    var dd = function (s) { var p = String(s || '').split('/'); return p.length === 3 ? p[2] + '-' + p[1] + '-' + p[0] : ''; }, tts = (S.qc && S.qc.trangThai) || ['Sắp mở', 'Mở', 'Đã kết thúc', 'Đóng'];
    moThe(c.id ? 'Sửa cuộc thi' : 'Tạo cuộc thi mới', '<form id="fViec"><label for="ctT">Tên cuộc thi</label><textarea id="ctT" required>' + esc(c.ten || '') + '</textarea><label for="ctM">Mô tả (thời gian, đối tượng...)</label><input id="ctM" value="' + esc(c.moTa || '') + '">'
      + '<div class="luoi2"><div><label for="ctTu">Từ ngày</label><input id="ctTu" type="date" value="' + esc(dd(c.tuNgay)) + '"></div><div><label for="ctDen">Đến ngày</label><input id="ctDen" type="date" value="' + esc(dd(c.denNgay)) + '"></div></div>'
      + '<label for="ctTC">Trang cuộc thi (thể lệ, tài liệu tham khảo)</label><input id="ctTC" inputmode="url" placeholder="https://" value="' + esc(c.trangCT || '') + '">'
      + '<label for="ctL">Đường dẫn vào thi (khi chỉ có một hệ thống thi)</label><input id="ctL" inputmode="url" placeholder="https://" value="' + esc(c.link || '') + '">'
      + '<label for="ctHT">Đường dẫn các hệ thống thi, mỗi dòng một đường dẫn (app chia ngẫu nhiên người dự thi)</label><textarea id="ctHT" rows="5" placeholder="https://...">' + esc((c.heThong || []).join('\n')) + '</textarea>'
      + '<div class="luoi2"><div><label for="ctTT">Trạng thái</label><select id="ctTT">' + tts.map(function (t) { return '<option' + (t === c.trangThaiGoc ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select></div>'
      + '<div><label for="ctTh">Thứ tự hiện</label><input id="ctTh" inputmode="numeric" value="' + esc(c.thuTu || '') + '"></div></div>'
      + '<label class="chon"><input type="checkbox" id="ctH"' + (c.hien ? ' checked' : '') + '> Hiện ở mục Cuộc thi, khảo sát (mọi màn hình)</label>'
      + '<h3>Kết quả cuộc thi (hiện ở mục Số liệu khi bật Công khai kết quả)</h3><div class="luoi2"><div><label for="kqLuot">Số lượt dự thi</label><input id="kqLuot" inputmode="numeric" value="' + esc(kq.soLuot || '') + '"></div>'
      + '<div><label for="kqNguoi">Số người dự thi</label><input id="kqNguoi" inputmode="numeric" value="' + esc(kq.soNguoi || '') + '"></div><div><label for="kqDat">Số bài đạt điểm tối đa</label><input id="kqDat" inputmode="numeric" value="' + esc(kq.soDat || '') + '"></div>'
      + '<div><label for="kqNhan">Tên chỉ tiêu đạt</label><input id="kqNhan" placeholder="Số bài đạt 20/20" value="' + esc(kq.nhanDat || '') + '"></div></div>'
      + '<label for="kqGiai">Giải tập thể, mỗi dòng: Giải | Đơn vị</label><textarea id="kqGiai" rows="3" placeholder="Nhất | Đảng bộ phường Thục Phán">' + esc((kq.giai || []).map(function (g) { return g.join(' | '); }).join('\n')) + '</textarea>'
      + '<label for="kqDV">Theo đơn vị, mỗi dòng: Đơn vị | Số người dự thi | Số bài đạt (dán được từ Excel)</label><textarea id="kqDV" rows="6">' + esc((kq.donVi || []).map(function (r) { return r.join(' | '); }).join('\n')) + '</textarea>'
      + '<label for="kqNguon">Nguồn số liệu</label><input id="kqNguon" value="' + esc(kq.nguon || '') + '">'
      + '<p class="loi" id="loiViec"></p><button class="nut rong" type="submit">' + (c.id ? 'Lưu cuộc thi' : 'Tạo cuộc thi') + '</button></form>');
    guiThe('luuCuocThi', function () {
      return { id: c.id || '', ten: $('ctT').value, moTa: $('ctM').value, tuNgay: $('ctTu').value, denNgay: $('ctDen').value, trangCT: $('ctTC').value.trim(), link: $('ctL').value.trim(),
        heThong: $('ctHT').value, trangThai: $('ctTT').value, thuTu: $('ctTh').value, hien: $('ctH').checked, ketQua: docKQ() };
    }, function () { S.ckLuc = 0; taiQC(); });
  }
  function veQV(k) {
    var el = $('qvDs');
    el.innerHTML = '<p class="goiY">' + k.tong + ' văn bản phù hợp' + (k.tong > k.ds.length ? ', hiện ' + k.ds.length + ' văn bản mới nhất; gõ tìm để thu hẹp' : '') + '.</p>'
      + '<div class="cuon"><table class="bang"><thead><tr><th>Văn bản</th><th>Trong app</th><th>Công khai</th><th>Tài liệu tuyên truyền</th></tr></thead><tbody>' + k.ds.map(function (v) {
        var o = function (ten, gt, nhan) { return '<td><input type="checkbox" data-qv="' + esc(v.ma) + '" data-tr="' + ten + '"' + (gt ? ' checked' : '') + ' aria-label="' + nhan + ' ' + esc(v.soKyHieu) + '"></td>'; };
        return '<tr><td><b>' + esc(v.soKyHieu) + '</b> · ' + esc(v.ngay) + ' · ' + esc(v.loai) + '<div>' + esc(v.trichYeu) + '</div>'
          + '<div class="goiY">' + (lien(v.link) ? '<a href="' + lien(v.link) + '" target="_blank" rel="noopener">Tệp đã gắn</a> · ' : '') + '<a href="#" data-qvt="' + esc(v.ma) + '">' + (v.link ? 'Sửa tệp' : 'Gắn tệp') + '</a></div></td>'
          + o('trongApp', v.trongApp, 'Hiện trong app') + o('congKhai', v.congKhai, 'Công khai') + o('taiLieu', v.taiLieu, 'Tài liệu tuyên truyền') + '</tr>';
      }).join('') + '</tbody></table></div>';
    [].forEach.call(el.querySelectorAll('[data-qv]'), function (x) {
      x.onchange = function () {
        var a = { ma: x.dataset.qv }; a[x.dataset.tr] = x.checked; x.disabled = true;
        var tt = $('ttCN'); tt.textContent = 'Đang lưu...'; tt.className = 'luuCN';
        goi('luuVanBanDi', a).then(function (r) {
          tt.textContent = r.lan; tt.className = 'luuCN ok'; S.tvD = {};
          var hang = x.closest('tr'); ['trongApp', 'congKhai', 'taiLieu'].forEach(function (f) { var y = hang.querySelector('[data-tr=' + f + ']'); if (y) y.checked = !!r[f]; });
        }).catch(function (er) { tt.textContent = 'Chưa lưu được: ' + er.message; tt.className = 'luuCN bad'; x.checked = !x.checked; }).then(function () { x.disabled = false; });
      };
    });
    [].forEach.call(el.querySelectorAll('[data-qvt]'), function (x) {
      x.onclick = function (e) {
        e.preventDefault(); var v = k.ds.filter(function (y) { return y.ma === x.dataset.qvt; })[0];
        moThe('Tệp văn bản ' + v.soKyHieu, '<form id="fViec"><p class="goiY">' + esc(v.trichYeu) + '</p><label for="qvLink">Đường dẫn tệp (Google Drive, Cổng TTĐT...)</label><input id="qvLink" inputmode="url" placeholder="https://" value="' + esc(v.link || '') + '">'
          + '<p class="goiY">Người xem mở được tệp khi đường dẫn cho phép họ xem. Để trống rồi lưu là bỏ tệp.</p><p class="loi" id="loiViec"></p><button class="nut rong" type="submit">Lưu đường dẫn</button></form>');
        guiThe('luuVanBanDi', function () { return { ma: v.ma, link: $('qvLink').value.trim() }; }, function () { S.tvD = {}; var t = $('qvTim'); if (t) t.oninput(); });
      };
    });
  }

  /* ---------------- Tài khoản ---------------- */
  function veTaiKhoan(d, qt) {
    var u = d.user;
    return '<h2>Tài khoản</h2><div class="the1"><span class="t">' + esc(u.hoTen) + '</span><span class="m">Tên đăng nhập: ' + esc(u.tenDN) + ' · ' + esc(u.tenVaiTro) + '</span></div>'
      + '<div class="loc"><button type="button" id="nutDoiMK">Đổi mật khẩu</button><button type="button" id="nutTaiLai">Tải lại số liệu</button><button type="button" id="nutCaiApp">Cài app</button><button type="button" id="nutDX">Đăng xuất</button></div>'
      + (d.dv && coTB() ? '<div class="loc"><button type="button" id="nutTB">' + (Notification.permission === 'granted' ? 'Thông báo đã bật' : 'Bật thông báo khi Ban gửi văn bản mới') + '</button></div>' : '')
      + (qt ? '<h2>Quản trị tài khoản</h2><div id="qtTK"><button type="button" class="nut phu" id="nutDsTK">Xem danh sách tài khoản</button></div>' : '')
      + '<p class="goiY">Mật khẩu không lưu trên máy. App giữ đăng nhập 30 ngày trên máy này; dùng máy chung thì bấm Đăng xuất khi xong.</p>'
      + ganTaiKhoanSau();
  }
  function ganTaiKhoanSau() {
    setTimeout(function () {
      var a = $('nutDoiMK'); if (a) a.onclick = function () { manDoiMK(false); };
      var b = $('nutTaiLai'); if (b) b.onclick = function () { taiTrangChu().then(function () { bao('Đã tải lại.'); }); };
      var c = $('nutCaiApp'); if (c) c.onclick = moCaiApp;
      var tb = $('nutTB'); if (tb) tb.onclick = batThongBao;
      var x = $('nutDX'); if (x) x.onclick = function () { goi('dangXuat').catch(function () {}).then(dangXuatMay); };
    }, 0);
    return '';
  }
  function ganQuanTri() {
    var n = $('nutDsTK'); if (!n) return;
    n.onclick = function () {
      goi('dsTaiKhoan').then(function (ds) {
        $('qtTK').innerHTML = '<input id="timTK" placeholder="Tìm tên đăng nhập, đơn vị"><div class="cuon"><table class="bang" id="bangTK"></table></div>';
        var ve2 = function () {
          var q = $('timTK').value.toLowerCase();
          $('bangTK').innerHTML = '<thead><tr><th>Tài khoản</th><th>Vai trò</th><th>Lần cuối</th><th></th></tr></thead><tbody>' + ds.filter(function (t) { return !q || (t.tenDN + ' ' + t.hoTen).toLowerCase().indexOf(q) >= 0; }).map(function (t) {
            return '<tr><td>' + esc(t.tenDN) + '<div class="goiY">' + esc(t.hoTen) + '</div></td><td>' + esc(t.vaiTro) + '</td><td>' + esc(t.lanCuoi || 'Chưa') + '</td><td><button type="button" class="nut phu" data-dl="' + esc(t.tenDN) + '">Đặt lại mật khẩu</button></td></tr>';
          }).join('') + '</tbody>';
          [].forEach.call(document.querySelectorAll('[data-dl]'), function (b) {
            b.onclick = function () {
              b.disabled = true;
              goi('datLaiMatKhau', { tenDN: b.dataset.dl }).then(function (k) {
                moThe('Mật khẩu tạm của ' + k.tenDN, '<p>Mật khẩu tạm: <b>' + esc(k.matKhauTam) + '</b></p><p class="goiY">Báo trực tiếp cho người dùng; họ phải đổi mật khẩu ở lần đăng nhập sau. Mật khẩu này không hiện lại.</p>');
              }).catch(function (e) { bao(e.message); b.disabled = false; });
            };
          });
        };
        $('timTK').oninput = ve2; ve2();
      }).catch(function (e) { bao(e.message); });
    };
  }

  /* ---------------- Thẻ trượt từ dưới lên ---------------- */
  function moThe(tieuDe, html, coDong) {
    $('theTieuDe').textContent = tieuDe; $('theThan').innerHTML = html;
    $('the').hidden = false; $('nen').hidden = false;
    var d = $('the').querySelector('.dong'); d.hidden = coDong === false;
    $('theThan').scrollTop = 0;
  }
  function dongThe() { $('the').hidden = true; $('nen').hidden = true; if (location.hash.indexOf('#viec=') === 0) history.replaceState(null, '', location.pathname); }
  $('the').querySelector('.dong').onclick = dongThe;
  $('nen').onclick = function () { if (!$('the').querySelector('.dong').hidden) dongThe(); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('the').hidden && !$('the').querySelector('.dong').hidden) dongThe(); });

  /* Liên kết thẳng: #viec=PHANHE:MA (Ban gửi đường dẫn, đơn vị bấm là mở đúng việc). */
  function moLienKet() {
    var m = location.hash.match(/^#viec=([A-Z]+):(.+)$/);
    if (!m || !S.du || !S.du.dv) return;
    var ma = decodeURIComponent(m[2]), v = S.du.dv.viec.concat(S.du.dv.xong).filter(function (x) { return x.phanHe === m[1] && String(x.ma) === ma; })[0];
    if (v) moViec(v);
  }
  window.addEventListener('hashchange', moLienKet);

  /* ---------------- Cài app ---------------- */
  var hoan = null, daCai = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); hoan = e; });
  window.addEventListener('appinstalled', function () { $('nutCai').hidden = true; try { localStorage.setItem(K_AN_NUT, '1'); } catch (e) {} });
  function loaiMay() { var u = navigator.userAgent || ''; if (/iPhone|iPad|iPod/i.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1)) return 'ios'; if (/Android/i.test(u)) return 'android'; return 'pc'; }
  var BUOC = {
    android: ['Mở trang này bằng Chrome.', 'Bấm dấu ba chấm của Chrome (góc trên bên phải).', 'Chọn <b>Cài đặt ứng dụng</b> (có máy ghi <b>Thêm vào màn hình chính</b>), rồi bấm <b>Cài đặt</b>.'],
    ios: ['Mở trang này bằng Safari.', 'Bấm nút <b>Chia sẻ</b> (ô vuông có mũi tên lên). iOS 26 trở lên: bấm dấu ba chấm cạnh thanh địa chỉ rồi chọn Chia sẻ.', 'Chọn <b>Thêm vào MH chính</b>, rồi bấm <b>Thêm</b>.'],
    pc: ['Mở trang này bằng Chrome hoặc Edge.', 'Bấm biểu tượng màn hình có mũi tên xuống ở cuối thanh địa chỉ.', 'Bấm <b>Cài đặt</b>. App có biểu tượng trên màn hình máy tính.']
  };
  function moCaiApp() {
    var k = loaiMay(), url = location.origin + location.pathname;
    var qr = '';
    try { var q = qrcode(0, 'M'); q.addData(url); q.make(); qr = '<div class="qr"><img alt="Mã QR mở app" src="' + q.createDataURL(5, 2) + '"></div><p class="goiY" style="text-align:center">Quét mã bằng điện thoại để mở app</p>'; } catch (e) {}
    var tabs2 = '<div class="loc">' + [['android', 'Android'], ['ios', 'iPhone, iPad'], ['pc', 'Máy tính']].map(function (x) { return '<button type="button" data-may="' + x[0] + '" aria-pressed="' + (x[0] === k) + '">' + x[1] + '</button>'; }).join('') + '</div>';
    moThe('Cài app Tuyên giáo số Cao Bằng', '<p class="goiY">Cài thẳng từ trang web, không qua CH Play, App Store. App tự cập nhật bản mới khi mở.</p>'
      + (hoan ? '<button type="button" class="nut rong" id="caiNgay">Cài đặt ngay</button>' : '') + tabs2 + '<ol class="buoc" id="buocCai"></ol>' + (k === 'pc' ? qr : '')
      + '<div class="loc"><button type="button" id="anNut">Ẩn nút Cài app</button></div>');
    var veBuoc = function (m) { $('buocCai').innerHTML = BUOC[m].map(function (s) { return '<li>' + s + '</li>'; }).join(''); };
    veBuoc(k);
    [].forEach.call(document.querySelectorAll('[data-may]'), function (b) { b.onclick = function () { [].forEach.call(document.querySelectorAll('[data-may]'), function (x) { x.setAttribute('aria-pressed', x === b); }); veBuoc(b.dataset.may); }; });
    var cn = $('caiNgay'); if (cn) cn.onclick = function () { hoan.prompt(); hoan.userChoice.then(function () { hoan = null; dongThe(); }); };
    $('anNut').onclick = function () { try { localStorage.setItem(K_AN_NUT, '1'); } catch (e) {} $('nutCai').hidden = true; dongThe(); };
  }
  $('nutCai').onclick = moCaiApp;
  var an = false; try { an = localStorage.getItem(K_AN_NUT) === '1'; } catch (e) {}
  if (!daCai && !an) $('nutCai').hidden = false;
  if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });

  /* ---------------- Dữ liệu xem thử (khi chưa cấu hình máy chủ) ---------------- */
  var XT = {
    goi: function (fn, a) {
      var u = { dv: { tenDN: 'phuongthucphan', hoTen: 'Phường Thục Phán', vaiTro: 'DANG_BO', tenVaiTro: 'Đảng bộ trực thuộc' },
        ban: { tenDN: 'ninhvn', hoTen: 'Vương Ngọc Ninh', vaiTro: 'QUAN_TRI', tenVaiTro: 'Quản trị' }, tt: { tenDN: 'thuongtruc', hoTen: 'Thường trực Tỉnh uỷ', vaiTro: 'THUONG_TRUC', tenVaiTro: 'Thường trực Tỉnh uỷ' } };
      if (fn === 'dangNhap') { var k = String(a.tenDN || '').replace('xt-', ''); if (!u[k]) throw new Error('Chế độ xem thử: bấm một trong ba nút Xem thử.'); return { t: 'xt-' + k, user: u[k] }; }
      var vai = String(S.phien && S.phien.t || '').replace('xt-', ''), luc = new Date().toLocaleString('vi-VN');
      if (fn === 'trangChu') {
        var out = { user: u[vai], luc: luc, ver: CF.PHIEN_BAN, banDoUrl: '' };
        if (vai === 'dv') out.dv = { donVi: { ma: 'DV0004', ten: 'Phường Thục Phán' }, huongDan: [{ id: 'T1', tieuDe: 'Hướng dẫn tuyên truyền kỷ niệm 97 năm Ngày thành lập Đảng (minh hoạ)', soKyHieu: '…-HD/BTGTU', ngayBH: '', noiDung: '' }],
          viec: [{ phanHe: 'LICH', tenPhanHe: 'Lịch kỷ niệm', ma: 'SK1', nam: 2027, tieuDe: 'Báo cáo kết quả tuyên truyền kỷ niệm 86 năm Ngày Bác Hồ về nước lãnh đạo cách mạng (28/01/2027)', moTa: 'Minh hoạ', han: '02/02/2027', trangThai: 'Chưa nộp', mau: 'warn', mau_nhap: 'LICH', vanBan: [] },
            { phanHe: 'HOC', tenPhanHe: 'Học tập, quán triệt', ma: 'D1', tieuDe: 'Kết quả học tập, quán triệt nghị quyết (đợt minh hoạ)', moTa: 'Minh hoạ', han: '15/02/2027', trangThai: 'Chưa nộp', mau: 'warn', mau_nhap: 'HOC', cachTinh: 'tr+cs', suaDuoc: true,
              truong: [['trHN', 'Trực tiếp cấp đảng uỷ - số hội nghị'], ['trNguoi', 'Trực tiếp cấp đảng uỷ - số người'], ['csHN', 'Cấp cơ sở - số hội nghị'], ['csNguoi', 'Cấp cơ sở - số người'], ['tongSoDV', 'Tổng số cán bộ, đảng viên']], vanBan: [] },
            { phanHe: 'TB', tenPhanHe: 'Hướng dẫn của Ban', ma: 'T1', tieuDe: 'Hướng dẫn tuyên truyền kỷ niệm 97 năm Ngày thành lập Đảng (minh hoạ)', moTa: '', trangThai: 'Chưa xác nhận', mau: 'warn', mau_nhap: 'TB' }], xong: [] };
        else if (vai === 'ban') out.ban = { soDonVi: 62, muc: [{ phanHe: 'LICH', tenPhanHe: 'Lịch kỷ niệm', ma: 'SK1', tieuDe: 'Kỷ niệm 86 năm Ngày Bác Hồ về nước (28/01/2027)', han: '02/02/2027', da: 41, tong: 62 },
          { phanHe: 'HOC', tenPhanHe: 'Học tập, quán triệt', ma: 'D1', tieuDe: 'Học tập, quán triệt (đợt minh hoạ)', han: '15/02/2027', da: 30, tong: 62, tyLe: 93.1 }],
          nv: { dem: { cham: 2, sap: 5 }, canXuLy: [] }, viecCuaToi: [], nqMoc: [], ungDung: { linhVuc: [], ds: [] }, chot: [], quyen: { taoTB: true, quanTri: false, quanLyND: true }, dsDonVi: [], vanBanNQ: [] };
        else out.tt = { chot: [] };
        return out;
      }
      if (fn === 'chiTiet') return { tieuDe: 'Minh hoạ', cot: ['Nộp lúc'], dong: [{ ten: 'Phường Thục Phán', xong: true, o: [luc] }, { ten: 'Xã Sơn Lộ', xong: false, o: [''] }], tom: '1/2 đơn vị (minh hoạ).' };
      if (fn === 'dangXuat') return true;
      if (fn === 'congKhai') return { luc: luc, tin: [{ id: 'x1', nguon: 'Tuyên giáo Cao Bằng', chuyenMuc: 'Tin trong tỉnh', nhom: 'Tin tức', tieuDe: 'Tin minh hoạ (chế độ xem thử)', link: 'https://tuyengiaocaobang.vn/', anh: '', ngay: '' }], lich: [], vanBan: [], taiLieu: [], soLieu: [], cuocThi: [], khaoSat: [], phanAnh: [], ketQuaKS: [] };
      if (fn === 'traCuu') return { lich: [], hoc: [], nq: [], vanBan: [], taiLieu: [], huongDan: [] };
      if (fn === 'tienIch') return { ungDung: [], cuocThi: [], khaoSat: [], baoCaoVien: [], tinhHinh: [], phanAnh: [], banDoUrl: '' };
      if (fn === 'quanLy') return { tin: [], nguonTin: [], taiLieu: [], vanBan: [], cuocThi: [], khaoSat: [], congKhai: [], phanAnh: [], baoCaoVien: [], tinhHinh: { ky: '', dong: [] }, loaiTaiLieu: ['Khác'], trangThaiPA: ['Chờ duyệt'], quyenQL: false };
      if (fn === 'thongBaoMoi') return [];
      if (fn === 'caiDatCN') return { ds: [['cong.tin', 'Chung (mọi màn hình)', 'Tin tức']], tat: [], layTinBat: true, lichChiDaDuyet: false, nguon: [] };
      if (fn === 'lichKN' || fn === 'lichKNdn') return { tu: a.tu, den: a.den, ds: [{ id: 'SK1', nam: +a.tu, ten: 'Kỷ niệm 86 năm Ngày Bác Hồ về nước trực tiếp lãnh đạo cách mạng Việt Nam (28/01/1941 - 28/01/' + a.tu + ')', ngay: '28/01/' + a.tu, thang: 1, nhom: 'Ngày lễ lớn (minh hoạ)', tron: '', vanBan: [] }] };
      if (fn === 'thuVien' || fn === 'thuVienCK') return { vanBan: [{ soKyHieu: '…-HD/BTGTU', ngay: '', loai: 'Hướng dẫn', trichYeu: 'Văn bản minh hoạ', link: '' }], taiLieu: [], banTin: [] };
      if (fn === 'khoTuLieu') return { ds: [{ ten: 'Tài liệu minh hoạ', danhMuc: 'Minh hoạ', loai: '', link: '' }], url: '' };
      if (fn === 'dsVanBanDi') return { tong: 0, dem: {}, ds: [] };
      if (fn === 'hoiNghi' || fn === 'hoiNghiCK' || fn === 'dsHoiNghiQT') return { nhom: ['Hội nghị báo cáo viên'], ds: [{ id: 'HN1', nhom: 'Hội nghị báo cáo viên', ten: 'Hội nghị minh hoạ', ngay: '', tep: [], linkGoc: '' }] };
      if (fn === 'soLieu' || fn === 'soLieuCK') return { luc: luc, soDonVi: 62, hoc: [], kyNiem: [], cuocThi: [], taiLieu: [['Văn bản của Ban', 1]], khaoSat: [], loi: [] };
      if (fn === 'dsCuocThiQT') return { trangThai: ['Sắp mở', 'Mở', 'Đã kết thúc', 'Đóng'], ds: [] };
      if (fn === 'luuHoiNghi' || fn === 'luuCuocThi') throw new Error('Chế độ xem thử không lưu.');
      throw new Error('Chế độ xem thử không gửi dữ liệu.');
    }
  };

  /* ---------------- Khởi động ---------------- */
  $('nutDN').onclick = function () { manDangNhap(); };
  if (S.phien) taiTrangChu(); else manCongKhai();
})();
