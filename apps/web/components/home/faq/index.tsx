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
    question: "What does action pin scan in GitHub Actions?",
    answer:
      "action pin scans workflow YAML for high-signal GitHub Actions risks such as unpinned third-party actions, overbroad GITHUB_TOKEN permissions, risky pull_request_target usage, unsafe shell interpolation, secret exposure patterns, and other workflow hardening issues.",
  },
  {
    question: "Who is action pin for?",
    answer:
      "action pin is built for small engineering teams, founder-led SaaS companies, fractional CTOs, and platform owners who use GitHub Actions for CI, releases, deploys, or repository automation and want safer workflows without heavy security tooling.",
  },
  {
    question: "Can action pin open remediation pull requests?",
    answer:
      "Yes. For deterministic fixes such as pinning third-party actions to full commit SHAs or adding explicit workflow permissions, action pin can open reviewable fix PRs so engineers can inspect and merge changes safely.",
  },
  {
    question: "How is this different from GitHub built-ins or broader CI/CD security tools?",
    answer:
      "action pin is intentionally narrower. It focuses on GitHub Actions hardening for small teams, with clear explanations, reviewable fixes, and GitHub-native PR guardrails rather than a broader enterprise security platform rollout.",
  },
  {
    question: "Do you support private repositories?",
    answer:
      "Yes. The free plan is for one public repository, and paid plans cover private repositories, recurring scans, and pull request guardrails.",
  },
  {
    question: "What happens after installation?",
    answer:
      "After installation, action pin signs you in with the GitHub account that installed the app, creates your workspace, syncs the selected repositories, discovers workflow files, runs initial scans, and gives your team a place to review findings, policies, remediation PRs, and ongoing scan activity.",
  },
  {
    question: "Do I need to create an account before installing?",
    answer:
      "No. The recommended path is to install the GitHub App first. GitHub authorization creates or signs in to your action pin account, then action pin finishes repository sync and sends you into onboarding.",
  },
];

export default function Faq() {
  return (
    <section id="faq" className="scroll-mt-16">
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
