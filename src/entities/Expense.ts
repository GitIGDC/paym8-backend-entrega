import { Entity, PrimaryKey, Property, ManyToOne, OneToMany, Collection } from "@mikro-orm/core";
import { Group } from "./Group";
import { Member } from "./Member";
import { ExpenseShare } from "./ExpenseShare";

@Entity()
export class Expense {
  @PrimaryKey()
  id!: number;

  @ManyToOne(() => Group)
  group!: Group;

  @Property()
  description!: string;

  @Property({ type: "decimal" })
  amount!: string; // Guardo como string para decimale s

  @ManyToOne(() => Member)
  payer!: Member;

  @Property()
  date: Date = new Date();

  @OneToMany(() => ExpenseShare, share => share.expense)
  shares = new Collection<ExpenseShare>(this);
}
