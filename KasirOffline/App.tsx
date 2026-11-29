/** Navigasi utama aplikasi Toko-ku. */
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StatusBar, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { SvgProps } from 'react-native-svg';
import DashboardIcon from './assets/icons/menu/dashboard.svg';
import StockIcon from './assets/icons/menu/stok.svg';
import TransactionIcon from './assets/icons/menu/transaksi.svg';
import SummaryIcon from './assets/icons/menu/rekap.svg';
import SettingsIcon from './assets/icons/menu/pengaturan.svg';
import TokoLogo from './assets/logo/Toko.svg';
import { hasPin, verifyPin } from './src/security';
import {
  Dashboard,
  Settings,
  Stock,
  Summary,
  Transaction,
  styles,
} from './src/screens';

type Tab = 'dashboard' | 'stok' | 'transaksi' | 'rekap' | 'pengaturan';
const menuIcons: Record<Tab, React.ComponentType<SvgProps>> = {
  dashboard: DashboardIcon,
  stok: StockIcon,
  transaksi: TransactionIcon,
  rekap: SummaryIcon,
  pengaturan: SettingsIcon,
};

export default function App(): React.JSX.Element {
  const [tab, setTab] = useState<Tab>('dashboard');
  const [reload, setReload] = useState(0);
  const [unlocked, setUnlocked] = useState(false);
  const refresh = () => setReload(value => value + 1);

  useEffect(() => {
    hasPin().then(active => {
      if (!active) {
        setUnlocked(true);
        return;
      }
      Alert.prompt('Aplikasi terkunci', 'Masukkan PIN', async value => {
        if (await verifyPin(value || '')) setUnlocked(true);
        else Alert.alert('PIN salah');
      });
    });
  }, []);

  if (!unlocked)
    return (
      <SafeAreaView style={styles.locked}>
        <Text style={styles.lockIcon}>LOCK</Text>
        <Text style={styles.title}>Toko-ku terkunci</Text>
        <Text style={styles.muted}>Masukkan PIN untuk melanjutkan.</Text>
      </SafeAreaView>
    );
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <TokoLogo width={180} height={60} />
        <Text style={styles.headerSub}>Teman pintar untuk usaha Anda.</Text>
      </View>
      <View style={styles.body}>
        {tab === 'dashboard' ? (
          <Dashboard key={reload} />
        ) : tab === 'stok' ? (
          <Stock refresh={refresh} />
        ) : tab === 'transaksi' ? (
          <Transaction refresh={refresh} />
        ) : tab === 'rekap' ? (
          <Summary key={reload} />
        ) : (
          <Settings />
        )}
      </View>
      <View style={styles.nav}>
        {(
          ['dashboard', 'stok', 'transaksi', 'rekap', 'pengaturan'] as Tab[]
        ).map(item => (
          <Pressable
            key={item}
            style={styles.navItem}
            onPress={() => setTab(item)}
          >
            {React.createElement(menuIcons[item], { width: 24, height: 24 })}
            <Text style={[styles.navText, tab === item && styles.active]}>
              {item[0].toUpperCase() + item.slice(1)}
            </Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}
