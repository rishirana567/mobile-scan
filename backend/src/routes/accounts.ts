import { Router, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { dbAll, dbGet, dbRun } from '../db/database';
import { authenticate, AuthRequest } from '../middleware/auth';

export const accountRouter = Router();

accountRouter.use(authenticate);

const addAccountSchema = z.object({
  bankName: z.string().min(1).max(100),
  accountNumber: z.string().min(5).max(30),
  accountHolderName: z.string().min(1).max(100),
  ifscCode: z.string().min(4).max(20),
  initialBalanceCents: z.number().int().min(0).optional().default(0),
});

// List user's bank accounts
accountRouter.get('/', (req: AuthRequest, res: Response) => {
  const accounts = dbAll(
    'SELECT id, bank_name, account_number, account_holder_name, ifsc_code, balance_cents, created_at FROM bank_accounts WHERE user_id = ?',
    [req.userId!]
  );
  res.json({ success: true, data: accounts });
});

// Add a bank account
accountRouter.post('/', (req: AuthRequest, res: Response) => {
  const parsed = addAccountSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ success: false, error: parsed.error.errors[0].message });
    return;
  }

  const { bankName, accountNumber, accountHolderName, ifscCode, initialBalanceCents } = parsed.data;
  const id = uuidv4();

  dbRun(
    'INSERT INTO bank_accounts (id, user_id, bank_name, account_number, account_holder_name, ifsc_code, balance_cents) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [id, req.userId!, bankName, accountNumber, accountHolderName, ifscCode, initialBalanceCents]
  );

  const account = dbGet('SELECT * FROM bank_accounts WHERE id = ?', [id]);
  res.status(201).json({ success: true, data: account });
});

// Get single account
accountRouter.get('/:id', (req: AuthRequest, res: Response) => {
  const account = dbGet(
    'SELECT * FROM bank_accounts WHERE id = ? AND user_id = ?',
    [req.params.id, req.userId!]
  );

  if (!account) {
    res.status(404).json({ success: false, error: 'Account not found' });
    return;
  }

  res.json({ success: true, data: account });
});

// Delete account
accountRouter.delete('/:id', (req: AuthRequest, res: Response) => {
  const result = dbRun(
    'DELETE FROM bank_accounts WHERE id = ? AND user_id = ?',
    [req.params.id, req.userId!]
  );

  if (result.changes === 0) {
    res.status(404).json({ success: false, error: 'Account not found' });
    return;
  }

  res.json({ success: true, data: { message: 'Account deleted' } });
});
