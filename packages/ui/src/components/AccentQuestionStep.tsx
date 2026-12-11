import { ArrowLeft, ChevronRight, Sparkles } from "lucide-react";
import { Button } from "./Button";
import styles from "./PersonalizedAccentSheet.module.css";

export interface AccentQuestionOption {
  value: string;
  label: string;
  selected: boolean;
  onSelect: () => void;
}

export interface AccentQuestionStepProps {
  legend: string;
  options: readonly AccentQuestionOption[];
  hint?: string;
  isFirstQuestion: boolean;
  isLastQuestion: boolean;
  cancelLabel: string;
  previousLabel: string;
  nextLabel: string;
  generateLabel: string;
  onClose: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onGenerate: () => void;
}

/** One mood question: radiogroup of choices plus Back/Next/Generate actions. */
export function AccentQuestionStep({
  legend,
  options,
  hint,
  isFirstQuestion,
  isLastQuestion,
  cancelLabel,
  previousLabel,
  nextLabel,
  generateLabel,
  onClose,
  onPrevious,
  onNext,
  onGenerate,
}: AccentQuestionStepProps) {
  return (
    <div className={styles.stepPanel}>
      {hint && <p className={styles.hint}>{hint}</p>}
      <fieldset className={styles.question}>
        <legend className={styles.questionLegend}>{legend}</legend>
        <div className={styles.choiceGrid} role="radiogroup" aria-label={legend}>
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={option.selected}
              className={
                option.selected ? `${styles.choice} ${styles.choiceSelected}` : styles.choice
              }
              onClick={option.onSelect}
            >
              {option.label}
            </button>
          ))}
        </div>
      </fieldset>
      <div className={styles.actions}>
        {isFirstQuestion ? (
          <Button variant="secondary" onClick={onClose}>
            {cancelLabel}
          </Button>
        ) : (
          <Button variant="secondary" icon={<ArrowLeft />} onClick={onPrevious}>
            {previousLabel}
          </Button>
        )}
        {isLastQuestion ? (
          <Button variant="primary" icon={<Sparkles />} onClick={onGenerate}>
            {generateLabel}
          </Button>
        ) : (
          <Button variant="primary" icon={<ChevronRight />} onClick={onNext}>
            {nextLabel}
          </Button>
        )}
      </div>
    </div>
  );
}
