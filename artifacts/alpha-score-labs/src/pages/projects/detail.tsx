import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  ArrowLeft, 
  Plus, 
  Users, 
  FileText, 
  Settings, 
  Trash2,
  AlertTriangle
} from "lucide-react";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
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
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  useGetProject,
  getGetProjectQueryKey,
  useListProjectAssessments,
  getListProjectAssessmentsQueryKey,
  useCreateAssessment,
  useDeleteProject,
  useUpdateProject,
  getListProjectsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const assessmentSchema = z.object({
  subjectName: z.string().min(1, "Name is required"),
  subjectRole: z.string().optional(),
  subjectUnit: z.string().optional(),
  subjectGeography: z.string().optional(),
  cohort: z.string().optional(),
  status: z.enum(["draft", "in_progress", "complete", "reviewed"]),
});

export default function ProjectDetail() {
  const params = useParams();
  const id = parseInt(params.id || "0");
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const [assessmentOpen, setAssessmentOpen] = useState(false);

  const { data: project, isLoading: isProjectLoading } = useGetProject(id, {
    query: { enabled: !!id, queryKey: getGetProjectQueryKey(id) }
  });
  
  const { data: assessments, isLoading: isAssessmentsLoading } = useListProjectAssessments(id, {
    query: { enabled: !!id, queryKey: getListProjectAssessmentsQueryKey(id) }
  });

  const createAssessment = useCreateAssessment();
  const deleteProject = useDeleteProject();

  const assessmentForm = useForm<z.infer<typeof assessmentSchema>>({
    resolver: zodResolver(assessmentSchema),
    defaultValues: {
      subjectName: "",
      subjectRole: "",
      subjectUnit: "",
      subjectGeography: "",
      cohort: "",
      status: "draft",
    },
  });

  const onAssessmentSubmit = (values: z.infer<typeof assessmentSchema>) => {
    createAssessment.mutate(
      { data: { ...values, projectId: id } },
      {
        onSuccess: (assessment) => {
          queryClient.invalidateQueries({ queryKey: getListProjectAssessmentsQueryKey(id) });
          setAssessmentOpen(false);
          assessmentForm.reset();
          toast({ title: "Assessment created" });
        },
        onError: () => {
          toast({ title: "Error creating assessment", variant: "destructive" });
        },
      }
    );
  };

  const handleDeleteProject = () => {
    deleteProject.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListProjectsQueryKey() });
          toast({ title: "Project deleted" });
          setLocation("/projects");
        },
        onError: () => {
          toast({ title: "Error deleting project", variant: "destructive" });
        }
      }
    );
  };

  if (isProjectLoading) {
    return (
      <Layout>
        <div className="space-y-6">
          <Skeleton className="h-8 w-24 mb-4" />
          <Skeleton className="h-12 w-1/2" />
          <div className="grid gap-4 md:grid-cols-4">
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </div>
          <Skeleton className="h-64" />
        </div>
      </Layout>
    );
  }

  if (!project) return <Layout><div>Project not found</div></Layout>;

  return (
    <Layout>
      <div className="space-y-6">
        <Button variant="ghost" size="sm" onClick={() => setLocation("/projects")} className="-ml-2 text-muted-foreground">
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Projects
        </Button>

        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold tracking-tight text-foreground">{project.name}</h1>
              <Badge variant={
                project.status === 'active' ? 'default' : 
                project.status === 'completed' ? 'secondary' : 
                'outline'
              }>
                {project.status.charAt(0).toUpperCase() + project.status.slice(1)}
              </Badge>
            </div>
            {project.description && (
              <p className="text-muted-foreground mt-2 max-w-3xl">{project.description}</p>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="icon">
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete Project?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently delete the project and all its assessments. This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDeleteProject} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                    {deleteProject.isPending ? "Deleting..." : "Delete"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            
            <Dialog open={assessmentOpen} onOpenChange={setAssessmentOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" /> Add Assessment
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Add Subject Assessment</DialogTitle>
                  <DialogDescription>Create a new assessment within this project.</DialogDescription>
                </DialogHeader>
                <Form {...assessmentForm}>
                  <form onSubmit={assessmentForm.handleSubmit(onAssessmentSubmit)} className="space-y-4">
                    <FormField
                      control={assessmentForm.control}
                      name="subjectName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Subject Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Jane Doe" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={assessmentForm.control}
                        name="subjectRole"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Role (Optional)</FormLabel>
                            <FormControl>
                              <Input placeholder="VP Engineering" {...field} value={field.value || ""} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={assessmentForm.control}
                        name="subjectUnit"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Business Unit (Optional)</FormLabel>
                            <FormControl>
                              <Input placeholder="Product" {...field} value={field.value || ""} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={assessmentForm.control}
                        name="subjectGeography"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Geography (Optional)</FormLabel>
                            <FormControl>
                              <Input placeholder="North America" {...field} value={field.value || ""} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={assessmentForm.control}
                        name="cohort"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Cohort (Optional)</FormLabel>
                            <FormControl>
                              <Input placeholder="Q1 2025 Leaders" {...field} value={field.value || ""} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={assessmentForm.control}
                      name="status"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Status</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select status" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="draft">Draft</SelectItem>
                              <SelectItem value="in_progress">In Progress</SelectItem>
                              <SelectItem value="complete">Complete</SelectItem>
                              <SelectItem value="reviewed">Reviewed</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="flex justify-end pt-4">
                      <Button type="submit" disabled={createAssessment.isPending}>
                        {createAssessment.isPending ? "Creating..." : "Create Assessment"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Assessments</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{assessments?.length || 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Comparison Config</CardTitle>
              <Settings className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-sm font-medium">
                {project.comparisonEnabled ? (
                  <span className="text-primary flex items-center"><Badge variant="outline" className="mr-2 border-primary text-primary">Enabled</Badge></span>
                ) : (
                  <span className="text-muted-foreground">Disabled</span>
                )}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Created</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-sm font-medium">{format(new Date(project.createdAt), "MMM d, yyyy")}</div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="assessments" className="w-full">
          <TabsList>
            <TabsTrigger value="assessments">Assessments</TabsTrigger>
            <TabsTrigger value="settings">Project Settings</TabsTrigger>
          </TabsList>
          <TabsContent value="assessments" className="pt-4">
            <Card>
              <CardContent className="p-0">
                {isAssessmentsLoading ? (
                  <div className="p-6 space-y-4">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                ) : assessments && assessments.length > 0 ? (
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b">
                      <tr>
                        <th className="px-6 py-3 font-medium">Subject</th>
                        <th className="px-6 py-3 font-medium">Role</th>
                        <th className="px-6 py-3 font-medium">Unit/Geo</th>
                        <th className="px-6 py-3 font-medium">Status</th>
                        <th className="px-6 py-3 font-medium">Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {assessments.map((assessment) => (
                        <tr 
                          key={assessment.id} 
                          className="border-b last:border-0 hover:bg-muted/30 transition-colors cursor-pointer"
                          onClick={() => setLocation(`/assessments/${assessment.id}`)}
                        >
                          <td className="px-6 py-4 font-medium text-foreground">{assessment.subjectName}</td>
                          <td className="px-6 py-4 text-muted-foreground">{assessment.subjectRole || "-"}</td>
                          <td className="px-6 py-4 text-muted-foreground">
                            {assessment.subjectUnit || assessment.subjectGeography ? 
                              [assessment.subjectUnit, assessment.subjectGeography].filter(Boolean).join(" / ") : "-"}
                          </td>
                          <td className="px-6 py-4">
                            <Badge variant={
                              assessment.status === 'complete' || assessment.status === 'reviewed' ? 'default' :
                              assessment.status === 'in_progress' ? 'secondary' : 'outline'
                            }>
                              {assessment.status.replace('_', ' ')}
                            </Badge>
                          </td>
                          <td className="px-6 py-4 font-mono">
                            {assessment.overallScore ? assessment.overallScore.toFixed(2) : "-"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="flex flex-col items-center justify-center p-12 text-center">
                    <Users className="h-12 w-12 text-muted-foreground/50" />
                    <h3 className="mt-4 text-lg font-semibold">No assessments yet</h3>
                    <p className="text-sm text-muted-foreground mt-2 mb-4">
                      Add the first subject to begin scoring.
                    </p>
                    <Button onClick={() => setAssessmentOpen(true)}>
                      <Plus className="mr-2 h-4 w-4" /> Add Assessment
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="settings" className="pt-4">
            <Card>
              <CardContent className="p-6">
                <div className="max-w-xl space-y-6">
                  {/* Settings form would go here, omitting for brevity to focus on core flows */}
                  <div className="text-sm text-muted-foreground">
                    Project settings can be configured here. (Placeholder for detailed edit form)
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
