"use server";

import { and, eq, gte, inArray, sql } from "drizzle-orm";
import { io } from "next/cache";
import { db } from "@/drizzle/db";
import {
  attendance,
  classes,
  enrollments,
  expenses,
  payments,
} from "@/drizzle/schema";
import { REVENUE_PAYMENT_STATUSES } from "@/lib/payment-status";

export async function getFinancialStats() {
  await io();
  try {
    const now = new Date();
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
      .toISOString()
      .split("T")[0];

    const [revenue, expensesTotal] = await Promise.all([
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
        .select({
          total: sql<string>`COALESCE(sum(CAST(${expenses.amount} AS DECIMAL)), 0)`,
        })
        .from(expenses)
        .where(gte(expenses.expenseDate, firstDayOfMonth)),
    ]);

    const totalRevenue = Number.parseFloat(revenue[0]?.total || "0");
    const totalExpenses = Number.parseFloat(expensesTotal[0]?.total || "0");

    return {
      totalRevenue,
      totalExpenses,
      netProfit: totalRevenue - totalExpenses,
    };
  } catch (error) {
    console.error("Failed to fetch financial stats:", error);
    return {
      totalRevenue: 0,
      totalExpenses: 0,
      netProfit: 0,
    };
  }
}

export async function getClassPerformance() {
  try {
    const classPerformance = await db
      .select({
        className: classes.name,
        classId: classes.id,
        capacity: classes.maxCapacity,
        enrolled: sql<number>`count(distinct ${enrollments.studentId})`,
      })
      .from(classes)
      .leftJoin(enrollments, eq(enrollments.classId, classes.id))
      .where(eq(classes.status, "active"))
      .groupBy(classes.id, classes.name, classes.maxCapacity);

    return classPerformance;
  } catch (error) {
    console.error("Failed to fetch class performance:", error);
    return [];
  }
}

export async function getAttendanceStats() {
  await io();
  try {
    const now = new Date();
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
      .toISOString()
      .split("T")[0];

    const [totalAttendance, presentCount, lateCount] = await Promise.all([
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
      db
        .select({ count: sql<number>`count(*)` })
        .from(attendance)
        .where(
          and(
            gte(attendance.attendanceDate, firstDayOfMonth),
            eq(attendance.status, "late"),
          ),
        ),
    ]);

    const total = totalAttendance[0]?.count || 0;
    const present = presentCount[0]?.count || 0;
    const late = lateCount[0]?.count || 0;

    return {
      overallRate: total > 0 ? Math.round((present / total) * 100) : 0,
      lateRate: total > 0 ? Math.round((late / total) * 100) : 0,
      totalRecords: total,
    };
  } catch (error) {
    console.error("Failed to fetch attendance stats:", error);
    return {
      overallRate: 0,
      lateRate: 0,
      totalRecords: 0,
    };
  }
}

export async function getMonthlyRevenueData() {
  await io();
  try {
    const now = new Date();
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1)
      .toISOString()
      .split("T")[0];

    const revenueData = await db
      .select({
        month: sql<string>`to_char(${payments.paymentDate}::date, 'Mon')`,
        revenue: sql<string>`COALESCE(sum(CAST(${payments.amount} AS DECIMAL)), 0)`,
      })
      .from(payments)
      .where(
        and(
          gte(payments.paymentDate, sixMonthsAgo),
          inArray(payments.status, [...REVENUE_PAYMENT_STATUSES]),
        ),
      )
      .groupBy(sql`to_char(${payments.paymentDate}::date, 'Mon')`);

    return revenueData.map((item) => ({
      month: item.month,
      revenue: Number.parseFloat(item.revenue || "0"),
    }));
  } catch (error) {
    console.error("Failed to fetch monthly revenue data:", error);
    return [];
  }
}

export async function getEnrollmentTrends() {
  await io();
  try {
    const now = new Date();
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1)
      .toISOString()
      .split("T")[0];

    const enrollmentData = await db
      .select({
        month: sql<string>`to_char(${enrollments.enrollmentDate}::date, 'Mon')`,
        enrollments: sql<number>`count(*)`,
      })
      .from(enrollments)
      .where(gte(enrollments.enrollmentDate, sixMonthsAgo))
      .groupBy(sql`to_char(${enrollments.enrollmentDate}::date, 'Mon')`);

    return enrollmentData;
  } catch (error) {
    console.error("Failed to fetch enrollment trends:", error);
    return [];
  }
}
