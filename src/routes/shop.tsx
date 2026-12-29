import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/lb/PageShell";
import { ShopHero } from "@/components/heroes/ShopHero";
import { ShopCatalog } from "@/components/shop/ShopCatalog";
import { TeeRail } from "@/components/sections/TeeRail";
import { ShopPrint } from "@/components/shop/ShopPrint";
import { ShopOrder } from "@/components/shop/ShopOrder";
import { chapterHeadFrom, chapterSeoWith, shopJsonLd } from "@/lib/seo";
import { useLaunch } from "@/lib/launch";
import { LaunchGate } from "@/components/launch/LaunchGate";
import { LaunchBoom } from "@/components/launch/LaunchBoom";

export const Route = createFileRoute("/shop")({
  loader: () => chapterSeoWith("shop", shopJsonLd),
  head: ({ loaderData }) => chapterHeadFrom("shop", loaderData),
  component: Shop,
});

function Shop() {
  /* Until midnight on 1 January the shop is the launch case file. */
  const { open, left } = useLaunch();
  if (!open) return <LaunchGate left={left} />;
  return (
    <>
      <LaunchBoom />
      <PageShell chapter="shop" hero={<ShopHero />}>
        {/* the shirts you can handle, then everything that is for sale, then
          why the runs are small, then how it reaches you */}
        <TeeRail page="shop" index="01" />
        <ShopCatalog />
        <ShopPrint />
        <ShopOrder />
      </PageShell>
    </>
  );
}
