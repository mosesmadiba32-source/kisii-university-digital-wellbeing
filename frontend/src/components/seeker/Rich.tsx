// src/components/seeker/Rich.tsx — text made of parts, some coloured (from the content file).
type Part = { text: string; accent?: string; swoosh?: boolean };

export default function Rich({ parts }: { parts: Part[] }) {
  return (
    <>
      {parts.map((p, i) => {
        const lines = p.text.split("\n");
        const body = lines.map((l, j) => (
          <span key={j}>
            {j > 0 && <br />}
            {l}
          </span>
        ));
        if (!p.accent) return <span key={i}>{body}</span>;
        return (
          <span key={i} className={`sk-accent sk-accent-${p.accent}${p.swoosh ? " sk-swoosh" : ""}`}>
            {body}
          </span>
        );
      })}
    </>
  );
}
