// Catatan pesanan, hanya untuk pemilik toko. Disimpan di satu berkas JSON privat pada Vercel Blob.
// Kata sandi dipasang di Vercel: Settings > Environment Variables > SANDI_ADMIN (minimal 10 karakter).
// GET  /api/pesanan : semua pesanan (harus sudah masuk); ?data=kunjungan : statistik pengunjung
// POST /api/pesanan : {aksi:"masuk", sandi} | {aksi:"keluar"} | {aksi:"simpan", pesanan} | {aksi:"hapus", id} | {aksi:"modal", modal}
//                     {aksi:"catatKeluar", pengeluaran} | {aksi:"hapusKeluar", id}
// Harga modal tidak ditulis di sini karena kode ini bisa dilihat umum; diisi pemilik lewat halaman catatan.
import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { get, put } from "@vercel/blob";
import { BERKAS_KUNJUNGAN } from "./kunjungan.js";

const BERKAS = "pesanan.json", BERKAS_MODAL = "modal.json", BERKAS_KELUAR = "pengeluaran.json";
const HARGA = { q250: 30000, q500: 50000, q1kg: 95000 };
const STATUS = ["baru", "dibuat", "diantar", "selesai", "batal"];
const JENIS = ["ongkir", "bensin", "kemasan", "iklan", "lain"]; // jenis pengeluaran
const LAMA_MASUK = 30 * 86400; // detik
const KUE = "tori_admin";

const json = (data, status = 200, lain = {}) => Response.json(data, { status, headers: { "Cache-Control": "no-store", ...lain } });
const tolak = (pesan, status) => json({ error: pesan }, status);
const sandi = () => { const s = process.env.SANDI_ADMIN || ""; return s.length >= 10 ? s : null; };
const acak = s => createHash("sha256").update(s).digest();
const segel = habis => createHmac("sha256", acak("tori|" + sandi())).update(String(habis)).digest("hex");
const kue = (nilai, umur) => `${KUE}=${nilai}; Path=/api/pesanan; HttpOnly; Secure; SameSite=Strict; Max-Age=${umur}`;

function sudahMasuk(request) {
  const m = (request.headers.get("cookie") || "").match(/(?:^|;\s*)tori_admin=(\d{1,12})\.([0-9a-f]{64})(?:;|$)/);
  if (!m || Number(m[1]) * 1000 < Date.now()) return false;
  return timingSafeEqual(Buffer.from(m[2]), Buffer.from(segel(m[1])));
}

// tebakan sandi dibatasi per jaringan
const gagal = new Map();
function terlaluSering(ip) {
  const t = Date.now(), g = (gagal.get(ip) || []).filter(x => t - x < 900000);
  gagal.set(ip, g);
  return g.length >= 8;
}

const rapikan = (s, maks) => String(s ?? "").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e]+/g, " ").replace(/\s+/g, " ").trim().slice(0, maks);
const bulat = (n, maks) => { n = Number(n || 0); return Number.isInteger(n) && n >= 0 && n <= maks ? n : null; };
const tanggalBenar = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;

const hariIni = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10); // WITA

function periksa(p) {
  const o = {
    nama: rapikan(p.nama, 60), wa: String(p.wa ?? "").replace(/\D/g, "").slice(0, 16),
    q250: bulat(p.q250, 999), q500: bulat(p.q500, 999), q1kg: bulat(p.q1kg, 999), ongkir: bulat(p.ongkir, 5000000), ongkirToko: bulat(p.ongkirToko, 5000000),
    tgl: String(p.tgl ?? ""), jam: /^([01]\d|2[0-3]):[0-5]\d$/.test(p.jam) ? p.jam : "",
    cara: p.cara === "ambil" ? "ambil" : "antar", alamat: rapikan(p.alamat, 200), catatan: rapikan(p.catatan, 300),
    status: STATUS.includes(p.status) ? p.status : "baru", lunas: p.lunas === true
  };
  if (!o.nama) return "Isi nama pemesan dulu.";
  if (o.q250 === null || o.q500 === null || o.q1kg === null) return "Jumlah pesanan tidak benar.";
  if (!o.q250 && !o.q500 && !o.q1kg) return "Isi jumlah kemasannya dulu.";
  if (o.ongkir === null || o.ongkirToko === null) return "Ongkir tidak benar.";
  if (!tanggalBenar(o.tgl)) return "Pilih tanggal diterima.";
  if (o.lunas && p.tglBayar) {
    if (!tanggalBenar(String(p.tglBayar))) return "Tanggal dibayar tidak benar.";
    if (p.tglBayar > hariIni()) return "Tanggal dibayar tidak boleh lewat dari hari ini.";
    o.tglBayar = p.tglBayar;
  }
  return o;
}

async function bacaModal() {
  const r = await get(BERKAS_MODAL, { access: "private", useCache: false });
  return r ? JSON.parse(await new Response(r.stream).text()) : null;
}
// Penanda versi (etag) dari CDN menjadi lemah (W/"...") saat isinya dikompres, dan put menolaknya. Karena itu
// isi diminta tanpa kompresi dan awalan W/ dibuang.
async function baca(berkas = BERKAS) {
  const r = await get(berkas, { access: "private", useCache: false, headers: { "accept-encoding": "identity" } });
  if (!r) return { daftar: [], etag: null };
  return { daftar: JSON.parse(await new Response(r.stream).text()), etag: r.blob.etag.replace(/^W\//, "") };
}
// ubah(daftar) mengembalikan daftar baru, atau null jika datanya tidak ditemukan
async function tulis(ubah, berkas = BERKAS) {
  for (let i = 0; i < 6; i++) {
    try {
      const { daftar, etag } = await baca(berkas), baru = ubah(daftar);
      if (!baru) return null;
      await put(berkas, JSON.stringify(baru), {
        access: "private", contentType: "application/json", cacheControlMaxAge: 60,
        ...(etag ? { allowOverwrite: true, ifMatch: etag } : {})
      });
      return baru;
    } catch (e) {
      // dua perubahan bersamaan: baca ulang lalu coba lagi
      if (i === 5) throw e;
      await new Promise(r => setTimeout(r, 80 + Math.random() * 200));
    }
  }
}

export async function GET(request) {
  if (!sandi()) return tolak("Kata sandi belum dipasang di Vercel.", 503);
  if (!sudahMasuk(request)) return tolak("Masuk dulu.", 401);
  if (new URL(request.url).searchParams.get("data") === "kunjungan") {
    try {
      const r = await get(BERKAS_KUNJUNGAN, { access: "private", useCache: false }), d = r ? JSON.parse(await new Response(r.stream).text()) : {};
      return json({ hari: d.hari || {}, riwayat: d.riwayat || [], penuh: d.penuh || null });
    } catch (e) { console.error("baca kunjungan gagal:", e); return tolak("Statistik pengunjung belum bisa dimuat.", 500); }
  }
  try { const [{ daftar }, modal, keluar] = await Promise.all([baca(), bacaModal(), baca(BERKAS_KELUAR)]); return json({ daftar, harga: HARGA, modal, pengeluaran: keluar.daftar }); }
  catch (e) { console.error("baca pesanan gagal:", e); return tolak("Catatan belum bisa dimuat.", 500); }
}

export async function POST(request) {
  const asal = request.headers.get("origin");
  let host = null; try { host = new URL(asal).host; } catch {}
  if (!host || host !== request.headers.get("host")) return tolak("Permintaan ditolak.", 403);
  if (!sandi()) return tolak("Kata sandi belum dipasang di Vercel.", 503);

  let b;
  try {
    const teks = await request.text();
    if (teks.length > 6000) throw 0;
    b = JSON.parse(teks);
    if (!b || typeof b !== "object") throw 0;
  } catch { return tolak("Data tidak terbaca.", 400); }

  if (b.aksi === "masuk") {
    const ip = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim();
    if (terlaluSering(ip)) return tolak("Terlalu banyak percobaan. Coba lagi 15 menit lagi.", 429);
    if (!timingSafeEqual(acak(String(b.sandi ?? "")), acak(sandi()))) {
      gagal.get(ip).push(Date.now());
      await new Promise(r => setTimeout(r, 700));
      return tolak("Kata sandi salah.", 401);
    }
    gagal.delete(ip);
    const habis = Math.floor(Date.now() / 1000) + LAMA_MASUK;
    return json({ ok: true }, 200, { "Set-Cookie": kue(habis + "." + segel(habis), LAMA_MASUK) });
  }
  if (b.aksi === "keluar") return json({ ok: true }, 200, { "Set-Cookie": kue("", 0) });
  if (!sudahMasuk(request)) return tolak("Masuk dulu.", 401);

  try {
    if (b.aksi === "simpan") {
      const o = periksa(b.pesanan || {});
      if (typeof o === "string") return tolak(o, 400);
      const id = b.pesanan.id ? String(b.pesanan.id) : null, baru = randomUUID().slice(0, 8), t = Date.now();
      const modal = id ? null : await bacaModal();
      let hasil;
      const ada = await tulis(d => {
        if (!id && o.lunas) o.tglBayar ||= hariIni();
        if (!id) return [hasil = { id: baru, t, harga: HARGA, ...(modal ? { modal } : {}), ...o }, ...d];
        const lama = d.find(x => x.id === id);
        if (!lama) return null;
        hasil = { ...lama, ...o, diubah: t };       // harga dan modal lama tetap dipakai
        if (!o.lunas) delete hasil.tglBayar;
        else if (!lama.lunas) hasil.tglBayar = o.tglBayar || hariIni();
        return d.map(x => x === lama ? hasil : x);
      });
      return ada ? json(hasil, id ? 200 : 201) : tolak("Pesanan ini sudah tidak ada.", 404);
    }
    if (b.aksi === "modal") {
      const q250 = bulat(b.modal?.q250, 5000000), modal = { ...(q250 ? { q250 } : {}), q500: bulat(b.modal?.q500, 5000000), q1kg: bulat(b.modal?.q1kg, 5000000) };
      if (q250 === null || !modal.q500 || !modal.q1kg) return tolak("Isi harga modal mika 500 g dan 1 kg. Pouch boleh menyusul.", 400);
      await put(BERKAS_MODAL, JSON.stringify(modal), { access: "private", contentType: "application/json", cacheControlMaxAge: 60, allowOverwrite: true });
      return json({ modal });
    }
    if (b.aksi === "catatKeluar") {
      const p = b.pengeluaran || {}, o = { id: randomUUID().slice(0, 8), t: Date.now(), tgl: String(p.tgl ?? ""), jenis: JENIS.includes(p.jenis) ? p.jenis : "lain", ket: rapikan(p.ket, 80), jumlah: bulat(p.jumlah, 100000000) };
      if (!o.ket && o.jenis === "lain") return tolak("Isi untuk apa pengeluarannya.", 400);
      if (!o.jumlah) return tolak("Isi jumlah uangnya.", 400);
      if (!tanggalBenar(o.tgl) || o.tgl > hariIni()) return tolak("Pilih tanggal hari ini atau sebelumnya.", 400);
      await tulis(d => [o, ...d], BERKAS_KELUAR);
      return json(o, 201);
    }
    if (b.aksi === "hapusKeluar") {
      const ada = await tulis(d => d.some(x => x.id === b.id) ? d.filter(x => x.id !== b.id) : null, BERKAS_KELUAR);
      return ada ? json({ ok: true }) : tolak("Catatan ini sudah tidak ada.", 404);
    }
    if (b.aksi === "hapus") {
      const ada = await tulis(d => d.some(x => x.id === b.id) ? d.filter(x => x.id !== b.id) : null);
      return ada ? json({ ok: true }) : tolak("Pesanan ini sudah tidak ada.", 404);
    }
  } catch (e) { console.error("simpan pesanan gagal:", e); return tolak("Belum tersimpan. Coba sebentar lagi.", 503); }
  return tolak("Permintaan tidak dikenal.", 400);
}
