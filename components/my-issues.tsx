import Link from "next/link";
import { StatusBadge } from "@/components/status-badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getIssuePermissions, getMyIssues } from "@/lib/data";
import { myIssuesFlag } from "@/lib/flags";

// A new feature on the dashboard: the open issues assigned to you. It sits
// behind a flag, so for everyone the flag is off for, nothing renders.
// The flag reads the session, so this waits for the request: the dashboard
// puts it inside Suspense, and the page keeps its static shell.
export async function MyIssues() {
  if (!(await myIssuesFlag())) {
    return null;
  }
  const [issues, can] = await Promise.all([
    getMyIssues(),
    getIssuePermissions(),
  ]);

  return (
    <Card className="mt-6 max-w-2xl">
      <CardHeader>
        <CardTitle>
          <h2>My issues</h2>
        </CardTitle>
        <CardDescription>
          Open issues assigned to you, the latest change first.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {issues.length === 0 ? (
          <p className="text-muted-foreground">
            Nothing is assigned to you right now.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {issues.map((issue) => (
              <li
                key={issue.id}
                className="flex items-center justify-between gap-4 rounded-lg border p-3"
              >
                <div className="flex flex-col">
                  {can.update ? (
                    <Link
                      href={`/projects/${issue.projectId}/issues/${issue.id}`}
                      className="hover:underline"
                    >
                      {issue.title}
                    </Link>
                  ) : (
                    <span>{issue.title}</span>
                  )}
                  <Link
                    href={`/projects/${issue.projectId}`}
                    className="text-sm text-muted-foreground hover:underline"
                  >
                    {issue.project}
                  </Link>
                </div>
                <StatusBadge status={issue.status} />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
