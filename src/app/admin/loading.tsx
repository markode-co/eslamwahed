export default function AdminLoading() {
  return <main aria-busy="true" aria-label="جارٍ تحميل لوحة التحكم" className="min-h-[60vh] animate-pulse space-y-6">
    <div className="h-8 w-48 rounded-lg bg-[#e5eae5]"/><div className="h-4 w-72 max-w-full rounded bg-[#e9ede9]"/>
    <div className="grid gap-4 md:grid-cols-3">{[1,2,3].map(item=><div key={item} className="h-32 rounded-2xl bg-white"/>)}</div>
    <div className="h-72 rounded-2xl bg-white"/>
  </main>;
}
