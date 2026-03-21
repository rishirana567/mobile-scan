import { Router, Response } from 'express';
import { z } from 'zod';
import { getDatabase } from '../db/database';
import { authenticate, AuthRequest } from '../middleware/auth';
import type { QrPayload } from '../models/types';

export const qrRouter = Router();

qrRouter.use(authenticate);

// Generate QR payload for a bank account
qrRouter.get('/generate/:accountId', (req: AuthRequest, res: Response) => {
  const db = getDatabase();
  const account = db
    .prepare(
      'SELECT id, bank_name, account_number, account_holder_name, ifsc_code FROM bank_accounts WHERE id = ? AND user_id = ?'
    )
    .get(req.params.accountId, req.userId!) as
    | { id: string; bank_name: string; account_number: string; account_holder_name: string; ifsc_code: string }
    | undefined;

  if (!account) {
    res.status(404).json({ success: false, error: 'Account not found' });
    return;
  }

  const qrPayload: QrPayload = {
    accountId: account.id,
    bankName: account.bank_name,
    accountNumber: account.account_number,
    accountHolderName: account.account_holder_name,
    ifscCode: account.ifsc_code,
  };

  res.json({ success: true, data: { qrData: JSON.stringify(qrPayload) } });
});

// Validate/decode a scanned QR payload
const validateQrSchema = z.object({
  qrData: z.string(),
});

qrRouter.post('/validate', (req: AuthRequest, res: Response) => {
  const parsed = validateQrSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ success: false, error: 'Invalid request body' });
    return;
  }

  let qrPayload: QrPayload;
  try {
    qrPayload = JSON.parse(parsed.data.qrData);
  } catch {
    res.status(400).json({ success: false, error: 'Invalid QR code data' });
    return;
  }

  // Validate the QR payload structure
  const payloadSchema = z.object({
    accountId: z.string().uuid(),
    bankName: z.string(),
    accountNumber: z.string(),
    accountHolderName: z.string(),
    ifscCode: z.string(),
  });

  const payloadParsed = payloadSchema.safeParse(qrPayload);
  if (!payloadParsed.success) {
    res.status(400).json({ success: false, error: 'Invalid QR code format' });
    return;
  }

  // Verify the account exists
  const db = getDatabase();
  const account = db.prepare('SELECT id FROM bank_accounts WHERE id = ?').get(payloadParsed.data.accountId);

  if (!account) {
    res.status(404).json({ success: false, error: 'Destination account not found' });
    return;
  }

  res.json({ success: true, data: payloadParsed.data });
});
