
import { Suspense } from "react"
import { Skeleton } from "@/components/ui/skeleton"
import { StudentTable } from "@/components/students/student-table"
import { AddStudentDialog } from "@/components/students/add-student-dialog"
import { getStudents } from "@/app/actions/students"
import { SearchStudents } from "@/components/students/search-students"

export default function StudentsPage() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Students</h1>
          <p className="text-muted-foreground mt-1">Manage your dance studio students</p>
        </div>
        <AddStudentDialog />
      </div>

      <SearchStudents />

      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <StudentsList />
      </Suspense>
    </div>
  )
}

async function StudentsList() {
  const students = await getStudents()
  return <StudentTable students={students} />
}
