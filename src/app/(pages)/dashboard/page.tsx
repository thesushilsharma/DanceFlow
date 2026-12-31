import { formatDistanceToNow } from "date-fns";
import { Calendar, DollarSign, TrendingUp, Users } from "lucide-react";
import { io } from "next/cache";
import { Suspense, ViewTransition } from "react";
import {
  getDashboardStats,
  getRecentEnrollments,
  getUpcomingEvents,
} from "@/app/actions/dashboard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Welcome back! Here's an overview of your studio.
        </p>
      </div>

      <Suspense
        fallback={
          <ViewTransition exit="vt-slide-down" default="none">
            <DashboardSkeleton />
          </ViewTransition>
        }
      >
        <ViewTransition enter="vt-slide-up" default="none">
          <DashboardContent />
        </ViewTransition>
      </Suspense>
    </div>
  );
}

async function DashboardContent() {
  await io();
  const [stats, enrollments, events] = await Promise.all([
    getDashboardStats(),
    getRecentEnrollments(),
    getUpcomingEvents(),
  ]);

  return (
    <>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Total Students
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats?.totalStudents || 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Active enrolled students
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Active Classes
            </CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats?.activeClasses || 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Currently running
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Monthly Revenue
            </CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${stats?.monthlyRevenue?.toFixed(2) || "0.00"}
            </div>
            <p className="text-xs text-muted-foreground mt-1">This month</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Attendance Rate
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats?.attendanceRate || 0}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">This month</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent Enrollments</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {enrollments && enrollments.length > 0 ? (
                enrollments.map(
                  (
                    enrollment: {
                      studentName: string;
                      className: string;
                      enrolledAt: string;
                    },
                    i: number,
                  ) => (
                    <div
                      key={`${enrollment.studentName}-${enrollment.className}-${i}`}
                      className="flex items-center justify-between"
                    >
                      <div>
                        <p className="text-sm font-medium">
                          {enrollment.studentName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {enrollment.className}
                        </p>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(enrollment.enrolledAt), {
                          addSuffix: true,
                        })}
                      </span>
                    </div>
                  ),
                )
              ) : (
                <p className="text-sm text-muted-foreground">
                  No recent enrollments
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Upcoming Events</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {events && events.length > 0 ? (
                events.map(
                  (event: {
                    id: string;
                    name: string;
                    type: string;
                    date: string;
                  }) => (
                    <div
                      key={event.id}
                      className="flex items-center justify-between"
                    >
                      <div>
                        <p className="text-sm font-medium">{event.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {event.type}
                        </p>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {event.date}
                      </span>
                    </div>
                  ),
                )
              ) : (
                <p className="text-sm text-muted-foreground">
                  No upcoming events
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
