"use client";

import dynamic from "next/dynamic";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function ChartCardSkeleton() {
  return (
    <Card className="@container/card">
      <CardHeader>
        <Skeleton className="h-5 w-48" />
        <Skeleton className="mt-2 h-4 w-64" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-80 w-full" />
      </CardContent>
    </Card>
  );
}

function TableCardSkeleton() {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-5 w-40" />
        <Skeleton className="mt-2 h-4 max-w-96" />
      </CardHeader>
      <CardContent className="space-y-3 pt-0">
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-64 w-full" />
      </CardContent>
    </Card>
  );
}

const PerformanceOverview = dynamic(() => import("./performance-overview").then((m) => m.PerformanceOverview), {
  loading: () => <ChartCardSkeleton />,
  ssr: false,
});

const SubscriberOverview = dynamic(() => import("./subscriber-overview").then((m) => m.SubscriberOverview), {
  loading: () => <TableCardSkeleton />,
  ssr: false,
});

export function DeferredDefaultSections() {
  return (
    <>
      <PerformanceOverview />
      <SubscriberOverview />
    </>
  );
}
