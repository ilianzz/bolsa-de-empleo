// COMPONENTE: SKELETON CARD (Lista) — estilo LinkedIn
export function SkeletonCard() {
    return (
        <div className="flex gap-3 px-4 py-3.5 animate-pulse border-l-[3px] border-transparent">
            {/* Logo placeholder */}
            <div className="size-12 rounded-lg bg-gray-200 shrink-0" />
            <div className="flex-1 space-y-2 py-0.5">
                <div className="h-4 bg-gray-200 rounded w-3/4" />
                <div className="h-3 bg-gray-200 rounded w-1/2" />
                <div className="h-3 bg-gray-200 rounded w-2/3" />
                <div className="h-3 bg-gray-200 rounded w-1/4" />
            </div>
        </div>
    );
}

// COMPONENTE: SKELETON DETALLE — estilo LinkedIn
export function SkeletonDetalle() {
    return (
        <div className="h-full flex flex-col bg-white rounded-lg overflow-hidden">
            {/* Header skeleton */}
            <div className="px-6 pt-5 pb-4 border-b border-gray-100 animate-pulse">
                <div className="flex items-start gap-4 mb-4">
                    <div className="size-14 rounded-lg bg-gray-200 shrink-0" />
                    <div className="flex-1 space-y-2 py-1">
                        <div className="h-5 bg-gray-200 rounded w-3/4" />
                        <div className="h-4 bg-gray-200 rounded w-1/2" />
                        <div className="h-3 bg-gray-200 rounded w-2/5" />
                    </div>
                </div>
                <div className="flex gap-2 mb-4">
                    <div className="h-6 w-20 bg-gray-200 rounded-full" />
                    <div className="h-6 w-28 bg-gray-200 rounded-full" />
                </div>
                <div className="flex gap-3">
                    <div className="h-9 w-28 bg-gray-200 rounded-full" />
                    <div className="h-9 w-24 bg-gray-200 rounded-full" />
                </div>
            </div>
            {/* Body skeleton */}
            <div className="flex-1 px-6 pt-5 animate-pulse space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-gray-50 rounded-xl">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <div key={`skeleton-field-${i}`} className="space-y-1">
                            <div className="h-2.5 bg-gray-200 rounded w-1/2" />
                            <div className="h-3 bg-gray-200 rounded w-3/4" />
                        </div>
                    ))}
                </div>
                <div className="space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-1/4" />
                    <div className="h-3 bg-gray-200 rounded w-full" />
                    <div className="h-3 bg-gray-200 rounded w-5/6" />
                    <div className="h-3 bg-gray-200 rounded w-4/5" />
                </div>
                <div className="space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-1/3" />
                    <div className="h-3 bg-gray-200 rounded w-full" />
                    <div className="h-3 bg-gray-200 rounded w-3/4" />
                </div>
            </div>
        </div>
    );
}
