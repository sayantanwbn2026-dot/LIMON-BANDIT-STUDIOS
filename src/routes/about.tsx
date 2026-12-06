import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/lb/PageShell";
import { AboutHero } from "@/components/heroes/AboutHero";
import { Founder } from "@/components/about/Founder";
import { Team } from "@/components/about/Team";
import { CtaBand } from "@/components/lb/CtaBand";
import { useWords } from "@/cms/hooks";
import { chapterHeadFrom, chapterSeo } from "@/lib/seo";

export const Route = createFileRoute("/about")({
  loader: () => chapterSeo("about"),
  head: ({ loaderData }) => chapterHeadFrom("about", loaderData),
  component: About,
});

function About() {
  const w = useWords("about");
  return (
    <PageShell chapter="about" hero={<AboutHero />}>
      {/* One voice, then the rest of the building. The founder's statement
          earns the top because it is the only part of this page that is an
          argument rather than a list; the team reads as a ledger under it,
          which is the same shape as the rooms and the crew. */}
      <Founder />
      <Team />
      <CtaBand
        eyebrow={w.ctaEyebrow}
        heading={w.ctaHeading}
        primary={{ label: w.ctaPrimary, to: "/contact?intent=booking" }}
        secondary={{ label: w.ctaSecondary, to: "/crew" }}
      />
    </PageShell>
  );
}
