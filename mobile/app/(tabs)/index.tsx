import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { api } from '../../src/services/api';
import type { Transfer } from '../../src/types';

export default function HomeScreen() {
  const { user, token } = useAuth();
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadTransfers = useCallback(async () => {
    if (!token) return;
    try {
      const response = await api.getTransfers(token) as { data: Transfer[] };
      setTransfers(response.data);
    } catch {
      // silently fail for now
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      loadTransfers();
    }, [loadTransfers])
  );

  async function onRefresh() {
    setRefreshing(true);
    await loadTransfers();
    setRefreshing(false);
  }

  function formatAmount(cents: number): string {
    return `₹${(cents / 100).toFixed(2)}`;
  }

  return (
    <View style={styles.container}>
      <View style={styles.welcome}>
        <Text style={styles.greeting}>Hello, {user?.name ?? 'User'}!</Text>
        <Text style={styles.subGreeting}>Recent Transactions</Text>
      </View>

      <FlatList
        data={transfers}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No transactions yet</Text>
            <Text style={styles.emptySubtext}>Scan a QR code to make your first payment</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.transferItem}>
            <View style={styles.transferInfo}>
              <Text style={styles.transferBank}>
                {item.from_bank_name} → {item.to_bank_name}
              </Text>
              <Text style={styles.transferDesc}>{item.description || 'Payment'}</Text>
              <Text style={styles.transferDate}>
                {new Date(item.created_at).toLocaleDateString()}
              </Text>
            </View>
            <Text style={[styles.transferAmount, { color: item.status === 'completed' ? '#34a853' : '#ea4335' }]}>
              {formatAmount(item.amount_cents)}
            </Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  welcome: { padding: 20, backgroundColor: '#1a73e8', paddingTop: 10 },
  greeting: { fontSize: 24, fontWeight: 'bold', color: '#fff' },
  subGreeting: { fontSize: 14, color: '#cce0ff', marginTop: 4 },
  empty: { padding: 40, alignItems: 'center' },
  emptyText: { fontSize: 18, color: '#666', marginBottom: 8 },
  emptySubtext: { fontSize: 14, color: '#999', textAlign: 'center' },
  transferItem: { flexDirection: 'row', backgroundColor: '#fff', padding: 16, marginHorizontal: 16, marginTop: 8, borderRadius: 8, alignItems: 'center' },
  transferInfo: { flex: 1 },
  transferBank: { fontSize: 14, fontWeight: '600', color: '#333' },
  transferDesc: { fontSize: 12, color: '#666', marginTop: 2 },
  transferDate: { fontSize: 11, color: '#999', marginTop: 4 },
  transferAmount: { fontSize: 16, fontWeight: 'bold' },
});
