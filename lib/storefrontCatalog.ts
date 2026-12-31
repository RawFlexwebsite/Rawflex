import { createAdminClient } from '@/lib/supabase/admin'
import { selectDisplayVariant } from '@/lib/productVariants'
import { catalogStyleOrder, parseColors, productAudience, productStyles, publishedTimestamp, type CatalogCategory } from '@/lib/catalog'

export async function getStorefrontCatalog() {
  const db = createAdminClient()
  const [productsResult, categoriesResult] = await Promise.all([
    db.from('products').select('*, product_images(image_url, sort_order), product_variants(id, variant_name, price, original_price, stock_quantity, is_active)').eq('is_active', true).order('created_at', { ascending: false }),
    db.from('categories').select('*').eq('is_active', true),
  ])
  if (productsResult.error || categoriesResult.error) {
    throw new Error('Unable to load the storefront catalogue')
  }
  const categories: CatalogCategory[] = categoriesResult.data || []
  const products = (productsResult.data || []).flatMap((p: any) => {
    const category = categories.find(c => c.id === p.category_id)
    // Do not hide an existing active product merely because its historical category is inactive.
    // Inactive categories are excluded from navigation; the product remains in Shop All.
    const variant = selectDisplayVariant(p.product_variants)
    const styles = productStyles(p, category)
    const colors = parseColors(p.color_name)
    const variants = (p.product_variants || []).filter((v: any) => v.is_active !== false).map((v: any) => ({
      name: v.variant_name as string,
      stock: Number(v.stock_quantity) || 0,
      price: Number(v.price),
    }))
    return [{
      id: p.id as string,
      slug: p.slug as string,
      name: p.name as string,
      category_id: p.category_id as string,
      category_name: category?.name || 'Oversized Tees',
      styles,
      audience: productAudience(p, category),
      is_active: true,
      is_featured: !!p.is_featured,
      image_url: p.featured_image_url || [...(p.product_images || [])].sort((a,b) => a.sort_order - b.sort_order)[0]?.image_url || '/image.png',
      price: variant?.price ?? (Number.isFinite(Number(p.price)) ? Number(p.price) : 0),
      oldPrice: variant?.original_price ?? (p.oldPrice ? Number(p.oldPrice) : undefined),
      badge: typeof p.badge === 'string' && /^(limited edition|premium)$/i.test(p.badge) ? p.badge as string : undefined,
      colors,
      variants,
      published: publishedTimestamp(p),
    }]
  }).sort((a,b) => b.published - a.published)
  const styles = catalogStyleOrder(categories).map(style => {
    const matching = products.filter(p => p.styles.includes(style.id))
    const primaryCategories = categories.filter(c => productStyles({},c).includes(style.id) && c.image_url).sort((a,b)=>(a.storefront_order ?? 10000)-(b.storefront_order ?? 10000))
    const image = primaryCategories.find(c => matching.some(p => p.category_id === c.id))?.image_url || matching[0]?.image_url
    return {...style, count: matching.length, image_url: image || '/image.png'}
  }).filter(style => style.count > 0)
  return { products, categories, styles }
}

// Only aggregate completed, paid orders. Never return customer/order records.
export async function getBestSellerIds(): Promise<string[]> {
  const db = createAdminClient()
  const counts = new Map<string, number>()
  const pageSize = 1000
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await db.from('order_items')
      .select('product_id, quantity, orders!inner(order_status,payment_status)')
      .eq('orders.order_status','delivered').eq('orders.payment_status','paid')
      .order('id').range(offset, offset + pageSize - 1)
    if (error) return []
    for (const row of data || []) {
      if (row.product_id && Number(row.quantity) > 0) counts.set(row.product_id, (counts.get(row.product_id) || 0) + Number(row.quantity))
    }
    if (!data || data.length < pageSize) break
  }
  return Array.from(counts).sort((a,b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([id]) => id)
}
