export default function AccountLoading() {
  return (
    <div className="py-10 lg:py-14 luxury-container max-w-6xl animate-pulse">
      <div className="pb-6 border-b border-[#e5ded2] mb-8 space-y-2">
        <div className="h-3 w-24 rounded bg-[#eae2d3]" />
        <div className="h-9 w-64 rounded bg-[#eae2d3]" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="h-60 rounded-xl bg-[#f4efe6]" />
        <div className="lg:col-span-3 h-80 rounded-xl bg-[#f4efe6]" />
      </div>
    </div>
  );
}
