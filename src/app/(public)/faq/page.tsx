import type { Metadata } from "next";
import Link from "next/link";
import { HelpCircle, MessageSquare } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/cn";
import { getPublishedFaqs } from "@/modules/settings/public-queries";

export const metadata: Metadata = {
  title: `FAQs | ${siteConfig.name} — Chandrapur`,
  description: `Frequently asked questions about monthly rentals, deposits, utilities, visits, and house policies at ${siteConfig.name} in ${siteConfig.address.city}.`,
};

interface FaqItem {
  id: string;
  topic: string;
  question: string;
  answer: string | null;
}

// Owner-confirmed answers will be published via the Admin CMS in Phase 5.
const faqTopics: FaqItem[] = [
  {
    id: "rent",
    topic: "Monthly Rent",
    question: "How is monthly rent structured and when is it due?",
    answer: null,
  },
  {
    id: "deposits",
    topic: "Security Deposit",
    question: "What are the security deposit terms and refund process?",
    answer: null,
  },
  {
    id: "utilities",
    topic: "Electricity & Water",
    question: "How are electricity and water charges handled?",
    answer: null,
  },
  {
    id: "agreements",
    topic: "Rental Agreements",
    question: "What documents and rental agreement are required at move-in?",
    answer: null,
  },
  {
    id: "visits",
    topic: "Property Visits",
    question: "How do I schedule and confirm an in-person property visit?",
    answer: null,
  },
  {
    id: "policies",
    topic: "House Policies",
    question: "What are the general house rules and notice period policies?",
    answer: null,
  },
];

export default async function FaqPage() {
  const publishedFaqs = await getPublishedFaqs();
  const displayFaqs: FaqItem[] =
    publishedFaqs.length > 0 ? publishedFaqs : faqTopics;

  return (
    <div className="mx-auto max-w-4xl space-y-10 px-6 py-12">
      <section className="space-y-3">
        <Badge variant="secondary">Frequently Asked Questions</Badge>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Frequently Asked Questions
        </h1>
        <p className="max-w-2xl text-base text-muted-foreground">
          Key topics regarding monthly stays at {siteConfig.name}. Owner-confirmed
          answers are being finalized and will be published here directly.
        </p>
      </section>

      <Separator />

      <Card className="bg-card">
        <CardHeader>
          <div className="flex items-center gap-2 text-accent">
            <HelpCircle className="h-4 w-4" />
            <span className="text-xs font-semibold uppercase tracking-wider">
              Rental &amp; Property Topics
            </span>
          </div>
          <CardTitle className="font-heading text-xl">
            Owner-Confirmed FAQ Topics
          </CardTitle>
          <CardDescription>
            Official answers for each topic will appear here once published by
            the property owner. In the meantime, please send an inquiry for
            specific details.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Accordion className="w-full">
            {displayFaqs.map((item) => (
              <AccordionItem key={item.id} value={item.id}>
                <AccordionTrigger className="py-4 text-left hover:no-underline">
                  <div className="flex flex-wrap items-center gap-2.5 pr-4">
                    <Badge variant="outline" className="text-xs font-normal">
                      {item.topic}
                    </Badge>
                    <span className="font-medium text-foreground">
                      {item.question}
                    </span>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pb-4 text-sm text-muted-foreground">
                  {item.answer ?? (
                    <span className="italic">
                      Pending owner confirmation. Please use the{" "}
                      <Link
                        href="/contact"
                        className="font-medium text-accent not-italic underline-offset-4 hover:underline"
                      >
                        inquiry form
                      </Link>{" "}
                      if you need an answer before booking a visit.
                    </span>
                  )}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardContent className="flex flex-col items-start justify-between gap-4 py-6 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <h2 className="font-heading text-lg font-semibold text-foreground">
              Need an answer right away?
            </h2>
            <p className="text-sm text-muted-foreground">
              Send your question directly to the owner of {siteConfig.name}.
            </p>
          </div>
          <Link
            href="/contact"
            className={cn(
              buttonVariants({ size: "default" }),
              "bg-accent text-accent-foreground hover:bg-accent/90"
            )}
          >
            <MessageSquare className="h-4 w-4" />
            Ask a Question
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
