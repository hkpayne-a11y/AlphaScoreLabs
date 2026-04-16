import { Router, type IRouter } from "express";
import healthRouter from "./health";
import projectsRouter from "./projects";
import assessmentsRouter from "./assessments";
import skillsRouter from "./skills";
import scorecardsRouter from "./scorecards";
import comparisonRulesRouter from "./comparison-rules";
import insightsRouter from "./insights";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(projectsRouter);
router.use(assessmentsRouter);
router.use(skillsRouter);
router.use(scorecardsRouter);
router.use(comparisonRulesRouter);
router.use(insightsRouter);
router.use(dashboardRouter);

export default router;
