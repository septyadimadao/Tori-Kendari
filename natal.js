/* Tema Natal. Mati sendiri mulai 1 Januari 2027 pukul 00.00 WITA; setelah itu tidak ada gambar Natal yang dimuat.
   Untuk memakainya lagi tahun depan, ubah tanggal di baris AKHIR. */
(() => {
  const MULAI = Date.parse("2026-12-01T00:00:00+08:00"), AKHIR = Date.parse("2027-01-01T00:00:00+08:00");
  const kini = Date.now(), akar = document.documentElement;
  if (kini < MULAI || kini >= AKHIR) return;
  akar.classList.add("natal");
  const buat = (tag, kelas, isi) => { const e = document.createElement(tag); e.className = kelas; e.innerHTML = isi || ""; return e; };
  const hiasan = [];
  const copot = () => { akar.classList.remove("natal"); hiasan.forEach(e => e.remove()); };
  document.addEventListener("DOMContentLoaded", () => {
    const pasang = (e, cara) => { hiasan.push(e); cara(e); };
    const kalung = buat("div", "n-kalung"); kalung.setAttribute("aria-hidden", "true");
    pasang(kalung, e => document.querySelector("main").prepend(e));
    const ajak = document.querySelector(".ajak");
    if (ajak) for (const s of ["kiri", "kanan"]) pasang(buat("span", "n-dahan " + s), e => ajak.prepend(e));
    const beranda = document.querySelector(".langit");
    if (!beranda) return;
    const kartu = buat("section", "n-ucapan", `<div class="wrap"><div class="n-kartu">
      <div class="n-teks"><h2>Selamat Natal <span class="rasp">dan Tahun Baru</span></h2>
      <p class="lead">Semoga hari-hari Anda hangat, manis, dan penuh kumpul keluarga. Temani dengan kue tori yang renyah di meja.</p>
      <div class="ctas"><a class="btn btn-rasp" href="#pilihan">Pilih kemasan<span class="pan" aria-hidden="true"><svg class="lc" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></a></div></div>
      <div class="n-adegan" aria-hidden="true"><i class="n-cahaya"></i><img class="n-pohon" src="natal/pohon.webp" width="760" height="1036" alt=""><img class="n-kado" src="natal/kado.webp" width="820" height="631" alt=""></div>
    </div></div>`);
    pasang(kartu, e => beranda.after(e));
    // kedalaman 3D: lapisan bergeser mengikuti kursor, dan mengikuti gulir di HP
    if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    const k = kartu.querySelector(".n-kartu"), atur = (x, y) => { k.style.setProperty("--x", x.toFixed(3)); k.style.setProperty("--y", y.toFixed(3)); };
    if (matchMedia("(hover:hover)").matches) {
      k.addEventListener("pointermove", e => { const r = k.getBoundingClientRect(); atur((e.clientX - r.left) / r.width * 2 - 1, (e.clientY - r.top) / r.height * 2 - 1); });
      k.addEventListener("pointerleave", () => atur(0, 0));
    } else addEventListener("scroll", () => { const r = k.getBoundingClientRect(), p = (r.top + r.height / 2) / innerHeight * 2 - 1; if (Math.abs(p) < 1.6) atur(p * .8, p * .5); }, {passive:true});
  });
  // halaman yang sedang terbuka saat tahun berganti juga kembali biasa
  const cek = () => { if (Date.now() >= AKHIR) { copot(); clearInterval(jam); } };
  const jam = setInterval(cek, 30000);
  document.addEventListener("visibilitychange", cek);
})();
