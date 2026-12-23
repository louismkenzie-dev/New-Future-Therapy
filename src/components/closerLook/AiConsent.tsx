import { ArrowRight, Sparkles } from "lucide-react";

/* Asked before Take a closer look sends anything: who receives the
   question, what is sent, what is not, and a clear yes or no. Keep in step
   with the app's version (AiConsent in mobile/src/app/closer-look.tsx). */

const LABEL = "font-body text-xs text-sage-dark uppercase tracking-[0.2em] mb-1.5";
const BODY = "font-body text-base text-muted leading-relaxed";

export default function AiConsent({ onAllow, onDecline }: { onAllow: () => void; onDecline: () => void }) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-heading text-3xl font-light text-charcoal leading-tight mb-2">
          Take a closer look uses AI
        </h2>
        <p className={BODY}>
          To answer, this feature sends what you ask to Claude, an AI service run by Anthropic, a company outside
          NewFuture Therapy. Please read what that means, and choose whether to go ahead.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-grey-light shadow-sm p-6 space-y-5">
        <div>
          <p className={`${LABEL} flex items-center gap-2`}>
            <Sparkles size={15} className="shrink-0" />
            What is sent to Anthropic
          </p>
          <p className={BODY}>
            Your question, the earlier questions and answers in this conversation, and the words of this lesson. Each
            question is first checked by an automatic safety screen, which also runs on Anthropic&apos;s service.
          </p>
        </div>
        <div>
          <p className={LABEL}>What is not sent</p>
          <p className={BODY}>
            Your name, email address, partner, answers to exercises, Our journey entries or anything else from your
            account, unless you type it into a question yourself.
          </p>
        </div>
        <div>
          <p className={LABEL}>What happens to it</p>
          <p className={BODY}>
            We do not save your questions or the answers. Anthropic normally deletes them within 30 days, but may keep
            them for longer if its safety systems flag them or the law requires it. Under its business terms, it does
            not use them to train its AI.
          </p>
        </div>
      </div>

      <p className="font-body text-sm text-muted leading-relaxed">
        You can change your mind at any time with &ldquo;Stop using AI here&rdquo;. The rest of the programme works
        the same whether or not you use this.
      </p>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onAllow}
          className="inline-flex items-center gap-2 min-h-[44px] px-6 rounded-full bg-sage-dark text-cream font-body text-sm hover:bg-charcoal transition-colors duration-200"
        >
          Allow and continue
          <ArrowRight size={16} />
        </button>
        <button
          type="button"
          onClick={onDecline}
          className="inline-flex items-center min-h-[44px] px-6 rounded-full border border-grey-light bg-white font-body text-sm text-charcoal hover:border-sage-light hover:bg-sage-pale transition-colors duration-200"
        >
          Not now
        </button>
      </div>
    </div>
  );
}
