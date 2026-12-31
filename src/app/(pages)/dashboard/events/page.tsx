import { Plus } from "lucide-react";
import { Suspense } from "react";
import { getEvents } from "@/app/actions/events";
import { AddEventDialog } from "@/components/events/add-event-dialog";
import { EventsGrid } from "@/components/events/events-grid";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export default function EventsPage() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Events</h1>
          <p className="text-muted-foreground mt-1">
            Manage recitals, competitions, and performances
          </p>
        </div>
        <AddEventDialog>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Add Event
          </Button>
        </AddEventDialog>
      </div>

      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <EventsContent />
      </Suspense>
    </div>
  );
}

async function EventsContent() {
  const events = await getEvents();
  return <EventsGrid initialEvents={events ?? []} />;
}
