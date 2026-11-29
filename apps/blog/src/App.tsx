import { useEffect, useRef } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AccentSwitcher, Badge, Card, DockNavigation, Select, ThemeSwitcher, useLocale } from '@ilovecode33/ui';
import { createEditor } from '@ilovecode33/editor-core';
import { LOCALES, LOCALE_NAMES } from './i18n';
import { resolveServices } from './services';
import styles from './app.module.css';

const APP_VERSION = import.meta.env.PUBLIC_APP_VERSION ?? '0.0.0';

const ROUTES = {
  posts: '/',
  services: '/services',
  about: '/about',
} as const;

type RouteId = keyof typeof ROUTES;
const ROUTE_IDS = Object.keys(ROUTES) as RouteId[];

const LINKS: Array<{ id: RouteId; labelKey: string }> = [
  { id: 'posts', labelKey: 'nav.posts' },
  { id: 'services', labelKey: 'nav.services' },
  { id: 'about', labelKey: 'nav.about' },
];

const ARTICLE_HTML = '<h1>Hallo world!</h1>';
const ARTICLE_DATE = new Date('2026-11-21T00:00:00');

function routeIdFromPath(path: string): RouteId {
  return ROUTE_IDS.find((id) => ROUTES[id] === path) ?? 'posts';
}

function SiteNavigation() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { t } = useLocale();
  const activeId = routeIdFromPath(pathname);

  return (
    <div className={styles.bottomBar}>
      <DockNavigation
        className={styles.dock}
        label={t('nav.label')}
        items={LINKS.map((link) => ({
          id: link.id,
          label: t(link.labelKey),
          href: ROUTES[link.id],
        }))}
        activeId={activeId}
        collapsible={false}
        onSelect={(id, event) => {
          event?.preventDefault();
          navigate(ROUTES[id as RouteId]);
        }}
      />
    </div>
  );
}

function Article() {
  const contentRef = useRef<HTMLDivElement>(null);
  const { locale, t } = useLocale();
  const formattedDate = new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(ARTICLE_DATE);

  useEffect(() => {
    const element = contentRef.current;
    if (!element) return;
    const editor = createEditor({
      element,
      readonly: true,
      initialHTML: ARTICLE_HTML,
    });
    if (editor.isReadonly() && editor.getText().trim() !== 'Hallo world!') {
      throw new Error('Article content was not loaded correctly');
    }
    return () => editor.destroy();
  }, []);

  return (
    <article>
      <div className={styles.blogPostMeta}>
        <time dateTime="2026-11-21">{formattedDate}</time>
        <Badge tone="accent">{t('article.readonly')}</Badge>
      </div>
      <div
        ref={contentRef}
        className={styles.blogPostContent}
        aria-label={t('article.contentLabel')}
      />
    </article>
  );
}

function About() {
  const { locale, setLocale, t } = useLocale();
  return (
    <article>
      <div className={styles.blogPostMeta}>
        <Badge tone="accent">{t('about.badge')}</Badge>
      </div>
      <div className={styles.blogPostContent}>
        <h1>{t('about.title')}</h1>
        <p>{t('about.body')}</p>
      </div>
      <div className={styles.aboutCards}>
        <Card className={styles.settingsCard} title={t('preferences.title')}>
          <div className={styles.settingsList}>
            <div className={styles.settingsRow}>
              <span className={styles.settingsLabel}>{t('language.label')}</span>
              <div className={styles.settingsControl}>
                <Select
                  className={styles.settingsSelect}
                  aria-label={t('language.label')}
                  value={locale}
                  onChange={(event) => setLocale(event.target.value)}
                  options={LOCALES.map((value) => ({
                    value,
                    label: LOCALE_NAMES[value],
                  }))}
                />
              </div>
            </div>
            <div className={styles.settingsRow}>
              <span className={styles.settingsLabel}>{t('theme.group')}</span>
              <div className={styles.settingsControl}>
                <ThemeSwitcher
                  labels={{
                    group: t('theme.group'),
                    system: t('theme.system'),
                    light: t('theme.light'),
                    dark: t('theme.dark'),
                  }}
                />
              </div>
            </div>
            <div className={styles.settingsRow}>
              <span className={styles.settingsLabel}>{t('accent.group')}</span>
              <div className={styles.settingsControl}>
                <AccentSwitcher
                  labels={{
                    group: t('accent.group'),
                    warmth: t('accent.warmth'),
                    serenity: t('accent.serenity'),
                    growth: t('accent.growth'),
                    gentle: t('accent.gentle'),
                    vitality: t('accent.vitality'),
                  }}
                />
              </div>
            </div>
          </div>
        </Card>
        <Card className={styles.settingsCard} title={t('about.infoTitle')}>
          <div className={styles.settingsList}>
            <div className={styles.settingsRow}>
              <span className={styles.settingsLabel}>{t('about.version')}</span>
              <span className={styles.version}>{`v${APP_VERSION}`}</span>
            </div>
          </div>
        </Card>
      </div>
    </article>
  );
}

function Services() {
  const { t } = useLocale();
  const navigate = useNavigate();
  const services = resolveServices();

  return (
    <article>
      <div className={styles.blogPostMeta}>
        <Badge tone="accent">{t('services.badge')}</Badge>
      </div>
      <div className={styles.blogPostContent}>
        <h1>{t('services.title')}</h1>
        <p>{t('services.subtitle')}</p>
        <ul className={styles.serviceList}>
          {services.map((s) => {
            const internal = s.url.startsWith('/');
            return (
              <li key={s.id}>
                <a
                  className={styles.serviceCard}
                  href={s.url}
                  {...(internal
                    ? {
                        onClick: (event) => {
                          event.preventDefault();
                          navigate(s.url);
                        },
                      }
                    : { target: '_blank', rel: 'noopener noreferrer' })}
                >
                  <span className={styles.serviceCardTitle}>
                    {t(s.titleKey)}
                    <span aria-hidden="true">→</span>
                  </span>
                  <span className={styles.serviceCardSummary}>{t(s.summaryKey)}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </article>
  );
}

export function App() {
  return (
    <div className={styles.blogApp}>
      <main className={styles.blogMain}>
        <Routes>
          <Route path="/" element={<Article />} />
          <Route path="/services" element={<Services />} />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<Article />} />
        </Routes>
      </main>
      <footer className={styles.blogFooter}>
        <p>© 2026 ilovecode33</p>
      </footer>
      <SiteNavigation />
    </div>
  );
}