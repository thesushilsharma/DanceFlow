import { Suspense } from "react";
import { getDocuments } from "@/app/actions/documents";
import { DocumentsTable } from "@/components/documents/documents-table";
import { UploadDocumentDialog } from "@/components/documents/upload-document-dialog";
import { Skeleton } from "@/components/ui/skeleton";

export default function DocumentsPage() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Documents</h1>
          <p className="text-muted-foreground mt-1">
            Manage contracts, waivers, and other documents
          </p>
        </div>
        <UploadDocumentDialog />
      </div>

      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <DocumentsContent />
      </Suspense>
    </div>
  );
}

async function DocumentsContent() {
  const documents = await getDocuments();
  return <DocumentsTable initialDocuments={documents ?? []} />;
}
