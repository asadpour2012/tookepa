import { Injectable } from '@nestjs/common';

type WalletTransaction = {
  orm: {
    public: {
      Wallet: {
        upsert(args: {
          create: { userId: string; balance: number };
          update: Record<string, never>;
          conflictOn: { userId: string };
        }): Promise<{ id: string }>;
      };
      WalletTransaction: {
        create(args: {
          walletId: string;
          type: 'CREDIT';
          amount: number;
          balanceAfter: number;
          idempotencyKey: string;
          description: string;
        }): Promise<unknown>;
      };
    };
  };
};

@Injectable()
export class WalletService {
  private getInitialCredit(): number {
    const raw = process.env.WALLET_INITIAL_CREDIT_TOMAN ?? '300000';
    const amount = Number(raw);

    if (!/^(0|[1-9]\d*)$/.test(raw) || !Number.isSafeInteger(amount)) {
      throw new Error(
        'WALLET_INITIAL_CREDIT_TOMAN must be a non-negative safe integer.',
      );
    }

    return amount;
  }

  async grantWelcomeCredit(
    tx: WalletTransaction,
    userId: string,
  ): Promise<void> {
    const amount = this.getInitialCredit();

    const wallet = await tx.orm.public.Wallet.upsert({
      create: { userId, balance: amount },
      update: {},
      conflictOn: { userId },
    });

    if (amount === 0) return;

    await tx.orm.public.WalletTransaction.create({
      walletId: wallet.id,
      type: 'CREDIT',
      amount,
      balanceAfter: amount,
      idempotencyKey: `welcome-credit:${userId}:v1`,
      description: 'اعتبار اولیه خوشامدگویی',
    });
  }
}