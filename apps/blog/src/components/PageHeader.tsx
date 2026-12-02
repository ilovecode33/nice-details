import { Badge } from "@ilovecode33/ui";
import styles from "./PageHeader.module.css";

/** Standard section header shared across primary blog routes. */
export function PageHeader({
  badge,
  title,
  subtitle,
}: {
  badge: string;
  title: string;
  subtitle: string;
}) {
  return (
    <>
      <div className={styles.meta}>
        <Badge tone="accent">{badge}</Badge>
      </div>
      <div className={styles.intro}>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
    </>
  );
}
