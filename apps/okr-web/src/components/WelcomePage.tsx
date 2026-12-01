import { useState } from "react";
import { Button } from "@ilovecode33/ui";
import { useOkrI18n } from "../i18n";
import { DocumentPage } from "./DocumentPage";
import styles from "./WelcomePage.module.css";

export interface WelcomePageProps {
  /** Called once the user has read the policy and given explicit consent. */
  onAccept: () => void | Promise<void>;
}

/** First-run screen: introduce the app, show the privacy policy, require consent. */
export function WelcomePage({ onAccept }: WelcomePageProps) {
  const { t } = useOkrI18n();
  const [accepted, setAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleAccept() {
    if (!accepted || submitting) return;
    setSubmitting(true);
    try {
      await onAccept();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className={styles.root} aria-labelledby="welcome-title">
      <header className={styles.header}>
        <p className={styles.eyebrow}>{t("welcome.eyebrow")}</p>
        <h1 id="welcome-title" className={styles.title}>
          {t("welcome.title")}
        </h1>
        <p className={styles.subtitle}>{t("welcome.subtitle")}</p>
      </header>

      <ul className={styles.features} aria-label={t("welcome.featuresAria")}>
        <li className={styles.feature}>{t("welcome.featureLocal")}</li>
        <li className={styles.feature}>{t("welcome.featureSync")}</li>
        <li className={styles.feature}>{t("welcome.featureOpenSource")}</li>
      </ul>

      <section className={styles.policy} aria-label={t("welcome.policyAria")}>
        <DocumentPage kind="privacy" label={t("privacy.title")} />
      </section>

      <form
        className={styles.footer}
        onSubmit={(event) => {
          event.preventDefault();
          void handleAccept();
        }}
      >
        <label className={styles.consent}>
          <input
            type="checkbox"
            className={styles.checkbox}
            checked={accepted}
            onChange={(event) => setAccepted(event.target.checked)}
          />
          <span>{t("welcome.consent")}</span>
        </label>
        <Button type="submit" variant="primary" disabled={!accepted || submitting}>
          {t("welcome.getStarted")}
        </Button>
        <p className={styles.hint}>{t("welcome.noAccount")}</p>
      </form>
    </main>
  );
}
