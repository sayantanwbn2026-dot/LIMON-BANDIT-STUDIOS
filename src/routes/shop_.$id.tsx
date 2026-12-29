import { createFileRoute, notFound } from "@tanstack/react-router";
import { ProductPage } from "@/components/shop/ProductPage";
import { freshDocs, liveDocs, listFrom, type Docs } from "@/cms/live";
import { useProducts, type ProductDoc } from "@/cms/hooks";
import { pageHead, productJsonLd, siteNameFrom } from "@/lib/seo";
import { useLaunch } from "@/lib/launch";
import { LaunchGate } from "@/components/launch/LaunchGate";

/**
 * One product, at its own address.
 *
 * Resolved on the server against the CMS catalogue, so a link to a tee is a
 * real page — shareable, indexable, and a proper 404 when the run is deleted
 * rather than an empty frame that answers 200 to a crawler.
 */
export const Route = createFileRoute("/shop_/$id")({
  loader: async ({ params }) => {
    const find = (d: Docs) =>
      listFrom<ProductDoc>(d, "commerce.products").find((p) => p.id === params.id);
    let docs = await liveDocs();
    let product = find(docs);
    /* a cached copy cannot prove a product does not exist — see freshDocs */
    if (!product) product = find((docs = await freshDocs()));
    if (!product) throw notFound();
    return { product, siteName: siteNameFrom(docs) };
  },
  head: ({ loaderData }) =>
    loaderData
      ? pageHead({
          title: `${loaderData.product.title} — ${loaderData.siteName}, Kolkata`,
          description: productDescription(loaderData.product, loaderData.siteName),
          path: `/shop/${loaderData.product.id}`,
          ogType: "product",
          image: loaderData.product.image,
          jsonLd: productJsonLd(loaderData.product),
        })
      : {},
  component: OneProduct,
});

/**
 * The search snippet for a product: what it is, what it costs, how it
 * arrives — under 160 characters, cut at a word.
 *
 * The blurb alone was 50–69 characters ("Heavyweight cotton, screen printed
 * in Kolkata."), a third of what a result shows, and with no price in it a
 * search result had nothing to answer "how much" with.
 */
function productDescription(p: ProductDoc, siteName: string): string {
  const price = `₹${p.price.toLocaleString("en-IN")}`;
  const lead = (p.blurb || `${p.title} by ${p.by}.`).trim().replace(/([^.!?])$/, "$1.");
  const how = p.digital ? `${price}, sent by email.` : `${price}, cash on delivery across India.`;
  const full = `${lead} ${how} From the ${siteName} shop in Kolkata.`;
  if (full.length <= 160) return full;
  const short = `${lead} ${how}`;
  if (short.length <= 160) return short;
  return `${short.slice(0, 157).replace(/\s+\S*$/, "")}…`;
}

function OneProduct() {
  const { product } = Route.useLoaderData();
  const { open, left } = useLaunch();
  /* The provider's copy wins once it is fresher — a price edited in the
   * admin should not need a reload to be the price on screen. */
  const live = useProducts().find((p) => p.id === product.id);
  if (!open) return <LaunchGate left={left} />;
  return <ProductPage product={live ?? product} />;
}
