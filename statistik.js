"use strict";
/* Statistik: kunjungan website dan keuangan. Memakai fungsi dari catat.js. */
const ASAL = { instagram: "Instagram", whatsapp: "WhatsApp", facebook: "Facebook", tiktok: "TikTok", google: "Google", poster: "Poster / QR", kemasan: "Stiker kemasan", langsung: "Langsung / tidak terbaca", lain: "Website lain" };
const HAL = { beranda: "Beranda", produk: "Produk", tentang: "Tentang", ulasan: "Ulasan", kontak: "Kontak" }, ALAT = { hp: "HP", tablet: "Tablet", komputer: "Komputer" };
let KJ = null, rentang = 30, banyak = 15, dimuatPada = 0;
const angkaTeks = n => n.toLocaleString("id-ID"), persen = (a, b) => b ? Math.round(a / b * 100) + "%" : "0%";
const lamaTeks = d => d < 60 ? d + " detik" : Math.round(d / 60) + " menit";

function masaStat(mundur = 0) { // kunci tanggal atau bulan, dari yang terlama; mundur = masa sebelumnya
  if (rentang !== 12) return Array.from({ length: rentang }, (_, i) => hariKe(i + 1 - rentang * (1 + mundur)));
  const [y, b] = hariKe(0).split("-").map(Number); return Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(y, b - 12 + i - 12 * mundur, 1)).toISOString().slice(0, 7));
}
function hitungKunjungan(kunci) {
  const h = { k: 0, h: 0, b: 0, wa: 0, dtk: 0, asal: {}, waAsal: {}, hal: {}, alat: {}, kota: {}, jam: {} };
  for (const [t, x] of Object.entries(KJ?.hari || {})) if (kunci.some(m => t.startsWith(m))) for (const n in h) if (typeof h[n] === "number") h[n] += x[n] || 0; else for (const [a, v] of Object.entries(x[n] || {})) h[n][a] = (h[n][a] || 0) + v;
  return h;
}
const jumlahUang = kunci => kunci.map(hitung).reduce((s, x) => { for (const n of ["n", "q250", "q500", "q1kg", "masuk", "untung", "kurang"]) s[n] += x[n]; return s; }, { n: 0, q250: 0, q500: 0, q1kg: 0, masuk: 0, untung: 0, kurang: 0 });
function banding(kini, dulu) { // hanya kalau masa sebelumnya ada isinya
  if (!dulu || dulu < 0) return ""; const p = Math.round((kini - dulu) / dulu * 100);
  return p === 0 ? "sama dengan sebelumnya" : '<span class="' + (p > 0 ? "plus" : "minus") + '">' + (p > 0 ? "Naik " : "Turun ") + angkaTeks(Math.abs(p)) + "%</span> dari sebelumnya";
}
const kotak = a => a.map(([n, v, k]) => "<div><span>" + n + "</span><b>" + v + "</b><small>" + (k || "") + "</small></div>").join("");
function palang(el, data, nama, maks = 8) {
  let a = Object.entries(data).sort((x, y) => y[1] - x[1]); const jml = a.reduce((s, x) => s + x[1], 0), sisa = a.slice(maks).reduce((s, x) => s + x[1], 0);
  a = a.slice(0, maks).map(([k, v]) => [nama ? nama[k] || k : k, v]); if (sisa) a.push(["Lainnya", sisa]);
  $(el).innerHTML = a.map(([n, v]) => "<li><span>" + esc(n) + "</span><strong>" + angkaTeks(v) + "<small>" + persen(v, jml) + '</small></strong><i style="--p:' + v / a[0][1] * 100 + '%"></i></li>').join("") || '<li class="kosong">Belum ada kunjungan.</li>';
}
function gambarStat() {
  const M = masaStat(), L = masaStat(1), h = hitungKunjungan(M), d = hitungKunjungan(L), u = jumlahUang(M), v = jumlahUang(L), per = rentang === 12 ? "bulan" : "hari", hr = hitungKunjungan([hariKe(0)]);
  const penuh = t => tglTeks(t, { day: "numeric", month: "long", year: "numeric" });
  $("#masaStat").textContent = rentang === 12 ? namaMasa(M[0]) + " sampai " + namaMasa(M[11]) : penuh(M[0]) + " sampai " + penuh(M.at(-1));
  $("#kotakStat").innerHTML = kotak([["Kunjungan", angkaTeks(h.k), banding(h.k, d.k) || "Hari ini " + angkaTeks(hr.k)], ["Pengunjung baru", angkaTeks(h.b), angkaTeks(h.k - h.b) + " kali kunjungan ulang"], ["Halaman dibuka", angkaTeks(h.h), h.k ? "Rata-rata " + lamaTeks(Math.round(h.dtk / h.k)) + " per kunjungan" : ""], ["Menekan WhatsApp", angkaTeks(h.wa), persen(h.wa, h.k) + " dari kunjungan"]]);
  const awal = Object.keys(KJ?.hari || {}).sort()[0];
  $("#infoStat").textContent = !KJ ? "" : !awal ? "Kunjungan mulai dihitung sejak fitur ini diterbitkan. Angkanya muncul setelah ada yang membuka website." : "Dihitung sejak " + penuh(awal) + "." + (KJ.penuh ? " Terakhir mencapai batas simpan pada " + penuh(KJ.penuh) + ", jadi sebagian kunjungan hari itu tidak tercatat." : "");
  $("#judulKunjung").textContent = "Kunjungan per " + per; $("#judulMasuk").textContent = "Pemasukan per " + per; $("#judulUntung").textContent = "Keuntungan bersih per " + per;
  const op = { nama: namaMasa, rapat: rentang === 7 ? 44 : 38, label: m => rentang === 12 ? tglTeks(m + "-01", { month: "short" }) : tglTeks(m, { day: "numeric", month: "short" }) }, KU = { ...op, rapat: 46, kosong: "Belum ada uang masuk di masa ini." };
  if (rentang !== 7) op.rapat = 46;
  const kj = { k: "s3", nama: "Kunjungan", v: x => x.k, teks: x => angkaTeks(x.k) };
  grafikBatang($("#gKunjung"), M.map(m => [m, hitungKunjungan([m])]), [kj], { ...op, bulat: true, satuan: angkaTeks, aria: "Grafik jumlah kunjungan", kosong: "Belum ada kunjungan di masa ini." });
  const jam = Array.from({ length: 24 }, (_, i) => [i, { k: h.jam[i] || 0 }]), puncak = jam.reduce((a, b) => b[1].k > a[1].k ? b : a), jamTeks = i => String(i).padStart(2, "0") + ".00";
  $("#infoJam").textContent = h.k ? "Paling ramai pukul " + jamTeks(puncak[0]) : "";
  grafikBatang($("#gJam"), jam, [kj], { nama: i => "Pukul " + jamTeks(i) + "–" + String(i).padStart(2, "0") + ".59", label: i => i, rapat: 26, bulat: true, satuan: angkaTeks, aria: "Grafik jam kunjungan", kosong: "Belum ada kunjungan di masa ini." });
  palang("#pAsal", h.asal, ASAL); palang("#pKota", h.kota); palang("#pHal", h.hal, HAL); palang("#pAlat", h.alat, ALAT);
  $("#kotakUang").innerHTML = kotak([["Pemasukan", rp(u.masuk), banding(u.masuk, v.masuk)], ["Untung bersih", untungTeks(u), u.kurang || v.kurang ? "" : banding(u.untung, v.untung)], ["Pesanan dibayar", angkaTeks(u.n), "Terjual " + kgTeks(kg(u))], ["Rata-rata per pesanan", rp(u.n ? Math.round(u.masuk / u.n) : 0), u.masuk && !u.kurang ? "Untung " + persen(u.untung, u.masuk) + " dari pemasukan" : ""]]);
  const D = M.map(m => [m, hitung(m)]);
  grafikBatang($("#gMasuk"), D, [SERI_MASUK], { ...KU, aria: "Grafik pemasukan" });
  grafikBatang($("#gUntung"), D, [SERI_UNTUNG], { ...KU, aria: "Grafik keuntungan bersih", kosong: u.kurang ? "Isi harga modal dulu di menu Pesanan." : "Belum ada keuntungan di masa ini." });
  gambarRiwayat();
}
function gambarRiwayat() {
  const r = KJ?.riwayat || [];
  $("#riwayat").innerHTML = r.slice(0, banyak).map(x => {
    const w = new Date(x.t + 8 * 3600e3).toISOString(), t = w.slice(0, 10), h = x.hal.map(a => HAL[a] || a).filter((a, i, l) => a !== l[i - 1]);
    return "<li><div><b>" + (t === hariKe(0) ? "Hari ini" : t === hariKe(-1) ? "Kemarin" : tglTeks(t, { day: "numeric", month: "short", year: "numeric" })) + "</b><small>Pukul " + w.slice(11, 16).replace(":", ".") + "</small></div><div><b>" + ASAL[x.asal] + "</b><small>" + esc([x.kota, ALAT[x.alat]].filter(Boolean).join(" · ")) + '</small></div><div class="kl">' + h.join(" → ") + "<small>" + (x.ke > 1 ? "Kunjungan ke-" + angkaTeks(x.ke) : "Pengunjung baru") + " · " + lamaTeks(x.dtk) + "</small></div>" + (x.wa ? '<span class="lg">Menekan WA</span>' : "") + "</li>";
  }).join("") || '<li class="kosong">Belum ada riwayat.</li>';
  $("#lebih").hidden = r.length <= banyak;
}
async function bukaStat() {
  gambarStat(); if (Date.now() - dimuatPada < 60000) return;
  dimuatPada = Date.now(); $("#salahStat").textContent = "";
  try { KJ = await minta(null, "?data=kunjungan"); if (!$("#vStat").hidden && !$("#papan").hidden) gambarStat(); }
  catch (e) { dimuatPada = 0; if (e.kode === 401) layar(false); else $("#salahStat").textContent = e.message; }
}
function kosongkanStat() { KJ = null; dimuatPada = 0; banyak = 15; document.querySelectorAll("#vStat .grf,#vStat .palang,#riwayat,#kotakStat,#kotakUang").forEach(x => x.innerHTML = ""); }
document.querySelectorAll("[data-rentang]").forEach(b => b.addEventListener("click", () => { rentang = Number(b.dataset.rentang); tekan("rentang", b.dataset.rentang); gambarStat(); }));
$("#lebih").addEventListener("click", () => { banyak += 30; gambarRiwayat(); });
$("#taut").innerHTML = [["Status dan chat WhatsApp", "wa"], ["Bio dan story Instagram", "ig"], ["Facebook", "fb"], ["TikTok", "tiktok"], ["Poster dan QR", "poster"], ["Stiker kemasan mika", "kemasan"]].map(([n, k]) => { const u = location.origin + "/?dari=" + k; return "<li><div><b>" + n + "</b><small>" + u + '</small></div><button type="button" class="kedua" data-salin="' + u + '" aria-label="Salin tautan ' + n + '">Salin</button></li>'; }).join("");
$("#taut").addEventListener("click", async e => { const b = e.target.closest("[data-salin]"); if (!b) return; try { await navigator.clipboard.writeText(b.dataset.salin); b.textContent = "Tersalin"; } catch { b.textContent = "Gagal"; } setTimeout(() => b.textContent = "Salin", 1800); });
$("#unduhStat").addEventListener("click", () => {
  const M = masaStat(), h = hitungKunjungan(M), u = v => ({ v, g: 3 }), per = rentang === 12 ? "Bulan" : "Tanggal", kep = x => [[{ v: "Tori Kendari · " + x, g: 1 }], [{ v: $("#masaStat").textContent, g: 7 }], [{ v: "Dicetak " + dicetak(), g: 7 }], []];
  const daftarXl = (j, o, n) => [[{ v: j, g: 6 }, { v: "Jumlah", g: 6 }], ...Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => [n ? n[k] || k : k, v]), []];
  Laporan.excel([
    { nama: "Ringkasan", lebar: [18, 12, 16, 16, 18, 12, 17, 17], beku: 5, baris: [...kep("Statistik"), judulXl([per, "Kunjungan", "Pengunjung baru", "Halaman dibuka", "Menekan WhatsApp", "Pesanan", "Pemasukan", "Untung bersih"]), ...M.map(m => { const k = hitungKunjungan([m]), x = hitung(m); return [m.length === 10 ? { tgl: m } : namaMasa(m), k.k, k.b, k.h, k.wa, x.n, u(x.masuk), x.kurang ? { v: "belum diisi", g: 7 } : u(x.untung)]; })] },
    { nama: "Asal pengunjung", lebar: [30, 12], beku: 4, baris: [...kep("Asal Pengunjung"), ...daftarXl("Asal", h.asal, ASAL), ...daftarXl("Kota", h.kota), ...daftarXl("Halaman", h.hal, HAL), ...daftarXl("Perangkat", h.alat, ALAT)] },
    { nama: "Riwayat", lebar: [15, 9, 26, 22, 13, 15, 40, 14, 14], beku: 5, baris: [...kep("Riwayat Pengunjung (300 terakhir)"), judulXl(["Tanggal", "Jam", "Asal", "Kota", "Perangkat", "Kunjungan ke", "Halaman", "Lama (detik)", "Menekan WA"]), ...(KJ?.riwayat || []).map(x => { const w = new Date(x.t + 8 * 3600e3).toISOString(); return [{ tgl: w.slice(0, 10) }, w.slice(11, 16), ASAL[x.asal], x.kota || "", ALAT[x.alat], x.ke, { v: x.hal.map(a => HAL[a] || a).join(", "), g: 9 }, x.dtk, x.wa ? "Ya" : ""]; })] }
  ], "statistik-tori-" + hariKe(0));
});
let lebarStat = 0; new ResizeObserver(() => { const n = $("#gKunjung").clientWidth; if (n && Math.abs(n - lebarStat) > 1 && !$("#vStat").hidden) { lebarStat = n; gambarStat(); } }).observe($("#vStat"));
