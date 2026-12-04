// src/components/staff/charts.tsx — simple SVG charts (no chart library). Colours match the approved designs.
export const SERIES_COLORS = ["#2E76FE", "#AB4CFC", "#34D886", "#FDA331"];

export function BarChart({ labels, series, height = 170 }: { labels: string[]; series: { name: string; values: number[] }[]; height?: number }) {
  const max = Math.max(1, ...series.flatMap((s) => s.values));
  const step = niceStep(max);
  const top = Math.ceil(max / step) * step;
  const W = 600, H = height, L = 34, B = 24, T = 8;
  const groupW = (W - L) / labels.length;
  const barW = Math.min(16, (groupW - 14) / series.length);
  const y = (v: number) => T + (H - T - B) * (1 - v / top);
  return (
    <figure className="st-chart">
      <ul className="st-legend">{series.map((s, i) => <li key={s.name}><i style={{ background: SERIES_COLORS[i] }} />{s.name}</li>)}</ul>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={series.map((s) => `${s.name}: ${s.values.join(", ")}`).join("; ")}>
        {Array.from({ length: top / step + 1 }, (_, i) => i * step).map((v) => (
          <g key={v}><line x1={L} x2={W} y1={y(v)} y2={y(v)} stroke="#E3E2F3" /><text x={L - 8} y={y(v) + 4} textAnchor="end">{v}</text></g>
        ))}
        {labels.map((lab, gi) => {
          const gx = L + gi * groupW + (groupW - barW * series.length - 4 * (series.length - 1)) / 2;
          return (
            <g key={lab}>
              {series.map((s, si) => {
                const v = s.values[gi] ?? 0;
                return <rect key={s.name} x={gx + si * (barW + 4)} y={y(v)} width={barW} height={Math.max(0, y(0) - y(v))} rx={3} fill={SERIES_COLORS[si]}><title>{`${s.name} ${lab}: ${v}`}</title></rect>;
              })}
              <text x={L + gi * groupW + groupW / 2} y={H - 6} textAnchor="middle">{lab}</text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

export function Donut({ parts, center, sub }: { parts: { label: string; value: number; color: string }[]; center: string; sub: string }) {
  const total = parts.reduce((a, p) => a + p.value, 0);
  const R = 52, C = 2 * Math.PI * R;
  let offset = 0;
  return (
    <div className="st-donut">
      <svg viewBox="0 0 140 140" role="img" aria-label={parts.map((p) => `${p.label} ${p.value}`).join(", ")}>
        <circle cx="70" cy="70" r={R} fill="none" stroke="#EEEDF8" strokeWidth="20" />
        {total > 0 && parts.map((p) => {
          const len = (p.value / total) * C;
          const el = <circle key={p.label} cx="70" cy="70" r={R} fill="none" stroke={p.color} strokeWidth="20" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-offset} transform="rotate(-90 70 70)" />;
          offset += len;
          return el;
        })}
        <text x="70" y="70" textAnchor="middle" className="st-donut-num">{center}</text>
        <text x="70" y="88" textAnchor="middle" className="st-donut-sub">{sub}</text>
      </svg>
      <ul>
        {parts.map((p) => (
          <li key={p.label}><i style={{ background: p.color }} /><span>{p.label}</span><strong>{total ? Math.round((p.value / total) * 100) : 0}%</strong></li>
        ))}
      </ul>
    </div>
  );
}

export function LineChart({ labels, values, color = "#2E76FE" }: { labels: string[]; values: number[]; color?: string }) {
  const W = 400, H = 150, L = 30, B = 22, T = 10;
  const max = Math.max(1, ...values);
  const step = niceStep(max);
  const top = Math.ceil(max / step) * step;
  const x = (i: number) => L + (i * (W - L - 10)) / Math.max(1, labels.length - 1);
  const y = (v: number) => T + (H - T - B) * (1 - v / top);
  const d = values.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join(" ");
  return (
    <svg className="st-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={labels.map((l, i) => `${l}: ${values[i]}`).join(", ")}>
      {[0, top / 2, top].map((v) => <g key={v}><line x1={L} x2={W} y1={y(v)} y2={y(v)} stroke="#E3E2F3" /><text x={L - 6} y={y(v) + 4} textAnchor="end">{Math.round(v)}</text></g>)}
      <path d={d} fill="none" stroke={color} strokeWidth="3" strokeLinejoin="round" />
      {values.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r="4" fill="#FFFFFF" stroke={color} strokeWidth="2.5"><title>{`${labels[i]}: ${v}`}</title></circle>)}
      {labels.map((l, i) => <text key={l} x={x(i)} y={H - 4} textAnchor="middle">{l}</text>)}
    </svg>
  );
}

export function HBars({ rows, color = "#7B2CFF" }: { rows: { label: string; value: number }[]; color?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="st-hbars">
      {rows.map((r, i) => (
        <li key={i}><span>{r.label}</span><i><b style={{ width: `${(r.value / max) * 100}%`, background: color }} /></i><strong>{r.value}</strong></li>
      ))}
    </ul>
  );
}

function niceStep(max: number) {
  const raw = max / 3;
  const mag = 10 ** Math.floor(Math.log10(raw || 1));
  const n = raw / mag;
  return Math.max(1, (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag);
}
