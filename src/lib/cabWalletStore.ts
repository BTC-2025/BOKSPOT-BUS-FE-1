'use client';

import { create } from 'zustand';
import { CAB_PLATFORM_GST_PERCENT, computeOwnerPayoutBreakdown } from './cabPlatformRates';

export type WalletTxType =
  | 'ONLINE_CREDIT'
  | 'CASH_COMMISSION_DEBIT'
  | 'PAYOUT_WITHDRAWAL'
  | 'SETTLEMENT_TOPUP';

export interface CabWalletTransaction {
  id: string;
  merchantId: string;
  bookingId: string;
  driverId?: string;
  driverName?: string;
  type: WalletTxType;
  paymentMode: string;
  grossFare: number;
  gstAmount: number;
  platformCommission: number;
  netDelta: number;
  note: string;
  createdAt: string;
}

interface CabWalletState {
  txByMerchant: Record<string, CabWalletTransaction[]>;
  loadWallet: (merchantId: string) => Promise<void>;
  recordCompletedTrip: (merchantId: string, booking: any) => void;
  requestPayout: (merchantId: string, amount: number, destination: string) => void;
  settleCommission: (merchantId: string, amount: number) => void;
}

export const NEGATIVE_WALLET_LIMIT = -500;

const getApiBase = () => {
  if (typeof window !== 'undefined' && window.location.hostname !== 'localhost') {
    return process.env.NEXT_PUBLIC_API_URL || 'https://bokspot-be.onrender.com/api/v1';
  }
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:9000/api/v1';
};

async function pushWalletToBackend(merchantId: string, walletTxs: CabWalletTransaction[]) {
  if (!merchantId || merchantId === 'default') return;
  try {
    await fetch(`${getApiBase()}/merchants/${merchantId}/cab-ops`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ walletTxs }),
    });
  } catch (err) {
    console.error('Failed to sync wallet to backend:', err);
  }
}

export const useCabWalletStore = create<CabWalletState>((set, get) => ({
  txByMerchant: {},

  loadWallet: async (merchantId) => {
    if (!merchantId || merchantId === 'default') return;
    try {
      const res = await fetch(`${getApiBase()}/merchants/${merchantId}/cab-ops?t=${Date.now()}`, {
        cache: 'no-store',
      });
      if (res.ok) {
        const json = await res.json();
        const data = json?.data ?? json;
        const list = Array.isArray(data?.walletTxs) ? data.walletTxs : [];
        set((s) => ({ txByMerchant: { ...s.txByMerchant, [merchantId]: list } }));
      }
    } catch (err) {
      console.error('Failed to load wallet from backend:', err);
    }
  },

  recordCompletedTrip: (merchantId, booking) => {
    if (!booking?.id || !merchantId || merchantId === 'default') return;
    const current = get().txByMerchant[merchantId] || [];
    if (current.some((t) => t.bookingId === booking.id)) return;

    const cb = booking.metadata?.cabBooking || {};
    const extraCharge = Number(cb.settlement?.extraCharge || 0);
    const gross = Number(booking.amount || 0) + extraCharge;
    const gstAmt = Number(booking.metadata?.gstAmount ?? Math.round((gross * CAB_PLATFORM_GST_PERCENT) / (100 + CAB_PLATFORM_GST_PERCENT)));
    const drvAllow = Number(cb.driverAllowance || 0);
    const payout = cb.payoutBreakdown || computeOwnerPayoutBreakdown(gross, gstAmt, drvAllow);

    const payMode = String(booking.payMode || 'FULL_ONLINE').toUpperCase();
    const isCash = payMode === 'PAY_AT_VENUE';

    const tx: CabWalletTransaction = {
      id: `wtx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      merchantId,
      bookingId: booking.id,
      driverId: cb.assignedDriver?.driverId,
      driverName: cb.assignedDriver?.driverName,
      type: isCash ? 'CASH_COMMISSION_DEBIT' : 'ONLINE_CREDIT',
      paymentMode: payMode,
      grossFare: gross,
      gstAmount: payout.gstAmount,
      platformCommission: payout.platformCommission,
      netDelta: isCash ? -payout.platformCommission : payout.ownerNetEarnings,
      note: isCash
        ? `Cash ride (${booking.customerName || 'Passenger'}) • Commission debited`
        : `Online ride (${booking.customerName || 'Passenger'}) • Net earnings credited`,
      createdAt: new Date().toISOString(),
    };

    const next = [tx, ...current];
    set((s) => ({ txByMerchant: { ...s.txByMerchant, [merchantId]: next } }));
    void pushWalletToBackend(merchantId, next);
  },

  requestPayout: (merchantId, amount, destination) => {
    if (amount <= 0 || !merchantId || merchantId === 'default') return;
    const current = get().txByMerchant[merchantId] || [];
    const tx: CabWalletTransaction = {
      id: `wtx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      merchantId,
      bookingId: `payout-${Date.now()}`,
      type: 'PAYOUT_WITHDRAWAL',
      paymentMode: 'BANK_UPI',
      grossFare: amount,
      gstAmount: 0,
      platformCommission: 0,
      netDelta: -amount,
      note: `Payout withdrawn to ${destination}`,
      createdAt: new Date().toISOString(),
    };
    const next = [tx, ...current];
    set((s) => ({ txByMerchant: { ...s.txByMerchant, [merchantId]: next } }));
    void pushWalletToBackend(merchantId, next);
  },

  settleCommission: (merchantId, amount) => {
    if (amount <= 0 || !merchantId || merchantId === 'default') return;
    const current = get().txByMerchant[merchantId] || [];
    const tx: CabWalletTransaction = {
      id: `wtx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      merchantId,
      bookingId: `settle-${Date.now()}`,
      type: 'SETTLEMENT_TOPUP',
      paymentMode: 'ONLINE_SETTLEMENT',
      grossFare: amount,
      gstAmount: 0,
      platformCommission: 0,
      netDelta: amount,
      note: 'Platform commission settled / Wallet top-up',
      createdAt: new Date().toISOString(),
    };
    const next = [tx, ...current];
    set((s) => ({ txByMerchant: { ...s.txByMerchant, [merchantId]: next } }));
    void pushWalletToBackend(merchantId, next);
  },
}));

export function summarizeWallet(txs: CabWalletTransaction[], driverId?: string) {
  const filtered = driverId ? txs.filter((t) => !t.driverId || t.driverId === driverId) : txs;
  const balance = filtered.reduce((s, t) => s + t.netDelta, 0);
  const totalOnlineNet = filtered.filter((t) => t.type === 'ONLINE_CREDIT').reduce((s, t) => s + t.netDelta, 0);
  const cashCollected = filtered.filter((t) => t.type === 'CASH_COMMISSION_DEBIT').reduce((s, t) => s + t.grossFare, 0);
  const commissionDeducted = filtered.reduce((s, t) => s + t.platformCommission, 0);
  return {
    balance,
    totalOnlineNet,
    cashCollected,
    commissionDeducted,
    isCashBlocked: balance < NEGATIVE_WALLET_LIMIT,
    transactions: filtered,
  };
}
