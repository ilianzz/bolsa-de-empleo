"use client";

import EmpresaLayout from "@/components/empresa/EmpresaLayout";
import DocsPortalButton from "@/components/DocsPortalButton";
import { BookOpen } from "lucide-react";

export default function DocumentacionEmpresa() {
  return (
    <EmpresaLayout>
      <div className="flex items-center justify-center min-h-[calc(100vh-6rem)]">
        <div className="max-w-md w-full">
          <div className="bg-panel-bg rounded-xl border border-gray-200 shadow-sm p-6 flex flex-col items-center text-center gap-4">
            <div className="size-16 rounded-2xl bg-green-50 flex items-center justify-center">
              <BookOpen size={32} className="text-green-700" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-800">Documentaci&oacute;n</h1>
              <p className="text-sm text-gray-500 mt-1">Accede a la gu&iacute;a del portal de empresa</p>
            </div>
            <DocsPortalButton rol="empresa" />
          </div>
        </div>
      </div>
    </EmpresaLayout>
  );
}
