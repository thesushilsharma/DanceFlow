"use server";

import { and, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { io } from "next/cache";
import { db } from "@/drizzle/db";
import {
  attendance,
  classes,
  enrollments,
  events,
  payments,
  students,
} from "@/drizzle/schema";
import { REVENUE_PAYMENT_STATUSES } from "@/lib/payment-status";

export async function getDashboardStats() {
  await io();
  try {
    const now = new Date();
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
      .toISOString()
      .split("T")[0];

    const [studentCount, classCount, revenue, totalAttendance, presentCount] =
      await Promise.all([
        db.select({ count: sql<number>`count(*)` }).from(students),
        db
          .select({ count: sql<number>`count(*)` })
          .from(classes)
          .where(eq(classes.status, "active")),
        db
          .select({
            total: sql<string>`COALESCE(sum(CAST(${payments.amount} AS DECIMAL)), 0)`,
          })
          .from(payments)
          .where(
            and(
              gte(payments.paymentDate, firstDayOfMonth),
              inArray(payments.status, [...REVENUE_PAYMENT_STATUSES]),
            ),
          ),
        db
          .select({ count: sql<number>`count(*)` })
          .from(attendance)
          .where(gte(attendance.attendanceDate, firstDayOfMonth)),
        db
          .select({ count: sql<number>`count(*)` })
          .from(attendance)
          .where(
            and(
              gte(attendance.attendanceDate, firstDayOfMonth),
              eq(attendance.status, "present"),
            ),
          ),
      ]);

    const attendanceRate =
      totalAttendance[0]?.count > 0
        ? Math.round(
            ((presentCount[0]?.count || 0) / totalAttendance[0].count) * 100,
          )
        : 0;

    return {
      totalStudents: studentCount[0]?.count || 0,
      activeClasses: classCount[0]?.count || 0,
      monthlyRevenue: Number.parseFloat(revenue[0]?.total || "0"),
      attendanceRate,
    };
  } catch (error) {
    console.error("Failed to fetch dashboard stats:", error);
    return {
      totalStudents: 0,
      activeClasses: 0,
      monthlyRevenue: 0,
      attendanceRate: 0,
    };
  }
}

export async function getRecentEnrollments() {
  try {
    const recentEnrollments = await db
      .select({
        studentName: sql<string>`${students.firstName} || ' ' || ${students.lastName}`,
        className: classes.name,
        enrolledAt: enrollments.enrollmentDate,
      })
      .from(enrollments)
      .innerJoin(students, eq(students.id, enrollments.studentId))
      .innerJoin(classes, eq(classes.id, enrollments.classId))
      .orderBy(desc(enrollments.enrollmentDate))
      .limit(5);

    return recentEnrollments;
  } catch (error) {
    console.error("Failed to fetch recent enrollments:", error);
    return [];
  }
}

export async function getUpcomingEvents() {
  await io();
  try {
    const today = new Date().toISOString().split("T")[0];

    const upcomingEvents = await db
      .select()
      .from(events)
      .where(gte(events.eventDate, today))
      .orderBy(events.eventDate)
      .limit(5);

    return upcomingEvents.map((event) => ({
      id: event.id,
      name: event.name,
      type: event.eventType,
      date: String(event.eventDate),
    }));
  } catch (error) {
    console.error("Failed to fetch upcoming events:", error);
    return [];
  }
}
