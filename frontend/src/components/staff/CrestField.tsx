// src/components/staff/CrestField.tsx — crest picture with a "Replace Image" upload button (Settings → General).
"use client";
/* eslint-disable @next/next/no-img-element -- small uploaded photos served by /media; next/image adds nothing here */

import { useState } from "react";
import Icon from "./Icon";

export default function CrestField({ name, initial, label, hint, upload }: {
  name: string; initial: string; label: string; hint: string;
  upload: (form: FormData) => Promise<{ ok: true; url: string } | { ok: false; error: string }>;
}) {
  const [url, setUrl] = useState(initial);
  const [err, setErr] = useState("");
  return (
    <div className="st-ed-img">
      <input type="hidden" name={name} value={url} />
      <img src={url} alt="" style={{ objectFit: "contain", background: "#FFFFFF" }} />
      <label className="st-btn st-btn-sm st-btn-blue" style={{ cursor: "pointer" }}>
        <Icon name="download" />{label}
        <input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          const fd = new FormData();
          fd.append("file", f);
          const r = await upload(fd);
          if (r.ok) { setUrl(r.url); setErr(""); } else setErr(r.error);
        }} />
      </label>
      <span className="st-muted">{err || hint}</span>
    </div>
  );
}
