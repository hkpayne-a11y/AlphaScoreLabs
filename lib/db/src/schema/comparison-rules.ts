import { pgTable, serial, text, boolean, integer, numeric, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const comparisonRuleSetsTable = pgTable("comparison_rule_sets", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  comparisonGroupSource: text("comparison_group_source").notNull().default("cohort"),
  metricType: text("metric_type").notNull().default("average"),
  positiveVarianceThreshold: numeric("positive_variance_threshold", { precision: 6, scale: 3 }).notNull().default("0.3"),
  negativeVarianceThreshold: numeric("negative_variance_threshold", { precision: 6, scale: 3 }).notNull().default("0.3"),
  onParToleranceBand: numeric("on_par_tolerance_band", { precision: 6, scale: 3 }).notNull().default("0.1"),
  minimumGroupSize: integer("minimum_group_size").notNull().default(3),
  enableHiddenStrength: boolean("enable_hidden_strength").notNull().default(true),
  enableBlindSpot: boolean("enable_blind_spot").notNull().default(true),
  enableEmerging: boolean("enable_emerging").notNull().default(true),
  enableDevelopmentRisk: boolean("enable_development_risk").notNull().default(true),
  enableAligned: boolean("enable_aligned").notNull().default(true),
  applyAtSkillLevel: boolean("apply_at_skill_level").notNull().default(true),
  applyAtClusterLevel: boolean("apply_at_cluster_level").notNull().default(true),
  applyAtOverallLevel: boolean("apply_at_overall_level").notNull().default(true),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertComparisonRuleSetSchema = createInsertSchema(comparisonRuleSetsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertComparisonRuleSet = z.infer<typeof insertComparisonRuleSetSchema>;
export type ComparisonRuleSet = typeof comparisonRuleSetsTable.$inferSelect;
