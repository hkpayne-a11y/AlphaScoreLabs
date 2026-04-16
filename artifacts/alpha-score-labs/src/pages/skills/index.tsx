import { useState } from "react";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Search, Layers, Edit2, Trash2 } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  useListSkillClusters,
  useCreateSkillCluster,
  useDeleteSkillCluster,
  useUpdateSkillCluster,
  useCreateSkill,
  useDeleteSkill,
  useUpdateSkill
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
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

const clusterSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  weight: z.coerce.number().min(0).max(100),
});

const skillSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  maxScore: z.coerce.number().min(1),
  weight: z.coerce.number().min(0).max(100),
});

export default function Skills() {
  const { data: clusters, isLoading } = useListSkillClusters();
  const [search, setSearch] = useState("");
  const [clusterOpen, setClusterOpen] = useState(false);
  const [skillOpenForCluster, setSkillOpenForCluster] = useState<number | null>(null);
  
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const createCluster = useCreateSkillCluster();
  const deleteCluster = useDeleteSkillCluster();
  const createSkill = useCreateSkill();
  const deleteSkill = useDeleteSkill();

  const clusterForm = useForm<z.infer<typeof clusterSchema>>({
    resolver: zodResolver(clusterSchema),
    defaultValues: {
      name: "",
      description: "",
      weight: 1,
    },
  });

  const skillForm = useForm<z.infer<typeof skillSchema>>({
    resolver: zodResolver(skillSchema),
    defaultValues: {
      name: "",
      description: "",
      maxScore: 5,
      weight: 1,
    },
  });

  const onClusterSubmit = (values: z.infer<typeof clusterSchema>) => {
    createCluster.mutate(
      { data: values },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/skill-clusters"] });
          setClusterOpen(false);
          clusterForm.reset();
          toast({ title: "Skill cluster created" });
        },
        onError: () => {
          toast({ title: "Error creating cluster", variant: "destructive" });
        },
      }
    );
  };

  const onSkillSubmit = (clusterId: number, values: z.infer<typeof skillSchema>) => {
    createSkill.mutate(
      { data: { ...values, clusterId } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/skill-clusters"] });
          setSkillOpenForCluster(null);
          skillForm.reset();
          toast({ title: "Skill created" });
        },
        onError: () => {
          toast({ title: "Error creating skill", variant: "destructive" });
        },
      }
    );
  };

  const handleDeleteCluster = (id: number) => {
    deleteCluster.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/skill-clusters"] });
          toast({ title: "Cluster deleted" });
        },
        onError: () => {
          toast({ title: "Error deleting cluster", variant: "destructive" });
        }
      }
    );
  };

  const handleDeleteSkill = (id: number) => {
    deleteSkill.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/skill-clusters"] });
          toast({ title: "Skill deleted" });
        },
        onError: () => {
          toast({ title: "Error deleting skill", variant: "destructive" });
        }
      }
    );
  };

  const filteredClusters = clusters?.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.skills?.some(s => s.name.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Skills Library</h1>
            <p className="text-muted-foreground mt-1">Manage skill clusters and individual competencies.</p>
          </div>
          <Dialog open={clusterOpen} onOpenChange={setClusterOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                New Cluster
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Skill Cluster</DialogTitle>
              </DialogHeader>
              <Form {...clusterForm}>
                <form onSubmit={clusterForm.handleSubmit(onClusterSubmit)} className="space-y-4">
                  <FormField
                    control={clusterForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Cluster Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Strategic Thinking" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={clusterForm.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Optional description..." {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={clusterForm.control}
                    name="weight"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Weight (Multiplier)</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.1" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="flex justify-end pt-4">
                    <Button type="submit" disabled={createCluster.isPending}>
                      {createCluster.isPending ? "Creating..." : "Create Cluster"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="flex items-center">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search skills and clusters..."
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : filteredClusters && filteredClusters.length > 0 ? (
          <Accordion type="multiple" className="space-y-4">
            {filteredClusters.map((cluster) => (
              <AccordionItem key={cluster.id} value={`cluster-${cluster.id}`} className="border bg-card rounded-lg overflow-hidden">
                <AccordionTrigger className="px-6 py-4 hover:no-underline hover:bg-muted/30">
                  <div className="flex items-center justify-between w-full pr-4">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded bg-primary/10 flex items-center justify-center">
                        <Layers className="h-4 w-4 text-primary" />
                      </div>
                      <div className="text-left">
                        <div className="font-semibold">{cluster.name}</div>
                        <div className="text-sm text-muted-foreground font-normal">
                          {cluster.skills?.length || 0} skills • Weight: {cluster.weight}
                        </div>
                      </div>
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-6 pb-6 pt-2">
                  {cluster.description && (
                    <p className="text-sm text-muted-foreground mb-6">{cluster.description}</p>
                  )}
                  
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-medium">Skills in this cluster</h4>
                      <div className="flex items-center gap-2">
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="outline" size="sm" className="text-destructive border-destructive/20 hover:bg-destructive/10">
                              <Trash2 className="h-4 w-4 mr-1.5" /> Delete Cluster
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete Cluster?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This will delete the cluster and all skills within it. This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDeleteCluster(cluster.id)} className="bg-destructive text-destructive-foreground">
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>

                        <Dialog open={skillOpenForCluster === cluster.id} onOpenChange={(open) => setSkillOpenForCluster(open ? cluster.id : null)}>
                          <DialogTrigger asChild>
                            <Button size="sm">
                              <Plus className="mr-2 h-4 w-4" /> Add Skill
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Add Skill to {cluster.name}</DialogTitle>
                            </DialogHeader>
                            <Form {...skillForm}>
                              <form onSubmit={skillForm.handleSubmit((v) => onSkillSubmit(cluster.id, v))} className="space-y-4">
                                <FormField
                                  control={skillForm.control}
                                  name="name"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>Skill Name</FormLabel>
                                      <FormControl>
                                        <Input placeholder="Market Analysis" {...field} />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                <FormField
                                  control={skillForm.control}
                                  name="description"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>Description</FormLabel>
                                      <FormControl>
                                        <Textarea placeholder="Optional description..." {...field} />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                <div className="grid grid-cols-2 gap-4">
                                  <FormField
                                    control={skillForm.control}
                                    name="maxScore"
                                    render={({ field }) => (
                                      <FormItem>
                                        <FormLabel>Max Score</FormLabel>
                                        <FormControl>
                                          <Input type="number" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />
                                  <FormField
                                    control={skillForm.control}
                                    name="weight"
                                    render={({ field }) => (
                                      <FormItem>
                                        <FormLabel>Weight</FormLabel>
                                        <FormControl>
                                          <Input type="number" step="0.1" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />
                                </div>
                                <div className="flex justify-end pt-4">
                                  <Button type="submit" disabled={createSkill.isPending}>
                                    {createSkill.isPending ? "Adding..." : "Add Skill"}
                                  </Button>
                                </div>
                              </form>
                            </Form>
                          </DialogContent>
                        </Dialog>
                      </div>
                    </div>

                    {cluster.skills && cluster.skills.length > 0 ? (
                      <div className="border rounded-md divide-y">
                        {cluster.skills.map(skill => (
                          <div key={skill.id} className="flex items-center justify-between p-3 bg-card hover:bg-muted/20 transition-colors">
                            <div>
                              <div className="font-medium text-sm">{skill.name}</div>
                              {skill.description && (
                                <div className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{skill.description}</div>
                              )}
                            </div>
                            <div className="flex items-center gap-4 text-sm">
                              <div className="text-muted-foreground">Max: {skill.maxScore}</div>
                              <div className="text-muted-foreground">Wt: {skill.weight}</div>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive">
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Delete Skill?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      This will delete the skill. This action cannot be undone.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleDeleteSkill(skill.id)} className="bg-destructive text-destructive-foreground">
                                      Delete
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-sm text-muted-foreground text-center p-4 border rounded-md border-dashed">
                        No skills in this cluster yet.
                      </div>
                    )}
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Layers className="h-12 w-12 text-muted-foreground/50" />
            <h3 className="mt-4 text-lg font-semibold">No skill clusters</h3>
            <p className="text-sm text-muted-foreground mt-2">
              Create your first skill cluster to start building the library.
            </p>
          </div>
        )}
      </div>
    </Layout>
  );
}
