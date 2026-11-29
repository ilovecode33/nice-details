import { useOkrI18n } from '../i18n';
import styles from './PrivacyPolicy.module.css';

const SECTIONS = [
  'local',
  'sync',
  'noTracking',
  'network',
  'thirdParty',
  'control',
  'changes',
  'contact',
] as const;

/** Renders the user privacy policy; localized via app-level i18n. */
export function PrivacyPolicy() {
  const { t } = useOkrI18n();
  return (
    <article className={styles.root} aria-labelledby="privacy-policy-title">
      <h2 id="privacy-policy-title" className={styles.title}>
        {t('privacy.title')}
      </h2>
      <p className={styles.intro}>{t('privacy.intro')}</p>
      <ol className={styles.sections}>
        {SECTIONS.map((section) => (
          <li key={section} className={styles.section}>
            <h3 className={styles.sectionTitle}>{t(`privacy.section.${section}.title`)}</h3>
            <p className={styles.sectionBody}>{t(`privacy.section.${section}.body`)}</p>
          </li>
        ))}
      </ol>
    </article>
  );
}
