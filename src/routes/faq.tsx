import { createFileRoute } from "@tanstack/react-router";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { FAQ } from "@/components/bedside/kit";
import { PageIntro } from "@/components/bedside/layout";

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: "FAQ — Bedside" },
      { name: "description", content: "Answers about Bedside: who it's for, how scoring works, what ends a session and how to use it responsibly." },
      { property: "og:title", content: "FAQ — Bedside" },
      { property: "og:url", content: "/faq" },
    ],
    links: [{ rel: "canonical", href: "/faq" }],
  }),
  component: Faq,
});

function Faq() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <PageIntro eyebrow="Help" title="Frequently asked questions" />
      <Accordion type="single" collapsible className="mt-6 rounded-2xl border bg-card px-5">
        {FAQ.map(([q, a]) => <AccordionItem key={q} value={q}><AccordionTrigger className="text-left font-semibold">{q}</AccordionTrigger><AccordionContent className="text-muted-foreground">{a}</AccordionContent></AccordionItem>)}
      </Accordion>
    </div>
  );
}
