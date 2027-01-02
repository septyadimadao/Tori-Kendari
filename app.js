/* =========================================================
   DATA TOKO — ubah bagian ini saja untuk menyesuaikan website
   ========================================================= */
const DATA = {
  nama: "Tori Kendari",
  wa: "6282255871937",              // nomor WhatsApp toko (0822-5587-1937), format 62xxxx tanpa + dan spasi
  email: "septyadimadao07@gmail.com",
  // jam buka per hari (0 = Minggu). null = tutup
  jam: [["08:00","20:00"],["08:00","20:00"],["08:00","20:00"],["08:00","20:00"],["08:00","20:00"],["08:00","20:00"],["08:00","20:00"]]
};

// Produk. foto: isi dengan nama file di folder foto/, misalnya "foto/mika-1kg.jpg". Kosong = pakai ilustrasi
const MENU = [
  {id:"t250", nama:"Kue Tori 250 g", desc:"Kue tori bertabur wijen dalam pouch bening dengan penutup klip.", harga:30000, unit:"/ 250 g", label:"Kue Tori pouch 250 g", berat:.25, ikon:"tori", foto:"foto/pouch-250g.jpg", badge:"Baru", poin:["Pouch bening dengan klip","Bertabur wijen, manis gula aren","Pas untuk mencoba dulu"]},
  {id:"t500", nama:"Kue Tori 500 g", desc:"Kue tori bertabur wijen dengan manisnya gula aren, dalam kemasan mika setengah kilo.", harga:50000, unit:"/ 500 g", label:"Kue Tori mika 500 g", berat:.5, ikon:"tori", foto:"foto/mika-500g.jpg", badge:"Favorit", poin:["Kemasan mika bening","Bertabur wijen, manis gula aren","Pas untuk camilan di rumah"]},
  {id:"t1kg", nama:"Kue Tori 1 kg", desc:"Kemasan mika 1 kg, pas untuk keluarga, acara dan oleh-oleh.", harga:95000, unit:"/ 1 kg", label:"Kue Tori mika 1 kg", berat:1, ikon:"kotak", foto:"foto/mika-1kg-jelas.jpg", badge:"Lebih hemat", hemat:"Hemat Rp 5.000", poin:["Kemasan mika bening","Bertabur wijen, manis gula aren","Pas untuk keluarga, acara dan oleh-oleh"]}
];

/* ========================================================= */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const rp = n => "Rp " + n.toLocaleString("id-ID");
const esc = t => String(t).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const waBase = "https://wa.me/" + DATA.wa;
const HARI = ["Minggu","Senin","Selasa","Rabu","Kamis","Jumat","Sabtu"];
const store = {
  get(k){ try { return JSON.parse(localStorage.getItem(k)); } catch(e){ return null; } },
  set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
};

// waktu Kendari (WITA, UTC+8)
function wita(){
  const now = new Date();
  return new Date(now.getTime() + now.getTimezoneOffset() * 60000 + 8 * 3600000);
}
const fmtJam = s => s.replace(":", ".");

/* setiap halaman dibuka dari paling atas */
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
const keAtas = () => { if (!location.hash) scrollTo({top:0, left:0, behavior:"instant"}); };
keAtas(); addEventListener("pageshow", keAtas);

const isi = (s, fn) => { const el = $(s); if (el) fn(el); };

/* tautan umum */
$$(".wa-link").forEach(a => a.href = waBase + "?text=" + encodeURIComponent("Halo " + DATA.nama + ", saya mau tanya soal kue tori."));
const waTampil = "+" + DATA.wa.replace(/^(\d{2})(\d{3})(\d{4})(\d+)$/, "$1 $2-$3-$4");
$$(".wa-num").forEach(el => el.textContent = waTampil);
isi("#waNum", el => el.textContent = waTampil);
isi("#email", el => el.textContent = DATA.email);
isi("#year", el => el.textContent = new Date().getFullYear());
isi("#copyWa", el => el.addEventListener("click", e => {
  const b = e.currentTarget, done = () => { b.textContent = "Tersalin"; setTimeout(() => b.textContent = "Salin nomor", 1800); };
  const sel = () => { const r = document.createRange(); r.selectNodeContents($("#waNum")); const s = getSelection(); s.removeAllRanges(); s.addRange(r); };
  try { navigator.clipboard.writeText("+" + DATA.wa).then(done, sel); } catch(err){ sel(); }
}));

/* header: menu ponsel & bayangan saat scroll */
(() => {
  const top = $("#top"), btn = $("#menuBtn");
  btn.addEventListener("click", () => { const o = top.classList.toggle("open"); btn.setAttribute("aria-expanded", o); });
  $$("#mnav a").forEach(a => a.addEventListener("click", () => { top.classList.remove("open"); btn.setAttribute("aria-expanded", false); }));
  const onScroll = () => top.classList.toggle("scrolled", scrollY > 8);
  addEventListener("scroll", onScroll, {passive:true}); onScroll();
  // tandai menu halaman yang sedang dibuka
  const page = document.body.dataset.page;
  $$(".links a, .mnav a").forEach(a => { if (a.dataset.page === page) { a.classList.add("on"); a.setAttribute("aria-current", "page"); } });
})();

/* jam buka: hari dengan jam sama digabung */
(() => {
  if (!$("#hours")) return;
  const today = wita().getDay(), order = [1,2,3,4,5,6,0];
  const sama = order.every(i => String(DATA.jam[i]) === String(DATA.jam[1]));
  if (sama && DATA.jam[1]) {
    $("#hours").innerHTML = '<tr class="today"><td>Setiap hari</td><td>' + fmtJam(DATA.jam[1][0]) + " – " + fmtJam(DATA.jam[1][1]) + " WITA</td></tr>";
    return;
  }
  $("#hours").innerHTML = order.map(i => {
    const j = DATA.jam[i];
    return '<tr class="' + (i === today ? "today" : "") + '"><td>' + HARI[i] + (i === today ? " (hari ini)" : "") + "</td><td>" + (j ? fmtJam(j[0]) + " – " + fmtJam(j[1]) : "Tutup") + "</td></tr>";
  }).join("");
})();

/* HP: tinggi layar dikunci sekali, berubah hanya bila layar diputar. Tanpa ini isi halaman terdorong naik-turun saat bilah alamat bergerak */
(() => {
  const akar = document.documentElement; let lebar = 0;
  const kunci = () => {
    if (innerWidth === lebar) return; lebar = innerWidth;
    const hp = lebar <= 900; akar.classList.toggle("pendek", hp && innerHeight <= 640);
    if (hp) akar.style.setProperty("--sv", innerHeight / 100 + "px"); else akar.style.removeProperty("--sv");
  };
  kunci(); addEventListener("resize", kunci);
})();

/* kotak pesanan */
const cart = store.get("tori-cart") || {};
const cartItems = () => Object.entries(cart).filter(([, q]) => q > 0).map(([id, q]) => {
  const m = MENU.find(x => x.id === id);
  return m ? {id, q, nama:m.nama, label:m.label, harga:m.harga, unit:m.unit, berat:m.berat} : null;
}).filter(Boolean);
function setQty(id, q){
  cart[id] = Math.max(0, Math.min(500, q));
  if (!cart[id]) delete cart[id];
  store.set("tori-cart", cart);
  renderCart(); renderMenuQty();
}
// Ongkir ditanggung pembeli, gratis mulai GRATIS_ONGKIR kg
const GRATIS_ONGKIR = 5;
const kgTeks = kg => kg.toLocaleString("id-ID") + " kg";
const beratKotak = () => cartItems().reduce((a, b) => a + b.q * b.berat, 0);
const infoOngkir = kg => kg >= GRATIS_ONGKIR ? "Gratis ongkir" : "Belum termasuk ongkir. Tambah " + kgTeks(GRATIS_ONGKIR - kg) + " lagi untuk gratis ongkir.";
function renderOngkir(){
  let el = $("#ongkir");
  if (!el) { el = document.createElement("p"); el.id = "ongkir"; el.setAttribute("role", "status"); $("#total").parentElement.after(el); }
  const kg = beratKotak(), antar = $("#oCara").value === "Diantar";
  el.hidden = !kg;
  el.className = "ongkir" + (kg >= GRATIS_ONGKIR || !antar ? " gratis" : "");
  el.textContent = antar ? infoOngkir(kg) : "Ambil sendiri, tanpa ongkir";
}
function renderCart(){
  const items = cartItems(), n = items.reduce((a, b) => a + b.q, 0);
  $("#cartCount").textContent = n;
  const baris = (m, kanan) => '<div class="line"><img src="' + esc(m.foto) + '" alt="" width="76" height="76"><span class="nm">' + esc(m.nama).replace(/ (k?g)$/, "&nbsp;$1") + '</span><span class="sub"><b>' + rp(m.harga) + "</b></span>" + kanan + "</div>";
  $("#lines").innerHTML = items.length ? items.map(i => baris(MENU.find(m => m.id === i.id),
    '<span class="qtyctl"><button type="button" data-q="' + i.id + '" data-d="-1" aria-label="Kurangi ' + esc(i.nama) + '">−</button><b>' + i.q + '</b><button type="button" data-q="' + i.id + '" data-d="1" aria-label="Tambah ' + esc(i.nama) + '">+</button></span>')
  ).join("") : '<div class="empty"><img src="tori/m/00.webp" alt="" width="560" height="560"><b>Kotak pesanan masih kosong</b><span>Pilih kemasan yang Anda mau di bawah ini.</span></div>';
  // kemasan yang belum dipilih bisa langsung ditambah dari sini
  $("#tambahan").innerHTML = MENU.filter(m => !cart[m.id]).map(m => baris(m, '<button type="button" class="btn btn-rasp btn-sm" data-q="' + m.id + '" data-d="1" aria-label="Tambah ' + esc(m.nama) + ' ke kotak pesanan">Tambah</button>')).join("");
  const kg = items.reduce((a, b) => a + b.q * b.berat, 0);
  $("#drawer").classList.toggle("kosong", !items.length);
  $("#dInfo").textContent = items.length ? n + " kemasan, " + kgTeks(kg) : "Sistem PO, pesan minimal H-1";
  $("#total").textContent = rp(items.reduce((a, b) => a + b.q * b.harga, 0)) + (kg ? " · " + kg.toLocaleString("id-ID") + " kg" : "");
  refreshWa();
}
function refreshWa(){
  const v = id => $("#" + id).value.trim(), items = cartItems();
  renderOngkir();
  const lines = ["Halo " + DATA.nama + ", saya mau pesan:", ""];
  items.forEach(i => lines.push("• " + i.q + "x " + i.label + " = " + rp(i.q * i.harga)));
  if (!items.length) lines.push("(belum memilih produk)");
  lines.push("", "Perkiraan total: " + rp(items.reduce((a, b) => a + b.q * b.harga, 0)));
  if (items.length) lines.push(v("oCara") !== "Diantar" ? "Ongkir: tidak ada (ambil sendiri)" : beratKotak() >= GRATIS_ONGKIR ? "Ongkir: gratis (pesanan " + kgTeks(beratKotak()) + ")" : "Ongkir: ditanggung pembeli, belum termasuk total");
  lines.push("",
    "Nama: " + (v("oNama") || "-"),
    "Tanggal diterima: " + (v("oTgl") ? new Date(v("oTgl") + "T00:00").toLocaleDateString("id-ID", {weekday:"long", day:"numeric", month:"long", year:"numeric"}) : "-") + " pukul " + (v("oJam") || "-"),
    "Pengambilan: " + v("oCara") + (v("oCara") === "Diantar" ? " ke " + (v("oAlamat") || "-") : ""));
  if (v("oCatatan")) lines.push("Catatan: " + v("oCatatan"));
  $("#sendWa").href = waBase + "?text=" + encodeURIComponent(lines.join("\n"));
}
const tenang = matchMedia("(prefers-reduced-motion: reduce)").matches;
const shake = () => { const f = $("#cartFab"); f.classList.remove("shake"); void f.offsetWidth; f.classList.add("shake"); };
(() => {
  const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const t = wita();
  // sistem PO: tanggal paling awal adalah besok (waktu WITA)
  const tgl = $("#oTgl"), besok = iso(new Date(t.getTime() + 86400000));
  tgl.min = tgl.value = besok;
  tgl.addEventListener("change", () => { if (!tgl.value || tgl.value < besok) tgl.value = besok; refreshWa(); });
  $("#orderForm").addEventListener("input", refreshWa);
  $("#oCara").addEventListener("change", () => { $("#alamatWrap").hidden = $("#oCara").value !== "Diantar"; refreshWa(); });
  $("#orderForm").addEventListener("submit", e => e.preventDefault());
  const open = o => { document.body.classList.toggle("cart-open", o); $("#drawer").setAttribute("aria-hidden", !o); if (o) $("#closeCart").focus(); };
  $("#cartFab").addEventListener("click", () => open(true));
  $("#closeCart").addEventListener("click", () => open(false));
  $("#scrim").addEventListener("click", () => open(false));
  addEventListener("keydown", e => { if (e.key === "Escape") open(false); });
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-q]"); if (!b) return;
    setQty(b.dataset.q, (cart[b.dataset.q] || 0) + Number(b.dataset.d));
    if (Number(b.dataset.d) > 0) shake();
  });
  renderCart();
})();

/* gambar produk: foto jika ada, kalau tidak pakai ilustrasi */
const gambar = m => m.foto ? '<img src="' + esc(m.foto) + '" alt="' + esc(m.nama) + '" loading="lazy">'
  : '<svg viewBox="0 0 120 120" aria-hidden="true"><use href="#i-' + m.ikon + '"/></svg>';

/* produk */
function renderMenu(){
  if (!$("#grid")) return;
  $("#grid").innerHTML = MENU.map((m, i) =>
    '<article class="item" style="animation-delay:' + i * 60 + 'ms">' +
      '<div class="item-art">' +
      gambar(m) + "</div>" +
      '<div class="item-body">' + (m.badge ? '<span class="badge">' + esc(m.badge) + "</span>" : "") + "<h3>" + esc(m.nama) + "</h3>" +
      '<p class="price">' + rp(m.harga) + (m.hemat ? ' <span class="hemat">' + esc(m.hemat) + "</span>" : "") + "</p>" +
      '<p class="banding">' + "per kemasan " + esc(m.unit.replace("/ ", "")) + "</p>" +
      '<div data-ctl="' + m.id + '"></div>' +
      '<ul class="cek">' + (m.poin || []).map(p => "<li>" + esc(p) + "</li>").join("") + "</ul></div></article>"
  ).join("") +
    '<article class="item item-alt">' +
    '<div class="item-body"><h3>Pesanan banyak &amp; oleh-oleh</h3><p>Untuk arisan, syukuran, kantor atau buah tangan. Tanyakan jumlah dan jadwalnya lewat WhatsApp.</p>' +
    '<div class="item-foot"><a class="btn btn-rasp btn-sm wa-link" target="_blank" rel="noopener" href="' + waBase + "?text=" + encodeURIComponent("Halo " + DATA.nama + ", saya mau pesan kue tori dalam jumlah banyak.") + '">Tanya via WhatsApp</a></div></div></article>';
  renderMenuQty();
}
function renderMenuQty(){
  $$("[data-ctl]").forEach(el => {
    const id = el.dataset.ctl, q = cart[id] || 0, nm = MENU.find(m => m.id === id).nama;
    el.innerHTML = q ? '<span class="qtyctl"><button type="button" data-q="' + id + '" data-d="-1" aria-label="Kurangi ' + esc(nm) + '">−</button><b>' + q + '</b><button type="button" data-q="' + id + '" data-d="1" aria-label="Tambah ' + esc(nm) + '">+</button></span>'
      : '<button type="button" class="btn btn-rasp tambah" data-q="' + id + '" data-d="1" aria-label="Tambah ' + esc(nm) + ' ke kotak pesanan">Tambah ke kotak</button>';
  });
}
renderMenu();

/* hitung pesanan */
(() => {
  if (!$("#builder")) return;
  $("#optKemasan").innerHTML = MENU.map((m, i) =>
    '<label class="opt"><input type="radio" name="kemasan" value="' + i + '"' + (m.id === "t1kg" ? " checked" : "") + "><span>" + esc(m.label) + " · " + rp(m.harga) + "</span></label>").join("");
  const f = $("#builder"), jml = $("#bJumlah");
  const state = () => {
    const m = MENU[Number(f.querySelector('input[name="kemasan"]:checked').value)];
    const q = Math.max(1, Math.min(200, parseInt(jml.value, 10) || 1));
    return {m, q};
  };
  function draw(){
    const {m, q} = state(), kg = m.berat * q;
    $("#bPrice").textContent = rp(m.harga * q);
    $("#bWeight").textContent = q + " × " + m.label + (kg ? " = " + kgTeks(kg) : "");
    $("#bOngkir").textContent = infoOngkir(kg);
    $("#bOngkir").classList.toggle("gratis", kg >= GRATIS_ONGKIR);
    const art = $("#bArt");
    if (art.dataset.id === m.id) return;
    art.dataset.id = m.id; art.innerHTML = gambar(m); art.classList.remove("pulse"); void art.offsetWidth; art.classList.add("pulse");
  }
  $("#bMin").addEventListener("click", () => { jml.value = Math.max(1, (parseInt(jml.value, 10) || 1) - 1); draw(); });
  $("#bPlus").addEventListener("click", () => { jml.value = Math.min(200, (parseInt(jml.value, 10) || 0) + 1); draw(); });
  f.addEventListener("input", draw);
  f.addEventListener("submit", e => {
    e.preventDefault();
    const {m, q} = state();
    setQty(m.id, (cart[m.id] || 0) + q);
    const b = $("#bAdd"), old = b.innerHTML;
    b.textContent = "Masuk ke kotak pesanan ✓"; setTimeout(() => b.innerHTML = old, 1800);
    shake();
  });
  draw();
})();

/* ulasan: disimpan di server (api/ulasan.js) dan langsung tampil */
const bintang = n => "★".repeat(n) + "☆".repeat(5 - n);
const pesanan = () => store.get("tori-pesanan");
const kartuUlasan = (u, i) =>
  '<figure class="rv-card"><span class="stars" role="img" aria-label="' + u.n + ' dari 5 bintang">' + bintang(u.n) + "</span><blockquote>" + esc(u.isi) + "</blockquote>" +
  '<figcaption><span class="av" style="background:' + ["#FFD98A","#F6B38A","#F3C9A5","#FFC857"][i % 4] + '">' + esc(Array.from(u.nama)[0].toUpperCase()) + "</span><span><b>" + esc(u.nama) + "</b><small>" +
  new Date(u.t).toLocaleDateString("id-ID", {day:"numeric", month:"long", year:"numeric", timeZone:"Asia/Makassar"}) + '</small></span><span class="rv-tag">' + esc(u.produk) + "</span></figcaption></figure>";
// ulasan yang baru ditulis di perangkat ini ikut ditampilkan walau daftar dari server belum segar
async function ambilUlasan(){
  const r = await fetch("api/ulasan"); if (!r.ok) throw new Error(r.status);
  const daftar = await r.json(), saya = store.get("tori-ulasan-saya");
  return saya && Date.now() - saya.t < 5400000 && !daftar.some(u => u.id === saya.id) ? [saya, ...daftar] : daftar;
}

/* beranda: semua ulasan, digeser ke samping */
(() => {
  const s = $("#ulasanBeranda"); if (!s) return;
  const g = $("#rvBeranda"), p = $("#rvPanah"), [kiri, kanan] = p.querySelectorAll("button");
  const cek = () => { const sisa = g.scrollWidth - g.clientWidth; p.hidden = sisa < 4; kiri.disabled = g.scrollLeft < 4; kanan.disabled = g.scrollLeft > sisa - 4; };
  const geser = arah => {
    const k = g.children, langkah = k.length > 1 ? k[1].offsetLeft - k[0].offsetLeft : g.clientWidth;
    g.scrollBy({left: arah * langkah * Math.max(1, Math.floor(g.clientWidth / langkah)), behavior: tenang ? "auto" : "smooth"});
  };
  kiri.addEventListener("click", () => geser(-1)); kanan.addEventListener("click", () => geser(1));
  g.addEventListener("scroll", cek, {passive:true}); addEventListener("resize", cek);
  ambilUlasan().then(d => { if (d.length) { g.innerHTML = d.map(kartuUlasan).join(""); const r = d.reduce((a, u) => a + u.n, 0) / d.length; $("#rvRata").textContent = r.toFixed(1).replace(".", ","); $("#rvBintang").textContent = bintang(Math.round(r)); $("#rvJumlah").textContent = "Rata-rata dari " + d.length + " ulasan pembeli"; s.hidden = false; cek(); } }).catch(() => {});
})();

/* halaman ulasan */
(() => {
  const form = $("#rvForm"); if (!form) return;
  const err = $("#rvErr"), kirim = $("#rvKirim");
  let daftar = [];
  const foto = '<img class="b3 melayang3" src="foto/ikon/ulasan3d.webp" width="640" height="640" alt="">';
  function gambar(gagal){
    const total = daftar.length, sum = $("#rvSum");
    sum.classList.toggle("rv-sum", !!total); sum.classList.toggle("rv-foto", !total);
    if (total) {
      const avg = daftar.reduce((t, u) => t + u.n, 0) / total;
      sum.innerHTML = '<img class="k3" src="foto/ikon/bintang.webp" width="340" height="340" alt=""><span class="rv-avg">' + avg.toFixed(1).replace(".", ",") + '</span><span class="rv-stars" aria-hidden="true">' + bintang(Math.round(avg)) + '</span><span class="rv-count">' + total + ' ulasan</span><div class="rv-bars">' +
        [5, 4, 3, 2, 1].map(k => { const c = daftar.filter(u => u.n === k).length;
          return '<div class="rv-bar"><span>' + k + '★</span><i><b style="width:' + c / total * 100 + '%"></b></i><span>' + c + "</span></div>"; }).join("") + "</div>";
    } else sum.innerHTML = foto;
    $("#rvGrid").innerHTML = total ? daftar.map(kartuUlasan).join("") : gagal
      ? '<div class="rv-empty"><h3>Ulasan belum bisa dimuat</h3><p>Periksa sambungan internet Anda, lalu muat ulang halaman ini.</p></div>'
      : '<div class="rv-empty"><img class="k3" src="foto/ikon/bintang.webp" width="340" height="340" alt=""><h3>Ulasan pertama bisa dari Anda</h3><p>Sudah mencoba kue tori kami? Tulis di formulir, langsung tampil di sini.</p><a class="btn btn-rasp btn-sm" href="#tulis">Tulis ulasan</a></div>';
  }
  $("#rvSum").classList.add("rv-foto"); $("#rvSum").classList.remove("rv-sum"); $("#rvSum").innerHTML = foto;
  ambilUlasan().then(d => { daftar = d; gambar(); }).catch(() => gambar(true));

  $("#rvProduk").innerHTML = MENU.map(m => "<option>" + esc(m.nama) + "</option>").join("");
  const p = pesanan(), n0 = Number(new URLSearchParams(location.search).get("n"));
  if (p) { $("#rvNama").value = p.nama || ""; if (p.produk) $("#rvProduk").value = p.produk; }
  if (n0 >= 1 && n0 <= 5) $("#r" + Math.round(n0)).checked = true;

  form.addEventListener("submit", async e => {
    e.preventDefault(); if (kirim.disabled) return;
    const u = {nama:$("#rvNama").value.trim(), produk:$("#rvProduk").value, n:Number(form.querySelector('input[name="n"]:checked').value), isi:$("#rvIsi").value.trim(), situs:$("#rvSitus").value};
    if (!u.nama || u.isi.length < 3) { err.textContent = "Isi nama dan ulasan Anda dulu, ya."; return; }
    err.textContent = ""; kirim.disabled = true; kirim.textContent = "Mengirim…";
    try {
      const r = await fetch("api/ulasan", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(u)});
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Ulasan belum tersimpan. Coba sebentar lagi.");
      store.set("tori-ulasan-saya", d);
      const o = pesanan(); if (o) store.set("tori-pesanan", {...o, selesai:true});
      daftar = [d, ...daftar.filter(x => x.id !== d.id)]; gambar();
      $("#rvIsi").value = ""; $("#rvOk").hidden = false;
      const g = $("#rvGrid"); g.classList.remove("pre"); g.firstElementChild.classList.add("baru");
      g.scrollIntoView({behavior: tenang ? "auto" : "smooth", block:"center"});
    } catch(x) {
      err.textContent = x instanceof TypeError ? "Tidak ada sambungan internet. Tulisan Anda masih ada, coba kirim lagi." : x.message;
    } finally { kirim.disabled = false; kirim.textContent = "Kirim ulasan"; }
  });
  form.addEventListener("input", () => { $("#rvOk").hidden = true; });
})();

/* ajakan menulis ulasan: setelah pesanan dikirim, dan lagi setelah kue diterima */
(() => {
  const d = document.createElement("dialog"); d.className = "ajakan"; d.setAttribute("aria-labelledby", "ajJudul"); document.body.appendChild(d);
  const simpan = x => { const o = pesanan(); if (o) store.set("tori-pesanan", {...o, ...x}); };
  const buka = isi => {
    if (d.open) return;
    d.innerHTML = '<button type="button" class="x" data-tutup aria-label="Tutup"><svg class="lc" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg></button>' + isi;
    d.showModal();
  };
  const bintangPilih = '<div class="aj-bintang" role="group" aria-label="Beri nilai">' + [1, 2, 3, 4, 5].map(n =>
    '<a href="ulasan.html?n=' + n + '#tulis" aria-label="' + n + ' bintang"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z"/></svg></a>').join("") + "</div>";
  d.addEventListener("click", e => {
    if (e.target.closest("[data-usai]")) simpan({selesai:true});
    if (e.target === d || e.target.closest("[data-tutup],[data-usai],a")) d.close();
  });

  $("#sendWa").addEventListener("click", () => {
    const items = cartItems(); if (!items.length) return;
    const nama = $("#oNama").value.trim();
    store.set("tori-pesanan", {nama, produk:items[0].nama, terima:Date.parse($("#oTgl").value + "T" + ($("#oJam").value || "10:00") + ":00+08:00"), tanya:0});
    setTimeout(() => {
      document.body.classList.remove("cart-open"); $("#drawer").setAttribute("aria-hidden", true);
      buka('<h2 id="ajJudul">Terima kasih' + (nama ? ", " + esc(nama) : "") + '!</h2><p>Pastikan pesan di WhatsApp sudah terkirim. Sudah pernah mencoba kue tori kami? Beri nilai dan tulis ulasan Anda.</p>' + bintangPilih +
        '<button type="button" class="btn btn-ghost btn-sm" data-tutup>Nanti, setelah kue diterima</button>');
    }, 700);
  });

  // dua jam setelah waktu terima, paling banyak tiga kali, sehari sekali
  const o = pesanan();
  if (o && !o.selesai && !$("#rvForm") && Date.now() > o.terima + 7200000 && o.tanya < 3 && Date.now() - (o.ditanya || 0) > 72000000) {
    setTimeout(() => {
      if (document.body.classList.contains("cart-open") || d.open) return;
      simpan({tanya:o.tanya + 1, ditanya:Date.now()});
      buka('<h2 id="ajJudul">Bagaimana kue torinya' + (o.nama ? ", " + esc(o.nama) : "") + '?</h2><p>Ketuk bintangnya, lalu tulis ulasan singkat. Ulasan Anda langsung tampil di website.</p>' + bintangPilih +
        '<button type="button" class="btn btn-ghost btn-sm" data-usai>Tidak, terima kasih</button>');
    }, 1500);
  }
})();

/* muncul saat di-scroll: kartu menyebar dari tumpukan miring (3D), judul naik pelan */
(() => {
  if (tenang || !("IntersectionObserver" in window) || !Element.prototype.animate) return;
  const DEK = ".steps,.grid-produk,.r-daftar,.rv-grid,.info-grid,.tip-grid,.feats,.loc-grid", nanti = new Map();
  const daftar = (el, cara) => { if (!nanti.has(el) && el.getBoundingClientRect().top > innerHeight * .9) { nanti.set(el, cara); el.classList.add("pre"); io.observe(el); } };
  const tampil = els => els.forEach((el, i) => {
    const cara = nanti.get(el); if (!cara) return; nanti.delete(el); io.unobserve(el); el.classList.remove("pre");
    const r = el.getBoundingClientRect(); if (r.top > innerHeight || r.bottom < 0) return;
    let dari = "translateY(36px) scale(.98)";
    if (cara === "dek") {
      const g = el.parentElement.getBoundingClientRect(), lebar = g.width > r.width * 1.5, dx = (g.left + g.width / 2 - r.left - r.width / 2) * .7;
      dari = `perspective(1400px) translate(${dx.toFixed(0)}px,${lebar ? 80 : 46}px) rotateX(${lebar ? 40 : 24}deg) rotateZ(${lebar ? -10 : -2}deg) scale(${lebar ? .78 : .93})`;
    }
    el.animate([{opacity:0, transform:dari}, {opacity:1, transform:"none"}], {duration: cara === "dek" ? 900 : 700, delay: Math.min(i, 6) * 80, easing:"cubic-bezier(.2,.8,.2,1)", fill:"backwards"});
  });
  const io = new IntersectionObserver(es => tampil(es.filter(e => e.isIntersecting).map(e => e.target)), {rootMargin:"0px 0px -7% 0px"});
  $$(DEK).forEach(g => { g.classList.remove("reveal"); [...g.children].forEach(c => daftar(c, "dek")); });
  $$(".reveal").forEach(el => daftar(el, "satu"));
  const semua = () => tampil([...nanti.keys()]);
  // gulir cepat atau lompat lewat tautan: yang sudah terlewati tidak boleh tertinggal tersembunyi
  let jeda = 0; addEventListener("scroll", () => { clearTimeout(jeda); jeda = setTimeout(() => tampil([...nanti.keys()].filter(el => el.getBoundingClientRect().top < innerHeight * .93)), 90); }, {passive:true});
  addEventListener("beforeprint", semua);
  document.addEventListener("focusin", e => { const w = e.target.closest && e.target.closest(".pre"); if (w) tampil([w]); });
})();

/* kartu 3D: miring mengikuti kursor, isi kartu terangkat */
(() => {
  if (tenang || !matchMedia("(hover:hover) and (pointer:fine)").matches) return;
  const PILIH = ".step,.grid-produk>*,.feats>*,.info-grid>*,.tip-grid>*,.rv-grid>*,.r-panel";
  let kini = null;
  const lepas = () => { if (kini) { kini.classList.remove("miring"); kini.style.removeProperty("--rx"); kini.style.removeProperty("--ry"); kini = null; } };
  document.addEventListener("pointermove", e => {
    const k = e.target.closest && e.target.closest(PILIH); if (k !== kini) lepas(); if (!k) return;
    kini = k; const r = k.getBoundingClientRect(), m = Math.min(7, 2600 / r.width); k.classList.add("miring");
    k.style.setProperty("--ry", (((e.clientX - r.left) / r.width - .5) * m).toFixed(2) + "deg"); k.style.setProperty("--rx", ((.5 - (e.clientY - r.top) / r.height) * m).toFixed(2) + "deg");
  }, {passive:true});
  document.addEventListener("pointerleave", lepas);
})();

/* transisi halaman */
(() => {
  if (tenang || "onpagereveal" in window) return; // peramban baru memakai transisi morph dari style.css
  document.addEventListener("click", e => {
    const a = e.target.closest("a[href]");
    if (!a || a.target || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !/\.html$/.test(url.pathname) || url.pathname === location.pathname) return;
    e.preventDefault(); document.body.classList.add("keluar");
    setTimeout(() => { location.href = a.href; }, 230);
  });
  addEventListener("pageshow", () => document.body.classList.remove("keluar"));
})();

/* beranda: kue tori utuh yang terbuka lapis demi lapis saat digulir */
(() => {
  const l = $(".langit"); if (!l || tenang) return;
  const pg = $(".panggung"), meja = $(".meja"), cv = $("#tori3d"), ctx = cv.getContext("2d"), hp = matchMedia("(max-width:900px)").matches;
  // HP: 64 gambar yang jarak geraknya sama rata (T = posisi tiap gambar), dan perpindahannya dibaurkan supaya tidak melompat
  const T = [0,.0791,.1141,.1399,.1596,.1765,.1917,.2056,.2186,.231,.2428,.2542,.2652,.2759,.2863,.2965,.3066,.3165,.3262,.3359,.3454,.3549,.3644,.3738,.3831,.3925,.4018,.4112,.4206,.4301,.4396,.4492,.4588,.4686,.4786,.4887,.499,.5094,.52,.5308,.5419,.5532,.565,.5772,.5897,.6024,.6154,.6286,.642,.6553,.6685,.6816,.6947,.7078,.7214,.7357,.7506,.7664,.7832,.8015,.822,.8463,.8785,1];
  const N = hp ? T.length : 48, S = hp ? 560 : 800, dir = hp ? "tori/h/" : "tori/", g = [];
  const posisi = q => { let j = 0; while (j < N - 2 && T[j + 1] <= q) j++; return j + (q - T[j]) / (T[j + 1] - T[j]); };
  let halus = 0, lukisan = -1, diam = true;
  const taruh = (b, a) => { ctx.globalAlpha = a; ctx.drawImage(b, 0, 56, 560, 420); };
  const baurkan = v => { // v = nomor gambar berkoma
    const a = Math.floor(v), t = v - a, A = g[a], B = g[a + 1];
    if (v === lukisan) return;
    const satu = t < .02 || !A || !B, i = satu ? bingkai(Math.round(v)) : a; if (i < 0) return;
    ctx.globalCompositeOperation = "source-over"; ctx.clearRect(0, 0, S, S);
    if (satu) taruh(g[i], 1); else { taruh(A, 1 - t); ctx.globalCompositeOperation = "lighter"; taruh(B, t); }
    if (lukisan < 0) cv.parentElement.classList.add("hidup"); lukisan = v;
  };
  cv.width = cv.height = S;
  let target = 0, kini = 0, raf = 0, terakhir = -1, mulai = false, tulis = -1, awal = 0, jarak = 0, lebar = 0, dy = 0;
  const H = {malam:$(".malam"), teks:$(".l-teks"), judul:$(".b-judul"), saji:$(".saji"), li:$$(".bahan li")};
  const layar = $(".buka-layar"), tinggi = () => hp && layar ? layar.clientHeight - 140 : innerHeight; // di HP tinggi layar berubah saat bilah alamat bersembunyi, jadi pakai ukuran tetap
  const bingkai = i => { for (let d = 0; d < N; d++) { if (g[i - d]) return i - d; if (g[i + d]) return i + d; } return -1; };
  const gambarkan = () => {
    const q = Math.min(1, Math.max(0, (kini - .08) / .6)), i = hp ? -1 : bingkai(Math.round(q * (N - 1)));
    if (hp) { // selagi bergerak ikut posisi gulir, saat berhenti merapat ke gambar utuh terdekat supaya tajam
      const p = posisi(q), m = Math.abs(target - kini) < .002 ? Math.round(p) : p; halus += (m - halus) * (m === p ? .6 : .2); if (Math.abs(m - halus) < .02) halus = m; diam = halus === m;
      baurkan(halus);
    } else if (i >= 0 && i !== terakhir) { ctx.clearRect(0, 0, S, S); ctx.drawImage(g[i], 0, 0, S, S); terakhir = i; cv.parentElement.classList.add("hidup"); }
    if (kini === tulis) return; tulis = kini;
    if (hp) { // langsung ke lapisannya, supaya seluruh bagian ini tidak dihitung ulang setiap layar digeser
      const a = (el, v) => { if (el) el.style.opacity = Math.min(1, Math.max(0, v)).toFixed(3); };
      a(H.malam, kini * .55); a(H.teks, 1 - kini * 4); a(H.judul, (q - .35) * 3); H.li.forEach((el, k) => a(el, (q - [.5, .6, .7, .78][k]) * 5));
      meja.style.transform = `translateY(${(dy * Math.min(1, kini * 2.6)).toFixed(2)}px)`; H.saji.style.setProperty("--q", q.toFixed(4));
    } else { l.style.setProperty("--p", kini.toFixed(4)); l.style.setProperty("--q", q.toFixed(4)); }
  };
  const langkah = () => { kini += (target - kini) * .16; if (Math.abs(target - kini) < .0008) kini = target; gambarkan(); raf = kini === target && diam ? 0 : requestAnimationFrame(langkah); };
  const muat = () => {
    if (mulai) return; mulai = true;
    const urut = []; for (const s of [16, 8, 4, 2, 1]) for (let i = 0; i < N; i += s) if (!urut.includes(i)) urut.push(i); urut.splice(1, 0, N - 1);
    let k = 0; const berikut = () => { const i = urut[k++]; if (i === undefined) return; if (g[i]) return berikut(); const m = new Image(); m.onload = () => { (m.decode ? m.decode() : Promise.resolve()).catch(() => {}).then(() => window.createImageBitmap ? createImageBitmap(m).catch(() => m) : m).then(b => { g[i] = b; terakhir = -1; if (lukisan >= 0) lukisan = -2; if (!raf) gambarkan(); berikut(); }); }; m.onerror = berikut; m.src = dir + String(i).padStart(2, "0") + ".webp"; };
    for (let n = 0; n < 4; n++) berikut();
  };
  const ukur = () => {
    const t = pg.offsetHeight - (hp ? 120 : 0), v = tinggi(); lebar = innerWidth; awal = l.offsetTop + Math.max(0, t - v); jarak = l.offsetHeight - pg.offsetHeight; l.style.setProperty("--st", Math.min(0, v - t) + "px");
    // di HP, kue naik ke tengah layar setelah tulisan pudar
    dy = hp ? Math.round(t - v + 126 + Math.max(0, (v - meja.offsetHeight * .8 - 410) * .3) - meja.offsetTop - meja.offsetHeight * .1) : 0; tulis = -1; baca(); gambarkan();
  };
  const baca = () => { target = jarak > 40 ? Math.max(0, Math.min(1, (scrollY - awal) / jarak)) : 0; if (scrollY > 4) muat(); if (!raf && target !== kini) raf = requestAnimationFrame(langkah); };
  addEventListener("scroll", baca, {passive:true}); addEventListener("resize", () => { if (!hp || innerWidth !== lebar) ukur(); }); ukur(); gambarkan();
  addEventListener("load", () => { ukur(); if (!(navigator.connection && navigator.connection.saveData)) setTimeout(muat, 600); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(ukur);
  if (matchMedia("(hover:hover)").matches) pg.addEventListener("pointermove", e => { pg.style.setProperty("--mx", (e.clientX / innerWidth * 2 - 1).toFixed(3)); pg.style.setProperty("--my", (e.clientY / innerHeight * 2 - 1).toFixed(3)); }, {passive:true});
})();

/* pilihan rasa */
(() => {
  const t = $$(".r-pilih"), s = $$(".r-isi"); if (!t.length) return;
  t.forEach((b, i) => b.addEventListener("click", () => {
    const ganti = () => {
      t.forEach((x, k) => { x.classList.toggle("on", k === i); x.setAttribute("aria-pressed", k === i); });
      s.forEach((x, k) => x.classList.toggle("on", k === i));
    };
    if (!document.startViewTransition || tenang) return ganti();
    const akar = document.documentElement; akar.classList.add("vt-rasa"); // hanya panel gambar yang berubah bentuk
    document.startViewTransition(ganti).finished.finally(() => akar.classList.remove("vt-rasa"));
  }));
})();

/* praktek menyimpan tori: rangkaian gambar 3D, diputar saat terlihat */
(() => {
  const g = $("[data-urut]"); if (!g || tenang || !("IntersectionObserver" in window)) return;
  const n = Number(g.dataset.n), b = $("#putarLagi"), src = i => g.dataset.urut + String(i).padStart(2, "0") + ".webp";
  const c = document.createElement("canvas"); c.width = c.height = 560; c.setAttribute("aria-hidden", "true"); const x = c.getContext("2d");
  const PUTAR = n * 125, DIAM = 2500; // satu putaran, lalu diam 2,5 detik sebelum mengulang sendiri
  let bingkai = null, raf = 0, t0 = 0, lewat = 0, k = -1, tampak = false, henti = false;
  const muat = () => bingkai || (bingkai = Promise.all(Array.from({length:n}, (_, i) => { const m = new Image(); m.src = src(i); return m.decode().then(() => m); })));
  const lukis = m => { x.clearRect(0, 0, 560, 560); x.drawImage(m, 0, 0, 560, 560); };
  const atur = async () => {
    cancelAnimationFrame(raf); if (!tampak || henti) return;
    let f; try { f = await muat(); } catch { return; } // gambar diam tetap tampil
    if (!tampak || henti) return;
    if (!c.isConnected) { lukis(f[0]); g.after(c); g.classList.add("ganti"); b.hidden = false; }
    cancelAnimationFrame(raf); t0 = 0;
    const maju = t => { if (t0) lewat = (lewat + Math.min(t - t0, 250)) % (PUTAR + DIAM); t0 = t; const i = Math.min(n - 1, Math.floor(lewat / 125)); if (i !== k) { lukis(f[k = i]); c.dataset.i = i; } raf = requestAnimationFrame(maju); };
    raf = requestAnimationFrame(maju);
  };
  new IntersectionObserver(e => { tampak = e[e.length - 1].isIntersecting; atur(); }, {threshold:.25}).observe(g.parentElement);
  b.addEventListener("click", () => { henti = !henti; b.textContent = henti ? "Putar" : "Jeda"; atur(); });
})();

/* penghitung kunjungan tanpa identitas, dibaca pemilik di panel admin. Dikirim sekali saat pengunjung pergi. */
(() => {
  const K = "tori_kunjungan", hal = {"":"beranda", index:"beranda", produk:"produk", tentang:"tentang", ulasan:"ulasan", lokasi:"kontak"}[location.pathname.split("/").pop().replace(/\.html$/, "")];
  const u = new URL(location.href), dari = (u.searchParams.get("dari") || u.searchParams.get("utm_source") || "").toLowerCase();
  if (u.searchParams.has("dari")) { u.searchParams.delete("dari"); history.replaceState(history.state, "", u); }
  if (!hal || navigator.webdriver || !navigator.sendBeacon || store.get("tori_pemilik")) return;
  const cari = s => (s.match(/instagram|whatsapp|facebook|tiktok|google|poster|kemasan/) || [])[0], ua = navigator.userAgent;
  const asal = () => {
    if (dari) return {ig:"instagram", wa:"whatsapp", fb:"facebook"}[dari] || cari(dari) || "lain";
    if (/instagram/i.test(ua)) return "instagram"; if (/FBAN|FBAV/.test(ua)) return "facebook"; if (/tiktok|musical_ly|bytedance/i.test(ua)) return "tiktok";
    let h = ""; try { h = new URL(document.referrer).host; } catch(e){}
    return !h || h === location.host ? "langsung" : cari(h) || "lain";
  };
  const kini = Date.now(), reload = (performance.getEntriesByType("navigation")[0] || {}).type === "reload";
  let v = store.get(K), mulai = document.hidden ? 0 : kini, pindah = false;
  if (!v || !(kini - v.t < 1800000)) v = {id:Math.random().toString(36).slice(2, 10).padEnd(8, "0"), ke:(v && v.ke || 0) + 1, asal:asal(), hal:[], dtk:0, wa:0, n:0};
  if (!reload || !v.hal.length && !v.n) v.hal.push(hal);
  const simpan = () => { if (mulai) { v.dtk += (Date.now() - mulai) / 1000; mulai = document.hidden ? 0 : Date.now(); } v.t = Date.now(); store.set(K, v); };
  simpan();
  document.addEventListener("click", e => {
    const a = e.target.closest("a[href]"); if (!a) return;
    if (a.host === "wa.me") { if (!v.wa) v.wa = 1; }
    else if (a.origin === location.origin && !a.target && a.pathname !== location.pathname && !e.ctrlKey && !e.metaKey && !e.shiftKey) pindah = true;
  }, true);
  const pergi = () => {
    simpan(); mulai = 0;
    if (pindah || v.n >= 3 || !(v.hal.length || v.wa === 1) || (!v.n && v.dtk < 1 && !v.wa)) return;
    const alat = /iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua)) ? "tablet" : /Mobi|Android|iPhone/i.test(ua) ? "hp" : "komputer";
    if (navigator.sendBeacon("/api/kunjungan", JSON.stringify({id:v.id, asal:v.asal, alat, hal:v.hal.slice(0, 20), ke:v.ke, wa:v.wa ? 1 : 0, dtk:Math.round(v.dtk), ...(v.n ? {lanjut:1} : {})}))) { v.n++; v.hal = []; v.dtk = 0; if (v.wa) v.wa = 2; simpan(); }
  };
  document.addEventListener("visibilitychange", () => { if (document.hidden) pergi(); else { mulai = Date.now(); pindah = false; } });
  addEventListener("pagehide", pergi);
  addEventListener("pageshow", e => { if (e.persisted) { v = store.get(K) || v; v.hal.push(hal); mulai = Date.now(); pindah = false; } });
})();
