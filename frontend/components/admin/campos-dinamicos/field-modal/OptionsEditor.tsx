"use client";

import { useState, useRef } from "react";
import { Plus, X, GripVertical, CheckSquare, Circle, ChevronDown } from "lucide-react";
import { LazyMotion, domAnimation, m } from "framer-motion";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";
import { Button } from "@/components/ui/button";
import { CampoDinamicoPayload } from "@/lib/adminApi";

interface OptionsEditorProps {
    form: CampoDinamicoPayload;
    setForm: React.Dispatch<React.SetStateAction<CampoDinamicoPayload>>;
}

const TYPES_WITH_OPTIONS = ["select", "radio", "checkbox_group", "dropdown"];

const TYPE_ICONS: Record<string, React.ReactNode> = {
    select: <ChevronDown size={14} />,
    radio: <Circle size={14} />,
    checkbox_group: <CheckSquare size={14} />,
    dropdown: <ChevronDown size={14} />,
};

export function OptionsEditor({ form, setForm }: OptionsEditorProps) {
    const [newOption, setNewOption] = useState("");
    const [editingIdx, setEditingIdx] = useState<number | null>(null);
    const [editValue, setEditValue] = useState("");
    if (!TYPES_WITH_OPTIONS.includes(form.tipo)) return null;

    const opts = form.opciones || [];

    const addOption = () => {
        const val = newOption.trim();
        if (val && !opts.includes(val)) {
            setForm(f => ({ ...f, opciones: [...opts, val] }));
            setNewOption("");
        }
    };

    const removeOption = (idx: number) => {
        setForm(f => ({ ...f, opciones: opts.filter((_, i) => i !== idx) }));
    };

    const startEdit = (idx: number) => {
        setEditingIdx(idx);
        setEditValue(opts[idx]);
    };

    const saveEdit = (idx: number) => {
        const val = editValue.trim();
        if (val) {
            const newOpts = [...opts];
            newOpts[idx] = val;
            setForm(f => ({ ...f, opciones: newOpts }));
        }
        setEditingIdx(null);
    };

    const onDragEnd = (result: DropResult) => {
        if (!result.destination) return;
        const items = Array.from(opts);
        const [removed] = items.splice(result.source.index, 1);
        items.splice(result.destination.index, 0, removed);
        setForm(f => ({ ...f, opciones: items }));
    };

    return (
        <div className="space-y-3 bg-gray-50 p-4 rounded-xl border border-gray-500">
            <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">Opciones de respuesta</label>
                <span className="text-[10px] text-gray-400">{opts.length} opciones</span>
            </div>

            <div className="flex gap-2">
                <input
                    type="text"
                    value={newOption}
                    onChange={e => setNewOption(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addOption(); } }}
                    className="flex-1 border border-gray-500 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-dark bg-white"
                    placeholder="Escribe una opción y presiona Enter..."
                />
                <Button type="button" onClick={addOption} disabled={!newOption.trim()} className="px-3 py-2">
                    <Plus size={18} />
                </Button>
            </div>

            {opts.length > 0 ? (
                <DragDropContext onDragEnd={onDragEnd}>
                    <Droppable droppableId="options">
                        {(provided, snapshot) => (
                            <div
                                ref={provided.innerRef}
                                {...provided.droppableProps}
                                className={`space-y-1 min-h-[60px] p-2 rounded-xl border-2 border-dashed transition-all duration-200 ${
                                    snapshot.isDraggingOver
                                        ? "border-brand-dark bg-brand-dark/5"
                                        : "border-transparent"
                                }`}
                            >
                                {snapshot.isDraggingOver && (
                                    <div className="rounded-lg border-2 border-dashed border-brand-dark/30 bg-brand-dark/[0.02] h-10 flex items-center justify-center mb-1">
                                        <span className="text-[10px] text-brand-dark/40 font-semibold">Suelta aquí</span>
                                    </div>
                                )}
                                {opts.map((opt, idx) => (
                                    <Draggable key={`opt-${idx}`} draggableId={`opt-${idx}`} index={idx}>
                                        {(provided, snapshot) => (
                                            <m.div
                                                ref={provided.innerRef}
                                                {...provided.draggableProps}
                                                initial={false}
                                                animate={{ scale: 1, opacity: 1 }}
                                                className={`group flex items-center gap-2 bg-white rounded-lg px-3 py-2.5 border text-sm transition-all ${
                                                    snapshot.isDragging
                                                        ? "shadow-xl border-brand-dark/40 ring-1 ring-brand-dark/20"
                                                        : "border-gray-100 hover:border-gray-300 hover:shadow-sm"
                                                }`}
                                                style={{
                                                    ...provided.draggableProps.style,
                                                    zIndex: snapshot.isDragging ? 9999 : undefined,
                                                }}
                                            >
                                                <div {...provided.dragHandleProps} className="text-gray-300 hover:text-gray-600 cursor-grab active:cursor-grabbing p-1 -ml-1 rounded hover:bg-gray-100 transition-colors">
                                                    <GripVertical size={16} />
                                                </div>
                                                <span className="text-gray-400 shrink-0">{TYPE_ICONS[form.tipo]}</span>
                                                {editingIdx === idx ? (
                                                    <input type="text" value={editValue}
                                                        onChange={e => setEditValue(e.target.value)}
                                                        onBlur={() => saveEdit(idx)}
                                                        onKeyDown={e => { if (e.key === "Enter") saveEdit(idx); if (e.key === "Escape") setEditingIdx(null); }}
                                                        className="flex-1 border-b border-brand-dark py-0.5 text-sm outline-none bg-transparent"
                                                        autoFocus />
                                                ) : (
                                                    <span className="flex-1 text-gray-700" onDoubleClick={() => startEdit(idx)}>{opt}</span>
                                                )}
                                                <div className="flex gap-0.5 shrink-0">
                                                    <button type="button" onClick={() => startEdit(idx)}
                                                        className="p-1 text-gray-300 hover:text-blue-600 hover:bg-blue-50 rounded transition opacity-0 group-hover:opacity-100">
                                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                                                    </button>
                                                    <button type="button" onClick={() => removeOption(idx)}
                                                        className="p-1 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded transition">
                                                        <X size={12} />
                                                    </button>
                                                </div>
                                            </m.div>
                                        )}
                                    </Draggable>
                                ))}
                                {provided.placeholder}
                            </div>
                        )}
                    </Droppable>
                </DragDropContext>
            ) : (
                <p className="text-xs text-gray-400 italic text-center py-3">Agrega opciones usando el campo de arriba</p>
            )}

            {opts.length > 0 && (
                <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer pt-1">
                    <input type="checkbox" checked={form.opciones?.includes("__other__") ?? false}
                        onChange={e => {
                            if (e.target.checked) {
                                setForm(f => ({ ...f, opciones: [...opts, "__other__"] }));
                            } else {
                                setForm(f => ({ ...f, opciones: opts.filter(o => o !== "__other__") }));
                            }
                        }}
                        className="rounded border-gray-500 text-brand-dark focus:ring-brand-dark" />
                    Permitir respuesta "Otro" (texto libre)
                </label>
            )}
        </div>
    );
}
