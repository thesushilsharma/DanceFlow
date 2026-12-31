import { Suspense } from "react";
import { getStudents } from "@/app/actions/students";
import { AddStudentDialog } from "@/components/students/add-student-dialog";
import { SearchStudents } from "@/components/students/search-students";
import { StudentTable } from "@/components/students/student-table";
import { Skeleton } from "@/components/ui/skeleton";

export default function StudentsPage({
  searchParams,
}: PageProps<"/dashboard/students">) {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Students</h1>
          <p className="text-muted-foreground mt-1">
            Manage your dance studio students
          </p>
        </div>
        <AddStudentDialog />
      </div>

      <Suspense fallback={<Skeleton className="h-10 max-w-sm" />}>
        <SearchStudents />
      </Suspense>

      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <StudentsList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function StudentsList({
  searchParams,
}: Pick<PageProps<"/dashboard/students">, "searchParams">) {
  const { q } = await searchParams;
  const searchQuery = typeof q === "string" ? q : undefined;
  const students = await getStudents(searchQuery);
  return <StudentTable students={students} />;
}
