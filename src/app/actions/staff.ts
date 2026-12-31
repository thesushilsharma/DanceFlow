"use server";

import { eq } from "drizzle-orm";
import { cacheLife, cacheTag, updateTag } from "next/cache";
import { db } from "@/drizzle/db";
import { staff } from "@/drizzle/schema";
import { CACHE_TAGS } from "@/lib/cache-tags";

async function fetchStaffCached() {
  "use cache";
  cacheTag(CACHE_TAGS.staff);
  cacheLife("minutes");

  const staffData = await db.select().from(staff);
  return staffData.map((s) => ({
    ...s,
    name: `${s.firstName} ${s.lastName}`,
  }));
}

function invalidateStaffTags() {
  updateTag(CACHE_TAGS.staff);
  updateTag(CACHE_TAGS.classes);
}

export async function getStaff() {
  try {
    return await fetchStaffCached();
  } catch (error) {
    console.error("Error fetching staff:", error);
    throw new Error("Failed to fetch staff");
  }
}

export async function createStaff(formData: FormData) {
  try {
    const firstName = formData.get("firstName") as string;
    const lastName = formData.get("lastName") as string;
    const email = formData.get("email") as string;
    const phone = formData.get("phone") as string;
    const role = formData.get("role") as string;
    const specialization = formData.get("specialization") as string;
    const hireDate = formData.get("hireDate") as string;
    const salary = formData.get("salary") as string;
    const status = (formData.get("status") as string) || "active";

    // Handle comma-separated specializations
    const specializations = specialization
      ? specialization
          .split(",")
          .map((s) => s.trim())
          .filter((s) => s.length > 0)
      : undefined;

    await db.insert(staff).values({
      firstName,
      lastName,
      email,
      phone,
      role,
      specializations,
      hireDate,
      salary: salary ? salary : undefined,
      status,
    });

    invalidateStaffTags();
    return { success: true };
  } catch (error) {
    console.error("Error creating staff:", error);
    return { success: false, error: "Failed to create staff member" };
  }
}

export async function deleteStaff(id: string) {
  try {
    await db.delete(staff).where(eq(staff.id, id));
    invalidateStaffTags();
    return { success: true };
  } catch (error) {
    console.error("Error deleting staff:", error);
    return { success: false, error: "Failed to delete staff member" };
  }
}

export async function updateStaff(id: string, formData: FormData) {
  try {
    const firstName = formData.get("firstName") as string;
    const lastName = formData.get("lastName") as string;
    const email = formData.get("email") as string;
    const phone = formData.get("phone") as string;
    const role = formData.get("role") as string;
    const specialization = formData.get("specialization") as string;
    const status = formData.get("status") as string;

    const specializations = specialization
      ? specialization
          .split(",")
          .map((s) => s.trim())
          .filter((s) => s.length > 0)
      : undefined;

    await db
      .update(staff)
      .set({ firstName, lastName, email, phone, role, specializations, status })
      .where(eq(staff.id, id));

    invalidateStaffTags();
    return { success: true };
  } catch (error) {
    console.error("Error updating staff:", error);
    return { success: false, error: "Failed to update staff member" };
  }
}
