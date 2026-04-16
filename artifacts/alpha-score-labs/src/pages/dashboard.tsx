import { Layout } from "@/components/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useGetDashboardSummary, getGetDashboardSummaryQueryKey, useGetRecentActivity, getGetRecentActivityQueryKey, useGetInsightDistribution, getGetInsightDistributionQueryKey, useGetTopPerformers, getGetTopPerformersQueryKey } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { InsightBadge, ComparisonLabel } from "@/components/insight-badge";
import { format } from "date-fns";
import { Activity, FolderKanban, Users, FileBarChart, Trophy, AlertTriangle } from "lucide-react";

export default function Dashboard() {
  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary({ query: { queryKey: getGetDashboardSummaryQueryKey() } });
  const { data: activity, isLoading: isLoadingActivity } = useGetRecentActivity({ query: { queryKey: getGetRecentActivityQueryKey() } });
  const { data: distribution, isLoading: isLoadingDistribution } = useGetInsightDistribution({ query: { queryKey: getGetInsightDistributionQueryKey() } });
  const { data: performers, isLoading: isLoadingPerformers } = useGetTopPerformers({ query: { queryKey: getGetTopPerformersQueryKey() } });

  const pieData = distribution ? [
    { name: "Hidden Strength", value: distribution.hiddenStrength, color: "#d97706" }, // amber-600
    { name: "Blind Spot", value: distribution.blindSpot, color: "#ea580c" }, // orange-600
    { name: "Aligned", value: distribution.aligned, color: "#059669" }, // emerald-600
    { name: "Emerging Differentiator", value: distribution.emergingDifferentiator, color: "#4f46e5" }, // indigo-600
    { name: "Development Risk", value: distribution.developmentRisk, color: "#dc2626" }, // red-600
  ].filter(d => d.value > 0) : [];

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Platform overview and recent intelligence.</p>
        </div>

        {isLoadingSummary ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
          </div>
        ) : summary ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Projects</CardTitle>
                <FolderKanban className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{summary.activeProjects}</div>
                <p className="text-xs text-muted-foreground">of {summary.totalProjects} total projects</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Completed Assessments</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{summary.completedAssessments}</div>
                <p className="text-xs text-muted-foreground">of {summary.totalAssessments} total assessments</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Scorecards</CardTitle>
                <FileBarChart className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{summary.totalScorecards}</div>
                <p className="text-xs text-muted-foreground">Submitted and approved</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Avg Overall Score</CardTitle>
                <Trophy className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{summary.averageOverallScore?.toFixed(2) || "-"}</div>
                <p className="text-xs text-muted-foreground">Across all completed assessments</p>
              </CardContent>
            </Card>
          </div>
        ) : null}

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          <Card className="col-span-4">
            <CardHeader>
              <CardTitle>Insight Distribution</CardTitle>
              <CardDescription>Aggregate view of all generated insights across the platform.</CardDescription>
            </CardHeader>
            <CardContent className="h-[300px] flex items-center justify-center">
              {isLoadingDistribution ? (
                <Skeleton className="h-[250px] w-[250px] rounded-full" />
              ) : pieData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(value: number) => [`${value} Insights`, undefined]}
                      contentStyle={{ borderRadius: '8px', border: '1px solid var(--border)' }}
                    />
                    <Legend verticalAlign="bottom" height={36} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-muted-foreground flex flex-col items-center">
                  <AlertTriangle className="h-8 w-8 mb-2 opacity-20" />
                  <p>No insights generated yet</p>
                </div>
              )}
            </CardContent>
          </Card>
          
          <Card className="col-span-3">
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Latest actions performed in the system.</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingActivity ? (
                <div className="space-y-4">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="flex items-center gap-4">
                      <Skeleton className="h-2 w-2 rounded-full" />
                      <div className="space-y-1 flex-1">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-3 w-24" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : activity && activity.length > 0 ? (
                <div className="space-y-4">
                  {activity.slice(0, 5).map((item) => (
                    <div key={item.id} className="flex items-start gap-4">
                      <div className="mt-1 h-2 w-2 rounded-full bg-primary" />
                      <div className="space-y-1 flex-1">
                        <p className="text-sm font-medium leading-none">{item.description}</p>
                        <div className="flex items-center text-xs text-muted-foreground">
                          <Activity className="mr-1 h-3 w-3" />
                          {format(new Date(item.createdAt), "MMM d, h:mm a")}
                          <span className="mx-1">•</span>
                          {item.entityName}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No recent activity.</p>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Top Performers</CardTitle>
            <CardDescription>Highest scoring completed assessments.</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoadingPerformers ? (
              <div className="space-y-2">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : performers && performers.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b">
                    <tr>
                      <th className="px-4 py-3 font-medium">Subject</th>
                      <th className="px-4 py-3 font-medium">Project</th>
                      <th className="px-4 py-3 font-medium">Score</th>
                      <th className="px-4 py-3 font-medium">Comparison</th>
                      <th className="px-4 py-3 font-medium">Key Insight</th>
                    </tr>
                  </thead>
                  <tbody>
                    {performers.map((perf) => (
                      <tr key={perf.assessmentId} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3">
                          <div className="font-medium text-foreground">{perf.subjectName}</div>
                          <div className="text-muted-foreground text-xs">{perf.subjectRole}</div>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{perf.projectName}</td>
                        <td className="px-4 py-3 font-mono font-medium">{perf.overallScore.toFixed(2)}</td>
                        <td className="px-4 py-3">
                          <ComparisonLabel 
                            label={perf.comparisonLabel} 
                            variance={perf.overallGroupAverage ? perf.overallScore - perf.overallGroupAverage : null} 
                          />
                        </td>
                        <td className="px-4 py-3">
                          <InsightBadge tag={perf.insightTag} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No performance data available.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
