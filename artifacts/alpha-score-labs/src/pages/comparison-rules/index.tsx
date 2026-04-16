import { useState } from "react";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Search, Scale, Trash2 } from "lucide-react";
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
  FormDescription,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  useListComparisonRules,
  useCreateComparisonRuleSet,
  useDeleteComparisonRuleSet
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
import { format } from "date-fns";

const ruleSetSchema = z.object({
  name: z.string().min(1, "Name is required"),
  comparisonGroupSource: z.enum(["cohort", "role", "geography", "business_unit", "assessor_group", "custom"]),
  metricType: z.enum(["average", "median", "percentile", "standard_deviation"]),
  positiveVarianceThreshold: z.coerce.number().min(0),
  negativeVarianceThreshold: z.coerce.number().min(0),
  onParToleranceBand: z.coerce.number().min(0),
  minimumGroupSize: z.coerce.number().min(1),
  enableHiddenStrength: z.boolean(),
  enableBlindSpot: z.boolean(),
  enableEmerging: z.boolean(),
  enableDevelopmentRisk: z.boolean(),
  enableAligned: z.boolean(),
  applyAtSkillLevel: z.boolean(),
  applyAtClusterLevel: z.boolean(),
  applyAtOverallLevel: z.boolean(),
  isActive: z.boolean(),
});

export default function ComparisonRules() {
  const { data: ruleSets, isLoading } = useListComparisonRules();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const createRuleSet = useCreateComparisonRuleSet();
  const deleteRuleSet = useDeleteComparisonRuleSet();

  const form = useForm<z.infer<typeof ruleSetSchema>>({
    resolver: zodResolver(ruleSetSchema),
    defaultValues: {
      name: "",
      comparisonGroupSource: "role",
      metricType: "average",
      positiveVarianceThreshold: 0.5,
      negativeVarianceThreshold: -0.5,
      onParToleranceBand: 0.2,
      minimumGroupSize: 3,
      enableHiddenStrength: true,
      enableBlindSpot: true,
      enableEmerging: true,
      enableDevelopmentRisk: true,
      enableAligned: true,
      applyAtSkillLevel: true,
      applyAtClusterLevel: true,
      applyAtOverallLevel: true,
      isActive: true,
    },
  });

  const onSubmit = (values: z.infer<typeof ruleSetSchema>) => {
    createRuleSet.mutate(
      { data: values },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/comparison-rules"] });
          setOpen(false);
          form.reset();
          toast({ title: "Comparison rule set created" });
        },
        onError: () => {
          toast({ title: "Error creating rule set", variant: "destructive" });
        },
      }
    );
  };

  const handleDelete = (id: number) => {
    deleteRuleSet.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/comparison-rules"] });
          toast({ title: "Rule set deleted" });
        },
        onError: () => {
          toast({ title: "Error deleting rule set", variant: "destructive" });
        }
      }
    );
  };

  const filteredRuleSets = ruleSets?.filter((rs) =>
    rs.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Comparison Rules</h1>
            <p className="text-muted-foreground mt-1">Configure peer comparison logic and insight thresholds.</p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                New Rule Set
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create Comparison Rule Set</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem className="col-span-2">
                          <FormLabel>Rule Set Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Standard Leadership Comparison" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="comparisonGroupSource"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Group Source</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select source" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="cohort">Cohort</SelectItem>
                              <SelectItem value="role">Role</SelectItem>
                              <SelectItem value="geography">Geography</SelectItem>
                              <SelectItem value="business_unit">Business Unit</SelectItem>
                              <SelectItem value="assessor_group">Assessor Group</SelectItem>
                              <SelectItem value="custom">Custom</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="metricType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Metric Type</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select metric" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="average">Average (Mean)</SelectItem>
                              <SelectItem value="median">Median</SelectItem>
                              <SelectItem value="percentile">Percentile</SelectItem>
                              <SelectItem value="standard_deviation">Standard Deviation</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-lg font-medium border-b pb-2">Thresholds</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="positiveVarianceThreshold"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Positive Variance (+)</FormLabel>
                            <FormControl>
                              <Input type="number" step="0.1" {...field} />
                            </FormControl>
                            <FormDescription>Threshold for "Above Average"</FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="negativeVarianceThreshold"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Negative Variance (-)</FormLabel>
                            <FormControl>
                              <Input type="number" step="0.1" {...field} />
                            </FormControl>
                            <FormDescription>Threshold for "Below Average" (use negative number)</FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="onParToleranceBand"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>On-Par Tolerance (+/-)</FormLabel>
                            <FormControl>
                              <Input type="number" step="0.1" {...field} />
                            </FormControl>
                            <FormDescription>Band defining "On Par"</FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="minimumGroupSize"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Minimum Group Size</FormLabel>
                            <FormControl>
                              <Input type="number" {...field} />
                            </FormControl>
                            <FormDescription>Minimum peers needed to compare</FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-lg font-medium border-b pb-2">Insight Tags & Scope</h3>
                    <div className="grid grid-cols-2 gap-6">
                      <div className="space-y-3">
                        <FormField
                          control={form.control}
                          name="enableHiddenStrength"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                              <div className="space-y-0.5">
                                <FormLabel>Hidden Strengths</FormLabel>
                              </div>
                              <FormControl>
                                <Switch checked={field.value} onCheckedChange={field.onChange} />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="enableBlindSpot"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                              <div className="space-y-0.5">
                                <FormLabel>Blind Spots</FormLabel>
                              </div>
                              <FormControl>
                                <Switch checked={field.value} onCheckedChange={field.onChange} />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="enableAligned"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                              <div className="space-y-0.5">
                                <FormLabel>Aligned Insights</FormLabel>
                              </div>
                              <FormControl>
                                <Switch checked={field.value} onCheckedChange={field.onChange} />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                      </div>
                      <div className="space-y-3">
                        <FormField
                          control={form.control}
                          name="applyAtSkillLevel"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                              <div className="space-y-0.5">
                                <FormLabel>Apply to Skills</FormLabel>
                              </div>
                              <FormControl>
                                <Switch checked={field.value} onCheckedChange={field.onChange} />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="applyAtClusterLevel"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                              <div className="space-y-0.5">
                                <FormLabel>Apply to Clusters</FormLabel>
                              </div>
                              <FormControl>
                                <Switch checked={field.value} onCheckedChange={field.onChange} />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="applyAtOverallLevel"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                              <div className="space-y-0.5">
                                <FormLabel>Apply to Overall</FormLabel>
                              </div>
                              <FormControl>
                                <Switch checked={field.value} onCheckedChange={field.onChange} />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end pt-4">
                    <Button type="submit" disabled={createRuleSet.isPending}>
                      {createRuleSet.isPending ? "Creating..." : "Save Rule Set"}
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
              placeholder="Search rule sets..."
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2">
            <Skeleton className="h-48 w-full" />
            <Skeleton className="h-48 w-full" />
          </div>
        ) : filteredRuleSets && filteredRuleSets.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredRuleSets.map((rs) => (
              <Card key={rs.id} className="flex flex-col">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <CardTitle className="text-lg">{rs.name}</CardTitle>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive -mr-2 -mt-2">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Rule Set?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will permanently delete the rule set. Projects using this rule set may be affected.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDelete(rs.id)} className="bg-destructive text-destructive-foreground">
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                  <div className="text-sm text-muted-foreground capitalize flex items-center">
                    <Scale className="h-3 w-3 mr-1" />
                    {rs.comparisonGroupSource.replace('_', ' ')} • {rs.metricType.replace('_', ' ')}
                  </div>
                </CardHeader>
                <CardContent className="flex-1 flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-2 text-sm border bg-muted/30 rounded-md p-3">
                      <div>
                        <div className="text-muted-foreground text-xs">Positive Thresh</div>
                        <div className="font-mono">{rs.positiveVarianceThreshold > 0 ? '+' : ''}{rs.positiveVarianceThreshold}</div>
                      </div>
                      <div>
                        <div className="text-muted-foreground text-xs">Negative Thresh</div>
                        <div className="font-mono">{rs.negativeVarianceThreshold > 0 ? '+' : ''}{rs.negativeVarianceThreshold}</div>
                      </div>
                      <div className="col-span-2 pt-1 mt-1 border-t">
                        <div className="text-muted-foreground text-xs">Min Group Size: {rs.minimumGroupSize}</div>
                      </div>
                    </div>
                  </div>
                  <div className="text-xs text-muted-foreground mt-4 pt-4 border-t">
                    Updated {format(new Date(rs.updatedAt), "MMM d, yyyy")}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Scale className="h-12 w-12 text-muted-foreground/50" />
            <h3 className="mt-4 text-lg font-semibold">No comparison rules</h3>
            <p className="text-sm text-muted-foreground mt-2">
              Create rules to define how peer comparisons are calculated.
            </p>
          </div>
        )}
      </div>
    </Layout>
  );
}
