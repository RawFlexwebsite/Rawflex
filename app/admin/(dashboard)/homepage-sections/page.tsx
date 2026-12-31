import {requireAdmin} from '@/lib/adminAuth'
import {redirect} from 'next/navigation'
import {normalizeHomeSections} from '@/lib/catalog'
import HomepageOrderForm from './HomepageOrderForm'

export const metadata={title:'Homepage Sections'}
export default async function Page() {
  const admin=await requireAdmin()
  if(admin.ok===false) redirect('/admin/login')
  const {data}=await admin.adminClient.from('settings').select('*').eq('id','site_settings').maybeSingle()
  return <section className="max-w-2xl space-y-4"><h1 className="text-2xl font-bold text-ink">Homepage Sections</h1><p className="text-ink/70 text-sm">Reorder the shopping sections. Header, hero, trust links and footer stay in place.</p><HomepageOrderForm initialOrder={normalizeHomeSections(data?.homepage_section_order)}/></section>
}
