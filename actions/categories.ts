'use server'

import { createClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/adminAuth'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import {isStyle} from '@/lib/catalog'

export type ActionResult = {
  error?: string
  success?: boolean
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export async function createCategory(
  _prevState: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const admin = await requireAdmin()
  if (admin.ok === false) return { error: admin.error }
  const supabase = admin.adminClient

  const name = formData.get('name') as string
  const description = formData.get('description') as string
  const imageUrl = formData.get('image_url') as string
  const isActive = formData.get('is_active') === 'on'
  const style = formData.get('storefront_style')
  const order = formData.get('storefront_order')
  if (style && !isStyle(style)) return {error:'Invalid storefront style'}
  const storefrontOrder = order === null || order === '' ? null : Number(order)
  if (storefrontOrder !== null && (!Number.isInteger(storefrontOrder) || storefrontOrder < 0 || storefrontOrder > 9999)) return {error:'Invalid collection display order'}
  const storefrontFields = {storefront_style: isStyle(style) ? style : null, storefront_order: storefrontOrder}

  if (!name) {
    return { error: 'Category name is required' }
  }

  const slug = slugify(name)

  const { error } = await supabase.from('categories').insert({
    id: slug,
    name,
    slug,
    description: description || null,
    image_url: imageUrl || null,
    is_active: isActive,
    ...storefrontFields,
  })

  if (error) {
    if (error.code === '23505') {
      return { error: 'A category with this name already exists' }
    }
    return { error: error.message }
  }

  revalidatePath('/admin/categories')
  revalidatePath('/')
  revalidatePath('/shop')
  redirect('/admin/categories')
}

export async function updateCategory(
  _prevState: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const admin = await requireAdmin()
  if (admin.ok === false) return { error: admin.error }
  const supabase = admin.adminClient

  const id = formData.get('id') as string
  const name = formData.get('name') as string
  const description = formData.get('description') as string
  const imageUrl = formData.get('image_url') as string
  const isActive = formData.get('is_active') === 'on'
  const style = formData.get('storefront_style')
  const order = formData.get('storefront_order')
  if (style && !isStyle(style)) return {error:'Invalid storefront style'}
  const storefrontOrder = order === null || order === '' ? null : Number(order)
  if (storefrontOrder !== null && (!Number.isInteger(storefrontOrder) || storefrontOrder < 0 || storefrontOrder > 9999)) return {error:'Invalid collection display order'}
  const storefrontFields = {storefront_style: isStyle(style) ? style : null, storefront_order: storefrontOrder}

  if (!id || !name) {
    return { error: 'Category ID and name are required' }
  }

  const slug = slugify(name)

  const { error } = await supabase
    .from('categories')
    .update({
      name,
      slug,
      description: description || null,
      image_url: imageUrl || null,
      is_active: isActive,
    ...storefrontFields,
    })
    .eq('id', id)

  if (error) {
    if (error.code === '23505') {
      return { error: 'A category with this name already exists' }
    }
    return { error: error.message }
  }

  revalidatePath('/admin/categories')
  revalidatePath('/')
  revalidatePath('/shop')
  redirect('/admin/categories')
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  const admin = await requireAdmin()
  if (admin.ok === false) return { error: admin.error }
  const supabase = admin.adminClient

  const { error } = await supabase.from('categories').delete().eq('id', id)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/admin/categories')
  revalidatePath('/')
  revalidatePath('/shop')
  return { success: true }
}

export async function toggleCategoryStatus(
  id: string,
  isActive: boolean
): Promise<ActionResult> {
  const admin = await requireAdmin()
  if (admin.ok === false) return { error: admin.error }
  const supabase = admin.adminClient

  const { error } = await supabase
    .from('categories')
    .update({ is_active: isActive })
    .eq('id', id)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/admin/categories')
  revalidatePath('/')
  revalidatePath('/shop')
  return { success: true }
}
