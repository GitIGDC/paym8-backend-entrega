import {
  Entity,
  PrimaryKey,
  Property,
  OneToMany,
  ManyToMany,
  Collection,
} from "@mikro-orm/core";
import { Expense } from "./Expense";
import { Member } from "./Member";

@Entity()
export class Group {
  @PrimaryKey()
  id!: number;

  @Property()
  name!: string;

  @Property({ nullable: true })
  description?: string;

  @Property()
  createdAt: Date = new Date();

  @OneToMany(() => Expense, (expense) => expense.group)
  expenses = new Collection<Expense>(this);

  // esta lista de members está mapeada por la propiedad 'groups' del Member
  // ver Member
  @ManyToMany(() => Member, (member) => member.groups)
  members = new Collection<Member>(this);
}
