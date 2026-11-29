import { useOkrI18n } from '../i18n';
import styles from './HelpPage.module.css';

const SECTIONS = [
  'what',
  'start',
  'track',
  'sync',
  'privacy',
  'troubleshoot',
  'contact',
] as const;

/** In-app help: how My OKRs works, plus troubleshooting and where to get support. */
export function HelpPage() {
  const { t } = useOkrI18n();
  return (
    <section className={styles.root} aria-labelledby="help-title">
      <header className={styles.header}>
        <h2 id="help-title" className={styles.title}>
          {t('help.title')}
        </h2>
        <p className={styles.subtitle}>{t('help.subtitle')}</p>
      </header>

      <ol className={styles.sections}>
        {SECTIONS.map((section) => (
          <li key={section} className={styles.section}>
            <h3 className={styles.sectionTitle}>{t(`help.section.${section}.title`)}</h3>
            <p className={styles.sectionBody}>{t(`help.section.${section}.body`)}</p>
          </li>
        ))}
      </ol>

      <p className={styles.source}>
        {t('help.source')}{' '}
        <a
          className={styles.link}
          href="https://github.com/ilovecode33/nice-details"
          target="_blank"
          rel="noreferrer noopener"
        >
          {t('help.viewSource')}
        </a>
      </p>
    </section>
  );
}
