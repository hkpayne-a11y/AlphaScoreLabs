import { pgTable, serial, text, integer, numeric, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { assessmentsTable } from "./assessments";
import { skillsTable } from "./skills";

export const scorecardsTable = pgTable("scorecards", {
  id: serial("id").primaryKey(),
  assessmentId: integer("assessment_id").notNull().references(() => assessmentsTable.id, { onDelete: "cascade" }),
  assessorType: text("assessor_type").notNull().default("peer"),
  assessorName: text("assessor_name"),
  status: text("status").notNull().default("draft"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const skillScoresTable = pgTable("skill_scores", {
  id: serial("id").primaryKey(),
  scorecardId: integer("scorecard_id").notNull().references(() => scorecardsTable.id, { onDelete: "cascade" }),
  skillId: integer("skill_id").notNull().references(() => skillsTable.id, { onDelete: "cascade" }),
  score: numeric("score", { precision: 6, scale: 3 }).notNull(),
  notes: text("notes"),
  insightTag: text("insight_tag"),
  comparisonLabel: text("comparison_label"),
  groupAverage: numeric("group_average", { precision: 6, scale: 3 }),
  variance: numeric("variance", { precision: 6, scale: 3 }),
});

export const insertScorecardSchema = createInsertSchema(scorecardsTable).omit({ id: true, createdAt: true });
export type InsertScorecard = z.infer<typeof insertScorecardSchema>;
export type Scorecard = typeof scorecardsTable.$inferSelect;

export const insertSkillScoreSchema = createInsertSchema(skillScoresTable).omit({ id: true });
export type InsertSkillScore = z.infer<typeof insertSkillScoreSchema>;
export type SkillScore = typeof skillScoresTable.$inferSelect;
