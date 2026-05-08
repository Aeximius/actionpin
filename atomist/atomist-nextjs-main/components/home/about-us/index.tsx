import { Button } from "@/components/ui/button";
import DotBackground from "@/components/home/about-us/dot-background";
import WordReveal from "@/components/shared/word-reveal";

const AboutUs06 = () => {
  return (
      <section id="about" className="scroll-mt-16">
        <div className="max-w-7xl mx-auto w-full  relative overflow-hidden px-4">
        <DotBackground className="border-x border-border" showCursorGlow>
          <div className="lg:py-40 md:py-20 py-10 px-4 sm:px-6 lg:px-16 relative z-2">
            <div className="flex flex-col items-center justify-center gap-12">
              <div className="max-w-xl mx-auto flex flex-col items-center">
                <WordReveal
                  text="It is a long established fact that a reader will be distracted by the readable content of a page when looking at its layout."
                  className="font-medium text-foreground text-3xl sm:text-4xl text-center"
                />
              </div>
              <div className="flex flex-col items-center justify-center gap-5">
                <p className="text-muted-foreground text-base sm:text-lg max-w-lg mx-auto text-center">
                  Design works best when everything aligns. We connect visuals,
                  voice, and structure into a cohesive brand experience.
                </p>
                <Button className="px-6 py-3 h-auto rounded-lg hover:bg-primary/80 cursor-pointer">
                  Join us for more
                </Button>
              </div>
            </div>
          </div>
        </DotBackground>
      </div>
    </section>
  );
};

export default AboutUs06;
