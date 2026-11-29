export default function Loading() {
  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-background p-4">
      <div className="h-12 bg-gray-100 rounded-xl animate-pulse mb-4" />
      <div className="flex gap-2 flex-1">
        <div className="hidden md:block w-64 bg-gray-100 rounded-xl animate-pulse" />
        <div className="flex-1 space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-28 bg-gray-100 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  );
}
