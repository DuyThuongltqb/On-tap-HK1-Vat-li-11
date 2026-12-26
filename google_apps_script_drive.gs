/**
 * =====================================================================
 * GOOGLE APPS SCRIPT — THU BÀI & LƯU KẾT QUẢ VÀO GOOGLE DRIVE + SHEETS
 * Hỗ trợ: Đăng nhập bằng Số điện thoại • Chống thi lại (chỉ 1 lần/SĐT)
 *         Tự động tạo thư mục Google Drive + lưu file bài làm chi tiết
 * Tác giả cấu hình: Duy Thuong - THPT Le Thuy
 * =====================================================================
 *
 * HƯỚNG DẪN CÀI ĐẶT (CHỈ LÀM 1 LẦN DUY NHẤT — ~1 PHÚT):
 * 1. Truy cập https://script.google.com/ -> bấm "Dự án mới" (New project).
 * 2. Xóa toàn bộ mã mặc định, dán toàn bộ file này vào và bấm Lưu (Ctrl+S).
 * 3. Bấm "Triển khai" (Deploy) -> "Triển khai mới" (New deployment).
 * 4. Chọn loại: "Ứng dụng web" (Web app):
 *    - Mô tả: Thu bai thi Vat li THPT
 *    - Thực thi dưới tư cách (Execute as): Tôi (Me)
 *    - Người có quyền truy cập (Who has access): Bất kỳ ai (Anyone)
 * 5. Bấm "Triển khai" (Deploy) -> Cấp quyền truy cập Google Drive & Sheets.
 * 6. Sao chép URL Web App có dạng:
 *       https://script.google.com/macros/s/AKfycb.../exec
 * 7. Mở file index.html (hoặc file HTML độc lập), tìm dòng:
 *       driveWebhookUrl: ""
 *    dán URL vừa sao chép vào giữa hai dấu ngoặc kép rồi lưu / cập nhật GitHub.
 *
 * Từ đó trở đi:
 * - Mỗi thí sinh đăng nhập bằng Số điện thoại chỉ được làm bài ĐÚNG 1 LẦN
 *   trên mọi thiết bị (máy tính, điện thoại khác đều bị chặn nếu đã nộp).
 * - Khi nộp bài, hệ thống TỰ ĐỘNG lưu:
 *     + 1 dòng điểm tổng hợp vào Google Sheets nằm trong thư mục Google Drive của bạn
 *     + 1 file HTML bài làm chi tiết (gồm cả bài tự luận & nhật ký vi phạm) vào thư mục Google Drive của bạn.
 */

const ROOT_DRIVE_FOLDER_NAME = "KetQua_Thi_VatLi_THPT";
const SHEET_FILE_NAME = "BangDiem_TongHop_VatLi_THPT";

const HEADERS = [
  "Thời điểm nộp",
  "Mã đề",
  "Tên đề thi",
  "Họ và tên",
  "Lớp",
  "Số điện thoại",
  "Điểm TN (tự động)",
  "Điểm TL (GV chấm)",
  "Tổng điểm",
  "Điểm tối đa",
  "Số câu đúng",
  "Thời gian làm",
  "Vi phạm rời tab",
  "Trạng thái",
  "Link file bài làm (Google Drive)",
  "Tóm tắt bài tự luận"
];

function normalizePhone_(raw) {
  let s = String(raw || "").replace(/[^0-9+]/g, "");
  if (s.indexOf("+84") === 0) s = "0" + s.slice(3);
  else if (s.indexOf("84") === 0 && s.length === 11) s = "0" + s.slice(2);
  return s;
}

function getOrCreateFolder_(parent, name) {
  const it = parent ? parent.getFoldersByName(name) : DriveApp.getFoldersByName(name);
  if (it.hasNext()) return it.next();
  return parent ? parent.createFolder(name) : DriveApp.createFolder(name);
}

function getOrCreateSpreadsheet_(rootFolder) {
  const props = PropertiesService.getScriptProperties();
  const savedId = props.getProperty("SHEET_ID");
  if (savedId) {
    try {
      return SpreadsheetApp.openById(savedId);
    } catch (e) {}
  }
  const files = rootFolder.getFilesByName(SHEET_FILE_NAME);
  let ss;
  if (files.hasNext()) {
    ss = SpreadsheetApp.openById(files.next().getId());
  } else {
    ss = SpreadsheetApp.create(SHEET_FILE_NAME);
    const file = DriveApp.getFileById(ss.getId());
    rootFolder.addFile(file);
    try { DriveApp.getRootFolder().removeFile(file); } catch (e) {}
  }
  props.setProperty("SHEET_ID", ss.getId());
  return ss;
}

function getOrCreateExamSheet_(ss, examId) {
  const sheetName = String(examId || "KetQua").replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 40) || "KetQua";
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    const headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange
      .setBackground("#0f766e")
      .setFontColor("#ffffff")
      .setFontWeight("bold")
      .setHorizontalAlignment("center");
    sheet.setFrozenRows(1);
    sheet.setColumnWidths(1, 1, 150);
    sheet.setColumnWidths(2, 1, 130);
    sheet.setColumnWidths(3, 1, 240);
    sheet.setColumnWidths(4, 1, 180);
    sheet.setColumnWidths(5, 1, 80);
    sheet.setColumnWidths(6, 1, 125);
    sheet.setColumnWidths(7, 5, 105);
    sheet.setColumnWidths(12, 1, 105);
    sheet.setColumnWidths(13, 1, 110);
    sheet.setColumnWidths(14, 1, 165);
    sheet.setColumnWidths(15, 1, 260);
    sheet.setColumnWidths(16, 1, 320);
  }
  return sheet;
}

function findPhoneRow_(sheet, phone) {
  const target = normalizePhone_(phone);
  if (!target) return -1;
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;
  const values = sheet.getRange(2, 6, lastRow - 1, 1).getDisplayValues();
  for (let i = 0; i < values.length; i++) {
    if (normalizePhone_(values[i][0]) === target) {
      return i + 2;
    }
  }
  return -1;
}

function escapeHtml_(s) {
  return String(s || "").replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

function buildStudentReportHtml_(data, nowStr) {
  const details = Array.isArray(data.chiTiet) ? data.chiTiet : [];
  const rowsHtml = details.map(function (item, idx) {
    return (
      "<tr>" +
      "<td style='text-align:center;font-weight:bold'>" + (idx + 1) + "</td>" +
      "<td>" + escapeHtml_(item.phan || "") + "</td>" +
      "<td>" + escapeHtml_(item.loai || "") + "</td>" +
      "<td style='white-space:pre-wrap'>" + escapeHtml_(item.traLoi || "(Bỏ trống)") + "</td>" +
      "<td style='text-align:center'>" + escapeHtml_(item.diem !== undefined ? item.diem : "") + " / " + escapeHtml_(item.diemToiDa || "") + "</td>" +
      "</tr>"
    );
  }).join("");

  return (
    "<!doctype html><html lang='vi'><head><meta charset='utf-8'>" +
    "<title>Bài làm - " + escapeHtml_(data.hoTen) + " (" + escapeHtml_(data.sdt) + ")</title>" +
    "<style>body{font-family:Arial,sans-serif;max-width:920px;margin:24px auto;padding:0 16px;color:#0f172a}" +
    "h1{color:#0f766e;margin-bottom:4px}.meta{background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:14px;margin:14px 0;line-height:1.7}" +
    "table{width:100%;border-collapse:collapse;margin-top:14px;font-size:14px}th,td{border:1px solid #cbd5e1;padding:8px;vertical-align:top}" +
    "th{background:#0f766e;color:#fff}</style></head><body>" +
    "<h1>PHIẾU BÀI LÀM THÍ SINH</h1>" +
    "<div style='color:#475569;font-size:14px'>" + escapeHtml_(data.tenDe || "") + "</div>" +
    "<div class='meta'>" +
    "<b>Họ và tên:</b> " + escapeHtml_(data.hoTen || "") + "<br>" +
    "<b>Lớp:</b> " + escapeHtml_(data.lop || "—") + " &nbsp;|&nbsp; <b>Số điện thoại:</b> " + escapeHtml_(data.sdt || "") + "<br>" +
    "<b>Thời điểm nộp:</b> " + escapeHtml_(nowStr) + " &nbsp;|&nbsp; <b>Thời gian làm bài:</b> " + escapeHtml_(data.thoiGianLam || "") + "<br>" +
    "<b>Điểm trắc nghiệm (tự động):</b> " + escapeHtml_(data.diemTN) + " &nbsp;|&nbsp; <b>Điểm tự luận (GV chấm):</b> " + escapeHtml_(data.diemTL) + " &nbsp;|&nbsp; <b>Tổng điểm:</b> <b>" + escapeHtml_(data.diemTong) + "/" + escapeHtml_(data.diemToiDa) + "</b><br>" +
    "<b>Vi phạm rời màn hình:</b> " + escapeHtml_(data.viPham || 0) + " &nbsp;|&nbsp; <b>Trạng thái:</b> " + escapeHtml_(data.trangThai || "Đã nộp bài") +
    (data.nhatKyViPham ? "<br><b>Nhật ký vi phạm:</b> " + escapeHtml_(data.nhatKyViPham) : "") +
    "</div>" +
    "<table><thead><tr><th style='width:55px'>Câu</th><th style='width:95px'>Phần</th><th style='width:120px'>Loại</th><th>Bài làm của thí sinh</th><th style='width:90px'>Điểm</th></tr></thead>" +
    "<tbody>" + rowsHtml + "</tbody></table>" +
    "<p style='margin-top:20px;font-size:12px;color:#64748b'>Hệ thống thu bài tự động — Duy Thuong - THPT Le Thuy</p>" +
    "</body></html>"
  );
}

function jsonOut_(obj, callback) {
  const payload = JSON.stringify(obj);
  if (callback && /^[a-zA-Z0-9_$.]+$/.test(callback)) {
    return ContentService
      .createTextOutput(callback + "(" + payload + ");")
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService
    .createTextOutput(payload)
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  const params = (e && e.parameter) || {};
  const action = params.action || "ping";
  const cb = params.callback || "";

  if (action === "check") {
    const examId = params.examId || "default";
    const phone = normalizePhone_(params.phone || "");
    if (!phone) {
      return jsonOut_({ ok: false, error: "Thiếu số điện thoại" }, cb);
    }
    const rootFolder = getOrCreateFolder_(null, ROOT_DRIVE_FOLDER_NAME);
    const ss = getOrCreateSpreadsheet_(rootFolder);
    const sheet = getOrCreateExamSheet_(ss, examId);
    const rowIdx = findPhoneRow_(sheet, phone);
    if (rowIdx > 0) {
      const rowData = sheet.getRange(rowIdx, 1, 1, 14).getDisplayValues()[0];
      return jsonOut_({
        ok: true,
        alreadySubmitted: true,
        submittedAt: rowData[0] || "",
        hoTen: rowData[3] || "",
        trangThai: rowData[13] || "Đã nộp bài"
      }, cb);
    }
    return jsonOut_({ ok: true, alreadySubmitted: false }, cb);
  }

  return jsonOut_({
    ok: true,
    service: "VatLi THPT Google Drive + Sheets Collector",
    folder: ROOT_DRIVE_FOLDER_NAME,
    timestamp: new Date().toISOString()
  }, cb);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";
    const data = JSON.parse(raw);
    const phone = normalizePhone_(data.sdt || data.phone || "");
    const examId = data.examId || "default";
    const isAdminUpdate = data.action === "adminUpdate";

    const rootFolder = getOrCreateFolder_(null, ROOT_DRIVE_FOLDER_NAME);
    const examFolder = getOrCreateFolder_(rootFolder, String(examId).replace(/[^a-zA-Z0-9_-]/g, "_"));
    const ss = getOrCreateSpreadsheet_(rootFolder);
    const sheet = getOrCreateExamSheet_(ss, examId);

    const existingRow = findPhoneRow_(sheet, phone);
    if (existingRow > 0 && !isAdminUpdate) {
      return jsonOut_({
        ok: false,
        duplicate: true,
        message: "Số điện thoại này đã nộp bài trước đó."
      });
    }

    const nowFormatted = Utilities.formatDate(new Date(), "Asia/Ho_Chi_Minh", "dd/MM/yyyy HH:mm:ss");
    const stampFile = Utilities.formatDate(new Date(), "Asia/Ho_Chi_Minh", "yyyyMMdd_HHmmss");
    const safeName = String(data.hoTen || "ThiSinh").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_|_$/g, "");
    const fileName = (phone || "NoPhone") + "_" + (safeName || "ThiSinh") + "_" + stampFile + ".html";
    const reportHtml = buildStudentReportHtml_(data, nowFormatted);
    const createdFile = examFolder.createFile(fileName, reportHtml, MimeType.HTML);
    const fileUrl = createdFile.getUrl();

    const row = [
      data.thoiDiemNop || nowFormatted,
      examId,
      data.tenDe || "",
      data.hoTen || "",
      data.lop || "",
      "'" + phone,
      data.diemTN !== undefined ? data.diemTN : "",
      data.diemTL !== undefined ? data.diemTL : "",
      data.diemTong !== undefined ? data.diemTong : "",
      data.diemToiDa !== undefined ? data.diemToiDa : 10,
      data.soCauDung || "",
      data.thoiGianLam || "",
      data.viPham !== undefined ? data.viPham : 0,
      data.trangThai || "Đã nộp bài",
      fileUrl,
      data.tomTatTuLuan || ""
    ];

    let targetRow;
    if (existingRow > 0 && isAdminUpdate) {
      sheet.getRange(existingRow, 1, 1, row.length).setValues([row]);
      targetRow = existingRow;
    } else {
      sheet.appendRow(row);
      targetRow = sheet.getLastRow();
    }

    if (Number(data.viPham || 0) > 0) {
      sheet.getRange(targetRow, 13, 1, 2)
        .setBackground("#fee2e2")
        .setFontColor("#991b1b")
        .setFontWeight("bold");
    }

    return jsonOut_({
      ok: true,
      row: targetRow,
      fileUrl: fileUrl,
      sheetUrl: ss.getUrl(),
      folderUrl: examFolder.getUrl()
    });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}
