'use server'
import {requireAdmin} from '@/lib/adminAuth'
import {normalizeHomeSections,HOME_SECTIONS} from '@/lib/catalog'
import {revalidatePath} from 'next/cache'
export async function saveHomepageOrder(_state:{error?:string;success?:boolean}, data:FormData) {
  const admin=await requireAdmin()
  if(admin.ok===false) return {error:admin.error}
  let values:unknown
  try {values=JSON.parse(String(data.get('order')||'[]'))} catch {return {error:'Invalid section order'}}
  if(!Array.isArray(values)||values.length!==HOME_SECTIONS.length||new Set(values).size!==values.length||values.some(id=>!HOME_SECTIONS.some(s=>s.id===id))) return {error:'All sections must appear exactly once.'}
  const {data:result,error}=await admin.adminClient.from('settings').update({homepage_section_order:normalizeHomeSections(values)}).eq('id','site_settings').select('id').maybeSingle()
  if(error||!result) return {error:error?.message||'Site settings not configured'}
  revalidatePath('/')
  revalidatePath('/admin/homepage-sections')
  return {success:true}
}
