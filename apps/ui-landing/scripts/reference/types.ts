export type PropDoc = {
  name: string;
  type: string;
  optional: boolean;
  description: string;
};

export type ParameterDoc = PropDoc & { options: PropDoc[] };

export type ReferenceDoc = {
  name: string;
  kind: "component" | "hook";
  description: string;
  returnType: string;
  parameters: ParameterDoc[];
  props: PropDoc[];
  nativeElement?: "button" | "input" | "textarea" | "html";
  example: string;
};
