import { ActivityIndicator, Button } from '@ilovecode33/ui';
import { useDocument } from '../useDocument';
import type { DocumentKind } from '../documents';
import { useOkrI18n } from '../i18n';
import { ReadonlyDocument } from './ReadonlyDocument';
import styles from './DocumentPage.module.css';

/**
 * One localized long-form document (privacy, help, or open source). The text is
 * a separate lazy chunk per locale, so it never ships with the app copy; it
 * shows a retry when the chunk cannot be loaded, e.g. offline before the first
 * visit warmed it.
 */
export function DocumentPage({
  kind,
  label,
}: {
  kind: DocumentKind;
  label: string;
}) {
  const { t } = useOkrI18n();
  const document = useDocument(kind);

  if (document.failed) {
    return (
      <div className={styles.status}>
        <p className={styles.error} role="alert">
          {t('documents.error')}
        </p>
        <Button variant="secondary" onClick={document.reload}>
          {t('documents.retry')}
        </Button>
      </div>
    );
  }

  if (!document.text) {
    return (
      <div className={styles.status}>
        <ActivityIndicator label={t('documents.loading')} />
      </div>
    );
  }

  return <ReadonlyDocument text={document.text} label={label} />;
}
