"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import axios from "axios";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { publicApi } from "@/lib/publicApi";
import { CarouselItem } from "@/lib/types";
import cloudinaryLoader from "@/lib/cloudinaryLoader";

interface HeroCarouselProps {
    initialItems?: CarouselItem[];
}

export default function HeroCarousel({ initialItems }: HeroCarouselProps) {

    const [items, setItems] = useState<CarouselItem[]>(initialItems || []);
    const [current, setCurrent] = useState(0);
    const [loading, setLoading] = useState(!initialItems || initialItems.length === 0);
    const [failedIds, setFailedIds] = useState<Set<string>>(new Set());
    const prevInitialItemsRef = useRef(initialItems);

    if (initialItems !== prevInitialItemsRef.current) {
        prevInitialItemsRef.current = initialItems;
        if (initialItems && initialItems.length > 0) {
            setItems(initialItems);
            setLoading(false);
        }
    }

    useEffect(() => {
        if (initialItems && initialItems.length > 0) {
            return;
        }

        const controller = new AbortController();
        const fetchCarousel = async () => {
            try {
                const data = await publicApi.getCarousel({ signal: controller.signal });
                setItems(data || []);
            } catch (error) {
                if (axios.isCancel(error) || (error as Error).name === 'AbortError') return;
                console.warn("Error loading carousel:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchCarousel();
        return () => controller.abort();
    }, [initialItems]);

    useEffect(() => {
        if (items.length <= 1) return;
        const interval = setInterval(() => {
            setCurrent((prev) => (prev + 1) % items.length);
        }, 5000);
        return () => clearInterval(interval);
    }, [items.length]);

    // Si cambia la cantidad de items, asegurar índice válido
    useEffect(() => {
        if (current >= items.length) setCurrent(0);
    }, [items.length, current]);

    const nextSlide = () => setCurrent((prev) => (prev + 1) % items.length);
    const prevSlide = () => setCurrent((prev) => (prev - 1 + items.length) % items.length);

    if (loading) {
        return (
            <section className="hero-carousel">
                <div className="absolute inset-0 bg-gray-900 flex items-center justify-center">
                    <div className="w-full h-full bg-gradient-to-br from-gray-800 to-gray-900 animate-pulse" />
                </div>
            </section>
        );
    }

    if (items.length === 0) {
        return null;
    }

    return (
        <section 
            className="relative h-80 sm:h-96 md:h-125 bg-gray-900 overflow-hidden group"
            aria-roledescription="carrusel"
            aria-label={"Bolsa de Empleo - UniPutumayo"}
        >
            {items.map((item, index) => (
                <div
                    key={item.id || item._id || index}
                    role="group"
                    aria-roledescription="diapositiva"
                    aria-label={`Diapositiva ${index + 1} de ${items.length}: ${item.titulo || "Más información"}`}
                    className={`absolute inset-0 will-change-opacity transition-opacity duration-1000 ease-in-out ${index === current ? "opacity-100 z-10" : "opacity-0 z-0"
                        }`}
                >
                    <div className="absolute inset-0 bg-gray-800">
                        {(() => {
                            const itemKey = String(item.id || item._id || index);
                            const isFailed = failedIds.has(itemKey);
                            const rawSrc = isFailed ? "/img_uniputumayo/logo.svg" : (item.imagen_url || "/img_uniputumayo/logo.svg");
                            const isCloudinary = rawSrc.includes('res.cloudinary.com');
                            return (
                                <Image
                                    loader={isCloudinary ? cloudinaryLoader : undefined}
                                    src={rawSrc}
                                    alt={item.titulo || "Más información"}
                                    fill
                                    sizes="100vw"
                                    className="object-cover"
                                    priority={index === 0}
                                    quality={75}
                                    fetchPriority={index === 0 ? "high" : "low"}
                                    loading={index === 0 ? "eager" : "lazy"}
                                    unoptimized={!isCloudinary}
                                    onError={() => {
                                        if (!isFailed) {
                                            setFailedIds(prev => {
                                                const next = new Set(prev);
                                                next.add(itemKey);
                                                return next;
                                            });
                                            console.warn(`[HeroCarousel] Imagen falló, usando placeholder: ${itemKey} -> ${item.imagen_url}`);
                                        }
                                    }}
                                />
                            );
                        })()}
                        <div className="absolute inset-0 bg-black/50"></div>
                    </div>

                    <div className="relative z-20 h-full flex items-center justify-center text-center">
                        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
                            <div className="max-w-3xl mx-auto animate-fadeInUp">
                                <h2 className="text-4xl md:text-6xl font-bold text-white mb-6 uppercase tracking-wider">
                                    {item.titulo}
                                </h2>
                                {item.descripcion && (
                                    <p className="text-xl md:text-2xl text-gray-100 mb-10 font-normal">
                                        {item.descripcion}
                                    </p>
                                )}
                                {item.enlace && (
                                    <Link
                                        href={item.enlace}
                                        className="inline-flex items-center px-10 py-3 border-2 border-white text-white font-medium rounded-full hover:bg-white hover:text-gray-900 transition-all duration-300 text-lg"
                                        aria-label={`${item.titulo || "Más información"}: ${item.texto_boton || "Ver ofertas laborales"}`}
                                    >
                                        {item.texto_boton === "Más información" ? "Ver ofertas laborales" : (item.texto_boton || "Ver ofertas laborales")}
                                    </Link>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            ))}

            {items.length > 1 && (
                <>
                    <button
                        type="button"
                        onClick={prevSlide}
                        className="cursor-pointer absolute left-6 top-1/2 -translate-y-1/2 z-30 p-2 rounded-full bg-white/20 hover:bg-white/40 text-white backdrop-blur-sm transition-all shadow-lg"
                        aria-label={"Diapositiva anterior"}
                    >
                        <ChevronLeft size={36} />
                    </button>
                    <button
                        type="button"
                        onClick={nextSlide}
                        className="cursor-pointer absolute right-6 top-1/2 -translate-y-1/2 z-30 p-2 rounded-full bg-white/20 hover:bg-white/40 text-white backdrop-blur-sm transition-all shadow-lg"
                        aria-label={"Siguiente diapositiva"}
                    >
                        <ChevronRight size={36} />
                    </button>

                    <div 
                        className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 flex gap-2"
                        role="tablist"
                        aria-label={`Diapositiva ${0} de ${items.length}: ${""}`}
                    >
                        {items.map((item, indicatorIdx) => (
                            <button
                                type="button"
                                key={`hero-indicator-${item.id || item._id || indicatorIdx}`}
                                onClick={() => setCurrent(indicatorIdx)}
                                role="tab"
                                aria-selected={indicatorIdx === current}
                                aria-label={`Diapositiva ${indicatorIdx + 1} de ${items.length}: ${item.titulo || "Más información"}`}
                                tabIndex={indicatorIdx === current ? 0 : -1}
                                className={`h-1.5 rounded-full transition-all duration-500 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-gray-900 ${indicatorIdx === current ? "w-10 bg-white" : "w-6 bg-white/30 hover:bg-white/50"
                                    }`}
                            />
                        ))}
                    </div>
                    
                    <div 
                        className="sr-only" 
                        role="status" 
                        aria-live="polite" 
                        aria-atomic="true"
                    >
                        {`Diapositiva ${current + 1} de ${items.length}: ${items[current]?.titulo || "Más información"}`}
                    </div>
                </>
            )}
        </section>
    );
}
