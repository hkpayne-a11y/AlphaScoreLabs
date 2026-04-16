import { useState, useEffect } from "react";
import { useParams, useLocation, Link } from "wouter";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { InsightBadge, ComparisonLabel } from "@/components/insight-badge";
import { 
  ArrowLeft, 
  Save,
  BrainCircuit,
  Sparkles,
  BarChart,
  CheckCircle2,
  RefreshCw,
  Info
} from "lucide-react";
import {
  useGetScorecard,
  useListScorecardScores,
  getListScorecardScoresQueryKey,
  useUpsertSkillScore,
  useGetAssessment,
  getGetAssessmentQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import type { InsightNarrative } from "@workspace/api-client-react";

export default function ScorecardDetail() {
  const params = useParams();
  const aid = parseInt(params.id || "0");
  const sid = parseInt(params.sid || "0");
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [narrativeLoading, setNarrativeLoading] = useState(false);
  const [narrativeData, setNarrativeData] = useState<InsightNarrative | null>(null);

  // Use a local state to hold scores that are being edited
  const [editedScores, setEditedScores] = useState<Record<number, { score: string, notes: string }>>({});

  const { data: assessment } = useGetAssessment(aid, {
    query: { enabled: !!aid, queryKey: getGetAssessmentQueryKey(aid) }
  });

  const { data: scorecardData, isLoading: isScorecardLoading } = useListScorecardScores(sid, {
    query: { enabled: !!sid, queryKey: getListScorecardScoresQueryKey(sid) }
  });

  const upsertScore = useUpsertSkillScore();

  // Initialize edited scores when data loads
  useEffect(() => {
    if (scorecardData?.skillScores) {
      const initial: Record<number, { score: string, notes: string }> = {};
      scorecardData.skillScores.forEach(s => {
        if (s.score > 0) {
          initial[s.skillId] = { 
            score: s.score.toString(), 
            notes: s.notes || "" 
          };
        }
      });
      setEditedScores(initial);
    }
  }, [scorecardData]);

  const handleScoreChange = (skillId: number, field: 'score' | 'notes', value: string) => {
    setEditedScores(prev => ({
      ...prev,
      [skillId]: {
        ...prev[skillId],
        [field]: value
      }
    }));
  };

  const handleSaveScore = (skillId: number) => {
    const edit = editedScores[skillId];
    if (!edit || !edit.score || isNaN(parseFloat(edit.score))) {
      toast({ title: "Invalid score", variant: "destructive" });
      return;
    }

    upsertScore.mutate(
      { 
        id: sid, 
        data: { 
          skillId, 
          score: parseFloat(edit.score), 
          notes: edit.notes || null 
        } 
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListScorecardScoresQueryKey(sid) });
          toast({ title: "Score saved" });
        },
        onError: () => {
          toast({ title: "Failed to save score", variant: "destructive" });
        }
      }
    );
  };

  const generateNarrative = async () => {
    try {
      setNarrativeLoading(true);
      const response = await fetch('/api/insights/generate', {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scorecardId: sid,
          includeClusterLevel: true,
          includeSkillLevel: true
        })
      });
      if (!response.ok) throw new Error("Failed to generate narrative");
      const res: InsightNarrative = await response.json();
      setNarrativeData(res);
      toast({ title: "Narrative generated successfully" });
    } catch (e) {
      toast({ title: "Failed to generate narrative", variant: "destructive" });
    } finally {
      setNarrativeLoading(false);
    }
  };

  if (isScorecardLoading) {
    return <Layout><div className="space-y-6"><Skeleton className="h-8 w-24 mb-4" /><Skeleton className="h-32" /></div></Layout>;
  }

  if (!scorecardData) return <Layout><div>Scorecard not found</div></Layout>;

  const { scorecard, clusterScores, skillScores, overallScore, overallGroupAverage, overallComparisonLabel, overallInsightTag, overallVariance } = scorecardData;

  // Group skills by cluster for rendering
  const skillsByCluster = skillScores.reduce((acc, skill) => {
    if (!acc[skill.clusterId]) {
      acc[skill.clusterId] = {
        name: skill.clusterName,
        skills: []
      };
    }
    acc[skill.clusterId].skills.push(skill);
    return acc;
  }, {} as Record<number, { name: string, skills: typeof skillScores }>);

  return (
    <Layout>
      <div className="space-y-6">
        <Link href={`/assessments/${aid}`}>
          <Button variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Assessment
          </Button>
        </Link>

        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-3xl font-bold tracking-tight text-foreground capitalize">
                {scorecard.assessorType.replace('_', ' ')} Scorecard
              </h1>
              <Badge variant={
                scorecard.status === 'approved' ? 'default' :
                scorecard.status === 'submitted' ? 'secondary' : 'outline'
              }>
                {scorecard.status}
              </Badge>
            </div>
            <p className="text-muted-foreground flex items-center gap-2">
              For <strong className="text-foreground">{assessment?.subjectName}</strong> 
              {scorecard.assessorName ? ` • By ${scorecard.assessorName}` : ''}
            </p>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="bg-muted px-4 py-2 rounded-md border text-center flex items-center gap-6">
              <div>
                <div className="text-xs text-muted-foreground uppercase font-medium">Overall</div>
                <div className="text-xl font-mono font-bold">{overallScore ? overallScore.toFixed(2) : "-"}</div>
              </div>
              
              {overallGroupAverage && (
                <div className="border-l pl-6 text-left">
                  <div className="text-xs text-muted-foreground uppercase font-medium">Group Avg</div>
                  <div className="text-xl font-mono">{overallGroupAverage.toFixed(2)}</div>
                </div>
              )}
            </div>
          </div>
        </div>

        {overallInsightTag && (
          <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-md border border-border">
            <Info className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">Overall Insight:</span>
            <InsightBadge tag={overallInsightTag} />
            <ComparisonLabel label={overallComparisonLabel} variance={overallVariance} />
          </div>
        )}

        <Card className="border-primary/20 shadow-sm overflow-hidden">
          <CardHeader className="bg-primary/5 pb-4 border-b border-primary/10">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center text-primary">
                  <Sparkles className="mr-2 h-5 w-5" /> 
                  AI Insight Narrative
                </CardTitle>
                <CardDescription className="text-primary/70">
                  Synthesized analysis of scores and peer comparisons.
                </CardDescription>
              </div>
              <Button 
                variant="outline" 
                className="border-primary/30 text-primary hover:bg-primary/10" 
                onClick={generateNarrative}
                disabled={narrativeLoading}
              >
                {narrativeLoading ? <RefreshCw className="mr-2 h-4 w-4 animate-spin" /> : <BrainCircuit className="mr-2 h-4 w-4" />}
                {narrativeData ? "Regenerate" : "Generate Narrative"}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            {narrativeData ? (
              <div className="space-y-6">
                <div className="prose prose-sm dark:prose-invert max-w-none">
                  <p className="text-base leading-relaxed text-foreground/90 whitespace-pre-wrap">
                    {narrativeData.narrative}
                  </p>
                </div>
                
                <div className="grid md:grid-cols-2 gap-6 pt-4 border-t border-border/50">
                  <div>
                    <h4 className="text-sm font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-500 mb-3 flex items-center">
                      <CheckCircle2 className="h-4 w-4 mr-1.5" /> Key Strengths
                    </h4>
                    <ul className="space-y-2">
                      {narrativeData.keyStrengths.map((s, i) => (
                        <li key={i} className="text-sm text-muted-foreground bg-emerald-50 dark:bg-emerald-950/20 px-3 py-2 rounded border border-emerald-100 dark:border-emerald-900/30">
                          {s}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="text-sm font-bold uppercase tracking-wider text-amber-600 dark:text-amber-500 mb-3 flex items-center">
                      <BarChart className="h-4 w-4 mr-1.5" /> Development Areas
                    </h4>
                    <ul className="space-y-2">
                      {narrativeData.developmentAreas.map((s, i) => (
                        <li key={i} className="text-sm text-muted-foreground bg-amber-50 dark:bg-amber-950/20 px-3 py-2 rounded border border-amber-100 dark:border-amber-900/30">
                          {s}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground">
                <Sparkles className="h-8 w-8 mb-2 opacity-20" />
                <p>No narrative generated yet.</p>
                <p className="text-sm">Click the generate button above to synthesize the scores into insights.</p>
              </div>
            )}
          </CardContent>
        </Card>

        {clusterScores && clusterScores.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Cluster Analysis</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {clusterScores.map((cluster) => (
                  <div key={cluster.clusterId} className="border rounded-lg p-4 bg-card">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-semibold">{cluster.clusterName}</h4>
                      <div className="text-lg font-mono font-bold">{cluster.score.toFixed(1)} <span className="text-xs font-sans text-muted-foreground font-normal">/ {cluster.maxScore}</span></div>
                    </div>
                    <div className="w-full bg-muted rounded-full h-1.5 mb-3">
                      <div className="bg-primary h-1.5 rounded-full" style={{ width: `${cluster.percentage}%` }}></div>
                    </div>
                    <div className="flex flex-col gap-2 mt-4 pt-4 border-t">
                      {cluster.groupAverage !== null && cluster.groupAverage !== undefined && (
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">Group Average:</span>
                          <span className="font-mono">{cluster.groupAverage.toFixed(1)}</span>
                        </div>
                      )}
                      {(cluster.insightTag || cluster.comparisonLabel) && (
                        <div className="flex items-center justify-between mt-1">
                          <ComparisonLabel label={cluster.comparisonLabel} variance={cluster.variance} />
                          <InsightBadge tag={cluster.insightTag} className="scale-90 origin-right" />
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <div className="space-y-6">
          <h2 className="text-xl font-bold tracking-tight">Detailed Scoring</h2>
          
          {Object.entries(skillsByCluster).map(([clusterId, clusterData]) => (
            <Card key={clusterId} className="overflow-hidden">
              <div className="bg-muted/50 px-6 py-3 border-b">
                <h3 className="font-semibold text-foreground">{clusterData.name}</h3>
              </div>
              <CardContent className="p-0">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-muted-foreground uppercase bg-card border-b hidden md:table-header-group">
                    <tr>
                      <th className="px-6 py-3 font-medium w-[25%]">Skill</th>
                      <th className="px-6 py-3 font-medium w-[15%]">Score (Max)</th>
                      <th className="px-6 py-3 font-medium w-[25%]">Comparison & Insight</th>
                      <th className="px-6 py-3 font-medium w-[25%]">Notes</th>
                      <th className="px-6 py-3 font-medium w-[10%] text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {clusterData.skills.map((skill) => {
                      const editState = editedScores[skill.skillId] || { score: "", notes: "" };
                      const hasChanges = editState.score !== (skill.score > 0 ? skill.score.toString() : "") || 
                                        editState.notes !== (skill.notes || "");
                      
                      return (
                        <tr key={skill.skillId} className="flex flex-col md:table-row hover:bg-muted/10 transition-colors">
                          <td className="px-6 py-4 md:py-3">
                            <div className="font-medium text-foreground">{skill.skillName}</div>
                          </td>
                          <td className="px-6 pb-2 md:py-3 flex items-center md:table-cell gap-2">
                            <span className="text-xs text-muted-foreground md:hidden uppercase w-24">Score:</span>
                            <div className="flex items-center gap-2">
                              <Input 
                                type="number" 
                                min="0" 
                                max={skill.maxScore}
                                step="0.5"
                                className="w-20 h-8 font-mono text-center"
                                value={editState.score}
                                onChange={(e) => handleScoreChange(skill.skillId, 'score', e.target.value)}
                                placeholder="-"
                              />
                              <span className="text-muted-foreground text-xs">/ {skill.maxScore}</span>
                            </div>
                          </td>
                          <td className="px-6 pb-2 md:py-3 flex flex-col md:table-cell gap-1">
                            <span className="text-xs text-muted-foreground md:hidden uppercase">Insight:</span>
                            {skill.score > 0 ? (
                              <div className="flex flex-col gap-1.5 items-start">
                                <ComparisonLabel label={skill.comparisonLabel} variance={skill.variance} />
                                <InsightBadge tag={skill.insightTag} />
                                {skill.ruleTriggered && (
                                  <span className="text-[10px] text-muted-foreground truncate w-full" title={skill.ruleTriggered}>
                                    Rule: {skill.ruleTriggered}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-muted-foreground italic text-xs">Pending score</span>
                            )}
                          </td>
                          <td className="px-6 pb-4 md:py-3">
                            <span className="text-xs text-muted-foreground md:hidden uppercase block mb-1">Notes:</span>
                            <Textarea 
                              className="h-8 min-h-[32px] py-1 px-2 resize-none text-xs"
                              placeholder="Add rationale..."
                              value={editState.notes}
                              onChange={(e) => handleScoreChange(skill.skillId, 'notes', e.target.value)}
                            />
                          </td>
                          <td className="px-6 pb-4 md:py-3 text-right md:border-l">
                            <Button 
                              size="sm" 
                              variant={hasChanges ? "default" : "secondary"}
                              disabled={!hasChanges || upsertScore.isPending}
                              onClick={() => handleSaveScore(skill.skillId)}
                              className="w-full md:w-auto h-8"
                            >
                              <Save className="h-3.5 w-3.5 mr-1.5" /> Save
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </Layout>
  );
}
