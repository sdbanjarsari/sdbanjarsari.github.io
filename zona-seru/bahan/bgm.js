/* ============================================================
   Musik latar Zona Seru — satu file untuk semua halaman.
   Pasang di halaman lain cukup: <script src="bgm.js"></script>
   (dari halaman menu: <script src="bahan/bgm.js"></script>)

   Pilih lagu per halaman lewat atribut data-lagu:
     <script src="bgm.js" data-lagu="bgm2.mp3"></script>
   Kalau tidak ditulis, otomatis memakai bgm.mp3.
   Lagu ada di folder yang sama dengan file ini.

   Halaman yang sudah punya tombol suara sendiri bisa mematikan
   tombol musik melayang: data-tombol="tidak".
   ============================================================ */
(function () {
  var me = document.currentScript || document.querySelector('script[src*="bgm.js"]');
  if (!me) return;

  var lagu = (me.dataset && me.dataset.lagu) || "bgm.mp3";
  var url = new URL(lagu, me.src).href;       // cari lagu di sebelah file ini
  var KEY = "zona-seru-muted";                // ingat pilihan siswa (ingat: browser, bukan server)
  var pakaiTombol = !(me.dataset && me.dataset.tombol === "tidak");

  var audio = new Audio(url);
  audio.loop = true;
  audio.preload = "auto";
  audio.volume = 0.25; // pelan, biar tidak menutupi suara kuis

  var muted = false;
  try { muted = localStorage.getItem(KEY) === "1"; } catch (e) {}

  // --- gaya tombol (disuntik lewat JS biar tidak perlu ubah CSS tiap halaman) ---
  var style = document.createElement("style");
  style.textContent =
    "#bgm-btn{position:fixed;right:14px;bottom:14px;z-index:9999;width:52px;height:52px;" +
    "border:3px solid #2b2350;border-radius:50%;background:#fff;color:#2b2350;" +
    "font-size:1.35rem;line-height:1;padding:0;cursor:pointer;display:grid;place-items:center;" +
    "box-shadow:3px 3px 0 #2b2350}" +
    "#bgm-btn:active{transform:translate(2px,2px);box-shadow:1px 1px 0 #2b2350}" +
    "#bgm-btn:focus-visible{outline:3px solid #2b2350;outline-offset:3px}" +
    "@media(max-width:520px){#bgm-btn{width:46px;height:46px;font-size:1.2rem}}";
  document.head.appendChild(style);

  var btn = null;
  if (pakaiTombol) {
    btn = document.createElement("button");
    btn.id = "bgm-btn";
    btn.type = "button";
    document.body.appendChild(btn);
  }

  function paint() {
    if (!btn) return;
    btn.textContent = muted ? "🔇" : "🔊";
    btn.setAttribute("aria-label", muted ? "Nyalakan musik" : "Matikan musik");
    btn.title = muted ? "Nyalakan musik" : "Matikan musik";
  }

  function play() {
    if (muted) return;
    var p = audio.play();
    if (p && p.catch) p.catch(function () { /* diblokir browser: nanti nyala sendiri saat klik pertama */ });
  }

  function setMuted(v) {
    muted = !!v;
    try { localStorage.setItem(KEY, muted ? "1" : "0"); } catch (err) {}
    if (muted) audio.pause(); else play();
    paint();
    return muted;
  }

  // Browser (terutama Chrome) hanya mengizinkan suara SETELAH ada klik.
  // Jadi begitu siswa klik/tekan tombol apa pun, musik langsung jalan.
  function unlock() {
    play();
    document.removeEventListener("pointerdown", unlock);
    document.removeEventListener("keydown", unlock);
    document.removeEventListener("touchstart", unlock);
  }
  document.addEventListener("pointerdown", unlock);
  document.addEventListener("keydown", unlock);
  document.addEventListener("touchstart", unlock);

  // Kalau siswa pindah tab / pindah aplikasi, musik otomatis berhenti dulu.
  // Begitu halaman ini dibuka lagi, musik jalan lagi (kalau tidak di-mute).
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) audio.pause();
    else play();
  });
  window.addEventListener("pagehide", function () { audio.pause(); });

  if (btn) {
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      setMuted(!muted);
    });
  }

  // Halaman yang menyembunyikan tombol melayang tetap bisa mengatur musik.
  window.BGM = {
    isMuted: function () { return muted; },
    setMuted: setMuted,
    toggle: function () { return setMuted(!muted); },
    play: play,
    pause: function () { audio.pause(); }
  };

  paint();
  play(); // coba sekali; kalau diblokir, tidak apa-apa (nyala saat klik pertama)
})();
