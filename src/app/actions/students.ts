"use server"

import { cacheLife, cacheTag, updateTag } from "next/cache"
import { db } from "@/drizzle/db"
import { students } from "@/drizzle/schema"
import { CACHE_TAGS } from "@/lib/cache-tags"
import { eq, ilike, or } from "drizzle-orm"

async function fetchStudentsCached(searchQuery: string) {
  "use cache"
  cacheTag(CACHE_TAGS.students)
  cacheLife("minutes")

  const query = db.select().from(students)
  const allStudents = searchQuery
    ? await query.where(
        or(
          ilike(students.firstName, `%${searchQuery}%`),
          ilike(students.lastName, `%${searchQuery}%`),
          ilike(students.email, `%${searchQuery}%`),
        ),
      )
    : await query

  return allStudents.map((student) => ({
    id: student.id,
    firstName: student.firstName,
    lastName: student.lastName,
    dateOfBirth: String(student.dateOfBirth),
    email: student.email,
    phone: student.phone,
    level: student.level,
    status: student.status,
    enrollmentDate: String(student.enrollmentDate),
  }))
}

function invalidateStudentTags() {
  updateTag(CACHE_TAGS.students)
  updateTag(CACHE_TAGS.dashboard)
  updateTag(CACHE_TAGS.classes)
}

export async function getStudents(searchQuery?: string) {
  try {
    return await fetchStudentsCached(searchQuery?.trim() ?? "")
  } catch (error) {
    console.error("Error fetching students:", error)
    return []
  }
}

export async function createStudent(formData: FormData) {
  try {
    const firstName = formData.get("firstName") as string
    const lastName = formData.get("lastName") as string
    const dateOfBirth = formData.get("dateOfBirth") as string
    const email = formData.get("email") as string
    const phone = formData.get("phone") as string
    const address = formData.get("address") as string
    const emergencyContact = formData.get("emergencyContact") as string
    const emergencyPhone = formData.get("emergencyPhone") as string
    const level = formData.get("level") as string
    const status = (formData.get("status") as string) || "active"
    const medicalNotes = formData.get("medicalNotes") as string

    await db.insert(students).values({
      firstName,
      lastName,
      dateOfBirth,
      email,
      phone,
      address,
      emergencyContactName: emergencyContact,
      emergencyContactPhone: emergencyPhone,
      level,
      status,
      medicalConditions: medicalNotes,
      enrollmentDate: new Date().toISOString().split("T")[0],
    })

    invalidateStudentTags()
    return { success: true }
  } catch (error) {
    console.error("Error creating student:", error)
    return { success: false, error: "Failed to create student" }
  }
}

export async function deleteStudent(id: string) {
  try {
    await db.delete(students).where(eq(students.id, id))
    invalidateStudentTags()
    return { success: true }
  } catch (error) {
    console.error("Error deleting student:", error)
    return { success: false, error: "Failed to delete student" }
  }
}

export async function updateStudent(id: string, formData: FormData) {
  try {
    const firstName = formData.get("firstName") as string
    const lastName = formData.get("lastName") as string
    const dateOfBirth = formData.get("dateOfBirth") as string
    const email = formData.get("email") as string
    const phone = formData.get("phone") as string
    const level = formData.get("level") as string
    const status = formData.get("status") as string

    await db
      .update(students)
      .set({ firstName, lastName, dateOfBirth, email, phone, level, status })
      .where(eq(students.id, id))

    invalidateStudentTags()
    return { success: true }
  } catch (error) {
    console.error("Error updating student:", error)
    return { success: false, error: "Failed to update student" }
  }
}