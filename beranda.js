/* pembuka beranda: menembus awan Tugu MTQ, lalu logo terbang ke menu */
(() => {
  const s = $("#pembuka"); if (!s) return;
  const akar = document.documentElement, layar = $(".buka-layar"), logo = $(".bk-logo"), tanda = $(".top .brand-mark");
  const kabur = v => v < 0 ? 0 : v > 1 ? 1 : v, halus = v => (v = kabur(v)) * v * (3 - 2 * v);
  let kini = 0, raf = 0;
  const pasang = () => {
    const o = kini, w = layar.clientWidth, h = layar.clientHeight, b = logo.offsetWidth;
    layar.style.setProperty("--o", o.toFixed(4));
    layar.style.setProperty("--g", halus((o - .04) / .5).toFixed(4));   // gerbang huruf membuka
    layar.style.setProperty("--n", (halus((o - .12) / .38) + kabur((o - .5) / .5) * .9).toFixed(4));    // awan naik menutup layar
    // logo: muncul dari awan, membesar, lalu masuk ke tempat logo di menu
    const m = halus((o - .16) / .24), t = halus((o - .48) / .3), r = tanda.getBoundingClientRect(), skala = r.width / b;
    const x = (r.left + r.width / 2 - w / 2) * t, y = (h * .1) * (1 - m) + (r.top + r.height / 2 - h * .46) * t;
    logo.style.opacity = kabur((o - .16) / .1);
    logo.style.transform = `translate(-50%,-50%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${((.35 + .65 * m) * (1 - t) + skala * t).toFixed(4)})`;
    akar.classList.toggle("di-buka", o < .78); akar.classList.toggle("bening", o < .36);
    logo.style.visibility = o < .78 && o > .16 ? "visible" : "hidden";
  };
  const target = () => tenang ? (scrollY > innerHeight * .6 ? 1 : 0) : kabur(scrollY / Math.max(1, s.offsetHeight - layar.offsetHeight));
  const maju = () => { const t = target(); kini += (t - kini) * .2; if (Math.abs(t - kini) < .0008) kini = t; pasang(); raf = kini === t ? 0 : requestAnimationFrame(maju); };
  const baca = () => { if (!raf) raf = requestAnimationFrame(maju); };
  addEventListener("scroll", baca, {passive:true}); addEventListener("resize", () => { pasang(); baca(); });
  kini = target(); pasang();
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

/* ulasan bergeser sendiri tiap 3,5 detik, berhenti saat disentuh */
(() => {
  const g = $("#rvBeranda"); if (!g || tenang || !("IntersectionObserver" in window)) return;
  let tampak = false, diam = 0;
  const jeda = () => { diam = Date.now() + 9000; };
  ["pointerdown", "wheel", "touchstart", "keydown", "focusin"].forEach(n => $("#ulasanBeranda").addEventListener(n, jeda, {passive:true}));
  new IntersectionObserver(e => { tampak = e[e.length - 1].isIntersecting; }, {threshold:.6}).observe(g);
  setInterval(() => {
    if (!tampak || document.hidden || Date.now() < diam || g.matches(":hover") || g.children.length < 2) return;
    const sisa = g.scrollWidth - g.clientWidth; if (sisa < 4) return;
    g.scrollTo({left: g.scrollLeft > sisa - 8 ? 0 : g.scrollLeft + g.children[1].offsetLeft - g.children[0].offsetLeft, behavior:"smooth"});
  }, 3500);
})();
