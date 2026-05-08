"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { cn } from "@/lib/utils";
import { MinusIcon, PlusIcon } from "lucide-react";
import { motion } from "motion/react";

const FAQ_DATA = [
  {
    question: "What services do you offer?",
    answer:
      "We offer a wide range of services including web development, app development, UI/UX design, and digital marketing tailored to help your business grow and scale effectively.",
  },
  {
    question: "What industries do you work with?",
    answer:
      "We work with startups, e-commerce brands, tech companies, real estate, healthcare, creators, and corporate clients. If you have a business, we can design for it.",
  },
  {
    question: "How long does a typical project take?",
    answer:
      "Project timelines typically range from 4–8 weeks depending on complexity, features, and feedback cycles. We prioritize both speed and quality to ensure exceptional results.",
  },
  {
    question: "Do you offer custom designs or use templates?",
    answer:
      "Every brand is unique, which is why we primarily design custom experiences tailored to your goals, audience, and identity — ensuring your website stands out.",
  },
  {
    question: "How much do your services cost?",
    answer:
      "Pricing varies based on scope and requirements, but we focus on delivering measurable value. After understanding your needs, we provide transparent, tailored proposals.",
  },
  {
    question: "Can I request revisions?",
    answer:
      "Yes — we include revision rounds in every project to ensure the final product meets your expectations. Our goal is your complete satisfaction.",
  },
];

export default function Faq() {
  return (
    <section>
      <div className="overflow-hidden">
        <div className="max-w-7xl mx-auto px-4">
          <div className="border-x border-border py-4 sm:py-10 lg:py-20 px-8 lg:px-12 flex flex-col lg:flex-row lg:gap-20 xl:gap-48 gap-8">
            <motion.h2
              initial={{ y: 40, opacity: 0 }}
              whileInView={{ y: 0, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, ease: [0.21, 0.47, 0.32, 0.98] }} className="text-5xl lg:text-6xl font-medium text-foreground tracking-tight">
              FA
              <span className="bg-[linear-gradient(90deg,var(--foreground)_-20%,var(--theme-primary)_94.54%,#FFFFFF_104.51%)] bg-clip-text text-transparent">
                Qs
              </span>
            </motion.h2>
            <div className="w-full border-x border-border">
              <Accordion defaultValue={["item-0"]} className="w-full flex flex-col">
                {FAQ_DATA.map((faq, index) => (
                  <AccordionItem
                    key={`item-${index}`}
                    value={`item-${index}`}
                    className={cn(
                      "relative flex flex-col gap-3 group/item transition-colors data-open:bg-muted/50 dark:data-open:bg-muted/20 first:border-t last:border-b animate-in fade-in slide-in-from-bottom-8 duration-700 fill-mode-both",
                      index === 0 && "delay-100",
                      index === 1 && "delay-200",
                      index === 2 && "delay-300",
                      index === 3 && "delay-400",
                      index === 4 && "delay-500",
                    )}
                  >
                    <AccordionTrigger className="gap-5 px-6 lg:px-8 py-6 lg:py-8 aria-expanded:pb-0 data-open:pb-0 text-xl font-medium hover:no-underline **:data-[slot=accordion-trigger-icon]:hidden cursor-pointer">
                      {faq.question}
                      <PlusIcon className="w-4 h-4 shrink-0 group-aria-expanded/accordion-trigger:hidden" />
                      <MinusIcon className="w-4 h-4 shrink-0 hidden group-aria-expanded/accordion-trigger:inline" />
                    </AccordionTrigger>
                    <AccordionContent className="px-6 lg:px-8 pb-6 lg:pb-8 text-muted-foreground text-lg">
                      {faq.answer}
                    </AccordionContent>
                    <span className="absolute top-0 left-0 right-0 h-0.5 bg-primary scale-x-0 group-data-open/item:scale-x-100 transition-transform origin-left" />
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
