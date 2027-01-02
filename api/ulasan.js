// Ulasan pelanggan. Semua ulasan disimpan di satu berkas JSON pada Vercel Blob (privat).
// GET  /api/ulasan : daftar ulasan, terbaru di depan
// POST /api/ulasan : tambah ulasan {nama, produk, n, isi}
import { createHash, randomUUID } from "node:crypto";
import { get, put } from "@vercel/blob";

const BERKAS = "ulasan.json";
const PRODUK = ["Kue Tori 250 g", "Kue Tori 500 g", "Kue Tori 1 kg"];
const MAKS_PER_ORANG = 3;    // per hari, dari satu jaringan
const MAKS_PER_HARI = 100;   // dari semua pengunjung
const HARI = 86400000;

// ulasan yang disembunyikan pemilik toko: isi dengan id-nya
const SEMBUNYI = ["acfdc01f", "1408e9d6"]; // dua ulasan uji coba

const json = (data, status = 200, cache = "no-store") =>
  Response.json(data, { status, headers: { "Cache-Control": cache } });
const umum = ({ id, nama, produk, n, isi, t }) => ({ id, nama, produk, n, isi, t });
const rapikan = (s, maks) => String(s ?? "").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e]+/g, " ").replace(/\s+/g, " ").trim().slice(0, maks);

// Penanda versi (etag) dari CDN menjadi lemah (W/"...") saat isinya dikompres, dan put menolaknya. Karena itu
// isi diminta tanpa kompresi dan awalan W/ dibuang.
async function baca(segar) {
  const r = await get(BERKAS, { access: "private", useCache: !segar, headers: { "accept-encoding": "identity" } });
  if (!r) return { daftar: [], etag: null };
  return { daftar: JSON.parse(await new Response(r.stream).text()), etag: r.blob.etag.replace(/^W\//, "") };
}

export async function GET() {
  try {
    const { daftar } = await baca(false);
    return json(daftar.filter(u => !SEMBUNYI.includes(u.id)).slice(0, 200).map(umum), 200, "public, s-maxage=300, stale-while-revalidate=3600");
  } catch (e) {
    console.error("baca ulasan gagal:", e);
    return json({ error: "Ulasan belum bisa dimuat." }, 500);
  }
}

export async function POST(request) {
  const asal = request.headers.get("origin");
  if (!asal || new URL(asal).host !== request.headers.get("host")) return json({ error: "Permintaan ditolak." }, 403);

  let b;
  try {
    const teks = await request.text();
    if (teks.length > 4000) throw 0;
    b = JSON.parse(teks);
    if (!b || typeof b !== "object") throw 0;
  } catch { return json({ error: "Data ulasan tidak terbaca." }, 400); }

  // kolom jebakan: tidak terlihat oleh orang, hanya diisi robot
  if (b.situs) return json({ error: "Permintaan ditolak." }, 400);

  const nama = rapikan(b.nama, 40), isi = rapikan(b.isi, 400), n = Number(b.n);
  if (!nama || isi.length < 3) return json({ error: "Isi nama dan ulasan Anda dulu, ya." }, 400);
  if (!Number.isInteger(n) || n < 1 || n > 5) return json({ error: "Pilih nilai 1 sampai 5 bintang." }, 400);
  if (!PRODUK.includes(b.produk)) return json({ error: "Pilih produk yang dicoba." }, 400);
  if (/https?:|www\.|\b[a-z0-9-]+\.(com|net|org|id|xyz|site|link|me|ly)\b/i.test(nama + " " + isi)) return json({ error: "Ulasan tidak boleh memuat alamat website." }, 400);

  const ip = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim();
  const t = Date.now();
  // alamat jaringan hanya disimpan sebagai kode acak yang berganti tiap hari
  const kode = createHash("sha256").update([process.env.BLOB_STORE_ID, Math.floor(t / HARI), ip].join("|")).digest("hex").slice(0, 16);
  const baru = { id: randomUUID().slice(0, 8), nama, produk: b.produk, n, isi, t, kode };

  for (let i = 0; i < 5; i++) {
    try {
      const { daftar, etag } = await baca(true);
      const hariIni = daftar.filter(u => t - u.t < HARI);
      if (hariIni.some(u => u.nama === nama && u.isi === isi)) return json({ error: "Ulasan ini sudah terkirim." }, 409);
      if (hariIni.filter(u => u.kode === kode).length >= MAKS_PER_ORANG || hariIni.length >= MAKS_PER_HARI)
        return json({ error: "Ulasan hari ini sudah penuh. Coba lagi besok, ya." }, 429);
      await put(BERKAS, JSON.stringify([baru, ...daftar]), {
        access: "private", contentType: "application/json", cacheControlMaxAge: 60,
        ...(etag ? { allowOverwrite: true, ifMatch: etag } : {})
      });
      return json(umum(baru), 201);
    } catch (e) {
      // dua ulasan masuk bersamaan: baca ulang lalu coba lagi
      if (i === 4) console.error("simpan ulasan gagal:", e);
      else await new Promise(r => setTimeout(r, 80 + Math.random() * 200));
    }
  }
  return json({ error: "Ulasan belum tersimpan. Coba sebentar lagi." }, 503);
}
