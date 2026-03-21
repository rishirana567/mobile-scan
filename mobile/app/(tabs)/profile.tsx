import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Modal, FlatList } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { api } from '../../src/services/api';
import type { BankAccount } from '../../src/types';

export default function ProfileScreen() {
  const { user, token, logout } = useAuth();
  const router = useRouter();
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [showQrModal, setShowQrModal] = useState(false);
  const [qrData, setQrData] = useState<string | null>(null);
  const [selectedAccountForQr, setSelectedAccountForQr] = useState<BankAccount | null>(null);

  const loadAccounts = useCallback(async () => {
    if (!token) return;
    try {
      const response = await api.getAccounts(token) as { data: BankAccount[] };
      setAccounts(response.data);
    } catch {
      // silently fail
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      loadAccounts();
    }, [loadAccounts])
  );

  async function handleGenerateQr(account: BankAccount) {
    try {
      const response = await api.generateQr(token!, account.id) as { data: { qrData: string } };
      setQrData(response.data.qrData);
      setSelectedAccountForQr(account);
      setShowQrModal(true);
    } catch {
      Alert.alert('Error', 'Failed to generate QR code');
    }
  }

  async function handleLogout() {
    Alert.alert('Logout', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/login');
        },
      },
    ]);
  }

  return (
    <View style={styles.container}>
      <View style={styles.profileHeader}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user?.name?.charAt(0).toUpperCase() ?? '?'}</Text>
        </View>
        <Text style={styles.userName}>{user?.name}</Text>
        <Text style={styles.userEmail}>{user?.email}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>My QR Codes</Text>
        <Text style={styles.sectionSubtitle}>Share a QR code to receive payments</Text>

        {accounts.length === 0 ? (
          <Text style={styles.noAccounts}>Add a bank account first</Text>
        ) : (
          <FlatList
            data={accounts}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.qrItem} onPress={() => handleGenerateQr(item)}>
                <View>
                  <Text style={styles.qrBank}>{item.bank_name}</Text>
                  <Text style={styles.qrAccount}>•••• {item.account_number.slice(-4)}</Text>
                </View>
                <Text style={styles.qrAction}>Show QR →</Text>
              </TouchableOpacity>
            )}
          />
        )}
      </View>

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>

      <Modal visible={showQrModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Your Payment QR Code</Text>
            {selectedAccountForQr && (
              <Text style={styles.modalSubtitle}>
                {selectedAccountForQr.bank_name} • {selectedAccountForQr.account_holder_name}
              </Text>
            )}
            <View style={styles.qrPlaceholder}>
              <Text style={styles.qrPlaceholderText}>QR Code</Text>
              <Text style={styles.qrDataText}>Data: {qrData?.substring(0, 40)}...</Text>
            </View>
            <Text style={styles.qrNote}>
              Show this QR code to receive payments. The sender will scan it with their QR Pay app.
            </Text>
            <TouchableOpacity style={styles.closeButton} onPress={() => setShowQrModal(false)}>
              <Text style={styles.closeButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  profileHeader: { alignItems: 'center', padding: 24, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee' },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#1a73e8', justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  avatarText: { fontSize: 32, fontWeight: 'bold', color: '#fff' },
  userName: { fontSize: 20, fontWeight: '600', color: '#333' },
  userEmail: { fontSize: 14, color: '#666', marginTop: 4 },
  section: { padding: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: '#333', marginBottom: 4 },
  sectionSubtitle: { fontSize: 13, color: '#999', marginBottom: 12 },
  noAccounts: { fontSize: 14, color: '#999', fontStyle: 'italic' },
  qrItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', padding: 16, borderRadius: 8, marginBottom: 8 },
  qrBank: { fontSize: 16, fontWeight: '500', color: '#333' },
  qrAccount: { fontSize: 13, color: '#666', marginTop: 2 },
  qrAction: { fontSize: 14, color: '#1a73e8', fontWeight: '500' },
  logoutButton: { margin: 16, padding: 16, alignItems: 'center', backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#ea4335' },
  logoutText: { color: '#ea4335', fontSize: 16, fontWeight: '600' },
  modalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: { backgroundColor: '#fff', borderRadius: 16, padding: 24, width: '85%', alignItems: 'center' },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 4 },
  modalSubtitle: { fontSize: 13, color: '#666', marginBottom: 16 },
  qrPlaceholder: { width: 200, height: 200, borderWidth: 2, borderColor: '#ddd', borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  qrPlaceholderText: { fontSize: 16, color: '#999' },
  qrDataText: { fontSize: 10, color: '#ccc', marginTop: 8, textAlign: 'center', paddingHorizontal: 8 },
  qrNote: { fontSize: 12, color: '#666', textAlign: 'center', marginBottom: 16 },
  closeButton: { backgroundColor: '#1a73e8', borderRadius: 8, paddingHorizontal: 32, paddingVertical: 12 },
  closeButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
