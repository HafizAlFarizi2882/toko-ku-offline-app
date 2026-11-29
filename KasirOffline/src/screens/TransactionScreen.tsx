import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  CartItem,
  completeSale,
  getStoreSettings,
  listProducts,
  Product,
} from '../database';
import { buildReceipt } from '../receipt';
import { printReceipt } from '../printer';
import {
  cleanBarcode,
  money,
  muted,
  Button,
  Row,
  styles,
} from '../components/common';

export function Transaction({
  refresh,
}: {
  refresh: () => void;
}): React.JSX.Element {
  const [products, setProducts] = useState<Product[]>([]);
  const [query, setQuery] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [method, setMethod] = useState<'tunai' | 'non-tunai'>('tunai');
  const [saving, setSaving] = useState(false);
  const scanTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    listProducts(query)
      .then(setProducts)
      .catch(() => {});
  }, [query]);
  useEffect(
    () => () => {
      if (scanTimer.current) clearTimeout(scanTimer.current);
    },
    [],
  );
  const add = (product: Product) =>
    setCart(current => {
      const existing = current.find(
        item => item.product.id === product.id && item.satuan === 'pcs',
      );
      return existing
        ? current.map(item =>
            item === existing ? { ...item, qty: item.qty + 1 } : item,
          )
        : [...current, { product, qty: 1, satuan: 'pcs', diskon: 0 }];
    });
  const cartProducts = Array.from(
    new Map(cart.map(item => [item.product.id, item.product])).values(),
  );
  const quantity = (productId: number, satuan: CartItem['satuan']) =>
    cart.find(item => item.product.id === productId && item.satuan === satuan)
      ?.qty || 0;
  const setQuantity = (
    product: Product,
    satuan: CartItem['satuan'],
    value: string,
  ) => {
    const next = Math.max(
      0,
      Number.parseInt(value.replace(/\D/g, ''), 10) || 0,
    );
    setCart(current => {
      const found = current.some(
        item => item.product.id === product.id && item.satuan === satuan,
      );
      if (!next)
        return current.filter(
          item => !(item.product.id === product.id && item.satuan === satuan),
        );
      if (found)
        return current.map(item =>
          item.product.id === product.id && item.satuan === satuan
            ? { ...item, qty: next }
            : item,
        );
      return [...current, { product, qty: next, satuan, diskon: 0 }];
    });
  };
  const adjustQuantity = (
    product: Product,
    satuan: CartItem['satuan'],
    delta: number,
  ) =>
    setQuantity(product, satuan, String(quantity(product.id, satuan) + delta));
  const setDiscount = (
    productId: number,
    satuan: CartItem['satuan'],
    value: string,
  ) => {
    const diskon = Math.max(
      0,
      Number.parseInt(value.replace(/\D/g, ''), 10) || 0,
    );
    setCart(current =>
      current.map(item =>
        item.product.id === productId && item.satuan === satuan
          ? { ...item, diskon }
          : item,
      ),
    );
  };
  const total = cart.reduce(
    (sum, item) =>
      sum +
      (item.satuan === 'pack'
        ? item.product.harga_pack
        : item.product.harga_pcs) *
        item.qty -
      item.diskon,
    0,
  );
  const scanBarcode = async (value = query) => {
    const barcode = cleanBarcode(value);
    if (!barcode) return;
    try {
      const matches = await listProducts(barcode);
      const product = matches.find(
        item => cleanBarcode(item.barcode) === barcode,
      );
      if (!product) return;
      add(product);
      setQuery('');
    } catch (error) {
      Alert.alert('Gagal membaca barcode', String(error));
    }
  };
  const finish = async (shouldPrint: boolean) => {
    if (saving || !cart.length) return;
    setSaving(true);
    try {
      await completeSale(cart, method);
      const store = await getStoreSettings();
      const receipt = buildReceipt(store, cart, total);
      setCart([]);
      refresh();
      if (!shouldPrint) {
        Alert.alert('Transaksi tersimpan', 'Transaksi masuk ke rekap.');
        return;
      }
      try {
        await printReceipt(receipt);
        Alert.alert('Transaksi selesai', 'Tersimpan dan tercetak ke EPPOS.');
      } catch (printError) {
        Alert.alert(
          'Transaksi tersimpan, cetak gagal',
          `${String(
            printError,
          )}\n\nTransaksi tetap masuk rekap. Pasangkan EPPOS EP807 V2 untuk mencetak.`,
        );
      }
    } catch (error) {
      Alert.alert('Transaksi gagal', String(error));
    } finally {
      setSaving(false);
    }
  };
  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Row
        title="Transaksi"
        action={<Text style={styles.muted}>{cartProducts.length} barang</Text>}
      />
      <TextInput
        value={query}
        onChangeText={value => {
          setQuery(value);
          if (scanTimer.current) clearTimeout(scanTimer.current);
          if (!cleanBarcode(value)) return;
          scanTimer.current = setTimeout(() => {
            scanBarcode(value);
          }, 250);
        }}
        onSubmitEditing={() => {
          scanBarcode();
        }}
        placeholder="Scan barcode iWare atau cari barang"
        placeholderTextColor={muted}
        style={styles.transactionInput}
      />
      {query &&
        products.slice(0, 5).map(product => (
          <Pressable
            key={product.id}
            style={styles.result}
            onPress={() => {
              add(product);
              setQuery('');
            }}
          >
            <Text style={styles.product}>{product.nama}</Text>
            <Text style={styles.muted}>
              {money(product.harga_pcs)} - stok {product.stok_pcs}
            </Text>
          </Pressable>
        ))}
      {cartProducts.map(product => (
        <View style={styles.card} key={product.id}>
          <View style={styles.productHeader}>
            {product.foto_path ? (
              <Image
                source={{ uri: product.foto_path }}
                style={styles.productThumb}
              />
            ) : null}
            <View style={styles.productHeaderBody}>
              <Row title={product.nama} />
            </View>
          </View>
          {(['pack', 'pcs'] as const).map(satuan => {
            const item = cart.find(
              value =>
                value.product.id === product.id && value.satuan === satuan,
            );
            const qty = item?.qty || 0;
            const unitPrice =
              satuan === 'pack' ? product.harga_pack : product.harga_pcs;
            return (
              <View key={satuan} style={styles.cartLine}>
                <Text style={styles.unitLabel}>{satuan}</Text>
                <Button
                  text="-"
                  onPress={() => adjustQuantity(product, satuan, -1)}
                />
                <TextInput
                  value={String(qty)}
                  selectTextOnFocus
                  keyboardType="number-pad"
                  onChangeText={value => setQuantity(product, satuan, value)}
                  style={styles.quantityInput}
                />
                <Button
                  text="+"
                  onPress={() => adjustQuantity(product, satuan, 1)}
                />
                <TextInput
                  value={item?.diskon ? String(item.diskon) : ''}
                  placeholder="Diskon"
                  keyboardType="number-pad"
                  placeholderTextColor={muted}
                  onChangeText={value => setDiscount(product.id, satuan, value)}
                  style={styles.discountInput}
                />
                <Text
                  style={styles.lineTotal}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                >
                  {money(unitPrice * qty - (item?.diskon || 0))}
                </Text>
              </View>
            );
          })}
        </View>
      ))}
      <Text style={styles.total}>Total: {money(total)}</Text>
      <View style={styles.inline}>
        <Button
          text="Tunai"
          active={method === 'tunai'}
          onPress={() => setMethod('tunai')}
        />
        <Button
          text="Non-tunai"
          active={method === 'non-tunai'}
          onPress={() => setMethod('non-tunai')}
        />
      </View>
      <View style={styles.inline}>
        <Button
          text={saving ? 'Menyimpan...' : 'Simpan ke Rekap'}
          onPress={() => {
            finish(false);
          }}
        />
        <Button
          text="Simpan & Cetak"
          onPress={() => {
            finish(true);
          }}
        />
      </View>
    </ScrollView>
  );
}

/** Layar rekap harian dan bulanan. */
