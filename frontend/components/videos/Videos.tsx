"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import { Play, ExternalLink, Loader2, X, ChevronDown } from "lucide-react";
import Image from "next/image";
import axios from "axios";
import { publicApi, PublicVideoItem } from "@/lib/publicApi";
import { sileo } from "@/lib/sileo";

interface VideoModalProps {
    video: PublicVideoItem;
    onClose: () => void;
}

function VideoModal({ video, onClose }: VideoModalProps) {

    const videoInfo = useMemo(() => getYouTubeInfo(video.youtube_url), [video.youtube_url]);

    useEffect(() => {
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    }, [onClose]);

    useEffect(() => {
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = "unset";
        };
    }, []);

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-10 bg-black/90 backdrop-blur-sm animate-in fade-in duration-300">
            <div className="relative w-full max-w-6xl bg-black rounded-[2rem] overflow-hidden shadow-2xl border border-white/10 animate-in zoom-in-95 duration-300">
                <div className="absolute top-0 left-0 right-0 p-6 flex justify-between items-center bg-gradient-to-b from-black/90 via-black/40 to-transparent z-10">
                    <h3 className="text-white font-bold text-xl md:text-2xl truncate max-w-[80%] drop-shadow-md">
                        {video.titulo}
                    </h3>
                    <div className="flex items-center gap-3">
                        <a
                            href={video.youtube_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-3 bg-white/10 hover:bg-white/20 text-white rounded-2xl transition-all hidden md:flex items-center gap-2 border border-white/10"
                            title={"Abrir en YouTube"}
                        >
                            <span className="text-xs font-bold uppercase tracking-widest">YT</span>
                            <ExternalLink size={18} />
                        </a>
                        <button
                            type="button"
                            onClick={onClose}
                            className="p-3 bg-white/10 hover:bg-red-500 text-white rounded-2xl transition-all border border-white/10"
                            title="Cerrar"
                        >
                            <X size={20} />
                        </button>
                    </div>
                </div>

                <div className="aspect-video w-full bg-black">
                    <iframe
                        src={`https://www.youtube.com/embed/${videoInfo.id}?autoplay=1&modestbranding=1&rel=0`}
                        title={video.titulo}
                        className="w-full h-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                    ></iframe>
                </div>

                <div className="w-full md:hidden flex justify-between items-center bg-zinc-900 border-t border-white/5 px-6 py-5">
                    <div className="flex flex-col">
                        <span className="text-white/40 text-[10px] font-black uppercase tracking-[0.2em] mb-1">
                            {"Contenido Institucional"}
                        </span>
                        <span className="text-white/90 text-sm font-bold">
                            {"UniPutumayo Oficial"}
                        </span>
                    </div>
                    <a
                        href={video.youtube_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-primary-blue text-white text-xs font-black py-3 px-5 rounded-2xl flex items-center transition-all active:scale-95 shadow-lg shadow-primary-orange/20"
                    >
                        {"Abrir en YouTube"} <ExternalLink size={14} className="ml-2" />
                    </a>
                </div>
            </div>
            <button type="button"
                aria-label="Cerrar video"
                className="absolute inset-0 -z-10"
                onClick={onClose}
                onKeyDown={(e) => {
                    if (e.key === 'Escape' || e.key === 'Enter') onClose();
                }}
            ></button>
        </div>
    );
}

interface VideoCardProps {
    video: PublicVideoItem;
    index: number;
    onClick: (video: PublicVideoItem) => void;
}

function VideoCard({ video, index, onClick }: VideoCardProps) {
    const videoInfo = useMemo(() => getYouTubeInfo(video.youtube_url), [video.youtube_url]);

    return (
        <button type="button"
            className="group cursor-pointer flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-500"
            style={{ animationDelay: `${index * 100}ms` }}
            onClick={() => onClick(video)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onClick(video); }}
        >
            <div className="relative w-full aspect-video rounded-3xl overflow-hidden mb-6 shadow-xl shadow-gray-200/50 group-hover:shadow-primary-blue/10 transition-all border border-gray-100">
                <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 transition-all z-20 flex items-center justify-center">
                    <div className="size-16 bg-white rounded-full flex items-center justify-center shadow-2xl group-hover:scale-110 group-hover:bg-primary-orange transition-all duration-300">
                        <Play size={24} className="text-primary-blue group-hover:text-white fill-current ml-1" />
                    </div>
                </div>
                <Image
                    src={videoInfo.thumbnail}
                    alt={video.titulo}
                    fill
                    className="object-cover transition-transform duration-1000 group-hover:scale-110"
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    unoptimized={videoInfo.thumbnail.includes("img.youtube.com")}
                    onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = "/img_uniputumayo/logo.svg";
                    }}
                />
            </div>

            <div className="px-2">
                <h3 className="font-bold text-gray-900 text-xl mb-2 group-hover:text-primary-blue transition-colors line-clamp-1">
                    {video.titulo}
                </h3>
                <p className="text-gray-500 text-base line-clamp-2 leading-relaxed">
                    {video.descripcion}
                </p>
            </div>
        </button>
    );
}

function getYouTubeInfo(url: string) {
    let videoId = "";
    try {
        if (url.includes("v=")) {
            videoId = url.split("v=")[1].split("&")[0];
        } else if (url.includes("youtu.be/")) {
            videoId = url.split("youtu.be/")[1].split("?")[0];
        } else if (url.includes("embed/")) {
            videoId = url.split("embed/")[1].split("?")[0];
        }
    } catch (e) {
        console.error("Error parsing YT URL", e);
    }

    return {
        id: videoId,
        thumbnail: videoId 
            ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` 
            : "/img_uniputumayo/logo.svg"
    };
}

export default function Videos() {
    const [videos, setVideos] = useState<PublicVideoItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [showAll, setShowAll] = useState(false);
    const [selectedVideo, setSelectedVideo] = useState<PublicVideoItem | null>(null);

    const fetchVideos = useCallback(async (signal: AbortSignal) => {
        try {
            const data = await publicApi.getPublicVideos({ signal });
            setVideos(data);
        } catch (err) {
            if (axios.isCancel(err) || (err as Error).name === 'AbortError') return;
            console.error("Error fetching videos:", err);
            sileo.error({ description: "Error" });
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        fetchVideos(controller.signal);
        return () => controller.abort();
    }, [fetchVideos]);

    if (loading) {
        return (
            <div className="bg-background py-20 flex flex-col justify-center items-center gap-4">
                <Loader2 className="animate-spin text-primary-orange" size={40} />
                <span className="text-gray-500 font-medium animate-pulse">{"Cargando contenido multimedia..."}</span>
            </div>
        );
    }

    if (videos.length === 0) return null;

    const displayVideos = showAll ? videos : videos.slice(0, 3);
    const hasMore = videos.length > 3;

    return (
        <section className="bg-background py-20 overflow-hidden">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
                    <div className="relative">
                        <h2 className="text-gray-900 text-3xl md:text-4xl font-extrabold tracking-tight leading-none">
                            Videos <span className="text-primary-blue">Informativos</span>
                        </h2>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-12 transition-all duration-500 ease-in-out">
                    {displayVideos.map((video, index) => (
                        <VideoCard
                            key={video.id || index}
                            video={video}
                            index={index}
                            onClick={setSelectedVideo}
                        />
                    ))}
                </div>

                {hasMore && (
                    <div className="mt-16 flex justify-center">
                        <button
                            type="button"
                            onClick={() => setShowAll(!showAll)}
                            className="cursor-pointer group flex flex-col items-center gap-3 transition-all active:scale-95"
                        >
                            <span className="text-sm font-black uppercase tracking-[0.2em] text-gray-500 group-hover:text-primary-blue transition-colors">
                                {showAll ? "Ver Menos" : "Ver Más"}
                            </span>
                            <div className={`p-4 rounded-full bg-background dark:bg-[#1e2d3d] border border-gray-500 shadow-sm group-hover:bg-primary-blue group-hover:text-white transition-all duration-300 ${showAll ? "rotate-180" : "animate-bounce"}`}>
                                <ChevronDown size={24} />
                            </div>
                        </button>
                    </div>
                )}
            </div>

            {selectedVideo && (
                <VideoModal 
                    video={selectedVideo} 
                    onClose={() => setSelectedVideo(null)} 
                />
            )}
        </section>
    );
}
