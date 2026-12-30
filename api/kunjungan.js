// Pencatat kunjungan website, tanpa identitas: tidak ada nama, nomor, maupun alamat IP yang disimpan.
// POST /api/kunjungan : dikirim app.js satu kali saat pengunjung selesai melihat-lihat.
// Dibaca pemilik lewat GET /api/pesanan?data=kunjungan (harus sudah masuk).
//
// JATAH: paket gratis Vercel Blob hanya memberi 2.000 kali simpan per bulan untuk SEMUA data. Kalau lewat, catatan
// pesanan ikut terkunci 30 hari. Karena itu pencatat ini berhenti sendiri di MAKS_BULAN, dan saat ramai beberapa
// kunjungan dikumpulkan dulu lalu disimpan sekaligus.
import { get, put } from "@vercel/blob";

export const BERKAS_KUNJUNGAN = "kunjungan.json";
const MAKS_BULAN = 1200, MAKS_HARI = 50, KUMPUL = 10;
const satuan = bulanIni => bulanIni > 900 ? 5 : 35; // sesudah sekian kali simpan sehari, simpan per 10 kunjungan
const RIWAYAT = 300;
const ASAL = ["instagram", "whatsapp", "facebook", "tiktok", "google", "poster", "kemasan", "langsung", "lain"];
const HALAMAN = ["beranda", "produk", "tentang", "ulasan", "kontak"], ALAT = ["hp", "tablet", "komputer"];

const wita = t => new Date(t + 8 * 3600e3).toISOString();
const bulat = (n, maks) => Number.isInteger(n) && n >= 0 ? Math.min(n, maks) : 0;
const kosong = status => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

function kota(h) {
  let k = h.get("x-vercel-ip-city") || ""; try { k = decodeURIComponent(k); } catch {}
  k = k.replace(/[^\p{L} .'-]/gu, "").trim().slice(0, 40);
  const n = (h.get("x-vercel-ip-country") || "").replace(/[^A-Z]/g, "").slice(0, 2);
  return k ? (n && n !== "ID" ? k + ", " + n : k) : n && n !== "ID" ? n : "";
}

let antre = [], sedang = null, hariPenuh = "", simpanHari = { tgl: "", n: 0, b: 0 };
const pengirim = new Map(); // pembatas per jaringan, hanya di memori

export function gabung(d, daftar) { // masukkan kunjungan ke rekap harian dan riwayat
  for (const v of daftar) {
    const w = wita(v.t), tgl = w.slice(0, 10), h = d.hari[tgl] ||= { k: 0, h: 0, b: 0, wa: 0, dtk: 0, asal: {}, hal: {}, alat: {}, kota: {}, jam: {} };
    const tambah = (o, k, n = 1) => { if (k && (Object.hasOwn(o, k) || Object.keys(o).length < 80)) o[k] = (Object.hasOwn(o, k) ? o[k] : 0) + n; };
    const lama = v.id ? d.riwayat.find(r => r.id === v.id) : null;
    if (v.lanjut && !lama) continue;
    h.h += v.hal.length; h.dtk += v.dtk; v.hal.forEach(x => tambah(h.hal, x));
    if (v.wa && !lama?.wa) { h.wa++; tambah(h.waAsal ||= {}, v.asal); }
    if (v.lanjut) { lama.hal = [...lama.hal, ...v.hal].slice(0, 30); lama.dtk += v.dtk; lama.wa ||= v.wa; continue; }
    h.k++; if (v.ke === 1) h.b++;
    tambah(h.asal, v.asal); tambah(h.alat, v.alat); tambah(h.kota, v.kota || "Tidak diketahui"); tambah(h.jam, String(Number(w.slice(11, 13))));
    const { lanjut, ...r } = v; d.riwayat.unshift(r);
  }
  d.riwayat = d.riwayat.sort((a, b) => b.t - a.t).slice(0, RIWAYAT);
  return d;
}

async function simpan() {
  const isi = antre; antre = [];
  for (let i = 0; i < 3; i++) {
    try {
      const r = await get(BERKAS_KUNJUNGAN, { access: "private", useCache: false, headers: { "accept-encoding": "identity" } });
      const d = r ? JSON.parse(await new Response(r.stream).text()) : { hari: {}, riwayat: [], jatah: {} };
      const kini = wita(Date.now()), tgl = kini.slice(0, 10), j = d.jatah;
      if (j.bulan !== tgl.slice(0, 7)) { j.bulan = tgl.slice(0, 7); j.n = 0; }
      if (j.tgl !== tgl) { j.tgl = tgl; j.m = 0; }
      simpanHari = { tgl, n: j.m, b: j.n };
      if (j.n >= MAKS_BULAN || j.m >= MAKS_HARI) { hariPenuh = tgl; return; }
      j.n += i + 1; j.m += i + 1; // percobaan yang gagal juga memakai jatah
      if (j.m >= MAKS_HARI || j.n >= MAKS_BULAN) d.penuh = tgl;
      gabung(d, isi);
      await put(BERKAS_KUNJUNGAN, JSON.stringify(d), { access: "private", contentType: "application/json", cacheControlMaxAge: 60, ...(r ? { allowOverwrite: true, ifMatch: r.blob.etag.replace(/^W\//, "") } : {}) });
      simpanHari = { tgl, n: j.m, b: j.n };
      return;
    } catch (e) {
      if (i === 2) { console.error("simpan kunjungan gagal:", e); return; }
      await new Promise(r => setTimeout(r, 100 + Math.random() * 300));
    }
  }
}

export async function POST(request) {
  let host = null; try { host = new URL(request.headers.get("origin")).host; } catch {}
  if (!host || host !== request.headers.get("host")) return kosong(403);
  if (/bot|crawl|spider|preview|headless|lighthouse|facebookexternalhit/i.test(request.headers.get("user-agent") || "")) return kosong(204);
  let b; try { const s = await request.text(); if (s.length > 1200) throw 0; b = JSON.parse(s); if (!b || typeof b !== "object") throw 0; } catch { return kosong(400); }
  const hal = Array.isArray(b.hal) ? b.hal.filter(x => HALAMAN.includes(x)).slice(0, 20) : [], t = Date.now(), tgl = wita(t).slice(0, 10);
  if ((!hal.length && !b.lanjut) || !/^[a-z0-9]{8}$/.test(b.id)) return kosong(400);
  const ip = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim(), p = (pengirim.get(ip) || []).filter(x => t - x < 600000);
  if (p.length >= 8) return kosong(204);
  if (pengirim.size > 2000) pengirim.clear(); pengirim.set(ip, [...p, t]);
  if (hariPenuh === tgl) return kosong(204);
  antre.push({ id: b.id, t, asal: ASAL.includes(b.asal) ? b.asal : "lain", alat: ALAT.includes(b.alat) ? b.alat : "komputer", kota: kota(request.headers), hal, ke: Math.max(1, bulat(b.ke, 9999)), wa: b.wa ? 1 : 0, dtk: bulat(b.dtk, 3600), ...(b.lanjut ? { lanjut: 1 } : {}) });
  if (simpanHari.tgl === tgl && simpanHari.n >= satuan(simpanHari.b) && antre.length < KUMPUL) return kosong(204);
  if (sedang) await sedang; // yang datang bersamaan ikut dalam satu kali simpan
  if (antre.length) { sedang = simpan(); await sedang; sedang = null; }
  return kosong(204);
}
