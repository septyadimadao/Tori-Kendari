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
    const ajak = document.querySelector(".ajak");
    if (ajak) for (const s of ["kiri", "kanan"]) pasang(buat("span", "n-dahan " + s), e => ajak.prepend(e));
    // adegan malam Natal di kepala halaman: selalu di belakang tulisan
    const kepala = document.querySelector(".panggung,.page-first"); if (!kepala) return;
    const rumah = kepala.matches(".panggung"), hp = matchMedia("(max-width:900px)").matches;
    const LAMPU = [[55,22.7],[45.9,21.2],[61.2,31.7],[51.8,30.9],[42.1,29.8],[63.1,40.4],[50,39.7],[37.6,38.3],[70,49.1],[55.9,49.2],[39,47.9],[71.5,58],[53.5,58.3],[34,56.6],[78.9,66.1],[62,67.7],[38.2,66.6],[80.5,75.3],[59.2,77.2],[32.6,75.5],[69.8,86.3],[39.8,86],[22.9,73.4]];
    // [gambar, lebar/tinggi, letak %, tinggi, kaki, kedalaman, kelas]
    const BENDA = hp ? [["pinus",.564,30,.42,.5,-3,"jauh"],["pinus",.564,58,.34,.52,-3,"jauh"],["salju",.82,11,.36,.14,6,"boneka"],["kado",1.3,66,.22,.08,8,"kado"],["pohon",.734,88,.62,.12,7,"lampu"]]
      : rumah ? [["pinus",.564,35,.42,.6,-5,"jauh"],["pinus",.564,41,.3,.62,-5,"jauh"],["pinus",.564,60,.34,.62,-5,"jauh"],["pinus",.564,74,.44,.6,-5,"jauh"],...(innerWidth > 1360 ? [["pinus",.564,2,.6,.3,7,""]] : []),["salju",.82,49,.44,.14,12,"boneka"],["pohon",.734,94.5,1,.1,14,"lampu"],["kado",1.3,83,.33,.08,18,"kado"]]
      : [["pinus",.564,56,.42,.55,-4,"jauh"],["pinus",.564,72,.36,.55,-4,"jauh"],["pinus",.564,64,.6,.3,6,""],["salju",.82,95,.5,.16,12,"boneka"],["pohon",.734,84,.98,.12,12,"lampu"],["kado",1.3,75,.26,.08,15,"kado"]];
    const dunia = buat("div", "n-dunia", `<i class="n-bintang"></i><i class="n-bulan"></i><div class="n-jalur"><div class="n-santa"><img src="natal/santa.webp" width="820" height="305" alt=""></div></div>
      <svg class="n-bukit" viewBox="0 0 1440 200" preserveAspectRatio="none"><defs><linearGradient id="nb1" x2="0" y2="1"><stop stop-color="#7C3B5C"/><stop offset="1" stop-color="#4A1F42"/></linearGradient><linearGradient id="nb2" x2="0" y2="1"><stop stop-color="#E9C3BE"/><stop offset=".6" stop-color="#A8647C"/><stop offset="1" stop-color="#7C3F62"/></linearGradient><linearGradient id="nb3" x2="0" y2="1"><stop stop-color="#FFFDFB"/><stop offset="1" stop-color="#F3D9D3"/></linearGradient></defs><path fill="url(#nb1)" opacity=".85" d="M0 62C160 18 330 74 520 44S880 10 1080 48 1330 22 1440 40V200H0z"/><path fill="url(#nb2)" d="M0 104C220 58 420 122 690 92S1130 62 1440 100V200H0z"/><path fill="url(#nb3)" d="M0 142C190 108 360 156 600 138S980 112 1180 134 1360 146 1440 130V200H0z"/></svg>`
      + BENDA.map((b, i) => `<div class="n-benda ${b[6]}" style="--r:${b[1]};--x:${b[2]}%;--t:${b[3]};--b:${b[4]};--d:${b[5]};--j:-${(i * 1.7 % 7).toFixed(1)}s"><div><img src="natal/${b[0]}.webp" alt="">${b[6] === "lampu" ? '<i class="n-sinar"></i>' + LAMPU.map((l, k) => `<i class="n-lampu" style="left:${l[0]}%;top:${l[1]}%;animation-delay:-${(k * 7 % 19) / 10}s"></i>`).join("") : ""}</div></div>`).join(""));
    dunia.setAttribute("aria-hidden", "true");
    pasang(dunia, e => rumah ? kepala.querySelector(".l-isi").before(e) : kepala.prepend(e));
    if (rumah) {
      pasang(buat("p", "n-salam", '<svg width="18" height="18" viewBox="0 0 24 24" fill="#FFC94D" aria-hidden="true"><path d="M12 0c1 7 5 11 12 12-7 1-11 5-12 12-1-7-5-11-12-12C7 11 11 7 12 0z"/></svg>Selamat Natal dan Tahun Baru 2027'), e => kepala.querySelector(".l-teks").prepend(e));
      const jalur = () => { const m = kepala.querySelector(".meja"); dunia.style.setProperty("--jy", m.offsetTop + 34 + "px"); };
      jalur(); addEventListener("resize", jalur); addEventListener("load", jalur);
    } else if (matchMedia("(hover:hover) and (prefers-reduced-motion:no-preference)").matches) kepala.addEventListener("pointermove", e => { dunia.style.setProperty("--mx", (e.clientX / innerWidth * 2 - 1).toFixed(3)); dunia.style.setProperty("--my", (e.clientY / innerHeight * 2 - 1).toFixed(3)); }, {passive:true});
    // hemat baterai: berhenti bergerak saat tidak terlihat
    if ("IntersectionObserver" in window) new IntersectionObserver(es => dunia.classList.toggle("diam", !es[0].isIntersecting)).observe(kepala);
  });
  // halaman yang sedang terbuka saat tahun berganti juga kembali biasa
  const cek = () => { if (Date.now() >= AKHIR) { copot(); clearInterval(jam); } };
  const jam = setInterval(cek, 30000);
  document.addEventListener("visibilitychange", cek);
})();
