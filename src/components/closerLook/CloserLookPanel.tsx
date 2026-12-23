"use client";

import { useRef, useState } from "react";
import { ArrowRight, Lightbulb, SendHorizontal } from "lucide-react";
import AiConsent from "@/components/closerLook/AiConsent";
import CrisisScreen from "@/components/reflections/CrisisScreen";

/* Take a Closer Look: ask about the ideas in a lesson and get a clearer
   explanation, with suggested questions to go deeper. Answers come from
   /api/closer-look (Claude in the cloud, every question screened first).
   We save nothing: the conversation lives on this page only.

   Before anything is sent, the member is asked once for permission to use
   an outside AI service, as in the app. The choice is kept in this browser
   for this member only (partners may share a laptop), and is taken back
   with "Stop using AI here". */

const consentKey = (memberId: string) => `nft.closer-look-ai.v1.${memberId}`;

function readConsent(memberId: string): boolean {
  try {
    return localStorage.getItem(consentKey(memberId)) !== null;
  } catch {
    return false;
  }
}

function writeConsent(memberId: string, allowed: boolean) {
  try {
    if (allowed) localStorage.setItem(consentKey(memberId), new Date().toISOString());
    else localStorage.removeItem(consentKey(memberId));
  } catch {
    // Storage is blocked: the choice lasts until the page is left.
  }
}

interface Turn {
  role: "user" | "assistant";
  content: string;
}

type Reply =
  | { kind: "answer"; answer: string; followUps: string[] }
  | { kind: "crisis" | "safety_unavailable" | "unavailable" | "rate_limited" | "not_found" | "error" | "unentitled" };

export default function CloserLookPanel({
  memberId,
  courseId,
  lessonId,
  sceneId,
  starters,
  onDecline,
}: {
  memberId: string;
  courseId: string;
  lessonId: string;
  sceneId?: string;
  starters: string[];
  onDecline: () => void;
}) {
  // Read straight away: the dock only mounts this in the browser, on opening.
  const [allowed, setAllowed] = useState(() => readConsent(memberId));
  const [turns, setTurns] = useState<Turn[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>(starters);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [crisis, setCrisis] = useState(false);
  const [unchecked, setUnchecked] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const scrollDown = () => requestAnimationFrame(() => endRef.current?.scrollIntoView({ block: "end" }));

  function allow() {
    writeConsent(memberId, true);
    setAllowed(true);
  }

  function withdraw() {
    writeConsent(memberId, false);
    setAllowed(false);
    setTurns([]);
    setSuggestions(starters);
    setInput("");
    setNotice(null);
  }

  async function ask(text: string) {
    const question = text.trim();
    if (!question || busy) return;
    setBusy(true);
    setNotice(null);
    setInput("");
    setSuggestions([]);
    const history = turns;
    setTurns([...history, { role: "user", content: question }]);
    scrollDown();
    try {
      const response = await fetch("/api/closer-look", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId, lessonId, sceneId, question, history, aiConsent: true }),
      });
      const reply = (await response.json().catch(() => ({ kind: "error" }))) as Reply;
      if (reply.kind === "answer") {
        setTurns((t) => [...t, { role: "assistant", content: reply.answer }]);
        setSuggestions(reply.followUps);
        return;
      }
      // Anything else: the question was not answered, so take it back out.
      setTurns(history);
      if (reply.kind === "crisis") setCrisis(true);
      else if (reply.kind === "safety_unavailable") setUnchecked(question);
      else {
        setInput(question);
        setNotice(
          reply.kind === "rate_limited"
            ? "You have asked a lot in a short time. Please take a pause and come back a little later."
            : reply.kind === "unavailable"
              ? "Take a closer look is not switched on yet. Your course works as normal in the meantime."
              : "Something went wrong just now. Please try again in a moment."
        );
      }
    } catch {
      setTurns(history);
      setInput(question);
      setNotice("Something went wrong just now. Please try again in a moment.");
    } finally {
      setBusy(false);
      scrollDown();
    }
  }

  if (!allowed) return <AiConsent onAllow={allow} onDecline={onDecline} />;
  if (unchecked !== null) {
    return (
      <CrisisScreen
        variant="unchecked"
        onClose={() => {
          setInput(unchecked);
          setUnchecked(null);
        }}
      />
    );
  }
  if (crisis) return <CrisisScreen onClose={() => setCrisis(false)} />;

  return (
    <div className="space-y-4">
      <div className="bg-sage-pale border border-sage-light/50 rounded-xl px-4 py-3 flex items-start gap-2.5">
        <Lightbulb size={15} className="text-sage-dark shrink-0 mt-0.5" />
        <p className="font-body text-xs text-sage-dark leading-relaxed">
          An AI-supported guide that explains the ideas in this lesson in more depth. It is not counselling or
          therapy. We do not save what you ask, and Anthropic, which runs the AI, normally deletes it within 30
          days. To reflect on your own feelings, write in Our journey.
        </p>
      </div>
      <button
        type="button"
        onClick={withdraw}
        disabled={busy}
        className="inline-flex items-center min-h-[44px] font-body text-sm text-sage-dark underline underline-offset-4 hover:text-charcoal transition-colors duration-200 disabled:opacity-50"
      >
        Stop using AI here
      </button>

      <div className="space-y-4" aria-live="polite">
        {turns.map((t, i) =>
          t.role === "user" ? (
            <div key={i} className="flex justify-end">
              <p className="max-w-[85%] font-body text-sm leading-relaxed whitespace-pre-wrap rounded-2xl px-4 py-3 bg-sage-dark text-cream">
                {t.content}
              </p>
            </div>
          ) : (
            <div
              key={i}
              className="bg-white border border-grey-light rounded-2xl px-5 py-4 font-body text-[15px] text-charcoal leading-relaxed whitespace-pre-wrap"
            >
              {t.content}
            </div>
          )
        )}
        {busy && (
          <div className="inline-flex gap-1 items-center px-4 py-3" aria-label="Thinking">
            <span className="w-1.5 h-1.5 rounded-full bg-sage animate-pulse" />
            <span className="w-1.5 h-1.5 rounded-full bg-sage animate-pulse [animation-delay:150ms]" />
            <span className="w-1.5 h-1.5 rounded-full bg-sage animate-pulse [animation-delay:300ms]" />
          </div>
        )}
      </div>

      {suggestions.length > 0 && !busy && (
        <div>
          <p className="font-body text-xs text-sage-dark uppercase tracking-[0.2em] mb-2">
            {turns.length ? "Go deeper" : "You could ask"}
          </p>
          <ul className="grid gap-2">
            {suggestions.map((s) => (
              <li key={s}>
                <button
                  type="button"
                  onClick={() => void ask(s)}
                  className="w-full flex items-center gap-3 text-left min-h-[44px] px-4 py-2.5 rounded-xl border border-grey-light bg-white font-body text-sm text-charcoal hover:border-sage-light hover:bg-sage-pale transition-colors duration-200"
                >
                  <span className="flex-1">{s}</span>
                  <ArrowRight size={15} className="text-sage-dark shrink-0" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {notice && <p className="font-body text-sm text-muted">{notice}</p>}

      <form
        className="flex items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void ask(input);
        }}
      >
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void ask(input);
            }
          }}
          rows={2}
          maxLength={2000}
          placeholder="Ask about anything in this lesson…"
          className="flex-1 font-body text-sm text-charcoal bg-white border border-grey-light rounded-lg px-4 py-3 focus:outline-none focus:border-sage resize-none placeholder:text-muted/70"
          aria-label="Your question"
        />
        <button
          type="submit"
          disabled={busy || input.trim() === ""}
          className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-sage-dark text-cream hover:bg-charcoal transition-colors duration-200 disabled:opacity-40 shrink-0"
          aria-label="Ask"
        >
          <SendHorizontal size={17} />
        </button>
      </form>
      <div ref={endRef} />
    </div>
  );
}
