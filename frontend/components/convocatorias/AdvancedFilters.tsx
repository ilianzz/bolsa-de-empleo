"use client";

import { DollarSign, X } from "lucide-react";
import { FilterSelect, FilterOption, getFilterColor } from "@/components/shared/FilterSelect";

const SALARIOS: FilterOption[] = [
  { value: "", label: "Todos los rangos", color: getFilterColor("todos") },
  { value: "a_convenir", label: "A convenir", color: getFilterColor("todos") },
  { value: "1000000-2000000", label: "$1.000.000 – $2.000.000", color: getFilterColor("todos") },
  { value: "2000000-3000000", label: "$2.000.000 – $3.000.000", color: getFilterColor("todos") },
  { value: "3000000-4000000", label: "$3.000.000 – $4.000.000", color: getFilterColor("todos") },
  { value: "4000000-5000000", label: "$4.000.000 – $5.000.000", color: getFilterColor("todos") },
  { value: "5000000-6000000", label: "$5.000.000 – $6.000.000", color: getFilterColor("todos") },
  { value: "6000000-7000000", label: "$6.000.000 – $7.000.000", color: getFilterColor("todos") },
  { value: "7000000-8000000", label: "$7.000.000 – $8.000.000", color: getFilterColor("todos") },
  { value: "8000000-9000000", label: "$8.000.000 – $9.000.000", color: getFilterColor("todos") },
  { value: "9000000-10000000", label: "$9.000.000 – $10.000.000", color: getFilterColor("todos") },
  { value: "10000000+", label: "Mayor de $10.000.000", color: getFilterColor("todos") },
];

interface Props {
  values: Record<string, any>;
  onChange: (updates: Partial<Record<string, any>>) => void;
}

const MODALIDADES: FilterOption[] = [
  { value: "", label: "Todas las modalidades", color: getFilterColor("todos") },
  { value: "presencial", label: "Presencial", color: getFilterColor("presencial") },
  { value: "remoto", label: "Remoto", color: getFilterColor("remoto") },
  { value: "hibrido", label: "Híbrido", color: getFilterColor("hibrido") },
];

const TIPOS_CONTRATO: FilterOption[] = [
  { value: "", label: "Cualquier tipo", color: getFilterColor("todos") },
  { value: "tiempo completo", label: "Tiempo completo", color: getFilterColor("tiempo completo") },
  { value: "medio tiempo", label: "Medio tiempo", color: getFilterColor("medio tiempo") },
  { value: "por obra", label: "Por obra o labor", color: getFilterColor("por obra") },
  { value: "practicas", label: "Prácticas", color: getFilterColor("practicas") },
  { value: "freelance", label: "Freelance", color: getFilterColor("freelance") },
];

export default function AdvancedFilters({ values, onChange }: Props) {
  return (
    <div className="space-y-5">
      {/* Modalidad */}
      <div>
        <span className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
          Modalidad
        </span>
        <FilterSelect
          options={MODALIDADES}
          value={values.modalidad || ""}
          onChange={(val) => onChange({ modalidad: val })}
          placeholder="Modalidad"
          showIcon={false}
        />
      </div>



      {/* Tipo de contrato */}
      <div>
        <span className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
          Tipo de contrato
        </span>
        <FilterSelect
          options={TIPOS_CONTRATO}
          value={values.tipo_contrato || ""}
          onChange={(val) => onChange({ tipo_contrato: val })}
          placeholder="Tipo de contrato"
          showIcon={false}
        />
      </div>

      {/* Rango de salario */}
      <div>
        <span className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
          Rango salarial (COP)
        </span>
        {values.salario_range === "a_convenir" ? (
          <div className="space-y-2">
            <div className="relative">
              <DollarSign size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              <input
                type="text" inputMode="numeric"
                placeholder="Sal. mín"
                value={values.salario_min ? Number(values.salario_min).toLocaleString("es-CO") : ""}
                onChange={(e) => {
                  const raw = e.target.value.replace(/\D/g, "");
                  onChange({ salario_min: raw || undefined });
                }}
                className={`w-full text-xs border rounded-lg pl-7 pr-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary-blue ${
                  values.salario_min && values.salario_max && Number(values.salario_max) < Number(values.salario_min)
                    ? "border-red-500 bg-red-50"
                    : "border-gray-300"
                }`}
              />
            </div>
            <div className="relative">
              <DollarSign size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              <input
                type="text" inputMode="numeric"
                placeholder="Sal. máx"
                value={values.salario_max ? Number(values.salario_max).toLocaleString("es-CO") : ""}
                onChange={(e) => {
                  const raw = e.target.value.replace(/\D/g, "");
                  onChange({ salario_max: raw || undefined });
                }}
                className={`w-full text-xs border rounded-lg pl-7 pr-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary-blue ${
                  values.salario_min && values.salario_max && Number(values.salario_max) < Number(values.salario_min)
                    ? "border-red-500 bg-red-50"
                    : "border-gray-300"
                }`}
              />
            </div>
            {values.salario_min && values.salario_max && Number(values.salario_max) < Number(values.salario_min) && (
              <p className="text-[10px] text-red-600">El salario máximo debe ser mayor o igual al salario mínimo</p>
            )}
            <button type="button" onClick={() => onChange({ salario_range: "", salario_min: undefined, salario_max: undefined })}
              className="flex items-center gap-1 text-[10px] text-red-500 hover:text-red-700 transition-colors"
            >
              <X size={10} /> Limpiar filtro salarial
            </button>
          </div>
        ) : (
          <FilterSelect
            options={SALARIOS}
            value={values.salario_range || ""}
            onChange={(val) => {
              onChange({ salario_range: val, salario_min: undefined, salario_max: undefined });
            }}
            placeholder="Rango salarial"
            showIcon={false}
          />
        )}
      </div>

    </div>
  );
}
