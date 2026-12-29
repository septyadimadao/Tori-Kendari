"use strict";
/* Membuat berkas laporan di perangkat ini juga (tanpa layanan luar): Excel (.xlsx) dan PDF. */
const Laporan = (() => {
  const U = new TextEncoder(), xml = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const unduh = (blob, nama) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nama; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };

  /* ---- Excel ---- */
  const TABEL = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc = d => { let c = ~0; for (const b of d) c = TABEL[(c ^ b) & 255] ^ (c >>> 8); return ~c >>> 0; };
  function zip(berkas) {
    const potong = [], pusat = []; let letak = 0;
    const kepala = (tanda, isi) => { const b = new Uint8Array(isi.reduce((n, [u]) => n + u, 4)), v = new DataView(b.buffer); v.setUint32(0, tanda, true); let p = 4; for (const [u, x] of isi) { u === 2 ? v.setUint16(p, x, true) : v.setUint32(p, x, true); p += u; } return b; };
    for (const [nama, teks] of Object.entries(berkas)) {
      const n = U.encode(nama), d = U.encode(teks), c = crc(d), umum = [[2, 20], [2, 0x800], [2, 0], [2, 0], [2, 0x5C21], [4, c], [4, d.length], [4, d.length], [2, n.length], [2, 0]];
      potong.push(kepala(0x04034b50, umum), n, d);
      pusat.push(kepala(0x02014b50, [[2, 20], ...umum, [2, 0], [2, 0], [2, 0], [4, 0], [4, letak]]), n); letak += 30 + n.length + d.length;
    }
    const uk = pusat.reduce((s, b) => s + b.length, 0), j = Object.keys(berkas).length;
    return new Blob([...potong, ...pusat, kepala(0x06054b50, [[2, 0], [2, 0], [2, j], [2, j], [4, uk], [4, letak], [2, 0]])], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  }
  const kolom = n => { let s = ""; for (n++; n; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; };
  const seri = t => Date.parse(t + "T00:00:00Z") / 864e5 + 25569;
  // gaya: 0 biasa, 1 judul, 2 kepala tabel, 3 rupiah, 4 rupiah tebal, 5 tanggal, 6 tebal, 7 redup, 8 angka tebal, 9 teks membungkus
  // sel: teks | angka | {v, g, f} ; f = rumus
  function sel(s, r, k) {
    if (s === null || s === undefined || s === "") return ""; if (typeof s !== "object") s = { v: s };
    const di = kolom(k) + r, g = s.g ? ` s="${s.g}"` : "";
    if (s.tgl) return `<c r="${di}" s="5"><v>${seri(s.tgl)}</v></c>`;
    if (typeof s.v === "number") return `<c r="${di}"${g}>${s.f ? `<f>${xml(s.f)}</f>` : ""}<v>${s.v}</v></c>`;
    return `<c r="${di}"${g} t="inlineStr"><is><t xml:space="preserve">${xml(s.v)}</t></is></c>`;
  }
  // lembar: [{nama, lebar:[..], baris:[[..]], beku: jumlah baris, saring: "A5:F20"}]
  function excel(lembar, nama) {
    const N = "http://schemas.openxmlformats.org/", H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', f = {};
    f["[Content_Types].xml"] = H + `<Types xmlns="${N}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${lembar.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`;
    f["_rels/.rels"] = H + `<Relationships xmlns="${N}package/2006/relationships"><Relationship Id="rId1" Type="${N}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
    f["xl/workbook.xml"] = H + `<workbook xmlns="${N}spreadsheetml/2006/main" xmlns:r="${N}officeDocument/2006/relationships"><sheets>${lembar.map((l, i) => `<sheet name="${xml(l.nama)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`;
    f["xl/_rels/workbook.xml.rels"] = H + `<Relationships xmlns="${N}package/2006/relationships">${lembar.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${N}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId99" Type="${N}officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
    const xf = (n, h, i, b, a = "") => `<xf numFmtId="${n}" fontId="${h}" fillId="${i}" borderId="${b}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"${a ? ` applyAlignment="1">${a}</xf>` : "/>"}`;
    f["xl/styles.xml"] = H + `<styleSheet xmlns="${N}spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="&quot;Rp&quot;\\ #,##0;[Red]\\-&quot;Rp&quot;\\ #,##0"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy"/></numFmts><fonts count="5"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="18"/><color rgb="FF7A2B12"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><sz val="10"/><color rgb="FF6F5A50"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF2B110A"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFF0CC"/></patternFill></fill></fills><borders count="2"><border/><border><left/><right/><top/><bottom style="thin"><color rgb="FFE6D5C0"/></bottom></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="10">${xf(0, 0, 0, 1)}${xf(0, 1, 0, 0)}${xf(0, 2, 2, 0, '<alignment vertical="center" wrapText="1"/>')}${xf(164, 0, 0, 1)}${xf(164, 3, 3, 1)}${xf(165, 0, 0, 1, '<alignment horizontal="left"/>')}${xf(0, 3, 3, 1)}${xf(0, 4, 0, 0)}${xf(1, 3, 3, 1)}${xf(0, 0, 0, 1, '<alignment vertical="top" wrapText="1"/>')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
    lembar.forEach((l, i) => { f[`xl/worksheets/sheet${i + 1}.xml`] = H + `<worksheet xmlns="${N}spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0" workbookViewId="0">${l.beku ? `<pane ySplit="${l.beku}" topLeftCell="A${l.beku + 1}" activePane="bottomLeft" state="frozen"/>` : ""}</sheetView></sheetViews><cols>${l.lebar.map((w, k) => `<col min="${k + 1}" max="${k + 1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>${l.baris.map((b, r) => `<row r="${r + 1}">${b.map((s, k) => sel(s, r + 1, k)).join("")}</row>`).join("")}</sheetData>${l.saring ? `<autoFilter ref="${l.saring}"/>` : ""}<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="${l.lebar.length > 8 ? "landscape" : "portrait"}" fitToWidth="1" fitToHeight="0"/></worksheet>`; });
    unduh(zip(f), nama + ".xlsx");
  }

  /* ---- PDF (A4, huruf Helvetica bawaan) ---- */
  const kv = document.createElement("canvas").getContext("2d");
  const lebar = (t, u, tebal) => { kv.font = (tebal ? "bold " : "") + "100px Helvetica, Arial, 'Liberation Sans', sans-serif"; return kv.measureText(t).width * u / 100; };
  const LUAR = { "–": 150, "—": 151, "‘": 145, "’": 146, "“": 147, "”": 148, "•": 149, "…": 133, "€": 128 };
  const bersih = t => [...String(t).replace(/−/g, "-").replace(/\s+/g, " ")].filter(c => c.codePointAt(0) < 256 || LUAR[c]).join("").trim();
  const kode = t => [...t].map(c => { const n = LUAR[c] || c.charCodeAt(0); return "()\\".includes(c) ? "\\" + c : n > 126 || n < 32 ? "\\" + n.toString(8).padStart(3, "0") : c; }).join("");
  const rgb = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3)).join(" ");
  async function logo() { // logo toko sebagai JPEG di atas warna kepala surat
    try { const g = new Image(); g.src = "logo.svg"; await g.decode(); const c = document.createElement("canvas"); c.width = c.height = 240; const x = c.getContext("2d"); x.fillStyle = "#1F0805"; x.fillRect(0, 0, 240, 240); const k = Math.min(240 / (g.naturalWidth || 1), 240 / (g.naturalHeight || 1)), w = (g.naturalWidth || 240) * k, h = (g.naturalHeight || 240) * k; x.drawImage(g, (240 - w) / 2, (240 - h) / 2, w, h); return Uint8Array.from(atob(c.toDataURL("image/jpeg", .92).split(",")[1]), s => s.charCodeAt(0)); } catch { return null; }
  }
  // d: {judul, masa, dicetak, oleh, kotak:[[nama, nilai, warna]], tabel:[{judul, kolom:[[nama, lebar, kanan]], baris:[[..]], akhir:[..], kosong}]}
  async function pdf(d) {
    const W = 595, H = 842, M = 40, hal = []; let s, y; const gb = await logo();
    const teks = (t, x, yy, u, o = {}) => { t = bersih(t); if (o.muat) while (t.length > 1 && lebar(t, u, o.b) > o.muat) t = t.replace(/…$/, "").slice(0, -1).trimEnd() + "…"; const w = lebar(t, u, o.b); s.push(`BT /${o.b ? "B" : "R"} ${u} Tf ${rgb(o.w || "#2B110A")} rg ${(o.kanan ? x - w : x).toFixed(2)} ${(H - yy).toFixed(2)} Td (${kode(t)}) Tj ET`); };
    const kotak = (x, yy, w, h, c) => s.push(`${rgb(c)} rg ${x.toFixed(2)} ${(H - yy - h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
    const baru = () => { s = []; hal.push(s); y = 48; if (hal.length > 1) { teks("Tori Kendari · " + d.judul + " · " + d.masa, M, 34, 8.5, { w: "#6F4C3C" }); y = 54; } };
    const cukup = h => { if (y + h > H - 52) { baru(); return true; } return false; };
    baru(); kotak(0, 0, W, 104, "#1F0805"); kotak(0, 104, W, 3, "#FFBE2E"); if (gb) s.push(`q 74 0 0 74 ${M} ${H - 89} cm /L Do Q`);
    const kx = gb ? M + 88 : M; teks("Tori Kendari", kx, 44, 11, { b: 1, w: "#FFBE2E" }); teks(d.judul, kx, 66, 20, { b: 1, w: "#FFFFFF" }); teks(d.masa, kx, 84, 11, { w: "#F7DFC4" });
    teks("Dicetak " + d.dicetak, W - M, 44, 8.5, { kanan: 1, w: "#F7DFC4" }); teks("oleh " + d.oleh, W - M, 57, 8.5, { kanan: 1, w: "#F7DFC4" }); y = 128;
    const kw = (W - 2 * M - 10 * (d.kotak.length - 1)) / d.kotak.length; d.kotak.forEach(([n, v, c], i) => { const x = M + i * (kw + 10); kotak(x, y, kw, 52, "#FBF1E0"); kotak(x, y, 3, 52, c || "#FFBE2E"); teks(n, x + 12, y + 20, 8.5, { w: "#6F4C3C", muat: kw - 18 }); teks(v, x + 12, y + 39, 13, { b: 1, muat: kw - 18 }); }); y += 80;
    for (const t of d.tabel) {
      const tot = t.kolom.reduce((n, k) => n + k[1], 0), kl = t.kolom.map(k => k[1] / tot * (W - 2 * M));
      const kepala = () => { kotak(M, y, W - 2 * M, 20, "#2B110A"); let x = M; t.kolom.forEach(([n, , kn], i) => { teks(n, kn ? x + kl[i] - 7 : x + 7, y + 13.5, 8.5, { b: 1, w: "#FFFFFF", kanan: kn, muat: kl[i] - 10 }); x += kl[i]; }); y += 20; };
      cukup(74); teks(t.judul, M, y + 4, 12.5, { b: 1 }); y += 14; if (!t.tanpaKepala) kepala();
      if (!t.baris.length) { teks(t.kosong || "Belum ada data.", M + 7, y + 15, 9, { w: "#6F4C3C" }); y += 22; }
      const baris = (b, tebal) => { if (cukup(19) && !t.tanpaKepala) kepala(); if (tebal) kotak(M, y, W - 2 * M, 21, "#FFF0CC"); let x = M; b.forEach((v, i) => { const kn = t.kolom[i][2]; if (v !== "") teks(v, kn ? x + kl[i] - 7 : x + 7, y + 13.5, 9, { b: tebal, kanan: kn, muat: kl[i] - 10, w: /^[-−]Rp/.test(v) && tebal ? "#A93416" : undefined }); x += kl[i]; }); y += tebal ? 21 : 19; if (!tebal) kotak(M, y, W - 2 * M, .5, "#E6D5C0"); };
      t.baris.forEach(b => baris(b)); if (t.akhir) baris(t.akhir, 1); y += 28;
    }
    hal.forEach((p, i) => { s = p; kotak(M, H - 40, W - 2 * M, .5, "#E6D5C0"); teks("tori-kendari.vercel.app", M, H - 26, 8, { w: "#6F4C3C" }); teks("Halaman " + (i + 1) + " dari " + hal.length, W - M, H - 26, 8, { kanan: 1, w: "#6F4C3C" }); });
    const ob = [], n = hal.length, bag = [], tulis = x => bag.push(typeof x === "string" ? U.encode(x) : x), res = `/Resources << /Font << /R 3 0 R /B 4 0 R >>${gb ? " /XObject << /L 5 0 R >>" : ""} >>`;
    ob[1] = "<< /Type /Catalog /Pages 2 0 R >>"; ob[2] = `<< /Type /Pages /Count ${n} /Kids [${hal.map((_, i) => 7 + i * 2 + " 0 R").join(" ")}] >>`;
    ob[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"; ob[4] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>";
    ob[5] = gb ? [`<< /Type /XObject /Subtype /Image /Width 240 /Height 240 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${gb.length} >>\nstream\n`, gb, "\nendstream"] : "<< >>";
    ob[6] = `<< /Title (${kode(bersih(d.judul + " " + d.masa))}) /Author (Tori Kendari) >>`;
    hal.forEach((p, i) => { const c = p.join("\n"); ob[7 + i * 2] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] ${res} /Contents ${8 + i * 2} 0 R >>`; ob[8 + i * 2] = `<< /Length ${c.length} >>\nstream\n${c}\nendstream`; });
    let pos = 0; const letak = [], ukur = x => { tulis(x); pos += bag[bag.length - 1].length; }; ukur("%PDF-1.4\n");
    for (let i = 1; i < ob.length; i++) { letak[i] = pos; ukur(i + " 0 obj\n"); [].concat(ob[i]).forEach(ukur); ukur("\nendobj\n"); }
    const xr = pos; ukur(`xref\n0 ${ob.length}\n0000000000 65535 f \n` + letak.slice(1).map(p => String(p).padStart(10, "0") + " 00000 n \n").join("") + `trailer\n<< /Size ${ob.length} /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xr}\n%%EOF`);
    return new Blob(bag, { type: "application/pdf" });
  }
  return { excel, pdf, unduh };
})();
