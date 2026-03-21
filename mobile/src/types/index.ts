export interface QrPayload {
  accountId: string;
  bankName: string;
  accountNumber: string;
  accountHolderName: string;
  ifscCode: string;
}

export interface BankAccount {
  id: string;
  bank_name: string;
  account_number: string;
  account_holder_name: string;
  ifsc_code: string;
  balance_cents: number;
  created_at: string;
}

export interface Transfer {
  id: string;
  from_account_id: string;
  to_account_id: string;
  amount_cents: number;
  status: string;
  description: string;
  created_at: string;
  from_bank_name?: string;
  from_account_number?: string;
  to_bank_name?: string;
  to_account_number?: string;
}
