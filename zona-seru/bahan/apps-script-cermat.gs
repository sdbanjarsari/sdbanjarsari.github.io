/* ============================================================
   APPS SCRIPT — "database" Google Spreadsheet untuk
   papan peringkat game Cermat Menyusun.

   CARA PASANG (sekali saja, ±5 menit):
   1. Buka https://sheets.new → beri nama, misal "Ranking Cermat".
   2. Menu Extensions / Ekstensi → Apps Script.
   3. Hapus semua isi file Code.gs, tempel SELURUH isi file ini,
      lalu klik Save (💾).
   4. Klik Deploy → New deployment → pilih "Web app".
        - Execute as        : Me (akun kamu)
        - Who has access    : Anyone   ← bukan "Anyone with Google account"
      Klik Deploy → Authorize access → pilih akun → Advanced →
      "Go to ... (unsafe)" → Allow.
   5. Salin URL yang berakhiran /exec. URL itu yang dipakai
      halaman web untuk menyimpan & menampilkan skor.

   CATATAN PENTING
   - Baris pertama sheet otomatis dibuat: Tanggal | Nama | Kelas |
     Sekolah | Skor | Benar | Salah | Telat | Total | Periode.
   - Skor lama (> BULAN_SIMPAN bulan) dihapus otomatis setiap ada
     kiriman skor baru. Tidak perlu cron, tidak perlu buka sheet.
   - Kalau mau langsung bersihkan sekarang: pilih fungsi
     "bersihkanSekarang" di editor Apps Script lalu klik Run.
   - Kalau kode ini kamu ubah, wajib Deploy → Manage deployments →
     Edit (✏️) → Version: New version → Deploy. Kalau tidak, web
     masih memakai kode lama.
   ============================================================ */

// Berapa bulan data disimpan di spreadsheet. 6 = dua kuartal.
var BULAN_SIMPAN = 6;

// Nama sheet (tab) di dalam file. Dibuat otomatis kalau belum ada.
var NAMA_SHEET = 'Ranking';

var KEPALA = ['Tanggal', 'Nama', 'Kelas', 'Sekolah',
              'Skor', 'Benar', 'Salah', 'Telat', 'Total', 'Periode'];

// Cadangan: kalau konstanta di atas tidak ikut ter-tempel, tetap jalan.
function bulanSimpan_() {
  return (typeof BULAN_SIMPAN === 'number' && BULAN_SIMPAN > 0) ? BULAN_SIMPAN : 6;
}

function namaSheet_() {
  return (typeof NAMA_SHEET === 'string' && NAMA_SHEET) ? NAMA_SHEET : 'Ranking';
}

function kepala_() {
  return (typeof KEPALA !== 'undefined' && KEPALA && KEPALA.length) ? KEPALA :
    ['Tanggal', 'Nama', 'Kelas', 'Sekolah', 'Skor', 'Benar', 'Salah', 'Telat', 'Total', 'Periode'];
}

function getSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(namaSheet_());
  if (!sh) {
    sh = ss.insertSheet(namaSheet_());
  }
  if (sh.getLastRow() === 0) {
    var kepala = kepala_();
    sh.appendRow(kepala);
    sh.getRange(1, 1, 1, kepala.length).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function json_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/* ---------- BACA: daftar peringkat ---------- */
function doGet(e) {
  var sh = getSheet();
  var periode = (e && e.parameter && e.parameter.periode) || '';
  var batas = Number((e && e.parameter && e.parameter.batas) || 50) || 50;

  var data = sh.getDataRange().getValues();
  data.shift(); // buang baris judul

  var daftar = data.filter(function (r) { return r[1]; }).map(function (r) {
    return {
      tanggal: r[0] instanceof Date ? r[0].toISOString() : String(r[0] || ''),
      nama: String(r[1] || ''),
      kelas: String(r[2] || ''),
      sekolah: String(r[3] || ''),
      skor: Number(r[4]) || 0,
      benar: Number(r[5]) || 0,
      salah: Number(r[6]) || 0,
      timeout: Number(r[7]) || 0,
      total: Number(r[8]) || 0,
      periode: String(r[9] || '')
    };
  });

  if (periode) {
    daftar = daftar.filter(function (d) { return d.periode === periode; });
  }

  daftar.sort(function (a, b) {
    if (b.skor !== a.skor) return b.skor - a.skor;
    if (b.benar !== a.benar) return b.benar - a.benar;
    return new Date(a.tanggal) - new Date(b.tanggal);
  });

  return json_({ ok: true, daftar: daftar.slice(0, batas) });
}

/* ---------- TULIS: simpan satu skor ---------- */
function doPost(e) {
  var isi = {};
  try {
    // Halaman web mengirim body sebagai teks (text/plain) supaya
    // browser tidak minta izin tambahan (CORS preflight).
    isi = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return json_({ ok: false, pesan: 'Data tidak terbaca.' });
  }

  if (!isi.nama || !isi.periode) {
    return json_({ ok: false, pesan: 'Nama dan periode wajib ada.' });
  }

  var sh = getSheet();
  sh.appendRow([
    new Date(),
    String(isi.nama).slice(0, 40),
    String(isi.kelas || '').slice(0, 10),
    String(isi.sekolah || '').slice(0, 60),
    Number(isi.skor) || 0,
    Number(isi.benar) || 0,
    Number(isi.salah) || 0,
    Number(isi.timeout) || 0,
    Number(isi.total) || 0,
    String(isi.periode)
  ]);

  hapusDataLama();

  return json_({ ok: true });
}

/* ---------- HAPUS OTOMATIS DATA LAMA ---------- */
function hapusDataLama() {
  var sh = getSheet();
  var last = sh.getLastRow();
  if (last < 2) return 0;

  var batas = new Date();
  batas.setMonth(batas.getMonth() - bulanSimpan_());

  var tanggal = sh.getRange(2, 1, last - 1, 1).getValues();
  var buang = [];
  for (var i = 0; i < tanggal.length; i++) {
    var t = tanggal[i][0];
    if (t instanceof Date && t < batas) buang.push(i + 2);
  }

  // Hapus dari bawah ke atas supaya nomor baris tidak bergeser.
  for (var j = buang.length - 1; j >= 0; j--) {
    sh.deleteRow(buang[j]);
  }
  return buang.length;
}

// Jalankan manual kapan pun (Run → bersihkanSekarang).
function bersihkanSekarang() {
  var n = hapusDataLama();
  SpreadsheetApp.getUi().alert('Selesai. ' + n + ' baris lama dihapus.');
}
