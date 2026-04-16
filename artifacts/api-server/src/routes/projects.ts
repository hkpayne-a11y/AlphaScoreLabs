import { Router } from "express";
import { db } from "@workspace/db";
import { projectsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod/v4";
import { CreateProjectBody, UpdateProjectBody } from "@workspace/api-zod";
import { logActivity } from "../lib/activity";

const router = Router();

router.get("/projects", async (req, res) => {
  const projects = await db.select().from(projectsTable).orderBy(projectsTable.createdAt);
  res.json(projects.map(serializeProject));
});

router.post("/projects", async (req, res) => {
  const body = CreateProjectBody.parse(req.body);
  const [project] = await db.insert(projectsTable).values({
    name: body.name,
    description: body.description ?? null,
    status: body.status ?? "draft",
    comparisonEnabled: body.comparisonEnabled ?? true,
    comparisonRuleSetId: body.comparisonRuleSetId ?? null,
  }).returning();
  await logActivity("project_created", `New project "${project.name}" created`, project.name);
  res.status(201).json(serializeProject(project));
});

router.get("/projects/:id", async (req, res) => {
  const id = Number(req.params.id);
  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, id));
  if (!project) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serializeProject(project));
});

router.put("/projects/:id", async (req, res) => {
  const id = Number(req.params.id);
  const body = UpdateProjectBody.parse(req.body);
  const [project] = await db.update(projectsTable).set({
    ...body,
    updatedAt: new Date(),
  }).where(eq(projectsTable.id, id)).returning();
  if (!project) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serializeProject(project));
});

router.delete("/projects/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(projectsTable).where(eq(projectsTable.id, id));
  res.status(204).send();
});

function serializeProject(p: typeof projectsTable.$inferSelect) {
  return {
    ...p,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

export default router;
