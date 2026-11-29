"use client";

import { BarChart3, PieChart, LayoutDashboard, Table2, TrendingUp, MapPin } from "lucide-react";

type ChartOption = "bars" | "pie" | "kpi" | "table" | "line" | "map";

const OPTIONS: { value: ChartOption; label: string; icon: typeof BarChart3 }[] = [
  { value: "bars", label: "Barras", icon: BarChart3 },
  { value: "line", label: "Línea", icon: TrendingUp },
  { value: "pie", label: "Circular", icon: PieChart },
  { value: "map", label: "Mapa", icon: MapPin },
  { value: "kpi", label: "KPI", icon: LayoutDashboard },
  { value: "table", label: "Tabla", icon: Table2 },
];

const TYPE_OPTIONS: Record<string, ChartOption[]> = {
  radio: ["bars", "line", "pie", "kpi", "table"],
  select: ["bars", "line", "pie", "kpi", "table"],
  checkbox: ["bars", "line", "pie", "kpi", "table"],
  number: ["bars", "line", "pie", "kpi", "table"],
  cuantitativo: ["bars", "line", "pie", "kpi", "table"],
  categorical: ["bars", "line", "pie", "kpi", "table", "map"],
  geo: ["map", "bars", "table"],
  temporal: ["line", "bars", "table"],
  date: ["line", "bars", "table"],
  text: ["table"],
  textarea: ["table"],
  email: ["kpi", "table"],
  tel: ["kpi", "table"],
};

interface SelectorVisualizacionProps {
  tipo: string;
  chartType: string;
  onChange: (tipo: string) => void;
}

export default function SelectorVisualizacion({
  tipo,
  chartType,
  onChange,
}: SelectorVisualizacionProps) {
  const available = TYPE_OPTIONS[tipo] ?? ["table"];

  return (
    <div className="flex gap-1 flex-wrap">
      {available.map((opt) => {
        const option = OPTIONS.find((o) => o.value === opt)!;
        const active = chartType === opt;
        return (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full border transition-all ${
              active
                ? "bg-primary text-primary-foreground border-primary shadow-sm"
                : "bg-background text-muted-foreground border-gray-500 hover:bg-accent hover:text-accent-foreground"
            }`}
          >
            <option.icon className="h-3.5 w-3.5" />
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
