import { Entity, PrimaryKey, Property, ManyToOne } from "@mikro-orm/core";
import { Expense } from "./Expense";
import { Member } from "./Member";

@Entity()
export class ExpenseShare {
  @PrimaryKey()
  id!: number;

  @ManyToOne(() => Expense)
  expense!: Expense;

  @ManyToOne(() => Member)
  member!: Member;

  @Property({ type: "decimal" })
  owedAmount!: string;
}
