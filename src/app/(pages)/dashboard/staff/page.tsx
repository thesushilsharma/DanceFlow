import { Plus } from "lucide-react";
import { Suspense } from "react";
import { getStaff } from "@/app/actions/staff";
import { AddStaffDialog } from "@/components/staff/add-staff-dialog";
import { StaffTable } from "@/components/staff/staff-table";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export default function StaffPage() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Staff</h1>
          <p className="text-muted-foreground mt-1">
            Manage instructors and administrative staff
          </p>
        </div>
        <AddStaffDialog>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Add Staff Member
          </Button>
        </AddStaffDialog>
      </div>

      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <StaffContent />
      </Suspense>
    </div>
  );
}

async function StaffContent() {
  const staff = await getStaff();
  return <StaffTable initialStaff={staff} />;
}
