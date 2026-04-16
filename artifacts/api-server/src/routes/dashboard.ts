import { Router } from "express";
import { db } from "@workspace/db";
import { projectsTable, assessmentsTable, scorecardsTable, skillScoresTable, activityLogTable } from "@workspace/db";
import { eq, count, avg, desc, sql } from "drizzle-orm";

const router = Router();

router.get("/dashboard/summary", async (req, res) => {
  const [totalProjectsRow] = await db.select({ count: count() }).from(projectsTable);
  const [activeProjectsRow] = await db.select({ count: count() }).from(projectsTable).where(eq(projectsTable.status, "active"));
  const [totalAssessmentsRow] = await db.select({ count: count() }).from(assessmentsTable);
  const [completedAssessmentsRow] = await db.select({ count: count() }).from(assessmentsTable).where(eq(assessmentsTable.status, "complete"));
  const [totalScorecardsRow] = await db.select({ count: count() }).from(scorecardsTable);
  const [avgScoreRow] = await db.select({ avg: avg(assessmentsTable.overallScore) }).from(assessmentsTable).where(sql`${assessmentsTable.overallScore} IS NOT NULL`);

  // Insight tag counts
  const hiddenStrengthRow = await db.select({ count: count() }).from(skillScoresTable).where(eq(skillScoresTable.insightTag, "Hidden Strength"));
  const blindSpotRow = await db.select({ count: count() }).from(skillScoresTable).where(eq(skillScoresTable.insightTag, "Blind Spot"));
  const alignedRow = await db.select({ count: count() }).from(skillScoresTable).where(eq(skillScoresTable.insightTag, "Aligned"));
  const emergingRow = await db.select({ count: count() }).from(skillScoresTable).where(eq(skillScoresTable.insightTag, "Emerging Differentiator"));
  const devRiskRow = await db.select({ count: count() }).from(skillScoresTable).where(eq(skillScoresTable.insightTag, "Development Risk Area"));

  res.json({
    totalProjects: Number(totalProjectsRow?.count ?? 0),
    activeProjects: Number(activeProjectsRow?.count ?? 0),
    totalAssessments: Number(totalAssessmentsRow?.count ?? 0),
    completedAssessments: Number(completedAssessmentsRow?.count ?? 0),
    totalScorecards: Number(totalScorecardsRow?.count ?? 0),
    averageOverallScore: avgScoreRow?.avg !== null ? Number(avgScoreRow?.avg) : null,
    hiddenStrengthCount: Number(hiddenStrengthRow[0]?.count ?? 0),
    blindSpotCount: Number(blindSpotRow[0]?.count ?? 0),
    alignedCount: Number(alignedRow[0]?.count ?? 0),
    emergingDifferentiatorCount: Number(emergingRow[0]?.count ?? 0),
    developmentRiskCount: Number(devRiskRow[0]?.count ?? 0),
  });
});

router.get("/dashboard/recent-activity", async (req, res) => {
  const items = await db.select().from(activityLogTable).orderBy(desc(activityLogTable.createdAt)).limit(20);
  res.json(items.map(i => ({ ...i, createdAt: i.createdAt.toISOString() })));
});

router.get("/dashboard/insight-distribution", async (req, res) => {
  const tags = ["Hidden Strength", "Blind Spot", "Aligned", "Emerging Differentiator", "Development Risk Area"];
  const results = await Promise.all(tags.map(tag =>
    db.select({ count: count() }).from(skillScoresTable).where(eq(skillScoresTable.insightTag, tag))
  ));

  const hiddenStrength = Number(results[0][0]?.count ?? 0);
  const blindSpot = Number(results[1][0]?.count ?? 0);
  const aligned = Number(results[2][0]?.count ?? 0);
  const emergingDifferentiator = Number(results[3][0]?.count ?? 0);
  const developmentRisk = Number(results[4][0]?.count ?? 0);
  const total = hiddenStrength + blindSpot + aligned + emergingDifferentiator + developmentRisk;

  res.json({ hiddenStrength, blindSpot, aligned, emergingDifferentiator, developmentRisk, total });
});

router.get("/dashboard/top-performers", async (req, res) => {
  const performers = await db.select({
    assessmentId: assessmentsTable.id,
    subjectName: assessmentsTable.subjectName,
    subjectRole: assessmentsTable.subjectRole,
    overallScore: assessmentsTable.overallScore,
    projectName: projectsTable.name,
  })
  .from(assessmentsTable)
  .innerJoin(projectsTable, eq(assessmentsTable.projectId, projectsTable.id))
  .where(sql`${assessmentsTable.overallScore} IS NOT NULL`)
  .orderBy(desc(assessmentsTable.overallScore))
  .limit(10);

  res.json(performers.map(p => ({
    assessmentId: p.assessmentId,
    subjectName: p.subjectName,
    subjectRole: p.subjectRole,
    projectName: p.projectName,
    overallScore: Number(p.overallScore),
    overallGroupAverage: null,
    insightTag: null,
    comparisonLabel: null,
  })));
});

export default router;
