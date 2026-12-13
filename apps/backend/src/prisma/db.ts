import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';  // default import
import { contractFromJson } from '@prisma/orm-postgres/static';
import contractJson from './contract.json' with { type: 'json' };  // توجه: with { type: 'json' }
import type { Contract } from './contract.js';

const contract = contractFromJson<Contract>(contractJson);

const db = postgres({
    contract,
    url: process.env.DATABASE_URL!,
});

export default db;