import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import RNFS from 'react-native-fs';
import {
  createProduct,
  deleteProduct,
  listProducts,
  Product,
  restockProduct,
  updateProduct,
} from '../database';
import {
  cleanBarcode,
  money,
  muted,
  Button,
  Row,
  styles,
} from '../components/common';

export function Stock({ refresh }: { refresh: () => void }): React.JSX.Element {
  const [items, setItems] = useState<Product[]>([]);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    nama: '',
    barcode: '',
    pcs: '',
    pack: '',
    modal: '',
    isi: '',
    stok: '',
    minimum: '',
    fotoPath: '',
  });
  const load = useCallback(async () => {
    try {
      setItems(await listProducts(query));
    } catch (error) {
      Alert.alert('Gagal memuat', String(error));
    }
  }, [query]);
  useEffect(() => {
    load();
  }, [load]);
  const set = (key: keyof typeof form, value: string) =>
    setForm(current => ({ ...current, [key]: value }));
  const pickPhoto = async () => {
    const result = await launchImageLibrary({
      mediaType: 'photo',
      selectionLimit: 1,
      maxWidth: 160,
      maxHeight: 160,
      quality: 0.8,
      includeBase64: true,
    });
    const base64 = result.assets?.[0]?.base64;
    if (!base64) return;
    const path = `${RNFS.DocumentDirectoryPath}/product-${Date.now()}.jpg`;
    await RNFS.writeFile(path, base64, 'base64');
    set('fotoPath', `file://${path}`);
  };
  const add = async () => {
    if (
      !form.nama ||
      !form.barcode ||
      Number(form.pcs) <= 0 ||
      Number(form.pack) <= 0 ||
      Number(form.modal) <= 0 ||
      Number(form.isi) <= 0
    ) {
      Alert.alert('Data tidak valid');
      return;
    }
    try {
      await createProduct({
        nama: form.nama,
        barcode: form.barcode,
        harga_pcs: +form.pcs,
        harga_pack: +form.pack,
        harga_modal_pcs: +form.modal,
        pcs_per_pack: +form.isi,
        stok_pcs: +form.stok,
        stok_minimum: +form.minimum,
        kategori: '',
        foto_path: form.fotoPath || null,
      });
      setOpen(false);
      setForm({
        nama: '',
        barcode: '',
        pcs: '',
        pack: '',
        modal: '',
        isi: '',
        stok: '',
        minimum: '',
        fotoPath: '',
      });
      await load();
      refresh();
    } catch (error) {
      Alert.alert(
        'Gagal menyimpan',
        String(error).includes('UNIQUE')
          ? 'Barcode sudah digunakan'
          : String(error),
      );
    }
  };
  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Row
        title="Stok Barang"
        action={
          <Button
            text={open ? 'Tutup' : '+ Barang'}
            onPress={() => setOpen(value => !value)}
          />
        }
      />
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Cari nama atau barcode"
        placeholderTextColor={muted}
        style={styles.input}
      />
      {open && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Tambah Barang</Text>
          {(
            [
              ['nama', 'Nama barang'],
              ['barcode', 'Barcode'],
              ['pcs', 'Harga pcs'],
              ['pack', 'Harga pack'],
              ['modal', 'Harga modal / pcs'],
              ['isi', 'Pcs per pack'],
              ['stok', 'Stok awal pcs'],
              ['minimum', 'Stok minimum'],
            ] as const
          ).map(([key, placeholder]) => (
            <TextInput
              key={key}
              value={form[key]}
              onChangeText={value =>
                set(key, key === 'barcode' ? cleanBarcode(value) : value)
              }
              onSubmitEditing={
                key === 'barcode'
                  ? () => set('barcode', cleanBarcode(form.barcode))
                  : undefined
              }
              autoCapitalize={key === 'barcode' ? 'none' : 'sentences'}
              autoCorrect={key !== 'barcode'}
              placeholder={placeholder}
              placeholderTextColor={muted}
              keyboardType={
                key === 'nama' || key === 'barcode' ? 'default' : 'numeric'
              }
              style={styles.input}
            />
          ))}
          <Button
            text={form.fotoPath ? 'Ganti foto produk' : 'Pilih foto produk'}
            onPress={() => {
              pickPhoto().catch(error =>
                Alert.alert('Gagal memilih foto', String(error)),
              );
            }}
          />
          {form.fotoPath ? (
            <Image source={{ uri: form.fotoPath }} style={styles.productThumb} />
          ) : null}
          <Button text="Simpan" onPress={add} />
        </View>
      )}
      <Text style={styles.muted}>{items.length} barang aktif</Text>
      {items.map(product => (
        <ProductRow
          key={product.id}
          product={product}
          load={load}
          refresh={refresh}
        />
      ))}
    </ScrollView>
  );
}

/** Menampilkan satu produk beserta restock, edit, dan soft-delete. */
function ProductRow({
  product,
  load,
  refresh,
}: {
  product: Product;
  load: () => Promise<void>;
  refresh: () => void;
}): React.JSX.Element {
  const [mode, setMode] = useState<'edit' | 'stock' | null>(null);
  const [form, setForm] = useState({
    nama: product.nama,
    barcode: product.barcode,
    hargaPcs: String(product.harga_pcs),
    hargaPack: String(product.harga_pack),
    hargaModal: String(product.harga_modal_pcs),
    pcsPerPack: String(product.pcs_per_pack),
    stokMinimum: String(product.stok_minimum),
    jumlahStok: '',
  });
  const updateForm = (key: keyof typeof form, value: string) =>
    setForm(current => ({ ...current, [key]: value }));
  const saveEdit = async () => {
    try {
      await updateProduct(product.id, {
        nama: form.nama,
        barcode: form.barcode,
        harga_pcs: +form.hargaPcs,
        harga_pack: +form.hargaPack,
        harga_modal_pcs: +form.hargaModal,
        pcs_per_pack: +form.pcsPerPack,
        stok_minimum: +form.stokMinimum,
        kategori: product.kategori,
      });
      setMode(null);
      await load();
      refresh();
    } catch (error) {
      Alert.alert('Gagal edit', String(error));
    }
  };
  const saveStock = async () => {
    try {
      await restockProduct(
        product.id,
        +form.jumlahStok,
        'pcs',
        product.pcs_per_pack,
      );
      setForm(current => ({ ...current, jumlahStok: '' }));
      setMode(null);
      await load();
      refresh();
    } catch (error) {
      Alert.alert('Gagal menambah stok', String(error));
    }
  };
  const remove = () =>
    Alert.alert('Nonaktifkan produk?', product.nama, [
      { text: 'Batal' },
      {
        text: 'Lanjut',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteProduct(product.id);
            await load();
            refresh();
          } catch (error) {
            Alert.alert('Gagal', String(error));
          }
        },
      },
    ]);
  return (
    <View style={styles.card}>
      <View style={styles.productHeader}>
        {product.foto_path ? (
          <Image
            source={{ uri: product.foto_path }}
            style={styles.productThumb}
          />
        ) : null}
        <View style={styles.productHeaderBody}>
          <Row
            title={product.nama}
            action={
              <Text
                style={[
                  styles.stock,
                  product.stok_pcs < product.stok_minimum && styles.red,
                ]}
              >
                {product.stok_pcs} pcs
              </Text>
            }
          />
        </View>
      </View>
      <Text style={styles.muted}>
        {product.barcode} - {money(product.harga_pcs)}
      </Text>
      <View style={styles.inline}>
        <Button text="+ stok" onPress={() => setMode('stock')} />
        <Button text="Edit" onPress={() => setMode('edit')} />
        <Button text="Nonaktifkan" onPress={remove} />
      </View>
      <Modal
        visible={mode !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setMode(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.cardTitle}>
              {mode === 'stock' ? 'Tambah stok' : 'Edit produk'}
            </Text>
            {mode === 'stock' ? (
              <TextInput
                autoFocus
                value={form.jumlahStok}
                onChangeText={value => updateForm('jumlahStok', value)}
                placeholder="Jumlah stok (pcs)"
                placeholderTextColor={muted}
                keyboardType="numeric"
                style={styles.input}
              />
            ) : (
              (
                [
                  ['nama', 'Nama barang'],
                  ['barcode', 'Barcode'],
                  ['hargaPcs', 'Harga pcs'],
                  ['hargaPack', 'Harga pack'],
                  ['hargaModal', 'Harga modal / pcs'],
                  ['pcsPerPack', 'Pcs per pack'],
                  ['stokMinimum', 'Stok minimum'],
                ] as const
              ).map(([key, placeholder]) => (
                <TextInput
                  key={key}
                  value={form[key]}
                  onChangeText={value =>
                    updateForm(
                      key,
                      key === 'barcode' ? cleanBarcode(value) : value,
                    )
                  }
                  onSubmitEditing={
                    key === 'barcode'
                      ? () => updateForm('barcode', cleanBarcode(form.barcode))
                      : undefined
                  }
                  autoCapitalize={key === 'barcode' ? 'none' : 'sentences'}
                  autoCorrect={key !== 'barcode'}
                  placeholder={placeholder}
                  placeholderTextColor={muted}
                  keyboardType={
                    key === 'nama' || key === 'barcode' ? 'default' : 'numeric'
                  }
                  style={styles.input}
                />
              ))
            )}
            <View style={styles.inline}>
              <Button text="Batal" onPress={() => setMode(null)} />
              <Button
                text="Simpan"
                onPress={mode === 'stock' ? saveStock : saveEdit}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

/** Layar transaksi dengan scanner HID/manual, keranjang, diskon, dan pembayaran. */
