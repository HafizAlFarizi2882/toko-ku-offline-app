/**
 * File: src/receipt.ts
 * Tanggung jawab: membentuk teks struk konsisten dari data transaksi.
 * Dibuat/diubah: 27 September 2026.
 */
import { CartItem, StoreSettings } from './database';

/** Membentuk teks struk plain-text untuk printer thermal 58mm atau 80mm. */
export function buildReceipt(
  settings: StoreSettings,
  items: CartItem[],
  total: number,
): string {
  const width = settings.ukuran_kertas === '80' ? 48 : 32;
  const center = (x: string) =>
    x.padStart(Math.floor((width + x.length) / 2)).slice(0, width);
  const lines = [
    center(settings.nama_toko || 'TOKO'),
    settings.alamat,
    settings.telepon,
    '-'.repeat(width),
    ...items.map(i => {
      const detail = `${String(i.qty).padStart(3)} ${
        i.satuan === 'pack' ? 'pack' : 'pcs'
      } ${String(
        (i.satuan === 'pack' ? i.product.harga_pack : i.product.harga_pcs) *
          i.qty -
          i.diskon,
      ).padStart(8)}`;
      const nameWidth = Math.max(1, width - detail.length - 1);
      return `${i.product.nama.slice(0, nameWidth).padEnd(nameWidth)} ${detail}`;
    }),
    '-'.repeat(width),
    `TOTAL${String(total).padStart(width - 5)}`,
    settings.footer_struk,
  ];
  return lines.filter(Boolean).join('\n');
}
