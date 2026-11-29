import { useOkrI18n } from '../i18n';
import styles from './OpenSourceThanks.module.css';

interface OssPackage {
  id: string;
  name: string;
  license: string;
  url: string;
}

/** Third-party open-source packages shipped at runtime. Licenses match upstream. */
const PACKAGES: readonly OssPackage[] = [
  { id: 'react', name: 'React', license: 'MIT', url: 'https://github.com/facebook/react' },
  { id: 'reactDom', name: 'React DOM', license: 'MIT', url: 'https://github.com/facebook/react' },
  { id: 'zod', name: 'Zod', license: 'MIT', url: 'https://github.com/colinhacks/zod' },
  {
    id: 'lucideReact',
    name: 'Lucide React',
    license: 'ISC',
    url: 'https://github.com/lucide-icons/lucide',
  },
  { id: 'qrcode', name: 'qrcode', license: 'MIT', url: 'https://github.com/soldair/node-qrcode' },
  { id: 'jsqr', name: 'jsQR', license: 'Apache-2.0', url: 'https://github.com/cozmo/jsQR' },
];

/** Thanks to open-source software; lists runtime packages, licenses, and first-party note. */
export function OpenSourceThanks() {
  const { t } = useOkrI18n();
  return (
    <section className={styles.root} aria-labelledby="open-source-title">
      <header className={styles.header}>
        <h2 id="open-source-title" className={styles.title}>
          {t('openSource.title')}
        </h2>
        <p className={styles.subtitle}>{t('openSource.subtitle')}</p>
      </header>

      <ul className={styles.list}>
        {PACKAGES.map((pkg) => (
          <li key={pkg.id} className={styles.item}>
            <div className={styles.itemHead}>
              <a
                className={styles.name}
                href={pkg.url}
                target="_blank"
                rel="noreferrer noopener"
              >
                {pkg.name}
              </a>
              <span className={styles.license}>{pkg.license}</span>
            </div>
            <p className={styles.purpose}>{t(`openSource.pkg.${pkg.id}.purpose`)}</p>
          </li>
        ))}
      </ul>

      <div className={styles.note}>
        <h3 className={styles.noteTitle}>{t('openSource.firstPartyTitle')}</h3>
        <p className={styles.purpose}>{t('openSource.firstParty')}</p>
      </div>

      <div className={styles.note}>
        <h3 className={styles.noteTitle}>{t('openSource.buildTitle')}</h3>
        <p className={styles.purpose}>{t('openSource.build')}</p>
      </div>

      <p className={styles.source}>
        {t('openSource.sourceCode')}{' '}
        <a
          className={styles.link}
          href="https://github.com/ilovecode33/nice-details"
          target="_blank"
          rel="noreferrer noopener"
        >
          {t('openSource.viewSource')}
        </a>
      </p>
    </section>
  );
}
