// =========================================================================
// 🚀 ระบบสแกนหมวกนิรภัยนักเรียน 2026 v3.0 (Unified 2-File Edition)
// รองรับทั้ง GitHub Pages (JSON API: doGet/doPost) และ Google Apps Script
// ครบทุกเฟส: Scanner | Dashboard | QRCode | Telegram | DailySummary | Admin
// =========================================================================

const APP_CONFIG = {
  TZ: 'Asia/Bangkok',
  SHEETS: {
    STUDENTS: 'Students',
    SCAN_LOG: 'ScanLog',
    SETTINGS: 'Settings',
    DAILY_SUMMARY: 'DailySummary'
  },
  DEFAULTS: {
    SCHOOL_NAME: 'โรงเรียนอนุบาลปลอดภัย',
    TELEGRAM_TOKEN: '',
    TELEGRAM_CHAT_ID: '',
    NOTIFY_TIME: '08:30',
    SUMMARY_TIME: '16:00',
    EARLY_CUTOFF: '07:30',
    LATE_CUTOFF: '08:30',
    ADMIN_PIN: '1234'
  },
  SETTING_KEYS: {
    SCHOOL_NAME: 'ชื่อโรงเรียน/หน่วยงาน',
    TELEGRAM_TOKEN: 'Telegram Bot Token',
    TELEGRAM_CHAT_ID: 'Telegram Chat ID',
    NOTIFY_TIME: 'เวลาส่งแจ้งเตือนอัตโนมัติ (HH:mm)',
    SUMMARY_TIME: 'เวลาบันทึกสรุปประจำวัน (HH:mm)',
    EARLY_CUTOFF: 'เกณฑ์มาเช้า (ก่อน HH:mm)',
    LATE_CUTOFF: 'เกณฑ์มาสาย (หลัง HH:mm)',
    ADMIN_PIN: 'รหัส PIN ผู้ดูแลระบบ'
  }
};

// =========================================================================
// 1. เมนูบน Google Sheets (onOpen & Modal Launchers)
// =========================================================================

function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('🛠️ ระบบหมวกนิรภัย (v3.0)')
    .addItem('📱 เปิดหน้าสแกนหมวก (Scanner)', 'openApp')
    .addItem('📊 เปิดหน้า Dashboard สถิติ', 'openDashboard')
    .addItem('🖨️ เปิดหน้าพิมพ์สติกเกอร์ QR Code', 'openQRCode')
    .addItem('⚙️ เปิดหน้าจัดการระบบ (Admin)', 'openAdmin')
    .addSeparator()
    .addItem('💾 บันทึกสรุปวันนี้ลง DailySummary', 'saveDailySummaryManual')
    .addItem('📤 ส่งสรุปรายวันไป Telegram', 'sendTelegramSummaryManual')
    .addItem('⏱️ ตั้งเวลาแจ้งเตือน Telegram อัตโนมัติ', 'setupTelegramTrigger')
    .addItem('📋 ตั้งเวลาบันทึกสรุปรายวันอัตโนมัติ', 'setupDailySummaryTrigger')
    .addItem('🛑 ยกเลิกการตั้งเวลาอัตโนมัติทั้งหมด', 'clearAllTriggers')
    .addSeparator()
    .addItem('🛠️ สร้าง/ซ่อมโครงสร้างชีต (ไม่ลบข้อมูลเดิม)', 'ensureSheetStructureManual')
    .addItem('✅ สร้างข้อมูลตัวอย่าง (Demo)', 'createDemoData')
    .addItem('🗑️ ล้างข้อมูลสแกนวันนี้', 'clearTodayLog')
    .addItem('⚠️ ล้างข้อมูลสแกนทั้งหมด', 'clearAllLog')
    .addToUi();
}

function getWebUrl() {
  try {
    return ScriptApp.getService().getUrl() || '';
  } catch (e) {
    return '';
  }
}

function openApp() { openPageModal_('scanner', 'เปิดระบบสแกนหมวกนิรภัย'); }
function openDashboard() { openPageModal_('dashboard', 'เปิดหน้า Dashboard สถิติ'); }
function openQRCode() { openPageModal_('qrcode', 'เปิดหน้าพิมพ์สติกเกอร์ QR Code'); }
function openAdmin() { openPageModal_('admin', 'เปิดหน้าจัดการระบบ (Admin)'); }

function openPageModal_(page, dialogTitle) {
  const ui = SpreadsheetApp.getUi();
  const baseUrl = getWebUrl();
  if (!baseUrl) {
    ui.alert(
      'ยังไม่ได้ Deploy Web App',
      'กรุณาไปที่เมนู "Deploy" → "New deployment" → เลือกประเภท "Web app" (Execute as: Me, Who has access: Anyone) แล้วลองเปิดอีกครั้งครับ',
      ui.ButtonSet.OK
    );
    return;
  }

  const targetUrl = page === 'scanner' ? baseUrl : baseUrl + '?page=' + encodeURIComponent(page);
  const safeBase = escapeHtmlServer_(baseUrl);
  const safeTarget = escapeHtmlServer_(targetUrl);

  const htmlString =
    '<div style="font-family: Prompt, sans-serif; padding: 18px; text-align: center; color: #1e293b;">' +
      '<p style="margin: 0 0 12px; font-size: 13px; color: #475569;">คลิกปุ่มด้านล่างเพื่อเปิดระบบ (หรือคัดลอกลิงก์ API ไปใส่ใน GitHub Pages)</p>' +
      '<a href="' + safeTarget + '" target="_blank" style="display: block; padding: 11px 16px; margin-bottom: 10px; background: linear-gradient(135deg,#0284c7,#2563eb); color: #fff; text-decoration: none; border-radius: 10px; font-weight: 600; font-size: 14px;">เปิดหน้าที่เลือกทันที</a>' +
      '<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 10px;">' +
        '<a href="' + safeBase + '?page=scanner" target="_blank" style="padding: 8px; background:#eff6ff; color:#1d4ed8; text-decoration:none; border-radius:8px; font-size:12px; font-weight:600;">📷 สแกนหมวก</a>' +
        '<a href="' + safeBase + '?page=dashboard" target="_blank" style="padding: 8px; background:#ecfdf5; color:#047857; text-decoration:none; border-radius:8px; font-size:12px; font-weight:600;">📊 Dashboard</a>' +
        '<a href="' + safeBase + '?page=qrcode" target="_blank" style="padding: 8px; background:#fdf2f8; color:#be185d; text-decoration:none; border-radius:8px; font-size:12px; font-weight:600;">🖨️ พิมพ์ QR</a>' +
        '<a href="' + safeBase + '?page=admin" target="_blank" style="padding: 8px; background:#fffbeb; color:#b45309; text-decoration:none; border-radius:8px; font-size:12px; font-weight:600;">⚙️ จัดการระบบ</a>' +
      '</div>' +
      '<input type="text" readonly value="' + safeBase + '" onclick="this.select()" style="width:100%; box-sizing:border-box; padding:6px 8px; font-size:11px; border:1px solid #cbd5e1; border-radius:6px; color:#334155;">' +
    '</div>';

  const html = HtmlService.createHtmlOutput(htmlString).setWidth(380).setHeight(260);
  ui.showModalDialog(html, dialogTitle);
}

// =========================================================================
// 2. Dual-Mode Web App & JSON REST API (GitHub Pages + GAS Direct)
// =========================================================================

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  const params = (e && e.parameter) ? e.parameter : {};
  const action = params.action ? String(params.action).trim() : '';

  // โหมด JSON API สำหรับเรียกจาก GitHub Pages (GET ?action=...)
  if (action) {
    try {
      if (action === 'ping') {
        return jsonOut_({ success: true, status: 'ok', version: '3.0', time: new Date().toISOString() });
      }
      if (action === 'getPublicConfig') {
        return jsonOut_(getPublicConfig());
      }
      if (action === 'getMiniStats') {
        return jsonOut_(getMiniStats());
      }
      if (action === 'getDashboardData') {
        return jsonOut_(getDashboardData(params.date || ''));
      }
      if (action === 'getStudentsForQR') {
        return jsonOut_(getStudentsForQR());
      }
      return jsonOut_({ success: false, error: 'ไม่รองรับคำสั่ง GET action: ' + action });
    } catch (err) {
      return jsonOut_({ success: false, error: err.message });
    }
  }

  // โหมดเปิดเว็บจาก Google Apps Script โดยตรง (รองรับทั้งไฟล์ชื่อ index และ Index)
  let output;
  try {
    output = HtmlService.createHtmlOutputFromFile('index');
  } catch (err1) {
    try {
      output = HtmlService.createHtmlOutputFromFile('Index');
    } catch (err2) {
      return jsonOut_({
        success: true,
        message: 'Helmet Scan v3.0 API Ready (ไม่พบไฟล์ index.html ใน Apps Script หากใช้งานผ่าน GitHub Pages สามารถเรียก API ได้ทันที)',
        apiUrl: getWebUrl()
      });
    }
  }

  const settings = getSettingsMap_();
  const schoolName = String(settings[APP_CONFIG.SETTING_KEYS.SCHOOL_NAME] || APP_CONFIG.DEFAULTS.SCHOOL_NAME);
  return output
    .setTitle('ระบบสแกนหมวกนิรภัยนักเรียน | ' + schoolName)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function doPost(e) {
  try {
    let body = {};
    if (e && e.postData && e.postData.contents) {
      body = JSON.parse(e.postData.contents);
    }
    const action = String(body.action || '').trim();
    if (!action) {
      return jsonOut_({ success: false, error: 'กรุณาระบุ action ในคำขอ POST' });
    }

    switch (action) {
      case 'processScan':
        return jsonOut_(processScan(body.qrData, body.scannerName));
      case 'getPublicConfig':
        return jsonOut_(getPublicConfig());
      case 'getMiniStats':
        return jsonOut_(getMiniStats());
      case 'getDashboardData':
        return jsonOut_(getDashboardData(body.date || ''));
      case 'getStudentsForQR':
        return jsonOut_(getStudentsForQR());
      case 'sendTelegramSummary':
        return jsonOut_(sendTelegramSummary(body.date || ''));
      case 'verifyAdminPin':
        return jsonOut_(verifyAdminPin(body.pin));
      case 'getAdminOverview':
        return jsonOut_(getAdminOverview(body.pin));
      case 'saveStudent':
        return jsonOut_(saveStudent(body.pin, body.student || {}));
      case 'deleteStudent':
        return jsonOut_(deleteStudent(body.pin, body.studentId));
      case 'bulkImportStudents':
        return jsonOut_(bulkImportStudents(body.pin, body.rawText));
      case 'saveSettingsFromWeb':
        return jsonOut_(saveSettingsFromWeb(body.pin, body.settings || {}));
      case 'sendTestTelegramFromWeb':
        return jsonOut_(sendTestTelegramFromWeb(body.pin));
      case 'setupTelegramTriggerFromWeb':
        return jsonOut_(setupTelegramTriggerFromWeb(body.pin));
      case 'setupDailySummaryTriggerFromWeb':
        return jsonOut_(setupDailySummaryTriggerFromWeb(body.pin));
      case 'clearAllTriggersFromWeb':
        return jsonOut_(clearAllTriggersFromWeb(body.pin));
      case 'saveDailySummaryFromWeb':
        return jsonOut_(saveDailySummaryFromWeb(body.pin, body.date || ''));
      case 'clearTodayLogFromWeb':
        return jsonOut_(clearTodayLogFromWeb(body.pin));
      case 'clearAllLogFromWeb':
        return jsonOut_(clearAllLogFromWeb(body.pin, body.confirmWord));
      default:
        return jsonOut_({ success: false, error: 'ไม่รองรับ action: ' + action });
    }
  } catch (err) {
    return jsonOut_({ success: false, error: 'API Error: ' + err.message });
  }
}

// =========================================================================
// 3. Helper จัดการชีต, วันที่/เวลา, การป้องกันข้อความ
// =========================================================================

function escapeHtmlServer_(str) {
  return String(str === undefined || str === null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeTelegramHtml_(str) {
  return String(str === undefined || str === null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function getTodayIso_() {
  return Utilities.formatDate(new Date(), APP_CONFIG.TZ, 'yyyy-MM-dd');
}

function normalizeDateIso_(val) {
  if (val === null || val === undefined || val === '') return '';
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val.getTime())) {
    let y = Number(Utilities.formatDate(val, APP_CONFIG.TZ, 'yyyy'));
    const md = Utilities.formatDate(val, APP_CONFIG.TZ, 'MM-dd');
    if (y > 2400) y -= 543;
    return String(y).padStart(4, '0') + '-' + md;
  }

  let s = String(val).trim();
  if (!s) return '';
  if (s.charAt(0) === "'") s = s.substring(1).trim();

  let m = s.match(/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})/);
  if (m) {
    let y = parseInt(m[1], 10);
    if (y > 2400) y -= 543;
    return String(y).padStart(4, '0') + '-' + String(parseInt(m[2], 10)).padStart(2, '0') + '-' + String(parseInt(m[3], 10)).padStart(2, '0');
  }

  m = s.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})/);
  if (m) {
    let d = parseInt(m[1], 10);
    let mo = parseInt(m[2], 10);
    let y = parseInt(m[3], 10);
    if (y > 2400) y -= 543;
    if (mo > 12 && d <= 12) {
      const tmp = d; d = mo; mo = tmp;
    }
    return String(y).padStart(4, '0') + '-' + String(mo).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  }
  return '';
}

function normalizeTimeStr_(val, includeSeconds) {
  if (val === null || val === undefined || val === '') return '';
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, APP_CONFIG.TZ, includeSeconds ? 'HH:mm:ss' : 'HH:mm');
  }

  let s = String(val).trim();
  if (!s) return '';
  if (s.charAt(0) === "'") s = s.substring(1).trim();

  const m = s.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (m) {
    const hh = String(parseInt(m[1], 10)).padStart(2, '0');
    const mm = m[2];
    const ss = m[3] || '00';
    return includeSeconds ? (hh + ':' + mm + ':' + ss) : (hh + ':' + mm);
  }
  return '';
}

function parseTimeToMinutes_(val, fallbackMinutes) {
  const t = normalizeTimeStr_(val, false);
  if (!t) return fallbackMinutes;
  const parts = t.split(':');
  const h = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  if (isNaN(h) || isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) return fallbackMinutes;
  return h * 60 + m;
}

function formatThaiDateLong_(isoDate) {
  const iso = normalizeDateIso_(isoDate) || getTodayIso_();
  const parts = iso.split('-').map(Number);
  const dt = new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0);
  const days = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
  const months = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
  ];
  return 'วัน' + days[dt.getDay()] + 'ที่ ' + parts[2] + ' ' + months[parts[1] - 1] + ' พ.ศ. ' + (parts[0] + 543);
}

function formatThaiDateShort_(isoDate) {
  const iso = normalizeDateIso_(isoDate) || getTodayIso_();
  const parts = iso.split('-').map(Number);
  const months = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  return parts[2] + ' ' + months[parts[1] - 1] + ' ' + String(parts[0] + 543).slice(-2);
}

function isoAddDays_(isoDate, deltaDays) {
  const parts = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + deltaDays));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return y + '-' + m + '-' + d;
}

function ensureSheetStructure_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  let sSheet = ss.getSheetByName(APP_CONFIG.SHEETS.STUDENTS);
  if (!sSheet) sSheet = ss.insertSheet(APP_CONFIG.SHEETS.STUDENTS);
  if (sSheet.getLastRow() === 0) {
    sSheet.appendRow(['รหัสนักเรียน', 'ชื่อ', 'นามสกุล', 'ชั้นเรียน', 'QR Code Data (ถ้ามี)']);
    sSheet.getRange(1, 1, 1, 5).setBackground('#2563eb').setFontColor('#ffffff').setFontWeight('bold');
    sSheet.setFrozenRows(1);
    sSheet.getRange('A:A').setNumberFormat('@');
    sSheet.getRange('E:E').setNumberFormat('@');
  }

  let lSheet = ss.getSheetByName(APP_CONFIG.SHEETS.SCAN_LOG);
  if (!lSheet) lSheet = ss.insertSheet(APP_CONFIG.SHEETS.SCAN_LOG);
  if (lSheet.getLastRow() === 0) {
    lSheet.appendRow(['วันที่', 'เวลา', 'รหัสนักเรียน', 'ชื่อ-สกุล', 'ชั้นเรียน', 'ผู้สแกน']);
    lSheet.getRange(1, 1, 1, 6).setBackground('#059669').setFontColor('#ffffff').setFontWeight('bold');
    lSheet.setFrozenRows(1);
    lSheet.getRange('A:C').setNumberFormat('@');
  }

  let setSheet = ss.getSheetByName(APP_CONFIG.SHEETS.SETTINGS);
  if (!setSheet) setSheet = ss.insertSheet(APP_CONFIG.SHEETS.SETTINGS);
  if (setSheet.getLastRow() === 0) {
    setSheet.appendRow(['ตั้งค่า (ตัวแปร)', 'ค่ากำหนด (Value)', 'คำอธิบาย']);
    setSheet.getRange(1, 1, 1, 3).setBackground('#334155').setFontColor('#ffffff').setFontWeight('bold');
    setSheet.setFrozenRows(1);
    setSheet.getRange('B:B').setNumberFormat('@');
  }
  ensureDefaultSettingsRows_(setSheet);

  let dSheet = ss.getSheetByName(APP_CONFIG.SHEETS.DAILY_SUMMARY);
  if (!dSheet) dSheet = ss.insertSheet(APP_CONFIG.SHEETS.DAILY_SUMMARY);
  if (dSheet.getLastRow() === 0) {
    dSheet.appendRow([
      'วันที่ (YYYY-MM-DD)',
      'วันที่ (ไทย)',
      'นักเรียนทั้งหมด',
      'สแกนแล้ว',
      'ยังไม่สแกน',
      'ร้อยละ (%)',
      'มาเช้า',
      'ปกติ',
      'มาสาย',
      'Peak Time',
      'บันทึกเมื่อ'
    ]);
    dSheet.getRange(1, 1, 1, 11).setBackground('#7c3aed').setFontColor('#ffffff').setFontWeight('bold');
    dSheet.setFrozenRows(1);
    dSheet.getRange('A:A').setNumberFormat('@');
  }

  return ss;
}

function ensureDefaultSettingsRows_(setSheet) {
  const existingKeys = new Set();
  const lastRow = setSheet.getLastRow();
  if (lastRow > 1) {
    const keys = setSheet.getRange(2, 1, lastRow - 1, 1).getValues();
    keys.forEach(r => { if (r[0]) existingKeys.add(String(r[0]).trim()); });
  }

  const defaults = [
    [APP_CONFIG.SETTING_KEYS.SCHOOL_NAME, APP_CONFIG.DEFAULTS.SCHOOL_NAME, 'ชื่อโรงเรียนสำหรับแสดงบนหัวเว็บและรายงาน A4'],
    [APP_CONFIG.SETTING_KEYS.TELEGRAM_TOKEN, APP_CONFIG.DEFAULTS.TELEGRAM_TOKEN, 'ใส่ Token ที่ได้จาก @BotFather'],
    [APP_CONFIG.SETTING_KEYS.TELEGRAM_CHAT_ID, APP_CONFIG.DEFAULTS.TELEGRAM_CHAT_ID, 'ใส่ Chat ID ของกลุ่มหรือห้องแชท (เช่น -100xxxxx)'],
    [APP_CONFIG.SETTING_KEYS.NOTIFY_TIME, APP_CONFIG.DEFAULTS.NOTIFY_TIME, 'เวลาส่งแจ้งเตือน Telegram อัตโนมัติ (รูปแบบ HH:mm)'],
    [APP_CONFIG.SETTING_KEYS.SUMMARY_TIME, APP_CONFIG.DEFAULTS.SUMMARY_TIME, 'เวลาบันทึกสรุปลง DailySummary อัตโนมัติ (รูปแบบ HH:mm)'],
    [APP_CONFIG.SETTING_KEYS.EARLY_CUTOFF, APP_CONFIG.DEFAULTS.EARLY_CUTOFF, 'นักเรียนที่สแกนก่อนเวลานี้จะจัดเป็น "มาเช้า"'],
    [APP_CONFIG.SETTING_KEYS.LATE_CUTOFF, APP_CONFIG.DEFAULTS.LATE_CUTOFF, 'นักเรียนที่สแกนหลังเวลานี้จะจัดเป็น "มาสาย"'],
    [APP_CONFIG.SETTING_KEYS.ADMIN_PIN, APP_CONFIG.DEFAULTS.ADMIN_PIN, 'รหัส PIN สำหรับเข้าหน้าจัดการระบบ (ควรเปลี่ยนจาก 1234)']
  ];

  const rowsToAppend = defaults.filter(d => !existingKeys.has(d[0]));
  if (rowsToAppend.length > 0) {
    const startRow = setSheet.getLastRow() + 1;
    setSheet.getRange(startRow, 2, rowsToAppend.length, 1).setNumberFormat('@');
    setSheet.getRange(startRow, 1, rowsToAppend.length, 3).setValues(rowsToAppend);
  }
}

function ensureSheetStructureManual() {
  const ss = ensureSheetStructure_();
  ['Students', 'ScanLog', 'Settings', 'DailySummary'].forEach(name => {
    const sh = ss.getSheetByName(name);
    if (sh && sh.getLastColumn() > 0) sh.autoResizeColumns(1, sh.getLastColumn());
  });
  SpreadsheetApp.getUi().alert('✅ ตรวจสอบเรียบร้อย', 'โครงสร้างชีตทั้ง 4 ชีต (Students, ScanLog, Settings, DailySummary) พร้อมใช้งานแล้ว โดยไม่กระทบข้อมูลเดิม', SpreadsheetApp.getUi().ButtonSet.OK);
}

function getSettingsMap_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(APP_CONFIG.SHEETS.SETTINGS);
  const settings = {};
  if (!sheet || sheet.getLastRow() < 2) return settings;
  const data = sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues();
  for (let i = 0; i < data.length; i++) {
    const key = String(data[i][0] || '').trim();
    if (!key) continue;
    settings[key] = data[i][1];
  }
  return settings;
}

function getPublicConfig() {
  const settings = getSettingsMap_();
  return {
    schoolName: String(settings[APP_CONFIG.SETTING_KEYS.SCHOOL_NAME] || APP_CONFIG.DEFAULTS.SCHOOL_NAME),
    earlyCutoff: normalizeTimeStr_(settings[APP_CONFIG.SETTING_KEYS.EARLY_CUTOFF], false) || APP_CONFIG.DEFAULTS.EARLY_CUTOFF,
    lateCutoff: normalizeTimeStr_(settings[APP_CONFIG.SETTING_KEYS.LATE_CUTOFF], false) || APP_CONFIG.DEFAULTS.LATE_CUTOFF,
    todayIso: getTodayIso_(),
    todayThai: formatThaiDateLong_(getTodayIso_())
  };
}

function setSettingRow_(setSheet, key, value, description) {
  const lastRow = setSheet.getLastRow();
  if (lastRow > 1) {
    const keys = setSheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < keys.length; i++) {
      if (String(keys[i][0] || '').trim() === key) {
        const cell = setSheet.getRange(i + 2, 2);
        cell.setNumberFormat('@');
        cell.setValue(String(value === undefined || value === null ? '' : value));
        return;
      }
    }
  }
  const newRow = setSheet.getLastRow() + 1;
  setSheet.getRange(newRow, 2).setNumberFormat('@');
  setSheet.getRange(newRow, 1, 1, 3).setValues([[key, String(value === undefined || value === null ? '' : value), description || '']]);
}

function requireAdminPin_(pin) {
  const settings = getSettingsMap_();
  const savedRaw = settings[APP_CONFIG.SETTING_KEYS.ADMIN_PIN];
  const savedPin = (savedRaw === undefined || savedRaw === null || String(savedRaw).trim() === '')
    ? APP_CONFIG.DEFAULTS.ADMIN_PIN
    : String(savedRaw).trim().replace(/^'/, '');
  const inputPin = String(pin === undefined || pin === null ? '' : pin).trim();
  if (!inputPin || inputPin !== savedPin) {
    throw new Error('รหัส PIN ผู้ดูแลระบบไม่ถูกต้อง');
  }
  return true;
}

// =========================================================================
// 4. Phase 1: ฟังก์ชันสแกนหมวกนิรภัย (LockService + Safe Date Matching)
// =========================================================================

function processScan(qrData, scannerName) {
  const lock = LockService.getScriptLock();
  try {
    if (!lock.tryLock(10000)) {
      return { status: 'error', message: 'ระบบกำลังประมวลผลข้อมูลของเครื่องอื่นอยู่ กรุณาลองใหม่อีกครั้ง' };
    }

    const code = String(qrData === undefined || qrData === null ? '' : qrData).trim();
    if (!code) {
      return { status: 'error', message: 'กรุณาระบุรหัสนักเรียนหรือสแกน QR Code' };
    }

    const ss = ensureSheetStructure_();
    const studentSheet = ss.getSheetByName(APP_CONFIG.SHEETS.STUDENTS);
    const logSheet = ss.getSheetByName(APP_CONFIG.SHEETS.SCAN_LOG);

    const sData = studentSheet.getDataRange().getValues();
    let student = null;
    let totalStudents = 0;
    const codeLower = code.toLowerCase();

    for (let i = 1; i < sData.length; i++) {
      const idVal = String(sData[i][0] || '').trim();
      if (!idVal) continue;
      totalStudents++;
      const qrVal = String(sData[i][4] || '').trim();
      if (!student && (qrVal.toLowerCase() === codeLower || idVal.toLowerCase() === codeLower)) {
        student = {
          id: idVal,
          name: (String(sData[i][1] || '').trim() + ' ' + String(sData[i][2] || '').trim()).trim(),
          class: String(sData[i][3] || '').trim()
        };
      }
    }

    if (!student) {
      return { status: 'error', message: 'ไม่พบข้อมูลนักเรียนรหัส "' + code + '" ในระบบ' };
    }

    const todayIso = getTodayIso_();
    const lData = logSheet.getDataRange().getValues();
    const scannedIdsToday = new Set();
    let duplicateTime = '';

    for (let i = 1; i < lData.length; i++) {
      const rowDateIso = normalizeDateIso_(lData[i][0]);
      if (rowDateIso !== todayIso) continue;
      const rowStuId = String(lData[i][2] || '').trim();
      if (!rowStuId) continue;
      scannedIdsToday.add(rowStuId);
      if (rowStuId === student.id && !duplicateTime) {
        duplicateTime = normalizeTimeStr_(lData[i][1], true) || String(lData[i][1] || '');
      }
    }

    if (scannedIdsToday.has(student.id)) {
      return {
        status: 'duplicate',
        message: 'นักเรียนคนนี้สแกนเข้าแล้ววันนี้ เวลา ' + (duplicateTime || '-'),
        data: student,
        time: duplicateTime,
        summary: {
          total: totalStudents,
          scanned: scannedIdsToday.size,
          pending: Math.max(0, totalStudents - scannedIdsToday.size)
        }
      };
    }

    const now = new Date();
    const timeStr = Utilities.formatDate(now, APP_CONFIG.TZ, 'HH:mm:ss');
    const cleanScanner = String(scannerName || 'ระบบสแกนออนไลน์').trim().slice(0, 80);

    const newRowIdx = logSheet.getLastRow() + 1;
    logSheet.getRange(newRowIdx, 1, 1, 3).setNumberFormat('@');
    logSheet.getRange(newRowIdx, 1, 1, 6).setValues([[
      todayIso,
      timeStr,
      student.id,
      student.name,
      student.class,
      cleanScanner
    ]]);

    scannedIdsToday.add(student.id);

    return {
      status: 'success',
      message: 'บันทึกการสวมหมวกนิรภัยเรียบร้อย เวลา ' + timeStr + ' น.',
      data: student,
      time: timeStr,
      scanner: cleanScanner,
      summary: {
        total: totalStudents,
        scanned: scannedIdsToday.size,
        pending: Math.max(0, totalStudents - scannedIdsToday.size)
      }
    };
  } catch (error) {
    return { status: 'error', message: 'เกิดข้อผิดพลาด: ' + error.message };
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

function getMiniStats() {
  const ss = ensureSheetStructure_();
  const sData = ss.getSheetByName(APP_CONFIG.SHEETS.STUDENTS).getDataRange().getValues();
  const lData = ss.getSheetByName(APP_CONFIG.SHEETS.SCAN_LOG).getDataRange().getValues();
  const settings = getSettingsMap_();
  const schoolName = String(settings[APP_CONFIG.SETTING_KEYS.SCHOOL_NAME] || APP_CONFIG.DEFAULTS.SCHOOL_NAME);
  const todayIso = getTodayIso_();

  const studentIds = new Set();
  for (let i = 1; i < sData.length; i++) {
    const id = String(sData[i][0] || '').trim();
    if (id) studentIds.add(id);
  }

  const scannedToday = new Set();
  const recent = [];

  for (let i = lData.length - 1; i >= 1; i--) {
    const rowDateIso = normalizeDateIso_(lData[i][0]);
    if (rowDateIso !== todayIso) continue;
    const stuId = String(lData[i][2] || '').trim();
    if (!stuId) continue;
    if (studentIds.has(stuId)) scannedToday.add(stuId);
    if (recent.length < 6) {
      recent.push({
        id: stuId,
        name: String(lData[i][3] || ''),
        class: String(lData[i][4] || ''),
        time: normalizeTimeStr_(lData[i][1], true) || String(lData[i][1] || ''),
        scanner: String(lData[i][5] || '')
      });
    }
  }

  return {
    schoolName: schoolName,
    total: studentIds.size,
    scanned: scannedToday.size,
    pending: Math.max(0, studentIds.size - scannedToday.size),
    recent: recent,
    todayIso: todayIso,
    todayThai: formatThaiDateLong_(todayIso)
  };
}

// =========================================================================
// 5. Phase 2 & 5: Dashboard Analytics, Real Streak, Real Peak Time, Trend
// =========================================================================

function computePeakTimeBucket_(timeStrings) {
  if (!timeStrings || timeStrings.length === 0) {
    return { label: 'ยังไม่มีข้อมูล', count: 0 };
  }
  const buckets = {};
  timeStrings.forEach(t => {
    const mins = parseTimeToMinutes_(t, -1);
    if (mins < 0) return;
    const startMin = Math.floor(mins / 15) * 15;
    buckets[startMin] = (buckets[startMin] || 0) + 1;
  });

  let bestStart = null;
  let bestCount = 0;
  Object.keys(buckets).forEach(k => {
    const c = buckets[k];
    const start = parseInt(k, 10);
    if (c > bestCount || (c === bestCount && (bestStart === null || start < bestStart))) {
      bestCount = c;
      bestStart = start;
    }
  });

  if (bestStart === null) return { label: 'ยังไม่มีข้อมูล', count: 0 };
  const end = bestStart + 15;
  const fmt = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  return { label: fmt(bestStart) + '-' + fmt(end), count: bestCount };
}

function getDashboardData(targetDateStr) {
  const ss = ensureSheetStructure_();
  const studentSheet = ss.getSheetByName(APP_CONFIG.SHEETS.STUDENTS);
  const logSheet = ss.getSheetByName(APP_CONFIG.SHEETS.SCAN_LOG);
  const summarySheet = ss.getSheetByName(APP_CONFIG.SHEETS.DAILY_SUMMARY);

  const settings = getSettingsMap_();
  const schoolName = String(settings[APP_CONFIG.SETTING_KEYS.SCHOOL_NAME] || APP_CONFIG.DEFAULTS.SCHOOL_NAME);
  const earlyCutoffStr = normalizeTimeStr_(settings[APP_CONFIG.SETTING_KEYS.EARLY_CUTOFF], false) || APP_CONFIG.DEFAULTS.EARLY_CUTOFF;
  const lateCutoffStr = normalizeTimeStr_(settings[APP_CONFIG.SETTING_KEYS.LATE_CUTOFF], false) || APP_CONFIG.DEFAULTS.LATE_CUTOFF;
  const earlyMins = parseTimeToMinutes_(earlyCutoffStr, 450);
  const lateMins = parseTimeToMinutes_(lateCutoffStr, 510);

  const todayIso = getTodayIso_();
  const selectedIso = normalizeDateIso_(targetDateStr) || todayIso;

  const sData = studentSheet.getDataRange().getValues();
  const allStudents = {};
  const classSet = new Set();

  for (let i = 1; i < sData.length; i++) {
    const id = String(sData[i][0] || '').trim();
    if (!id) continue;
    const cls = String(sData[i][3] || 'ไม่ระบุชั้น').trim();
    classSet.add(cls);
    allStudents[id] = {
      id: id,
      name: (String(sData[i][1] || '').trim() + ' ' + String(sData[i][2] || '').trim()).trim(),
      class: cls,
      status: 'pending',
      time: '-',
      timeGroup: 'pending',
      scanner: '-'
    };
  }

  const totalStudents = Object.keys(allStudents).length;
  const lData = logSheet.getDataRange().getValues();

  const dailyScannedSets = {};
  const selectedTimes = [];
  let scannedCount = 0;

  for (let i = 1; i < lData.length; i++) {
    const rowIso = normalizeDateIso_(lData[i][0]);
    if (!rowIso) continue;
    const stuId = String(lData[i][2] || '').trim();
    if (!stuId) continue;

    if (!dailyScannedSets[rowIso]) dailyScannedSets[rowIso] = new Set();
    dailyScannedSets[rowIso].add(stuId);

    if (rowIso === selectedIso && allStudents[stuId] && allStudents[stuId].status !== 'scanned') {
      const timeStr = normalizeTimeStr_(lData[i][1], true) || '-';
      const scannerStr = String(lData[i][5] || '-').trim() || '-';
      let timeGroup = 'normal';
      const mins = parseTimeToMinutes_(timeStr, -1);
      if (mins >= 0) {
        if (mins < earlyMins) timeGroup = 'early';
        else if (mins <= lateMins) timeGroup = 'normal';
        else timeGroup = 'late';
        selectedTimes.push(timeStr);
      }

      allStudents[stuId].status = 'scanned';
      allStudents[stuId].time = timeStr;
      allStudents[stuId].timeGroup = timeGroup;
      allStudents[stuId].scanner = scannerStr;
      scannedCount++;
    }
  }

  const summaryMap = {};
  if (summarySheet && summarySheet.getLastRow() > 1) {
    const dRows = summarySheet.getRange(2, 1, summarySheet.getLastRow() - 1, 11).getValues();
    for (let i = 0; i < dRows.length; i++) {
      const iso = normalizeDateIso_(dRows[i][0]);
      if (!iso) continue;
      summaryMap[iso] = {
        dateIso: iso,
        dateShort: formatThaiDateShort_(iso),
        total: Number(dRows[i][2]) || 0,
        scanned: Number(dRows[i][3]) || 0,
        pending: Number(dRows[i][4]) || 0,
        percentage: Number(dRows[i][5]) || 0,
        early: Number(dRows[i][6]) || 0,
        normal: Number(dRows[i][7]) || 0,
        late: Number(dRows[i][8]) || 0,
        peakTime: String(dRows[i][9] || '-'),
        savedAt: String(dRows[i][10] || '')
      };
    }
  }

  let early = 0, normal = 0, late = 0;
  Object.values(allStudents).forEach(s => {
    if (s.status === 'scanned') {
      if (s.timeGroup === 'early') early++;
      else if (s.timeGroup === 'late') late++;
      else normal++;
    }
  });

  const peak = computePeakTimeBucket_(selectedTimes);

  const activeDatesSet = new Set();
  const perfectDatesSet = new Set();
  Object.keys(dailyScannedSets).forEach(iso => {
    const c = dailyScannedSets[iso].size;
    if (c > 0) activeDatesSet.add(iso);
    if (totalStudents > 0 && c >= totalStudents) perfectDatesSet.add(iso);
  });
  Object.keys(summaryMap).forEach(iso => {
    if (summaryMap[iso].scanned > 0) activeDatesSet.add(iso);
    if (summaryMap[iso].total > 0 && summaryMap[iso].scanned >= summaryMap[iso].total) perfectDatesSet.add(iso);
  });

  let streakDays = 0;
  let cursor = activeDatesSet.has(todayIso) ? todayIso : isoAddDays_(todayIso, -1);
  for (let guard = 0; guard < 365; guard++) {
    if (activeDatesSet.has(cursor)) {
      streakDays++;
      cursor = isoAddDays_(cursor, -1);
    } else {
      const p = cursor.split('-').map(Number);
      const dow = new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay();
      if ((dow === 0 || dow === 6) && streakDays > 0) {
        cursor = isoAddDays_(cursor, -1);
        continue;
      }
      break;
    }
  }

  let perfectStreak = 0;
  let pCursor = perfectDatesSet.has(todayIso) ? todayIso : isoAddDays_(todayIso, -1);
  for (let guard = 0; guard < 365; guard++) {
    if (perfectDatesSet.has(pCursor)) {
      perfectStreak++;
      pCursor = isoAddDays_(pCursor, -1);
    } else {
      const p = pCursor.split('-').map(Number);
      const dow = new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay();
      if ((dow === 0 || dow === 6) && perfectStreak > 0) {
        pCursor = isoAddDays_(pCursor, -1);
        continue;
      }
      break;
    }
  }

  const allDatesSet = new Set(Object.keys(dailyScannedSets).concat(Object.keys(summaryMap)));
  allDatesSet.add(todayIso);
  const availableDates = Array.from(allDatesSet).sort().reverse().slice(0, 60);

  const trendDates = Array.from(allDatesSet).sort().slice(-14);
  const trend = trendDates.map(iso => {
    const liveSet = dailyScannedSets[iso];
    if (iso === todayIso || (liveSet && liveSet.size > 0)) {
      const sc = liveSet ? liveSet.size : 0;
      const tot = totalStudents;
      const pct = tot > 0 ? Math.round((sc / tot) * 100) : 0;
      return { dateIso: iso, label: formatThaiDateShort_(iso), scanned: sc, total: tot, percentage: pct };
    }
    const sm = summaryMap[iso];
    if (sm) {
      return { dateIso: iso, label: formatThaiDateShort_(iso), scanned: sm.scanned, total: sm.total, percentage: sm.percentage };
    }
    return { dateIso: iso, label: formatThaiDateShort_(iso), scanned: 0, total: totalStudents, percentage: 0 };
  });

  const percentage = totalStudents > 0 ? Math.round((scannedCount / totalStudents) * 100) : 0;

  return {
    schoolName: schoolName,
    dateIso: selectedIso,
    todayIso: todayIso,
    thaiDate: formatThaiDateLong_(selectedIso),
    total: totalStudents,
    scanned: scannedCount,
    pending: Math.max(0, totalStudents - scannedCount),
    percentage: percentage,
    early: early,
    normal: normal,
    late: late,
    earlyCutoff: earlyCutoffStr,
    lateCutoff: lateCutoffStr,
    peakTime: peak.label,
    peakCount: peak.count,
    streakDays: streakDays,
    perfectStreak: perfectStreak,
    students: Object.values(allStudents),
    classes: Array.from(classSet).sort((a, b) => a.localeCompare(b, 'th')),
    availableDates: availableDates,
    trend: trend
  };
}

// =========================================================================
// 6. Phase 3: ดึงข้อมูลสำหรับพิมพ์สติกเกอร์ QR Code
// =========================================================================

function getStudentsForQR() {
  const ss = ensureSheetStructure_();
  const sheet = ss.getSheetByName(APP_CONFIG.SHEETS.STUDENTS);
  const settings = getSettingsMap_();
  const schoolName = String(settings[APP_CONFIG.SETTING_KEYS.SCHOOL_NAME] || APP_CONFIG.DEFAULTS.SCHOOL_NAME);

  const data = sheet.getDataRange().getValues();
  const students = [];
  const classes = new Set();

  for (let i = 1; i < data.length; i++) {
    const id = String(data[i][0] || '').trim();
    if (!id) continue;
    const cls = String(data[i][3] || 'ไม่ระบุชั้น').trim();
    classes.add(cls);
    students.push({
      id: id,
      firstName: String(data[i][1] || '').trim(),
      lastName: String(data[i][2] || '').trim(),
      name: (String(data[i][1] || '').trim() + ' ' + String(data[i][2] || '').trim()).trim(),
      class: cls,
      qrData: String(data[i][4] || '').trim() || id
    });
  }

  return {
    schoolName: schoolName,
    students: students,
    classes: Array.from(classes).sort((a, b) => a.localeCompare(b, 'th'))
  };
}

// =========================================================================
// 7. Phase 4: Telegram Notification (HTML Parse Mode + Auto-Chunk 4096)
// =========================================================================

function splitMessageChunks_(text, maxLen) {
  const limit = maxLen || 3800;
  if (text.length <= limit) return [text];

  const lines = text.split('\n');
  const chunks = [];
  let current = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if ((current + (current ? '\n' : '') + line).length > limit) {
      if (current) {
        chunks.push(current);
        current = line;
      } else {
        chunks.push(line.slice(0, limit));
        current = line.slice(limit);
      }
    } else {
      current += (current ? '\n' : '') + line;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

function sendTelegramRaw_(token, chatId, htmlText) {
  const url = 'https://api.telegram.org/bot' + encodeURIComponent(token) + '/sendMessage';
  const chunks = splitMessageChunks_(htmlText, 3800);

  for (let i = 0; i < chunks.length; i++) {
    const suffix = chunks.length > 1 ? ('\n\n<i>(ส่วนที่ ' + (i + 1) + '/' + chunks.length + ')</i>') : '';
    const payload = {
      chat_id: String(chatId).trim(),
      text: chunks[i] + suffix,
      parse_mode: 'HTML',
      disable_web_page_preview: true
    };
    const response = UrlFetchApp.fetch(url, {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    });

    const httpCode = response.getResponseCode();
    let result = {};
    try { result = JSON.parse(response.getContentText()); } catch (e) {}

    if (httpCode !== 200 || !result.ok) {
      const desc = result.description || ('HTTP ' + httpCode);
      throw new Error('Telegram API: ' + desc);
    }
  }
  return { sentChunks: chunks.length };
}

function sendTelegramSummaryManual() {
  const res = sendTelegramSummary();
  const ui = SpreadsheetApp.getUi();
  if (res.success) {
    ui.alert('✅ ส่งสำเร็จ', res.message || 'ส่งสรุปการสแกนไปยัง Telegram เรียบร้อยแล้ว', ui.ButtonSet.OK);
  } else {
    ui.alert('❌ ส่งไม่สำเร็จ', res.error, ui.ButtonSet.OK);
  }
}

function sendTelegramSummary(targetDateStr) {
  try {
    const settings = getSettingsMap_();
    const token = String(settings[APP_CONFIG.SETTING_KEYS.TELEGRAM_TOKEN] || '').trim().replace(/^'/, '');
    const chatId = String(settings[APP_CONFIG.SETTING_KEYS.TELEGRAM_CHAT_ID] || '').trim().replace(/^'/, '');

    if (!token || !chatId) {
      return { success: false, error: 'ยังไม่ได้ตั้งค่า Telegram Bot Token หรือ Chat ID ในชีต Settings หรือหน้า Admin' };
    }

    const dash = getDashboardData(targetDateStr);
    const school = escapeTelegramHtml_(dash.schoolName);

    let msg = '🪖 <b>สรุปสถานะสวมหมวกนิรภัย</b>\n';
    msg += '🏫 ' + school + '\n';
    msg += '📅 ' + escapeTelegramHtml_(dash.thaiDate) + '\n\n';
    msg += '📊 <b>ภาพรวมโรงเรียน (' + dash.percentage + '%)</b>\n';
    msg += '👥 นักเรียนทั้งหมด: <b>' + dash.total + '</b> คน\n';
    msg += '✅ สแกนแล้ว: <b>' + dash.scanned + '</b> คน\n';
    msg += '❌ ยังไม่สแกน: <b>' + dash.pending + '</b> คน\n';
    msg += '⚡ Peak Time: ' + escapeTelegramHtml_(dash.peakTime) + '\n';
    msg += '🔥 ต่อเนื่อง: ' + dash.streakDays + ' วัน\n\n';

    if (dash.pending > 0) {
      msg += '⚠️ <b>รายชื่อนักเรียนที่ยังไม่สแกน:</b>\n';
      dash.classes.forEach(cls => {
        const pendingList = dash.students.filter(s => s.class === cls && s.status === 'pending');
        if (pendingList.length > 0) {
          msg += '\n🏷️ <b>' + escapeTelegramHtml_(cls) + '</b> (' + pendingList.length + ' คน)\n';
          pendingList.forEach(s => {
            msg += '• ' + escapeTelegramHtml_(s.name) + ' (รหัส: ' + escapeTelegramHtml_(s.id) + ')\n';
          });
        }
      });
    } else if (dash.total > 0) {
      msg += '🎉 <b>ยอดเยี่ยมมาก!</b> วันนี้นักเรียนทุกคนสวมหมวกนิรภัยครบ 100%';
    } else {
      msg += 'ℹ️ ยังไม่มีรายชื่อนักเรียนในระบบ';
    }

    const sent = sendTelegramRaw_(token, chatId, msg);
    return {
      success: true,
      message: 'ส่งรายงานไปยัง Telegram สำเร็จ (' + sent.sentChunks + ' ข้อความ)'
    };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

// =========================================================================
// 8. Phase 5: DailySummary Archival & Trigger Management
// =========================================================================

function saveDailySummary(targetDateStr) {
  const lock = LockService.getScriptLock();
  try {
    if (!lock.tryLock(10000)) {
      return { success: false, error: 'ระบบกำลังบันทึกข้อมูลอื่นอยู่ กรุณาลองอีกครั้ง' };
    }
    const ss = ensureSheetStructure_();
    const sheet = ss.getSheetByName(APP_CONFIG.SHEETS.DAILY_SUMMARY);
    const dash = getDashboardData(targetDateStr);
    const savedAt = Utilities.formatDate(new Date(), APP_CONFIG.TZ, 'yyyy-MM-dd HH:mm:ss');

    const rowValues = [
      dash.dateIso,
      dash.thaiDate,
      dash.total,
      dash.scanned,
      dash.pending,
      dash.percentage,
      dash.early,
      dash.normal,
      dash.late,
      dash.peakTime,
      savedAt
    ];

    const lastRow = sheet.getLastRow();
    let updated = false;
    if (lastRow > 1) {
      const dates = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
      for (let i = 0; i < dates.length; i++) {
        if (normalizeDateIso_(dates[i][0]) === dash.dateIso) {
          sheet.getRange(i + 2, 1).setNumberFormat('@');
          sheet.getRange(i + 2, 1, 1, 11).setValues([rowValues]);
          updated = true;
          break;
        }
      }
    }

    if (!updated) {
      const nextRow = sheet.getLastRow() + 1;
      sheet.getRange(nextRow, 1).setNumberFormat('@');
      sheet.getRange(nextRow, 1, 1, 11).setValues([rowValues]);
    }

    return {
      success: true,
      message: (updated ? 'อัปเดต' : 'บันทึก') + 'สรุปวันที่ ' + dash.thaiDate + ' เรียบร้อย (' + dash.scanned + '/' + dash.total + ' คน, ' + dash.percentage + '%)',
      summary: { dateIso: dash.dateIso, thaiDate: dash.thaiDate, total: dash.total, scanned: dash.scanned, percentage: dash.percentage }
    };
  } catch (e) {
    return { success: false, error: e.message };
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

function saveDailySummaryManual() {
  const res = saveDailySummary();
  const ui = SpreadsheetApp.getUi();
  ui.alert(res.success ? '✅ สำเร็จ' : '❌ ผิดพลาด', res.success ? res.message : res.error, ui.ButtonSet.OK);
}

function parseTriggerHourMinute_(rawTime) {
  const timeStr = normalizeTimeStr_(rawTime, false);
  if (!timeStr) return null;
  const parts = timeStr.split(':');
  const hour = parseInt(parts[0], 10);
  const minute = parseInt(parts[1], 10);
  if (isNaN(hour) || isNaN(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return { hour: hour, minute: minute, formatted: timeStr };
}

function createDailyTrigger_(handlerName, rawTime) {
  const parsed = parseTriggerHourMinute_(rawTime);
  if (!parsed) {
    throw new Error('รูปแบบเวลาไม่ถูกต้อง กรุณาระบุเป็น HH:mm เช่น 08:30 (ช่วง 00:00 - 23:59)');
  }

  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(t => {
    if (t.getHandlerFunction() === handlerName) ScriptApp.deleteTrigger(t);
  });

  ScriptApp.newTrigger(handlerName)
    .timeBased()
    .atHour(parsed.hour)
    .nearMinute(parsed.minute)
    .everyDays(1)
    .create();

  return parsed;
}

function setupTelegramTrigger() {
  const ui = SpreadsheetApp.getUi();
  try {
    ensureSheetStructure_();
    const settings = getSettingsMap_();
    const parsed = createDailyTrigger_('sendTelegramSummary', settings[APP_CONFIG.SETTING_KEYS.NOTIFY_TIME]);
    ui.alert('✅ ตั้งเวลาสำเร็จ', 'ระบบจะส่งสรุปไปยัง Telegram อัตโนมัติทุกวันเวลาประมาณ ' + parsed.formatted + ' น.', ui.ButtonSet.OK);
  } catch (e) {
    ui.alert('❌ ตั้งเวลาไม่สำเร็จ', e.message, ui.ButtonSet.OK);
  }
}

function setupDailySummaryTrigger() {
  const ui = SpreadsheetApp.getUi();
  try {
    ensureSheetStructure_();
    const settings = getSettingsMap_();
    const parsed = createDailyTrigger_('saveDailySummary', settings[APP_CONFIG.SETTING_KEYS.SUMMARY_TIME]);
    ui.alert('✅ ตั้งเวลาสำเร็จ', 'ระบบจะบันทึกสรุปรายวันลงชีต DailySummary อัตโนมัติทุกวันเวลาประมาณ ' + parsed.formatted + ' น.', ui.ButtonSet.OK);
  } catch (e) {
    ui.alert('❌ ตั้งเวลาไม่สำเร็จ', e.message, ui.ButtonSet.OK);
  }
}

function clearAllTriggers() {
  const ui = SpreadsheetApp.getUi();
  const confirm = ui.alert('ยืนยันการยกเลิก', 'ต้องการยกเลิกการตั้งเวลาอัตโนมัติ (Telegram และบันทึกสรุปประจำวัน) ทั้งหมดใช่หรือไม่?', ui.ButtonSet.YES_NO);
  if (confirm !== ui.Button.YES) return;
  const count = deleteManagedTriggers_();
  ui.alert('✅ ยกเลิกเรียบร้อย', 'ยกเลิกการตั้งเวลาอัตโนมัติแล้วจำนวน ' + count + ' รายการ', ui.ButtonSet.OK);
}

function deleteManagedTriggers_() {
  const managed = new Set(['sendTelegramSummary', 'saveDailySummary']);
  const triggers = ScriptApp.getProjectTriggers();
  let count = 0;
  triggers.forEach(t => {
    if (managed.has(t.getHandlerFunction())) {
      ScriptApp.deleteTrigger(t);
      count++;
    }
  });
  return count;
}

function getManagedTriggersStatus_() {
  const managed = new Set(['sendTelegramSummary', 'saveDailySummary']);
  return ScriptApp.getProjectTriggers()
    .filter(t => managed.has(t.getHandlerFunction()))
    .map(t => ({
      handler: t.getHandlerFunction(),
      label: t.getHandlerFunction() === 'sendTelegramSummary'
        ? 'แจ้งเตือน Telegram อัตโนมัติ'
        : 'บันทึก DailySummary อัตโนมัติ',
      type: String(t.getEventType())
    }));
}

// =========================================================================
// 9. จัดการข้อมูลตัวอย่าง (Demo) & ล้างข้อมูล
// =========================================================================

function createDemoData() {
  const ui = SpreadsheetApp.getUi();
  const existing = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(APP_CONFIG.SHEETS.STUDENTS);
  const hasRealStudents = existing && existing.getLastRow() > 1;

  if (hasRealStudents) {
    const confirm = ui.alert(
      '⚠️ คำเตือน: มีข้อมูลนักเรียนอยู่แล้ว!',
      'ชีต Students มีข้อมูลอยู่ ' + (existing.getLastRow() - 1) + ' รายการ\nการสร้างข้อมูลตัวอย่างจะ "แทนที่รายชื่อนักเรียนทั้งหมด" (ระบบจะเก็บค่า Telegram Token และรหัส PIN เดิมไว้ให้)\n\nยืนยันดำเนินการต่อหรือไม่?',
      ui.ButtonSet.YES_NO
    );
    if (confirm !== ui.Button.YES) return;
  }

  const prevSettings = getSettingsMap_();
  const ss = ensureSheetStructure_();

  const sSheet = ss.getSheetByName(APP_CONFIG.SHEETS.STUDENTS);
  sSheet.clearContents();
  sSheet.appendRow(['รหัสนักเรียน', 'ชื่อ', 'นามสกุล', 'ชั้นเรียน', 'QR Code Data (ถ้ามี)']);
  sSheet.getRange(1, 1, 1, 5).setBackground('#2563eb').setFontColor('#ffffff').setFontWeight('bold');
  sSheet.setFrozenRows(1);
  sSheet.getRange('A:A').setNumberFormat('@');
  sSheet.getRange('E:E').setNumberFormat('@');

  const demoStudents = [
    ['69001', 'ด.ช. สมชาย', 'ใจดี', 'อนุบาล 1/1', '69001'],
    ['69002', 'ด.ญ. สมหญิง', 'รักเรียน', 'อนุบาล 1/1', '69002'],
    ['69003', 'ด.ช. ก้องภพ', 'พบสุข', 'อนุบาล 1/2', '69003'],
    ['69004', 'ด.ญ. มาลี', 'มีชัย', 'อนุบาล 2/1', '69004'],
    ['69005', 'ด.ช. อาทิตย์', 'สดใส', 'อนุบาล 2/1', '69005'],
    ['69006', 'ด.ช. ธนพล', 'มั่นคง', 'อนุบาล 3/1', '69006'],
    ['69007', 'ด.ญ. พิชชา', 'แก้วใส', 'อนุบาล 3/1', '69007'],
    ['69008', 'ด.ช. ธีรเดช', 'ดีงาม', 'อนุบาล 3/2', '69008'],
    ['69009', 'ด.ญ. นารีรัตน์', 'ศรีสุข', 'อนุบาล 3/2', '69009'],
    ['69010', 'ด.ช. ภูมินทร์', 'กล้าหาญ', 'อนุบาล 2/2', '69010']
  ];
  sSheet.getRange(2, 1, demoStudents.length, 5).setValues(demoStudents);
  sSheet.autoResizeColumns(1, 5);

  const setSheet = ss.getSheetByName(APP_CONFIG.SHEETS.SETTINGS);
  ensureDefaultSettingsRows_(setSheet);
  const timeSettingKeys = new Set([
    APP_CONFIG.SETTING_KEYS.NOTIFY_TIME,
    APP_CONFIG.SETTING_KEYS.SUMMARY_TIME,
    APP_CONFIG.SETTING_KEYS.EARLY_CUTOFF,
    APP_CONFIG.SETTING_KEYS.LATE_CUTOFF
  ]);
  Object.keys(prevSettings).forEach(k => {
    const rawVal = prevSettings[k];
    if (rawVal !== '' && rawVal !== undefined && rawVal !== null) {
      const valToSave = timeSettingKeys.has(k) ? (normalizeTimeStr_(rawVal, false) || String(rawVal)) : rawVal;
      setSettingRow_(setSheet, k, valToSave, '');
    }
  });
  setSheet.autoResizeColumns(1, 3);

  ui.alert('🎉 สร้างข้อมูลตัวอย่างสำเร็จ', 'สร้างนักเรียนตัวอย่าง 10 คน และตรวจสอบชีตทั้ง 4 ชีตเรียบร้อยแล้ว', ui.ButtonSet.OK);
}

function deleteTodayLogRows_() {
  const ss = ensureSheetStructure_();
  const sheet = ss.getSheetByName(APP_CONFIG.SHEETS.SCAN_LOG);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return 0;

  const data = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  const todayIso = getTodayIso_();
  let deletedCount = 0;

  for (let i = data.length - 1; i >= 0; i--) {
    if (normalizeDateIso_(data[i][0]) === todayIso) {
      sheet.deleteRow(i + 2);
      deletedCount++;
    }
  }
  return deletedCount;
}

function deleteAllLogRows_() {
  const ss = ensureSheetStructure_();
  const sheet = ss.getSheetByName(APP_CONFIG.SHEETS.SCAN_LOG);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return 0;
  const count = lastRow - 1;
  sheet.deleteRows(2, count);
  return count;
}

function clearTodayLog() {
  const ui = SpreadsheetApp.getUi();
  const res = ui.alert('ยืนยันการลบ', 'คุณต้องการล้างข้อมูลการสแกนของ "วันนี้" ใช่หรือไม่?', ui.ButtonSet.YES_NO);
  if (res !== ui.Button.YES) return;
  const deleted = deleteTodayLogRows_();
  ui.alert('✅ เรียบร้อย', 'ล้างข้อมูลการสแกนวันนี้แล้วจำนวน ' + deleted + ' รายการ', ui.ButtonSet.OK);
}

function clearAllLog() {
  const ui = SpreadsheetApp.getUi();
  const res = ui.alert('⚠️ อันตราย!', 'คุณต้องการล้าง "ประวัติการสแกนทั้งหมด" ใน ScanLog ใช่หรือไม่? (ไม่สามารถกู้คืนได้)', ui.ButtonSet.YES_NO);
  if (res !== ui.Button.YES) return;
  const deleted = deleteAllLogRows_();
  ui.alert('✅ เรียบร้อย', 'ล้างประวัติการสแกนทั้งหมดแล้วจำนวน ' + deleted + ' รายการ', ui.ButtonSet.OK);
}

// =========================================================================
// 10. Phase 5: Admin Web App API (ตรวจสอบ PIN ฝั่ง Server ทุกฟังก์ชัน)
// =========================================================================

function verifyAdminPin(pin) {
  try {
    requireAdminPin_(pin);
    return { success: true };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

function getAdminOverview(pin) {
  try {
    requireAdminPin_(pin);
    const ss = ensureSheetStructure_();
    const sSheet = ss.getSheetByName(APP_CONFIG.SHEETS.STUDENTS);
    const lSheet = ss.getSheetByName(APP_CONFIG.SHEETS.SCAN_LOG);
    const dSheet = ss.getSheetByName(APP_CONFIG.SHEETS.DAILY_SUMMARY);
    const settings = getSettingsMap_();

    const sData = sSheet.getDataRange().getValues();
    const students = [];
    const classSet = new Set();
    for (let i = 1; i < sData.length; i++) {
      const id = String(sData[i][0] || '').trim();
      if (!id) continue;
      const cls = String(sData[i][3] || '').trim();
      if (cls) classSet.add(cls);
      students.push({
        id: id,
        firstName: String(sData[i][1] || '').trim(),
        lastName: String(sData[i][2] || '').trim(),
        class: cls,
        qrData: String(sData[i][4] || '').trim() || id
      });
    }

    const dailySummaries = [];
    if (dSheet.getLastRow() > 1) {
      const dRows = dSheet.getRange(2, 1, dSheet.getLastRow() - 1, 11).getValues();
      for (let i = dRows.length - 1; i >= 0; i--) {
        const iso = normalizeDateIso_(dRows[i][0]);
        if (!iso) continue;
        dailySummaries.push({
          dateIso: iso,
          thaiDate: String(dRows[i][1] || formatThaiDateLong_(iso)),
          total: Number(dRows[i][2]) || 0,
          scanned: Number(dRows[i][3]) || 0,
          pending: Number(dRows[i][4]) || 0,
          percentage: Number(dRows[i][5]) || 0,
          early: Number(dRows[i][6]) || 0,
          normal: Number(dRows[i][7]) || 0,
          late: Number(dRows[i][8]) || 0,
          peakTime: String(dRows[i][9] || '-'),
          savedAt: String(dRows[i][10] || '-')
        });
      }
    }

    return {
      success: true,
      students: students,
      classes: Array.from(classSet).sort((a, b) => a.localeCompare(b, 'th')),
      settings: {
        schoolName: String(settings[APP_CONFIG.SETTING_KEYS.SCHOOL_NAME] || APP_CONFIG.DEFAULTS.SCHOOL_NAME).replace(/^'/, ''),
        telegramToken: String(settings[APP_CONFIG.SETTING_KEYS.TELEGRAM_TOKEN] || '').replace(/^'/, ''),
        telegramChatId: String(settings[APP_CONFIG.SETTING_KEYS.TELEGRAM_CHAT_ID] || '').replace(/^'/, ''),
        notifyTime: normalizeTimeStr_(settings[APP_CONFIG.SETTING_KEYS.NOTIFY_TIME], false) || APP_CONFIG.DEFAULTS.NOTIFY_TIME,
        summaryTime: normalizeTimeStr_(settings[APP_CONFIG.SETTING_KEYS.SUMMARY_TIME], false) || APP_CONFIG.DEFAULTS.SUMMARY_TIME,
        earlyCutoff: normalizeTimeStr_(settings[APP_CONFIG.SETTING_KEYS.EARLY_CUTOFF], false) || APP_CONFIG.DEFAULTS.EARLY_CUTOFF,
        lateCutoff: normalizeTimeStr_(settings[APP_CONFIG.SETTING_KEYS.LATE_CUTOFF], false) || APP_CONFIG.DEFAULTS.LATE_CUTOFF,
        adminPin: String(settings[APP_CONFIG.SETTING_KEYS.ADMIN_PIN] || APP_CONFIG.DEFAULTS.ADMIN_PIN).replace(/^'/, '')
      },
      triggers: getManagedTriggersStatus_(),
      dailySummaries: dailySummaries.slice(0, 90),
      counts: {
        students: students.length,
        scanLogs: Math.max(0, lSheet.getLastRow() - 1),
        dailySummaries: Math.max(0, dSheet.getLastRow() - 1)
      },
      appUrl: getWebUrl()
    };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

function saveStudent(pin, studentObj) {
  const lock = LockService.getScriptLock();
  try {
    requireAdminPin_(pin);
    if (!lock.tryLock(10000)) return { success: false, error: 'ระบบไม่ว่าง กรุณาลองอีกครั้ง' };

    const id = String(studentObj.id || '').trim();
    const originalId = String(studentObj.originalId || '').trim();
    const firstName = String(studentObj.firstName || '').trim();
    const lastName = String(studentObj.lastName || '').trim();
    const cls = String(studentObj.class || '').trim();
    const qrData = String(studentObj.qrData || '').trim() || id;

    if (!id || !firstName || !cls) {
      return { success: false, error: 'กรุณากรอก รหัสนักเรียน, ชื่อ และชั้นเรียน ให้ครบถ้วน' };
    }

    const ss = ensureSheetStructure_();
    const sheet = ss.getSheetByName(APP_CONFIG.SHEETS.STUDENTS);
    const data = sheet.getDataRange().getValues();

    let matchRow = -1;
    let duplicateRow = -1;
    for (let i = 1; i < data.length; i++) {
      const rowId = String(data[i][0] || '').trim();
      if (originalId && rowId === originalId) matchRow = i + 1;
      if (rowId === id && rowId !== originalId) duplicateRow = i + 1;
    }

    if (duplicateRow > 0) {
      return { success: false, error: 'รหัสนักเรียน "' + id + '" มีอยู่ในระบบแล้ว' };
    }

    const rowData = [id, firstName, lastName, cls, qrData];
    if (matchRow > 0) {
      sheet.getRange(matchRow, 1).setNumberFormat('@');
      sheet.getRange(matchRow, 5).setNumberFormat('@');
      sheet.getRange(matchRow, 1, 1, 5).setValues([rowData]);
      return { success: true, message: 'อัปเดตข้อมูลนักเรียน "' + id + '" เรียบร้อยแล้ว' };
    } else {
      const nextRow = sheet.getLastRow() + 1;
      sheet.getRange(nextRow, 1).setNumberFormat('@');
      sheet.getRange(nextRow, 5).setNumberFormat('@');
      sheet.getRange(nextRow, 1, 1, 5).setValues([rowData]);
      return { success: true, message: 'เพิ่มนักเรียน "' + id + '" เรียบร้อยแล้ว' };
    }
  } catch (e) {
    return { success: false, error: e.message };
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

function deleteStudent(pin, studentId) {
  const lock = LockService.getScriptLock();
  try {
    requireAdminPin_(pin);
    if (!lock.tryLock(10000)) return { success: false, error: 'ระบบไม่ว่าง กรุณาลองอีกครั้ง' };

    const targetId = String(studentId || '').trim();
    if (!targetId) return { success: false, error: 'ไม่พบรหัสนักเรียนที่ต้องการลบ' };

    const ss = ensureSheetStructure_();
    const sheet = ss.getSheetByName(APP_CONFIG.SHEETS.STUDENTS);
    const data = sheet.getDataRange().getValues();

    for (let i = data.length - 1; i >= 1; i--) {
      if (String(data[i][0] || '').trim() === targetId) {
        sheet.deleteRow(i + 1);
        return { success: true, message: 'ลบนักเรียนรหัส "' + targetId + '" เรียบร้อยแล้ว' };
      }
    }
    return { success: false, error: 'ไม่พบนักเรียนรหัส "' + targetId + '"' };
  } catch (e) {
    return { success: false, error: e.message };
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

function bulkImportStudents(pin, rawText) {
  const lock = LockService.getScriptLock();
  try {
    requireAdminPin_(pin);
    if (!lock.tryLock(10000)) return { success: false, error: 'ระบบไม่ว่าง กรุณาลองอีกครั้ง' };

    const lines = String(rawText || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (lines.length === 0) return { success: false, error: 'ไม่พบข้อมูลที่จะนำเข้า' };

    const ss = ensureSheetStructure_();
    const sheet = ss.getSheetByName(APP_CONFIG.SHEETS.STUDENTS);
    const data = sheet.getDataRange().getValues();

    const rowMap = {};
    for (let i = 1; i < data.length; i++) {
      const id = String(data[i][0] || '').trim();
      if (id) rowMap[id] = i + 1;
    }

    let added = 0, updated = 0, skipped = 0;
    const toAppend = [];

    lines.forEach(line => {
      const cols = line.includes('\t') ? line.split('\t') : line.split(',');
      const id = String(cols[0] || '').replace(/^"|"$/g, '').trim();
      const firstName = String(cols[1] || '').replace(/^"|"$/g, '').trim();
      const lastName = String(cols[2] || '').replace(/^"|"$/g, '').trim();
      const cls = String(cols[3] || '').replace(/^"|"$/g, '').trim();
      const qrData = String(cols[4] || '').replace(/^"|"$/g, '').trim() || id;

      if (!id || !firstName || !cls || id === 'รหัสนักเรียน') {
        skipped++;
        return;
      }

      if (rowMap[id]) {
        const r = rowMap[id];
        sheet.getRange(r, 1).setNumberFormat('@');
        sheet.getRange(r, 5).setNumberFormat('@');
        sheet.getRange(r, 1, 1, 5).setValues([[id, firstName, lastName, cls, qrData]]);
        updated++;
      } else {
        toAppend.push([id, firstName, lastName, cls, qrData]);
        rowMap[id] = -1;
        added++;
      }
    });

    if (toAppend.length > 0) {
      const startRow = sheet.getLastRow() + 1;
      sheet.getRange(startRow, 1, toAppend.length, 1).setNumberFormat('@');
      sheet.getRange(startRow, 5, toAppend.length, 1).setNumberFormat('@');
      sheet.getRange(startRow, 1, toAppend.length, 5).setValues(toAppend);
    }

    return {
      success: true,
      message: 'นำเข้าสำเร็จ: เพิ่มใหม่ ' + added + ' คน, อัปเดต ' + updated + ' คน' + (skipped ? ', ข้าม ' + skipped + ' แถว' : '')
    };
  } catch (e) {
    return { success: false, error: e.message };
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

function saveSettingsFromWeb(pin, obj) {
  try {
    requireAdminPin_(pin);
    const ss = ensureSheetStructure_();
    const setSheet = ss.getSheetByName(APP_CONFIG.SHEETS.SETTINGS);

    const timeFields = [
      { key: 'notifyTime', label: 'เวลาแจ้งเตือน Telegram' },
      { key: 'summaryTime', label: 'เวลาบันทึกสรุปรายวัน' },
      { key: 'earlyCutoff', label: 'เกณฑ์มาเช้า' },
      { key: 'lateCutoff', label: 'เกณฑ์มาสาย' }
    ];
    for (let i = 0; i < timeFields.length; i++) {
      const f = timeFields[i];
      if (!parseTriggerHourMinute_(obj[f.key])) {
        return { success: false, error: 'รูปแบบ "' + f.label + '" ไม่ถูกต้อง (ต้องเป็น HH:mm)' };
      }
    }

    const newPin = String(obj.adminPin || '').trim();
    if (newPin.length < 4) {
      return { success: false, error: 'รหัส PIN ผู้ดูแลระบบต้องมีอย่างน้อย 4 หลัก' };
    }

    setSettingRow_(setSheet, APP_CONFIG.SETTING_KEYS.SCHOOL_NAME, String(obj.schoolName || APP_CONFIG.DEFAULTS.SCHOOL_NAME).trim());
    setSettingRow_(setSheet, APP_CONFIG.SETTING_KEYS.TELEGRAM_TOKEN, String(obj.telegramToken || '').trim());
    setSettingRow_(setSheet, APP_CONFIG.SETTING_KEYS.TELEGRAM_CHAT_ID, String(obj.telegramChatId || '').trim());
    setSettingRow_(setSheet, APP_CONFIG.SETTING_KEYS.NOTIFY_TIME, parseTriggerHourMinute_(obj.notifyTime).formatted);
    setSettingRow_(setSheet, APP_CONFIG.SETTING_KEYS.SUMMARY_TIME, parseTriggerHourMinute_(obj.summaryTime).formatted);
    setSettingRow_(setSheet, APP_CONFIG.SETTING_KEYS.EARLY_CUTOFF, parseTriggerHourMinute_(obj.earlyCutoff).formatted);
    setSettingRow_(setSheet, APP_CONFIG.SETTING_KEYS.LATE_CUTOFF, parseTriggerHourMinute_(obj.lateCutoff).formatted);
    setSettingRow_(setSheet, APP_CONFIG.SETTING_KEYS.ADMIN_PIN, newPin);

    return { success: true, message: 'บันทึกการตั้งค่าระบบเรียบร้อยแล้ว', newPin: newPin };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

function sendTestTelegramFromWeb(pin) {
  try {
    requireAdminPin_(pin);
    const settings = getSettingsMap_();
    const token = String(settings[APP_CONFIG.SETTING_KEYS.TELEGRAM_TOKEN] || '').trim().replace(/^'/, '');
    const chatId = String(settings[APP_CONFIG.SETTING_KEYS.TELEGRAM_CHAT_ID] || '').trim().replace(/^'/, '');
    if (!token || !chatId) return { success: false, error: 'กรุณาบันทึก Bot Token และ Chat ID ก่อนทดสอบ' };
    const school = escapeTelegramHtml_(settings[APP_CONFIG.SETTING_KEYS.SCHOOL_NAME] || APP_CONFIG.DEFAULTS.SCHOOL_NAME);
    const msg = '✅ <b>ทดสอบการเชื่อมต่อ Telegram สำเร็จ!</b>\n🏫 ' + school + '\n🕒 ' + Utilities.formatDate(new Date(), APP_CONFIG.TZ, 'dd/MM/yyyy HH:mm:ss') + ' น.';
    sendTelegramRaw_(token, chatId, msg);
    return { success: true, message: 'ส่งข้อความทดสอบไปยัง Telegram สำเร็จแล้ว' };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

function setupTelegramTriggerFromWeb(pin) {
  try {
    requireAdminPin_(pin);
    const settings = getSettingsMap_();
    const parsed = createDailyTrigger_('sendTelegramSummary', settings[APP_CONFIG.SETTING_KEYS.NOTIFY_TIME]);
    return { success: true, message: 'ตั้งเวลาแจ้งเตือน Telegram ทุกวันเวลาประมาณ ' + parsed.formatted + ' น. แล้ว', triggers: getManagedTriggersStatus_() };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

function setupDailySummaryTriggerFromWeb(pin) {
  try {
    requireAdminPin_(pin);
    const settings = getSettingsMap_();
    const parsed = createDailyTrigger_('saveDailySummary', settings[APP_CONFIG.SETTING_KEYS.SUMMARY_TIME]);
    return { success: true, message: 'ตั้งเวลาบันทึกสรุปรายวันทุกวันเวลาประมาณ ' + parsed.formatted + ' น. แล้ว', triggers: getManagedTriggersStatus_() };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

function clearAllTriggersFromWeb(pin) {
  try {
    requireAdminPin_(pin);
    const count = deleteManagedTriggers_();
    return { success: true, message: 'ยกเลิกการตั้งเวลาอัตโนมัติแล้ว ' + count + ' รายการ', triggers: getManagedTriggersStatus_() };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

function saveDailySummaryFromWeb(pin, targetDateStr) {
  try {
    requireAdminPin_(pin);
    return saveDailySummary(targetDateStr);
  } catch (e) {
    return { success: false, error: e.message };
  }
}

function clearTodayLogFromWeb(pin) {
  try {
    requireAdminPin_(pin);
    const deleted = deleteTodayLogRows_();
    return { success: true, message: 'ล้างข้อมูลสแกนวันนี้เรียบร้อย (' + deleted + ' รายการ)' };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

function clearAllLogFromWeb(pin, confirmWord) {
  try {
    requireAdminPin_(pin);
    if (String(confirmWord || '').trim().toUpperCase() !== 'DELETE') {
      return { success: false, error: 'กรุณาพิมพ์คำว่า DELETE เพื่อยืนยันการล้างข้อมูลทั้งหมด' };
    }
    const deleted = deleteAllLogRows_();
    return { success: true, message: 'ล้างประวัติการสแกนทั้งหมดเรียบร้อย (' + deleted + ' รายการ)' };
  } catch (e) {
    return { success: false, error: e.message };
  }
}
