export default function AdminLoading() {
  return (
    <div className="min-h-[calc(100vh-110px)] flex bg-[#fbf9f5] animate-pulse">
      <div className="hidden lg:block w-64 bg-[#0e0e10]/90 shrink-0" />
      <div className="flex-1 p-8 space-y-6">
        <div className="h-8 w-56 rounded bg-[#eae2d3]" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-[#f4efe6]" />
          ))}
        </div>
        <div className="h-64 rounded-xl bg-[#f4efe6]" />
      </div>
    </div>
  );
}
