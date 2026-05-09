import Link from "next/link"

import DotBackground from "@/components/home/about-us/dot-background"
import WordReveal from "@/components/shared/word-reveal"
import { Button } from "@/components/ui/button"

const AboutUs06 = () => {
  return (
    <section id="about" className="scroll-mt-16">
      <div className="mx-auto w-full max-w-7xl px-4">
        <DotBackground className="overflow-hidden border-x border-border" showCursorGlow>
          <div className="relative z-2 px-4 py-10 sm:px-6 md:py-20 lg:px-16 lg:py-32">
            <div className="flex flex-col items-center justify-center gap-12">
              <div className="mx-auto flex max-w-4xl flex-col items-center">
                <WordReveal
                  text="Most small teams know GitHub Actions can become a supply-chain risk. Very few want another security platform just to fix workflow YAML."
                  className="text-center text-3xl font-medium text-foreground sm:text-4xl"
                />
              </div>
              <div className="flex flex-col items-center justify-center gap-5">
                <p className="mx-auto max-w-2xl text-center text-base text-muted-foreground sm:text-lg">
                  action pin focuses on the narrow job that matters: find risky
                  GitHub Actions patterns, explain the issue clearly, and open
                  safe pull requests your team can review and merge.
                </p>
                <Button
                  nativeButton={false}
                  render={<Link href="/blogs/blog_1" prefetch={false} />}
                  className="h-auto rounded-lg px-6 py-3 hover:bg-primary/80"
                >
                  Read the hardening guide
                </Button>
              </div>
            </div>
          </div>
        </DotBackground>
      </div>
    </section>
  )
}

export default AboutUs06
