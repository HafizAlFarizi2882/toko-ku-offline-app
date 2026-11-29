import React, { useEffect, useState } from 'react';
import { Alert, Linking, ScrollView, Text, TextInput, View } from 'react-native';
import {
  getStoreSettings,
  saveStoreSettings,
  StoreSettings,
} from '../database';
import { clearPin, hasPin, savePin, verifyPin } from '../security';
import { muted, Button, styles } from '../components/common';

const emptyStore: StoreSettings = {
  nama_toko: '',
  alamat: '',
  telepon: '',
  footer_struk: 'Terima kasih',
  ukuran_kertas: '58',
};

export function Settings(): React.JSX.Element {
  const [store, setStore] = useState<StoreSettings>(emptyStore);
  const [locked, setLocked] = useState(false);
  useEffect(() => {
    getStoreSettings().then(setStore);
    hasPin().then(setLocked);
  }, []);
  const set = (key: keyof StoreSettings, value: string) =>
    setStore(current => ({ ...current, [key]: value }));
  const pin = () =>
    locked
      ? Alert.prompt('PIN lama', 'Masukkan PIN', async value => {
          if (await verifyPin(value || '')) {
            await clearPin();
            setLocked(false);
            Alert.alert('PIN dinonaktifkan');
          } else Alert.alert('PIN salah');
        })
      : Alert.prompt('PIN baru', '4-8 digit', async value => {
          try {
            await savePin(value || '');
            setLocked(true);
            Alert.alert('PIN aktif');
          } catch (error) {
            Alert.alert('PIN tidak valid', String(error));
          }
        });
  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Text style={styles.title}>Pengaturan</Text>
      <View style={styles.card}>
        {(
          [
            'nama_toko',
            'alamat',
            'telepon',
            'footer_struk',
          ] as (keyof StoreSettings)[]
        ).map(key => (
          <TextInput
            key={key}
            value={store[key]}
            onChangeText={value => set(key, value)}
            placeholder={key.replace('_', ' ')}
            placeholderTextColor={muted}
            style={styles.input}
          />
        ))}
        <Text style={styles.muted}>Ukuran kertas struk</Text>
        <View style={styles.inline}>
          <Button
            text="58 mm"
            active={store.ukuran_kertas === '58'}
            onPress={() => set('ukuran_kertas', '58')}
          />
          <Button
            text="80 mm"
            active={store.ukuran_kertas === '80'}
            onPress={() => set('ukuran_kertas', '80')}
          />
        </View>
        <Button
          text="Simpan pengaturan struk"
          onPress={() =>
            saveStoreSettings(store).then(() => Alert.alert('Tersimpan'))
          }
        />
        <Button
          text="Cari perangkat printer"
          onPress={() =>
            Linking.sendIntent('android.settings.BLUETOOTH_SETTINGS').catch(
              error => Alert.alert('Bluetooth gagal dibuka', String(error)),
            )
          }
        />
        <Button
          text={locked ? 'Nonaktifkan PIN' : 'Aktifkan PIN'}
          onPress={pin}
        />
      </View>
      <Text style={styles.muted}>
        PIN disimpan melalui Keychain/Keystore perangkat.
      </Text>
    </ScrollView>
  );
}
