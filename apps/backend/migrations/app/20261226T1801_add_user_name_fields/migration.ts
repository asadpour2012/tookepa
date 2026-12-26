#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/09f27b256d80d8e031bff3f00081c3462503b8b34cdaaf8af7fb977a61eb8fe4/contract';
import endContract from '../../snapshots/09f27b256d80d8e031bff3f00081c3462503b8b34cdaaf8af7fb977a61eb8fe4/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/2bc9d8a16e21e902c68ebe18f918e317d2d548510e603170e1ce7ca8f95c3326/contract';
import startContract from '../../snapshots/2bc9d8a16e21e902c68ebe18f918e317d2d548510e603170e1ce7ca8f95c3326/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('firstName', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('lastName', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
