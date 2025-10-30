import {
  Entity,
  PrimaryKey,
  Property,
  ManyToMany,
  OneToMany,
  Collection,
} from "@mikro-orm/core";
import { Group } from "./Group";
import { Expense } from "./Expense";
import { ExpenseShare } from "./ExpenseShare";

@Entity()
export class Member {
  @PrimaryKey()
  id!: number;

  @Property()
  name!: string;

  @Property({ nullable: true })
  email?: string;

  @Property()
  createdAt: Date = new Date();

  // aca member es owner
  // owner: true = este lado maneja la tabla intermedia Group<->Member
  @ManyToMany(() => Group, (group) => group.members, { owner: true })
  groups = new Collection<Group>(this);

  @OneToMany(() => Expense, (expense) => expense.payer)
  paidExpenses = new Collection<Expense>(this);

  @OneToMany(() => ExpenseShare, (share) => share.member)
  shares = new Collection<ExpenseShare>(this);
}

