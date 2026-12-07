import { badgeVariants } from "@/components/ui/badge";
import type { IssueStatus } from "@/lib/data";

// No "use client" here: the badge is plain HTML, so a Server Component can
// show it without sending any JavaScript to the browser.
export const statusLabels = {
  todo: "To do",
  in_progress: "In progress",
  done: "Done",
};

export const statusVariants = {
  todo: "outline",
  in_progress: "default",
  done: "secondary",
} as const;

// For someone who may look but not change: the badge alone, no menu.
export function StatusBadge({ status }: { status: IssueStatus }) {
  return (
    <span className={badgeVariants({ variant: statusVariants[status] })}>
      {statusLabels[status]}
    </span>
  );
}
