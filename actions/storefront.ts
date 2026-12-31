'use server'
import { getStorefrontCatalog } from '@/lib/storefrontCatalog'
import { matchesAudience } from '@/lib/catalog'

export async function getStorefrontNavigation() {
  try {
    const {products, styles} = await getStorefrontCatalog()
    return {
      styles: styles.map(({id,name}) => ({id,name})),
      hasMen: products.some(p => matchesAudience(p.audience, 'men')),
      hasWomen: products.some(p => matchesAudience(p.audience, 'women')),
    }
  } catch {
    return {styles: [], hasMen: false, hasWomen: false}
  }
}
