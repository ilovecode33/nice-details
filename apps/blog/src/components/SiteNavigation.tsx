import { useLocation, useNavigate } from "react-router-dom";
import { DockNavigation, useLocale } from "@ilovecode33/ui";
import { LINKS, ROUTES, routeIdFromPath, type RouteId } from "../routes";
import styles from "./SiteNavigation.module.css";

/** Fixed bottom navigation bar linking the Posts, Services, and About views. */
export function SiteNavigation() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { t } = useLocale();
  const activeId = routeIdFromPath(pathname);

  return (
    <div className={styles.bottomBar}>
      <DockNavigation
        className={styles.dock}
        label={t("nav.label")}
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
