"use client";

import AdminLayout from "@/components/admin/AdminLayout";
import DocsPortalButton from "@/components/DocsPortalButton";
import { BookOpen } from "lucide-react";

export default function DocumentacionConsultor() {
  return (
    <AdminLayout title="Documentaci&oacute;n" subtitle="Gu&iacute;a del portal del consultor">
      <div className="flex items-center justify-center min-h-[calc(100vh-6rem)]">
        <div className="max-w-md w-full">
          <div className="bg-panel-bg rounded-xl border border-gray-500 shadow-sm p-6 flex flex-col items-center text-center gap-4">
            <div className="size-16 rounded-2xl bg-green-50 flex items-center justify-center">
              <BookOpen size={32} className="text-green-700" />
            </div>
            <DocsPortalButton rol="consultor" />
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
