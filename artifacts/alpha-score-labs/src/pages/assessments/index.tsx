import { Layout } from "@/components/layout";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { useListAssessments } from "@workspace/api-client-react";
import { useState } from "react";
import { useLocation } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";

export default function Assessments() {
  const [, setLocation] = useLocation();
  const { data: assessments, isLoading } = useListAssessments();
  const [search, setSearch] = useState("");

  const filteredAssessments = assessments?.filter((a) =>
    a.subjectName.toLowerCase().includes(search.toLowerCase()) ||
    (a.subjectRole && a.subjectRole.toLowerCase().includes(search.toLowerCase())) ||
    (a.subjectUnit && a.subjectUnit.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Assessments</h1>
          <p className="text-muted-foreground mt-1">All subjects across all projects.</p>
        </div>

        <div className="flex items-center">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search subjects, roles, units..."
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : filteredAssessments && filteredAssessments.length > 0 ? (
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b">
                  <tr>
                    <th className="px-6 py-3 font-medium">Subject</th>
                    <th className="px-6 py-3 font-medium">Context</th>
                    <th className="px-6 py-3 font-medium">Status</th>
                    <th className="px-6 py-3 font-medium">Score</th>
                    <th className="px-6 py-3 font-medium">Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAssessments.map((assessment) => (
                    <tr 
                      key={assessment.id} 
                      className="border-b last:border-0 hover:bg-muted/30 transition-colors cursor-pointer"
                      onClick={() => setLocation(`/assessments/${assessment.id}`)}
                    >
                      <td className="px-6 py-4">
                        <div className="font-medium text-foreground">{assessment.subjectName}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-foreground">{assessment.subjectRole || "-"}</div>
                        <div className="text-xs text-muted-foreground">
                          {assessment.subjectUnit || assessment.subjectGeography ? 
                            [assessment.subjectUnit, assessment.subjectGeography].filter(Boolean).join(" / ") : ""}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant={
                          assessment.status === 'complete' || assessment.status === 'reviewed' ? 'default' :
                          assessment.status === 'in_progress' ? 'secondary' : 'outline'
                        }>
                          {assessment.status.replace('_', ' ')}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 font-mono font-medium">
                        {assessment.overallScore ? assessment.overallScore.toFixed(2) : "-"}
                      </td>
                      <td className="px-6 py-4 text-muted-foreground">
                        {format(new Date(assessment.updatedAt), "MMM d, yyyy")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="p-12 text-center text-muted-foreground">
                No assessments found matching your search.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
