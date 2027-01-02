"use strict";
const $ = s => document.querySelector(s), API = "api/pesanan", GRATIS_KG = 5;
const rp = n => "Rp " + n.toLocaleString("id-ID");
const esc = t => String(t).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const hariKe = n => new Date(Date.now() + 8 * 3600e3 + n * 864e5).toISOString().slice(0, 10); // waktu WITA
const tglTeks = (s, o = { weekday: "long", day: "numeric", month: "long" }) => new Date(s + "T00:00").toLocaleDateString("id-ID", o);
const KEMAS = [["q250", "pouch 250 g", .25], ["q500", "mika 500 g", .5], ["q1kg", "mika 1 kg", 1]];
const kg = o => KEMAS.reduce((s, [k, , b]) => s + (o[k] || 0) * b, 0), kgTeks = n => n.toLocaleString("id-ID") + " kg";
let HARGA = { q250: 30000, q500: 50000, q1kg: 95000 }, MODAL = null, daftar = [], keluar = [], tab = "aktif", sedang = null;
// pesanan lama dicatat sebelum ada pouch: harga dan modal pouch diambil dari yang berlaku sekarang
const hargaK = (o, k) => o.harga?.[k] ?? HARGA[k];
const kue = o => KEMAS.reduce((s, [k]) => s + (o[k] || 0) * hargaK(o, k), 0);
const total = o => kue(o) + (o.cara === "ambil" ? 0 : o.ongkir);
const modal = o => { let s = 0; for (const [k] of KEMAS) if (o[k]) { const m = o.modal?.[k] || MODAL?.[k]; if (!m) return null; s += o[k] * m; } return s; };
const ongkirToko = o => o.cara === "ambil" ? 0 : o.ongkirToko || 0; // ongkir yang ditanggung toko mengurangi untung
const untung = o => { const m = modal(o); return m === null ? null : kue(o) - m - ongkirToko(o); };
const rpm = n => n < 0 ? "−" + rp(-n) : rp(n || 0);
const wita = t => new Date(t + 8 * 3600e3).toISOString().slice(0, 10);
// pesanan lama belum punya tanggal uang masuk: pakai tanggal diterima, tetapi tidak lebih dari hari terakhir dicatat
const bayarPada = o => o.tglBayar || [o.tgl, wita(o.diubah || o.t)].sort()[0];
const isi = o => KEMAS.filter(([k]) => o[k]).map(([k, n]) => o[k] + " " + n).join(", ");
const waNomor = s => { s = s.replace(/\D/g, ""); return s.startsWith("0") ? "62" + s.slice(1) : s.startsWith("8") ? "62" + s : s; };
const LANJUT = { baru: ["dibuat", "Sudah dipesan ke pemasok"], dibuat: ["diantar", "Siap diantar"], diantar: ["selesai", "Selesai"] };
const NAMA = { baru: "Baru", dibuat: "Dipesan ke pemasok", diantar: "Diantar / siap diambil", selesai: "Selesai", batal: "Batal" };

async function minta(data, tanya = "") {
  let r;
  try { r = await fetch(API + tanya, data ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) } : {}); }
  catch { throw new Error("Tidak ada sambungan internet. Coba lagi."); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error || "Ada gangguan. Coba lagi."); e.kode = r.status; throw e; }
  return j;
}
function layar(masuk) { $("#pintu").hidden = masuk; $("#papan").hidden = $("#sisi").hidden = $("#bawah").hidden = !masuk; document.body.classList.toggle("masukAdmin", masuk); $("#tambah").hidden = !masuk || $("#vPesanan").hidden; if (!masuk && $("#lembar").open) $("#lembar").close(); }
async function muat() {
  try { const j = await minta(); daftar = j.daftar; HARGA = j.harga; MODAL = j.modal; keluar = j.pengeluaran || []; layar(true); $("#salahPapan").textContent = ""; gambar(); localStorage.setItem("tori_pemilik", "1"); if (!$("#vStat").hidden) bukaStat(); }
  catch (e) {
    if (e.kode === 401 || e.kode === 503) { layar(false); $("#salahMasuk").textContent = e.kode === 503 ? e.message : ""; }
    else { layar(true); $("#salahPapan").textContent = e.message; }
  }
}
$("#fMasuk").addEventListener("submit", async e => {
  e.preventDefault(); const b = e.submitter || $("#fMasuk button"); b.disabled = true; $("#salahMasuk").textContent = "";
  try { await minta({ aksi: "masuk", sandi: $("#sandi").value }); $("#sandi").value = ""; await muat(); }
  catch (x) { $("#salahMasuk").textContent = x.message; }
  b.disabled = false;
});
for (const t of ["#keluar", "#keluar2"]) $(t).addEventListener("click", async () => { try { await minta({ aksi: "keluar" }); daftar = []; keluar = []; $("#daftar").innerHTML = $("#lap").innerHTML = $("#hasil").innerHTML = $("#tiga").innerHTML = $("#daftarKeluar").innerHTML = $("#grafik").innerHTML = ""; kosongkanStat(); layar(false); } catch (e) { $("#salahPapan").textContent = e.message; } });

/* papan */
const TAB = { belum: o => o.status !== "batal" && !o.lunas, lunas: o => o.status !== "batal" && o.lunas };
const aktif = o => o.status !== "selesai" && o.status !== "batal";
const cocok = o => { const q = $("#cari").value.trim().toLowerCase(); return !q || [o.nama, o.wa, o.alamat, o.catatan].join(" ").toLowerCase().includes(q.replace(/^0(?=8)/, "")); };
function rincian(o) {
  return ["Halo " + o.nama + ", ini rincian pesanan kue tori Anda:", "", ...KEMAS.filter(([k]) => o[k]).map(([k, n]) => "• " + o[k] + "x " + n + " = " + rp(o[k] * hargaK(o, k))),
    o.cara === "ambil" ? "Ambil sendiri" : o.ongkir ? "Ongkir: " + rp(o.ongkir) : kg(o) >= GRATIS_KG ? "Ongkir: gratis" : "Ongkir: belum termasuk", "*Total: " + rp(total(o)) + "*" + (o.lunas ? " (sudah dibayar)" : ""), "",
    "Diterima: " + tglTeks(o.tgl) + (o.jam ? " pukul " + o.jam.replace(":", ".") : ""), ...(o.cara === "antar" && o.alamat ? ["Alamat: " + o.alamat] : []), "", "Apakah sudah benar? Terima kasih 🙏"].join("\n");
}
const tagihan = o => ["Halo " + o.nama + ", terima kasih sudah memesan kue tori 🙏", "", "Pesanan: " + isi(o), "Diterima: " + tglTeks(o.tgl), "*Total: " + rp(total(o)) + "*", "", "Pembayarannya belum kami terima. Kalau sudah ditransfer, boleh kirim buktinya ke sini ya. Terima kasih 😊"].join("\n");
function kartu(o) {
  const n = LANJUT[o.status], w = waNomor(o.wa), tagih = !o.lunas && (o.status === "selesai" || (aktif(o) && o.tgl < hariKe(0)));
  return '<article class="pes" data-id="' + o.id + '"><div class="baris"><b>' + esc(o.nama) + "</b><strong>" + rp(total(o)) + "</strong></div>" + (o.status === "batal" ? "" : '<span class="bayar ' + (o.lunas ? 'ya">Sudah dibayar' : 'blm">Belum dibayar') + "</span>") + "<p>" + isi(o) + "</p>" +
    '<p class="kecil">' + (o.jam ? "Pukul " + o.jam.replace(":", ".") + " · " : "") + (o.cara === "ambil" ? "Ambil sendiri" : "Diantar" + (o.alamat ? " ke " + esc(o.alamat) : "") + (o.ongkir ? ", ongkir " + rp(o.ongkir) : "")) + "</p>" +
    (untung(o) === null || o.status === "batal" ? "" : '<p class="kecil">Modal ' + rp(modal(o)) + (ongkirToko(o) ? " + ongkir " + rp(ongkirToko(o)) : "") + ' · <span class="' + (untung(o) < 0 ? 'blm">Rugi ' + rp(-untung(o)) : 'ya">Untung ' + rp(untung(o))) + "</span></p>") +
    (o.catatan ? '<p class="kecil">Catatan: ' + esc(o.catatan) + "</p>" : "") +
    '<p class="cap">' + NAMA[o.status] + "</p>" +
    '<div class="tombol">' + (n ? '<button type="button" class="kedua' + (tab === "belum" ? "" : " maju") + '" data-aksi="maju">' + (n[0] === "diantar" && o.cara === "ambil" ? "Siap diambil" : n[1]) + "</button>" : "") +
    (o.lunas || o.status === "batal" ? "" : '<button type="button" class="kedua' + (tab === "belum" ? " maju" : "") + '" data-aksi="lunas">Tandai dibayar</button>') +
    (tab === "lunas" ? '<button type="button" class="kedua" data-aksi="batalLunas">Batalkan tanda dibayar</button>' : "") +
    '<button type="button" class="kedua" data-aksi="ubah">Ubah</button>' +
    (w ? '<a class="kedua" target="_blank" rel="noopener noreferrer" href="https://wa.me/' + w + "?text=" + encodeURIComponent(tagih ? tagihan(o) : aktif(o) ? rincian(o) : "Halo " + o.nama + ",") + '">' + (tagih ? "Tagih lewat WA" : "Chat WA") + "</a>" : "") + "</div></article>";
}
function pasok(a) { // yang masih harus dipesan ke pemasok untuk tanggal ini
  const b = a.filter(o => o.status === "baru"); if (!b.length) return "";
  const s = Object.fromEntries(KEMAS.map(([k]) => [k, b.reduce((n, o) => n + (o[k] || 0), 0)])), m = b.some(o => modal(o) === null) ? 0 : b.reduce((n, o) => n + modal(o), 0);
  return '<p class="pasok">Pesan ke pemasok: ' + isi(s) + (m ? " = " + rp(m) : "") + "</p>";
}
function gambar() {
  const jalan = daftar.filter(aktif), sah = daftar.filter(o => o.status !== "batal"), bln = hariKe(0).slice(0, 7), jml = (a, f) => a.reduce((s, o) => s + f(o), 0);
  $("#aAktif").textContent = jalan.length; $("#jAktif").textContent = jalan.length || "";
  $("#aBelum").textContent = rp(jml(sah.filter(o => !o.lunas), total));
  const ini = hitung(bln); $("#aBulan").textContent = rp(ini.masuk); $("#aUntung").textContent = untungTeks(ini);
  gambarUang();
  $("#pesanModal").hidden = !!(MODAL && KEMAS.every(([k]) => MODAL[k])); $("#pesanModal p").textContent = MODAL ? "Isi harga beli pouch 250 g dari pemasok supaya untung pouch terhitung." : "Isi harga beli Anda dari pemasok supaya untungnya terhitung.";
  $("#jBelum").textContent = sah.filter(TAB.belum).length || "";
  const l = daftar.filter(o => (tab === "aktif" ? aktif(o) : TAB[tab] ? TAB[tab](o) : o.status === tab) && cocok(o)).sort((a, b) => (tab === "aktif" || tab === "belum" ? 1 : -1) * ((a.tgl + (a.jam || "99")) < (b.tgl + (b.jam || "99")) ? -1 : 1));
  $("#ringkas").textContent = TAB[tab] && l.length ? l.length + " pesanan, total " + rp(jml(l, total)) + (tab === "belum" ? " belum dibayar" : " sudah dibayar") : "";
  const g = new Map(); l.forEach(o => g.set(o.tgl, [...(g.get(o.tgl) || []), o]));
  $("#daftar").innerHTML = [...g].map(([t, a]) => {
    const s = Object.fromEntries(KEMAS.map(([k]) => [k, jml(a, o => o[k] || 0)])), dekat = t === hariKe(0) ? "Hari ini, " : t === hariKe(1) ? "Besok, " : "", lewat = tab === "aktif" && t < hariKe(0);
    return '<section class="hari' + (lewat ? " lewat" : "") + '"><h3>' + (lewat ? "Terlewat, " : dekat) + tglTeks(t) + "</h3><p>" + isi(s) + " (" + kgTeks(kg(s)) + ")</p>" + (tab === "aktif" ? pasok(a) : "") + a.map(kartu).join("") + "</section>";
  }).join("") || '<p class="kosong">' + ($("#cari").value.trim() ? "Tidak ada yang cocok." : tab === "aktif" ? "Belum ada pesanan aktif. Tekan “Catat pesanan” untuk mulai." : tab === "belum" ? "Semua pesanan sudah dibayar." : "Belum ada pesanan di sini.") + "</p>";
}
async function simpan(o) { const h = await minta({ aksi: "simpan", pesanan: o }), i = daftar.findIndex(x => x.id === h.id); if (i < 0) daftar.unshift(h); else daftar[i] = h; gambar(); }
$("#daftar").addEventListener("click", async e => {
  const b = e.target.closest("[data-aksi]"); if (!b) return;
  const o = daftar.find(x => x.id === b.closest(".pes").dataset.id);
  if (b.dataset.aksi === "ubah") return buka(o);
  if (b.dataset.aksi === "maju" && LANJUT[o.status][0] === "selesai" && !o.lunas && !confirm("Pesanan " + o.nama + " belum dibayar (" + rp(total(o)) + "). Tetap tandai selesai? Pesanannya masih ada di tab Belum dibayar.")) return;
  b.disabled = true; $("#salahPapan").textContent = "";
  try { await simpan(/unas$/.test(b.dataset.aksi) ? { ...o, lunas: b.dataset.aksi === "lunas", tglBayar: hariKe(0) } : { ...o, status: LANJUT[o.status][0] }); }
  catch (x) { b.disabled = false; if (x.kode === 401) layar(false); else { $("#salahPapan").textContent = x.message; $("#salahPapan").scrollIntoView({ block: "center" }); } }
});
document.querySelectorAll("[data-tab]").forEach(b => b.addEventListener("click", () => { tab = b.dataset.tab; document.querySelectorAll("[data-tab]").forEach(x => x.setAttribute("aria-pressed", x === b)); gambar(); }));
$("#cari").addEventListener("input", gambar);
const tglXl = t => t ? { tgl: t } : "", dicetak = () => new Date().toLocaleString("id-ID", { timeZone: "Asia/Makassar", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }) + " WITA", judulXl = a => a.map(v => ({ v, g: 2 }));
$("#unduh").addEventListener("click", () => {
  const uang = v => ({ v, g: 3 }), l = [...daftar].sort((a, b) => a.tgl < b.tgl ? -1 : 1), K = ["Tanggal diterima", "Jam", "Nama", "WhatsApp", "Pouch 250 g", "Mika 500 g", "Mika 1 kg", "Harga kue", "Ongkir", "Total", "Modal", "Ongkir ditanggung toko", "Untung", "Pengambilan", "Alamat", "Catatan", "Status", "Dibayar", "Tanggal uang masuk", "Dicatat"];
  Laporan.excel([{ nama: "Pesanan", lebar: [16, 8, 22, 17, 9, 9, 9, 14, 13, 14, 14, 14, 14, 14, 32, 28, 20, 10, 16, 14], beku: 4, saring: "A4:T" + (l.length + 4), baris: [[{ v: "Tori Kendari · Daftar Pesanan", g: 1 }], [{ v: "Dicetak " + dicetak(), g: 7 }], [], judulXl(K),
    ...l.map(o => [tglXl(o.tgl), o.jam, o.nama, o.wa, o.q250 || 0, o.q500, o.q1kg, uang(kue(o)), uang(o.cara === "ambil" ? 0 : o.ongkir), uang(total(o)), modal(o) === null ? "" : uang(modal(o)), uang(ongkirToko(o)), untung(o) === null ? "" : uang(untung(o)), o.cara === "ambil" ? "Ambil sendiri" : "Diantar", { v: o.alamat, g: 9 }, { v: o.catatan, g: 9 }, NAMA[o.status], o.lunas ? "Ya" : "Belum", o.lunas ? tglXl(bayarPada(o)) : "", tglXl(wita(o.t))])] }], "pesanan-tori-" + hariKe(0));
});

/* keuangan: dihitung dari pesanan yang sudah dibayar, menurut tanggal uang masuk */
let per = "hari", titik = hariKe(0);
function hitung(awal) {
  const a = daftar.filter(o => o.status !== "batal" && o.lunas && bayarPada(o).startsWith(awal)), j = f => a.reduce((s, o) => s + f(o), 0);
  const h = { n: a.length, q250: j(o => o.q250 || 0), q500: j(o => o.q500), q1kg: j(o => o.q1kg), masuk: j(total), modal: j(o => modal(o) || 0), kurang: a.filter(o => modal(o) === null).length,
    ongkir: j(o => total(o) - kue(o) + ongkirToko(o)), lain: keluar.filter(x => x.tgl.startsWith(awal)).reduce((s, x) => s + x.jumlah, 0) };
  h.untung = h.masuk - h.modal - h.ongkir - h.lain; return h;
}
const JENIS = { ongkir: "Ongkir tambahan", bensin: "Bensin", kemasan: "Plastik / kemasan", iklan: "Iklan", lain: "Lainnya" }, jenis = x => JENIS[x.jenis] ? x.jenis : "lain", namaKeluar = x => jenis(x) === "lain" ? x.ket : (x.jenis === "ongkir" ? "Ongkir" : JENIS[x.jenis]) + (x.ket ? ": " + x.ket : "");
const untungTeks = h => h.kurang ? "–" : rpm(h.untung), warna = h => h.kurang || !h.untung ? "" : h.untung < 0 ? "minus" : "plus";
const namaMasa = m => m.length === 10 ? tglTeks(m, { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : m.length === 7 ? tglTeks(m + "-01", { month: "long", year: "numeric" }) : m;
const lingkup = () => per === "hari" ? titik.slice(0, 7) : per === "bulan" ? titik.slice(0, 4) : "";
function barisUang() { // satu baris per hari, bulan atau tahun yang ada isinya
  const p = { hari: 10, bulan: 7, tahun: 4 }[per], l = lingkup();
  return [...new Set([...daftar.filter(o => o.status !== "batal" && o.lunas).map(bayarPada), ...keluar.map(x => x.tgl)].filter(t => t.startsWith(l)).map(t => t.slice(0, p)))].sort().reverse().map(m => [m, hitung(m)]);
}
function gambarUang() {
  const kini = hariKe(0), l = lingkup(), h = hitung(l), b = barisUang(), jual = isi(h);
  $("#tiga").innerHTML = [["Hari ini", kini], ["Bulan ini", kini.slice(0, 7)], ["Tahun ini", kini.slice(0, 4)]].map(([n, m]) => { const x = hitung(m); return "<div><span>" + n + "</span><b>" + rp(x.masuk) + '</b><small>' + x.n + ' pesanan · untung <span class="' + warna(x) + '">' + untungTeks(x) + "</span></small></div>"; }).join("");
  $("#geser").hidden = per === "tahun"; $("#masa").textContent = l ? namaMasa(l) : ""; $("#lanjut").disabled = l >= kini.slice(0, l.length);
  $("#kolom").textContent = { hari: "Tanggal", bulan: "Bulan", tahun: "Tahun" }[per];
  $("#hasil").innerHTML = [["Pemasukan", rp(h.masuk)], ["Modal kue", h.kurang ? "belum diisi" : rpm(-h.modal)], ["Ongkir di pesanan", rpm(-h.ongkir)], ...(h.lain ? Object.keys(JENIS).map(j => [j === "lain" ? "Pengeluaran lainnya" : JENIS[j], keluar.filter(x => jenis(x) === j && x.tgl.startsWith(l)).reduce((s, x) => s + x.jumlah, 0)]).filter(x => x[1]).map(([n, v]) => [n, rpm(-v)]) : [["Pengeluaran lain", rp(0)]])].map(([n, v]) => "<div><dt>" + n + "</dt><dd>" + v + "</dd></div>").join("") +
    '<div class="akhir"><dt>Untung bersih</dt><dd class="' + warna(h) + '">' + untungTeks(h) + "</dd></div>";
  $("#infoUang").textContent = (h.kurang ? "Isi harga modal dulu di halaman Pesanan supaya untungnya terhitung. " : "") + (jual ? "Terjual " + jual + " (" + kgTeks(kg(h)) + ") dari " + h.n + " pesanan." : "");
  $("#lap").innerHTML = b.map(([m, x]) => "<tr><th scope=\"row\">" + (per === "hari" ? namaMasa(m) : '<button type="button" class="polos" data-masa="' + m + '">' + namaMasa(m) + "</button>") + "<small>" + x.n + " pesanan" + (x.lain ? ", keluar " + rp(x.lain) : "") + "</small></th><td>" + rp(x.masuk) + '</td><td class="' + warna(x) + '">' + untungTeks(x) + "</td></tr>").join("") || '<tr><td colspan="3" class="kosong">Belum ada uang masuk atau keluar.</td></tr>';
  $("#ekspor").hidden = !b.length; $("#masaEkspor").textContent = l ? namaMasa(l) : "Semua tahun"; gambarGrafik();
  const k = keluar.filter(x => x.tgl.startsWith(l)).sort((a, c) => a.tgl < c.tgl ? 1 : a.tgl > c.tgl ? -1 : c.t - a.t);
  $("#daftarKeluar").innerHTML = k.map(x => '<li data-id="' + x.id + '"><span>' + esc(namaKeluar(x)) + "<small>" + tglTeks(x.tgl, { day: "numeric", month: "long", year: "numeric" }) + "</small></span><b>" + rp(x.jumlah) + '</b><button type="button" class="hapus" aria-label="Hapus ' + esc(namaKeluar(x)) + '">Hapus</button></li>').join("") || '<li class="kosong">Belum ada pengeluaran lain.</li>';
}
const tekan = (n, v) => document.querySelectorAll("[data-" + n + "]").forEach(x => x.setAttribute("aria-pressed", x.dataset[n] === v));
const pilihPer = v => { per = v; tekan("per", v); gambarUang(); };
document.querySelectorAll("[data-lihat]").forEach(b => b.addEventListener("click", () => { const k = b.dataset.lihat; tekan("lihat", k); $("#vUang").hidden = k !== "uang"; $("#vStat").hidden = k !== "stat"; $("#vPesanan").hidden = $("#tambah").hidden = k !== "pesanan"; if (k === "uang") gambarUang(); if (k === "stat") bukaStat(); scrollTo({ top: 0 }); }));
document.querySelectorAll("[data-per]").forEach(b => b.addEventListener("click", () => { titik = hariKe(0); pilihPer(b.dataset.per); }));
const geser = n => { const [y, m] = titik.split("-").map(Number); titik = per === "hari" ? new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 10) : y + n + "-01-01"; gambarUang(); };
$("#mundur").addEventListener("click", () => geser(-1)); $("#lanjut").addEventListener("click", () => geser(1));
$("#lap").addEventListener("click", e => { const b = e.target.closest("[data-masa]"); if (!b) return; titik = (b.dataset.masa + "-01-01").slice(0, 10); pilihPer(per === "tahun" ? "bulan" : "hari"); });
/* grafik batang. D: [kunci, data]; seri: [{k: warna, nama, v: nilai, teks}] */
function grafikBatang(w, D, seri, { label, nama, aria, kosong, rapat = 34, satuan = rpRingkas, bulat = false }) {
  const W = Math.max(240, w.clientWidth || 560), H = 250, kiri = bulat ? 34 : 46, bawah = 24, atas = 10, nilai = D.flatMap(([, x]) => seri.map(s => s.v(x))), mks = Math.max(0, ...nilai), min = Math.min(0, ...nilai);
  if (!mks && !min) { w.innerHTML = '<p class="kosong">' + kosong + "</p>"; return; }
  const kasar = (mks - min) / 4, p10 = 10 ** Math.floor(Math.log10(kasar)), lg = [1, 2, 2.5, 5, 10].map(x => x * p10).find(x => x >= kasar), langkah = bulat ? Math.max(1, Math.ceil(lg)) : lg, T = Math.ceil(mks / langkah) * langkah, B = Math.floor(min / langkah) * langkah;
  const n = seri.length, y = v => atas + (T - v) / (T - B) * (H - atas - bawah), slot = (W - kiri - 4) / D.length, tebal = Math.max(2, Math.min(n > 1 ? 20 : 26, (slot - 4) / n - (n > 1 ? 1 : 0)));
  let s = ""; for (let v = B; v <= T + langkah / 1e3; v += langkah) s += `<line x1="${kiri}" x2="${W}" y1="${y(v)}" y2="${y(v)}" class="${Math.abs(v) < langkah / 1e3 ? "nol" : "grs"}"/><text x="${kiri - 8}" y="${y(v) + 4}" text-anchor="end">${satuan(Math.round(v))}</text>`;
  const batang = (x, v, k) => { if (!v) return ""; const a = y(0), b = y(v), t = Math.abs(a - b), r = Math.min(4, tebal / 2, t), d = v > 0 ? 1 : -1; return `<path class="${k}" d="M${x} ${a}V${b + d * r}Q${x} ${b} ${x + r} ${b}H${x + tebal - r}Q${x + tebal} ${b} ${x + tebal} ${b + d * r}V${a}Z"/>`; };
  const jarang = Math.ceil(D.length / Math.floor((W - kiri) / rapat));
  D.forEach(([m, x], i) => { const c = kiri + slot * (i + .5), awal = c - (tebal * n + 2 * (n - 1)) / 2; s += seri.map((q, j) => batang(awal + j * (tebal + 2), q.v(x), q.k)).join("") + (i % jarang ? "" : `<text x="${c}" y="${H - 5}" text-anchor="middle">${label(m, i)}</text>`) + `<rect class="sasar" data-i="${i}" x="${kiri + slot * i}" y="0" width="${slot}" height="${H - bawah}"/>`; });
  w.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${aria}">${s}</svg><div class="tip" hidden></div>`;
  const tip = w.querySelector(".tip"), tunjuk = e => { const r = e.target.closest(".sasar"); if (!r) { tip.hidden = true; return; } const [m, x] = D[r.dataset.i]; tip.innerHTML = "<b>" + nama(m) + "</b>" + seri.map(q => `<span><i class="${q.k}"></i>${q.nama} <strong>${q.teks(x)}</strong></span>`).join(""); tip.hidden = false; const c = kiri + slot * (Number(r.dataset.i) + .5); tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, c - tip.offsetWidth / 2)) + "px"; };
  const g = w.firstElementChild; g.addEventListener("pointermove", tunjuk); g.addEventListener("pointerdown", tunjuk); g.addEventListener("pointerleave", () => tip.hidden = true);
}
const rpRingkas = v => v === 0 ? "0" : Math.abs(v) >= 1e6 ? (v / 1e6).toLocaleString("id-ID") + " jt" : (v / 1e3).toLocaleString("id-ID") + " rb";
const SERI_MASUK = { k: "s1", nama: "Pemasukan", v: x => x.masuk, teks: x => rp(x.masuk) }, SERI_UNTUNG = { k: "s2", nama: "Untung", v: x => x.kurang ? 0 : x.untung, teks: x => untungTeks(x) };
function gambarGrafik() {
  const l = lingkup(), th = Number(hariKe(0).slice(0, 4)), pertama = Math.min(th, ...barisUang().map(([m]) => Number(m.slice(0, 4))));
  const M = per === "hari" ? Array.from({ length: new Date(Number(l.slice(0, 4)), Number(l.slice(5)), 0).getDate() }, (_, i) => l + "-" + String(i + 1).padStart(2, "0")) : per === "bulan" ? Array.from({ length: 12 }, (_, i) => l + "-" + String(i + 1).padStart(2, "0")) : Array.from({ length: th - pertama + 1 }, (_, i) => String(pertama + i));
  $("#judulGrafik").textContent = "Pemasukan dan untung per " + per;
  grafikBatang($("#grafik"), M.map(m => [m, hitung(m)]), [SERI_MASUK, SERI_UNTUNG], { nama: namaMasa, rapat: per === "hari" ? 26 : 34, label: (m, i) => per === "hari" ? i + 1 : per === "bulan" ? tglTeks(m + "-01", { month: "short" }) : m, aria: "Grafik pemasukan dan untung. Angkanya ada di tabel di bawah.", kosong: "Belum ada uang masuk di masa ini." });
}
let lebarLama = 0; new ResizeObserver(() => { const n = $("#grafik").clientWidth; if (n && Math.abs(n - lebarLama) > 1 && !$("#vUang").hidden) { lebarLama = n; gambarGrafik(); } }).observe($("#wGrafik"));

/* laporan keuangan: isi yang sama untuk PDF, Excel dan cetak */
const masaTeks = () => { const l = lingkup(); return l ? (l.length === 4 ? "Tahun " + l : namaMasa(l)) : "Semua tahun"; }, berkasNama = () => "laporan-keuangan-tori-" + (lingkup() || "semua");
function dataLaporan() {
  const l = lingkup();
  return { h: hitung(l), baris: barisUang().reverse(), pes: daftar.filter(o => o.status !== "batal" && o.lunas && bayarPada(o).startsWith(l)).sort((a, b) => bayarPada(a) < bayarPada(b) ? -1 : 1), kel: keluar.filter(x => x.tgl.startsWith(l)).sort((a, b) => a.tgl < b.tgl ? -1 : 1) };
}
const jenisTeks = x => x.jenis === "ongkir" ? "Ongkir" : JENIS[jenis(x)];
function laporanPdf() {
  const { h, baris, pes, kel } = dataLaporan(), t = o => tglTeks(o, { day: "2-digit", month: "short", year: "numeric" }), u = v => v ? rpm(v) : "0", m = x => x.kurang ? "-" : u(x.modal), un = x => x.kurang ? "-" : u(x.untung);
  return Laporan.pdf({ judul: "Laporan Keuangan", masa: masaTeks(), dicetak: dicetak(), oleh: "Septyadi Madao",
    kotak: [["Pemasukan", rp(h.masuk), "#C98500"], ["Modal dan biaya", h.kurang ? "-" : rp(h.modal + h.ongkir + h.lain), "#A93416"], ["Untung bersih", h.kurang ? "-" : rpm(h.untung), "#1F7040"], ["Terjual dari " + h.n + " pesanan", kgTeks(kg(h)), "#2B110A"]],
    tabel: [{ judul: "Ringkasan per " + per, kolom: [[$("#kolom").textContent, 25], ["Pesanan", 12, 1], ["Pemasukan", 18, 1], ["Modal", 18, 1], ["Ongkir", 16, 1], ["Lainnya", 16, 1], ["Untung", 18, 1]], baris: baris.map(([k, x]) => [per === "hari" ? t(k) : namaMasa(k), x.n, u(x.masuk), m(x), u(x.ongkir), u(x.lain), un(x)]), akhir: ["Total", h.n, u(h.masuk), m(h), u(h.ongkir), u(h.lain), un(h)] },
      { judul: "Pesanan yang sudah dibayar", kolom: [["Uang masuk", 17], ["Nama", 26], ["Isi pesanan", 33], ["Total", 18, 1], ["Untung", 18, 1]], baris: pes.map(o => [t(bayarPada(o)), o.nama, isi(o), rp(total(o)), untung(o) === null ? "-" : rpm(untung(o))]), kosong: "Belum ada pesanan yang dibayar." },
      { judul: "Pengeluaran lain", kolom: [["Tanggal", 17], ["Jenis", 24], ["Keterangan", 45], ["Jumlah", 20, 1]], baris: kel.map(x => [t(x.tgl), jenisTeks(x), x.ket || "-", rp(x.jumlah)]), akhir: kel.length ? ["Total", "", "", rp(h.lain)] : null, kosong: "Belum ada pengeluaran lain." }] });
}
function laporanExcel() {
  const { h, baris, pes, kel } = dataLaporan(), r = (v, f) => ({ v, g: f ? 4 : 3, f }), a = 6, z = a + baris.length - 1, jml = (k, v, g = 4) => ({ v, g, f: `SUM(${k}${a}:${k}${z})` }), kos = { v: "belum diisi", g: 7 };
  const kep = x => [[{ v: "Tori Kendari · " + x, g: 1 }], [{ v: masaTeks(), g: 7 }], [{ v: "Dicetak " + dicetak() + " oleh Septyadi Madao", g: 7 }], []];
  const lembar = [{ nama: "Ringkasan", lebar: [22, 11, 11, 11, 11, 17, 17, 16, 18, 18], beku: 5, baris: [...kep("Laporan Keuangan"), judulXl([$("#kolom").textContent, "Pesanan", "Pouch 250 g", "Mika 500 g", "Mika 1 kg", "Pemasukan", "Modal kue", "Ongkos kirim", "Pengeluaran lain", "Untung bersih"]),
    ...baris.map(([m, x], i) => { const n = a + i; return [per === "hari" ? { tgl: m } : namaMasa(m), x.n, x.q250, x.q500, x.q1kg, r(x.masuk), x.kurang ? kos : r(x.modal), r(x.ongkir), r(x.lain), x.kurang ? kos : { v: x.untung, g: 3, f: `F${n}-G${n}-H${n}-I${n}` }]; }),
    [{ v: "Total", g: 6 }, jml("B", h.n, 8), jml("C", h.q250, 8), jml("D", h.q500, 8), jml("E", h.q1kg, 8), jml("F", h.masuk), h.kurang ? kos : jml("G", h.modal), jml("H", h.ongkir), jml("I", h.lain), h.kurang ? kos : jml("J", h.untung)]] }];
  const akhir = (n, k, v, kol) => n ? [Object.assign([], { 0: { v: "Total", g: 6 } }, Object.fromEntries(Array.from({ length: kol - 1 }, (_, i) => [i + 1, { v: " ", g: 6 }])), Object.fromEntries(k.map((c, i) => [c.charCodeAt(0) - 65, { v: v[i], g: 4, f: `SUM(${c}6:${c}${n + 5})` }])))] : [];
  lembar.push({ nama: "Pesanan dibayar", lebar: [15, 24, 11, 11, 11, 16, 15, 16, 16, 18, 16], beku: 5, baris: [...kep("Pesanan yang Sudah Dibayar"), judulXl(["Uang masuk", "Nama", "Pouch 250 g", "Mika 500 g", "Mika 1 kg", "Harga kue", "Ongkir", "Total", "Modal", "Ongkir ditanggung toko", "Untung"]), ...pes.map(o => [{ tgl: bayarPada(o) }, o.nama, o.q250 || 0, o.q500, o.q1kg, r(kue(o)), r(total(o) - kue(o)), r(total(o)), modal(o) === null ? kos : r(modal(o)), r(ongkirToko(o)), untung(o) === null ? kos : r(untung(o))]),
    ...akhir(pes.length, ["F", "G", "H", "I", "J", "K"], [kue, o => total(o) - kue(o), total, o => modal(o) || 0, ongkirToko, o => untung(o) || 0].map(f => pes.reduce((s, o) => s + f(o), 0)), 11)] });
  lembar.push({ nama: "Pengeluaran lain", lebar: [15, 24, 44, 18], beku: 5, baris: [...kep("Pengeluaran Lain"), judulXl(["Tanggal", "Jenis", "Keterangan", "Jumlah"]), ...kel.map(x => [{ tgl: x.tgl }, jenisTeks(x), { v: x.ket || "", g: 9 }, r(x.jumlah)]), ...akhir(kel.length, ["D"], [h.lain], 4)] });
  Laporan.excel(lembar, berkasNama());
}
$("#unduhUang").addEventListener("click", laporanExcel);
$("#unduhPdf").addEventListener("click", async e => { const b = e.currentTarget; b.disabled = true; try { Laporan.unduh(await laporanPdf(), berkasNama() + ".pdf"); } catch { $("#salahPapan").textContent = "PDF gagal dibuat. Coba lagi."; } b.disabled = false; });
$("#cetak").addEventListener("click", async () => { // tab dibuka lebih dulu supaya tidak diblokir peramban
  const t = window.open("", "_blank"), b = await laporanPdf(), u = URL.createObjectURL(b); if (t) t.location = u; else Laporan.unduh(b, berkasNama() + ".pdf"); setTimeout(() => URL.revokeObjectURL(u), 600000);
});

/* sapaan dan jam WITA */
const detak = () => {
  const d = new Date(Date.now() + 8 * 3600e3), j = d.getUTCHours();
  $("#jam").textContent = d.toISOString().slice(11, 19).replace(/:/g, "."); $("#tglKini").textContent = "WITA · " + tglTeks(hariKe(0), { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  $("#salam").textContent = "Selamat " + (j < 4 ? "malam" : j < 11 ? "pagi" : j < 15 ? "siang" : j < 18 ? "sore" : "malam");
}; detak(); setInterval(detak, 1000);
const FK = $("#fKeluar").elements;
function segarKeluar() {
  $("#infoJenis").textContent = FK.jenis.value === "ongkir" ? "Untuk ongkir yang belum diisi di pesanan, misalnya ongkir dari pemasok. Kalau sudah diisi di pesanan, jangan dicatat lagi supaya tidak terpotong dua kali." : "";
  $("#iKet").hidden = FK.jenis.value === "lain";
}
$("#fKeluar").addEventListener("change", segarKeluar);
$("#tambahKeluar").addEventListener("click", () => { $("#fKeluar").reset(); segarKeluar(); FK.tgl.value = FK.tgl.max = hariKe(0); $("#salahKeluar").textContent = ""; $("#lembarKeluar").showModal(); });
$("#tutupKeluar").addEventListener("click", () => $("#lembarKeluar").close());
$("#fKeluar").addEventListener("submit", async e => {
  e.preventDefault(); const b = $("#fKeluar .utama"); if (b.disabled) return; b.disabled = true; $("#salahKeluar").textContent = "";
  try { keluar.unshift(await minta({ aksi: "catatKeluar", pengeluaran: { jenis: FK.jenis.value, ket: FK.ket.value, jumlah: angka(FK.jumlah.value), tgl: FK.tgl.value } })); gambar(); $("#lembarKeluar").close(); }
  catch (x) { $("#salahKeluar").textContent = x.message; }
  b.disabled = false;
});
$("#daftarKeluar").addEventListener("click", async e => {
  const b = e.target.closest(".hapus"); if (!b) return; const x = keluar.find(k => k.id === b.closest("li").dataset.id);
  if (!confirm("Hapus pengeluaran " + namaKeluar(x) + " (" + rp(x.jumlah) + ")?")) return;
  b.disabled = true; $("#salahPapan").textContent = "";
  try { await minta({ aksi: "hapusKeluar", id: x.id }); keluar = keluar.filter(k => k !== x); gambar(); } catch (y) { b.disabled = false; if (y.kode === 401) layar(false); else { $("#salahPapan").textContent = y.message; $("#salahPapan").scrollIntoView({ block: "center" }); } }
});

/* formulir */
const F = $("#fPesan").elements, angka = s => parseInt(String(s).replace(/\D/g, ""), 10) || 0;
const ambil = () => ({ ...(sedang ? { id: sedang.id, harga: sedang.harga, modal: sedang.modal } : {}), nama: F.nama.value, wa: F.wa.value, q250: angka(F.q250.value), q500: angka(F.q500.value), q1kg: angka(F.q1kg.value), tgl: F.tgl.value, jam: F.jam.value, cara: F.cara.value, ongkir: F.cara.value === "ambil" ? 0 : angka(F.ongkir.value), ongkirToko: F.cara.value === "ambil" || $("#wToko").hidden ? 0 : angka(F.ongkirToko.value), alamat: F.cara.value === "ambil" ? "" : F.alamat.value, catatan: F.catatan.value, status: F.status.value, lunas: F.lunas.checked, tglBayar: F.lunas.checked ? F.tglBayar.value : "" });
function segar() {
  $("#wToko").hidden = F.cara.value === "ambil" || (kg({ q250: angka(F.q250.value), q500: angka(F.q500.value), q1kg: angka(F.q1kg.value) }) < GRATIS_KG && !angka(F.ongkirToko.value));
  const o = ambil(), antar = o.cara === "antar", u = untung(o);
  $("#untung").textContent = u === null || !kue(o) ? "" : u < 0 ? "Rugi " + rp(-u) : "Untung " + rp(u); $("#untung").style.color = u < 0 ? "var(--bata)" : "";
  $("#wBayar").hidden = !F.lunas.checked;
  $("#wAlamat").hidden = $("#wOngkir").hidden = !antar;
  $("#total").textContent = rp(total(o));
  $("#infoOngkir").textContent = !antar ? "" : kg(o) >= GRATIS_KG ? "Pesanan " + kgTeks(kg(o)) + ": gratis ongkir untuk pembeli, isi 0. Biaya kirimnya isi di bawah." : o.ongkir ? "" : "Ongkir ditanggung pembeli. Isi kalau biayanya sudah diketahui.";
  $("#infoTgl").textContent = !sedang && o.tgl && o.tgl < hariKe(1) ? "Tanggal ini kurang dari sehari sebelumnya." : "";
}
function buka(o) {
  sedang = o || null; $("#fPesan").reset();
  const d = o || { tgl: hariKe(1), status: "baru", cara: "antar", q250: 0, q500: 0, q1kg: 0, ongkir: 0, ongkirToko: 0 };
  for (const k of ["nama", "wa", "q250", "q500", "q1kg", "tgl", "jam", "cara", "ongkir", "ongkirToko", "alamat", "catatan", "status"]) F[k].value = d[k] ?? (k === "ongkirToko" || k === "q250" ? 0 : "");
  F.lunas.checked = !!d.lunas; F.tglBayar.max = hariKe(0); F.tglBayar.value = d.lunas ? bayarPada(d) : hariKe(0); $("#judul").textContent = o ? "Ubah pesanan" : "Catat pesanan";
  $("#tempel").hidden = !!o; $("#tempel").open = false; $("#teks").value = ""; $("#hapus").hidden = $("#wStatus").hidden = !o;
  $("#salahPesan").textContent = $("#infoBaca").textContent = ""; segar(); $("#lembar").showModal(); $("#lembar").scrollTop = 0;
}
$("#tambah").addEventListener("click", () => buka());
$("#tutup").addEventListener("click", () => $("#lembar").close());
$("#fPesan").addEventListener("input", segar);
$("#fPesan").addEventListener("click", e => { const b = e.target.closest("[data-n]"); if (!b) return; F[b.dataset.n].value = Math.min(999, Math.max(0, angka(F[b.dataset.n].value) + Number(b.dataset.d))); segar(); });
$("#fPesan").addEventListener("submit", async e => {
  e.preventDefault(); const b = $("#simpan"); if (b.disabled) return; b.disabled = true; $("#salahPesan").textContent = "";
  try { await simpan(ambil()); $("#lembar").close(); } catch (x) { $("#salahPesan").textContent = x.kode === 401 ? "Sesi habis. Buka halaman ini di tab baru, masuk lagi, lalu tekan Simpan." : x.message; }
  b.disabled = false;
});
$("#hapus").addEventListener("click", async () => {
  if (!sedang || !confirm("Hapus pesanan " + sedang.nama + " selamanya? Kalau hanya dibatalkan, ubah statusnya menjadi Batal.")) return;
  try { await minta({ aksi: "hapus", id: sedang.id }); daftar = daftar.filter(x => x.id !== sedang.id); gambar(); $("#lembar").close(); } catch (x) { $("#salahPesan").textContent = x.message; }
});

/* harga modal */
const FM = $("#fModal").elements;
const bukaModal = () => { FM.q250.value = MODAL?.q250 || ""; FM.q500.value = MODAL?.q500 || ""; FM.q1kg.value = MODAL?.q1kg || ""; $("#salahModal").textContent = ""; $("#lembarModal").showModal(); };
$("#aturModal").addEventListener("click", bukaModal); $("#isiModal").addEventListener("click", bukaModal);
$("#tutupModal").addEventListener("click", () => $("#lembarModal").close());
$("#fModal").addEventListener("submit", async e => {
  e.preventDefault(); const b = $("#fModal .utama"); if (b.disabled) return; b.disabled = true;
  try { MODAL = (await minta({ aksi: "modal", modal: { q250: angka(FM.q250.value), q500: angka(FM.q500.value), q1kg: angka(FM.q1kg.value) } })).modal; gambar(); $("#lembarModal").close(); }
  catch (x) { $("#salahModal").textContent = x.message; }
  b.disabled = false;
});

/* baca pesan WhatsApp: pesan otomatis dari website, atau chat biasa */
const BULAN = ["jan", "feb", "mar", "apr", "mei", "jun", "jul", "agu", "sep", "okt", "nov", "des"], KATA = { satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10 };
function bacaPesan(t) {
  const o = {}, kol = n => { const m = t.match(new RegExp("^[ \\t]*" + n + "[ \\t]*[:=][ \\t]*(.+)$", "im")); return m && m[1].trim() !== "-" ? m[1].trim() : ""; };
  const nm = kol("nama(?: pemesan)?"); if (nm) o.nama = nm;
  // jumlah: buang harga dulu supaya tidak terbaca sebagai jumlah
  let s = t.toLowerCase().replace(/=\s*rp.*$/gm, "").replace(/^.*(perkiraan total|ongkir|alamat|tanggal|catatan).*$/gm, "").replace(/rp\.?\s*[\d.]+/g, "").replace(/\b(satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh)\b/g, k => KATA[k]);
  const kemas = "(?:x|mika|pouch|bungkus|bks|kotak|pcs|pack|buah|biji|kue|tori|yang|yg|ukuran|isi|\\s)*";
  const pungut = re => { let n = 0; s = s.replace(re, (_, a, z) => { const b = typeof z === "string" ? z : ""; n += Number(a) || Number(b) || 1; return " ; " + (a ? b : ""); }); return n; };
  // jumlah yang ditulis di belakang ("500 g 2"), tetapi bukan tanggal, jam atau jumlah kemasan berikutnya
  const akhir = "(?:\\s*(?:x|=|:|nya)?\\s*(\\d{1,2})(?![\\d/.:-]|\\s*(?:kg|kilo|g|mika|pouch|x|yang|yg|jan|feb|mar|apr|mei|jun|jul|agu|sep|okt|nov|des)))?";
  let q2 = pungut(new RegExp("(?:\\b(\\d{1,3})(?=\\s|x|m|p)" + kemas + "\\s*)?(?:\\b250\\s*(?:gram|gr|g)\\b|(?:\\b1/4|¼|\\bseperempat)\\s*(?:kilogram|kilo|kg)\\b)" + akhir.replace("|pouch", ""), "g"));
  if (!q2) q2 = pungut(/\b(\d{1,3})\s*(?:x\s*)?pouch\b(?!\s*(?:500|1\s*k))/g);
  const q5 = pungut(new RegExp("(?:\\b(\\d{1,3})(?=\\s|x|m)" + kemas + "\\s*)?(?:\\b500\\s*(?:gram|gr|g)\\b|(?:\\b1/2|½|\\bsetengah)\\s*(?:kilogram|kilo|kg)\\b)" + akhir, "g"));
  let q1 = pungut(new RegExp("\\b(\\d{1,3})\\s*(?:x|mika|bungkus|bks|kotak|pcs|pack|yang|yg)" + kemas + "\\s*1\\s*(?:kilogram|kilo|kg)\\b", "g"));
  q1 += pungut(new RegExp("\\b1()\\s*(?:kilogram|kilo|kg)\\b" + akhir, "g")) + pungut(/\b(\d{1,3})\s*(?:kilogram|kilo|kg)\b/g) + pungut(/\bsekilo()\b/g);
  if (q2) o.q250 = q2; if (q5) o.q500 = q5; if (q1) o.q1kg = q1;
  const k = t.toLowerCase(), th = Number(hariKe(0).slice(0, 4)), rakit = (y, b, h) => { const r = [y, String(b).padStart(2, "0"), String(h).padStart(2, "0")].join("-"); return !isNaN(Date.parse(r)) && new Date(r).toISOString().slice(0, 10) === r ? r : ""; };
  const bersih = k.replace(/\[[^\]\n]*\d[^\]\n]*\]/g, " ");
  let m = bersih.match(/\b(\d{1,2})\s+(jan|feb|mar|apr|mei|jun|jul|agu|sep|okt|nov|des)[a-z]*\.?(?:\s+(\d{4}))?/), d = "";
  if (m) d = rakit(m[3] || th, BULAN.indexOf(m[2]) + 1, m[1]);
  else if (m = bersih.match(/\b(\d{1,2})[\/-](\d{1,2})(?:[\/-](\d{4}|\d{2}))?\b/)) { if (m[0] !== "1/2" && m[0] !== "1/4") d = rakit(m[3] ? (m[3].length === 2 ? "20" + m[3] : m[3]) : th, m[2], m[1]); }
  if (m && d && !m[3] && d < hariKe(0)) d = th + 1 + d.slice(4);
  if (!d && /\blusa\b/.test(bersih)) d = hariKe(2); else if (!d && /\bbesok\b/.test(bersih)) d = hariKe(1);
  if (d) o.tgl = d;
  m = bersih.match(/\b(?:pukul|jam)\s*(\d{1,2})(?:[.:](\d{2}))?\s*(pagi|siang|sore|malam)?/);
  if (m) { let j = Number(m[1]); if (j < 12 && (/sore|malam/.test(m[3]) || (m[3] === "siang" && j < 6))) j += 12; if (j < 24) o.jam = String(j).padStart(2, "0") + ":" + (m[2] || "00"); }
  const p = kol("pengambilan"); if (/^ambil/i.test(p) || (!p && /\b(ambil sendiri|saya ambil|sy ambil)\b/.test(k))) o.cara = "ambil"; else if (p) o.cara = "antar";
  const al = kol("alamat(?: antar)?") || (p.match(/^diantar ke (.+)$/i) || [])[1]; if (al && al !== "-") o.alamat = al;
  const c = kol("catatan"); if (c) o.catatan = c;
  m = t.replace(/[ -]/g, "").match(/(?:\+?62|0)8\d{7,11}/); if (m && waNomor(m[0]) !== "6282255871937") o.wa = m[0];
  return o;
}
$("#baca").addEventListener("click", () => {
  const o = bacaPesan($("#teks").value), N = { nama: "nama", wa: "nomor WA", q250: "jumlah 250 g", q500: "jumlah 500 g", q1kg: "jumlah 1 kg", tgl: "tanggal", jam: "jam", cara: "pengambilan", alamat: "alamat", catatan: "catatan" };
  if (o.q250 || o.q500 || o.q1kg) { F.q250.value = F.q500.value = F.q1kg.value = 0; }
  for (const k in o) F[k].value = o[k];
  const ada = Object.keys(o).map(k => N[k]);
  $("#infoBaca").textContent = ada.length ? "Terisi: " + ada.join(", ") + ". Cek dulu sebelum disimpan." : "Tidak ada yang terbaca. Isi manual di bawah, ya."; segar();
});
document.addEventListener("visibilitychange", () => { if (!document.hidden && !$("#papan").hidden && !$("#lembar").open && !$("#lembarModal").open && !$("#lembarKeluar").open) muat(); });
muat();
