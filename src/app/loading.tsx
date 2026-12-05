export default function Loading() {
  return <main aria-busy="true" aria-label="جارٍ تحميل الصفحة" className="mx-auto min-h-[55vh] max-w-7xl animate-pulse px-5 py-10 lg:px-8">
    <div className="h-7 w-40 rounded-lg bg-[#e8ece8]"/><div className="mt-4 h-4 w-64 max-w-full rounded bg-[#edf0ed]"/>
    <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{Array.from({ length: 8 }, (_, index) => <div key={index} className="overflow-hidden rounded-2xl bg-white"><div className="aspect-[4/3] bg-[#edf0ed]"/><div className="space-y-3 p-4"><div className="h-4 w-4/5 rounded bg-[#edf0ed]"/><div className="h-4 w-2/5 rounded bg-[#edf0ed]"/></div></div>)}</div>
  </main>;
}
