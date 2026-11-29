import { useEffect, useRef } from 'react';
import type { EditorController } from '@ilovecode33/editor-core';
import styles from './ReadonlyDocument.module.css';

export interface ReadonlyDocumentProps {
  /** Localized HTML text authored in the i18n dictionaries. */
  text: string;
  /** Accessible name for the rendered document. */
  label: string;
}

/** Mounts a readonly Lexical editor so document pages stay non-editable. */
export function ReadonlyDocument({ text, label }: ReadonlyDocumentProps) {
  const elementRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;
    let disposed = false;
    let editor: EditorController | undefined;

    void import('@ilovecode33/editor-core').then(({ createEditor }) => {
      if (disposed) return;
      element.innerHTML = '';
      editor = createEditor({ element, readonly: true, initialHTML: text });
    });

    return () => {
      disposed = true;
      editor?.destroy();
    };
  }, [text]);

  return (
    <div ref={elementRef} className={styles.root} aria-label={label} aria-readonly="true" />
  );
}
