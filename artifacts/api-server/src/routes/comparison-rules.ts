import { Router } from "express";
import { db } from "@workspace/db";
import { comparisonRuleSetsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateComparisonRuleSetBody, UpdateComparisonRuleSetBody } from "@workspace/api-zod";

const router = Router();

router.get("/comparison-rules", async (req, res) => {
  const rules = await db.select().from(comparisonRuleSetsTable).orderBy(comparisonRuleSetsTable.createdAt);
  res.json(rules.map(serializeRuleSet));
});

router.post("/comparison-rules", async (req, res) => {
  const body = CreateComparisonRuleSetBody.parse(req.body);
  const [rule] = await db.insert(comparisonRuleSetsTable).values({
    name: body.name,
    comparisonGroupSource: body.comparisonGroupSource ?? "cohort",
    metricType: body.metricType ?? "average",
    positiveVarianceThreshold: body.positiveVarianceThreshold.toString(),
    negativeVarianceThreshold: body.negativeVarianceThreshold.toString(),
    onParToleranceBand: body.onParToleranceBand.toString(),
    minimumGroupSize: body.minimumGroupSize,
    enableHiddenStrength: body.enableHiddenStrength ?? true,
    enableBlindSpot: body.enableBlindSpot ?? true,
    enableEmerging: body.enableEmerging ?? true,
    enableDevelopmentRisk: body.enableDevelopmentRisk ?? true,
    enableAligned: body.enableAligned ?? true,
    applyAtSkillLevel: body.applyAtSkillLevel ?? true,
    applyAtClusterLevel: body.applyAtClusterLevel ?? true,
    applyAtOverallLevel: body.applyAtOverallLevel ?? true,
    isActive: body.isActive ?? true,
  }).returning();
  res.status(201).json(serializeRuleSet(rule));
});

router.get("/comparison-rules/:id", async (req, res) => {
  const id = Number(req.params.id);
  const [rule] = await db.select().from(comparisonRuleSetsTable).where(eq(comparisonRuleSetsTable.id, id));
  if (!rule) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serializeRuleSet(rule));
});

router.put("/comparison-rules/:id", async (req, res) => {
  const id = Number(req.params.id);
  const body = UpdateComparisonRuleSetBody.parse(req.body);
  const updateData: Record<string, unknown> = { ...body, updatedAt: new Date() };
  if (body.positiveVarianceThreshold !== undefined) updateData.positiveVarianceThreshold = body.positiveVarianceThreshold.toString();
  if (body.negativeVarianceThreshold !== undefined) updateData.negativeVarianceThreshold = body.negativeVarianceThreshold.toString();
  if (body.onParToleranceBand !== undefined) updateData.onParToleranceBand = body.onParToleranceBand.toString();
  const [rule] = await db.update(comparisonRuleSetsTable).set(updateData).where(eq(comparisonRuleSetsTable.id, id)).returning();
  if (!rule) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serializeRuleSet(rule));
});

router.delete("/comparison-rules/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(comparisonRuleSetsTable).where(eq(comparisonRuleSetsTable.id, id));
  res.status(204).send();
});

function serializeRuleSet(r: typeof comparisonRuleSetsTable.$inferSelect) {
  return {
    ...r,
    positiveVarianceThreshold: Number(r.positiveVarianceThreshold),
    negativeVarianceThreshold: Number(r.negativeVarianceThreshold),
    onParToleranceBand: Number(r.onParToleranceBand),
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

export default router;
