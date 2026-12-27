export default function ShopLoading() {
  return (
    <div className="py-12 lg:py-16 luxury-container animate-pulse">
      <div className="pb-8 border-b border-[#e5ded2] mb-8 space-y-3">
        <div className="h-3 w-28 rounded bg-[#eae2d3]" />
        <div className="h-10 w-64 rounded bg-[#eae2d3]" />
        <div className="h-4 w-96 max-w-full rounded bg-[#eae2d3]" />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8 lg:gap-x-6">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="space-y-3">
            <div className="aspect-square w-full rounded-xl bg-[#f4efe6]" />
            <div className="mx-auto h-3 w-20 rounded bg-[#eae2d3]" />
            <div className="mx-auto h-4 w-3/4 rounded bg-[#eae2d3]" />
            <div className="mx-auto h-4 w-1/3 rounded bg-[#eae2d3]" />
            <div className="h-10 w-full rounded-full bg-[#eae2d3]" />
          </div>
        ))}
      </div>
    </div>
  );
}
