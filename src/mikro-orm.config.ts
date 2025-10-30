import 'dotenv/config';
import { defineConfig } from '@mikro-orm/mysql';
import { Group } from './entities/Group';
import { Member } from './entities/Member';
import { Expense } from './entities/Expense';
import { ExpenseShare } from './entities/ExpenseShare';

export default defineConfig({
  entities: [Group, Member, Expense, ExpenseShare],
  host: process.env.DB_HOST ?? '127.0.0.1',
  port: Number(process.env.DB_PORT ?? 3306),
  dbName: process.env.DB_NAME ?? 'paym8',
  user: process.env.DB_USER ?? 'root',
  password: process.env.DB_PASS ?? '',
  // debug: true,
});




