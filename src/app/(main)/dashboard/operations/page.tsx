import Link from "next/link";

import { OperationsConsole } from "./_components/operations-console";

export default function OperationsPage() {
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-1 text-muted-foreground text-sm">
          <Link href="/dashboard/default" className="hover:text-foreground hover:underline">
            Default
          </Link>
          <span aria-hidden>/</span>
          <span className="text-foreground">Operations</span>
        </div>
        <h1 className="font-semibold text-2xl tracking-tight">Operations console</h1>
        <p className="max-w-2xl text-muted-foreground text-sm">
          Hub view for synthetic health checks, conditional operator UI, and links into the incidents drilldown page.
        </p>
      </div>
      <OperationsConsole />
    </div>
  );
}
