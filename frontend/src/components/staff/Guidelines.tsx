// src/components/staff/Guidelines.tsx — the staff guidelines page (content key "staff.guidelines"), shared by admins and helpers.
import { getContent } from "@/lib/server/content";
import { Checklist, Panel, PageHead } from "./ui";

export default async function Guidelines() {
  const g = await getContent("staff.guidelines");
  return (
    <>
      <PageHead icon="shieldCheck" title={g.title} subtitle={g.subtitle} />
      <div className="st-grid st-grid-2">
        {g.sections.map((s) => <Panel key={s.title} icon="checkCircle" title={s.title}><Checklist items={s.points} /></Panel>)}
      </div>
    </>
  );
}
