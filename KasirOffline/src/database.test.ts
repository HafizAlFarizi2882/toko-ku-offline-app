/**
 * File: src/database.test.ts
 * Tanggung jawab: pengecekan konversi satuan inti.
 * Dibuat/diubah: 27 September 2026.
 */
import { calculateCartTotals, toPcs } from './database';

jest.mock('@op-engineering/op-sqlite', () => ({ open: jest.fn() }));

test('konversi pack ke pcs memakai satu sumber aturan', () => {
  expect(toPcs(2, 'pack', 10)).toBe(20);
  expect(toPcs(3, 'pcs', 10)).toBe(3);
});

test('total transaksi menghitung diskon dan modal dalam basis pcs', () => {
  const product = {
    id: 1,
    nama: 'A',
    barcode: '1',
    harga_pcs: 2000,
    harga_pack: 18000,
    harga_modal_pcs: 1000,
    pcs_per_pack: 10,
    stok_pcs: 20,
    stok_minimum: 1,
    kategori: '',
  };
  expect(
    calculateCartTotals([{ product, qty: 1, satuan: 'pack', diskon: 1000 }]),
  ).toEqual({ subtotal: 18000, diskon: 1000, total: 17000, modal: 10000 });
});
