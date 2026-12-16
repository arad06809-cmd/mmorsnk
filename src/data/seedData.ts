import { WalletTransaction } from '../types';

export const SEED_TRANSACTIONS: WalletTransaction[] = [
  {
    id: 'tx-1',
    type: 'in',
    counterparty: 'Elena Vance',
    amount: 12.5,
    currency: 'TON',
    timestamp: 'Today, 09:45',
    note: 'Sticker pack split',
  },
  {
    id: 'tx-2',
    type: 'out',
    counterparty: 'Telegram Stars Bot',
    amount: 4.0,
    currency: 'TON',
    timestamp: 'Yesterday',
    note: 'Stars top-up',
  },
  {
    id: 'tx-3',
    type: 'in',
    counterparty: 'TON Validator Pool',
    amount: 18.2,
    currency: 'TON',
    timestamp: '3 days ago',
    note: 'Staking reward',
  },
];
