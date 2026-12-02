import type { LibraryReferenceEntry } from "../generated-library-reference";
import type { TranslationKey } from "../i18n";
import styles from "../ComponentReference.module.css";

type Translate = (key: TranslationKey) => string;
type ReferenceProp = LibraryReferenceEntry["props"][number];

export function PropRows({ props, t }: { props: readonly ReferenceProp[]; t: Translate }) {
  return (
    <dl className={styles["reference__props"]}>
      {props.map((prop) => (
        <div className={styles["reference__prop"]} key={prop.name}>
          <dt>
            <code>{prop.name}</code>
            <span className={styles["reference__prop-state"]}>
              {prop.optional ? t("reference.optional") : t("reference.required")}
            </span>
          </dt>
          <dd>
            <code className={styles["reference__type"]}>{prop.type}</code>
            {prop.description && <p>{prop.description}</p>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
