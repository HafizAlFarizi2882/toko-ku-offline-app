# Modul Produk

UI master barang berada di `App.tsx`; query dan aturan stok berada di `src/database.ts`.
Stok tidak diedit langsung: restock selalu melewati `riwayat_stok` dalam transaksi SQLite atomik.
