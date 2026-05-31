import Link from "next/link";

import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

import { DeferredDefaultSections } from "./_components/deferred-sections";
import { MetricCards } from "./_components/metric-cards";

export default function Page() {
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <Card className="border-dashed bg-muted/20">
        <CardHeader className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <CardTitle className="text-base">Operations drilldown</CardTitle>
            <CardDescription>
              Jump to the multi-page operations hub, run health checks, and open conditional incident views.
            </CardDescription>
          </div>
          <Button asChild size="sm" variant="secondary">
            <Link href="/dashboard/operations">
              Open Operations
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="text-muted-foreground text-sm">
          Prefer the incident view directly?{" "}
          <Link href="/dashboard/operations/incidents?severity=high" className="font-medium text-foreground underline">
            Start at high severity
          </Link>
          .
        </CardContent>
      </Card>
      <MetricCards />
      <DeferredDefaultSections />
    </div>
  );
}
