import { Suspense } from "react";
import { getClasses } from "@/app/actions/classes";
import { getStaff } from "@/app/actions/staff";
import { AddClassDialog } from "@/components/classes/add-class-dialog";
import { ClassCalendar } from "@/components/classes/class-calendar";
import { ClassTable } from "@/components/classes/class-table";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function ClassesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6">
          <Skeleton className="h-96 w-full" />
        </div>
      }
    >
      <ClassesContent />
    </Suspense>
  );
}

async function ClassesContent() {
  const [classes, staff] = await Promise.all([getClasses(), getStaff()]);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Classes</h1>
          <p className="text-muted-foreground mt-1">
            Manage class schedules and enrollments
          </p>
        </div>
        <AddClassDialog staff={staff} />
      </div>

      <Tabs defaultValue="list" className="space-y-4">
        <TabsList>
          <TabsTrigger value="list">List View</TabsTrigger>
          <TabsTrigger value="calendar">Calendar View</TabsTrigger>
        </TabsList>
        <TabsContent value="list" className="space-y-4">
          <ClassTable classes={classes} staff={staff} />
        </TabsContent>
        <TabsContent value="calendar">
          <ClassCalendar classes={classes} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
