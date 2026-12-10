import { Check } from "lucide-react";
import styles from "./WizardStepper.module.css";

function formatStepProgress(template: string, current: number, total: number): string {
  return template.replace("{current}", String(current)).replace("{total}", String(total));
}

/** Numbered step indicator for a multi-step sheet; purely presentational. */
export function WizardStepper({
  activeStep,
  stepLabels,
  stepsLabel,
  stepOfTemplate,
  onSelectStep,
}: {
  activeStep: number;
  stepLabels: readonly string[];
  stepsLabel: string;
  stepOfTemplate: string;
  onSelectStep: (stepIndex: number) => void;
}) {
  return (
    <div className={styles.stepper}>
      <p className={styles.stepCounter}>
        {formatStepProgress(stepOfTemplate, activeStep + 1, stepLabels.length)}
      </p>
      <ol className={styles.stepList} aria-label={stepsLabel}>
        {stepLabels.map((stepName, index) => {
          const isCurrent = index === activeStep;
          const isCompleted = index < activeStep;
          return (
            <li key={stepName} className={styles.stepItem}>
              <button
                type="button"
                className={[
                  styles.stepButton,
                  isCurrent ? styles.stepButtonCurrent : "",
                  isCompleted ? styles.stepButtonCompleted : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                aria-current={isCurrent ? "step" : undefined}
                aria-label={stepName}
                onClick={() => onSelectStep(index)}
              >
                <span className={styles.stepCircle} aria-hidden="true">
                  {isCompleted ? <Check /> : index + 1}
                </span>
              </button>
              {index < stepLabels.length - 1 && (
                <span
                  aria-hidden="true"
                  className={
                    isCompleted
                      ? `${styles.stepConnector} ${styles.stepConnectorCompleted}`
                      : styles.stepConnector
                  }
                />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
