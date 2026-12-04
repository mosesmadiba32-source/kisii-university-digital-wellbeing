import { Fragment } from "react";
import { ArrowRight, HeartHandshake, Laptop, UserRoundPlus } from "lucide-react";
import { getPublicContent } from "@/lib/server/content";
import { Leaf, StepsWave } from "./Decor";

const ICONS = { UserRoundPlus, Laptop, HeartHandshake } as const;

export default async function GettingStarted() {
  const { steps: STEPS_SECTION } = await getPublicContent("site.landing");
  const last = STEPS_SECTION.items.length - 1;
  return (
    <section id="getting-started" className="lp-steps-section" aria-labelledby="lp-steps-title">
      <Leaf />
      <div className="lp-canvas lp-steps-inner">
        <p className="lp-eyebrow">
          <span className="lp-eyebrow-line" aria-hidden="true" />
          {STEPS_SECTION.eyebrow}
          <span className="lp-eyebrow-line" aria-hidden="true" />
        </p>
        <h2 id="lp-steps-title" className="lp-h2">{STEPS_SECTION.heading}</h2>
        <p className="lp-steps-sub">{STEPS_SECTION.text}</p>
        <div className="lp-steps">
          {STEPS_SECTION.items.map((step, i) => {
            const Icon = ICONS[step.icon as keyof typeof ICONS] ?? HeartHandshake;
            return (
              <Fragment key={i}>
                <div className="lp-step">
                  <span className="lp-step-circle" aria-hidden="true">
                    <Icon size={46} strokeWidth={2.25} />
                  </span>
                  <div className="lp-step-body">
                    <h3 className="lp-step-title">
                      <span className="lp-badge" aria-hidden="true">{i + 1}</span>
                      {step.title}
                    </h3>
                    <p className="lp-step-text">{step.text}</p>
                  </div>
                </div>
                {i < last && <ArrowRight className="lp-arrow" size={30} aria-hidden="true" />}
              </Fragment>
            );
          })}
        </div>
      </div>
      <StepsWave />
    </section>
  );
}
