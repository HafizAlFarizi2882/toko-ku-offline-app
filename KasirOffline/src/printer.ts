import { NativeModules, PermissionsAndroid, Platform } from 'react-native';

type EpposPrinterModule = {
  print: (text: string) => Promise<void>;
  status: () => Promise<{ available: boolean; pairedName?: string | null }>;
};

export type PrinterStatus = {
  available: boolean;
  pairedName?: string | null;
};

export async function getPrinterStatus(): Promise<PrinterStatus> {
  const printer = NativeModules.EpposPrinter as EpposPrinterModule | undefined;
  if (!printer) return { available: false };
  try {
    return await printer.status();
  } catch {
    return { available: false };
  }
}

/** Mengirim struk ke EPPOS Bluetooth yang sudah dipasangkan di Android. */
export async function printReceipt(text: string): Promise<void> {
  if (Platform.OS === 'android' && Platform.Version >= 31) {
    const permission = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
    );
    if (permission !== PermissionsAndroid.RESULTS.GRANTED)
      throw new Error('Izin Bluetooth ditolak');
  }
  const printer = NativeModules.EpposPrinter as EpposPrinterModule | undefined;
  if (!printer) throw new Error('Modul printer Bluetooth tidak tersedia');
  await printer.print(text);
}
