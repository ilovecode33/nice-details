import { useNavigate } from "react-router-dom";
import { Badge, useLocale } from "@ilovecode33/ui";
import { resolveServices } from "../services";
import styles from "./ServicesView.module.css";

/** Directory of shipped apps and tools hosted across the workspace. */
export function ServicesView() {
  const { t } = useLocale();
  const navigate = useNavigate();
  const services = resolveServices();

  return (
    <article>
      <div className={styles.blogPostMeta}>
        <Badge tone="accent">{t("services.badge")}</Badge>
      </div>
      <div className={styles.blogPostContent}>
        <h1>{t("services.title")}</h1>
        <p>{t("services.subtitle")}</p>
        <ul className={styles.serviceList}>
          {services.map((service) => {
            const internal = service.url.startsWith("/");
            return (
              <li key={service.id}>
                <a
                  className={styles.serviceCard}
                  href={service.url}
                  {...(internal
                    ? {
                        onClick: (event) => {
                          event.preventDefault();
                          navigate(service.url);
                        },
                      }
                    : { target: "_blank", rel: "noopener noreferrer" })}
                >
                  <span className={styles.serviceCardTitle}>
                    {t(service.titleKey)}
                    <span aria-hidden="true">→</span>
                  </span>
                  <span className={styles.serviceCardSummary}>{t(service.summaryKey)}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </article>
  );
}
