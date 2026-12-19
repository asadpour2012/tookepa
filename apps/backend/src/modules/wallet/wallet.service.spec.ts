import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WalletService } from './wallet.service.js';

const originalInitialCredit = process.env.WALLET_INITIAL_CREDIT_TOMAN;

function createTransactionHarness(walletResult = { id: 'wallet-1' }) {
  const upsert = vi.fn().mockResolvedValue(walletResult);
  const create = vi.fn().mockResolvedValue({ id: 'transaction-1' });

  const tx = {
    orm: {
      public: {
        Wallet: { upsert },
        WalletTransaction: { create },
      },
    },
  };

  return { tx, upsert, create };
}

describe('WalletService', () => {
  let service: WalletService;

  beforeEach(() => {
    service = new WalletService();
    delete process.env.WALLET_INITIAL_CREDIT_TOMAN;
  });

  afterEach(() => {
    if (originalInitialCredit === undefined) {
      delete process.env.WALLET_INITIAL_CREDIT_TOMAN;
    } else {
      process.env.WALLET_INITIAL_CREDIT_TOMAN = originalInitialCredit;
    }
  });

  it('uses 300000 Toman as the default welcome credit', async () => {
    const harness = createTransactionHarness();

    await service.grantWelcomeCredit(harness.tx as never, 'user-1');

    expect(harness.upsert).toHaveBeenCalledWith({
      create: { userId: 'user-1', balance: 300000 },
      update: {},
      conflictOn: { userId: 'user-1' },
    });

    expect(harness.create).toHaveBeenCalledWith({
      walletId: 'wallet-1',
      type: 'CREDIT',
      amount: 300000,
      balanceAfter: 300000,
      idempotencyKey: 'welcome-credit:user-1:v1',
      description: 'اعتبار اولیه خوشامدگویی',
    });
  });

  it('does not create a transaction when the initial credit is zero', async () => {
    process.env.WALLET_INITIAL_CREDIT_TOMAN = '0';
    const harness = createTransactionHarness();

    await service.grantWelcomeCredit(harness.tx as never, 'user-2');

    expect(harness.upsert).toHaveBeenCalledWith({
      create: { userId: 'user-2', balance: 0 },
      update: {},
      conflictOn: { userId: 'user-2' },
    });
    expect(harness.create).not.toHaveBeenCalled();
  });

  it.each([
    '-1',
    '1.5',
    '1e3',
    ' 100 ',
    '',
    '9007199254740992',
  ])('rejects invalid initial credit configuration: %s', async (value) => {
    process.env.WALLET_INITIAL_CREDIT_TOMAN = value;
    const harness = createTransactionHarness();

    await expect(
      service.grantWelcomeCredit(harness.tx as never, 'user-3'),
    ).rejects.toThrow(
      'WALLET_INITIAL_CREDIT_TOMAN must be a non-negative safe integer.',
    );

    expect(harness.upsert).not.toHaveBeenCalled();
    expect(harness.create).not.toHaveBeenCalled();
  });

  it('does not overwrite an existing wallet balance during upsert', async () => {
    process.env.WALLET_INITIAL_CREDIT_TOMAN = '300000';
    const harness = createTransactionHarness({ id: 'existing-wallet' });

    await service.grantWelcomeCredit(harness.tx as never, 'user-4');

    expect(harness.upsert).toHaveBeenCalledWith({
      create: { userId: 'user-4', balance: 300000 },
      update: {},
      conflictOn: { userId: 'user-4' },
    });
  });

  it('uses a stable user-specific idempotency key', async () => {
    const harness = createTransactionHarness();

    await service.grantWelcomeCredit(harness.tx as never, 'user-5');

    expect(harness.create).toHaveBeenCalledWith(
      expect.objectContaining({
        idempotencyKey: 'welcome-credit:user-5:v1',
      }),
    );
  });
});