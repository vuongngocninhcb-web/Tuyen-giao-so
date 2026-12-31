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
  function luuPhien(p) { if (!S.phien || !p || S.phien.t !== p.t) S.tab = ''; S.phien = p; try { localStorage.setItem(K_PHIEN, JSON.stringify(p)); } catch (e) {} }
  function dangXuatMay() { try { localStorage.removeItem(K_PHIEN); } catch (e) {} S.phien = null; S.du = null; S.tab = ''; manDangNhap(); }

  /* ---------------- Đăng nhập ---------------- */
  function manDangNhap(loi) {
    $('thanhDuoi').hidden = true; $('phuDe').textContent = 'Ban Tuyên giáo Tỉnh uỷ Cao Bằng';
    var h = '<form class="dn" id="fDN" autocomplete="on"><h1>Đăng nhập</h1><p class="goiY">Tài khoản do Văn phòng Ban Tuyên giáo Tỉnh uỷ cấp cho từng đảng bộ, cán bộ của Ban.</p>'
      + '<label for="tenDN">Tên đăng nhập</label><input id="tenDN" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required>'
      + '<label for="matKhau">Mật khẩu</label><input id="matKhau" name="password" type="password" autocomplete="current-password" required>'
      + '<p class="loi" id="loiDN">' + esc(loi || '') + '</p><button class="nut rong" type="submit">Đăng nhập</button>'
      + (XEM_THU ? '<h2>Xem thử (dữ liệu minh hoạ)</h2><div class="loc"><button type="button" data-xt="dv">Đảng bộ</button><button type="button" data-xt="ban">Ban Tuyên giáo</button><button type="button" data-xt="tt">Thường trực Tỉnh uỷ</button></div>' : '')
      + '<p class="chan">Quên mật khẩu: liên hệ Văn phòng Ban để được đặt lại.</p></form>';
    $('noiDung').innerHTML = h;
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
    var u = S.phien.user || {};
    $('phuDe').textContent = u.hoTen || '';
    var sao = null; try { sao = JSON.parse(localStorage.getItem(K_SAO + u.tenDN) || 'null'); } catch (e) {}
    if (sao && !S.du) { S.du = sao; ve(); }
    else if (!S.du) $('noiDung').innerHTML = '<div class="cho">Đang tải số liệu...</div>';
    return goi('trangChu').then(function (d) {
      S.du = d; $('mang').hidden = true;
      try { localStorage.setItem(K_SAO + u.tenDN, JSON.stringify(d)); } catch (e) {}
      ve(); moLienKet();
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
  }
  function ve() {
    var d = S.du; if (!d) return;
    if (d.dv) return veDangBo(d);
    if (d.tt) return veThuongTruc(d);
    return veBan(d);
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
    tabs([['viec', 'Việc cần làm', dv.viec.length || ''], ['hd', 'Hướng dẫn'], ['xong', 'Đã nộp'], ['tk', 'Tài khoản']]);
    var h = '';
    if (S.tab === 'viec') {
      h += '<h2>Việc cần làm của ' + esc(dv.donVi.ten) + '</h2>';
      h += dv.viec.length ? dv.viec.map(function (v, i) { return theViec(v, i, 'viec'); }).join('') : '<div class="the1"><span class="t">Hiện không có việc cần nộp.</span><span class="m">Khi Ban gửi hướng dẫn, mở đợt học tập, quán triệt hoặc đến kỳ báo cáo kỷ niệm, việc sẽ hiện ở đây.</span></div>';
    } else if (S.tab === 'xong') {
      h += '<h2>Đã nộp, đã xác nhận</h2>' + (dv.xong.length ? dv.xong.map(function (v, i) { return theViec(v, i, 'xong'); }).join('') : '<p class="goiY">Chưa có.</p>');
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
    var ds = [['tq', 'Tổng quan'], ['nv', 'Nhiệm vụ', (b.viecCuaToi && b.viecCuaToi.length) || ''], ['ud', 'Ứng dụng']];
    if (taoTB) ds.push(['gui', 'Gửi đảng bộ']);
    ds.push(['tk', 'Tài khoản']);
    tabs(ds);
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
        var ds2 = ud.ds.filter(function (a) { return a.linhVuc === lv.ma; });
        if (!ds2.length) return;
        h += '<h2>' + esc(lv.ten) + '</h2><div class="ud">' + ds2.map(function (a) { return '<a href="' + lien(a.link) + '" target="_blank" rel="noopener"><b>' + esc(a.ten) + '</b><span>' + esc(a.moTa || '') + '</span></a>'; }).join('') + '</div>';
      });
      if (ud.loi) h += '<p class="loi">' + esc(ud.loi) + '</p>';
    } else if (S.tab === 'gui') {
      h += veGui(b);
    } else h += veTaiKhoan(d, qt);
    $('noiDung').innerHTML = h + chan(d);
    [].forEach.call(document.querySelectorAll('[data-muc]'), function (x) { x.onclick = function () { moMuc(b.muc[+x.dataset.muc]); }; });
    [].forEach.call(document.querySelectorAll('[data-nv]'), function (x) { x.onclick = function () { moNhiemVu(b.viecCuaToi[+x.dataset.nv]); }; });
    ganChot();
    if (S.tab === 'gui') ganGui(b);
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
    return '<table class="bang"><thead><tr><th>Đơn vị</th>' + (cot || []).map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>'
      + (ten || []).map(function (t, i) { return '<tr><td>' + esc(t) + '</td>' + (dong[i] || []).map(function (v) { return '<td>' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
  }
  function moMuc(m) {
    moThe(m.tieuDe, '<div class="cho">Đang tải danh sách đơn vị...</div>');
    goi('chiTiet', { phanHe: m.phanHe, ma: m.ma, nam: m.nam }).then(function (ct) {
      var loc = 'chua', veBang = function () {
        var dong = ct.dong.filter(function (x) { return loc === 'tat' || (loc === 'chua' ? !x.xong : x.xong); });
        return '<table class="bang"><thead><tr><th>Đơn vị</th>' + ct.cot.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>'
          + dong.map(function (x) { return '<tr><td>' + esc(x.ten) + (x.tomTat ? '<div class="goiY">' + esc(x.tomTat.slice(0, 300)) + '</div>' : '') + '</td>' + x.o.map(function (v) { return '<td>' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('')
          + '</tbody></table>' + (dong.length ? '' : '<p class="goiY">Không có đơn vị.</p>');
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
    tabs([['so', 'Số liệu'], ['tk', 'Tài khoản']]);
    var h = '';
    if (S.tab === 'so') {
      h += '<h2>Số liệu công tác tuyên giáo đã chốt</h2><p class="goiY">Ban Tuyên giáo Tỉnh uỷ chốt số liệu sau khi các đảng bộ nộp; bấm vào từng mục để xem theo đơn vị.</p>'
        + (d.tt.chot.length ? dsChot(d.tt.chot) : '<p class="goiY">Chưa có số liệu được chốt.</p>');
      if (d.banDoUrl) h += '<h2>Dư luận xã hội</h2><div class="ud"><a href="' + lien(d.banDoUrl) + '" target="_blank" rel="noopener"><b>Bản đồ số thông tin trên không gian mạng - dư luận xã hội</b><span>Mở bản đồ</span></a></div>';
    } else h += veTaiKhoan(d);
    $('noiDung').innerHTML = h + chan(d);
    ganChot();
  }

  /* ---------------- Tài khoản ---------------- */
  function veTaiKhoan(d, qt) {
    var u = d.user;
    return '<h2>Tài khoản</h2><div class="the1"><span class="t">' + esc(u.hoTen) + '</span><span class="m">Tên đăng nhập: ' + esc(u.tenDN) + ' · ' + esc(u.tenVaiTro) + '</span></div>'
      + '<div class="loc"><button type="button" id="nutDoiMK">Đổi mật khẩu</button><button type="button" id="nutTaiLai">Tải lại số liệu</button><button type="button" id="nutCaiApp">Cài app</button><button type="button" id="nutDX">Đăng xuất</button></div>'
      + (qt ? '<h2>Quản trị tài khoản</h2><div id="qtTK"><button type="button" class="nut phu" id="nutDsTK">Xem danh sách tài khoản</button></div>' : '')
      + '<p class="goiY">Mật khẩu không lưu trên máy. App giữ đăng nhập 30 ngày trên máy này; dùng máy chung thì bấm Đăng xuất khi xong.</p>'
      + ganTaiKhoanSau();
  }
  function ganTaiKhoanSau() {
    setTimeout(function () {
      var a = $('nutDoiMK'); if (a) a.onclick = function () { manDoiMK(false); };
      var b = $('nutTaiLai'); if (b) b.onclick = function () { taiTrangChu().then(function () { bao('Đã tải lại.'); }); };
      var c = $('nutCaiApp'); if (c) c.onclick = moCaiApp;
      var x = $('nutDX'); if (x) x.onclick = function () { goi('dangXuat').catch(function () {}).then(dangXuatMay); };
    }, 0);
    return '';
  }
  function ganQuanTri() {
    var n = $('nutDsTK'); if (!n) return;
    n.onclick = function () {
      goi('dsTaiKhoan').then(function (ds) {
        $('qtTK').innerHTML = '<input id="timTK" placeholder="Tìm tên đăng nhập, đơn vị"><table class="bang" id="bangTK"></table>';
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
          nv: { dem: { cham: 2, sap: 5 }, canXuLy: [] }, viecCuaToi: [], nqMoc: [], ungDung: { linhVuc: [], ds: [] }, chot: [], quyen: { taoTB: true, quanTri: false }, dsDonVi: [], vanBanNQ: [] };
        else out.tt = { chot: [] };
        return out;
      }
      if (fn === 'chiTiet') return { tieuDe: 'Minh hoạ', cot: ['Nộp lúc'], dong: [{ ten: 'Phường Thục Phán', xong: true, o: [luc] }, { ten: 'Xã Sơn Lộ', xong: false, o: [''] }], tom: '1/2 đơn vị (minh hoạ).' };
      if (fn === 'dangXuat') return true;
      throw new Error('Chế độ xem thử không gửi dữ liệu.');
    }
  };

  /* ---------------- Khởi động ---------------- */
  if (S.phien) taiTrangChu(); else manDangNhap();
})();
