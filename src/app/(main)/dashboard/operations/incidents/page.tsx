import Link from "next/link";

import { AlertTriangle, CheckCircle2, Info } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

type Severity = "critical" | "high" | "low" | "unknown";

function normalizeSeverity(value: string | undefined): Severity {
  if (value === "critical" || value === "high" || value === "low") {
    return value;
  }
  return "unknown";
}

type PageProps = {
  searchParams: Promise<{ severity?: string; ticket?: string }>;
};

export default async function IncidentsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const severity = normalizeSeverity(params.severity);
  const ticket = params.ticket?.trim() || null;

  const showRunbook = severity === "critical" || severity === "high";
  const showQuietMode = severity === "low";
  const showUnknownBanner = severity === "unknown";

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/dashboard/operations">Operations</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Incidents</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-semibold text-2xl tracking-tight">Incident drilldown</h1>
          <p className="text-muted-foreground text-sm">
            This page changes layout based on query parameters so crawlers and humans see branching UI.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-muted-foreground text-sm">Severity</span>
          <Badge variant={severity === "critical" ? "destructive" : severity === "high" ? "destructive" : "secondary"}>
            {severity}
          </Badge>
          {ticket && (
            <Badge variant="outline" className="font-mono">
              {ticket}
            </Badge>
          )}
        </div>
      </div>

      {showUnknownBanner && (
        <Card className="border-dashed">
          <CardHeader className="flex flex-row items-center gap-2 space-y-0">
            <Info className="size-4 text-muted-foreground" />
            <div>
              <CardTitle className="text-base">No severity provided</CardTitle>
              <CardDescription>
                Open a preset from the Operations hub or append{" "}
                <code className="rounded bg-muted px-1 py-0.5 text-xs">?severity=high</code> to the URL.
              </CardDescription>
            </div>
          </CardHeader>
        </Card>
      )}

      {showQuietMode && (
        <Card>
          <CardHeader className="flex flex-row items-center gap-2 space-y-0">
            <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
            <div>
              <CardTitle className="text-base">Low severity</CardTitle>
              <CardDescription>Automation created this ticket for visibility only—no paging.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="text-muted-foreground text-sm">
            Optional next step: attach logs and close after business hours review.
          </CardContent>
        </Card>
      )}

      {showRunbook && (
        <Card className="border-destructive/40">
          <CardHeader className="flex flex-row items-center gap-2 space-y-0">
            <AlertTriangle className="size-4 text-destructive" />
            <div>
              <CardTitle className="text-base">Active runbook</CardTitle>
              <CardDescription>
                {severity === "critical"
                  ? "Executive comms + rollback window engaged."
                  : "Engineering lead notified; customer comms optional."}
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Separator />
            <ol className="list-decimal space-y-2 pl-4">
              <li>Verify `/api/health` returns 200 from the shell.</li>
              <li>
                If pulse fails, capture{" "}
                <code className="rounded bg-muted px-1 py-0.5 text-xs">curl -v /api/operations/pulse</code> output.
              </li>
              <li>Link stakeholders back to the Operations hub for live charts.</li>
            </ol>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/operations">Return to Operations hub</Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/operations/incidents?severity=critical&ticket=OPS-9000">Swap to critical</Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/default">Default dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
