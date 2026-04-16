import { Router } from "express";
import { db } from "@workspace/db";
import { scorecardsTable, skillScoresTable, skillsTable, skillClustersTable, assessmentsTable, comparisonRuleSetsTable, projectsTable } from "@workspace/db";
import { eq, and, avg, sql } from "drizzle-orm";
import { CreateScorecardBody, UpsertSkillScoreBody } from "@workspace/api-zod";
import { logActivity } from "../lib/activity";

const router = Router();

router.get("/scorecards", async (req, res) => {
  const scorecards = await db.select().from(scorecardsTable).orderBy(scorecardsTable.createdAt);
  res.json(scorecards.map(serializeScorecard));
});

router.post("/scorecards", async (req, res) => {
  const body = CreateScorecardBody.parse(req.body);
  const [scorecard] = await db.insert(scorecardsTable).values({
    assessmentId: body.assessmentId,
    assessorType: body.assessorType,
    assessorName: body.assessorName ?? null,
    status: "draft",
  }).returning();
  await logActivity("scorecard_submitted", `Scorecard created for assessment #${body.assessmentId}`, `Assessment #${body.assessmentId}`);
  res.status(201).json(serializeScorecard(scorecard));
});

router.get("/scorecards/:id", async (req, res) => {
  const id = Number(req.params.id);
  const [scorecard] = await db.select().from(scorecardsTable).where(eq(scorecardsTable.id, id));
  if (!scorecard) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serializeScorecard(scorecard));
});

router.get("/scorecards/:id/scores", async (req, res) => {
  const id = Number(req.params.id);
  const [scorecard] = await db.select().from(scorecardsTable).where(eq(scorecardsTable.id, id));
  if (!scorecard) { res.status(404).json({ error: "Not found" }); return; }

  // Get the comparison rule set from project if enabled
  const [assessment] = await db.select().from(assessmentsTable).where(eq(assessmentsTable.id, scorecard.assessmentId));
  let ruleSet = null;
  if (assessment) {
    const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, assessment.projectId));
    if (project?.comparisonEnabled && project.comparisonRuleSetId) {
      const [rs] = await db.select().from(comparisonRuleSetsTable).where(eq(comparisonRuleSetsTable.id, project.comparisonRuleSetId));
      ruleSet = rs;
    }
  }

  const scores = await db.select({
    score: skillScoresTable,
    skill: skillsTable,
    cluster: skillClustersTable,
  })
  .from(skillScoresTable)
  .innerJoin(skillsTable, eq(skillScoresTable.skillId, skillsTable.id))
  .innerJoin(skillClustersTable, eq(skillsTable.clusterId, skillClustersTable.id))
  .where(eq(skillScoresTable.scorecardId, id));

  // Compute group averages per skill (across all scorecards for assessments in same cohort)
  const groupAveragesMap = new Map<number, number>();
  if (assessment?.cohort) {
    const cohortAssessments = await db.select().from(assessmentsTable)
      .where(and(eq(assessmentsTable.cohort, assessment.cohort), eq(assessmentsTable.projectId, assessment.projectId)));
    const cohortIds = cohortAssessments.map(a => a.id);
    if (cohortIds.length >= (ruleSet ? Number(ruleSet.minimumGroupSize) : 3)) {
      const cohortScorecards = await db.select().from(scorecardsTable)
        .where(sql`${scorecardsTable.assessmentId} = ANY(${sql.raw(`ARRAY[${cohortIds.join(",")}]::int[]`)})`);
      const cohortScorecardIds = cohortScorecards.map(s => s.id);
      if (cohortScorecardIds.length > 0) {
        const groupAvgs = await db.select({
          skillId: skillScoresTable.skillId,
          avg: avg(skillScoresTable.score),
        })
        .from(skillScoresTable)
        .where(sql`${skillScoresTable.scorecardId} = ANY(${sql.raw(`ARRAY[${cohortScorecardIds.join(",")}]::int[]`)})`)
        .groupBy(skillScoresTable.skillId);
        groupAvgs.forEach(g => {
          if (g.avg !== null) groupAveragesMap.set(g.skillId, Number(g.avg));
        });
      }
    }
  }

  const posThreshold = ruleSet ? Number(ruleSet.positiveVarianceThreshold) : 0.3;
  const negThreshold = ruleSet ? Number(ruleSet.negativeVarianceThreshold) : 0.3;

  const enrichedScores = scores.map(({ score, skill, cluster }) => {
    const groupAvg = groupAveragesMap.get(skill.id) ?? null;
    const variance = groupAvg !== null ? Number(score.score) - groupAvg : null;
    let comparisonLabel: string | null = null;
    let insightTag: string | null = null;
    let insightExplanation: string | null = null;

    if (groupAvg !== null && variance !== null && ruleSet?.applyAtSkillLevel) {
      if (variance > posThreshold) {
        comparisonLabel = "Above Group Average";
        if (ruleSet.enableHiddenStrength) {
          insightTag = "Hidden Strength";
          insightExplanation = `Performance is materially above the cohort average by ${variance.toFixed(2)} points, suggesting an area of genuine strength.`;
        }
      } else if (variance < -negThreshold) {
        comparisonLabel = "Below Group Average";
        if (ruleSet.enableBlindSpot) {
          insightTag = "Blind Spot";
          insightExplanation = `Performance is materially below the cohort average by ${Math.abs(variance).toFixed(2)} points, suggesting a potential development area.`;
        }
      } else {
        comparisonLabel = "On Par with Group Average";
        if (ruleSet.enableAligned) {
          insightTag = "Aligned";
          insightExplanation = `Performance is broadly in line with the peer benchmark.`;
        }
      }
    }

    return {
      id: score.id,
      skillId: skill.id,
      skillName: skill.name,
      clusterId: cluster.id,
      clusterName: cluster.name,
      score: Number(score.score),
      maxScore: Number(skill.maxScore),
      notes: score.notes,
      groupAverage: groupAvg,
      variance,
      comparisonLabel,
      insightTag,
      insightExplanation,
      ruleTriggered: ruleSet?.name ?? null,
    };
  });

  // Compute cluster scores
  const clusterMap = new Map<number, { name: string; scores: number[]; maxScores: number[]; groupAvgs: number[] }>();
  enrichedScores.forEach(s => {
    if (!clusterMap.has(s.clusterId)) {
      clusterMap.set(s.clusterId, { name: s.clusterName, scores: [], maxScores: [], groupAvgs: [] });
    }
    const c = clusterMap.get(s.clusterId)!;
    c.scores.push(s.score);
    c.maxScores.push(s.maxScore);
    if (s.groupAverage !== null) c.groupAvgs.push(s.groupAverage);
  });

  const clusterScores = Array.from(clusterMap.entries()).map(([clusterId, data]) => {
    const score = data.scores.reduce((a, b) => a + b, 0);
    const maxScore = data.maxScores.reduce((a, b) => a + b, 0);
    const percentage = maxScore > 0 ? (score / maxScore) * 100 : 0;
    const groupAvg = data.groupAvgs.length > 0 ? data.groupAvgs.reduce((a, b) => a + b, 0) : null;
    const groupAvgPercentage = groupAvg !== null && maxScore > 0 ? (groupAvg / maxScore) * 100 : null;
    const variance = groupAvg !== null ? score - groupAvg : null;

    let comparisonLabel: string | null = null;
    let insightTag: string | null = null;

    if (variance !== null && ruleSet?.applyAtClusterLevel) {
      const scaledPos = posThreshold * data.maxScores.length;
      const scaledNeg = negThreshold * data.maxScores.length;
      if (variance > scaledPos) {
        comparisonLabel = "Above Group Average";
        insightTag = ruleSet.enableEmerging ? "Emerging Differentiator" : (ruleSet.enableHiddenStrength ? "Hidden Strength" : null);
      } else if (variance < -scaledNeg) {
        comparisonLabel = "Below Group Average";
        insightTag = ruleSet.enableDevelopmentRisk ? "Development Risk Area" : (ruleSet.enableBlindSpot ? "Blind Spot" : null);
      } else {
        comparisonLabel = "On Par with Group Average";
        insightTag = ruleSet.enableAligned ? "Aligned" : null;
      }
    }

    return {
      clusterId,
      clusterName: data.name,
      score,
      maxScore,
      percentage: Math.round(percentage * 10) / 10,
      groupAverage: groupAvg,
      groupAveragePercentage: groupAvgPercentage !== null ? Math.round(groupAvgPercentage * 10) / 10 : null,
      variance,
      comparisonLabel,
      insightTag,
    };
  });

  // Overall score
  const allScores = enrichedScores.map(s => s.score);
  const allMax = enrichedScores.map(s => s.maxScore);
  const overallScore = allMax.length > 0 ? allScores.reduce((a, b) => a + b, 0) / allMax.reduce((a, b) => a + b, 0) * (allMax.length > 0 ? allMax[0] : 5) : null;
  const overallGroupAvg = enrichedScores.filter(s => s.groupAverage !== null).length > 0
    ? enrichedScores.filter(s => s.groupAverage !== null).reduce((a, s) => a + (s.groupAverage! / s.maxScore * 5), 0) / enrichedScores.filter(s => s.groupAverage !== null).length
    : null;
  const overallVariance = overallScore !== null && overallGroupAvg !== null ? overallScore - overallGroupAvg : null;

  let overallComparisonLabel: string | null = null;
  let overallInsightTag: string | null = null;
  if (overallVariance !== null && ruleSet?.applyAtOverallLevel) {
    if (overallVariance > posThreshold) {
      overallComparisonLabel = "Above Group Average";
      overallInsightTag = ruleSet.enableHiddenStrength ? "Hidden Strength" : null;
    } else if (overallVariance < -negThreshold) {
      overallComparisonLabel = "Below Group Average";
      overallInsightTag = ruleSet.enableBlindSpot ? "Blind Spot" : null;
    } else {
      overallComparisonLabel = "On Par with Group Average";
      overallInsightTag = ruleSet.enableAligned ? "Aligned" : null;
    }
  }

  res.json({
    scorecard: serializeScorecard(scorecard),
    skillScores: enrichedScores,
    clusterScores,
    overallScore: overallScore !== null ? Math.round(overallScore * 100) / 100 : null,
    overallGroupAverage: overallGroupAvg !== null ? Math.round(overallGroupAvg * 100) / 100 : null,
    overallVariance: overallVariance !== null ? Math.round(overallVariance * 100) / 100 : null,
    overallComparisonLabel,
    overallInsightTag,
  });
});

router.post("/scorecards/:id/scores", async (req, res) => {
  const scorecardId = Number(req.params.id);
  const body = UpsertSkillScoreBody.parse(req.body);

  const existing = await db.select().from(skillScoresTable)
    .where(and(eq(skillScoresTable.scorecardId, scorecardId), eq(skillScoresTable.skillId, body.skillId)));

  let result;
  if (existing.length > 0) {
    [result] = await db.update(skillScoresTable).set({
      score: body.score.toString(),
      notes: body.notes ?? null,
    }).where(and(eq(skillScoresTable.scorecardId, scorecardId), eq(skillScoresTable.skillId, body.skillId))).returning();
  } else {
    [result] = await db.insert(skillScoresTable).values({
      scorecardId,
      skillId: body.skillId,
      score: body.score.toString(),
      notes: body.notes ?? null,
    }).returning();
  }
  await logActivity("score_updated", `Score updated for scorecard #${scorecardId}`, `Scorecard #${scorecardId}`);
  res.json({ ...result, score: Number(result.score) });
});

function serializeScorecard(s: typeof scorecardsTable.$inferSelect) {
  return { ...s, createdAt: s.createdAt.toISOString() };
}

export default router;
