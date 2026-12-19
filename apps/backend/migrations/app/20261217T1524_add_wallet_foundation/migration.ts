#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/02842a4c8c5143e583b6ebcc930ef89e8eb0b2cb6ccb63970ac4aac6aa4961fb/contract';
import startContract from '../../snapshots/02842a4c8c5143e583b6ebcc930ef89e8eb0b2cb6ccb63970ac4aac6aa4961fb/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/2bc9d8a16e21e902c68ebe18f918e317d2d548510e603170e1ce7ca8f95c3326/contract';
import endContract from '../../snapshots/2bc9d8a16e21e902c68ebe18f918e317d2d548510e603170e1ce7ca8f95c3326/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'Wallet',
        columns: [
          col('balance', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'WalletTransaction',
        columns: [
          col('amount', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('balanceAfter', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('idempotencyKey', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('type', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('walletId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'WalletTransaction_type_check_e3a9320e',
            sql`"type" IN ('CREDIT', 'DEBIT')`,
          ),
        ],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Wallet',
        constraint: 'Wallet_userId_key',
        columns: ['userId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'WalletTransaction',
        constraint: 'WalletTransaction_idempotencyKey_key',
        columns: ['idempotencyKey'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'WalletTransaction',
        index: 'WalletTransaction_walletId_createdAt_idx_5931d2fb',
        columns: ['walletId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'WalletTransaction',
        index: 'WalletTransaction_walletId_idx_2e003173',
        columns: ['walletId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Wallet',
        foreignKey: {
          name: 'Wallet_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'WalletTransaction',
        foreignKey: {
          name: 'WalletTransaction_walletId_fkey',
          columns: ['walletId'],
          references: { schema: 'public', table: 'Wallet', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
