"use client";

import Image from "next/image";
import Link from "next/link";

import { cloudinaryLoaderFor } from "@/lib/cloudinaryImage";

interface NewDropProduct {
  id: string;
  variant_id?: string | null;
  category_id?: string;
  slug?: string;
  name: string;
  price: number;
  sale_price?: number | null;
  image_url: string;
  badge?: string;
  category_name?: string;
}

function formatINR(n: number) {
  return `₹${n.toLocaleString("en-IN")}`;
}

function handleProductImageError(event: React.SyntheticEvent<HTMLImageElement>) {
  event.currentTarget.onerror = null;
  event.currentTarget.src = "/image.png";
}

export default function NewDrops({
  products = [],
  categoryId,
}: {
  products?: NewDropProduct[];
  categoryId?: string;
}) {

  const items = products.slice(0, 4);
  const allDropsHref = "/shop?drop=latest";

  if (!items.length) return null;
  return (
    <section id="new-drops" className="relative pt-4 pb-10 md:pt-5 md:pb-14 bg-[#0a0909]">
      <div className="max-w-wrap mx-auto px-4 sm:px-5 md:px-8">
        <div className="space-y-6">
          {/* Left copy */}
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display font-black text-2xl sm:text-3xl md:text-4xl text-white uppercase leading-[1.05]">
              New Drops
            </h2>
            <Link
              href={allDropsHref}
              className="inline-flex items-center gap-2 text-[#D4A82C] font-bold text-[12px] sm:text-[13px] tracking-[0.12em] uppercase hover:gap-3 transition-all"
            >
              View all drops
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 5l7 7-7 7M5 12h15" />
              </svg>
            </Link>
          </div>

          {/* Product cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 md:gap-5">
            {items.map((p) => {
              const price = p.sale_price && p.sale_price < p.price ? p.sale_price : p.price;
              return (
                <div key={p.id} className="group overflow-hidden rounded-md border border-white/10 hover:border-[#D4A82C]/50 transition-colors">
                  <Link href={`/shop/${p.slug || p.id}`} className="relative block aspect-[3/4] overflow-hidden bg-[#EDEAE4]">
                    <Image
                      src={p.image_url}
                      alt={p.name}
                      fill
                      loader={cloudinaryLoaderFor(p.image_url)}
                      sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
                      onError={handleProductImageError}
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                    <span className="absolute top-3 left-3 px-2 py-1 bg-[#D4A82C] text-[#0a0909] text-[10px] font-bold uppercase tracking-wider">
                      New
                    </span>
                  </Link>
                  <div className="bg-[#111110] px-4 py-3.5">
                    <Link href={`/shop/${p.slug || p.id}`}>
                      <p className="text-white/70 text-[11px] font-semibold uppercase tracking-wide leading-snug line-clamp-1 hover:text-[#D4A82C] transition-colors">
                        {p.name}
                      </p>
                    </Link>
                    <div className="mt-1.5 flex items-center justify-between">
                      <span className="text-white font-bold text-[15px]">
                        {formatINR(price)}
                      </span>
                      <Link href={`/shop/${p.slug || p.id}`} className="text-[#D4A82C] text-xs font-semibold">Choose size →</Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
