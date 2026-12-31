import type {SizeMeasurement} from '@/lib/catalog'
export default function SizeMeasurementTable({rows}:{rows?:SizeMeasurement[]|null}) {
  if (!rows?.length) return null
  return <div className="overflow-x-auto mt-4">
    <table className="w-full border-collapse text-sm text-white">
      <caption className="text-left text-white/70 pb-2">Garment measurements (inches)</caption>
      <thead className="bg-white/10"><tr><th scope="col" className="text-left p-3">Size</th><th scope="col" className="text-left p-3">Chest</th><th scope="col" className="text-left p-3">Front length</th></tr></thead>
      <tbody>{rows.map(row=><tr key={row.size} className="border-b border-white/15"><th scope="row" className="text-left p-3">{row.size}</th><td className="p-3">{row.chest}</td><td className="p-3">{row.length}</td></tr>)}</tbody>
    </table>
  </div>
}
