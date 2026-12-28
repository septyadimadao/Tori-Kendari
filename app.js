/* =========================================================
   DATA TOKO — ubah bagian ini saja untuk menyesuaikan website
   ========================================================= */
const DATA = {
  nama: "Tori Kendari",
  wa: "6282255871937",              // nomor WhatsApp toko (0822-5587-1937), format 62xxxx tanpa + dan spasi
  email: "septyadimadao07@gmail.com",
  instagram: "https://instagram.com/lisaolshopkendari",
  // jam buka per hari (0 = Minggu). null = tutup
  jam: [["08:00","20:00"],["08:00","20:00"],["08:00","20:00"],["08:00","20:00"],["08:00","20:00"],["08:00","20:00"],["08:00","20:00"]]
};

// potongan: foto kue tanpa latar untuk kartu produk (boleh kosong)
// Produk. foto: isi dengan nama file di folder foto/, misalnya "foto/tori-1kg.jpg". Kosong = pakai ilustrasi
const MENU = [
  {id:"t500", nama:"Kue Tori 500 g", desc:"Kue tori bertabur wijen dengan manisnya gula aren, dalam kemasan mika setengah kilo.", harga:45000, unit:"/ 500 g", label:"Kue Tori mika 500 g", berat:.5, ikon:"tori", foto:"foto/tori-500g.jpg", potongan:"foto/tumpukan-500g.webp", badge:"Favorit"},
  {id:"t1kg", nama:"Kue Tori 1 kg", desc:"Kemasan mika 1 kg, pas untuk keluarga, acara dan oleh-oleh.", harga:85000, unit:"/ kg", label:"Kue Tori mika 1 kg", berat:1, ikon:"kotak", foto:"foto/tori-1kg.jpg", potongan:"foto/tumpukan.webp", badge:"Lebih hemat"}
];

// Ulasan pelanggan asli. Bagian ulasan tampil otomatis jika daftar ini diisi
// contoh isi: {nama:"Ibu Rina", ket:"Oleh-oleh keluarga", produk:"Kue Tori 500 g", isi:"Renyah dan manisnya pas.", n:5}
const ULASAN = [];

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
const toMin = s => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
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
isi("#igLink", el => el.href = DATA.instagram);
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

/* status buka */
(() => {
  const t = wita(), d = t.getDay(), m = t.getHours() * 60 + t.getMinutes();
  const j = DATA.jam[d], st = $("#status"), tx = $("#statusText");
  if (!st) return;
  if (j && m >= toMin(j[0]) && m < toMin(j[1])) { st.classList.add("buka"); tx.textContent = "Buka sekarang · tutup " + fmtJam(j[1]) + " WITA"; return; }
  let nm = j && m < toMin(j[0]) ? j[0] : null, label = "hari ini";
  if (!nm) { for (let i = 1; i <= 7; i++) { const k = (d + i) % 7; if (DATA.jam[k]) { nm = DATA.jam[k][0]; label = i === 1 ? "besok" : HARI[k]; break; } } }
  tx.textContent = "Sedang tutup · buka " + label + " " + fmtJam(nm) + " WITA";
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

/* pita berjalan */
(() => {
  if (!$("#ribbon")) return;
  const kata = ["Kue Tori","Kue Tradisional","Bertabur Wijen","Manis Gula Aren","Diproduksi Setiap Hari","Renyah & Legit","Oleh-oleh dari Kendari"];
  const html = kata.map(k => "<span>" + esc(k) + "</span>").join("");
  $("#ribbon").innerHTML = html + html;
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
function renderCart(){
  const items = cartItems(), n = items.reduce((a, b) => a + b.q, 0);
  $("#cartCount").textContent = n;
  $("#lines").innerHTML = items.length ? items.map(i =>
    '<div class="line"><span class="nm">' + esc(i.nama) + '</span><span class="sub">' + rp(i.harga) + " " + esc(i.unit) + '</span>' +
    '<span class="qtyctl"><button type="button" data-q="' + i.id + '" data-d="-1" aria-label="Kurangi ' + esc(i.nama) + '">−</button><b>' + i.q + '</b><button type="button" data-q="' + i.id + '" data-d="1" aria-label="Tambah ' + esc(i.nama) + '">+</button></span></div>'
  ).join("") : '<div class="empty"><svg width="90" height="90" viewBox="0 0 120 120" aria-hidden="true"><use href="#i-tori"/></svg><b>Kotak pesanan masih kosong</b><span>Tambahkan kue tori dengan tombol +.</span></div>';
  const kg = items.reduce((a, b) => a + b.q * b.berat, 0);
  $("#total").textContent = rp(items.reduce((a, b) => a + b.q * b.harga, 0)) + (kg ? " · " + kg.toLocaleString("id-ID") + " kg" : "");
  refreshWa();
}
function refreshWa(){
  const v = id => $("#" + id).value.trim(), items = cartItems();
  const lines = ["Halo " + DATA.nama + ", saya mau pesan:", ""];
  items.forEach(i => lines.push("• " + i.q + "x " + i.label + " = " + rp(i.q * i.harga)));
  if (!items.length) lines.push("(belum memilih produk)");
  lines.push("", "Perkiraan total: " + rp(items.reduce((a, b) => a + b.q * b.harga, 0)), "",
    "Nama: " + (v("oNama") || "-"),
    "Tanggal: " + (v("oTgl") ? new Date(v("oTgl") + "T00:00").toLocaleDateString("id-ID", {weekday:"long", day:"numeric", month:"long", year:"numeric"}) : "-") + " pukul " + (v("oJam") || "-"),
    "Pengambilan: " + v("oCara") + (v("oCara") === "Diantar" ? " ke " + (v("oAlamat") || "-") : ""));
  if (v("oCatatan")) lines.push("Catatan: " + v("oCatatan"));
  $("#sendWa").href = waBase + "?text=" + encodeURIComponent(lines.join("\n"));
}
const tenang = matchMedia("(prefers-reduced-motion: reduce)").matches;
// sebatang tori terbang dari tombol ke kotak pesanan
function terbang(r){
  if (tenang || document.body.classList.contains("cart-open") || !Element.prototype.animate) return;
  const t = $("#cartFab").getBoundingClientRect(), im = new Image();
  im.src = "foto/batang-a.webp"; im.alt = ""; im.className = "terbang";
  im.style.left = r.left + r.width / 2 - 22 + "px"; im.style.top = r.top + r.height / 2 - 45 + "px";
  document.body.appendChild(im);
  const dx = t.left + t.width / 2 - r.left - r.width / 2, dy = t.top + t.height / 2 - r.top - r.height / 2;
  im.animate([
    {transform:"translate(0,0) scale(.5) rotate(0)", opacity:0},
    {transform:`translate(${dx * .35}px,${Math.min(dy, 0) - 130}px) scale(1.25) rotate(200deg)`, opacity:1, offset:.45},
    {transform:`translate(${dx}px,${dy}px) scale(.3) rotate(480deg)`, opacity:.9}
  ], {duration:800, easing:"cubic-bezier(.4,.1,.5,1)"}).onfinish = () => im.remove();
}
const shake = () => { const f = $("#cartFab"); f.classList.remove("shake"); void f.offsetWidth; f.classList.add("shake"); };
(() => {
  const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const t = wita();
  $("#oTgl").min = iso(t);
  $("#oTgl").value = iso(new Date(t.getTime() + 86400000));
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
    const asal = b.getBoundingClientRect();
    setQty(b.dataset.q, (cart[b.dataset.q] || 0) + Number(b.dataset.d));
    if (Number(b.dataset.d) > 0) { terbang(asal); shake(); }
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
      '<div class="item-art">' + (m.badge ? '<span class="badge">' + esc(m.badge) + "</span>" : "") +
      (m.potongan ? '<img class="potongan p-' + m.id + '" src="' + esc(m.potongan) + '" alt="' + esc(m.nama) + '">' : gambar(m)) + "</div>" +
      '<div class="item-body"><h3>' + esc(m.nama) + "</h3><p>" + esc(m.desc) + "</p>" +
      '<div class="item-foot"><span class="price">' + rp(m.harga) + " <small>" + esc(m.unit) + '</small></span><span data-ctl="' + m.id + '"></span></div></div></article>'
  ).join("") +
    '<article class="item item-alt"><div class="item-art ramai"><img class="potongan" src="foto/tumpukan-500g.webp" alt=""><img class="potongan" src="foto/tumpukan-500g.webp" alt=""><img class="potongan" src="foto/tumpukan.webp" alt=""></div>' +
    '<div class="item-body"><h3>Pesanan banyak &amp; oleh-oleh</h3><p>Untuk arisan, syukuran, kantor atau buah tangan. Tanyakan jumlah dan jadwalnya lewat WhatsApp.</p>' +
    '<div class="item-foot"><a class="btn btn-ghost btn-sm wa-link" target="_blank" rel="noopener" href="' + waBase + "?text=" + encodeURIComponent("Halo " + DATA.nama + ", saya mau pesan kue tori dalam jumlah banyak.") + '">Tanya via WhatsApp</a></div></div></article>';
  renderMenuQty();
}
function renderMenuQty(){
  $$("[data-ctl]").forEach(el => {
    const id = el.dataset.ctl, q = cart[id] || 0, nm = MENU.find(m => m.id === id).nama;
    el.innerHTML = q ? '<span class="qtyctl"><button type="button" data-q="' + id + '" data-d="-1" aria-label="Kurangi ' + esc(nm) + '">−</button><b>' + q + '</b><button type="button" data-q="' + id + '" data-d="1" aria-label="Tambah ' + esc(nm) + '">+</button></span>'
      : '<button type="button" class="add" data-q="' + id + '" data-d="1" aria-label="Tambah ' + esc(nm) + ' ke kotak pesanan"><svg class="lc" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>';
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
    $("#bWeight").textContent = q + " × " + m.label + (kg ? " = " + kg.toLocaleString("id-ID") + " kg" : "");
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
    terbang(b.getBoundingClientRect());
    b.textContent = "Masuk ke kotak pesanan ✓"; setTimeout(() => b.innerHTML = old, 1800);
    shake();
  });
  draw();
})();

/* ulasan: tampil hanya jika ada ulasan asli */
(() => {
  if (!ULASAN.length || !$("#ulasan")) return;
  $("#ulasan").hidden = false;
  const C = ["#E9C46A","#A8C686","#E7B86C","#D9AE5B"];
  $("#rvTrack").innerHTML = ULASAN.map((u, i) =>
    '<figure class="rv" style="margin:0"><span class="stars" aria-label="' + u.n + ' dari 5 bintang">' + "★".repeat(u.n) + "☆".repeat(5 - u.n) + "</span><q>" + esc(u.isi) + "</q>" +
    '<figcaption class="rv-who"><span class="av" style="background:' + C[i % C.length] + '">' + esc(u.nama[0]) + "</span><span>" + esc(u.nama) + "<small>" + esc(u.ket) + "</small></span></figcaption></figure>"
  ).join("");
})();

/* halaman ulasan */
(() => {
  if (!$("#rvGrid")) return;
  const C = ["#E9C46A","#A8C686","#E7B86C","#D9AE5B"];
  const bintang = n => "★".repeat(n) + "☆".repeat(5 - n);
  const total = ULASAN.length;
  if (total) {
    const avg = ULASAN.reduce((t, u) => t + u.n, 0) / total;
    $("#rvAvg").textContent = avg.toFixed(1).replace(".", ",");
    $("#rvStars").textContent = bintang(Math.round(avg));
    $("#rvCount").textContent = total + " ulasan";
  } else {
    // belum ada ulasan: tampilkan foto kue, bukan skor kosong
    $("#rvSum").className = "rv-foto";
    $("#rvSum").innerHTML = '<img src="foto/tori-500g.jpg" width="800" height="600" alt="Kue tori bertabur wijen">';
    
  }
  if (total) $("#rvBars").innerHTML = [5, 4, 3, 2, 1].map(k => {
    const c = ULASAN.filter(u => u.n === k).length, pct = total ? c / total * 100 : 0;
    return '<div class="rv-bar"><span>' + k + '★</span><i><b style="width:' + pct + '%"></b></i><span>' + c + "</span></div>";
  }).join("");
  $("#rvGrid").innerHTML = total
    ? ULASAN.map((u, i) =>
        '<figure class="rv-card"><span class="rv-q" aria-hidden="true">“</span><span class="stars" aria-label="' + u.n + ' dari 5 bintang">' + bintang(u.n) + "</span><blockquote>" + esc(u.isi) + "</blockquote>" +
        '<figcaption><span class="av" style="background:' + C[i % C.length] + '">' + esc(u.nama[0]) + "</span><span><b>" + esc(u.nama) + "</b><small>" + esc(u.ket || "") + "</small></span>" +
        (u.produk ? '<span class="rv-tag">' + esc(u.produk) + "</span>" : "") + "</figcaption></figure>").join("")
    : '<div class="rv-empty"><span class="rv-q" aria-hidden="true">“</span><h3>Ulasan pertama bisa dari Anda.</h3><p>Belum ada ulasan yang ditampilkan. Sudah mencoba kue tori kami? Ceritakan pengalaman Anda, nanti tampil di sini.</p><a class="btn btn-rasp btn-sm" href="#tulis">Tulis ulasan</a></div>';

  $("#rvProduk").innerHTML = MENU.map(m => "<option>" + esc(m.nama) + "</option>").join("");
  $("#rvForm").addEventListener("submit", e => {
    e.preventDefault();
    const nama = $("#rvNama").value.trim(), isi = $("#rvIsi").value.trim();
    const n = Number($("#rvForm").querySelector('input[name="n"]:checked').value);
    if (!nama || !isi) { $("#rvErr").textContent = "Isi nama dan ulasan Anda dulu, ya."; return; }
    $("#rvErr").textContent = "";
    const teks = ["Halo " + DATA.nama + ", saya mau kirim ulasan:", "", "Nama: " + nama, "Produk: " + $("#rvProduk").value, "Nilai: " + bintang(n) + " (" + n + "/5)", "Ulasan: " + isi];
    window.open(waBase + "?text=" + encodeURIComponent(teks.join("\n")), "_blank", "noopener");
  });
})();

/* muncul saat di-scroll: hanya untuk elemen di bawah layar pertama */
(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  const vh = innerHeight;
  const els = $$(".reveal").filter(el => el.getBoundingClientRect().top > vh * .9);
  els.forEach(el => el.classList.add("pre"));
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.remove("pre"); io.unobserve(e.target); }
  }), {rootMargin:"0px 0px -8% 0px"});
  els.forEach(el => io.observe(el));
})();

/* sentuhan premium: progres scroll, partikel emas, sorotan kursor, transisi halaman */
(() => {
  const bar = document.createElement("div"); bar.className = "progres"; document.body.appendChild(bar);
  const ukur = () => { const h = document.documentElement.scrollHeight - innerHeight; bar.style.setProperty("--p", h > 0 ? scrollY / h : 0); };
  addEventListener("scroll", ukur, {passive:true}); addEventListener("resize", ukur); ukur();

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  addEventListener("pointermove", e => {
    const c = e.target.closest?.(".feat,.info,.tip,.ex-card,.loc-card,.item");
    if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty("--mx", (e.clientX - r.left) + "px");
    c.style.setProperty("--my", (e.clientY - r.top) + "px");
  }, {passive:true});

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

/* poster beranda: wijen jatuh, kue bergerak mengikuti kursor dan guliran */
(() => {
  const s = $(".poster"); if (!s || tenang) return;
  const w = document.createElement("div"); w.className = "wijen"; w.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 26; i++) {
    const b = document.createElement("i");
    b.style.cssText = `left:${Math.random() * 100}%;--u:${7 + Math.random() * 9}px;--t:${6 + Math.random() * 7}s;--d:${-Math.random() * 13}s;--g:${(Math.random() - .5) * 160}px;--r:${Math.random() * 720 - 360}deg`;
    w.appendChild(b);
  }
  s.appendChild(w);
  let x = 0, y = 0, tx = 0, ty = 0, jalan = 0;
  const gambarUlang = () => {
    x += (tx - x) * .09; y += (ty - y) * .09;
    s.style.setProperty("--x", x.toFixed(3)); s.style.setProperty("--y", y.toFixed(3));
    s.style.setProperty("--s", Math.min(1, scrollY / s.offsetHeight).toFixed(3));
    jalan = Math.abs(tx - x) + Math.abs(ty - y) > .004 ? requestAnimationFrame(gambarUlang) : 0;
  };
  const mulai = () => { if (!jalan) jalan = requestAnimationFrame(gambarUlang); };
  if (matchMedia("(hover:hover)").matches) s.addEventListener("pointermove", e => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; mulai(); }, {passive:true});
  addEventListener("scroll", () => { if (scrollY < s.offsetHeight + 80) mulai(); }, {passive:true});
  new IntersectionObserver(([e]) => w.classList.toggle("henti", !e.isIntersecting)).observe(s);
})();

/* cerita rasa: batang tori berputar dan tulisan berganti saat digulir */
(() => {
  const c = $("#cerita"); if (!c || tenang) return;
  c.classList.add("hidup");
  const it = $$(".c-item", c), n = it.length;
  const f = () => {
    const r = c.getBoundingClientRect(); if (r.top > innerHeight || r.bottom < 0) return;
    const p = Math.max(0, Math.min(1, -r.top / (r.height - innerHeight)));
    c.style.setProperty("--p", p.toFixed(4));
    const k = Math.min(n - 1, Math.floor(p * n));
    c.dataset.k = k; it.forEach((e, i) => { e.classList.toggle("on", i === k); e.classList.toggle("lewat", i < k); });
  };
  addEventListener("scroll", f, {passive:true}); addEventListener("resize", f); f();
})();

/* kartu produk miring mengikuti kursor */
(() => {
  const g = $("#grid"); if (!g || tenang || !matchMedia("(hover:hover)").matches) return;
  g.addEventListener("pointermove", e => {
    const k = e.target.closest(".item"); if (!k) return;
    const r = k.getBoundingClientRect();
    k.style.setProperty("--rx", ((e.clientY - r.top) / r.height - .5) * -9 + "deg");
    k.style.setProperty("--ry", ((e.clientX - r.left) / r.width - .5) * 11 + "deg");
  }, {passive:true});
  g.addEventListener("pointerout", e => {
    const k = e.target.closest(".item"); if (k && !k.contains(e.relatedTarget)) { k.style.removeProperty("--rx"); k.style.removeProperty("--ry"); }
  });
})();
