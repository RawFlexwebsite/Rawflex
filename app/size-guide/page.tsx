import Header from '@/components/Header'
import Footer from '@/components/Footer'
import Link from 'next/link'
import { createAdminClient } from '@/lib/supabase/admin'
import SizeMeasurementTable from '@/components/SizeMeasurementTable'

export const metadata = {title:'Size & Fit Guide | RAWFLEX',description:'Find your oversized T-shirt fit and size before ordering.'}
export default async function SizeGuide() {
  const db=createAdminClient()
  const {data:chart}=await db.from('size_charts').select('*').eq('is_global',true).eq('is_active',true).maybeSingle()
  return <><Header/><main className="min-h-screen bg-[#090909] text-white pt-[128px] md:pt-[150px] pb-12">
    <div className="max-w-4xl mx-auto px-5">
      <h1 className="text-3xl md:text-5xl font-display font-bold">Size &amp; Fit Guide</h1>
      <p className="text-white/70 mt-4">Compare garment measurements with a favourite tee laid flat. Specific styles may use their own size guide, so check the Size Chart on the product page before ordering.</p>
      <SizeMeasurementTable rows={chart?.measurements}/>
      {chart?.image_url?<img src={chart.image_url} alt={chart.name || 'RAWFLEX global size chart'} className="mt-8 w-full max-w-2xl mx-auto rounded-md" />:<p className="mt-6 text-white/70">See the individual product page for the applicable size chart.</p>}
      <div className="mt-8 border border-white/15 rounded p-5 space-y-3">
        <h2 className="font-semibold text-xl">How to measure</h2>
        <p className="text-white/75">Measure across the chest of a flat T-shirt and double that width for the garment circumference. Measure length from the highest shoulder point to the hem. Compare matching units and measurement methods.</p>
        <Link href="/policies/refund" className="text-[#D4A82C] underline">View return and exchange policy</Link>
      </div>
      <Link href="/shop" className="inline-block mt-6 px-6 py-3 bg-[#D4A82C] text-black rounded font-bold">Shop oversized tees</Link>
    </div>
  </main><Footer/></>
}
