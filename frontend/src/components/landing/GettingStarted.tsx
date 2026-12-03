import { ArrowRight, HeartHandshake, Laptop, UserRoundPlus } from "lucide-react";
import { STEPS_SECTION } from "@/content/landing";
import { Leaf, StepsWave } from "./Decor";

const ICONS = { UserRoundPlus, Laptop, HeartHandshake } as const;

export default function GettingStarted() {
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
        <ol className="lp-steps">
          {STEPS_SECTION.steps.map((step, i) => {
            const Icon = ICONS[step.icon];
            return (
              <li key={step.n} className={`lp-step lp-step-${i + 1}`}>
                <span className="lp-step-circle" aria-hidden="true">
                  <Icon size={46} strokeWidth={2.25} />
                </span>
                <div className="lp-step-body">
                  <h3 className="lp-step-title">
                    <span className="lp-badge" aria-hidden="true">{step.n}</span>
                    {step.title}
                  </h3>
                  <p className="lp-step-text">{step.text}</p>
                </div>
              </li>
            );
          })}
        </ol>
        <ArrowRight className="lp-arrow lp-arrow-1" size={30} aria-hidden="true" />
        <ArrowRight className="lp-arrow lp-arrow-2" size={30} aria-hidden="true" />
      </div>
      <StepsWave />
    </section>
  );
}
