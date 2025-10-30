import { Router } from "express";
import { RequestContext } from "@mikro-orm/core";
import { Member } from "../entities/Member";

export const membersRouter = Router();

// GET /members -> listar todos los miembros
membersRouter.get("/", async (req, res) => {
  const em = RequestContext.getEntityManager()!;

  const members = await em.find(Member, {});
  res.json(
    members.map((m) => ({
      id: m.id,
      name: m.name,
      email: m.email ?? null,
    }))
  );
});

// POST /members -> crear un miembro
// body { "name": "Juan", "email": "juan@example.com" }
membersRouter.post("/", async (req, res) => {
  const em = RequestContext.getEntityManager()!;
  const { name, email } = req.body;

  const member = new Member();
  member.name = name;
  member.email = email ?? null;

  await em.persistAndFlush(member);

  res.json({
    id: member.id,
    name: member.name,
    email: member.email ?? null,
  });
});

