import { useOkrI18n } from '../i18n';
import { ReadonlyDocument } from './ReadonlyDocument';

/** Shows the localized privacy policy as a readonly document. */
export function PrivacyPolicy() {
  const { t } = useOkrI18n();
  return <ReadonlyDocument text={t('privacy.content')} label={t('privacy.title')} />;
}
