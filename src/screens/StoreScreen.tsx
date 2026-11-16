import React, { useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { ProfileFrame } from '../components/ProfileFrame';
import { Screen } from '../components/Screen';
import { colors, spacing } from '../constants/theme';
import { useAuth } from '../contexts/AuthContext';
import { PixCharge, pixPaymentService } from '../services/payments/paymentService';
import { inventoryService } from '../services/store/inventoryService';
import { formatPrice, rarityLabels, storeProducts } from '../services/store/storeService';

export function StoreScreen() {
  const { profile } = useAuth();
  const [, setRefresh] = useState(0);
  const [showHistory, setShowHistory] = useState(false);
  const [pixCharge, setPixCharge] = useState<PixCharge | null>(null);
  const owned = profile ? inventoryService.getOwned(profile.id) : [];
  const history = profile ? inventoryService.getPurchases(profile.id) : [];
  const buy = async (product: typeof storeProducts[number]) => {
    if (!profile) return;
    if (owned.includes(product.id)) return Alert.alert('Item já adquirido', 'Este item permanente já está no seu inventário.');
    if (history.some(purchase => purchase.productId === product.id && purchase.status === 'pending')) return Alert.alert('Compra pendente', 'Já existe uma cobrança aguardando confirmação para este item.');
    const charge = await pixPaymentService.createPixCharge(profile.id, product);
    inventoryService.recordPending(profile.id, charge.purchase);
    setRefresh(value => value + 1);
    setPixCharge(charge);
  };
  const confirmDemoPayment = () => {
    if (!profile || !pixCharge) return;
    inventoryService.markPaid(profile.id, pixCharge.purchase.id);
    setPixCharge(null);
    setRefresh(value => value + 1);
    Alert.alert('Moldura liberada', 'A moldura foi adicionada ao seu inventário. Abra Perfil > Inventário para equipá-la.');
  };
  const copyPixCode = async () => {
    if (!pixCharge?.copyPaste) return;
    await Clipboard.setStringAsync(pixCharge.copyPaste, { android: { isSensitive: true } });
    Alert.alert('Código Pix copiado', 'Cole o código no aplicativo do seu banco.');
  };
  return <Screen>
    <Text style={styles.title}>GamerVault Store</Text>
    <Text style={styles.subtitle}>Molduras para personalizar seu perfil</Text>
    <View style={styles.switcher}><Pressable onPress={() => setShowHistory(false)} style={[styles.switchButton, !showHistory && styles.switchActive]}><Text style={styles.switchText}>Loja</Text></Pressable><Pressable onPress={() => setShowHistory(true)} style={[styles.switchButton, showHistory && styles.switchActive]}><Text style={styles.switchText}>Histórico ({history.length})</Text></Pressable></View>
    {showHistory ? <View>{history.length ? history.map(purchase => <View key={purchase.id} style={styles.historyRow}><Text style={styles.name}>{purchase.productName}</Text><Text style={styles.meta}>{formatPrice(purchase.amountCents)} · {purchase.status === 'pending' ? 'Aguardando confirmação Pix' : purchase.status === 'paid' ? 'Pago' : purchase.status}</Text><Text style={styles.historyId}>{purchase.id}</Text></View>) : <Text style={styles.noticeText}>Nenhuma compra registrada.</Text>}</View> : <View><View style={styles.notice}><Text style={styles.noticeTitle}>Pagamento Pix</Text><Text style={styles.noticeText}>Use o código Pix gerado para pagar. Depois, confirme no botão da janela para liberar a moldura neste modo de demonstração.</Text></View><View style={styles.grid}>{storeProducts.map(product => <View key={product.id} style={styles.card}><ProfileFrame product={product} size={110} /><Text style={styles.name}>{product.name}</Text><Text style={styles.meta}>{rarityLabels[product.rarity]} · {formatPrice(product.priceCents)}</Text><Text style={styles.description}>{product.description}</Text><Pressable onPress={() => void buy(product)} style={styles.buy}><Text style={styles.buyText}>{owned.includes(product.id) ? 'No inventário' : 'Comprar via Pix'}</Text></Pressable></View>)}</View></View>}
    <Modal visible={Boolean(pixCharge)} transparent animationType="slide" onRequestClose={() => setPixCharge(null)}><View style={styles.modalBackdrop}><View style={styles.pixModal}><Text style={styles.modalTitle}>Pague com Pix</Text><Text style={styles.noticeText}>{pixCharge?.purchase.productName} · {pixCharge ? formatPrice(pixCharge.purchase.amountCents) : ''}</Text><Text style={styles.pixLabel}>Código Pix copia e cola</Text><Text selectable style={styles.copyPaste}>{pixCharge?.copyPaste}</Text><Pressable onPress={() => void copyPixCode()} style={styles.copyButton}><Text style={styles.copyButtonText}>Copiar código Pix</Text></Pressable><Text style={styles.noticeText}>O código é único para esta compra e não exibe sua chave Pix. A confirmação automática exige um backend Pix.</Text><View style={styles.modalActions}><Pressable onPress={() => setPixCharge(null)} style={styles.cancel}><Text style={styles.cancelText}>Fechar</Text></Pressable><Pressable onPress={confirmDemoPayment} style={styles.buy}><Text style={styles.buyText}>Já paguei (demo)</Text></Pressable></View></View></View></Modal>
  </Screen>;
}

const styles = StyleSheet.create({
  title: { color: colors.text, fontSize: 28, fontWeight: '900' }, subtitle: { color: colors.muted, marginTop: 5, marginBottom: spacing.md }, switcher: { flexDirection: 'row', gap: 8, marginBottom: spacing.md }, switchButton: { backgroundColor: colors.surface, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16 }, switchActive: { backgroundColor: colors.primary }, switchText: { color: colors.text, fontWeight: '800', fontSize: 12 }, notice: { backgroundColor: '#2B1F35', borderColor: colors.primary, borderWidth: 1, borderRadius: 14, padding: spacing.md, marginBottom: spacing.md }, noticeTitle: { color: colors.text, fontWeight: '900' }, noticeText: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 5 }, grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: spacing.sm }, card: { width: '48%', backgroundColor: colors.surface, borderRadius: 16, borderColor: colors.border, borderWidth: 1, padding: 10, marginBottom: 4 }, name: { color: colors.text, fontWeight: '900', marginTop: 10 }, meta: { color: colors.primary, fontSize: 11, fontWeight: '800', marginTop: 4 }, description: { color: colors.muted, fontSize: 11, lineHeight: 16, marginTop: 6, minHeight: 34 }, buy: { backgroundColor: colors.primary, borderRadius: 9, padding: 9, alignItems: 'center', marginTop: 10, flex: 1 }, buyText: { color: colors.white, fontSize: 11, fontWeight: '900' }, historyRow: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 12, padding: spacing.md, marginBottom: spacing.sm }, historyId: { color: colors.muted, fontSize: 10, marginTop: 4 }, modalBackdrop: { flex: 1, justifyContent: 'center', padding: spacing.md, backgroundColor: '#0009' }, pixModal: { backgroundColor: colors.background, borderRadius: 20, padding: spacing.md, borderWidth: 1, borderColor: colors.border }, modalTitle: { color: colors.text, fontSize: 20, fontWeight: '900' }, pixLabel: { color: colors.muted, fontSize: 12, fontWeight: '800', marginTop: spacing.md }, copyPaste: { color: colors.text, backgroundColor: colors.surface, borderRadius: 10, padding: 10, marginTop: 4, fontSize: 10 }, copyButton: { backgroundColor: colors.surface2, borderRadius: 9, padding: 9, alignItems: 'center', marginTop: 8 }, copyButtonText: { color: colors.text, fontWeight: '900' }, modalActions: { flexDirection: 'row', gap: 8, marginTop: spacing.md }, cancel: { borderRadius: 9, padding: 9, alignItems: 'center', borderWidth: 1, borderColor: colors.border, marginRight: 8 }, cancelText: { color: colors.text, fontWeight: '900' }
});
