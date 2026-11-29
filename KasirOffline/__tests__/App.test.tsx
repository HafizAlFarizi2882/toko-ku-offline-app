/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
jest.mock('@op-engineering/op-sqlite', () => ({
  open: jest.fn(() => ({
    executeBatch: jest.fn().mockResolvedValue(undefined),
    execute: jest.fn().mockResolvedValue({ rows: [] }),
    transaction: jest.fn(),
  })),
}));
jest.mock('react-native-keychain', () => ({
  getGenericPassword: jest.fn().mockResolvedValue(false),
  setGenericPassword: jest.fn(),
  resetGenericPassword: jest.fn(),
}));
jest.mock('react-native-fs', () => ({
  CachesDirectoryPath: '/tmp',
  writeFile: jest.fn(),
}));
jest.mock('react-native-share', () => ({ open: jest.fn() }));
jest.mock('../assets/icons/menu/dashboard.svg', () => 'DashboardIcon');
jest.mock('../assets/icons/menu/stok.svg', () => 'StockIcon');
jest.mock('../assets/icons/menu/transaksi.svg', () => 'TransactionIcon');
jest.mock('../assets/icons/menu/rekap.svg', () => 'SummaryIcon');
jest.mock('../assets/icons/menu/pengaturan.svg', () => 'SettingsIcon');
jest.mock('../assets/logo/Toko.svg', () => 'TokoLogo');
import App from '../App';

test('renders correctly', async () => {
  await ReactTestRenderer.act(() => {
    ReactTestRenderer.create(<App />);
  });
});
