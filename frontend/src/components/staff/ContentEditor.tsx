// src/components/staff/ContentEditor.tsx — edits any content section as a form built from its shape:
/* eslint-disable @next/next/no-img-element -- small uploaded photos served by /media; next/image adds nothing here */
// texts become boxes, on/off values become switches, lists get Add / Remove / Move buttons, photos get Upload.
"use client";

import { useState, useTransition } from "react";
import Icon from "./Icon";

type Json = string | number | boolean | null | Json[] | { [k: string]: Json };
type Words = { save: string; saved: string; add: string; removeItem: string; moveUp: string; moveDown: string; upload: string; uploadHint: string; uploading: string };
type SaveFn = (json: string) => Promise<{ ok?: boolean; error?: string; savedAt?: number }>;
type UploadFn = (form: FormData) => Promise<{ ok: true; url: string } | { ok: false; error: string }>;

const isObj = (v: unknown): v is Record<string, Json> => typeof v === "object" && v !== null && !Array.isArray(v);
const IMAGE_KEY = /(image|photo|src|crest|avatar)$/i;
const human = (k: string) => k.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]/g, " ").replace(/^./, (c) => c.toUpperCase());

function blankLike(sample: Json): Json {
  if (typeof sample === "string") return "";
  if (typeof sample === "number") return 0;
  if (typeof sample === "boolean") return false;
  if (sample === null) return null;
  if (Array.isArray(sample)) return [];
  return Object.fromEntries(Object.entries(sample).map(([k, v]) => [k, blankLike(v)]));
}

export default function ContentEditor({ initial, template, words, save, upload, onSaved }: {
  initial: Json; template: Json; words: Words; save: SaveFn; upload: UploadFn; onSaved?: () => void;
}) {
  const [value, setValue] = useState<Json>(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const setAt = (path: (string | number)[], v: Json) => {
    setValue((root) => {
      const copy = structuredClone(root);
      if (path.length === 0) return v;
      let cur: Json = copy;
      for (const p of path.slice(0, -1)) cur = (cur as Record<string, Json>)[p as string];
      (cur as Record<string, Json>)[path[path.length - 1] as string] = v;
      return copy;
    });
    setMsg(null);
  };

  return (
    <form className="st-editor" onSubmit={(e) => {
      e.preventDefault();
      start(async () => {
        const r = await save(JSON.stringify(value));
        setMsg(r.ok ? { ok: true, text: words.saved } : { ok: false, text: r.error ?? "Error" });
        if (r.ok) onSaved?.();
      });
    }}>
      <Node value={value} template={template} path={[]} name="" setAt={setAt} words={words} upload={upload} />
      <div className="st-ed-sticky">
        <button type="submit" className="st-btn" disabled={pending}><Icon name="check" />{words.save}</button>
        {msg && <span className={`st-flash ${msg.ok ? "st-flash-ok" : "st-flash-error"}`} role={msg.ok ? "status" : "alert"}>{msg.text}</span>}
      </div>
    </form>
  );
}

function Node({ value, template, path, name, setAt, words, upload }: {
  value: Json; template: Json; path: (string | number)[]; name: string; setAt: (p: (string | number)[], v: Json) => void; words: Words; upload: UploadFn;
}) {
  const label = human(name);
  if (isObj(value)) {
    const inner = Object.keys(value).map((k) => (
      <Node key={k} value={value[k]} template={isObj(template) ? template[k] : value[k]} path={[...path, k]} name={k} setAt={setAt} words={words} upload={upload} />
    ));
    return path.length === 0 ? <>{inner}</> : <fieldset className="st-ed-group"><legend>{label}</legend>{inner}</fieldset>;
  }
  if (Array.isArray(value)) {
    const sample = Array.isArray(template) && template.length ? template[0] : value[0];
    const move = (i: number, d: number) => {
      const next = [...value];
      [next[i], next[i + d]] = [next[i + d], next[i]];
      setAt(path, next);
    };
    return (
      <fieldset className="st-ed-group">
        <legend>{label}</legend>
        {value.map((item, i) => (
          <div key={i} className="st-ed-item">
            <div className="st-ed-item-head">
              <span>{label} {i + 1}</span>
              <span className="st-actions">
                <button type="button" className="st-btn st-btn-sm st-btn-outline" disabled={i === 0} onClick={() => move(i, -1)} aria-label={words.moveUp}><Icon name="up" /></button>
                <button type="button" className="st-btn st-btn-sm st-btn-outline" disabled={i === value.length - 1} onClick={() => move(i, 1)} aria-label={words.moveDown}><Icon name="down" /></button>
                <button type="button" className="st-btn st-btn-sm st-btn-danger" onClick={() => setAt(path, value.filter((_, j) => j !== i))}><Icon name="trash" />{words.removeItem}</button>
              </span>
            </div>
            <Node value={item} template={sample ?? item} path={[...path, i]} name="" setAt={setAt} words={words} upload={upload} />
          </div>
        ))}
        {sample !== undefined && (
          <button type="button" className="st-btn st-btn-sm" onClick={() => setAt(path, [...value, blankLike(sample)])}><Icon name="plus" />{words.add}</button>
        )}
      </fieldset>
    );
  }
  if (typeof value === "boolean") {
    return (
      <label className="st-ed-bool">
        <span className="st-toggle"><input type="checkbox" checked={value} onChange={(e) => setAt(path, e.target.checked)} /><span /></span>
        {label}
      </label>
    );
  }
  if (typeof value === "number") {
    return <label className="st-ed-field">{label}<input type="number" value={value} onChange={(e) => setAt(path, Number(e.target.value))} /></label>;
  }
  const text = value ?? "";
  if (IMAGE_KEY.test(name)) return <ImageField label={label} value={text} onChange={(v) => setAt(path, v)} words={words} upload={upload} />;
  const long = text.length > 60 || text.includes("\n");
  return (
    <label className="st-ed-field">
      {label || "Text"}
      {long ? <textarea rows={Math.min(8, Math.max(2, text.split("\n").length + 1))} value={text} onChange={(e) => setAt(path, e.target.value)} />
        : <input type="text" value={text} onChange={(e) => setAt(path, e.target.value)} />}
    </label>
  );
}

function ImageField({ label, value, onChange, words, upload }: { label: string; value: string; onChange: (v: string) => void; words: Words; upload: UploadFn }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <div className="st-ed-field">
      {label}
      <div className="st-ed-img">
        {value ? <img src={value} alt="" /> : <span className="st-ed-noimg" />}
        <input type="text" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} style={{ flex: 1, minWidth: 180 }} />
        <label className="st-btn st-btn-sm st-btn-outline">
          <Icon name="download" />{busy ? words.uploading : words.upload}
          <input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            setBusy(true);
            setErr("");
            const fd = new FormData();
            fd.append("file", f);
            const r = await upload(fd);
            setBusy(false);
            if (r.ok) onChange(r.url);
            else setErr(r.error);
          }} />
        </label>
      </div>
      <span className="st-muted">{err || words.uploadHint}</span>
    </div>
  );
}
