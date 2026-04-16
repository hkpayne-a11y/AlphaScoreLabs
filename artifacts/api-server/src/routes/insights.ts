import { Router } from "express";
import { db } from "@workspace/db";
import { scorecardsTable, skillScoresTable, skillsTable, skillClustersTable, assessmentsTable, projectsTable, comparisonRuleSetsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import OpenAI from "openai";
import { GenerateInsightNarrativeBody } from "@workspace/api-zod";
import { logActivity } from "../lib/activity";

const router = Router();

const openai = new OpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
});

router.post("/insights/generate", async (req, res) => {
  const body = GenerateInsightNarrativeBody.parse(req.body);
  const { scorecardId } = body;

  const [scorecard] = await db.select().from(scorecardsTable).where(eq(scorecardsTable.id, scorecardId));
  if (!scorecard) { res.status(404).json({ error: "Scorecard not found" }); return; }

  const [assessment] = await db.select().from(assessmentsTable).where(eq(assessmentsTable.id, scorecard.assessmentId));
  let ruleSetName = "default";
  if (assessment) {
    const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, assessment.projectId));
    if (project?.comparisonRuleSetId) {
      const [rs] = await db.select().from(comparisonRuleSetsTable).where(eq(comparisonRuleSetsTable.id, project.comparisonRuleSetId));
      if (rs) ruleSetName = rs.name;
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
  .where(eq(skillScoresTable.scorecardId, scorecardId));

  if (scores.length === 0) {
    res.json({
      scorecardId,
      narrative: "No scores have been recorded for this scorecard yet. Please add skill scores before generating a narrative.",
      keyStrengths: [],
      developmentAreas: [],
      insightTags: [],
      generatedAt: new Date().toISOString(),
    });
    return;
  }

  const subjectName = assessment?.subjectName ?? "the individual";
  const subjectRole = assessment?.subjectRole ?? "";

  const scoreLines = scores.map(({ score, skill, cluster }) => {
    const pct = Math.round((Number(score.score) / Number(skill.maxScore)) * 100);
    let line = `- ${skill.name} (${cluster.name}): ${score.score}/${skill.maxScore} (${pct}%)`;
    if (score.insightTag) line += ` [${score.insightTag}]`;
    if (score.comparisonLabel) line += ` - ${score.comparisonLabel}`;
    if (score.groupAverage) line += ` (Group avg: ${score.groupAverage})`;
    return line;
  });

  const insightTags = [...new Set(scores.filter(s => s.score.insightTag).map(s => s.score.insightTag!))];

  const prompt = `You are an expert HR analyst and talent development advisor. Generate a concise, balanced, evidence-based development narrative for the following performance assessment.

Subject: ${subjectName}${subjectRole ? ` (${subjectRole})` : ""}
Assessor type: ${scorecard.assessorType}
Comparison rule set: ${ruleSetName}

Skill Scores with Peer Comparison:
${scoreLines.join("\n")}

Insight classifications found: ${insightTags.length > 0 ? insightTags.join(", ") : "None"}

Write a 3-4 sentence professional narrative that:
1. Opens with an overall summary of performance
2. Highlights specific Hidden Strengths (skills well above peer average) if present
3. Addresses Blind Spots or Development Risk Areas (skills below peer average) in a constructive, balanced way
4. Closes with a forward-looking development recommendation

Format your response as JSON with these fields:
{
  "narrative": "3-4 sentence narrative",
  "keyStrengths": ["strength 1", "strength 2"],
  "developmentAreas": ["area 1", "area 2"]
}

Be specific, use the skill names, and reference the peer comparison data. Tone: professional, balanced, evidence-based. Do not be overly positive or negative.`;

  const completion = await openai.chat.completions.create({
    model: "gpt-5-mini",
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_object" },
  });

  let narrative = "Unable to generate narrative at this time.";
  let keyStrengths: string[] = [];
  let developmentAreas: string[] = [];

  const content = completion.choices[0]?.message?.content;
  if (content) {
    try {
      const parsed = JSON.parse(content);
      narrative = parsed.narrative ?? narrative;
      keyStrengths = parsed.keyStrengths ?? [];
      developmentAreas = parsed.developmentAreas ?? [];
    } catch {
      narrative = content;
    }
  }

  await logActivity("insight_generated", `AI narrative generated for ${subjectName}`, subjectName);

  res.json({
    scorecardId,
    narrative,
    keyStrengths,
    developmentAreas,
    insightTags,
    generatedAt: new Date().toISOString(),
  });
});

export default router;
