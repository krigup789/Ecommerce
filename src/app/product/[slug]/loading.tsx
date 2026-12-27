export default function ProductLoading() {
  return (
    <div className="py-10 lg:py-16 luxury-container animate-pulse">
      <div className="h-4 w-48 rounded bg-[#eae2d3] mb-8" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16">
        <div className="aspect-square rounded-2xl bg-[#f4efe6]" />
        <div className="space-y-4">
          <div className="h-3 w-24 rounded bg-[#eae2d3]" />
          <div className="h-10 w-3/4 rounded bg-[#eae2d3]" />
          <div className="h-8 w-36 rounded bg-[#eae2d3]" />
          <div className="h-12 w-full rounded-full bg-[#eae2d3] mt-6" />
          <div className="h-24 w-full rounded-xl bg-[#f4efe6] mt-4" />
        </div>
      </div>
    </div>
  );
}
