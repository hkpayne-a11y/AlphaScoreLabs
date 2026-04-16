import { Layout } from "@/components/layout";

export default function Settings() {
  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Settings</h1>
          <p className="text-muted-foreground mt-1">Application configuration and preferences.</p>
        </div>
        <div className="rounded-md border p-8 flex items-center justify-center text-muted-foreground bg-card">
          Settings configuration module placeholder.
        </div>
      </div>
    </Layout>
  );
}
