/**
 * File: src/security.ts
 * Tanggung jawab: penyimpanan PIN aplikasi pada secure storage perangkat.
 * Dibuat/diubah: 27 September 2026.
 */
import * as Keychain from 'react-native-keychain';

const SERVICE = 'kasir-offline-pin';

/** Menyimpan PIN pada Keychain/Keystore, bukan AsyncStorage biasa. */
export async function savePin(pin: string): Promise<void> {
  if (!/^\d{4,8}$/.test(pin)) throw new Error('PIN harus 4 sampai 8 digit');
  await Keychain.setGenericPassword('kasir', pin, { service: SERVICE });
}
/** Mengecek PIN terhadap nilai yang tersimpan aman. */
export async function verifyPin(pin: string): Promise<boolean> {
  const value = await Keychain.getGenericPassword({ service: SERVICE });
  return !!value && value.password === pin;
}
/** Menghapus PIN dan menonaktifkan kunci. */
export async function clearPin(): Promise<void> {
  await Keychain.resetGenericPassword({ service: SERVICE });
}
/** Menentukan apakah PIN telah diaktifkan. */
export async function hasPin(): Promise<boolean> {
  return !!(await Keychain.getGenericPassword({ service: SERVICE }));
}
