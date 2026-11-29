import { useOkrI18n } from '../i18n';
import { ReadonlyDocument } from './ReadonlyDocument';

/** Shows the localized open-source thanks text as a readonly document. */
export function OpenSourceThanks() {
  const { t } = useOkrI18n();
  return (
    <ReadonlyDocument text={t('openSource.content')} label={t('openSource.title')} />
  );
}
