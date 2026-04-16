import { pgTable, serial, text, integer, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const skillClustersTable = pgTable("skill_clusters", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  weight: numeric("weight", { precision: 5, scale: 2 }).notNull().default("1.0"),
});

export const skillsTable = pgTable("skills", {
  id: serial("id").primaryKey(),
  clusterId: integer("cluster_id").notNull().references(() => skillClustersTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description"),
  maxScore: numeric("max_score", { precision: 5, scale: 2 }).notNull().default("5.0"),
  weight: numeric("weight", { precision: 5, scale: 2 }).notNull().default("1.0"),
});

export const insertSkillClusterSchema = createInsertSchema(skillClustersTable).omit({ id: true });
export type InsertSkillCluster = z.infer<typeof insertSkillClusterSchema>;
export type SkillCluster = typeof skillClustersTable.$inferSelect;

export const insertSkillSchema = createInsertSchema(skillsTable).omit({ id: true });
export type InsertSkill = z.infer<typeof insertSkillSchema>;
export type Skill = typeof skillsTable.$inferSelect;
