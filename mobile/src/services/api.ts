const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000/api';

interface RequestOptions {
  method?: string;
  body?: unknown;
  token?: string;
}

async function request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, token } = options;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Request failed');
  }

  return data;
}

export const api = {
  // Auth
  register: (email: string, name: string, password: string) =>
    request('/auth/register', { method: 'POST', body: { email, name, password } }),

  login: (email: string, password: string) =>
    request('/auth/login', { method: 'POST', body: { email, password } }),

  getMe: (token: string) =>
    request('/auth/me', { token }),

  // Bank Accounts
  getAccounts: (token: string) =>
    request('/accounts', { token }),

  addAccount: (token: string, account: { bankName: string; accountNumber: string; accountHolderName: string; ifscCode: string; initialBalanceCents?: number }) =>
    request('/accounts', { method: 'POST', body: account, token }),

  deleteAccount: (token: string, accountId: string) =>
    request(`/accounts/${encodeURIComponent(accountId)}`, { method: 'DELETE', token }),

  // QR
  generateQr: (token: string, accountId: string) =>
    request(`/qr/generate/${encodeURIComponent(accountId)}`, { token }),

  validateQr: (token: string, qrData: string) =>
    request('/qr/validate', { method: 'POST', body: { qrData }, token }),

  // Transfers
  sendTransfer: (token: string, transfer: { fromAccountId: string; toAccountId: string; amountCents: number; description?: string }) =>
    request('/transfers', { method: 'POST', body: transfer, token }),

  getTransfers: (token: string) =>
    request('/transfers', { token }),
};
