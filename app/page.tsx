import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Categories from "@/components/Categories";
import OversizedPromo from "@/components/OversizedPromo";
import NewDrops from "@/components/NewDrops";
import BestSellersLookbook from "@/components/BestSellersLookbook";
import Footer from "@/components/Footer";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStorefrontCatalog, getBestSellerIds } from "@/lib/storefrontCatalog";
import { matchesAudience, normalizeHomeSections } from "@/lib/catalog";
import Link from "next/link";

export const revalidate = 60;

const DEFAULT_HERO_LEFT_TEXT = {
  eyebrow: "BUILT DIFFERENT. WORN BOLD.",
  headline_top: "WEAR YOUR",
  headline_accent: "RAW",
  subtitle: "Oversized silhouettes. Premium fabrics.\nDesigned to move with you.",
  button_text: "SHOP NOW",
  button_link: "/shop",
};

const DEFAULT_OVERSIZED_SECTION = {
  background_image_url: "/OVERSIZED..webp",
  headline_top: "OVERSIZED.",
  headline_accent: "ALWAYS.",
  subtitle: "Relaxed fit. Maximum impact.",
  button_text: "SHOP OVERSIZED",
  button_link: "/shop",
};

function heroLeftText(settings: any) {
  const source = settings?.announcements?.hero_left_text || {};

  return {
    eyebrow: source.eyebrow || DEFAULT_HERO_LEFT_TEXT.eyebrow,
    headline_top: source.headline_top || DEFAULT_HERO_LEFT_TEXT.headline_top,
    headline_accent: source.headline_accent || DEFAULT_HERO_LEFT_TEXT.headline_accent,
    subtitle: source.subtitle || DEFAULT_HERO_LEFT_TEXT.subtitle,
    button_text: source.button_text || DEFAULT_HERO_LEFT_TEXT.button_text,
    button_link: source.button_link || DEFAULT_HERO_LEFT_TEXT.button_link,
  };
}

function oversizedSectionSettings(settings: any) {
  const source = settings?.announcements?.oversized_section || {};

  return {
    background_image_url: source.background_image_url || DEFAULT_OVERSIZED_SECTION.background_image_url,
    headline_top: source.headline_top || DEFAULT_OVERSIZED_SECTION.headline_top,
    headline_accent: source.headline_accent || DEFAULT_OVERSIZED_SECTION.headline_accent,
    subtitle: source.subtitle || DEFAULT_OVERSIZED_SECTION.subtitle,
    button_text: source.button_text || DEFAULT_OVERSIZED_SECTION.button_text,
    button_link: source.button_link === "/shop?category=oversized-tees" ? "/shop" : source.button_link || DEFAULT_OVERSIZED_SECTION.button_link,
  };
}

export default async function Home() {
  const supabase = createAdminClient();

  const [
    catalog,
    bestSellerIds,
    { data: heroSlidesData },
    { data: settingsData },
    { data: homeBannerImagesData },
    { data: lookbookImagesData, error: lookbookImagesError },
  ] = await Promise.all([
    getStorefrontCatalog(),
    getBestSellerIds(),
    supabase
      .from("hero_slides")
      .select("*")
      .eq("is_active", true)
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("settings")
      .select("*")
      .eq("id", "site_settings")
      .single(),
    supabase
      .from("home_banner_images")
      .select("id, image_url, link_url")
      .eq("is_active", true)
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("lookbook_images")
      .select("id, image_url, link_url")
      .eq("is_active", true)
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: true }),
  ]);

  const homeCategories = catalog.styles;
  const products = catalog.products;
  const newDropItems = products.slice(0, 4);
  const ranked = bestSellerIds.flatMap(id => products.filter(p => p.id === id));
  const bestSellers = (ranked.length ? ranked : products.filter(p => p.is_featured)).slice(0, 4);
  const hasSales = ranked.length > 0;
  const hasMen = products.some(p => matchesAudience(p.audience, 'men'));
  const hasWomen = products.some(p => matchesAudience(p.audience, 'women'));

  const heroSlides = (heroSlidesData || [])
    .filter((s: any) => !s.position || s.position === "right")
    .map((s: any) => ({
      id: s.id,
      image_url: s.image_url,
      title: !s.title || /^rawflex$/i.test(s.title.trim()) ? "Explore the collection" : s.title,
      subtitle: s.subtitle,
      button_text: s.button_text,
      button_link: s.button_link,
    }));
  const homeBannerImages = homeBannerImagesData || [];
  const showHomeBanner = !!settingsData?.home_banner_enabled && homeBannerImages.length > 0;
  const heroText = heroLeftText(settingsData);
  const oversizedSettings = oversizedSectionSettings(settingsData);
  const lookbookImages = lookbookImagesError ? undefined : lookbookImagesData || [];

  return (
    <main className="overflow-x-hidden">
      <Header />
      <Hero
        slides={heroSlides}
        backgroundImages={showHomeBanner ? homeBannerImages : []}
        leftText={heroText}
      />
      <div className="flex flex-wrap justify-center gap-x-8 gap-y-2 bg-[#151515] border-y border-white/10 px-4 py-3 text-xs md:text-sm text-white/80">
        <Link href="/policies/shipping" className="hover:text-gold">Pan-India shipping</Link>
        <Link href="/policies/refund" className="hover:text-gold">7-day returns on eligible items</Link>
        <Link href="/size-guide" className="hover:text-gold">Size &amp; fit guide</Link>
      </div>
      {normalizeHomeSections(settingsData?.homepage_section_order).map(section=>{
        if (section === 'collections') return <Categories key={section} categories={homeCategories}/>;
        if (section === 'latest') return <NewDrops key={section} products={newDropItems}/>;
        if (section === 'audience') return (hasMen || hasWomen) ? <section key={section} className="max-w-wrap mx-auto px-4 md:px-8 py-5 flex gap-3">
          {hasMen && <Link href="/shop?audience=men" className="flex-1 py-4 text-center border border-white/15 text-white font-semibold rounded">Shop Men →</Link>}
          {hasWomen && <Link href="/shop?audience=women" className="flex-1 py-4 text-center border border-white/15 text-white font-semibold rounded">Shop Women →</Link>}
        </section> : null;
        if (section === 'featured') return <BestSellersLookbook key={section} products={bestSellers} hasSales={hasSales} lookbookImages={lookbookImages}/>;
        if (section === 'brand') return <OversizedPromo key={section} settings={oversizedSettings}/>;
        return null;
      })}
      <Footer />
    </main>
  );
}
