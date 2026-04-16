import { useState } from "react";
import { useParams, useLocation, Link } from "wouter";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  ArrowLeft, 
  Plus, 
  FileText, 
  User,
  MapPin,
  Briefcase,
  Building
} from "lucide-react";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  useGetAssessment,
  getGetAssessmentQueryKey,
  useListScorecards,
  useCreateScorecard,
  useGetProject,
  getGetProjectQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

const scorecardSchema = z.object({
  assessorType: z.enum(["self", "manager", "peer", "direct_report", "external"]),
  assessorName: z.string().optional(),
});

export default function AssessmentDetail() {
  const params = useParams();
  const id = parseInt(params.id || "0");
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const [scorecardOpen, setScorecardOpen] = useState(false);

  const { data: assessment, isLoading: isAssessmentLoading } = useGetAssessment(id, {
    query: { enabled: !!id, queryKey: getGetAssessmentQueryKey(id) }
  });
  
  const { data: project } = useGetProject(assessment?.projectId || 0, {
    query: { enabled: !!assessment?.projectId, queryKey: getGetProjectQueryKey(assessment?.projectId || 0) }
  });
  
  const { data: allScorecards, isLoading: isScorecardsLoading } = useListScorecards();
  // Filter scorecards manually since list hook doesn't take assessmentId param in this API structure
  const scorecards = allScorecards?.filter(s => s.assessmentId === id);

  const createScorecard = useCreateScorecard();

  const scorecardForm = useForm<z.infer<typeof scorecardSchema>>({
    resolver: zodResolver(scorecardSchema),
    defaultValues: {
      assessorType: "manager",
      assessorName: "",
    },
  });

  const onScorecardSubmit = (values: z.infer<typeof scorecardSchema>) => {
    createScorecard.mutate(
      { data: { ...values, assessmentId: id } },
      {
        onSuccess: (scorecard) => {
          queryClient.invalidateQueries({ queryKey: ["/api/scorecards"] });
          setScorecardOpen(false);
          scorecardForm.reset();
          toast({ title: "Scorecard created" });
          setLocation(`/assessments/${id}/scorecard/${scorecard.id}`);
        },
        onError: () => {
          toast({ title: "Error creating scorecard", variant: "destructive" });
        },
      }
    );
  };

  if (isAssessmentLoading) {
    return <Layout><div className="space-y-6"><Skeleton className="h-8 w-24 mb-4" /><Skeleton className="h-32" /></div></Layout>;
  }

  if (!assessment) return <Layout><div>Assessment not found</div></Layout>;

  return (
    <Layout>
      <div className="space-y-6">
        <Link href={`/projects/${assessment.projectId}`}>
          <Button variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to {project?.name || "Project"}
          </Button>
        </Link>

        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold tracking-tight text-foreground">{assessment.subjectName}</h1>
              <Badge variant={
                assessment.status === 'complete' || assessment.status === 'reviewed' ? 'default' :
                assessment.status === 'in_progress' ? 'secondary' : 'outline'
              }>
                {assessment.status.replace('_', ' ').toUpperCase()}
              </Badge>
            </div>
            
            <div className="flex flex-wrap gap-4 mt-4 text-sm text-muted-foreground">
              {assessment.subjectRole && (
                <div className="flex items-center"><Briefcase className="mr-1.5 h-4 w-4" /> {assessment.subjectRole}</div>
              )}
              {assessment.subjectUnit && (
                <div className="flex items-center"><Building className="mr-1.5 h-4 w-4" /> {assessment.subjectUnit}</div>
              )}
              {assessment.subjectGeography && (
                <div className="flex items-center"><MapPin className="mr-1.5 h-4 w-4" /> {assessment.subjectGeography}</div>
              )}
              {assessment.cohort && (
                <div className="flex items-center"><User className="mr-1.5 h-4 w-4" /> {assessment.cohort}</div>
              )}
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <div className="bg-muted px-4 py-2 rounded-md border text-center mr-4">
              <div className="text-xs text-muted-foreground uppercase font-medium">Overall Score</div>
              <div className="text-xl font-mono font-bold">{assessment.overallScore ? assessment.overallScore.toFixed(2) : "-"}</div>
            </div>
            
            <Dialog open={scorecardOpen} onOpenChange={setScorecardOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" /> Create Scorecard
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New Scorecard</DialogTitle>
                </DialogHeader>
                <Form {...scorecardForm}>
                  <form onSubmit={scorecardForm.handleSubmit(onScorecardSubmit)} className="space-y-4">
                    <FormField
                      control={scorecardForm.control}
                      name="assessorType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Assessor Type</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="self">Self Assessment</SelectItem>
                              <SelectItem value="manager">Manager</SelectItem>
                              <SelectItem value="peer">Peer</SelectItem>
                              <SelectItem value="direct_report">Direct Report</SelectItem>
                              <SelectItem value="external">External</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={scorecardForm.control}
                      name="assessorName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Assessor Name (Optional)</FormLabel>
                          <FormControl>
                            <Input placeholder="John Smith" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="flex justify-end pt-4">
                      <Button type="submit" disabled={createScorecard.isPending}>
                        {createScorecard.isPending ? "Creating..." : "Create Scorecard"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Scorecards</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isScorecardsLoading ? (
              <div className="p-6 space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : scorecards && scorecards.length > 0 ? (
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b">
                  <tr>
                    <th className="px-6 py-3 font-medium">Assessor Type</th>
                    <th className="px-6 py-3 font-medium">Assessor Name</th>
                    <th className="px-6 py-3 font-medium">Status</th>
                    <th className="px-6 py-3 font-medium">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {scorecards.map((scorecard) => (
                    <tr 
                      key={scorecard.id} 
                      className="border-b last:border-0 hover:bg-muted/30 transition-colors cursor-pointer"
                      onClick={() => setLocation(`/assessments/${id}/scorecard/${scorecard.id}`)}
                    >
                      <td className="px-6 py-4 font-medium text-foreground capitalize">
                        {scorecard.assessorType.replace('_', ' ')}
                      </td>
                      <td className="px-6 py-4 text-muted-foreground">
                        {scorecard.assessorName || "-"}
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant={
                          scorecard.status === 'approved' ? 'default' :
                          scorecard.status === 'submitted' ? 'secondary' : 'outline'
                        }>
                          {scorecard.status}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-muted-foreground">
                        {format(new Date(scorecard.createdAt), "MMM d, yyyy")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="flex flex-col items-center justify-center p-12 text-center">
                <FileText className="h-12 w-12 text-muted-foreground/50" />
                <h3 className="mt-4 text-lg font-semibold">No scorecards found</h3>
                <p className="text-sm text-muted-foreground mt-2 mb-4">
                  Create a scorecard to begin assessing this subject.
                </p>
                <Button variant="outline" onClick={() => setScorecardOpen(true)}>
                  Create Scorecard
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
