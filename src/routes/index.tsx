import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowDown, BookOpen, HandHeart, MapPin } from "lucide-react";
import { useEffect, useState } from "react";

import { PoolCanvas } from "@/components/shelf/PoolCanvas";
import { Reveal } from "@/components/shelf/Reveal";
import { SurveyForm } from "@/components/shelf/SurveyForm";
import { ThemeToggle } from "@/components/shelf/ThemeToggle";
import { cn } from "@/lib/utils";
import logoUrl from "@/assets/chapster-co-logo-clear.webp";
import logoNightUrl from "@/assets/chapster-co-logo-clear-night.webp";

const TITLE = "Chapster & Co. — lend and borrow books with readers near you";
const DESCRIPTION =
  "We're building a community where book readers lend their books and borrow from each other, without buying. Take the two-minute survey and help shape it.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const IDEAS = [
  {
    icon: HandHeart,
    title: "Lend what you've read",
    text: "The books sitting on your shelf can be someone else's next favourite.",
  },
  {
    icon: BookOpen,
    title: "Borrow instead of buying",
    text: "Read more books without purchasing every one of them.",
  },
  {
    icon: MapPin,
    title: "Readers near you",
    text: "Based on your location, we'll find book lenders close by.",
  },
] as const;

/** The night version only lightens the lettering under the mark, so it stays readable on dark and on the water. */
function Logo({ night, onWater = false }: { night: boolean; onWater?: boolean }) {
  return (
    <img
      src={night || onWater ? logoNightUrl : logoUrl}
      alt="Chapster & Co."
      width={960}
      height={382}
      fetchPriority={onWater ? "high" : "auto"}
      loading={onWater ? "eager" : "lazy"}
      className={cn("h-auto", onWater ? "w-36 sm:w-40" : "w-40 sm:w-48")}
    />
  );
}

function Index() {
  const [night, setNight] = useState(false);
  const [poolReady, setPoolReady] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem("shelfmates-theme") === "night") setNight(true);
    } catch {
      // Storage can be blocked; the page simply starts in day mode
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", night);
  }, [night]);

  const changeTheme = (next: boolean) => {
    setNight(next);
    try {
      window.localStorage.setItem("shelfmates-theme", next ? "night" : "day");
    } catch {
      // Not saved; the choice still applies for this visit
    }
  };

  return (
    <div className="min-h-screen overflow-x-clip">
      <header className="absolute inset-x-0 top-0 z-30 flex items-center justify-between px-4 py-3">
        <a href="#top" aria-label="Chapster & Co., back to top" className="rounded-lg outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
          <Logo night={night} onWater />
        </a>
        <ThemeToggle night={night} onChange={changeTheme} />
      </header>

      <main id="top">
        {/* The pool */}
        <section className="relative h-svh min-h-[420px] overflow-hidden bg-pool">
          <PoolCanvas
            lines={["Hi, we're Chapster & Co."]}
            stacked={["Hi, we're", "Chapster", "& Co."]}
            night={night}
            onReady={() => setPoolReady(true)}
          />
          <h1
            className={cn(
              "px-6 text-center text-5xl font-bold text-on-pool",
              poolReady ? "sr-only" : "absolute inset-0 grid place-items-center",
            )}
          >
            Hi, we're Chapster & Co.
          </h1>
          <div aria-hidden className="pool-edge pointer-events-none absolute inset-x-0 bottom-0 h-[14%]" />
        </section>

        {/* The blue of the pool thinning out into the page */}
        <div aria-hidden className="shore-fade -mt-px h-[45svh] min-h-56" />

        {/* What it is */}
        <section className="mx-auto max-w-5xl px-6 pt-6 sm:px-10 sm:pt-10">
          <Reveal>
            <p className="font-display text-3xl leading-[1.15] font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
              A community for book readers, where you lend your books to others and borrow theirs —
              no purchasing needed.
            </p>
          </Reveal>
          <Reveal delay={120}>
            <p className="mt-7 max-w-2xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
              We're building it now, and before we do, we'd love to know what you think. Six short
              questions, under two minutes.
            </p>
          </Reveal>
          <Reveal delay={200}>
            <a
              href="#survey"
              className="neu-raised-sm mt-9 inline-flex items-center gap-3 rounded-full px-7 py-4 text-lg font-medium outline-hidden transition-transform duration-300 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ring"
            >
              Take the survey
              <ArrowDown className="drift size-5" />
            </a>
          </Reveal>

          <ul className="mt-20 grid gap-6 sm:mt-28 md:grid-cols-3">
            {IDEAS.map((idea, index) => (
              <li key={idea.title}>
                <Reveal delay={index * 110} className="h-full">
                  <div className="neu-raised h-full rounded-[1.75rem] p-7 transition-transform duration-500 hover:-translate-y-1.5">
                    <span className="neu-inset grid size-14 place-items-center rounded-2xl">
                      <idea.icon className="size-6 text-accent" />
                    </span>
                    <h2 className="mt-6 text-2xl font-semibold">{idea.title}</h2>
                    <p className="mt-2.5 text-[1.0625rem] leading-relaxed text-muted-foreground">
                      {idea.text}
                    </p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
        </section>

        {/* The survey */}
        <section id="survey" className="mx-auto max-w-5xl scroll-mt-24 px-6 pt-28 pb-28 sm:px-10 sm:pt-40">
          <Reveal>
            <p className="flex items-center gap-4 text-base font-medium tracking-[0.18em] text-muted-foreground uppercase">
              The survey
              <span aria-hidden className="h-px flex-1 bg-border" />
            </p>
          </Reveal>
          <div className="mt-14 sm:mt-20">
            <SurveyForm />
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t px-6 py-8 text-base text-muted-foreground sm:px-10">
        <Logo night={night} />
        <p>A survey for a book lending community. Terms and conditions apply.</p>
        <Link to="/responses" className="underline underline-offset-4">Owner responses</Link>
      </footer>
    </div>
  );
}
