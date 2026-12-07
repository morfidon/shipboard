import type { Metadata } from "next";
import { Suspense } from "react";
import { MyIssues } from "@/components/my-issues";
import {
  ProjectStatsList,
  ProjectStatsSkeleton,
} from "@/components/project-stats";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <p className="mt-2 text-muted-foreground">Your team at a glance.</p>
      <div className="mt-6">
        <Suspense fallback={<ProjectStatsSkeleton />}>
          <ProjectStatsList />
        </Suspense>
      </div>
      {/* Behind a flag: most people get nothing here, so no skeleton. */}
      <Suspense fallback={null}>
        <MyIssues />
      </Suspense>
    </div>
  );
}
