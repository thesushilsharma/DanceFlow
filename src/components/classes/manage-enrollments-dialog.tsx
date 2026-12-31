"use client";

import {
  type ColumnDef,
  type ColumnFiltersState,
  type SortingState,
  useTable,
} from "@tanstack/react-table";
import {
  ArrowUpDown,
  Check,
  ChevronsUpDown,
  Loader2,
  Trash2,
  UserPlus,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useTransition,
} from "react";
import {
  addEnrollment,
  getClassEnrollments,
  removeEnrollment,
  updateEnrollmentStatus,
} from "@/app/actions/classes";
import { getStudents } from "@/app/actions/students";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  type DataTableFeatures,
  dataTableFeatures,
} from "@/components/ui/data-table-features";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

type Enrollment = {
  id: string;
  studentId: string;
  studentFirstName: string;
  studentLastName: string;
  studentEmail: string | null;
  studentLevel: string | null;
  enrollmentDate: string;
  status: string;
  paymentStatus: string;
};

type Student = {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  level: string | null;
  status: string;
};

const statusColors = {
  active: "bg-green-500/10 text-green-700 dark:text-green-400",
  dropped: "bg-red-500/10 text-red-700 dark:text-red-400",
  completed: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
};

const paymentStatusColors = {
  pending: "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400",
  paid: "bg-green-500/10 text-green-700 dark:text-green-400",
  partial: "bg-orange-500/10 text-orange-700 dark:text-orange-400",
  overdue: "bg-red-500/10 text-red-700 dark:text-red-400",
};

export function ManageEnrollmentsDialog({
  open,
  onOpenChange,
  classId,
  className,
  capacity,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  classId: string;
  className: string;
  capacity: number;
}) {
  const [isPending, startTransition] = useTransition();
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
  const [comboboxOpen, setComboboxOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);

  // TanStack Table state
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = useState("");

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [enrollmentsData, studentsData] = await Promise.all([
        getClassEnrollments(classId),
        getStudents(),
      ]);
      setEnrollments(enrollmentsData as Enrollment[]);
      const enrolledStudentIds = new Set(
        enrollmentsData.map((e) => e.studentId),
      );
      const availableStudents = studentsData.filter(
        (s) => !enrolledStudentIds.has(s.id) && s.status === "active",
      );
      setStudents(availableStudents as Student[]);
    } catch (error) {
      console.error("Error loading data:", error);
      toast.add({
        type: "error",
        description: "Failed to load enrollment data",
        priority: "high",
      });
    } finally {
      setIsLoading(false);
    }
  }, [classId]);

  useEffect(() => {
    if (open) {
      loadData();
    }
  }, [open, loadData]);

  const handleAddEnrollment = useCallback(() => {
    if (selectedStudents.length === 0) {
      toast.add({
        type: "error",
        description: "Please select at least one student",
        priority: "high",
      });
      return;
    }
    startTransition(async () => {
      const result = await addEnrollment(classId, selectedStudents);
      if (result.success) {
        toast.add({
          type: "success",
          description: "Students enrolled successfully",
        });
        setSelectedStudents([]);
        await loadData();
      } else {
        toast.add({
          type: "error",
          description: result.error,
          priority: "high",
        });
      }
    });
  }, [selectedStudents, classId, loadData]);

  const handleRemoveEnrollment = useCallback(
    (enrollmentId: string, studentName: string) => {
      if (
        !confirm(
          `Are you sure you want to remove ${studentName} from this class?`,
        )
      )
        return;
      startTransition(async () => {
        const result = await removeEnrollment(enrollmentId);
        if (result.success) {
          toast.add({
            type: "success",
            description: "Student removed successfully",
          });
          await loadData();
        } else {
          toast.add({
            type: "error",
            description: result.error,
            priority: "high",
          });
        }
      });
    },
    [loadData],
  );

  const handleStatusChange = useCallback(
    (enrollmentId: string, newStatus: string, currentPaymentStatus: string) => {
      startTransition(async () => {
        const result = await updateEnrollmentStatus(
          enrollmentId,
          newStatus,
          currentPaymentStatus,
        );
        if (result.success) {
          toast.add({
            type: "success",
            description: "Status updated successfully",
          });
          await loadData();
        } else {
          toast.add({
            type: "error",
            description: result.error,
            priority: "high",
          });
        }
      });
    },
    [loadData],
  );

  const handlePaymentStatusChange = useCallback(
    (enrollmentId: string, currentStatus: string, newPaymentStatus: string) => {
      startTransition(async () => {
        const result = await updateEnrollmentStatus(
          enrollmentId,
          currentStatus,
          newPaymentStatus,
        );
        if (result.success) {
          toast.add({
            type: "success",
            description: "Payment status updated successfully",
          });
          await loadData();
        } else {
          toast.add({
            type: "error",
            description: result.error,
            priority: "high",
          });
        }
      });
    },
    [loadData],
  );

  const filteredStudents = students.filter(
    (student) =>
      student.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.email?.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  // TanStack column definitions — 5 compact columns, no horizontal scroll
  const columns = useMemo<ColumnDef<DataTableFeatures, Enrollment>[]>(
    () => [
      {
        // Student name + email stacked
        id: "student",
        accessorFn: (row) =>
          `${row.studentFirstName} ${row.studentLastName} ${row.studentEmail ?? ""}`,
        header: ({ column }) => (
          <Button
            variant="ghost"
            size="sm"
            className="-ml-3 h-8 font-medium"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            Student
            <ArrowUpDown className="ml-2 h-3.5 w-3.5" />
          </Button>
        ),
        cell: ({ row }) => (
          <div className="min-w-0">
            <div className="font-medium leading-snug">
              {row.original.studentFirstName} {row.original.studentLastName}
            </div>
            <div className="text-xs text-muted-foreground truncate">
              {row.original.studentEmail || "—"}
            </div>
          </div>
        ),
      },
      {
        // Level + enrolled date stacked
        id: "info",
        accessorFn: (row) => `${row.studentLevel ?? ""} ${row.enrollmentDate}`,
        header: ({ column }) => (
          <Button
            variant="ghost"
            size="sm"
            className="-ml-3 h-8 font-medium"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            Info
            <ArrowUpDown className="ml-2 h-3.5 w-3.5" />
          </Button>
        ),
        cell: ({ row }) => (
          <div className="space-y-0.5">
            {row.original.studentLevel ? (
              <Badge variant="outline" className="capitalize text-xs">
                {row.original.studentLevel}
              </Badge>
            ) : (
              <span className="text-xs text-muted-foreground">No level</span>
            )}
            <div className="text-xs text-muted-foreground">
              {row.original.enrollmentDate}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => (
          <Select
            value={row.original.status}
            onValueChange={(value) =>
              value &&
              handleStatusChange(
                row.original.id,
                value,
                row.original.paymentStatus,
              )
            }
            disabled={isPending}
          >
            <SelectTrigger className="h-8 w-[110px] border-0 bg-transparent p-0 shadow-none focus:ring-0">
              <Badge
                variant="secondary"
                className={
                  statusColors[row.original.status as keyof typeof statusColors]
                }
              >
                {row.original.status}
              </Badge>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="dropped">Dropped</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
        ),
      },
      {
        accessorKey: "paymentStatus",
        header: "Payment",
        cell: ({ row }) => (
          <Select
            value={row.original.paymentStatus}
            onValueChange={(value) =>
              value &&
              handlePaymentStatusChange(
                row.original.id,
                row.original.status,
                value,
              )
            }
            disabled={isPending}
          >
            <SelectTrigger className="h-8 w-[110px] border-0 bg-transparent p-0 shadow-none focus:ring-0">
              <Badge
                variant="secondary"
                className={
                  paymentStatusColors[
                    row.original
                      .paymentStatus as keyof typeof paymentStatusColors
                  ]
                }
              >
                {row.original.paymentStatus}
              </Badge>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="partial">Partial</SelectItem>
              <SelectItem value="overdue">Overdue</SelectItem>
            </SelectContent>
          </Select>
        ),
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => (
          <div className="flex justify-end">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-destructive"
              onClick={() =>
                handleRemoveEnrollment(
                  row.original.id,
                  `${row.original.studentFirstName} ${row.original.studentLastName}`,
                )
              }
              disabled={isPending}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ),
      },
    ],
    [
      isPending,
      handleStatusChange,
      handlePaymentStatusChange,
      handleRemoveEnrollment,
    ],
  );

  const table = useTable({
    features: dataTableFeatures,
    data: enrollments,
    columns,
    state: { sorting, columnFilters, globalFilter },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
  });

  const enrollmentCount = enrollments.length;
  const atCapacity = enrollmentCount >= capacity;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] max-w-5xl flex-col p-0">
        {/* Header */}
        <div className="border-b px-6 py-4">
          <DialogHeader>
            <DialogTitle className="text-xl">
              Manage Enrollments — {className}
            </DialogTitle>
            <DialogDescription>
              <span
                className={
                  atCapacity
                    ? "text-yellow-600 dark:text-yellow-400 font-medium"
                    : ""
                }
              >
                {enrollmentCount} / {capacity} students enrolled
              </span>
              {atCapacity && " · Class is at full capacity"}
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* Body: scrollable */}
        <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
          {/* Add Student Section */}
          <div className="rounded-lg border bg-muted/30 p-4">
            <h3 className="mb-3 text-sm font-semibold">Add Student to Class</h3>
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-[200px] flex-1 space-y-1.5">
                <Label
                  htmlFor="student-search"
                  className="text-xs text-muted-foreground"
                >
                  Search
                </Label>
                <Input
                  id="student-search"
                  placeholder="Name or email…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  disabled={isPending}
                  className="h-9"
                />
              </div>
              <div className="min-w-[260px] flex-1 space-y-1.5">
                <Label
                  htmlFor="student-select"
                  className="text-xs text-muted-foreground"
                >
                  Select Students
                </Label>
                <Popover open={comboboxOpen} onOpenChange={setComboboxOpen}>
                  <PopoverTrigger
                    render={
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={comboboxOpen}
                        disabled={isPending || atCapacity}
                        className="h-9 w-full justify-between font-normal"
                      />
                    }
                  >
                    {selectedStudents.length > 0
                      ? `${selectedStudents.length} student(s) selected`
                      : "Select students..."}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </PopoverTrigger>
                  <PopoverContent className="w-full p-0" align="start">
                    <Command>
                      <CommandInput
                        placeholder="Search students..."
                        className="h-9"
                      />
                      <CommandList>
                        <CommandEmpty>No student found.</CommandEmpty>
                        <CommandGroup>
                          {filteredStudents.map((student) => {
                            const isSelected = selectedStudents.includes(
                              student.id,
                            );
                            return (
                              <CommandItem
                                key={student.id}
                                value={`${student.firstName} ${student.lastName} ${student.email || ""}`}
                                onSelect={() => {
                                  setSelectedStudents((current) =>
                                    isSelected
                                      ? current.filter(
                                          (id) => id !== student.id,
                                        )
                                      : [...current, student.id],
                                  );
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    isSelected ? "opacity-100" : "opacity-0",
                                  )}
                                />
                                {student.firstName} {student.lastName}
                                {student.level && ` (${student.level})`}
                              </CommandItem>
                            );
                          })}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
              <Button
                onClick={handleAddEnrollment}
                disabled={
                  isPending || selectedStudents.length === 0 || atCapacity
                }
                className="h-9 shrink-0 gap-2"
              >
                <UserPlus className="h-4 w-4" />
                Enroll
              </Button>
            </div>
          </div>

          {/* Enrollments Table */}
          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {/* Table filter + count */}
              <div className="flex items-center justify-between gap-3">
                <Input
                  placeholder="Filter enrolled students…"
                  value={globalFilter}
                  onChange={(e) => setGlobalFilter(e.target.value)}
                  className="h-8 max-w-xs text-sm"
                />
                <span className="text-xs text-muted-foreground">
                  {table.getFilteredRowModel().rows.length} of{" "}
                  {enrollments.length} students
                </span>
              </div>

              <div className="rounded-lg border">
                <Table>
                  <TableHeader>
                    {table.getHeaderGroups().map((headerGroup) => (
                      <TableRow
                        key={headerGroup.id}
                        className="hover:bg-transparent"
                      >
                        {headerGroup.headers.map((header) => (
                          <TableHead key={header.id}>
                            {header.isPlaceholder ? null : (
                              <table.FlexRender header={header} />
                            )}
                          </TableHead>
                        ))}
                      </TableRow>
                    ))}
                  </TableHeader>
                  <TableBody>
                    {table.getRowModel().rows.length ? (
                      table.getRowModel().rows.map((row) => (
                        <TableRow key={row.id} className="group">
                          {row.getVisibleCells().map((cell) => (
                            <TableCell key={cell.id}>
                              <table.FlexRender cell={cell} />
                            </TableCell>
                          ))}
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell
                          colSpan={columns.length}
                          className="h-24 text-center text-muted-foreground"
                        >
                          No students enrolled yet
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
