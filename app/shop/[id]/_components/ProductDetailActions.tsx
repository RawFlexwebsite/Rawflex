'use client'

import React, { useState } from 'react'
import { useCart } from '@/context/CartContext'
import { useToast } from '@/context/ToastContext'
import { useRouter } from 'next/navigation'
import { SITE } from '@/lib/data'
import { ShoppingBag, CreditCard, Plus, Minus, Ruler } from 'lucide-react'
import SizeChartPopup from './SizeChartPopup'
import {sizeOrder} from '@/lib/catalog'
import Link from 'next/link'
import SizeMeasurementTable from '@/components/SizeMeasurementTable'

export type ProductVariant = {
  id: string
  variant_name: string
  price: number
  original_price: number | null
  stock_quantity: number
  is_active?: boolean
}

type ProductItem = {
  id: string
  name: string
  image_url: string
  category_name?: string
  variants: ProductVariant[]
  colorNames: string[]
  sizeChart?: {
    imageUrl: string
    title: string
    measurements?: import("@/lib/catalog").SizeMeasurement[]
  } | null
}

function normalizeName(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase()
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function variantBelongsToColor(variantName: string, colorName: string): boolean {
  const normalizedVariantName = normalizeName(variantName)
  const normalizedColorName = normalizeName(colorName)

  return (
    normalizedVariantName === normalizedColorName ||
    normalizedVariantName.startsWith(`${normalizedColorName} -`) ||
    normalizedVariantName.startsWith(`${normalizedColorName} /`) ||
    normalizedVariantName.startsWith(`${normalizedColorName} `)
  )
}

function preferAvailableVariant(existing: ProductVariant, candidate: ProductVariant): ProductVariant {
  if (existing.stock_quantity <= 0 && candidate.stock_quantity > 0) {
    return candidate
  }

  return existing
}

export default function ProductDetailActions({ product, selectedColor = null }: { product: ProductItem, selectedColor?: string | null }) {
  const { addToCart, updateQuantity, cart } = useCart()
  const { showToast } = useToast()
  const router = useRouter()
  const [quantity, setQuantity] = useState(1)
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(
    null
  )
  const [showSizeChart, setShowSizeChart] = useState(false)

  const getDisplayName = React.useCallback((variantName: string) => {
    if (!selectedColor) return variantName.trim()

    const colorName = selectedColor.trim()
    const regex = new RegExp(`^${escapeRegExp(colorName)}\\s*(?:[-/|:]|\\s)\\s*`, 'i')
    const clean = variantName.replace(regex, '').trim()

    return clean || variantName.trim()
  }, [selectedColor])

  // Filter variants based on selectedColor if they are named like "Color - Size" or "Color Size"
  const filteredVariants = React.useMemo(() => {
    const activeVariants = product.variants.filter(variant => variant.is_active !== false)
    const dedupeVariants = (variants: ProductVariant[]) => {
      const byDisplayName = new Map<string, ProductVariant>()

      for (const variant of variants) {
        const displayName = getDisplayName(variant.variant_name)
        const normalizedDisplayName = normalizeName(displayName)
        const existingVariant = byDisplayName.get(normalizedDisplayName)

        byDisplayName.set(
          normalizedDisplayName,
          existingVariant ? preferAvailableVariant(existingVariant, variant) : variant
        )
      }

      return Array.from(byDisplayName.values()).sort((a,b)=>sizeOrder(getDisplayName(a.variant_name),getDisplayName(b.variant_name)))
    }

    if (!selectedColor) return dedupeVariants(activeVariants)

    const matching = activeVariants.filter(variant =>
      variantBelongsToColor(variant.variant_name, selectedColor)
    )

    if (matching.length > 0) return dedupeVariants(matching)

    const unscopedVariants = activeVariants.filter(variant =>
      !product.colorNames.some(colorName => variantBelongsToColor(variant.variant_name, colorName))
    )

    return dedupeVariants(unscopedVariants)
  }, [getDisplayName, product.colorNames, product.variants, selectedColor])

  React.useEffect(() => {
    setSelectedVariant(prev => prev && filteredVariants.some(v=>v.id===prev.id) ? prev : null)
  }, [filteredVariants])

  const available = filteredVariants.filter(v=>v.stock_quantity>0)
  const priceVariant = selectedVariant || [...(available.length ? available : filteredVariants)].sort((a,b)=>a.price-b.price)[0]
  const currentPrice = priceVariant?.price ?? null
  const currentOldPrice = priceVariant?.original_price ?? null

  // Find if this exact item+variant+color is already in cart
  const cartItemId = `${product.id}-${selectedVariant?.id || 'default'}`
  const cartItem = cart.find(item => item.cartItemId === cartItemId)
  const currentQty = cartItem ? cartItem.quantity : 0

  const handleAdd = () => {
    if (!selectedVariant) {
      showToast("Please select a size/variant first.", "error")
      return false
    }

    if (selectedVariant.stock_quantity < quantity + currentQty) {
      showToast("Not enough stock available for this variant.", "error")
      return false
    }

    for (let i = 0; i < quantity; i++) {
      addToCart({
        id: product.id,
        name: product.name,
        price: selectedVariant.price,
        image_url: product.image_url,
        category_name: product.category_name,
        variant_id: selectedVariant?.id || undefined,
        variant_name: `${getDisplayName(selectedVariant?.variant_name || '')}${selectedColor ? ` (${selectedColor})` : ''}`
      })
    }
    showToast(`${quantity} × ${product.name} added to cart successfully!`, "success")
    return true
  }

  const handleBuyNow = () => {
    if (handleAdd()) router.push('/checkout')
  }

  return (
    <div className="space-y-6">
      
      {/* Dynamic Price Display */}
      <div className="flex items-center justify-between pt-3 border-t border-cream-line/50">
        <div className="flex items-baseline gap-3">
          <span className="font-display font-bold text-3xl text-emerald">
            {currentPrice===null?'Unavailable':`₹${currentPrice.toLocaleString('en-IN')}`}
          </span>
          {currentOldPrice && currentPrice !== null && currentOldPrice > currentPrice && (
            <span className="text-ink/40 text-lg line-through">
              ₹{currentOldPrice.toLocaleString('en-IN')}
            </span>
          )}
        </div>
      </div>

      {/* Variant Selector */}
      {filteredVariants.length > 0 && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-[13px] uppercase tracking-wider font-bold text-ink/70">Select Size / Variant</span>
            <div className="flex items-center gap-2">
              {selectedVariant && (
                <span className="text-xs font-semibold text-emerald">{selectedVariant.stock_quantity > 0 ? "In Stock" : "Out of Stock"}</span>
              )}
              {product.sizeChart && (
                <button
                  type="button"
                  onClick={() => setShowSizeChart(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald bg-emerald/5 border border-emerald/20 rounded-full hover:bg-emerald/10 hover:border-emerald/40 transition-all"
                >
                  <Ruler className="w-3.5 h-3.5" />
                  Size Chart
                </button>
              )}
            </div>
          </div>
          
          <div className="flex flex-wrap gap-2">
            {filteredVariants.map(variant => (
              <button
                key={variant.id}
                onClick={() => {setSelectedVariant(variant);setQuantity(1)}}
                aria-pressed={selectedVariant?.id===variant.id}
                disabled={variant.stock_quantity <= 0}
                className={`relative min-w-[3rem] h-10 px-3 rounded-lg text-[13px] font-bold flex items-center justify-center transition-all duration-300 border-2 overflow-hidden ${
                  selectedVariant?.id === variant.id
                    ? "border-emerald text-emerald bg-emerald/5 shadow-sm scale-[1.02]"
                    : "border-cream-line text-ink/80 hover:border-emerald/40 hover:bg-emerald/5 hover:text-emerald"
                } ${variant.stock_quantity <= 0 ? "opacity-40 cursor-not-allowed bg-cream-deep text-ink/40 border-cream-line line-through" : ""}`}
              >
                {getDisplayName(variant.variant_name)}
                {selectedVariant?.id === variant.id && (
                  <div className="absolute top-0 right-0 w-2.5 h-2.5 bg-emerald rounded-bl-lg" />
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {!!product.sizeChart?.measurements?.length && <details className="border border-cream-line rounded-md p-3"><summary className="text-sm font-semibold cursor-pointer">View garment measurements</summary><SizeMeasurementTable rows={product.sizeChart.measurements}/></details>}
      {/* Actions */}
      <div className="space-y-4 pt-4 border-t border-cream-line/50">
        {/* Info text if in cart */}
        {currentQty > 0 && (
          <div className="flex">
            <span className="text-xs font-semibold text-emerald bg-emerald/5 border border-emerald/10 px-3 py-1.5 rounded-full">
              {currentQty} currently in your cart
            </span>
          </div>
        )}

        {/* Quantity control */}
        <div className="flex items-center gap-4">
          <span className="text-[13px] uppercase tracking-wider font-bold text-ink/70">Quantity</span>
          <div className="flex items-center border border-cream-line bg-cream-deep rounded-full p-1 shadow-sm">
            <button
              onClick={() => setQuantity(q => Math.max(1, q - 1))}
              className="p-1.5 hover:text-emerald text-ink/60 transition-colors rounded-full hover:bg-cream"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="px-4 font-semibold text-ink text-sm">{quantity}</span>
            <button
              disabled={!selectedVariant || quantity + currentQty >= selectedVariant.stock_quantity}
              onClick={() => setQuantity(q => q + 1)}
              className="p-1.5 hover:text-emerald text-ink/60 transition-colors rounded-full hover:bg-cream"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <button
            onClick={handleAdd}
            disabled={!selectedVariant || selectedVariant.stock_quantity < quantity + currentQty}
            className="w-full py-3 px-3 bg-emerald text-cream font-body font-semibold rounded-full shadow-card hover:bg-emerald-deep hover:text-emerald transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ShoppingBag className="w-4 h-4" /> Add to Cart
          </button>

          <button
            onClick={handleBuyNow}
            disabled={!selectedVariant || selectedVariant.stock_quantity < quantity + currentQty}
            className="w-full py-3 px-3 border-2 border-emerald text-emerald font-body font-semibold rounded-full hover:bg-emerald hover:text-cream transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <CreditCard className="w-4 h-4" /> Buy Now
          </button>
        </div>
      </div>
      
      {!selectedVariant && <p className="text-sm text-ink/70">{available.length ? "Select a size to continue." : "No available sizes for this selection."}</p>}
      <div className="text-sm text-ink/70 space-y-1">
        <Link href="/policies/shipping" className="underline hover:text-gold">Shipping & delivery</Link>
        <span> · </span><Link href="/policies/refund" className="underline hover:text-gold">Returns & exchanges</Link>
      </div>
      {/* Size Chart Popup */}
      <SizeChartPopup
        isOpen={showSizeChart}
        onClose={() => setShowSizeChart(false)}
        imageUrl={product.sizeChart?.imageUrl || ''}
        title={product.sizeChart?.title || 'Size Chart'}
      />
    </div>
  )
}
