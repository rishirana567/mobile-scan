import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, TextInput, Modal, RefreshControl,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { api } from '../../src/services/api';
import type { BankAccount } from '../../src/types';

export default function AccountsScreen() {
  const { token } = useAuth();
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [holderName, setHolderName] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [adding, setAdding] = useState(false);

  const loadAccounts = useCallback(async () => {
    if (!token) return;
    try {
      const response = await api.getAccounts(token) as { data: BankAccount[] };
      setAccounts(response.data);
    } catch {
      Alert.alert('Error', 'Failed to load accounts');
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      loadAccounts();
    }, [loadAccounts])
  );

  async function onRefresh() {
    setRefreshing(true);
    await loadAccounts();
    setRefreshing(false);
  }

  async function handleAddAccount() {
    if (!bankName.trim() || !accountNumber.trim() || !holderName.trim() || !ifscCode.trim()) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setAdding(true);
    try {
      await api.addAccount(token!, {
        bankName: bankName.trim(),
        accountNumber: accountNumber.trim(),
        accountHolderName: holderName.trim(),
        ifscCode: ifscCode.trim(),
        initialBalanceCents: 100000, // ₹1000 for demo purposes
      });
      setShowAddModal(false);
      setBankName('');
      setAccountNumber('');
      setHolderName('');
      setIfscCode('');
      await loadAccounts();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to add account';
      Alert.alert('Error', message);
    } finally {
      setAdding(false);
    }
  }

  function handleDeleteAccount(id: string) {
    Alert.alert('Delete Account', 'Are you sure you want to remove this account?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.deleteAccount(token!, id);
            await loadAccounts();
          } catch {
            Alert.alert('Error', 'Failed to delete account');
          }
        },
      },
    ]);
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={accounts}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No bank accounts</Text>
            <Text style={styles.emptySubtext}>Add a bank account to get started</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.accountCard}>
            <View style={styles.accountInfo}>
              <Text style={styles.bankName}>{item.bank_name}</Text>
              <Text style={styles.accountNumber}>•••• {item.account_number.slice(-4)}</Text>
              <Text style={styles.holderName}>{item.account_holder_name}</Text>
            </View>
            <View style={styles.accountRight}>
              <Text style={styles.balance}>₹{(item.balance_cents / 100).toFixed(2)}</Text>
              <TouchableOpacity onPress={() => handleDeleteAccount(item.id)}>
                <Text style={styles.deleteText}>Remove</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />

      <TouchableOpacity style={styles.fab} onPress={() => setShowAddModal(true)}>
        <Text style={styles.fabText}>+ Add Account</Text>
      </TouchableOpacity>

      <Modal visible={showAddModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add Bank Account</Text>

            <TextInput style={styles.input} placeholder="Bank Name" value={bankName} onChangeText={setBankName} />
            <TextInput style={styles.input} placeholder="Account Number" value={accountNumber} onChangeText={setAccountNumber} keyboardType="numeric" />
            <TextInput style={styles.input} placeholder="Account Holder Name" value={holderName} onChangeText={setHolderName} />
            <TextInput style={styles.input} placeholder="IFSC Code" value={ifscCode} onChangeText={setIfscCode} autoCapitalize="characters" />

            <TouchableOpacity style={styles.button} onPress={handleAddAccount} disabled={adding}>
              <Text style={styles.buttonText}>{adding ? 'Adding...' : 'Add Account'}</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => setShowAddModal(false)}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  list: { padding: 16 },
  empty: { padding: 40, alignItems: 'center' },
  emptyText: { fontSize: 18, color: '#666', marginBottom: 8 },
  emptySubtext: { fontSize: 14, color: '#999' },
  accountCard: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, elevation: 2, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  accountInfo: { flex: 1 },
  bankName: { fontSize: 16, fontWeight: '600', color: '#333' },
  accountNumber: { fontSize: 14, color: '#666', marginTop: 4 },
  holderName: { fontSize: 12, color: '#999', marginTop: 2 },
  accountRight: { alignItems: 'flex-end', justifyContent: 'space-between' },
  balance: { fontSize: 18, fontWeight: 'bold', color: '#34a853' },
  deleteText: { fontSize: 12, color: '#ea4335', marginTop: 8 },
  fab: { position: 'absolute', bottom: 24, left: 24, right: 24, backgroundColor: '#1a73e8', borderRadius: 12, padding: 16, alignItems: 'center' },
  fabText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 24 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 20 },
  input: { backgroundColor: '#f5f5f5', borderRadius: 8, padding: 14, fontSize: 16, marginBottom: 12, borderWidth: 1, borderColor: '#ddd' },
  button: { backgroundColor: '#1a73e8', borderRadius: 8, padding: 16, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  cancelText: { color: '#666', fontSize: 16, textAlign: 'center', padding: 16 },
});
