"use client";

import { useState } from "react";
import { MessageSquareHeart } from "lucide-react";
import { completeAndShareFeedback } from "@/app/actions/progress";

/* Testers only, on the finish screen of a module's last lesson. */
export default function ModuleFeedbackPrompt({ courseId, lessonId }: { courseId: string; lessonId: string }) {
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;

  return (
    <div className="bg-white rounded-2xl border border-grey-light shadow-sm p-6 md:p-8 mt-8 text-center">
      <MessageSquareHeart size={26} strokeWidth={1.75} className="text-sage-dark mx-auto mb-3" />
      <h3 className="font-heading text-2xl font-light text-charcoal mb-2">How was this module?</h3>
      <p className="font-body text-sm text-muted leading-relaxed max-w-md mx-auto mb-5">
        A few short questions, about two minutes. Your partner cannot see your answers.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <form action={completeAndShareFeedback}>
          <input type="hidden" name="courseId" value={courseId} />
          <input type="hidden" name="lessonId" value={lessonId} />
          <button
            type="submit"
            className="inline-flex items-center min-h-[44px] font-body text-sm border border-sage-dark text-sage-dark px-6 py-2 rounded-full hover:bg-sage-pale transition-colors duration-200"
          >
            Complete and share feedback
          </button>
        </form>
        <button
          type="button"
          onClick={() => setHidden(true)}
          className="inline-flex items-center min-h-[44px] font-body text-sm text-muted px-4 hover:text-sage-dark transition-colors duration-200"
        >
          Not now
        </button>
      </div>
    </div>
  );
}
