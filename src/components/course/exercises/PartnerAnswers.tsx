"use client";

import SideBySide, { type SideBySideRow } from "@/components/course/exercises/SideBySide";
import RefreshNote, { usePartnerRefresh } from "@/components/course/exercises/PartnerRefresh";

/* Under a shared reflection or worksheet, once the member has shared: the
   two sets of answers side by side when the partner has shared too, or a
   gentle note while waiting (the page checks again by itself). */

export interface PartnerAnswersView {
  saved: boolean;
  shared: boolean;
  /** Present once both have shared. */
  rows: SideBySideRow[] | null;
}

export default function PartnerAnswers({
  viewerName,
  partnerName,
  view,
}: {
  viewerName: string;
  partnerName: string;
  view: PartnerAnswersView;
}) {
  const rows = view.shared && view.rows && view.rows.length ? view.rows : null;
  usePartnerRefresh(!rows);
  const viewerFirst = viewerName.split(" ")[0] || "You";
  const partnerFirst = partnerName.split(" ")[0] || partnerName;

  return (
    <div className="mt-8 print:hidden">
      {rows ? (
        <SideBySide rows={rows} viewerFirst={viewerFirst} partnerFirst={partnerFirst} />
      ) : (
        <div className="bg-sage-pale rounded-xl border border-sage-light/50 p-5">
          <p className="font-body text-sm text-muted leading-relaxed">
            {view.saved
              ? `${partnerFirst} has saved their answers but has not shared them yet. When they do, your answers will appear here side by side.`
              : `${partnerFirst} has not saved their answers yet. When they have saved and shared, your answers will appear here side by side.`}
          </p>
          <RefreshNote partnerFirst={partnerFirst} />
        </div>
      )}
    </div>
  );
}
