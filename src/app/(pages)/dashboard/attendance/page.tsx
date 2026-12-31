import { Suspense } from "react";
import { getClasses } from "@/app/actions/classes";
import { AttendanceTracker } from "@/components/attendance/attendance-tracker";
import { Skeleton } from "@/components/ui/skeleton";

export default function AttendancePage() {
  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Attendance</h1>
        <p className="text-muted-foreground mt-1">
          Track and manage student attendance
        </p>
      </div>

      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <AttendanceContent />
      </Suspense>
    </div>
  );
}

async function AttendanceContent() {
  const classes = await getClasses();
  return <AttendanceTracker classes={classes ?? []} />;
}
