// src/components/staff/EditorWithPreview.tsx — the editor next to the real page in a frame; the frame reloads after Save.
"use client";

import { useState } from "react";
import ContentEditor from "./ContentEditor";
import Icon from "./Icon";

type Props = Parameters<typeof ContentEditor>[0] & { previewPath: string; previewTitle: string; previewNote: string; noPreview: string; layout?: "side" | "stack" };

export default function EditorWithPreview({ previewPath, previewTitle, previewNote, noPreview, layout = "side", ...editor }: Props) {
  const [n, setN] = useState(0);
  return (
    <div className={layout === "side" ? "st-grid st-grid-2" : "st-grid"}>
      <section className="st-panel"><div className="st-panel-body"><ContentEditor {...editor} onSaved={() => setN((x) => x + 1)} /></div></section>
      <section className="st-panel">
        <header><h2><Icon name="eye" />{previewTitle}</h2></header>
        <div className="st-panel-body">
          {previewPath ? (
            <>
              <iframe key={n} src={previewPath} title={previewTitle} className="st-iframe" style={{ height: layout === "side" ? 640 : 420 }} />
              <p className="st-preview-note">{previewNote}</p>
            </>
          ) : <p className="st-muted">{noPreview}</p>}
        </div>
      </section>
    </div>
  );
}
