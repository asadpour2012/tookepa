import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WalletService } from './wallet.service.js';

const originalInitialCredit = process.env.WALLET_INITIAL_CREDIT_TOMAN;

function createTransactionHarness(walletResult = { id: 'wallet-1' }) {
  const upsert = vi.fn().mockResolvedValue(walletResult);
  const walletLock = vi.fn().mockResolvedValue(walletResult);
  const walletWhere = vi.fn().mockReturnValue({
    forUpdate: () => ({ first: walletLock }),
  });
  const transactionLookup = vi.fn().mockResolvedValue(undefined);
  const transactionWhere = vi.fn().mockReturnValue({
    first: transactionLookup,
  });
  const create = vi.fn().mockResolvedValue({ id: 'transaction-1' });

  const tx = {
    orm: {
      public: {
        Wallet: { upsert, where: walletWhere },
        WalletTransaction: {
          where: transactionWhere,
          create,
        },
      },
    },
  };

  return {
    tx,
    upsert,
    walletLock,
    walletWhere,
    transactionLookup,
    transactionWhere,
    create,
  };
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

  it('locks the wallet before checking and creating the welcome-credit transaction', async () => {
    const harness = createTransactionHarness();

    await service.grantWelcomeCredit(harness.tx as never, 'user-5');

    expect(harness.walletWhere).toHaveBeenCalledWith({ id: 'wallet-1' });
    expect(harness.walletLock).toHaveBeenCalledOnce();
    expect(harness.transactionWhere).toHaveBeenCalledWith({
      idempotencyKey: 'welcome-credit:user-5:v1',
    });
    expect(harness.transactionLookup).toHaveBeenCalledOnce();
    expect(harness.create).toHaveBeenCalledOnce();
  });

  it('does not create a duplicate transaction when the idempotency key already exists', async () => {
    const harness = createTransactionHarness();
    harness.transactionLookup.mockResolvedValue({ id: 'existing-transaction' });

    await service.grantWelcomeCredit(harness.tx as never, 'user-5');

    expect(harness.walletLock).toHaveBeenCalledOnce();
    expect(harness.transactionLookup).toHaveBeenCalledOnce();
    expect(harness.create).not.toHaveBeenCalled();
  });

  it('does not create a transaction when the wallet cannot be locked', async () => {
    const harness = createTransactionHarness();
    harness.walletLock.mockResolvedValue(undefined);

    await expect(
      service.grantWelcomeCredit(harness.tx as never, 'user-6'),
    ).rejects.toThrow(
      'Wallet could not be locked before granting welcome credit.',
    );

    expect(harness.transactionWhere).not.toHaveBeenCalled();
    expect(harness.create).not.toHaveBeenCalled();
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