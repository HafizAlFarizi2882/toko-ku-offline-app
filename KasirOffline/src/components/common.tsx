import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export const blue = '#1261a0';
export const dark = '#12324a';
export const muted = '#6d7d8b';
export const line = '#dce5ee';
export const money = (value: number) =>
  `Rp ${Number(value || 0).toLocaleString('id-ID')}`;
export const cleanBarcode = (value: string) => value.replace(/\s/g, '');

export function Row({
  title,
  action,
}: {
  title: string;
  action?: React.ReactNode;
}): React.JSX.Element {
  return (
    <View style={styles.row}>
      <Text style={styles.title}>{title}</Text>
      {action}
    </View>
  );
}
export function Button({
  text,
  onPress,
  active = false,
}: {
  text: string;
  onPress: () => void;
  active?: boolean;
}): React.JSX.Element {
  return (
    <Pressable
      style={[styles.button, active && styles.buttonActive]}
      onPress={onPress}
    >
      <Text style={styles.buttonText}>{text}</Text>
    </Pressable>
  );
}

export const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f4f7fb' },
  locked: {
    flex: 1,
    backgroundColor: '#f4f7fb',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  lockIcon: { fontSize: 36, color: blue, marginBottom: 12 },
  header: { backgroundColor: blue, padding: 20 },
  headerTitle: {
    color: '#fff',
    fontFamily: 'Poppins',
    fontWeight: '600',
    fontSize: 24,
  },
  headerSub: { color: '#d9efff', fontFamily: 'Poppins' },
  body: { flex: 1 },
  screen: { padding: 16, paddingBottom: 28 },
  dashboardGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metricCard: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: line,
    borderRadius: 11,
    padding: 13,
    width: '48%',
  },
  metric: {
    fontSize: 21,
    fontFamily: 'Poppins',
    fontWeight: '600',
    color: blue,
    marginTop: 4,
  },
  statusOk: {
    color: '#1c8c5e',
    fontFamily: 'Poppins',
    fontWeight: '600',
    marginVertical: 4,
  },
  statusBad: {
    color: '#c0392b',
    fontFamily: 'Poppins',
    fontWeight: '600',
    marginVertical: 4,
  },
  statusRow: { flexDirection: 'row', alignItems: 'center' },
  statusDot: { width: 9, height: 9, borderRadius: 5, marginRight: 8 },
  statusDotOk: { backgroundColor: '#1c8c5e' },
  statusDotBad: { backgroundColor: '#c0392b' },
  title: {
    fontSize: 20,
    fontFamily: 'Poppins',
    fontWeight: '600',
    color: dark,
  },
  cardTitle: {
    fontSize: 17,
    fontFamily: 'Poppins',
    fontWeight: '600',
    color: dark,
    marginBottom: 10,
  },
  muted: { color: muted, fontFamily: 'Poppins', marginVertical: 3 },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: line,
    borderRadius: 9,
    padding: 11,
    color: dark,
    fontFamily: 'Poppins',
    marginVertical: 5,
  },
  transactionInput: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: blue,
    borderRadius: 10,
    padding: 16,
    color: dark,
    fontFamily: 'Poppins',
    fontSize: 18,
    marginVertical: 8,
  },
  restoreInput: { height: 90 },
  smallInput: {
    borderWidth: 1,
    borderColor: line,
    borderRadius: 8,
    padding: 7,
    flex: 1,
    color: dark,
  },
  cartLine: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
    marginTop: 4,
  },
  unitLabel: {
    width: 42,
    color: dark,
    fontFamily: 'Poppins',
    fontWeight: '600',
  },
  quantityInput: {
    width: 58,
    borderWidth: 1,
    borderColor: line,
    borderRadius: 8,
    padding: 9,
    textAlign: 'center',
    color: dark,
    fontFamily: 'Poppins',
  },
  discountInput: {
    width: 75,
    borderWidth: 1,
    borderColor: line,
    borderRadius: 8,
    padding: 9,
    color: dark,
    fontFamily: 'Poppins',
  },
  lineTotal: {
    flex: 1,
    minWidth: 70,
    flexShrink: 1,
    textAlign: 'right',
    color: dark,
    fontFamily: 'Poppins',
    fontSize: 11,
  },
  card: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: line,
    borderRadius: 11,
    padding: 13,
    marginVertical: 6,
  },
  productHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  productHeaderBody: { flex: 1 },
  productThumb: {
    width: 52,
    height: 52,
    borderRadius: 8,
    backgroundColor: '#eef3f7',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 3,
  },
  button: {
    backgroundColor: blue,
    borderRadius: 8,
    padding: 10,
    marginVertical: 5,
    alignSelf: 'flex-start',
  },
  buttonActive: { backgroundColor: '#1c8c5e' },
  buttonText: { color: '#fff', fontFamily: 'Poppins', fontWeight: '600' },
  product: { color: dark, fontFamily: 'Poppins', fontWeight: '600' },
  stock: { color: '#1c8c5e', fontFamily: 'Poppins', fontWeight: '600' },
  red: { color: '#c0392b', fontFamily: 'Poppins' },
  total: {
    fontSize: 22,
    fontFamily: 'Poppins',
    fontWeight: '600',
    color: dark,
    marginVertical: 14,
  },
  inline: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  result: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: line,
    padding: 12,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.45)',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
  },
  nav: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: line,
  },
  navItem: { flex: 1, alignItems: 'center', paddingVertical: 8 },
  navIcon: { fontSize: 12, color: muted },
  navText: { fontSize: 11, color: muted, fontFamily: 'Poppins' },
  active: { color: blue, fontWeight: '800' },
});
