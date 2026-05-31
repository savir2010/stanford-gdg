"use client";

import * as React from "react";

import Link from "next/link";

import { Activity, ArrowRight, RefreshCw, Terminal } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

type HealthPayload = { ok?: boolean; service?: string; checkedAt?: string };
type PulsePayload = {
  ok?: boolean;
  status?: string;
  checks?: { id: string; state: string; detail: string }[];
  code?: string;
  message?: string;
  checkedAt?: string;
};

async function readJson<T>(response: Response): Promise<T> {
  return (await response.json()) as T;
}

export function OperationsConsole() {
  const [health, setHealth] = React.useState<HealthPayload | null>(null);
  const [pulse, setPulse] = React.useState<PulsePayload | null>(null);
  const [healthError, setHealthError] = React.useState<string | null>(null);
  const [pulseError, setPulseError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [advanced, setAdvanced] = React.useState(false);
  const [environment, setEnvironment] = React.useState<"prod" | "stage">("prod");
  const [lastRunAt, setLastRunAt] = React.useState<string | null>(null);

  const runChecks = React.useCallback(async (opts?: { simulatePulseError?: boolean }) => {
    setLoading(true);
    setHealthError(null);
    setPulseError(null);
    setLastRunAt(new Date().toISOString());

    try {
      const healthRes = await fetch("/api/health", { cache: "no-store" });
      if (!healthRes.ok) {
        setHealth(null);
        setHealthError(`Health returned HTTP ${healthRes.status}`);
      } else {
        setHealth(await readJson<HealthPayload>(healthRes));
      }
    } catch (e) {
      setHealth(null);
      setHealthError(e instanceof Error ? e.message : "Health request failed");
    }

    try {
      const pulseUrl = opts?.simulatePulseError ? "/api/operations/pulse?simulate=error" : "/api/operations/pulse";
      const pulseRes = await fetch(pulseUrl, { cache: "no-store" });
      const body = await readJson<PulsePayload>(pulseRes);
      if (!pulseRes.ok) {
        setPulse(null);
        setPulseError(body.message ?? `Pulse returned HTTP ${pulseRes.status}`);
      } else {
        setPulse(body);
      }
    } catch (e) {
      setPulse(null);
      setPulseError(e instanceof Error ? e.message : "Pulse request failed");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void runChecks();
  }, [runChecks]);

  const allGreen = Boolean(health?.ok && pulse?.ok && !healthError && !pulseError);
  const baseUrl = typeof window !== "undefined" ? `${window.location.origin}` : "http://localhost:3000";

  return (
    <div className="flex flex-col gap-4">
      {!allGreen && (
        <Alert variant="destructive">
          <Activity />
          <AlertTitle>Attention needed</AlertTitle>
          <AlertDescription>
            One or more checks failed. Use{" "}
            <Link href="/dashboard/operations/incidents?severity=high" className="font-medium underline">
              Incidents
            </Link>{" "}
            to triage, or re-run diagnostics after deploy.
          </AlertDescription>
        </Alert>
      )}

      {environment === "stage" && allGreen && (
        <Alert>
          <Terminal />
          <AlertTitle>Stage environment</AlertTitle>
          <AlertDescription>
            Metrics here are synthetic. Switch to production context before paging anyone.
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-4 rounded-lg border bg-card/40 p-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-muted-foreground text-sm">Context</span>
            <div className="flex gap-1">
              <Button
                size="sm"
                variant={environment === "prod" ? "default" : "outline"}
                onClick={() => setEnvironment("prod")}
              >
                Production
              </Button>
              <Button
                size="sm"
                variant={environment === "stage" ? "default" : "outline"}
                onClick={() => setEnvironment("stage")}
              >
                Staging
              </Button>
            </div>
            {environment === "prod" ? (
              <Badge variant="secondary">live traffic</Badge>
            ) : (
              <Badge variant="outline">fixtures only</Badge>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Switch id="ops-advanced" checked={advanced} onCheckedChange={setAdvanced} />
            <Label htmlFor="ops-advanced" className="text-muted-foreground text-sm">
              Show operator panels (curl, deep links)
            </Label>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => void runChecks()} disabled={loading}>
            <RefreshCw className={cn("size-4", loading && "animate-spin")} />
            Re-run diagnostics
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void runChecks({ simulatePulseError: true })}
            disabled={loading}
          >
            Simulate pulse failure
          </Button>
          <Button asChild size="sm">
            <Link href="/dashboard/operations/incidents?severity=critical&ticket=OPS-2048">
              Open critical incident
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
      </div>

      <Tabs defaultValue="status">
        <TabsList>
          <TabsTrigger value="status">Live status</TabsTrigger>
          <TabsTrigger value="routing">Page drilldown</TabsTrigger>
        </TabsList>
        <TabsContent value="status" className="mt-4 flex flex-col gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Health</CardTitle>
                <CardDescription>/api/health</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {healthError && <p className="text-destructive">{healthError}</p>}
                {health && !healthError && (
                  <>
                    <p>
                      Service: <span className="font-medium">{health.service}</span>
                    </p>
                    <p className="text-muted-foreground">Checked {health.checkedAt}</p>
                  </>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Operations pulse</CardTitle>
                <CardDescription>/api/operations/pulse</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {pulseError && <p className="text-destructive">{pulseError}</p>}
                {pulse?.checks && !pulseError && (
                  <ul className="space-y-1">
                    {pulse.checks.map((c) => (
                      <li key={c.id} className="flex justify-between gap-2">
                        <span className="font-medium">{c.id}</span>
                        <span className="text-muted-foreground">{c.detail}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {pulse?.checkedAt && !pulseError && <p className="text-muted-foreground">Checked {pulse.checkedAt}</p>}
              </CardContent>
            </Card>
          </div>
          {lastRunAt && <p className="text-muted-foreground text-xs">Client run finished at {lastRunAt}</p>}
        </TabsContent>
        <TabsContent value="routing" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Cross-page flows</CardTitle>
              <CardDescription>Jump between hub and detail views to exercise navigation.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 text-sm">
              <p className="text-muted-foreground">
                Start on this hub, then open an incident with different severities. Breadcrumbs on the detail page
                return you here.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="secondary" size="sm">
                  <Link href="/dashboard/operations/incidents?severity=low">Low noise</Link>
                </Button>
                <Button asChild variant="secondary" size="sm">
                  <Link href="/dashboard/operations/incidents?severity=high">High severity</Link>
                </Button>
                <Button asChild variant="secondary" size="sm">
                  <Link href="/dashboard/default">Back to Default dashboard</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {advanced && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Terminal className="size-4" />
              Shell probes (curl)
            </CardTitle>
            <CardDescription>Run these while `next dev` or `next start` is listening.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 font-mono text-xs">
            <pre className="overflow-x-auto rounded-md border bg-muted/50 p-3">
              {`curl -sf "${baseUrl}/api/health" | jq .`}
            </pre>
            <pre className="overflow-x-auto rounded-md border bg-muted/50 p-3">
              {`code=$(curl -sS -o /tmp/pulse.json -w "%{http_code}" "${baseUrl}/api/operations/pulse"); echo "$code"; cat /tmp/pulse.json`}
            </pre>
            <pre className="overflow-x-auto rounded-md border bg-muted/50 p-3">
              {`curl -sS -o /dev/null -w "%{http_code}\\n" "${baseUrl}/api/operations/pulse?simulate=error"`}
            </pre>
          </CardContent>
          <CardFooter className="text-muted-foreground text-xs">
            Prefer automation? Run <span className="font-mono">pnpm check:api</span> from the project root.
          </CardFooter>
        </Card>
      )}
    </div>
  );
}
