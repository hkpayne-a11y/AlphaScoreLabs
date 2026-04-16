import { Router } from "express";
import { db } from "@workspace/db";
import { skillsTable, skillClustersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateSkillBody, UpdateSkillBody, CreateSkillClusterBody, UpdateSkillClusterBody } from "@workspace/api-zod";

const router = Router();

router.get("/skill-clusters", async (req, res) => {
  const clusters = await db.select().from(skillClustersTable).orderBy(skillClustersTable.id);
  const skills = await db.select().from(skillsTable).orderBy(skillsTable.id);
  const result = clusters.map(c => ({
    ...serializeCluster(c),
    skills: skills.filter(s => s.clusterId === c.id).map(serializeSkill),
  }));
  res.json(result);
});

router.post("/skill-clusters", async (req, res) => {
  const body = CreateSkillClusterBody.parse(req.body);
  const [cluster] = await db.insert(skillClustersTable).values({
    name: body.name,
    description: body.description ?? null,
    weight: body.weight.toString(),
  }).returning();
  res.status(201).json({ ...serializeCluster(cluster), skills: [] });
});

router.get("/skill-clusters/:id", async (req, res) => {
  const id = Number(req.params.id);
  const [cluster] = await db.select().from(skillClustersTable).where(eq(skillClustersTable.id, id));
  if (!cluster) { res.status(404).json({ error: "Not found" }); return; }
  const skills = await db.select().from(skillsTable).where(eq(skillsTable.clusterId, id));
  res.json({ ...serializeCluster(cluster), skills: skills.map(serializeSkill) });
});

router.put("/skill-clusters/:id", async (req, res) => {
  const id = Number(req.params.id);
  const body = UpdateSkillClusterBody.parse(req.body);
  const updateData: Record<string, unknown> = {};
  if (body.name !== undefined) updateData.name = body.name;
  if (body.description !== undefined) updateData.description = body.description;
  if (body.weight !== undefined) updateData.weight = body.weight.toString();
  const [cluster] = await db.update(skillClustersTable).set(updateData).where(eq(skillClustersTable.id, id)).returning();
  if (!cluster) { res.status(404).json({ error: "Not found" }); return; }
  const skills = await db.select().from(skillsTable).where(eq(skillsTable.clusterId, id));
  res.json({ ...serializeCluster(cluster), skills: skills.map(serializeSkill) });
});

router.delete("/skill-clusters/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(skillClustersTable).where(eq(skillClustersTable.id, id));
  res.status(204).send();
});

router.get("/skills", async (req, res) => {
  const skills = await db.select().from(skillsTable).orderBy(skillsTable.id);
  res.json(skills.map(serializeSkill));
});

router.post("/skills", async (req, res) => {
  const body = CreateSkillBody.parse(req.body);
  const [skill] = await db.insert(skillsTable).values({
    clusterId: body.clusterId,
    name: body.name,
    description: body.description ?? null,
    maxScore: body.maxScore.toString(),
    weight: body.weight.toString(),
  }).returning();
  res.status(201).json(serializeSkill(skill));
});

router.get("/skills/:id", async (req, res) => {
  const id = Number(req.params.id);
  const [skill] = await db.select().from(skillsTable).where(eq(skillsTable.id, id));
  if (!skill) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serializeSkill(skill));
});

router.put("/skills/:id", async (req, res) => {
  const id = Number(req.params.id);
  const body = UpdateSkillBody.parse(req.body);
  const updateData: Record<string, unknown> = {};
  if (body.name !== undefined) updateData.name = body.name;
  if (body.description !== undefined) updateData.description = body.description;
  if (body.maxScore !== undefined) updateData.maxScore = body.maxScore.toString();
  if (body.weight !== undefined) updateData.weight = body.weight.toString();
  const [skill] = await db.update(skillsTable).set(updateData).where(eq(skillsTable.id, id)).returning();
  if (!skill) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serializeSkill(skill));
});

router.delete("/skills/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(skillsTable).where(eq(skillsTable.id, id));
  res.status(204).send();
});

function serializeCluster(c: typeof skillClustersTable.$inferSelect) {
  return { ...c, weight: Number(c.weight) };
}

function serializeSkill(s: typeof skillsTable.$inferSelect) {
  return { ...s, maxScore: Number(s.maxScore), weight: Number(s.weight) };
}

export default router;
