// Tampil langsung saat pindah halaman, sementara data diambil dari server.
// Juga membuat Next.js bisa prefetch halaman dinamis sampai batas ini.
export default function Loading() {
  return (
    <div className="animate-pulse space-y-4" aria-busy="true" aria-live="polite">
      <div className="h-7 w-48 rounded-lg bg-stone-200" />
      <div className="card space-y-3">
        <div className="h-4 w-full rounded bg-stone-100" />
        <div className="h-4 w-5/6 rounded bg-stone-100" />
        <div className="h-4 w-2/3 rounded bg-stone-100" />
      </div>
      <div className="card space-y-3">
        <div className="h-4 w-full rounded bg-stone-100" />
        <div className="h-4 w-3/4 rounded bg-stone-100" />
        <div className="h-4 w-5/6 rounded bg-stone-100" />
        <div className="h-4 w-1/2 rounded bg-stone-100" />
      </div>
    </div>
  );
}
