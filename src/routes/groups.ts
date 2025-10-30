import { Router } from "express";
import { RequestContext } from "@mikro-orm/core";
import { Group } from "../entities/Group";
import { Expense } from "../entities/Expense";
import { Member } from "../entities/Member";

export const groupsRouter = Router();

// GET /groups -> listar todos los grupos con contadores
groupsRouter.get("/", async (req, res) => {
  const em = RequestContext.getEntityManager()!;

  const groups = await em.find(
    Group,
    {},
    {
      populate: ["members", "expenses"],
    }
  );

  res.json(
    groups.map((g) => ({
      id: g.id,
      name: g.name,
      description: g.description ?? null,
      membersCount: g.members.length,
      expensesCount: g.expenses.length,
    }))
  );
});

// POST /groups
// body: { "name": "Viaje", "description": "Bariloche", "memberIds": [1,2,3] }
groupsRouter.post("/", async (req, res) => {
  const em = RequestContext.getEntityManager()!;
  const { name, description, memberIds } = req.body;

  const group = new Group();
  group.name = name;
  group.description = description ?? null;

  // asociar miembros iniciales
  if (Array.isArray(memberIds) && memberIds.length > 0) {
    const members = await em.find(Member, { id: memberIds });
    members.forEach((m) => {
      group.members.add(m);
    });
  }

  await em.persistAndFlush(group);

  res.json({
    id: group.id,
    name: group.name,
    description: group.description ?? null,
  });
});

// GET /groups/:id -> detalle de un grupo con miembros y gastos resumidos
groupsRouter.get("/:id", async (req, res) => {
  const em = RequestContext.getEntityManager()!;
  const id = Number(req.params.id);

  const group = await em.findOne(
    Group,
    { id },
    { populate: ["members", "expenses", "expenses.payer"] }
  );

  if (!group) {
    return res.status(404).json({ error: "Group not found" });
  }

  res.json({
    id: group.id,
    name: group.name,
    description: group.description ?? null,

    members: group.members.getItems().map((m) => ({
      id: m.id,
      name: m.name,
      email: m.email ?? null,
    })),

    expenses: group.expenses.getItems().map((e) => ({
      id: e.id,
      description: e.description,
      amount: e.amount,
      payerName: e.payer?.name ?? null,
      date: e.date.toISOString(),
    })),
  });
});
// PUT /groups/:id
// renombrar el grupo y/o cambiar la descripción
groupsRouter.put("/:id", async (req, res) => {
  const em = RequestContext.getEntityManager()!;
  const groupId = Number(req.params.id);
  const { name, description } = req.body;

  const group = await em.findOne(Group, { id: groupId }, { populate: ["members"] });
  if (!group) {
    return res.status(404).json({ error: "Group not found" });
  }

  // si vino name en el body, lo actualizamos
  if (name !== undefined) {
    group.name = name;
  }
  // si vino description en el body, la actualizamos
  if (description !== undefined) {
    group.description = description;
  }

  await em.flush();

  return res.json({
    id: group.id,
    name: group.name,
    description: group.description,
    membersCount: group.members.length,
  });
});

// DELETE /groups/:id
// Intenta borrar el grupo completo
groupsRouter.delete("/:id", async (req, res) => {
  const em = RequestContext.getEntityManager()!;
  const groupId = Number(req.params.id);

  const group = await em.findOne(Group, { id: groupId });
  if (!group) {
    return res.status(404).json({ error: "Group not found" });
  }

  try {
    await em.removeAndFlush(group);
  } catch (err) {
    // Si hay gastos asociados, MySQL podría quejarse por FK (ya me pasó)
    // borrar primero los expenses de ese grupo.
    console.error("No se pudo borrar el grupo por dependencias:", err);
    return res.status(400).json({
      error:
        "No se pudo borrar el grupo. Probablemente tiene gastos asociados. Borrá los gastos primero.",
    });
  }

  return res.json({ success: true });
});
