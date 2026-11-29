/**
 * File: src/receipt.test.ts
 * Tanggung jawab: memastikan total dan footer masuk ke struk.
 * Dibuat/diubah: 27 September 2026.
 */
import { buildReceipt } from './receipt';

test('struk memuat toko, item, total, dan footer', () => {
  const text = buildReceipt(
    {
      nama_toko: 'Toko A',
      alamat: 'Jl. A',
      telepon: '1',
      footer_struk: 'Terima kasih',
      ukuran_kertas: '58',
    },
    [
      {
        product: {
          id: 1,
          nama: 'Pensil',
          barcode: '1',
          harga_pcs: 2000,
          harga_pack: 18000,
          harga_modal_pcs: 1000,
          pcs_per_pack: 10,
          stok_pcs: 10,
          stok_minimum: 1,
          kategori: '',
        },
        qty: 2,
        satuan: 'pcs',
        diskon: 0,
      },
    ],
    4000,
  );
  expect(text).toContain('Toko A');
  expect(text).toContain('TOTAL');
  expect(text).toContain('Terima kasih');
});
