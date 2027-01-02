/* pembuka beranda: menembus awan Tugu MTQ, lalu logo berpindah dari tengah ke ujung menu */
(() => {
  const s = $("#pembuka"); if (!s) return;
  const akar = document.documentElement, layar = $(".buka-layar"), logo = $(".bk-logo"), tanda = $(".top .brand-mark");
  const kabur = v => v < 0 ? 0 : v > 1 ? 1 : v, halus = v => (v = kabur(v)) * v * (3 - 2 * v), lembut = v => v * v * v * (v * (v * 6 - 15) + 10);
  let kini = 0, raf = 0, lalu = 0, muncul = 0, pindah = 0; // muncul dan pindah berjalan menurut waktu, jadi logo tidak pernah berhenti di tengah jalan
  // ukuran dibaca sekali saja, bukan setiap layar digeser
  const hp = matchMedia("(max-width:900px)").matches, LEBIH = hp ? 140 : 0; // di HP pembuka 140px lebih tinggi dari layar
  // logo besar yang mengecil jadi 48px tampak bergerigi, jadi di tengah jalan digantikan salinan kecil yang tajam
  const kecil = hp && !tenang ? logo.cloneNode() : null; if (kecil) logo.after(kecil);
  let u = null; const ukur = () => { const r = tanda.getBoundingClientRect(); u = {w:layar.clientWidth, h:layar.clientHeight - LEBIH, x:r.left + r.width / 2, y:r.top + r.height / 2, l:r.width, logo:logo.offsetWidth, jarak:Math.max(1, s.offsetHeight - layar.offsetHeight)}; if (kecil) kecil.style.width = u.l * 2 + "px"; };
  // di HP tiap lapisan digeser langsung; lewat variabel CSS, seluruh isi pembuka dihitung ulang setiap layar digeser
  const e = q => $(q, layar), L = hp && !tenang && {surya:e(".bk-surya"), jauh:e(".bk-jauh"), tori:e(".bk-tori"), to:e(".bk-tori picture:first-child img"), ri:e(".bk-tori picture:last-child img"), tugu:e(".bk-tugu"), tengah:e(".bk-tengah"), depan:e(".bk-depan"), kendari:e(".bk-kendari"), kiri:e(".bk-kiri"), kanan:e(".bk-kanan"), gulir:e(".bk-gulir")};
  let dulu = -1;
  const lapis = (o, g, n) => {
    if (o === dulu) return; dulu = o; const h = u.h / 100, w = u.w / 100, f = v => v.toFixed(2) + "px", gs = (el, t, a) => { el.style.transform = t; if (a !== undefined) el.style.opacity = kabur(a).toFixed(3); };
    gs(L.surya, `translate(-50%,-50%) scale(${(1 + o * .4).toFixed(4)})`); gs(L.jauh, `translate(-50%,${f(o * -4 * h)}) scaleX(-1)`);
    gs(L.tori, `translate(-50%,calc(-50% + ${f(o * -7 * h)})) scale(${(1 + g * .35).toFixed(4)})`); gs(L.to, `translateX(${f(g * -34 * w)})`, 1.6 - g * 2.6); gs(L.ri, `translateX(${f(g * 34 * w)})`, 1.6 - g * 2.6);
    gs(L.tugu, `translateX(-35.3%) translateY(${f(g * 7 * h)}) scale(${(1 + g * .34).toFixed(4)})`, 2.2 - g * 3);
    gs(L.tengah, `translate(-50%,${f(n * -52 * h)}) scaleX(-1)`); gs(L.depan, `translate(-50%,${f(n * -64 * h)})`); gs(L.kendari, `translate(-50%,calc(-50% + ${f(g * 22 * h)}))`, 1 - g * 2);
    const s = (1 + g * .5).toFixed(4); gs(L.kiri, `translate(calc(-62% + ${f(g * -40 * w)}),${f(o * -10 * h)}) scale(${s})`); gs(L.kanan, `translate(calc(64% + ${f(g * 40 * w)}),${f(o * -10 * h)}) scale(-${s},${s})`); L.gulir.style.opacity = kabur(1 - o * 7).toFixed(3);
  };
  const pasang = () => {
    if (!u) { ukur(); dulu = -1; }
    const o = kini;
    const g = halus((o - .02) / .3), n = halus((o - .12) / .38) + kabur((o - .5) / .5) * .9;
    if (L) lapis(o, g, n); else {
    layar.style.setProperty("--o", o.toFixed(4));
    layar.style.setProperty("--g", g.toFixed(4));   // gerbang huruf membuka
    layar.style.setProperty("--n", n.toFixed(4)); }    // awan naik menutup layar
    const {w, h} = u, m = lembut(muncul), t = lembut(pindah), tiba = pindah === 1;
    const x = (u.x - w / 2) * t, y = h * .06 * (1 - m) + (u.y - h * .46) * t, skala = (.6 + .4 * m) * Math.pow(u.l / u.logo, t);
    const letak = `translate3d(-50%,-50%,0) translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) `;
    logo.style.transform = letak + `scale(${skala.toFixed(5)})`;
    // logo menu yang sama persis sudah ada di bawahnya sebelum logo terbang memudar
    logo.style.transition = tiba ? "opacity .3s .12s" : "none"; logo.style.opacity = tiba ? 0 : m;
    if (kecil) { const k = kabur((t - .55) / .2); kecil.style.transform = letak + `scale(${(skala * u.logo / (u.l * 2)).toFixed(5)})`; kecil.style.transition = logo.style.transition; kecil.style.opacity = tiba ? 0 : k * m; if (k === 1) { logo.style.transition = "none"; logo.style.opacity = 0; } }
    akar.classList.toggle("logo-terbang", !tiba); akar.classList.toggle("di-buka", pindah < .8); akar.classList.toggle("bening", pindah === 0);
  };
  const target = () => tenang ? (scrollY > innerHeight * .6 ? 1 : 0) : (u || ukur(), kabur(scrollY / u.jarak));
  const arah = () => [kini > .235 || pindah > 0 ? 1 : 0, kini > .46 && muncul > .7 ? 1 : 0];
  const menuju = (v, ke, d) => v < ke ? Math.min(ke, v + d) : Math.max(ke, v - d);
  // digulir cepat melewati pembuka (1) atau cepat kembali ke atas (-1): logo memudar di tempat, tidak terbang menimpa tulisan
  const loncat = t => t === 1 && pindah === 0 && muncul < 1 && kini > .235 ? 1 : t < .2 && kini < .235 && pindah > 0 ? -1 : 0;
  const maju = n => {
    const dt = Math.max(0, Math.min(34, n - lalu)); lalu = n; // waktu bingkai pertama bisa lebih awal dari lalu; tanpa batas 0 menu menyala sekejap
    const t = target(); kini += (t - kini) * (1 - Math.pow(.8, dt / 16.7)); if (Math.abs(t - kini) < .0008) kini = t;
    const pudar = loncat(t);
    if (pudar) { muncul = menuju(muncul, 0, dt / 180); if (pindah === 1 || muncul === 0) { muncul = pindah = pudar > 0 ? 1 : 0; } tanda.style.transition = "opacity .25s"; }
    else { tanda.style.transition = ""; const ke = arah(); if (!(t < .2 && pindah === 1)) pindah = menuju(pindah, ke[1], dt / (!hp || ke[1] === 0 ? 1150 : 1150 - 800 * kabur((t - .55) / .2))); muncul = menuju(muncul, ke[0], dt / 650); }
    pasang();
    const a = arah(); raf = kini === t && !loncat(t) && muncul === a[0] && pindah === a[1] ? 0 : requestAnimationFrame(maju);
  };
  const baca = () => { if (tenang) { kini = target(); muncul = pindah = kini; return pasang(); } if (!raf) { lalu = performance.now(); raf = requestAnimationFrame(maju); } };
  addEventListener("scroll", baca, {passive:true}); let lebar = innerWidth; addEventListener("resize", () => { if (hp && innerWidth === lebar) return; lebar = innerWidth; u = null; pasang(); baca(); });
  if ("IntersectionObserver" in window) new IntersectionObserver(e => s.classList.toggle("dekat", e[e.length - 1].isIntersecting), {rootMargin:"70% 0px"}).observe(s);
  kini = target(); if (kini > .46) muncul = pindah = 1; pasang();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { u = null; pasang(); });
  if (matchMedia("(hover:hover)").matches && !tenang) layar.addEventListener("pointermove", e => { layar.style.setProperty("--mx", (e.clientX / innerWidth * 2 - 1).toFixed(3)); layar.style.setProperty("--my", (e.clientY / innerHeight * 2 - 1).toFixed(3)); }, {passive:true});
})();

/* alasan memilih tori berganti sendiri, berhenti begitu pengunjung memilih */
(() => {
  const s = $("#rasa"); if (!s || tenang || !("IntersectionObserver" in window)) return;
  const t = $$(".r-pilih"), isi = $$(".r-isi");
  s.classList.add("otomatis");
  new IntersectionObserver(e => s.classList.toggle("jalan", e[e.length - 1].isIntersecting), {threshold:.35}).observe($(".r-daftar"));
  s.addEventListener("click", e => { if (e.target.closest(".r-pilih")) s.classList.remove("otomatis"); });
  s.addEventListener("animationend", e => {
    if (e.animationName !== "isi-garis" || !s.classList.contains("otomatis")) return;
    const k = (t.findIndex(b => b.classList.contains("on")) + 1) % t.length;
    t.forEach((b, i) => { b.classList.toggle("on", i === k); b.setAttribute("aria-pressed", i === k); }); isi.forEach((x, i) => x.classList.toggle("on", i === k));
  });
})();

/* ulasan berpindah sendiri tiap 2,5 detik; setelah disentuh menunggu sebentar lalu jalan lagi */
(() => {
  const g = $("#rvBeranda"); if (!g || tenang || !("IntersectionObserver" in window)) return;
  const JEDA = 2500, tetikus = matchMedia("(hover:hover) and (pointer:fine)").matches;
  let tampak = false, berikut = 0, gulir = 0;
  const tunda = () => { berikut = Date.now() + 4000; };
  ["pointerdown", "touchstart", "touchend", "keydown"].forEach(n => g.addEventListener(n, tunda, {passive:true})); $("#rvPanah").addEventListener("click", tunda);
  g.addEventListener("wheel", e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) tunda(); }, {passive:true});
  addEventListener("scroll", () => { gulir = Date.now(); }, {passive:true}); // jangan berebut dengan jari yang sedang menggulir halaman
  new IntersectionObserver(e => { const t = e[e.length - 1].isIntersecting; if (t && !tampak) berikut = Date.now() + JEDA; tampak = t; }, {threshold:.35}).observe(g);
  setInterval(() => {
    const kini = Date.now();
    if (!tampak || document.hidden || kini < berikut || kini - gulir < 250 || tetikus && g.matches(":hover") || g.children.length < 2 || document.body.classList.contains("cart-open")) return;
    const sisa = g.scrollWidth - g.clientWidth; if (sisa < 4) return;
    berikut = kini + JEDA;
    g.scrollTo({left: g.scrollLeft > sisa - 8 ? 0 : g.scrollLeft + g.children[1].offsetLeft - g.children[0].offsetLeft, behavior:"smooth"});
  }, 200);
})();
