/**
 * File: src/database.ts
 * Tanggung jawab: seluruh akses SQLite dan aturan bisnis kasir offline.
 * Dibuat/diubah: 27 September 2026.
 */
import { open, type DB, type Transaction } from '@op-engineering/op-sqlite';

export type Product = {
  id: number;
  nama: string;
  barcode: string;
  harga_pcs: number;
  harga_pack: number;
  harga_modal_pcs: number;
  pcs_per_pack: number;
  stok_pcs: number;
  stok_minimum: number;
  kategori: string;
  foto_path?: string | null;
};
export type CartItem = {
  product: Product;
  qty: number;
  satuan: 'pcs' | 'pack';
  diskon: number;
};
export type Sale = {
  id: number;
  tanggal: string;
  subtotal: number;
  diskon_total: number;
  total: number;
  metode_bayar: string;
  status: string;
  created_at: string;
};
export type ProductSalesSummary = {
  nama: string;
  barcode: string;
  jumlah_pack: number;
  jumlah_pcs: number;
  total_pcs: number;
  pendapatan: number;
  jumlah_transaksi: number;
};
export type StoreSettings = {
  nama_toko: string;
  alamat: string;
  telepon: string;
  footer_struk: string;
  ukuran_kertas: '58' | '80';
};
let database: DB | null = null;

/** Membuka database lokal dan menyiapkan seluruh tabel aplikasi. */
export async function getDatabase(): Promise<DB> {
  if (database) return database;
  database = open({ name: 'kasir-offline.db' });
  await database.executeBatch([
    [
      `CREATE TABLE IF NOT EXISTS produk (id INTEGER PRIMARY KEY AUTOINCREMENT, nama TEXT NOT NULL, barcode TEXT NOT NULL UNIQUE, harga_pcs INTEGER NOT NULL CHECK(harga_pcs>0), harga_pack INTEGER NOT NULL CHECK(harga_pack>0), harga_modal_pcs INTEGER NOT NULL CHECK(harga_modal_pcs>0), pcs_per_pack INTEGER NOT NULL CHECK(pcs_per_pack>0), stok_pcs INTEGER NOT NULL DEFAULT 0 CHECK(stok_pcs>=0), stok_minimum INTEGER NOT NULL DEFAULT 0 CHECK(stok_minimum>=0), kategori TEXT NOT NULL DEFAULT '', foto_path TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, is_deleted INTEGER NOT NULL DEFAULT 0)`,
    ],
    [
      `CREATE TABLE IF NOT EXISTS riwayat_stok (id INTEGER PRIMARY KEY AUTOINCREMENT, produk_id INTEGER NOT NULL, jenis TEXT NOT NULL, jumlah_pcs INTEGER NOT NULL, referensi_transaksi_id INTEGER, catatan TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL)`,
    ],
    [
      `CREATE TABLE IF NOT EXISTS transaksi (id INTEGER PRIMARY KEY AUTOINCREMENT, tanggal TEXT NOT NULL, subtotal INTEGER NOT NULL, diskon_total INTEGER NOT NULL DEFAULT 0, total INTEGER NOT NULL, metode_bayar TEXT NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL)`,
    ],
    [
      `CREATE TABLE IF NOT EXISTS item_transaksi (id INTEGER PRIMARY KEY AUTOINCREMENT, transaksi_id INTEGER NOT NULL, produk_id INTEGER NOT NULL, qty INTEGER NOT NULL, satuan TEXT NOT NULL, harga_satuan INTEGER NOT NULL, diskon_nominal INTEGER NOT NULL DEFAULT 0, subtotal INTEGER NOT NULL, status_retur TEXT NOT NULL DEFAULT 'tidak', qty_retur INTEGER NOT NULL DEFAULT 0)`,
    ],
    [
      `CREATE TABLE IF NOT EXISTS rekap_harian (tanggal TEXT PRIMARY KEY, total_penjualan INTEGER NOT NULL DEFAULT 0, total_modal INTEGER NOT NULL DEFAULT 0, total_untung INTEGER NOT NULL DEFAULT 0, jumlah_transaksi INTEGER NOT NULL DEFAULT 0, total_tunai INTEGER NOT NULL DEFAULT 0, total_nontunai INTEGER NOT NULL DEFAULT 0, is_closed INTEGER NOT NULL DEFAULT 0)`,
    ],
    [
      `CREATE TABLE IF NOT EXISTS rekap_bulanan (bulan TEXT PRIMARY KEY, total_penjualan INTEGER NOT NULL DEFAULT 0, total_modal INTEGER NOT NULL DEFAULT 0, total_untung INTEGER NOT NULL DEFAULT 0, jumlah_transaksi INTEGER NOT NULL DEFAULT 0, total_tunai INTEGER NOT NULL DEFAULT 0, total_nontunai INTEGER NOT NULL DEFAULT 0)`,
    ],
    [
      `CREATE TABLE IF NOT EXISTS pengaturan_toko (id INTEGER PRIMARY KEY CHECK(id=1), nama_toko TEXT NOT NULL DEFAULT '', alamat TEXT NOT NULL DEFAULT '', telepon TEXT NOT NULL DEFAULT '', footer_struk TEXT NOT NULL DEFAULT 'Terima kasih', ukuran_kertas TEXT NOT NULL DEFAULT '58')`,
    ],
    [`INSERT OR IGNORE INTO pengaturan_toko (id) VALUES (1)`],
  ]);
  try {
    await database.execute(
      'ALTER TABLE item_transaksi ADD COLUMN qty_retur INTEGER NOT NULL DEFAULT 0',
    );
  } catch {
    /* kolom sudah ada */
  }
  try {
    await database.execute(
      "ALTER TABLE pengaturan_toko ADD COLUMN ukuran_kertas TEXT NOT NULL DEFAULT '58'",
    );
  } catch {
    /* kolom sudah ada */
  }
  try {
    await database.execute('ALTER TABLE produk ADD COLUMN foto_path TEXT');
  } catch {
    /* kolom sudah ada */
  }
  await rolloverClosedDays(database);
  return database;
}

let rolloverPromise: Promise<void> | null = null;

async function rolloverClosedDays(db: DB): Promise<void> {
  if (rolloverPromise) return rolloverPromise;
  rolloverPromise = rolloverClosedDaysInternal(db).finally(() => {
    rolloverPromise = null;
  });
  return rolloverPromise;
}

async function rolloverClosedDaysInternal(db: DB): Promise<void> {
  const days = await db.execute(
    `SELECT * FROM rekap_harian WHERE tanggal < date('now','localtime') AND is_closed=0`,
  );
  if (!days.rows.length) return;
  await db.transaction(async tx => {
    for (const day of days.rows) {
      await tx.execute(
        `INSERT INTO rekap_bulanan(bulan,total_penjualan,total_modal,total_untung,jumlah_transaksi,total_tunai,total_nontunai) VALUES(substr(?,1,7),?,?,?,?,?,?) ON CONFLICT(bulan) DO UPDATE SET total_penjualan=total_penjualan+excluded.total_penjualan,total_modal=total_modal+excluded.total_modal,total_untung=total_untung+excluded.total_untung,jumlah_transaksi=jumlah_transaksi+excluded.jumlah_transaksi,total_tunai=total_tunai+excluded.total_tunai,total_nontunai=total_nontunai+excluded.total_nontunai`,
        [
          day.tanggal,
          day.total_penjualan,
          day.total_modal,
          day.total_untung,
          day.jumlah_transaksi,
          day.total_tunai,
          day.total_nontunai,
        ],
      );
      await tx.execute('UPDATE rekap_harian SET is_closed=1 WHERE tanggal=?', [
        day.tanggal,
      ]);
    }
  });
}

/** Mengubah unit penjualan/restock ke basis pcs. */
export function toPcs(
  jumlah: number,
  satuan: 'pcs' | 'pack',
  pcsPerPack: number,
): number {
  return satuan === 'pack' ? jumlah * pcsPerPack : jumlah;
}
export function calculateCartTotals(items: CartItem[]): {
  subtotal: number;
  diskon: number;
  total: number;
  modal: number;
} {
  let subtotal = 0;
  let diskon = 0;
  let modal = 0;
  for (const item of items) {
    if (!Number.isInteger(item.qty) || item.qty <= 0 || item.diskon < 0)
      throw new Error('Qty/diskon tidak valid');
    const unit =
      item.satuan === 'pack' ? item.product.harga_pack : item.product.harga_pcs;
    const pcs = toPcs(item.qty, item.satuan, item.product.pcs_per_pack);
    subtotal += unit * item.qty;
    diskon += item.diskon;
    modal += item.product.harga_modal_pcs * pcs;
  }
  if (diskon > subtotal) throw new Error('Diskon melebihi subtotal');
  return { subtotal, diskon, total: subtotal - diskon, modal };
}
function validateProduct(p: Partial<Product>): void {
  if (!p.nama?.trim() || !p.barcode?.trim())
    throw new Error('Nama dan barcode wajib diisi');
  for (const value of [
    p.harga_pcs,
    p.harga_pack,
    p.harga_modal_pcs,
    p.pcs_per_pack,
  ])
    if (!Number.isFinite(value) || Number(value) <= 0)
      throw new Error('Harga dan isi pack harus lebih dari nol');
  for (const value of [p.stok_pcs, p.stok_minimum])
    if (value !== undefined && (!Number.isFinite(value) || Number(value) < 0))
      throw new Error('Stok tidak boleh negatif');
}
/** Membaca produk aktif, dengan pencarian nama/barcode opsional. */
export async function listProducts(search = ''): Promise<Product[]> {
  const db = await getDatabase();
  const p = `%${search.trim()}%`;
  const r = await db.execute(
    `SELECT id,nama,barcode,harga_pcs,harga_pack,harga_modal_pcs,pcs_per_pack,stok_pcs,stok_minimum,kategori,foto_path FROM produk WHERE is_deleted=0 AND (nama LIKE ? OR barcode LIKE ?) ORDER BY nama COLLATE NOCASE`,
    [p, p],
  );
  return r.rows as unknown as Product[];
}
/** Menambah produk dan ledger stok awal secara atomik. */
export async function createProduct(p: Omit<Product, 'id'>): Promise<void> {
  validateProduct(p);
  const db = await getDatabase();
  const now = new Date().toISOString();
  await db.transaction(async tx => {
    const r = await tx.execute(
      `INSERT INTO produk(nama,barcode,harga_pcs,harga_pack,harga_modal_pcs,pcs_per_pack,stok_pcs,stok_minimum,kategori,foto_path,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        p.nama,
        p.barcode,
        p.harga_pcs,
        p.harga_pack,
        p.harga_modal_pcs,
        p.pcs_per_pack,
        p.stok_pcs,
        p.stok_minimum,
        p.kategori,
        p.foto_path ?? null,
        now,
        now,
      ],
    );
    if (p.stok_pcs)
      await tx.execute(
        `INSERT INTO riwayat_stok(produk_id,jenis,jumlah_pcs,catatan,created_at) VALUES(?,'restock',?,'Stok awal',?)`,
        [r.insertId ?? 0, p.stok_pcs, now],
      );
  });
}
/** Menambah stok dan ledger dalam satu transaksi atomik. */
export async function restockProduct(
  id: number,
  jumlah: number,
  satuan: 'pcs' | 'pack',
  pcsPerPack: number,
): Promise<void> {
  const db = await getDatabase();
  const pcs = toPcs(jumlah, satuan, pcsPerPack);
  if (pcs <= 0) throw new Error('Jumlah restock harus lebih dari nol');
  const now = new Date().toISOString();
  await db.transaction(async tx => {
    await tx.execute(
      'UPDATE produk SET stok_pcs=stok_pcs+?,updated_at=? WHERE id=?',
      [pcs, now, id],
    );
    await tx.execute(
      `INSERT INTO riwayat_stok(produk_id,jenis,jumlah_pcs,catatan,created_at) VALUES(?,'restock',?,?,?)`,
      [id, pcs, `Tambah ${jumlah} ${satuan}`, now],
    );
  });
}
/** Mengubah data produk tanpa mengubah stok; stok hanya melalui ledger. */
export async function updateProduct(
  id: number,
  p: Omit<Product, 'id' | 'stok_pcs'>,
): Promise<void> {
  validateProduct(p);
  const db = await getDatabase();
  await db.execute(
    `UPDATE produk SET nama=?,barcode=?,harga_pcs=?,harga_pack=?,harga_modal_pcs=?,pcs_per_pack=?,stok_minimum=?,kategori=?,updated_at=? WHERE id=?`,
    [
      p.nama,
      p.barcode,
      p.harga_pcs,
      p.harga_pack,
      p.harga_modal_pcs,
      p.pcs_per_pack,
      p.stok_minimum,
      p.kategori,
      new Date().toISOString(),
      id,
    ],
  );
}
/** Menonaktifkan produk secara soft-delete. */
export async function deleteProduct(id: number): Promise<void> {
  const db = await getDatabase();
  const draft = await db.execute(
    `SELECT 1 FROM item_transaksi i JOIN transaksi t ON t.id=i.transaksi_id WHERE i.produk_id=? AND t.status='draft' LIMIT 1`,
    [id],
  );
  if (draft.rows.length) throw new Error('Produk dipakai transaksi draft');
  await db.execute('UPDATE produk SET is_deleted=1,updated_at=? WHERE id=?', [
    new Date().toISOString(),
    id,
  ]);
}

async function addStockLedger(
  tx: Transaction,
  id: number,
  qty: number,
  type: string,
  ref: number,
  now: string,
): Promise<void> {
  const row = await tx.execute(
    'SELECT stok_pcs FROM produk WHERE id=? AND is_deleted=0',
    [id],
  );
  if (!row.rows.length) throw new Error('Produk tidak ditemukan');
  const stock = Number(row.rows[0].stok_pcs);
  if (stock + qty < 0)
    throw new Error(`Stok ${row.rows[0].nama ?? 'produk'} tidak cukup`);
  await tx.execute(
    'UPDATE produk SET stok_pcs=stok_pcs+?,updated_at=? WHERE id=?',
    [qty, now, id],
  );
  await tx.execute(
    'INSERT INTO riwayat_stok(produk_id,jenis,jumlah_pcs,referensi_transaksi_id,created_at) VALUES(?,?,?,?,?)',
    [id, type, qty, ref, now],
  );
}
/** Menyelesaikan transaksi, mengurangi stok, item, dan rekap dalam satu transaksi database. */
export async function completeSale(
  items: CartItem[],
  method: 'tunai' | 'non-tunai',
): Promise<number> {
  if (!items.length) throw new Error('Keranjang kosong');
  const totals = calculateCartTotals(items);
  const db = await getDatabase();
  const now = new Date().toISOString();
  const tanggal = now.slice(0, 10);
  let saleId = 0;
  await db.transaction(async tx => {
    const sale = await tx.execute(
      `INSERT INTO transaksi(tanggal,subtotal,diskon_total,total,metode_bayar,status,created_at) VALUES(?,?,?,?,?,'draft',?)`,
      [tanggal, totals.subtotal, totals.diskon, 0, method, now],
    );
    saleId = sale.insertId ?? 0;
    for (const i of items) {
      const pcs = toPcs(i.qty, i.satuan, i.product.pcs_per_pack);
      const unit =
        i.satuan === 'pack' ? i.product.harga_pack : i.product.harga_pcs;
      const line = unit * i.qty - i.diskon;
      await tx.execute(
        `INSERT INTO item_transaksi(transaksi_id,produk_id,qty,satuan,harga_satuan,diskon_nominal,subtotal) VALUES(?,?,?,?,?,?,?)`,
        [saleId, i.product.id, i.qty, i.satuan, unit, i.diskon, line],
      );
      await addStockLedger(tx, i.product.id, -pcs, 'terjual', saleId, now);
    }
    await tx.execute(
      `UPDATE transaksi SET total=?,status='selesai' WHERE id=?`,
      [totals.total, saleId],
    );
    await tx.execute(
      `INSERT INTO rekap_harian(tanggal,total_penjualan,total_modal,total_untung,jumlah_transaksi,total_tunai,total_nontunai) VALUES(?,?,?,?,?,?,?) ON CONFLICT(tanggal) DO UPDATE SET total_penjualan=total_penjualan+excluded.total_penjualan,total_modal=total_modal+excluded.total_modal,total_untung=total_untung+excluded.total_untung,jumlah_transaksi=jumlah_transaksi+1,total_tunai=total_tunai+excluded.total_tunai,total_nontunai=total_nontunai+excluded.total_nontunai`,
      [
        tanggal,
        totals.total,
        totals.modal,
        totals.total - totals.modal,
        1,
        method === 'tunai' ? totals.total : 0,
        method === 'non-tunai' ? totals.total : 0,
      ],
    );
  });
  return saleId;
}
/** Membatalkan draft tanpa menyentuh stok atau rekap. */
export async function voidDraft(id: number): Promise<void> {
  const db = await getDatabase();
  await db.execute(
    `DELETE FROM item_transaksi WHERE transaksi_id=? AND EXISTS(SELECT 1 FROM transaksi WHERE id=? AND status='draft')`,
    [id, id],
  );
  await db.execute(`DELETE FROM transaksi WHERE id=? AND status='draft'`, [id]);
}
/** Membaca rekap tanggal/rentang untuk layar laporan. */
export async function listSummary(): Promise<any[]> {
  const db = await getDatabase();
  await rolloverClosedDays(db);
  const r = await db.execute(
    `SELECT * FROM rekap_harian WHERE tanggal=date('now','localtime') AND is_closed=0`,
  );
  return r.rows;
}
/** Membaca histori transaksi terbaru. */
export async function listSales(): Promise<Sale[]> {
  const db = await getDatabase();
  const r = await db.execute(
    'SELECT * FROM transaksi ORDER BY id DESC LIMIT 100',
  );
  return r.rows as unknown as Sale[];
}
/** Mengambil transaksi selesai beserta item yang masih dapat diretur. */
export async function listReturnableSales(): Promise<any[]> {
  const db = await getDatabase();
  const r = await db.execute(
    `SELECT t.id,t.tanggal,t.total,i.id item_id,i.qty,i.qty_retur,i.satuan,i.status_retur,p.nama,p.pcs_per_pack,p.harga_modal_pcs FROM transaksi t JOIN item_transaksi i ON i.transaksi_id=t.id JOIN produk p ON p.id=i.produk_id WHERE t.status IN ('selesai','retur_sebagian') AND i.status_retur <> 'penuh' ORDER BY t.id DESC`,
  );
  return r.rows;
}
/** Mengembalikan item, menambah stok, dan mengoreksi rekap pada tanggal transaksi asli. */
export async function returnItem(
  saleId: number,
  itemId: number,
  qty: number,
): Promise<void> {
  const db = await getDatabase();
  const now = new Date().toISOString();
  await db.transaction(async tx => {
    const r = await tx.execute(
      `SELECT t.tanggal,t.metode_bayar,i.qty,i.qty_retur,i.satuan,i.produk_id,i.harga_satuan,i.diskon_nominal,p.pcs_per_pack,p.harga_modal_pcs FROM transaksi t JOIN item_transaksi i ON i.transaksi_id=t.id JOIN produk p ON p.id=i.produk_id WHERE t.id=? AND i.id=?`,
      [saleId, itemId],
    );
    if (!r.rows.length) throw new Error('Item retur tidak ditemukan');
    const x: any = r.rows[0];
    const already = Number(x.qty_retur || 0);
    if (qty <= 0 || qty > Number(x.qty) - already)
      throw new Error('Jumlah retur tidak valid');
    const pcs = toPcs(qty, x.satuan, x.pcs_per_pack);
    await addStockLedger(tx, x.produk_id, pcs, 'retur', saleId, now);
    const returned = already + qty;
    await tx.execute(
      'UPDATE item_transaksi SET qty_retur=?,status_retur=? WHERE id=?',
      [returned, returned === Number(x.qty) ? 'penuh' : 'sebagian', itemId],
    );
    const value =
      Number(x.harga_satuan) * qty -
      Math.round((Number(x.diskon_nominal) * qty) / Number(x.qty));
    const modal = Number(x.harga_modal_pcs) * pcs;
    await tx.execute(
      `UPDATE rekap_harian SET total_penjualan=total_penjualan-?,total_modal=total_modal-?,total_untung=total_untung-?,total_tunai=total_tunai-?,total_nontunai=total_nontunai-? WHERE tanggal=?`,
      [
        value,
        modal,
        value - modal,
        x.metode_bayar === 'tunai' ? value : 0,
        x.metode_bayar === 'non-tunai' ? value : 0,
        x.tanggal,
      ],
    );
    await tx.execute('UPDATE transaksi SET total=total-? WHERE id=?', [
      value,
      saleId,
    ]);
    const left = await tx.execute(
      `SELECT 1 FROM item_transaksi WHERE transaksi_id=? AND status_retur <> 'penuh'`,
      [saleId],
    );
    await tx.execute('UPDATE transaksi SET status=? WHERE id=?', [
      left.rows.length ? 'retur_sebagian' : 'retur_penuh',
      saleId,
    ]);
  });
}
/** Membaca rekap bulanan dari rekap harian tersimpan. */
export async function listMonthlySummary(): Promise<any[]> {
  const db = await getDatabase();
  await rolloverClosedDays(db);
  const r = await db.execute('SELECT * FROM rekap_bulanan ORDER BY bulan DESC');
  return r.rows;
}
/** Membaca transaksi pada satu bulan untuk export laporan. */
export async function listSalesForMonth(month: string): Promise<Sale[]> {
  const db = await getDatabase();
  const r = await db.execute(
    'SELECT * FROM transaksi WHERE tanggal LIKE ? ORDER BY tanggal,id',
    [`${month}%`],
  );
  return r.rows as unknown as Sale[];
}
async function queryProductSalesSummary(
  filter: string,
  params: string[],
): Promise<ProductSalesSummary[]> {
  const db = await getDatabase();
  const r = await db.execute(
    `SELECT p.nama,p.barcode,
      SUM(CASE WHEN i.satuan='pack' THEN i.qty ELSE 0 END) jumlah_pack,
      SUM(CASE WHEN i.satuan='pcs' THEN i.qty ELSE 0 END) jumlah_pcs,
      SUM(CASE WHEN i.satuan='pack' THEN i.qty*p.pcs_per_pack ELSE i.qty END) total_pcs,
      SUM(i.subtotal) pendapatan,
      COUNT(DISTINCT t.id) jumlah_transaksi
     FROM item_transaksi i
     JOIN transaksi t ON t.id=i.transaksi_id
     JOIN produk p ON p.id=i.produk_id
     WHERE t.status='selesai' AND ${filter}
     GROUP BY p.id,p.nama,p.barcode
     ORDER BY total_pcs DESC, pendapatan DESC`,
    params,
  );
  return r.rows as unknown as ProductSalesSummary[];
}
/** Merangkum produk terjual bulan berjalan/bulan pilihan. */
export async function listProductSalesSummary(
  month?: string,
): Promise<ProductSalesSummary[]> {
  return queryProductSalesSummary(
    month
      ? 't.tanggal LIKE ?'
      : "t.tanggal LIKE strftime('%Y-%m', 'now', 'localtime') || '%'",
    month ? [`${month}%`] : [],
  );
}
/** Merangkum produk yang terjual pada satu hari. */
export async function listProductSalesSummaryForDate(
  date: string,
): Promise<ProductSalesSummary[]> {
  return queryProductSalesSummary('t.tanggal=?', [date]);
}
/** Menghapus satu baris rekap bulanan tanpa menghapus transaksi/ledger. */
export async function deleteMonthlySummary(month: string): Promise<void> {
  const db = await getDatabase();
  await db.execute('DELETE FROM rekap_bulanan WHERE bulan=?', [month]);
}
/** Mengambil pengaturan toko singleton. */
export async function getStoreSettings(): Promise<StoreSettings> {
  const db = await getDatabase();
  const r = await db.execute(
    'SELECT nama_toko,alamat,telepon,footer_struk,ukuran_kertas FROM pengaturan_toko WHERE id=1',
  );
  return (r.rows[0] ?? {
    nama_toko: '',
    alamat: '',
    telepon: '',
    footer_struk: 'Terima kasih',
    ukuran_kertas: '58',
  }) as unknown as StoreSettings;
}
/** Menyimpan pengaturan toko singleton. */
export async function saveStoreSettings(s: StoreSettings): Promise<void> {
  const db = await getDatabase();
  await db.execute(
    'UPDATE pengaturan_toko SET nama_toko=?,alamat=?,telepon=?,footer_struk=?,ukuran_kertas=? WHERE id=1',
    [s.nama_toko, s.alamat, s.telepon, s.footer_struk, s.ukuran_kertas],
  );
}
