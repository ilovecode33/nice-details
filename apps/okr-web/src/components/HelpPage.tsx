import { useOkrI18n } from '../i18n';
import { ReadonlyDocument } from './ReadonlyDocument';

/** Shows the localized help text as a readonly document. */
export function HelpPage() {
  const { t } = useOkrI18n();
  return <ReadonlyDocument text={t('help.content')} label={t('help.title')} />;
}
