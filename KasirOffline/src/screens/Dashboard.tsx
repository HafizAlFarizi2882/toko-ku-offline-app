import React, { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import {
  listProductSalesSummary,
  listProducts,
  listSummary,
  Product,
} from '../database';
import { getPrinterStatus } from '../printer';
import { money, Row, styles } from '../components/common';

export function Dashboard(): React.JSX.Element {
  const [summary, setSummary] = useState<any>({});
  const [lowStock, setLowStock] = useState<Product[]>([]);
  const [topProducts, setTopProducts] = useState<any[]>([]);
  const [printer, setPrinter] = useState<{
    available: boolean;
    pairedName?: string | null;
  }>({
    available: false,
  });
  useEffect(() => {
    Promise.all([
      listSummary(),
      listProducts(),
      listProductSalesSummary(),
      getPrinterStatus(),
    ]).then(([days, products, top, printerStatus]) => {
      setSummary(days[0] || {});
      setLowStock(
        products.filter(item => item.stok_pcs <= item.stok_minimum).slice(0, 5),
      );
      setTopProducts(top.slice(0, 5));
      setPrinter(printerStatus);
    });
  }, []);
  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Text style={styles.title}>Dashboard</Text>
      <View style={styles.dashboardGrid}>
        <View style={styles.metricCard}>
          <Text style={styles.muted}>Penjualan hari ini</Text>
          <Text style={styles.metric}>{money(summary.total_penjualan)}</Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.muted}>Untung hari ini</Text>
          <Text style={styles.metric}>{money(summary.total_untung)}</Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.muted}>Transaksi</Text>
          <Text style={styles.metric}>{summary.jumlah_transaksi || 0}</Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.muted}>Stok menipis</Text>
          <Text style={styles.metric}>{lowStock.length}</Text>
        </View>
      </View>
      <Text style={styles.cardTitle}>Status perangkat</Text>
      <View style={styles.card}>
        <View style={styles.statusRow}>
          <View style={[styles.statusDot, styles.statusDotOk]} />
          <Text style={styles.statusOk}>Scanner siap disambungkan</Text>
        </View>
        <View style={styles.statusRow}>
          <View
            style={[
              styles.statusDot,
              printer.available ? styles.statusDotOk : styles.statusDotBad,
            ]}
          />
          <Text style={printer.available ? styles.statusOk : styles.statusBad}>
            {printer.available
              ? `Printer Bluetooth: ${printer.pairedName}`
              : 'Printer Bluetooth belum tersambung'}
          </Text>
        </View>
      </View>
      <Text style={styles.cardTitle}>Stok menipis</Text>
      {lowStock.length ? (
        lowStock.map(item => (
          <View style={styles.card} key={item.id}>
            <Row
              title={item.nama}
              action={<Text style={styles.red}>{item.stok_pcs} pcs</Text>}
            />
          </View>
        ))
      ) : (
        <Text style={styles.muted}>Tidak ada stok menipis.</Text>
      )}
      <Text style={styles.cardTitle}>Produk terlaris bulan ini</Text>
      {topProducts.map(item => (
        <View style={styles.card} key={item.barcode}>
          <Row
            title={item.nama}
            action={<Text style={styles.product}>{item.total_pcs} pcs</Text>}
          />
        </View>
      ))}
    </ScrollView>
  );
}

/** Layar master barang dan stok. */
