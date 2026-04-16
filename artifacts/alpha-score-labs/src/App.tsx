import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import Dashboard from "@/pages/dashboard";
import Projects from "@/pages/projects/index";
import ProjectDetail from "@/pages/projects/detail";
import Assessments from "@/pages/assessments/index";
import AssessmentDetail from "@/pages/assessments/detail";
import ScorecardDetail from "@/pages/scorecards/detail";
import Skills from "@/pages/skills/index";
import ComparisonRules from "@/pages/comparison-rules/index";
import Settings from "@/pages/settings";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/projects" component={Projects} />
      <Route path="/projects/:id" component={ProjectDetail} />
      <Route path="/assessments" component={Assessments} />
      <Route path="/assessments/:id" component={AssessmentDetail} />
      <Route path="/assessments/:id/scorecard/:sid" component={ScorecardDetail} />
      <Route path="/skills" component={Skills} />
      <Route path="/comparison-rules" component={ComparisonRules} />
      <Route path="/settings" component={Settings} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
