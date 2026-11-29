"use client";

import React, { useState, useEffect, useMemo } from "react";
import { carreraAdminApi, CarreraItem, CarreraPayload } from "@/lib/adminApi";
import { extractErrorMessage } from "@/lib/api";
import {
  Search, Filter, X, ChevronRight, Settings2,
  Plus, Pencil, Trash2, AlertTriangle,
  GraduationCap, Book, Layers, Building2,
  Award, IdCard
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { sileo } from "@/lib/sileo";
import { LazyMotion, domAnimation, m, AnimatePresence } from "framer-motion";

const CarrerasManager = () => {
  const [carreras, setCarreras] = useState<CarreraItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterNivel, setFilterNivel] = useState("all");
  const [filterEstado, setFilterEstado] = useState("all");

  const [currentCarrera, setCurrentCarrera] = useState<Partial<CarreraItem>>({
    nombre: "",
    nivel: "profesional",
    descripcion: "",
    is_active: true,
  });

  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);

  const niveles = [
    { value: "tecnico_profesional", label: "Técnico Profesional", color: "bg-orange-100 text-orange-700 border-orange-200", icon: <IdCard /> },
    { value: "tecnologico", label: "Tecnológico", color: "bg-blue-100 text-blue-700 border-blue-200", icon: <Layers /> },
    { value: "profesional", label: "Profesional", color: "bg-emerald-100 text-emerald-700 border-emerald-200", icon: <GraduationCap /> },
    { value: "especialista", label: "Especialización", color: "bg-purple-100 text-purple-700 border-purple-200", icon: <Building2 /> },
  ];

  useEffect(() => {
    loadCarreras();
  }, []);

  const loadCarreras = async () => {
    try {
      setLoading(true);
      const data = await carreraAdminApi.listar();
      setCarreras(data);
    } catch (error) {
      sileo.error({ description: "Error al cargar los programas académicos" });
    } finally {
      setLoading(false);
    }
  };

  const filteredCarreras = useMemo(() => {
    return carreras
      .filter(c => {
        const matchesSearch = c.nombre.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesNivel = filterNivel === "all" || c.nivel === filterNivel;
        const matchesEstado = filterEstado === "all" || (filterEstado === "active" ? c.is_active : !c.is_active);
        return matchesSearch && matchesNivel && matchesEstado;
      })
      .sort((a, b) => {
        const orderMap = new Map([["tecnico_profesional", 0], ["tecnologico", 1], ["profesional", 2], ["especialista", 3]]);
        const levelDiff = (orderMap.get(a.nivel) ?? 0) - (orderMap.get(b.nivel) ?? 0);
        if (levelDiff !== 0) return levelDiff;
        return a.nombre.localeCompare(b.nombre);
      });
  }, [carreras, searchTerm, filterNivel, filterEstado]);

  const stats = useMemo(() => {
    return {
      total: carreras.length,
      activos: carreras.filter(c => c.is_active).length,
      tecnicos: carreras.filter(c => { const s = new Set(["tecnico_profesional", "tecnologico"]); return s.has(c.nivel); }).length,
      posgrados: carreras.filter(c => c.nivel === "especialista").length,
    };
  }, [carreras]);

  const filteredGrouped = useMemo(() => {
    const groups: { nivel: string; label: string; color: string; carreras: CarreraItem[] }[] = [];
    for (const n of niveles) {
      if (filterNivel !== "all" && n.value !== filterNivel) continue;
      const filtered = carreras
        .filter(c => c.nivel === n.value)
        .filter(c => {
          const matchesSearch = c.nombre.toLowerCase().includes(searchTerm.toLowerCase());
          const matchesEstado = filterEstado === "all" || (filterEstado === "active" ? c.is_active : !c.is_active);
          return matchesSearch && matchesEstado;
        });
      if (filtered.length > 0) {
        groups.push({ nivel: n.value, label: n.label, color: n.color, carreras: filtered });
      }
    }
    return groups;
  }, [carreras, searchTerm, filterEstado, filterNivel]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const carreraId = currentCarrera.id || (currentCarrera as Record<string, any>)._id;
    
    try {
      if (isEditing && carreraId) {
        await carreraAdminApi.actualizar(carreraId, currentCarrera);
        sileo.success({ description: "Programa actualizado correctamente" });
      } else {
        await carreraAdminApi.crear(currentCarrera as CarreraPayload);
        sileo.success({ description: "Nuevo programa registrado" });
      }
      closeModal();
      loadCarreras();
    } catch (error) {
      sileo.error({ description: extractErrorMessage(error) || "Error al procesar la solicitud" });
    }
  };

  const handleEdit = (carrera: CarreraItem) => {
    setCurrentCarrera(carrera);
    setIsEditing(true);
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await carreraAdminApi.eliminar(id);
      sileo.success({ description: "Programa eliminado" });
      setShowDeleteConfirm(null);
      loadCarreras();
    } catch (error) {
      sileo.error({ description: "Error al eliminar el programa" });
    }
  };

  const closeModal = () => {
    setCurrentCarrera({ nombre: "", nivel: "profesional", descripcion: "", is_active: true });
    setIsEditing(false);
    setShowModal(false);
  };

  return (
    <div className="space-y-5 pb-8">
      {/* ── TOOLBAR ────────────────────────────────────────────────── */}
      <div className="flex flex-col xl:flex-row gap-3 items-stretch xl:items-center justify-between bg-panel-bg p-4 rounded-xl shadow-sm border border-gray-500">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            placeholder="Buscar programa..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-panel-bg border border-gray-500 focus:border-blue-400 focus:panel-bg rounded-lg outline-none transition-all text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-gray-5 rounded-lg border border-gray-500">
            <Filter size={14} className="text-gray-400" />
            <select
              value={filterNivel}
              onChange={(e) => setFilterNivel(e.target.value)}
              className="bg-panel-bg text-xs font-semibold text-gray-600 outline-none cursor-pointer"
            >
              <option value="all">Todos los Niveles</option>
              {niveles.map(n => <option key={n.value} value={n.value}>{n.label}</option>)}
            </select>
          </div>

          <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-panel-bg rounded-lg border border-gray-500">
            <Settings2 size={14} className="text-gray-400" />
            <select
              value={filterEstado}
              onChange={(e) => setFilterEstado(e.target.value)}
              className="bg-panel-bg text-xs font-semibold text-gray-600 outline-none cursor-pointer"
            >
              <option value="all">Cualquier Estado</option>
              <option value="active">Solo Activos</option>
              <option value="inactive">Solo Inactivos</option>
            </select>
          </div>

          <Button
              type="button"
            onClick={() => { setShowModal(true); setIsEditing(false); }}
            className="text-xs"
          >
            <Plus size={10} /> Nuevo Programa
          </Button>
        </div>
      </div>

      {/* ── TABLE ──────────────────────────────────────────────────── */}
      <div className="bg-panel-bg rounded-2xl shadow-sm border border-gray-500 overflow-hidden">
        <div className="overflow-x-auto">
          <div className="bg-surface-strong px-5 py-2.5 flex justify-between items-center border-b border-gray-500">
            <div className="flex items-center gap-1.5">
              <div className="w-1 h-1 rounded-full bg-blue-500" />
              <span className="text-[10px] text-blue-600 font-bold uppercase tracking-wider">{filteredCarreras.length} Programas mostrados</span>
            </div>
          </div>
          <table className="w-full text-[11px] border-separate border-spacing-0">
            <thead>
              <tr className="bg-surface-strong border-b border-gray-500">
                <th className="px-3 py-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wide">Programa</th>
                <th className="px-3 py-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wide">Estado</th>
                <th className="px-3 py-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wide text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              <AnimatePresence mode="popLayout">
                {loading ? (
                  <m.tr initial={{ opacity: 0 }} animate={{ opacity: 1 }} key="loading">
                    <td colSpan={3} className="px-5 py-16 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <div className="relative">
                          <div className="size-8 border-3 border-blue-100 rounded-full" />
                          <div className="size-8 border-3 border-t-blue-600 rounded-full animate-spin absolute inset-0" />
                        </div>
                        <span className="text-xs text-gray-500 font-bold uppercase tracking-wider">Cargando...</span>
                      </div>
                    </td>
                  </m.tr>
                ) : filteredCarreras.length === 0 ? (
                  <m.tr initial={{ opacity: 0 }} animate={{ opacity: 1 }} key="empty">
                    <td colSpan={3} className="px-5 py-16 text-center">
                      <div className="flex flex-col items-center gap-2 max-w-xs mx-auto">
                        <div className="size-12 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-300">
                          <Book size={20} />
                        </div>
                        <p className="text-gray-400 font-semibold text-sm">No encontramos programas que coincidan con tu búsqueda.</p>
                        <button type="button" onClick={() => { setSearchTerm(""); setFilterNivel("all"); }} className="text-blue-600 text-xs font-semibold hover:underline">Limpiar filtros</button>
                      </div>
                    </td>
                  </m.tr>
                ) : (
                  filteredGrouped.map((group) => (
                    <React.Fragment key={group.nivel}>
                      <tr className="bg-surface-strong border-b border-gray-500">
                        <td colSpan={3} className="px-3 py-2">
                          <div className="flex items-center gap-2">
                            <div className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${group.color}`}>
                              {niveles.find(n => n.value === group.nivel)?.icon}
                              <span>{group.label}</span>
                            </div>
                            <span className="text-[10px] text-gray-500 font-medium">({group.carreras.length})</span>
                          </div>
                        </td>
                      </tr>
                      {group.carreras.map((carrera, idx) => (
                        <m.tr
                          key={carrera.id || (carrera as Record<string, any>)._id}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.03 }}
                          className="group hover:bg-blue-50/30 transition-colors border-b border-gray-500"
                        >
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-3">
                              <div className={`size-8 rounded-lg flex items-center justify-center text-xs shadow-sm ${carrera.is_active ? 'bg-blue-50 text-blue-600' : 'bg-gray-100 text-gray-400'}`}>
                                {niveles.find(n => n.value === carrera.nivel)?.icon || <Award />}
                              </div>
                              <div className="flex flex-col min-w-0">
                                <span className="font-semibold text-gray-800 text-sm group-hover:text-blue-700 transition-colors truncate">{carrera.nombre}</span>
                                <span className="text-[10px] text-gray-500 font-medium truncate">{carrera.descripcion || 'Sin descripción'}</span>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            {carrera.is_active ? (
                              <div className="flex items-center gap-1.5">
                                <div className="size-1.5 rounded-full bg-emerald-500" />
                                <span className="text-[10px] font-bold text-emerald-600 uppercase">Activo</span>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5 opacity-50">
                                <div className="size-1.5 rounded-full bg-gray-400" />
                                <span className="text-[10px] font-bold text-gray-400 uppercase">Inactivo</span>
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <div className="flex justify-end gap-1.5 opacity-0 group-hover:opacity-100 transition-all">
                              <button
                                  type="button"
                                onClick={() => handleEdit(carrera)}
                                className="size-7 flex items-center justify-center bg-white text-blue-600 hover:bg-blue-600 hover:text-white rounded-lg shadow-sm border border-gray-500 transition-all"
                                title="Editar"
                              >
                                <Pencil size={11} />
                              </button>
                              <button
                                  type="button"
                                onClick={() => setShowDeleteConfirm(carrera.id || (carrera as Record<string, any>)._id)}
                                className="size-7 flex items-center justify-center bg-white text-red-600 hover:bg-red-600 hover:text-white rounded-lg shadow-sm border border-gray-500 transition-all"
                                title="Eliminar"
                              >
                                <Trash2 size={11} />
                              </button>
                            </div>
                          </td>
                        </m.tr>
                      ))}
                    </React.Fragment>
                  ))
                )}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      </div>

      {/* ── MODAL MINIMALISTA ───────────────────────────────────────── */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <m.div 
                initial={{ opacity: 0 }} 
                animate={{ opacity: 1 }} 
                exit={{ opacity: 0 }}
                onClick={closeModal}
                className="absolute inset-0 bg-black/20 backdrop-blur-sm" 
            />
            <m.div 
                initial={{ opacity: 0, y: 10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.98 }}
                className="bg-white rounded-[2rem] w-full max-w-lg shadow-xl border border-gray-500 overflow-hidden relative z-10"
            >
                <div className="px-8 pt-8 pb-4 flex justify-between items-start">
                    <div>
                        <h3 className="text-xl font-bold text-gray-900 tracking-tight">
                            {isEditing ? "Editar programa" : "Nuevo programa"}
                        </h3>
                        <p className="text-gray-400 text-xs font-medium mt-1">
                            Completa los detalles institucionales del programa.
                        </p>
                    </div>
                    <button 
                        type="button"
                        onClick={closeModal} 
                        className="text-gray-400 hover:text-gray-600 transition-colors p-2 hover:bg-gray-50 rounded-full"
                    >
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-8 pt-4 space-y-6">
                    <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Nombre oficial</label>
                        <input
                            type="text"
                            required
                            value={currentCarrera.nombre}
                            onChange={(e) => setCurrentCarrera({ ...currentCarrera, nombre: e.target.value })}
                            className="w-full px-4 py-3 bg-white border border-gray-500 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/5 outline-none transition-all text-sm font-medium text-gray-700 placeholder:text-gray-300"
                            placeholder="Ej: Ingeniería de Sistemas"
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Nivel académico</label>
                            <div className="relative">
                                <select
                                    value={currentCarrera.nivel}
                                    onChange={(e) => setCurrentCarrera({ ...currentCarrera, nivel: e.target.value })}
                                    className="w-full px-4 py-3 bg-white border border-gray-500 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/5 outline-none transition-all text-sm font-medium text-gray-700 appearance-none cursor-pointer"
                                >
                                    {niveles.map((n) => (
                                        <option key={n.value} value={n.value}>{n.label}</option>
                                    ))}
                                </select>
                                <ChevronRight className="absolute right-4 top-1/2 -translate-y-1/2 rotate-90 text-gray-400 pointer-events-none" size={14} />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Visibilidad</label>
                            <div
                                role="switch"
                                aria-checked={currentCarrera.is_active}
                                tabIndex={0}
                                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setCurrentCarrera({ ...currentCarrera, is_active: !currentCarrera.is_active }); }}
                                onClick={() => setCurrentCarrera({ ...currentCarrera, is_active: !currentCarrera.is_active })}
                                className="flex items-center gap-3 h-[46px] cursor-pointer group"
                            >
                                <div className={`w-10 h-6 rounded-full p-1 transition-all duration-300 ${currentCarrera.is_active ? 'bg-emerald-500' : 'bg-gray-200'}`}>
                                    <div className={`size-4 bg-white rounded-full shadow-sm transition-transform duration-300 ${currentCarrera.is_active ? 'translate-x-4' : 'translate-x-0'}`} />
                                </div>
                                <span className={`text-sm font-bold transition-colors ${currentCarrera.is_active ? 'text-emerald-600' : 'text-gray-400'}`}>
                                    {currentCarrera.is_active ? "Programa activo" : "Inactivo"}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Descripción corta (opcional)</label>
                        <textarea
                            value={currentCarrera.descripcion || ""}
                            onChange={(e) => setCurrentCarrera({ ...currentCarrera, descripcion: e.target.value })}
                            className="w-full px-4 py-3 bg-white border border-gray-500 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/5 outline-none transition-all text-sm min-h-[100px] resize-none font-medium text-gray-600 placeholder:text-gray-300"
                            placeholder="Agrega notas o detalles sobre el programa..."
                        />
                    </div>

                    <div className="flex gap-3 pt-4">
                        <button
                            type="button"
                            onClick={closeModal}
                            className="flex-1 px-4 py-3 text-gray-400 font-bold text-sm hover:bg-gray-50 rounded-xl transition-all"
                        >
                            Cancelar
                        </button>
                        <Button
                            type="submit"
                            className="flex-[2]"
                        >
                            {isEditing ? "Guardar cambios" : "Crear programa"}
                        </Button>
                    </div>
                </form>
            </m.div>
          </div>
        )}
      </AnimatePresence>
      {/* ── DELETE CONFIRM ─────────────────────────────────────────── */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <div className="fixed inset-0 flex items-center justify-center z-[60] p-4">
            <m.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowDeleteConfirm(null)} className="absolute inset-0 bg-red-950/20 backdrop-blur-sm" />
            <m.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="bg-white rounded-[3rem] p-10 max-w-sm w-full shadow-2xl relative z-10 text-center">
              <div className="size-20 bg-red-50 text-red-500 rounded-[2rem] flex items-center justify-center mx-auto mb-6 shadow-sm">
                <AlertTriangle size={36} />
              </div>
              <h4 className="text-2xl font-black text-gray-900 mb-2">¿Eliminar Programa?</h4>
              <p className="text-gray-500 text-sm mb-8 leading-relaxed font-medium">
                Esta acción es irreversible. Se eliminará la referencia académica oficial del catálogo institucional.
              </p>
              <div className="space-y-3">
                <button
                    type="button"
                  onClick={() => handleDelete(showDeleteConfirm)}
                  className="w-full bg-red-600 text-white px-6 py-4 rounded-3xl hover:bg-red-700 transition font-black text-[11px] uppercase tracking-widest shadow-lg shadow-red-900/20"
                >
                  Confirmar Eliminación
                </button>
                <button
                    type="button"
                  onClick={() => setShowDeleteConfirm(null)}
                  className="w-full px-4 py-4 text-gray-400 font-black text-[11px] uppercase tracking-widest hover:bg-gray-100 rounded-3xl transition-all"
                >
                  Cancelar
                </button>
              </div>
            </m.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

// Componente auxiliar premium para las tarjetas de estadísticas
const StatItem = ({ title, value, icon, trend, color }: { title: string; value: number; icon: React.ReactNode; trend: string; color: string }) => {
  const colorMap: Record<string, string> = {
    blue: "from-blue-500 to-blue-600 shadow-blue-200 text-blue-600",
    emerald: "from-emerald-500 to-emerald-600 shadow-emerald-200 text-emerald-600",
    amber: "from-amber-500 to-amber-600 shadow-amber-200 text-amber-600",
    purple: "from-purple-500 to-purple-600 shadow-purple-200 text-purple-600",
  };

  return (
    <div className="bg-panel-bg p-6 rounded-[2.5rem] border border-gray-500 shadow-sm relative overflow-hidden group hover:border-blue-100 transition-all duration-300">
      <div className={`absolute -right-4 -bottom-4 text-6xl opacity-[0.03] group-hover:opacity-[0.08] transition-opacity duration-500 ${colorMap[color].split(' ')[2]}`}>
        {icon}
      </div>
      <div className="flex items-center gap-4 mb-4">
        <div className={`size-12 rounded-2xl flex items-center justify-center text-xl bg-gray-50 group-hover:scale-110 transition-transform duration-500 ${colorMap[color].split(' ')[2]}`}>
          {icon}
        </div>
        <div>
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1">{title}</p>
          <p className="text-2xl font-black text-gray-800 leading-none">{value}</p>
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        <div className={`w-1.5 h-1.5 rounded-full ${colorMap[color].replace('from-', 'bg-').split(' ')[0]}`} />
        <span className="text-[9px] font-bold text-gray-400 uppercase tracking-tighter">{trend}</span>
      </div>
    </div>
  );
};

export default CarrerasManager;
