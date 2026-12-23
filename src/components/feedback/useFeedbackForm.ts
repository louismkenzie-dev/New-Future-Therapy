"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import type { FeedbackFormState } from "@/app/actions/feedback";

type Action = (prev: FeedbackFormState, formData: FormData) => Promise<FeedbackFormState>;

/* Sends a form without React's automatic reset. A form's `action` clears
   every field once it has run, even when the server says something needs
   fixing, and nobody should lose ten minutes of writing to that. */
export function useFeedbackForm(action: Action) {
  const [state, send, pending] = useActionState<FeedbackFormState, FormData>(
    async (prev, formData) => {
      try {
        return await action(prev, formData);
      } catch {
        return {
          status: "error",
          message: "We could not reach the website. Your answers are still here, so please check your connection and try again.",
        };
      }
    },
    { status: "idle" }
  );
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => send(formData));
  };
  return { state, pending, onSubmit };
}
