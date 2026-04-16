import { Router } from "express";
import { db } from "@workspace/db";
import { assessmentsTable, projectsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateAssessmentBody, UpdateAssessmentBody } from "@workspace/api-zod";
import { logActivity } from "../lib/activity";

const router = Router();

router.get("/assessments", async (req, res) => {
  const assessments = await db.select().from(assessmentsTable).orderBy(assessmentsTable.createdAt);
  res.json(assessments.map(serializeAssessment));
});

router.post("/assessments", async (req, res) => {
  const body = CreateAssessmentBody.parse(req.body);
  const [assessment] = await db.insert(assessmentsTable).values({
    projectId: body.projectId,
    subjectName: body.subjectName,
    subjectRole: body.subjectRole ?? null,
    subjectUnit: body.subjectUnit ?? null,
    subjectGeography: body.subjectGeography ?? null,
    cohort: body.cohort ?? null,
    status: body.status ?? "draft",
  }).returning();
  await logActivity("assessment_created", `Assessment for "${assessment.subjectName}" created`, assessment.subjectName);
  res.status(201).json(serializeAssessment(assessment));
});

router.get("/assessments/:id", async (req, res) => {
  const id = Number(req.params.id);
  const [assessment] = await db.select().from(assessmentsTable).where(eq(assessmentsTable.id, id));
  if (!assessment) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serializeAssessment(assessment));
});

router.put("/assessments/:id", async (req, res) => {
  const id = Number(req.params.id);
  const body = UpdateAssessmentBody.parse(req.body);
  const [assessment] = await db.update(assessmentsTable).set({
    ...body,
    overallScore: body.overallScore?.toString() ?? null,
    updatedAt: new Date(),
  }).where(eq(assessmentsTable.id, id)).returning();
  if (!assessment) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serializeAssessment(assessment));
});

router.delete("/assessments/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(assessmentsTable).where(eq(assessmentsTable.id, id));
  res.status(204).send();
});

router.get("/projects/:id/assessments", async (req, res) => {
  const id = Number(req.params.id);
  const assessments = await db.select().from(assessmentsTable).where(eq(assessmentsTable.projectId, id));
  res.json(assessments.map(serializeAssessment));
});

function serializeAssessment(a: typeof assessmentsTable.$inferSelect) {
  return {
    ...a,
    overallScore: a.overallScore !== null ? Number(a.overallScore) : null,
    createdAt: a.createdAt.toISOString(),
    updatedAt: a.updatedAt.toISOString(),
  };
}

export default router;
