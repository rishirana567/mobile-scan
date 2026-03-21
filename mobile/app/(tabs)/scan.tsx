import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Alert, TextInput, TouchableOpacity, Modal } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useAuth } from '../../src/context/AuthContext';
import { api } from '../../src/services/api';
import type { QrPayload, BankAccount } from '../../src/types';

type ScanStep = 'scanning' | 'confirm' | 'success';

export default function ScanScreen() {
  const { token } = useAuth();
  const [permission, requestPermission] = useCameraPermissions();
  const [step, setStep] = useState<ScanStep>('scanning');
  const [scannedData, setScannedData] = useState<QrPayload | null>(null);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [selectedAccount, setSelectedAccount] = useState<BankAccount | null>(null);
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [sending, setSending] = useState(false);
  const [showAccountPicker, setShowAccountPicker] = useState(false);

  const loadAccounts = useCallback(async () => {
    if (!token) return;
    try {
      const response = await api.getAccounts(token) as { data: BankAccount[] };
      setAccounts(response.data);
      if (response.data.length > 0) {
        setSelectedAccount(response.data[0]);
      }
    } catch {
      Alert.alert('Error', 'Failed to load accounts');
    }
  }, [token]);

  React.useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  if (!permission) {
    return <View style={styles.container} />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.centered}>
        <Text style={styles.permissionText}>Camera permission is needed to scan QR codes</Text>
        <TouchableOpacity style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  async function handleBarCodeScanned({ data }: { data: string }) {
    if (step !== 'scanning') return;

    try {
      const response = await api.validateQr(token!, data) as { data: QrPayload };
      setScannedData(response.data);
      setStep('confirm');
    } catch {
      Alert.alert('Invalid QR', 'This QR code is not a valid QR Pay code');
    }
  }

  async function handleSend() {
    if (!scannedData || !selectedAccount || !amount.trim()) {
      Alert.alert('Error', 'Please enter an amount');
      return;
    }

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    const amountCents = Math.round(amountNum * 100);

    setSending(true);
    try {
      await api.sendTransfer(token!, {
        fromAccountId: selectedAccount.id,
        toAccountId: scannedData.accountId,
        amountCents,
        description: description.trim(),
      });
      setStep('success');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Transfer failed';
      Alert.alert('Error', message);
    } finally {
      setSending(false);
    }
  }

  function resetScan() {
    setStep('scanning');
    setScannedData(null);
    setAmount('');
    setDescription('');
  }

  if (step === 'success') {
    return (
      <View style={styles.centered}>
        <Text style={styles.successIcon}>✅</Text>
        <Text style={styles.successTitle}>Payment Sent!</Text>
        <Text style={styles.successAmount}>₹{parseFloat(amount).toFixed(2)}</Text>
        <Text style={styles.successTo}>To: {scannedData?.accountHolderName}</Text>
        <TouchableOpacity style={styles.button} onPress={resetScan}>
          <Text style={styles.buttonText}>Scan Another</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (step === 'confirm' && scannedData) {
    return (
      <View style={styles.confirmContainer}>
        <Text style={styles.confirmTitle}>Send Payment</Text>

        <View style={styles.recipientCard}>
          <Text style={styles.cardLabel}>Sending to</Text>
          <Text style={styles.recipientName}>{scannedData.accountHolderName}</Text>
          <Text style={styles.recipientBank}>{scannedData.bankName} • {scannedData.accountNumber}</Text>
        </View>

        {selectedAccount && (
          <TouchableOpacity style={styles.fromCard} onPress={() => setShowAccountPicker(true)}>
            <Text style={styles.cardLabel}>From</Text>
            <Text style={styles.fromName}>{selectedAccount.account_holder_name}</Text>
            <Text style={styles.fromBank}>{selectedAccount.bank_name} • Balance: ₹{(selectedAccount.balance_cents / 100).toFixed(2)}</Text>
          </TouchableOpacity>
        )}

        <TextInput
          style={styles.amountInput}
          placeholder="Enter amount (₹)"
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
        />

        <TextInput
          style={styles.input}
          placeholder="Description (optional)"
          value={description}
          onChangeText={setDescription}
        />

        <TouchableOpacity style={styles.button} onPress={handleSend} disabled={sending}>
          <Text style={styles.buttonText}>{sending ? 'Sending...' : 'Send Money'}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.cancelButton} onPress={resetScan}>
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>

        <Modal visible={showAccountPicker} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Select Account</Text>
              {accounts.map((acc) => (
                <TouchableOpacity
                  key={acc.id}
                  style={styles.accountOption}
                  onPress={() => {
                    setSelectedAccount(acc);
                    setShowAccountPicker(false);
                  }}
                >
                  <Text style={styles.accountOptionName}>{acc.bank_name}</Text>
                  <Text style={styles.accountOptionBalance}>₹{(acc.balance_cents / 100).toFixed(2)}</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity onPress={() => setShowAccountPicker(false)}>
                <Text style={styles.cancelText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={styles.camera}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={handleBarCodeScanned}
      >
        <View style={styles.overlay}>
          <View style={styles.scanFrame} />
          <Text style={styles.scanText}>Point camera at a QR Pay code</Text>
        </View>
      </CameraView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: '#f5f5f5' },
  camera: { flex: 1 },
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.4)' },
  scanFrame: { width: 250, height: 250, borderWidth: 2, borderColor: '#1a73e8', borderRadius: 16 },
  scanText: { color: '#fff', fontSize: 16, marginTop: 20 },
  permissionText: { fontSize: 16, color: '#666', marginBottom: 20, textAlign: 'center' },
  button: { backgroundColor: '#1a73e8', borderRadius: 8, padding: 16, alignItems: 'center', width: '100%', marginTop: 16 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  confirmContainer: { flex: 1, padding: 24, backgroundColor: '#f5f5f5' },
  confirmTitle: { fontSize: 24, fontWeight: 'bold', color: '#333', marginBottom: 20, marginTop: 20 },
  recipientCard: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16 },
  cardLabel: { fontSize: 12, color: '#999', marginBottom: 4 },
  recipientName: { fontSize: 18, fontWeight: '600', color: '#333' },
  recipientBank: { fontSize: 14, color: '#666', marginTop: 4 },
  fromCard: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16 },
  fromName: { fontSize: 16, fontWeight: '600', color: '#333' },
  fromBank: { fontSize: 13, color: '#666', marginTop: 4 },
  amountInput: { backgroundColor: '#fff', borderRadius: 8, padding: 16, fontSize: 24, marginBottom: 12, textAlign: 'center', borderWidth: 1, borderColor: '#ddd' },
  input: { backgroundColor: '#fff', borderRadius: 8, padding: 16, fontSize: 16, marginBottom: 12, borderWidth: 1, borderColor: '#ddd' },
  cancelButton: { alignItems: 'center', marginTop: 12 },
  cancelText: { color: '#666', fontSize: 16, padding: 12 },
  successIcon: { fontSize: 60, marginBottom: 16 },
  successTitle: { fontSize: 24, fontWeight: 'bold', color: '#34a853', marginBottom: 8 },
  successAmount: { fontSize: 36, fontWeight: 'bold', color: '#333', marginBottom: 8 },
  successTo: { fontSize: 16, color: '#666', marginBottom: 24 },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 24 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 16 },
  accountOption: { flexDirection: 'row', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: '#eee' },
  accountOptionName: { fontSize: 16, fontWeight: '500' },
  accountOptionBalance: { fontSize: 16, color: '#34a853' },
});
