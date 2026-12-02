import hljs from "highlight.js/lib/core";
import typescript from "highlight.js/lib/languages/typescript";
import xml from "highlight.js/lib/languages/xml";
import styles from "../ComponentReference.module.css";

hljs.registerLanguage("typescript", typescript);
hljs.registerLanguage("xml", xml);

export function UsageCode({ source }: { source: string }) {
  const highlighted = hljs.highlight(source, { language: "tsx", ignoreIllegals: true }).value;
  return (
    <pre className={styles["reference__code"]}>
      <code className="hljs" dangerouslySetInnerHTML={{ __html: highlighted }} />
    </pre>
  );
}
