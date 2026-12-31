"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import { ArrowUpDown, CalendarIcon } from "lucide-react";
import { parseAsIsoDate, parseAsString, useQueryState } from "nuqs";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import {
  type AttendanceStatus,
  getAttendanceForClass,
  updateAttendance,
} from "@/app/actions/attendance";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import type { DataTableFeatures } from "@/components/ui/data-table-features";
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
  SelectValue,
} from "@/components/ui/select";

const statusOptions: {
  value: AttendanceStatus;
  label: string;
  color: string;
}[] = [
  {
    value: "present",
    label: "Present",
    color: "bg-green-500/10 text-green-700 dark:text-green-400",
  },
  {
    value: "absent",
    label: "Absent",
    color: "bg-red-500/10 text-red-700 dark:text-red-400",
  },
  {
    value: "late",
    label: "Late",
    color: "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400",
  },
  {
    value: "excused",
    label: "Excused",
    color: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
  },
];

export function AttendanceTracker({ classes }: { classes: any[] }) {
  const defaultClass = classes[0]?.id?.toString() || "";
  const [dateParam, setDateParam] = useQueryState("date", parseAsIsoDate);
  const [selectedClass, setSelectedClass] = useQueryState(
    "class",
    parseAsString.withDefault(defaultClass),
  );
  const date = useMemo(() => dateParam ?? new Date(), [dateParam]);
  const [attendanceData, setAttendanceData] = useState<any[]>([]);
  const [isPending, startTransition] = useTransition();

  // Use refs to keep latest values without causing re-renders
  const dateRef = useRef(date);
  const selectedClassRef = useRef(selectedClass);

  // Update refs when values change
  useEffect(() => {
    dateRef.current = date;
  }, [date]);

  useEffect(() => {
    selectedClassRef.current = selectedClass;
  }, [selectedClass]);

  useEffect(() => {
    if (selectedClass) {
      startTransition(async () => {
        const formattedDate = format(date, "yyyy-MM-dd");
        const result = await getAttendanceForClass(
          selectedClass,
          formattedDate,
        );
        if (result.success) {
          setAttendanceData(result.data || []);
        }
      });
    }
  }, [selectedClass, date]);

  const handleStatusChange = useCallback(
    (studentId: number, newStatus: AttendanceStatus, attendanceId?: number) => {
      startTransition(async () => {
        const formattedDate = format(dateRef.current, "yyyy-MM-dd");
        await updateAttendance(
          selectedClassRef.current,
          studentId.toString(),
          formattedDate,
          newStatus,
          attendanceId?.toString(),
        );

        setAttendanceData((prevData) =>
          prevData.map((s) =>
            s.id === studentId ? { ...s, status: newStatus } : s,
          ),
        );
      });
    },
    [],
  );

  const columns = useMemo<ColumnDef<DataTableFeatures, any>[]>(
    () => [
      {
        accessorKey: "name",
        header: ({ column }) => {
          return (
            <Button
              variant="ghost"
              onClick={() =>
                column.toggleSorting(column.getIsSorted() === "asc")
              }
              className="-ml-4 text-left font-medium"
            >
              Student Name
              <ArrowUpDown className="ml-2 h-4 w-4" />
            </Button>
          );
        },
        cell: ({ row }) => (
          <span className="font-medium">{row.original.name}</span>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => {
          const currentStatus = statusOptions.find(
            (s) => s.value === row.original.status,
          );
          return (
            <Badge variant="secondary" className={currentStatus?.color}>
              {currentStatus?.label}
            </Badge>
          );
        },
      },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => {
          const student = row.original;
          return (
            <Select
              items={statusOptions.map((o) => ({
                value: o.value,
                label: o.label,
              }))}
              value={student.status as AttendanceStatus}
              onValueChange={(value) => {
                if (value)
                  handleStatusChange(student.id, value, student.attendanceId);
              }}
              disabled={isPending}
            >
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {statusOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          );
        },
      },
    ],
    [isPending, handleStatusChange],
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <div className="w-64">
          <Select
            items={classes.map((cls) => ({
              value: cls.id.toString(),
              label: `${cls.name} - ${cls.schedule}`,
            }))}
            value={selectedClass}
            onValueChange={(value) => {
              if (value) setSelectedClass(value);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select a class" />
            </SelectTrigger>
            <SelectContent>
              {classes.map((cls) => (
                <SelectItem key={cls.id} value={cls.id.toString()}>
                  {cls.name} - {cls.schedule}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Popover>
          <PopoverTrigger
            render={
              <Button
                variant="outline"
                className="w-64 justify-start text-left font-normal bg-transparent"
              />
            }
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {date ? format(date, "PPP") : <span>Pick a date</span>}
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0">
            <Calendar
              mode="single"
              selected={date}
              onSelect={(day) => day && setDateParam(day)}
              autoFocus
            />
          </PopoverContent>
        </Popover>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Student Attendance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="border-none shadow-none">
            <DataTable
              columns={columns}
              data={attendanceData}
              searchKey="name"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
