// ── Thay hàm ghiSuKien cũ bằng hàm này
function ghiSuKien(d) {
  const ma = chuanMa(d.ma), k = SK[d.kieu];
  if (!k || !/^1[0-2][A-Z0-9]*-\d{2}$/.test(ma)) return ContentService.createTextOutput("sai ma");
  if ((h32(BIMAT + "|sk|" + [ma, d.kieu, d.so, d.t].join("|")) % 1679616).toString(36) !== String(d.ck)) return ContentService.createTextOutput("sai khoa");
  const cache = CacheService.getScriptCache(), khoa = "sk|" + ma + "|" + d.kieu + "|" + d.t;
  if (cache.get(khoa)) return ContentService.createTextOutput("trung");   // app gửi lại một lượt Sheet đã ghi
  const v = (Array.isArray(d.v) ? d.v : []).slice(0, k[1].length - 4).map(function (x) { return sach(typeof x === "string" ? x.slice(0, 1500) : x); });
  const sh = trang(SpreadsheetApp.getActiveSpreadsheet(), k[0], k[1]), dong = [gioVN(), ma, lopCua(ma), +d.so].concat(v);
  let thay = 0;   // đã có dòng gửi bù (tạm) của đúng lượt Cổng / phản tư này → thay bằng dòng thật
  if (d.kieu === "cong") {
    const c = chiMucCong_(sh)[ma + "|" + (+d.so) + "|" + (+v[1])];
    if (c) { if (String(sh.getRange(c, 10).getValue()) !== BU_CAU) { cache.put(khoa, "1", 21600); return ContentService.createTextOutput("trung"); } thay = c; }
  }
  if (d.kieu === "pt") { const c = chiMucPT_(sh)[ma + "|" + (+d.so)]; if (c && c.trong) thay = c.dong; }
  if (thay) sh.getRange(thay, 1, 1, dong.length).setValues([dong]); else ghiDau(sh, dong);
  cache.put(khoa, "1", 21600);
  return ContentService.createTextOutput("ok");
}

// ═════ GỬI BÙ CỔNG, PHẢN TƯ (12/2026) ═════
// Bản trước: app gửi kết quả Cổng, phản tư đúng 1 lần, không chờ Sheet trả lời → khi cả lớp nộp cùng lúc
// Sheet bận quá 20 giây là lượt đó rơi mất. Từ bản này:
//  • Sheet bận thì trả "ban", app tự gửi lại; gửi trùng thì Sheet trả "trung", không ghi 2 lần.
//  • App gửi bù từng bài đang lưu trên máy em (loai "bu"); Sheet chỉ thêm lượt Cổng, phản tư còn thiếu.
//  • Menu "📥 Gửi bù Cổng, phản tư từ Tiến độ": cô tự bù ngay cho cả lớp từ dữ liệu Tiến độ (không cần chờ em mở app).
//  • Trang Theo dõi của cô tính màu theo Tiến độ (đầy đủ), không chỉ theo trang Cổng.
const BU_CAU = "(gửi bù: không rõ câu sai, giờ ghi là lúc gửi bù)";
const BU_PT_TRONG = "(gửi bù từ Tiến độ: chưa có nội dung, chờ máy em gửi)";
function out_(t) { return ContentService.createTextOutput(t); }
function laMa_(ma) { return /^1[0-2][A-Z0-9]*-\d{2}$/.test(ma); }
// thêm nhiều dòng lên đầu trang (dưới tiêu đề) trong 1 lần ghi
function ghiDauNhieu_(sh, dongs) {
  if (!dongs.length) return;
  const w = Math.max.apply(null, dongs.map(function (d) { return d.length; }));
  dongs = dongs.map(function (d) { while (d.length < w) d.push(""); return d.map(sach); });
  if (sh.getLastRow() < 2) sh.getRange(2, 1, dongs.length, w).setValues(dongs);
  else { sh.insertRowsBefore(2, dongs.length); sh.getRange(2, 1, dongs.length, w).setValues(dongs); }
}
// các lượt Cổng còn thiếu của 1 em, 1 bài → mảng dòng (chưa ghi). daCo: {"MA|bài|lượt": số dòng}
function dongBuCong_(ma, so, ten, luot, lich, daCo, luc) {
  const rs = [], dau = Math.max(1, luot - lich.length + 1);
  let cao = 0;
  lich.forEach(function (diem, i) {
    const l = dau + i; diem = +diem || 0; cao = Math.max(cao, diem);
    if (daCo[ma + "|" + so + "|" + l] != null) return;
    daCo[ma + "|" + so + "|" + l] = -1;
    rs.push([luc, ma, lopCua(ma), so, ten, l, diem, cao, Math.max(0, 10 - diem), BU_CAU, "", ""]);
  });
  return rs;
}
function dongPT_(ma, so, ten, cao, dau, p, luc) {
  p = p || [];
  return [luc, ma, lopCua(ma), so, ten, +cao || 0, dau === "" || dau == null ? "" : +dau, (+cao || 0) >= 7 ? "Có" : "Chưa", +p[0] || 0,
    String(p[1] || "") || BU_PT_TRONG, String(p[2] || ""), String(p[3] || ""), String(p[4] || ""), String(p[5] || ""), String(p[6] || ""), String(p[7] || "")];
}
function chiMucCong_(sh) { const m = {}; bang(sh).forEach(function (r, i) { m[chuanMa(r[1]) + "|" + (+r[3]) + "|" + (+r[5])] = i + 2; }); return m; }
function chiMucPT_(sh) { const m = {}; bang(sh).forEach(function (r, i) { m[chuanMa(r[1]) + "|" + (+r[3])] = { dong: i + 2, trong: String(r[9]) === BU_PT_TRONG }; }); return m; }
// app gửi bù 1 bài
function ghiBu(d) {
  const ma = chuanMa(d.ma), so = +d.so;
  if (!laMa_(ma) || !(so > 0)) return out_("sai ma");
  if ((h32(BIMAT + "|bu|" + [ma, d.so, d.t].join("|")) % 1679616).toString(36) !== String(d.ck)) return out_("sai khoa");
  const ss = SpreadsheetApp.getActiveSpreadsheet(), luc = gioVN(), ten = String(d.ten || "").slice(0, 200);
  let n = 0;
  const shC = trang(ss, "Cổng", COT_CONG);
  const rc = dongBuCong_(ma, so, ten, +d.luot || 0, Array.isArray(d.lich) ? d.lich.slice(-60) : [], chiMucCong_(shC), luc);
  ghiDauNhieu_(shC, rc); n += rc.length;
  if (Array.isArray(d.pt)) {
    const shP = trang(ss, "Phản tư", COT_PT), co = chiMucPT_(shP)[ma + "|" + so];
    const p = d.pt.map(function (x) { return typeof x === "string" ? x.slice(0, 1500) : x; }), dong = dongPT_(ma, so, ten, d.cao, d.dau, p, luc);
    if (!co) { ghiDauNhieu_(shP, [dong]); n++; }
    else if (co.trong && String(p[1] || "")) { shP.getRange(co.dong, 1, 1, dong.length).setValues([dong.map(sach)]); n++; }   // thay dòng tạm bằng nội dung thật
  }
  return out_(n ? "ok" : "trung");
}
// menu: bù cho cả lớp từ dữ liệu Tiến độ (lượt Cổng theo lịch sử điểm; phản tư chỉ có mức tự tin, nội dung chờ máy em gửi)
function buTuTienDo() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) { SpreadsheetApp.getUi().alert("Sheet đang bận (học sinh đang gửi bài). Cô thử lại sau ít phút."); return; }
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet(), luc = gioVN();
    const shC = trang(ss, "Cổng", COT_CONG), shP = trang(ss, "Phản tư", COT_PT);
    const daCo = chiMucCong_(shC), ptCo = chiMucPT_(shP), tenBai = {};
    bang(shC).forEach(function (r) { if (r[4]) tenBai[+r[3]] = String(r[4]); });
    bang(shP).forEach(function (r) { if (r[4]) tenBai[+r[3]] = String(r[4]); });
    const rc = [], rp = [];
    bang(ss.getSheetByName("Tiến độ")).forEach(function (r) {
      const ma = chuanMa(r[0]); if (!laMa_(ma)) return;
      let u; try { u = JSON.parse(String(r[10] || "") || "{}"); } catch (e) { return; }
      const C = u.cong || {};
      Object.keys(C).forEach(function (k) {
        const c = C[k], so = +k; if (!(so > 0)) return;
        if (c.luot > 0) Array.prototype.push.apply(rc, dongBuCong_(ma, so, tenBai[so] || "", +c.luot || 0, Array.isArray(c.lich) ? c.lich : [], daCo, luc));
        if (c.pt && !ptCo[ma + "|" + so]) { ptCo[ma + "|" + so] = { dong: 0, trong: true }; rp.push(dongPT_(ma, so, tenBai[so] || "", c.cao, c.dau, [c.pt.tt || 0], luc)); }
      });
    });
    ghiDauNhieu_(shC, rc); ghiDauNhieu_(shP, rp);
    SpreadsheetApp.getUi().alert("Đã gửi bù " + rc.length + " lượt Cổng và " + rp.length + " phản tư (chỉ có mức tự tin; nội dung sẽ tự điền khi máy em mở app bản mới).");
  } finally { lock.releaseLock(); }
}
// đọc tem, điểm Cổng từng bài của 1 em từ cột "Dữ liệu app" ở Tiến độ: { bài: [cao nhất, có tem, có phản tư] }
function congTuTienDo_(o) {
  const cg = {};
  try { const C = (JSON.parse(String(o || "") || "{}").cong) || {}; Object.keys(C).forEach(function (k) { const c = C[k]; cg[k] = [+c.cao || 0, c.tem ? 1 : 0, c.pt ? 1 : 0]; }); } catch (e) {}
  return cg;
}

// ── 14/12/2026 (Phiên bản 18): siết chặn điểm giảm ──
// Trong doPost, chỗ "chống mất điểm", thay điều kiện chặn bằng chanDiemGiam_(cu, d, diemCu, diemMoi):
// điểm mới thấp hơn chỉ được ghi khi phần giảm khớp với điểm bị trừ (cô trừ, trễ Gói đặc biệt, trừ Thực hành), lệch tối đa 20 ⭐.
function chanDiemGiam_(cu, d, diemCu, diemMoi) {
  const tru = function (s) { try { const x = (JSON.parse(String(s || "")).xp) || {}; return (+x.tru || 0) + (+x.dbTru || 0) + (+x.thTru || 0); } catch (e) { return null; } };
  const a = tru(cu[10]), b = tru(d.u);
  if (a === null || b === null) return diemMoi < diemCu / 2 && diemCu - diemMoi > 40;   // không đọc được dữ liệu app: giữ luật cũ
  return diemCu - diemMoi > Math.max(0, a - b) + 20;
}

// ── 14/12/2026 (chờ triển khai): docBuoi trả thêm "ngoai" = {mã HS: [cao, tem, pt]} của bài đó theo Tiến độ ──
// Trong docBuoi, vòng Tiến độ:
//   const ngoai = {};
//   bang(ss.getSheetByName("Tiến độ")).forEach(function (r) { const m = chuanMa(r[0]); if (lopCua(m) !== lop) return; if (trong(mocTB(r[9]))) o(m).vao = 1; const x = congTuTienDo_(r[10])[bai]; if (x) ngoai[m] = [+x[0] || 0, x[1] ? 1 : 0, x[2] ? 1 : 0]; });
// và thêm ngoai: ngoai vào kết quả trả về.
