import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import * as XLSX from 'xlsx';
import RNFS from 'react-native-fs';
import Share from 'react-native-share';
import {
  deleteMonthlySummary,
  listMonthlySummary,
  listProductSalesSummary,
  listProductSalesSummaryForDate,
  listSalesForMonth,
  listSummary,
} from '../database';
import { money, Button, Row, styles } from '../components/common';

async function exportMonthlyExcel(month: string): Promise<void> {
  const [summary, sales, products] = await Promise.all([
    listMonthlySummary(),
    listSalesForMonth(month),
    listProductSalesSummary(month),
  ]);
  const workbook = XLSX.utils.book_new();
  const monthRow = summary.find(row => row.bulan === month);
  const readableSummary = monthRow
    ? [
        {
          Bulan: monthRow.bulan,
          'Pendapatan Kotor': monthRow.total_penjualan,
          'Total Modal': monthRow.total_modal,
          'Total Untung/Rugi': monthRow.total_untung,
          'Total Transaksi': monthRow.jumlah_transaksi,
          Tunai: monthRow.total_tunai,
          'Non-tunai': monthRow.total_nontunai,
        },
      ]
    : [];
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(readableSummary),
    'Ringkasan',
  );
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(sales),
    'Detail Transaksi',
  );
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(products),
    'Produk Terjual',
  );
  const path = `${RNFS.CachesDirectoryPath}/rekap-${month}.xlsx`;
  await RNFS.writeFile(
    path,
    XLSX.write(workbook, { type: 'base64', bookType: 'xlsx' }),
    'base64',
  );
  await Share.open({
    url: `file://${path}`,
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

/** Ringkasan cepat penjualan, stok kritis, dan koneksi perangkat. */

export function Summary(): React.JSX.Element {
  const [days, setDays] = useState<any[]>([]);
  const [months, setMonths] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [dailyProducts, setDailyProducts] = useState<any[]>([]);
  const reload = async () => {
    const today = new Date();
    const todayKey = `${today.getFullYear()}-${String(
      today.getMonth() + 1,
    ).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const [daily, monthly, soldProducts, soldToday] = await Promise.all([
      listSummary(),
      listMonthlySummary(),
      listProductSalesSummary(),
      listProductSalesSummaryForDate(todayKey),
    ]);
    setDays(daily);
    setMonths(monthly);
    setProducts(soldProducts);
    setDailyProducts(soldToday);
  };
  useEffect(() => {
    reload();
  }, []);
  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Text style={styles.title}>Rekap Transaksi</Text>
      {days.map(row => (
        <View style={styles.card} key={row.tanggal}>
          <Row
            title={row.tanggal}
            action={
              <Text style={styles.product}>{money(row.total_penjualan)}</Text>
            }
          />
          <Text style={styles.muted}>
            Modal {money(row.total_modal)} - Untung {money(row.total_untung)}
          </Text>
          <Text style={styles.muted}>
            {row.jumlah_transaksi} transaksi - Tunai {money(row.total_tunai)}
          </Text>
        </View>
      ))}
      <Text style={styles.cardTitle}>Barang terjual hari ini</Text>
      {!dailyProducts.length && (
        <Text style={styles.muted}>Belum ada barang terjual hari ini.</Text>
      )}
      {dailyProducts.map(row => (
        <View style={styles.card} key={row.barcode}>
          <Row
            title={row.nama}
            action={<Text style={styles.product}>{row.total_pcs} pcs</Text>}
          />
          <Text style={styles.muted}>
            Pack: {row.jumlah_pack} - Pcs: {row.jumlah_pcs} - Pendapatan{' '}
            {money(row.pendapatan)}
          </Text>
        </View>
      ))}
      <Text style={styles.cardTitle}>Produk terlaris bulan ini</Text>
      {!products.length && (
        <Text style={styles.muted}>Belum ada barang terjual bulan ini.</Text>
      )}
      {products.map((row, index) => (
        <View style={styles.card} key={row.barcode}>
          <Row
            title={`${index + 1}. ${row.nama}`}
            action={<Text style={styles.product}>{row.total_pcs} pcs</Text>}
          />
          <Text style={styles.muted}>
            Pack: {row.jumlah_pack} - Pcs: {row.jumlah_pcs} -{' '}
            {row.jumlah_transaksi} transaksi
          </Text>
          <Text style={styles.muted}>Pendapatan {money(row.pendapatan)}</Text>
        </View>
      ))}
      <Text style={styles.cardTitle}>Rekap bulanan</Text>
      {!months.length && (
        <Text style={styles.muted}>Belum ada rekap bulanan.</Text>
      )}
      {months.map(row => (
        <View style={styles.card} key={row.bulan}>
          <Row
            title={row.bulan}
            action={
              <Text style={styles.product}>{money(row.total_penjualan)}</Text>
            }
          />
          <Text style={styles.muted}>
            Modal {money(row.total_modal)} - Untung {money(row.total_untung)}
          </Text>
          <Text style={styles.muted}>
            {row.jumlah_transaksi} transaksi - Tunai {money(row.total_tunai)}
          </Text>
          <View style={styles.inline}>
            <Button
              text="Export Excel"
              onPress={() =>
                exportMonthlyExcel(row.bulan).catch(error =>
                  Alert.alert('Export gagal', String(error)),
                )
              }
            />
            <Button
              text="Hapus"
              onPress={() =>
                Alert.alert('Hapus rekap?', row.bulan, [
                  { text: 'Batal' },
                  {
                    text: 'Hapus',
                    style: 'destructive',
                    onPress: async () => {
                      await deleteMonthlySummary(row.bulan);
                      await reload();
                    },
                  },
                ])
              }
            />
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

/** Layar pengaturan toko, Excel, backup/restore, dan PIN. */
