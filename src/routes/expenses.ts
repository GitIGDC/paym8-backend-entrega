import { Router } from "express";
import { RequestContext } from "@mikro-orm/core";
import { Expense } from "../entities/Expense";
import { ExpenseShare } from "../entities/ExpenseShare";
import { Group } from "../entities/Group";
import { Member } from "../entities/Member";

export const expensesRouter = Router();

/**
 * GET /expenses?groupId=1&payerId=2
 *  groupId es obligatorio
 *  payerId es opcional para filtrar por quién pagó
 */
expensesRouter.get("/", async (req, res) => {
  const em = RequestContext.getEntityManager()!;

  const groupId = req.query.groupId ? Number(req.query.groupId) : undefined;
  const payerId = req.query.payerId ? Number(req.query.payerId) : undefined;

  if (!groupId) {
    return res.status(400).json({ error: "groupId is required" });
  }

  const where: any = { group: groupId };
  if (payerId) {
    where.payer = payerId;
  }

  const expenses = await em.find(Expense, where, {
    populate: ["payer"],
    orderBy: { date: "desc" },
  });

  res.json(
    expenses.map((e) => ({
      id: e.id,
      description: e.description,
      amount: e.amount,
      payerName: e.payer?.name ?? null,
      date: e.date.toISOString(),
    }))
  );
});

/**
 * GET /expenses/:id
 * Detalle completo de un gasto, incluyendo quién debe cuánto
 */
expensesRouter.get("/:id", async (req, res) => {
  const em = RequestContext.getEntityManager()!;
  const id = Number(req.params.id);

  const expense = await em.findOne(
    Expense,
    { id },
    { populate: ["payer", "group", "shares", "shares.member"] }
  );

  if (!expense) {
    return res.status(404).json({ error: "Expense not found" });
  }

  res.json({
    id: expense.id,
    groupId: expense.group.id,
    description: expense.description,
    amount: expense.amount,
    payer: {
      id: expense.payer.id,
      name: expense.payer.name,
    },
    date: expense.date.toISOString(),
    shares: expense.shares.getItems().map((s) => ({
      memberId: s.member.id,
      memberName: s.member.name,
      owedAmount: s.owedAmount,
    })),
  });
});

/**
 * POST /expenses/split
 * crear un gasto en un grupo, dividirlo entre todos los miembros, gauradar cuanto debe cada uno. 
 */

expensesRouter.post("/split", async (req, res) => {
  const em = RequestContext.getEntityManager()!;
  const { groupId, description, amount, payerId } = req.body;

  if (!groupId || !description || !amount || !payerId) {
    return res
      .status(400)
      .json({ error: "groupId, description, amount, payerId are required" });
  }

  // Buscar grupo y miembros
  const group = await em.findOne(
    Group,
    { id: groupId },
    { populate: ["members"] }
  );
  if (!group) {
    return res.status(404).json({ error: "Group not found" });
  }

  // buscar quién pagó
  const payer = await em.findOne(Member, { id: payerId });
  if (!payer) {
    return res.status(404).json({ error: "Payer (member) not found" });
  }

  const members = group.members.getItems();
  if (members.length === 0) {
    return res.status(400).json({ error: "Group has no members" });
  }

  // crear el gasto
  const expense = new Expense();
  expense.group = group;
  expense.description = description;
  expense.amount = amount.toString(); // se gaurda como string
  expense.payer = payer;
  expense.date = new Date();

  await em.persist(expense);

  // dividir el monto en partes iguales
  const splitAmount = amount / members.length;

  for (const m of members) {
    const share = new ExpenseShare();
    share.expense = expense;
    share.member = m;
    share.owedAmount = splitAmount.toFixed(2); // "4000.00"
    em.persist(share);
    expense.shares.add(share);
  }

  await em.flush();

  res.json({
    expense: {
      id: expense.id,
      groupId: group.id,
      description: expense.description,
      amount: expense.amount,
      payerName: payer.name,
      date: expense.date.toISOString(),
    },
    shares: expense.shares.getItems().map((s) => ({
      memberId: s.member.id,
      memberName: s.member.name,
      owedAmount: s.owedAmount,
    })),
  });
});

/**
 * DELETE /expenses/:id
 * Borrar primero las deudas individuales, luego se borra el gasto. El front puede recalcular el balance del grupo
 
 */
expensesRouter.delete("/:id", async (req, res) => {
  const em = RequestContext.getEntityManager()!;
  const id = Number(req.params.id);

  // buscamos el gasto con sus shares
  const expense = await em.findOne(
    Expense,
    { id },
    { populate: ["shares"] }
  );

  if (!expense) {
    return res.status(404).json({ error: "Gasto no encontrado" });
  }

  // 1) borramos todas las shares "hijas"
  for (const share of expense.shares.getItems()) {
    await em.removeAndFlush(share);
  }

  // 2) recién ahora borramos el gasto "padre"
  await em.removeAndFlush(expense);

  return res.json({ ok: true });
});
