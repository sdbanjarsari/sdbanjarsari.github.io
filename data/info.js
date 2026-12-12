// ╔══════════════════════════════════════════════════╗
// ║  INFO.JS — Profil & Identitas Sekolah            ║
// ║  Edit file ini untuk mengubah info sekolah       ║
// ╚══════════════════════════════════════════════════╝

const INFO_SEKOLAH = {
  nama:         "SD Negeri Banjarsari",
  npsn:         "20502407",                        
  alamat:       "Banjarsari, Kec. Buduran, Kabupaten Sidoarjo, Jawa Timur 61252",
  kecamatan:    "Buduran",
  kabupaten:    "Sidoarjo",
  provinsi:     "Jawa Timur",
  kode_pos:     "61252",
  telp:         "-",                         // isi nomor telepon/WA
  email:        "sdnbanjarsari55@gmail.com",                         // isi email sekolah
  tahun_berdiri:"1982",                         // isi tahun berdiri
  akreditasi:   "TERAKREDITASI",                        // isi akreditasi: A / B / C
  status:       "Negeri",
        // dibawah ini buat highlight atas sendiri!!!
  banner_pengumuman: "Penerimaan Peserta Didik Baru (PPDB) 2026/2027 akan segera dibuka! Pantau terus halaman ini.",
};

const VISI =
  "Terwujudnya Generasi yang Beriman dan Bertaqwa, Berkarakter, Berilmu serta peduli Lingkungan";

const MISI = [
  "Meningkatkan keimanan dan ketaqwaan kepada tuhan yang maha esa.",
  "Mengembangkan pendidikan karakter profil pelajar pancasila",
  "Melaksanakan pembelajaran berbasis pengetahuan dan keterampilan.",
  "Menumbuhkan kesadaran peduli lingkungan",
];

const SEJARAH =
  "SD Negeri Banjarsari merupakan sekolah dasar negeri yang berlokasi di wilayah Banjarsari, " +
  "Kecamatan Buduran, Kabupaten Sidoarjo, Jawa Timur. Sekolah ini berkomitmen dalam membentuk " +
  "generasi penerus bangsa yang berkarakter dan berprestasi.";
  // Ganti teks di atas dengan sejarah lengkap sekolah.

// ── PENGUMUMAN ─────────────────────────────────────
// Tambah / hapus pengumuman di sini.
// Format: { tanggal: "DD Mon", judul, isi }
const PENGUMUMAN = [
  
  {
    tanggal: "14 Des 2026",
    judul:   "Libur siswa",
    isi:     "libur? hihu 🙂‍↔️",
  },
  {
    tanggal: "21 Des 2026",
    judul:   "Rapotan semester gasal tahun ajaran 2026/2027",
    isi:     "pengambilan hasil evaluasi belajar siswa semester 1 tahun 2026/2027",
  },
    {
    tanggal: "23 Des 2026",
    judul:   "LIBUR siswa",
    isi:     "liburan telah tiba!!! libur siswa semester 1 tahun 2026/2027",
  },
    {
    tanggal: "5 Jan 2026",
    judul:   "Masuk sekolah semester Genap tahun 2026/2027",
    isi:     "yay, ketemu guru dan teman sekolah lagi!!",
  },
];
