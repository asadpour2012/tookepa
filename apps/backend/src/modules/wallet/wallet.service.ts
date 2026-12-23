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
        where(args: { id: string }): {
          forUpdate(): {
            first(): Promise<{ id: string } | undefined>;
          };
        };
      };
      WalletTransaction: {
        where(args: { idempotencyKey: string }): {
          first(): Promise<{ id: string } | undefined>;
        };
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

    // Serialize independent grants for the same wallet. The row lock is held
    // until the caller's transaction commits or rolls back.
    const lockedWallet = await tx.orm.public.Wallet
      .where({ id: wallet.id })
      .forUpdate()
      .first();

    if (!lockedWallet) {
      throw new Error('Wallet could not be locked before granting welcome credit.');
    }

    const idempotencyKey = `welcome-credit:${userId}:v1`;
    const existingTransaction = await tx.orm.public.WalletTransaction
      .where({ idempotencyKey })
      .first();

    if (existingTransaction) return;

    await tx.orm.public.WalletTransaction.create({
      walletId: lockedWallet.id,
      type: 'CREDIT',
      amount,
      balanceAfter: amount,
      idempotencyKey,
      description: 'اعتبار اولیه خوشامدگویی',
    });
  }
}