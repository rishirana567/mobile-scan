import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { authRouter } from './routes/auth';
import { accountRouter } from './routes/accounts';
import { transferRouter } from './routes/transfers';
import { qrRouter } from './routes/qr';
import { initDatabase } from './db/database';
import { errorHandler } from './middleware/errorHandler';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Initialize database and start server
async function start() {
  await initDatabase();

  // Routes
  app.use('/api/auth', authRouter);
  app.use('/api/accounts', accountRouter);
  app.use('/api/transfers', transferRouter);
  app.use('/api/qr', qrRouter);

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ success: true, data: { status: 'ok' } });
  });

  // Error handler
  app.use(errorHandler);

  app.listen(PORT, () => {
    console.log(`QR Pay API running on port ${PORT}`);
  });
}

start().catch(console.error);
