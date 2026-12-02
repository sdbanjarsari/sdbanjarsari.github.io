/* ============================================================
   Papan peringkat "Cermat Menyusun" — dipakai bersama oleh
   menu Zona Seru (index.html) dan gamenya (cermat-menyusun.html).

   Data disimpan di Google Spreadsheet lewat Apps Script
   (file apps-script-cermat.gs). Alamat API-nya ada di API_SHEET
   di bawah. Kalau internet mati / alamat salah, halaman tetap
   jalan memakai simpanan sementara di browser (localStorage).

   Reset tampilan tiap 3 bulan (kuartal). Skor kuartal lama
   tidak ditampilkan; baris spreadsheet lebih tua dari 6 bulan
   dibuang otomatis oleh Apps Script.
   ============================================================ */
(function () {
  "use strict";

  // ⬇️ ALAMAT WEB APP APPS SCRIPT (yang berakhiran /exec)
  var API_SHEET = "https://script.google.com/macros/s/AKfycbzzBtScyF24nvtop0UtZB2kD5xYxud7plwb2v3LicgNq0uG8K2V-EiMZQEJXfK8yOjj/exec";

  var KUNCI = "zona-seru-cermat-rank-v2"; // salinan sementara daftar skor
  var KUNCI_ID = "zona-seru-identitas";   // ingat nama, kelas & sekolah
  var MAKS = 200;                         // maksimal skor yang disimpan

  var NAMA_BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
                    "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

  function dua(n) { return n < 10 ? "0" + n : "" + n; }

  /* ---------- 1. Kuartal (periode 3 bulan) ---------- */

  // Contoh hasil: "2026-Q4" (Oktober–Desember 2026)
  function periodeDari(tanggal) {
    var d = tanggal ? new Date(tanggal) : new Date();
    if (isNaN(d.getTime())) d = new Date();
    var kuartal = Math.floor(d.getMonth() / 3) + 1;
    return d.getFullYear() + "-Q" + kuartal;
  }

  function labelPeriode(p) {
    p = p || periodeDari();
    var tahun = p.slice(0, 4);
    var q = parseInt(p.slice(6), 10) || 1;
    var bulanAwal = (q - 1) * 3;
    return "Kuartal " + q + " " + tahun + " (" +
      NAMA_BULAN[bulanAwal] + "–" + NAMA_BULAN[bulanAwal + 2] + ")";
  }

  // Tanggal 1 pada awal kuartal berikutnya = saat peringkat "reset"
  function resetBerikutnya() {
    var d = new Date();
    var q = Math.floor(d.getMonth() / 3) + 1;
    return new Date(d.getFullYear(), q * 3, 1);
  }

  function tanggalResetTeks() {
    var d = resetBerikutnya();
    return d.getDate() + " " + NAMA_BULAN[d.getMonth()] + " " + d.getFullYear();
  }

  /* ---------- 2. Baca / tulis salinan di browser ---------- */

  function baca() {
    try {
      var data = JSON.parse(localStorage.getItem(KUNCI) || "[]");
      return Array.isArray(data) ? data : [];
    } catch (e) {
      return [];
    }
  }

  function tulis(daftar) {
    try { localStorage.setItem(KUNCI, JSON.stringify(daftar)); } catch (e) {}
  }

  function urut(a, b) {
    if (b.skor !== a.skor) return b.skor - a.skor;          // skor tertinggi dulu
    if ((b.benar || 0) !== (a.benar || 0)) return (b.benar || 0) - (a.benar || 0);
    return new Date(a.tanggal) - new Date(b.tanggal);        // yang lebih dulu menang
  }

  function rapikan(e) {
    return {
      nama: String(e.nama || "Tanpa Nama").slice(0, 40),
      kelas: String(e.kelas || "").slice(0, 10),
      sekolah: String(e.sekolah || "-").slice(0, 60),
      skor: Number(e.skor) || 0,
      benar: Number(e.benar) || 0,
      salah: Number(e.salah) || 0,
      timeout: Number(e.timeout) || 0,
      total: Number(e.total) || 0,
      tanggal: e.tanggal || new Date().toISOString(),
      periode: e.periode || periodeDari(e.tanggal)
    };
  }

  function apiAktif() { return /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/.test(API_SHEET); }

  /* ---------- 3. Simpan skor & ambil peringkat ---------- */

  // entri: { nama, kelas, sekolah, skor, benar, salah, timeout, total }
  // cb(posisi) dipanggil setelah data dari spreadsheet (kalau ada) masuk.
  function simpan(entri, cb) {
    var periode = periodeDari();
    var baru = rapikan({
      nama: entri.nama, kelas: entri.kelas, sekolah: entri.sekolah,
      skor: entri.skor, benar: entri.benar, salah: entri.salah,
      timeout: entri.timeout, total: entri.total,
      tanggal: new Date().toISOString(), periode: periode
    });

    // 1. Simpan dulu di perangkat, biar langsung kelihatan walau
    //    internet lambat atau mati.
    var daftar = baca().filter(function (e) { return e.periode === periode; });
    daftar.push(baru);
    daftar.sort(urut);
    daftar = daftar.slice(0, MAKS);
    tulis(daftar);

    var posisiLokal = daftar.indexOf(baru) + 1 || daftar.length;

    if (!apiAktif()) {
      if (cb) cb(posisiLokal);
      return posisiLokal;
    }

    // 2. Kirim ke spreadsheet. Konten dikirim sebagai teks biasa
    //    supaya browser tidak perlu izin tambahan (CORS).
    var isi = {
      nama: baru.nama, kelas: baru.kelas, sekolah: baru.sekolah,
      skor: baru.skor, benar: baru.benar, salah: baru.salah,
      timeout: baru.timeout, total: baru.total, periode: baru.periode
    };

    fetch(API_SHEET, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(isi)
    }).catch(function () {}).then(function () {
      // 3. Ambil ulang peringkat lengkap, lalu hitung posisi sebenarnya.
      segarkan(function (ok) {
        if (!cb) return;
        if (!ok) { cb(posisiLokal); return; }
        var semua = ambil(MAKS);
        var pos = 0;
        for (var i = 0; i < semua.length; i++) {
          if (semua[i].nama === baru.nama && semua[i].skor === baru.skor) { pos = i + 1; break; }
        }
        cb(pos || posisiLokal);
      });
    });

    return posisiLokal;
  }

  function ambil(batas) {
    var periode = periodeDari();
    var daftar = baca()
      .filter(function (e) { return e.periode === periode; })
      .sort(urut);
    return batas ? daftar.slice(0, batas) : daftar;
  }

  // Ambil peringkat terbaru dari spreadsheet. cb(ok, daftar)
  function segarkan(cb) {
    if (!apiAktif() || !window.fetch) { if (cb) cb(false); return; }
    var periode = periodeDari();
    var url = API_SHEET + "?periode=" + encodeURIComponent(periode) +
              "&batas=" + MAKS + "&_=" + new Date().getTime();

    fetch(url, { method: "GET", cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok || !Array.isArray(j.daftar)) throw new Error("balasan aneh");
        var daftar = j.daftar
          .map(rapikan)
          .filter(function (e) { return e.periode === periode; })
          .sort(urut)
          .slice(0, MAKS);
        tulis(daftar);
        if (cb) cb(true, daftar);
      })
      .catch(function () { if (cb) cb(false); });
  }

  function jumlah() {
    return ambil().length;
  }

  /* ---------- 4. Ingat identitas pemain ---------- */

  function ambilIdentitas() {
    try {
      var d = JSON.parse(localStorage.getItem(KUNCI_ID) || "{}");
      return { nama: d.nama || "", sekolah: d.sekolah || "", kelas: d.kelas || "" };
    } catch (e) {
      return { nama: "", sekolah: "", kelas: "" };
    }
  }

  function simpanIdentitas(nama, sekolah, kelas) {
    try {
      localStorage.setItem(KUNCI_ID, JSON.stringify({
        nama: String(nama || "").trim().slice(0, 40),
        sekolah: String(sekolah || "").trim().slice(0, 60),
        kelas: String(kelas || "").trim().slice(0, 10)
      }));
    } catch (e) {}
  }

  /* ---------- 5. Tanggal & bantuan tampilan ---------- */

  function tanggalTeks(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "-";
    return d.getDate() + " " + NAMA_BULAN[d.getMonth()] + " " + d.getFullYear() +
      " " + dua(d.getHours()) + ":" + dua(d.getMinutes());
  }

  window.CCRank = {
    periodeDari: periodeDari,
    labelPeriode: labelPeriode,
    resetBerikutnya: resetBerikutnya,
    tanggalResetTeks: tanggalResetTeks,
    simpan: simpan,
    ambil: ambil,
    segarkan: segarkan,
    jumlah: jumlah,
    ambilIdentitas: ambilIdentitas,
    simpanIdentitas: simpanIdentitas,
    tanggalTeks: tanggalTeks
  };
})();
