import { Router, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { getDatabase } from '../db/database';
import { authenticate, AuthRequest } from '../middleware/auth';

export const transferRouter = Router();

transferRouter.use(authenticate);

const transferSchema = z.object({
  fromAccountId: z.string().uuid(),
  toAccountId: z.string().uuid(),
  amountCents: z.number().int().positive(),
  description: z.string().max(200).optional().default(''),
});

// Send money
transferRouter.post('/', (req: AuthRequest, res: Response) => {
  const parsed = transferSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ success: false, error: parsed.error.errors[0].message });
    return;
  }

  const { fromAccountId, toAccountId, amountCents, description } = parsed.data;

  if (fromAccountId === toAccountId) {
    res.status(400).json({ success: false, error: 'Cannot transfer to the same account' });
    return;
  }

  const db = getDatabase();

  // Verify sender owns the from account
  const fromAccount = db
    .prepare('SELECT id, balance_cents FROM bank_accounts WHERE id = ? AND user_id = ?')
    .get(fromAccountId, req.userId!) as { id: string; balance_cents: number } | undefined;

  if (!fromAccount) {
    res.status(404).json({ success: false, error: 'Source account not found or not owned by you' });
    return;
  }

  // Verify destination account exists
  const toAccount = db
    .prepare('SELECT id FROM bank_accounts WHERE id = ?')
    .get(toAccountId) as { id: string } | undefined;

  if (!toAccount) {
    res.status(404).json({ success: false, error: 'Destination account not found' });
    return;
  }

  // Check sufficient balance
  if (fromAccount.balance_cents < amountCents) {
    res.status(400).json({ success: false, error: 'Insufficient balance' });
    return;
  }

  // Execute transfer in a transaction
  const transferId = uuidv4();
  const executeTransfer = db.transaction(() => {
    db.prepare('UPDATE bank_accounts SET balance_cents = balance_cents - ? WHERE id = ?').run(
      amountCents,
      fromAccountId
    );
    db.prepare('UPDATE bank_accounts SET balance_cents = balance_cents + ? WHERE id = ?').run(
      amountCents,
      toAccountId
    );
    db.prepare(
      'INSERT INTO transfers (id, from_account_id, to_account_id, amount_cents, status, description) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(transferId, fromAccountId, toAccountId, amountCents, 'completed', description);
  });

  try {
    executeTransfer();
    const transfer = db.prepare('SELECT * FROM transfers WHERE id = ?').get(transferId);
    res.status(201).json({ success: true, data: transfer });
  } catch (err) {
    console.error('Transfer error:', err);
    res.status(500).json({ success: false, error: 'Transfer failed' });
  }
});

// Get transfer history
transferRouter.get('/', (req: AuthRequest, res: Response) => {
  const db = getDatabase();
  const transfers = db
    .prepare(
      `SELECT t.*, 
              fa.bank_name as from_bank_name, fa.account_number as from_account_number,
              ta.bank_name as to_bank_name, ta.account_number as to_account_number
       FROM transfers t
       JOIN bank_accounts fa ON t.from_account_id = fa.id
       JOIN bank_accounts ta ON t.to_account_id = ta.id
       WHERE fa.user_id = ? OR ta.user_id = ?
       ORDER BY t.created_at DESC
       LIMIT 50`
    )
    .all(req.userId!, req.userId!);

  res.json({ success: true, data: transfers });
});

// Get single transfer
transferRouter.get('/:id', (req: AuthRequest, res: Response) => {
  const db = getDatabase();
  const transfer = db
    .prepare(
      `SELECT t.* FROM transfers t
       JOIN bank_accounts fa ON t.from_account_id = fa.id
       WHERE t.id = ? AND fa.user_id = ?`
    )
    .get(req.params.id, req.userId!);

  if (!transfer) {
    res.status(404).json({ success: false, error: 'Transfer not found' });
    return;
  }

  res.json({ success: true, data: transfer });
});
