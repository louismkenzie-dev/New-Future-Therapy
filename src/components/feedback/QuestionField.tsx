import { fieldClass } from "@/components/testers/formStyles";
import { moduleOptions, type FeedbackQuestion } from "@/lib/feedback/questions";

const questionClass = "block font-body text-base text-charcoal leading-relaxed mb-3";
const pillClass =
  "inline-flex items-center justify-center min-w-[48px] min-h-[48px] px-5 rounded-full border border-grey-light bg-white font-body text-sm text-charcoal transition-colors duration-200 peer-checked:bg-sage-dark peer-checked:border-sage-dark peer-checked:text-cream peer-focus-visible:ring-2 peer-focus-visible:ring-sage peer-focus-visible:ring-offset-2 hover:border-sage-light";

function Pills({ question, options, value }: { question: FeedbackQuestion; options: string[]; value?: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <label key={option} className="cursor-pointer">
          <input
            type="radio"
            name={question.id}
            value={option}
            required={question.required}
            defaultChecked={value === option}
            className="peer sr-only"
          />
          <span className={pillClass}>{option}</span>
        </label>
      ))}
    </div>
  );
}

/* One feedback question, drawn from the shared list. Questions are written
   in sentence case at reading size rather than as small tracked labels,
   because most are full sentences. */
export default function QuestionField({
  question,
  value,
  moduleNames = [],
}: {
  question: FeedbackQuestion;
  value?: string;
  moduleNames?: string[];
}) {
  const id = `feedback-${question.id}`;
  const label = (
    <>
      {question.label}
      {question.required && <span className="text-sage-dark"> *</span>}
    </>
  );

  if (question.type === "scale" || (question.type === "choice" && question.layout !== "list")) {
    return (
      <fieldset>
        <legend className={questionClass}>{label}</legend>
        <Pills
          question={question}
          options={question.type === "scale" ? ["1", "2", "3", "4", "5"] : question.options}
          value={value}
        />
        {question.type === "scale" && (
          <p className="font-body text-sm text-muted mt-2">
            1 = {question.low}, 5 = {question.high}
          </p>
        )}
      </fieldset>
    );
  }

  return (
    <div>
      <label htmlFor={id} className={questionClass}>{label}</label>
      {question.hint && <p className="font-body text-sm text-muted mb-2">{question.hint}</p>}
      {question.type === "text" ? (
        <textarea
          id={id}
          name={question.id}
          rows={question.short ? 2 : 4}
          maxLength={5000}
          required={question.required}
          defaultValue={value}
          className={`${fieldClass} resize-y`}
        />
      ) : (
        <select id={id} name={question.id} required={question.required} defaultValue={value ?? ""} className={fieldClass}>
          <option value="">Please select…</option>
          {(question.type === "module" ? moduleOptions(question, moduleNames) : question.options).map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
      )}
    </div>
  );
}
