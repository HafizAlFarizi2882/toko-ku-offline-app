# Product Requirements Document (PRD)
## Aplikasi Kasir & Perhitungan Untung Rugi (Offline)

**Versi:** 3.0 (Revisi + Spesifikasi CRUD)
**Tanggal:** 27 September 2026
**Platform:** React Native (Android/iOS), Offline-first — **database (SQLite) di-bundle langsung di dalam aplikasi, tersimpan di local storage device, tidak ada request ke server manapun.**
**Status:** Draft

---

## 1. Latar Belakang & Tujuan

Aplikasi ini dibuat untuk membantu pemilik toko mengelola **stok barang**, **transaksi penjualan**, dan **rekap untung rugi** secara offline. Semua data (termasuk database-nya sendiri) tersimpan lokal di penyimpanan HP/tablet — tidak ada server, tidak ada sinkronisasi otomatis ke internet.

**Tujuan utama:**
- Mempercepat proses transaksi dengan scanner barcode Bluetooth (iWare, mode HID).
- Menjaga stok barang selalu akurat dalam satu sumber data (basis pcs), baik dijual per pcs maupun per pack.
- Menghitung **untung/rugi riil** berdasarkan harga modal vs harga jual.
- Menyediakan rekap harian & bulanan yang bisa diekspor ke Excel.
- Mencetak struk otomatis via printer eppos (kabel/USB) dengan nama toko & template yang bisa diedit.

---

## 2. Ruang Lingkup (Scope)

**4 menu utama (dikonfirmasi):**
1. Stok Barang
2. Transaksi
3. Rekap Transaksi
4. Pengaturan Struk (edit nama toko & template struk)

**Termasuk dalam scope:** manajemen stok basis pcs, harga modal, low stock alert, transaksi scan HID + manual, diskon fleksibel, metode pembayaran, void/retur, cetak struk USB, auto-refresh transaksi, rekap harian→bulanan otomatis, export Excel, grafik ringkas, backup/restore manual, PIN/lock opsional, UI biru responsif.

**Di luar scope (asumsi):** multi-user/staff, sinkronisasi cloud, manajemen supplier/PO, multi-toko.

---

## 3. Arsitektur & Teknologi

| Komponen | Rekomendasi | Catatan |
|---|---|---|
| Framework | React Native | — |
| Database lokal | SQLite (`react-native-sqlite-storage` / `op-sqlite`), file DB tersimpan di sandbox storage aplikasi | Embedded, tidak ada server |
| Scanner barcode | Bluetooth **HID** (iWare) | Bertindak seperti keyboard eksternal; input barcode masuk ke field aktif, listener mendeteksi akhir input (biasanya karakter newline/enter) |
| Printer struk | eppos via **USB/kabel (OTG)** | Kemungkinan ESC/POS atau command set mirip; gunakan library USB serial + ESC/POS builder |
| Export Excel | `xlsx` (SheetJS) | File lokal, dibagikan via share sheet |
| PIN/lock | Local secure storage (`react-native-keychain`) | Toggle aktif/nonaktif |

---

## 4. Fitur & Alur Kerja per Menu

### 4.1 Menu Stok Barang

**Prinsip utama:** Stok disimpan sebagai **satu angka basis dalam pcs**. Pack hanyalah cara tampilan/penjualan.

> Contoh: Stok 50 pcs → Pelanggan A beli 1 pack (10 pcs) → stok 40 → Pelanggan B beli 5 pcs → stok 35. Satu angka stok saja, tidak terpecah dua.

**Data barang:** nama, barcode, harga_pcs, harga_pack, **harga_modal_pcs**, pcs_per_pack (default 10), stok_pcs, **stok_minimum**, kategori (opsional).

**Tambah Stok:** manual (pilih barang → isi jumlah + satuan) atau scan barcode iWare (HID) → barang termuat otomatis → isi jumlah restock.

**Low Stock Alert:** badge/notifikasi saat stok di bawah ambang batas per barang.

### 4.2 Menu Transaksi

- Tambah barang: scan HID (otomatis masuk keranjang) atau manual (cari dari database).
- Pilih satuan per item: pack/pcs.
- Diskon per item: per pcs/pack, %/rupiah, diatur saat transaksi.
- Metode pembayaran: tunai / non-tunai.
- Cetak struk via eppos (USB) → **auto-refresh** halaman setelah cetak berhasil.
- Void (sebelum cetak): batalkan transaksi, tidak ada perubahan ke stok/rekap.
- Retur (setelah transaksi selesai): pilih item dari riwayat, stok dikembalikan, rekap disesuaikan (dicatat sebagai retur, bukan dihapus).

### 4.3 Menu Rekap Transaksi

- Rekap Harian (00:00–23:59) → otomatis terkumpul dari transaksi & retur.
- Rollover otomatis ke Rekap Bulanan saat lewat tengah malam / pergantian bulan.
- Ringkasan: total penjualan, total modal, **total untung/rugi**, jumlah transaksi, breakdown tunai/non-tunai.
- Grafik ringkas 7 hari terakhir.
- Export Excel bulanan (Sheet Ringkasan, Sheet Detail Transaksi, Sheet Barang Terjual).

### 4.4 Pengaturan Struk

- Edit nama toko, alamat, telepon, footer struk.
- Preview template sebelum disimpan.

### 4.5 Backup & Restore

- Export seluruh database ke satu file, import kembali saat butuh (ganti HP, dsb).

### 4.6 Keamanan (PIN/Lock)

- Toggle aktif/nonaktif; jika aktif, PIN diminta setiap buka aplikasi; bisa diubah via verifikasi PIN lama.

---

## 5. Kebutuhan Non-Fungsional

- Offline-first, database embedded (SQLite) di dalam aplikasi.
- UI sederhana, nuansa biru, responsif HP & tablet.
- Reliabilitas hardware: scanner HID (idle/reconnect), printer USB (permission Android, deteksi status terhubung/tidak).
- Kompatibilitas hardware eppos perlu dicek teknis sebelum coding (protokol command set).

---

## 6. Model Data (Skema Ringkas)

| Entitas | Field |
|---|---|
| **Produk** | id, nama, barcode (unique), harga_pcs, harga_pack, harga_modal_pcs, pcs_per_pack, stok_pcs, stok_minimum, kategori, created_at, updated_at, is_deleted |
| **RiwayatStok** | id, produk_id (FK), jenis (restock/terjual/retur/koreksi), jumlah_pcs, referensi_transaksi_id (nullable), catatan, created_at |
| **Transaksi** | id, tanggal, waktu, subtotal, diskon_total, total, metode_bayar, status (draft/selesai/void/retur_sebagian/retur_penuh), created_at |
| **ItemTransaksi** | id, transaksi_id (FK), produk_id (FK), qty, satuan (pcs/pack), harga_satuan, diskon_nominal, subtotal, status_retur (tidak/sebagian/penuh) |
| **RekapHarian** | tanggal (unique key), total_penjualan, total_modal, total_untung, jumlah_transaksi, total_tunai, total_nontunai, is_closed |
| **RekapBulanan** | bulan, tahun (unique key gabungan), total_penjualan, total_modal, total_untung, file_excel_path |
| **PengaturanToko** | id (singleton), nama_toko, alamat, telepon, footer_struk |
| **PengaturanAplikasi** | id (singleton), pin_aktif (bool), pin_hash |

---

## 7. Spesifikasi CRUD per Modul

> Bagian ini menjabarkan operasi **Create / Read / Update / Delete** untuk tiap entitas beserta validasi dan efek samping (side effect) ke entitas lain, agar tidak ada ambiguitas saat implementasi.

### 7.1 Produk (Master Barang)

| Operasi | Detail |
|---|---|
| **Create** | Input: nama, barcode, harga_pcs, harga_pack, harga_modal_pcs, pcs_per_pack, stok_pcs (stok awal, boleh 0), stok_minimum, kategori. **Validasi:** barcode harus unik (reject jika duplikat); semua harga & pcs_per_pack harus > 0; stok_pcs & stok_minimum ≥ 0. **Efek samping:** jika stok_pcs awal > 0, buat 1 record `RiwayatStok` jenis `restock` (stok awal). |
| **Read** | List semua produk (exclude `is_deleted = true`), dengan search by nama/barcode, filter by kategori, filter "stok menipis" (stok_pcs < stok_minimum). Detail 1 produk termasuk riwayat stoknya. |
| **Update** | Field yang bisa diubah: nama, harga_pcs, harga_pack, harga_modal_pcs, pcs_per_pack, stok_minimum, kategori. **`stok_pcs` TIDAK diedit langsung di form ini** — perubahan stok hanya lewat aksi "Tambah Stok" (lihat 7.2) atau otomatis dari transaksi/retur, agar riwayat stok selalu konsisten. **Validasi:** barcode tetap unik jika diubah. |
| **Delete** | **Soft delete** (`is_deleted = true`), bukan hapus permanen. **Syarat:** hanya boleh di-nonaktifkan jika tidak sedang dipakai di transaksi berstatus draft. Produk yang sudah pernah bertransaksi tetap harus muncul di riwayat/rekap lama (histori tidak boleh hilang), tapi tidak muncul lagi di daftar aktif untuk transaksi baru. |

### 7.2 Riwayat Stok (Tambah Stok / Koreksi)

| Operasi | Detail |
|---|---|
| **Create** | Trigger: (a) restock manual, (b) restock via scan barcode, (c) otomatis dari transaksi (jenis `terjual`, jumlah negatif), (d) otomatis dari retur (jenis `retur`, jumlah positif). Input restock: produk_id (dari pilih manual atau hasil scan), jumlah, satuan (pack/pcs → dikonversi ke pcs). **Efek samping wajib:** `Produk.stok_pcs` di-update (+/-) sesuai jumlah pcs pada saat yang sama (dalam satu transaksi database/atomik, agar tidak ada race condition saat 2 aksi terjadi bersamaan). |
| **Read** | List riwayat per produk (untuk audit), atau riwayat global dengan filter tanggal/jenis. |
| **Update** | **Tidak ada edit langsung.** Kesalahan input stok dikoreksi dengan membuat record baru jenis `koreksi` (bukan mengubah record lama), agar jejak audit tetap utuh. |
| **Delete** | **Tidak diizinkan.** Riwayat stok bersifat append-only (mirip ledger) demi integritas audit. |

### 7.3 Transaksi & Item Transaksi

| Operasi | Detail |
|---|---|
| **Create** | Alur: (1) buat `Transaksi` status `draft` saat kasir mulai scan/pilih barang pertama; (2) tiap barang yang ditambahkan → insert `ItemTransaksi` terkait, hitung ulang subtotal transaksi; (3) saat "Selesai & Cetak" ditekan → validasi stok cukup untuk semua item → set status `selesai`, catat metode_bayar, generate & kirim data ke printer → **jika cetak sukses**: trigger pengurangan stok (lihat 7.2) & update `RekapHarian` hari itu (buat record jika belum ada, atau tambahkan ke record yang sudah ada) → auto-refresh layar. **Jika cetak gagal:** transaksi tetap tersimpan status `selesai` (data tidak boleh hilang), tampilkan opsi "Cetak Ulang", stok tetap dikurangi (transaksi dianggap sah begitu kasir konfirmasi selesai, cetak hanya soal bukti fisik) — *asumsi ini perlu dikonfirmasi ke pemilik produk.* |
| **Read** | List transaksi per tanggal/rentang tanggal, detail 1 transaksi (item, diskon, metode bayar, status), pencarian untuk keperluan retur/cetak ulang struk. |
| **Update** | Selama status `draft`: item bisa ditambah/dikurangi/diubah qty & diskon bebas. Setelah status `selesai`: **transaksi tidak diedit langsung**; perubahan hanya lewat alur Void (jika belum tercetak & masih di sesi yang sama) atau Retur (setelah selesai). |
| **Delete** | **Tidak ada hard delete** untuk transaksi berstatus `selesai` (harus tetap ada demi rekap & audit). Transaksi `draft` yang dibatalkan sebelum sempat "selesai" boleh dihapus permanen (dianggap belum pernah terjadi, tidak ada efek ke stok karena belum pernah dikurangi). |

**Void:**
- Hanya berlaku selama status `draft` (belum cetak). Set status `void` atau langsung hapus jika masih draft. Tidak ada efek ke stok/rekap karena belum pernah dikurangi/dicatat.

**Retur (sebagian/penuh):**
- Input: transaksi_id, daftar item + qty yang diretur.
- **Efek samping:** (1) `ItemTransaksi.status_retur` diperbarui; (2) insert `RiwayatStok` jenis `retur` (stok bertambah kembali); (3) `RekapHarian` pada tanggal transaksi asli dikurangi sebesar nilai retur (bukan tanggal retur dilakukan, agar rekap harian tetap akurat mencerminkan hari transaksi terjadi — *asumsi ini perlu dikonfirmasi, alternatifnya retur dicatat di tanggal retur terjadi*); (4) `Transaksi.status` diubah jadi `retur_sebagian` / `retur_penuh`.

### 7.4 Rekap Harian & Bulanan

| Operasi | Detail |
|---|---|
| **Create** | `RekapHarian`: dibuat otomatis (bukan manual oleh user) saat transaksi pertama hari itu terjadi. `RekapBulanan`: dibuat otomatis saat hari pertama bulan baru dimulai, atau saat rollover dari `RekapHarian` terakhir bulan sebelumnya dijalankan. |
| **Read** | Read-only bagi user — tampilkan per tanggal (harian) atau per bulan (bulanan), termasuk grafik 7 hari & tombol export Excel. |
| **Update** | **Bukan diedit manual oleh user.** Nilai ter-update otomatis setiap ada transaksi baru/retur pada tanggal terkait (lihat efek samping di 7.3). `is_closed` pada `RekapHarian` di-set `true` otomatis saat sistem mendeteksi pergantian hari (lewat 00:00), menandakan tidak akan ada penambahan data baru ke rekap tanggal tersebut. |
| **Delete** | **Tidak diizinkan** dari UI — data historis harus tetap ada untuk keperluan pembukuan. |

**Rollover job (dijalankan otomatis, misal saat aplikasi dibuka & terdeteksi tanggal berubah, atau via scheduled background check):**
```
Jika tanggal_sekarang > tanggal RekapHarian terakhir yang belum closed:
    → set is_closed = true pada RekapHarian tersebut
    → akumulasikan nilainya ke RekapBulanan bulan itu (buat RekapBulanan jika belum ada)
Jika bulan_sekarang > bulan RekapBulanan terakhir:
    → RekapBulanan bulan baru otomatis siap dibuat saat data pertama masuk
```

### 7.5 Pengaturan Toko (Struk)

| Operasi | Detail |
|---|---|
| **Create** | Dibuat otomatis 1 kali (default kosong/placeholder) saat aplikasi pertama kali diinstall — bersifat **singleton**, tidak ada "tambah data baru". |
| **Read** | Ambil 1 record untuk ditampilkan di form pengaturan & digunakan saat generate struk. |
| **Update** | Edit nama_toko, alamat, telepon, footer_struk. Perubahan langsung berlaku untuk transaksi berikutnya (tidak mengubah struk yang sudah pernah dicetak sebelumnya). |
| **Delete** | Tidak berlaku (singleton, hanya reset ke default jika diperlukan). |

### 7.6 Pengaturan Aplikasi (PIN)

| Operasi | Detail |
|---|---|
| **Create** | Singleton, dibuat default `pin_aktif = false` saat install pertama. |
| **Read** | Dicek saat aplikasi dibuka (jika `pin_aktif = true`, tampilkan layar PIN sebelum masuk). |
| **Update** | Toggle aktif/nonaktif (butuh verifikasi PIN lama jika sedang aktif); ubah PIN (butuh verifikasi PIN lama, lalu simpan hash PIN baru — **jangan simpan PIN dalam plain text**). |
| **Delete** | Tidak berlaku (singleton). |

### 7.7 Backup & Restore

| Operasi | Detail |
|---|---|
| **Create (Export)** | Generate 1 file backup (snapshot seluruh tabel di atas) → simpan ke storage/dibagikan via share sheet. Tidak mengubah data yang ada. |
| **Read** | Validasi file backup (cek format/versi skema) sebelum ditawarkan untuk restore. |
| **Update (Restore/Import)** | **Efek besar:** menimpa seluruh database aktif dengan isi file backup. **Wajib ada konfirmasi eksplisit** ("Tindakan ini akan mengganti semua data saat ini, lanjutkan?") karena bersifat destruktif terhadap data yang sedang berjalan. |
| **Delete** | Tidak berlaku pada modul ini (file backup dikelola di luar aplikasi/oleh sistem file HP). |

---

## 8. Aturan Konsistensi Data (Penting untuk AI Agent)

Untuk menghindari data tidak konsisten, tegakkan aturan berikut di level implementasi (idealnya dalam satu database transaction/atomik per aksi):

1. **Perubahan stok SELALU lewat `RiwayatStok`** — tidak pernah ada kode yang langsung `UPDATE Produk SET stok_pcs = ...` tanpa membuat record riwayat yang menyertainya. Ini agar `stok_pcs` selalu bisa direkonstruksi ulang dari jumlah seluruh riwayat, sebagai mekanisme audit/debug.
2. **Satu transaksi kasir = satu operasi atomik**: pengurangan stok untuk semua item + update rekap harian + set status transaksi selesai harus berhasil semua atau gagal semua (tidak boleh sebagian tersimpan).
3. **Rekap Harian & Bulanan tidak pernah dihitung ulang dari nol saat dibaca** — nilainya disimpan (denormalized) dan di-update incremental setiap ada transaksi/retur baru, supaya menampilkan rekap tidak perlu scan ulang seluruh transaksi (penting untuk performa jangka panjang saat data sudah banyak).
4. **Konversi satuan pack↔pcs terjadi di satu tempat (util/helper function) saja**, dipakai bersama oleh modul Stok, Transaksi, dan Rekap — untuk mencegah bug akibat rumus konversi yang berbeda-beda di tiap layar.
5. **Data historis (transaksi, riwayat stok, rekap) tidak pernah dihapus permanen** — hanya soft-delete/status khusus untuk Produk. Ini demi integritas laporan keuangan toko.

---

## 9. Standar Kode & Dokumentasi (Wajib Diikuti AI Agent/Developer)

> Section ini adalah **instruksi eksekusi**, bukan sekadar requirement fitur — wajib diikuti setiap kali AI agent atau developer menulis/mengubah kode untuk proyek ini, dari awal sampai selesai.

### 9.1 Dokumentasi di Setiap Kode

- **Setiap file** diberi header komentar di bagian paling atas berisi: nama file, deskripsi singkat tanggung jawab file tersebut, dan tanggal dibuat/terakhir diubah.
- **Setiap function/method** wajib punya docblock (format JSDoc untuk JavaScript/TypeScript) yang menjelaskan: tujuan function, parameter (nama, tipe, deskripsi), nilai kembalian, dan efek samping jika ada (misal "mengubah stok produk di database").
  ```js
  /**
   * Mengurangi stok produk berdasarkan item yang terjual dalam satu transaksi.
   * Efek samping: menambah 1 record baru ke tabel RiwayatStok (jenis: 'terjual').
   *
   * @param {string} produkId - ID produk yang stoknya dikurangi
   * @param {number} jumlahPcs - Jumlah pcs yang dikurangi (selalu dalam basis pcs)
   * @param {string} transaksiId - ID transaksi yang menjadi referensi riwayat
   * @returns {Promise<void>}
   */
  async function kurangiStok(produkId, jumlahPcs, transaksiId) { ... }
  ```
- **Setiap logika bisnis yang tidak jelas dari kodenya sendiri** (misal: rumus konversi pack↔pcs, aturan rollover rekap, kenapa retur mengoreksi tanggal transaksi asli bukan tanggal retur) diberi komentar inline yang menjelaskan **alasan (why)**, bukan cuma mengulang apa yang kode lakukan (what).
- Nama variabel, function, dan file **deskriptif dan konsisten** dengan istilah di PRD ini (misal: `stokPcs`, `hargaModalPcs`, `rekapHarian`) — jangan disingkat sembarangan (`sp`, `hm`, dsb) agar mudah ditelusuri kembali ke requirement.
- Setiap modul (Stok, Transaksi, Rekap, Pengaturan) punya **README.md singkat** di folder masing-masing yang menjelaskan struktur file di dalamnya dan cara modul tersebut saling terhubung (misal: Transaksi memanggil helper konversi dari Stok).

### 9.2 Struktur Proyek & Kebersihan Kode

- Struktur folder rapi berdasarkan fitur/modul (feature-based), bukan menumpuk semua di satu folder, contoh:
  ```
  /src
    /modules
      /produk        → CRUD produk, komponen UI, service
      /transaksi      → alur transaksi, komponen keranjang, service
      /rekap          → rekap harian/bulanan, export excel
      /pengaturan     → struk, backup/restore, PIN
    /shared
      /utils          → helper konversi pack↔pcs, formatter, dsb (satu sumber kebenaran, sesuai section 8 poin 4)
      /database       → skema, migrasi, koneksi SQLite
      /components     → komponen UI yang dipakai lintas modul
  ```
- Satu file/function hanya bertanggung jawab untuk satu hal (single responsibility) — hindari function raksasa yang mengurus UI, validasi, dan akses database sekaligus dalam satu tempat.
- Pisahkan dengan jelas antara: **UI/komponen** (tampilan), **service/logic** (aturan bisnis, sesuai section 7 & 8), dan **data access layer** (query ke SQLite) — agar logika CRUD di section 7 mudah ditelusuri langsung ke kode yang mengimplementasikannya.
- Tidak ada kode yang dibiarkan "mati" (commented-out code, console.log debug, TODO tanpa penjelasan) saat commit final — bersihkan sebelum dianggap selesai.
- Penanganan error konsisten (try/catch dengan pesan error yang jelas), terutama untuk operasi kritikal: transaksi database, komunikasi Bluetooth/USB (scanner & printer), dan proses backup/restore.

### 9.3 Perintah Eksekusi & Alur Kerja Pengembangan

Setiap kali mengerjakan bagian dari aplikasi ini, AI agent/developer mengikuti alur berikut:

1. **Sebelum coding:** rujuk kembali ke bagian PRD yang relevan (section 4 untuk alur fitur, section 7 untuk detail CRUD, section 8 untuk aturan konsistensi) — jangan berasumsi sendiri di luar yang sudah didefinisikan.
2. **Saat coding:** ikuti standar dokumentasi (9.1) dan struktur (9.2) di atas untuk setiap file yang dibuat/diubah.
3. **Setelah coding:** jalankan/tulis pengecekan dasar berikut sebelum menganggap pekerjaan selesai:
   - Kode bisa di-build/dijalankan tanpa error.
   - Alur CRUD yang relevan (section 7) sudah sesuai — terutama efek samping antar-tabel (misal: transaksi selesai → stok berkurang → rekap harian ter-update, dalam satu operasi atomik).
   - Tidak ada perubahan stok yang melewati aturan section 8 poin 1 (selalu lewat `RiwayatStok`).
4. **Ringkasan pekerjaan:** setiap selesai mengerjakan satu bagian/modul, berikan ringkasan singkat: apa yang dibuat/diubah, file mana saja yang terlibat, dan asumsi apa (jika ada) yang diambil karena belum dikonfirmasi di section "Pertanyaan Terbuka".
5. Jika menemukan requirement yang ambigu atau bertentangan dengan bagian lain PRD saat implementasi, **tandai sebagai pertanyaan terbuka baru** (bukan langsung diputuskan sendiri secara diam-diam), agar keputusan tetap terdokumentasi dan bisa dikonfirmasi ke pemilik produk.

### 9.4 Komentar Khusus untuk Memudahkan Debugging

Selain dokumentasi umum di 9.1, **setiap fitur** (sesuai section 4: Stok Barang, Transaksi, Rekap, Pengaturan Struk, Backup/Restore, PIN) diberi komentar tambahan yang tujuannya khusus mempercepat proses debugging saat ada masalah di lapangan:

- **Penanda awal/akhir blok fitur**, terutama untuk alur panjang yang melibatkan banyak langkah (misal alur transaksi di 7.3: draft → tambah item → cetak → kurangi stok → update rekap). Contoh:
  ```js
  // ===== [TRANSAKSI] Mulai proses selesaikan transaksi & cetak struk =====
  ...
  // ===== [TRANSAKSI] Selesai — stok & rekap sudah ter-update =====
  ```
- **Komentar di titik-titik kritis** yang menjelaskan nilai/state yang diharapkan pada saat itu, khususnya sebelum & sesudah operasi yang mengubah data (stok berkurang, rekap ter-update, status transaksi berubah) — agar saat debugging, developer bisa langsung tahu di titik mana alur seharusnya berada dan nilai apa yang seharusnya sudah berubah.
- **Komentar pada setiap percabangan logika penting** (if/else untuk kasus seperti: cetak gagal, stok tidak cukup, retur sebagian vs penuh, rollover rekap harian→bulanan) yang menjelaskan kasus apa yang sedang ditangani, supaya tidak perlu menerka-nerka saat bug muncul di salah satu cabang tertentu.
- **Log/console statement yang terstruktur dan diberi tag jelas** per fitur (misal `[STOK]`, `[TRANSAKSI]`, `[REKAP]`, `[PRINTER]`, `[SCANNER]`) untuk operasi penting (perubahan stok, transaksi selesai, kegagalan koneksi hardware), sehingga saat troubleshooting cukup filter log berdasarkan tag tanpa perlu membaca ulang seluruh kode.
- Komentar debugging ini **tetap dijaga rapi** (bukan asal tempel), dan tidak menggantikan docblock/dokumentasi resmi di 9.1 — sifatnya melengkapi, khusus untuk mempercepat penelusuran saat terjadi bug di production.

---

## 10. Pertanyaan Terbuka (Perlu Konfirmasi)

- [ ] Saat cetak struk gagal (printer tidak terhubung), apakah transaksi tetap dianggap "selesai" (stok tetap berkurang) atau harus ditahan sampai berhasil cetak?
- [ ] Retur: dicatat mengurangi rekap pada **tanggal transaksi asli**, atau pada **tanggal retur dilakukan**?
- [ ] Metode pembayaran non-tunai: cukup 1 kategori umum, atau dipecah (transfer/QRIS/kartu)?
- [ ] Detail teknis protokol printer eppos (vendor ID/command set) — bisa didapat dari aplikasi lain yang pernah dipakai?
- [ ] PIN: berapa digit, dan perlu opsi pemulihan jika lupa (mengingat aplikasi offline tanpa akun)?

---

*Dokumen ini sudah mencakup penjelasan proses CRUD secara eksplisit per entitas (bagian 7), aturan konsistensi data (bagian 8), serta standar kode & dokumentasi ala professional developer (bagian 9), dimaksudkan agar AI coding agent atau developer dapat mengimplementasikan tanpa ambiguitas mengenai efek samping antar-modul maupun kualitas kode yang dihasilkan.*
