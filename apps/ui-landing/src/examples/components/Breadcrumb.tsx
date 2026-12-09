import { Breadcrumb } from "@ilovecode33/ui";

export function BreadcrumbExample() {
  return (
    <Breadcrumb
      label="Page path"
      items={[
        { id: "gallery", label: "Gallery", href: "/" },
        { id: "roadmap", label: "Roadmap", href: "/roadmap" },
        { id: "current", label: "UIFoundation" },
      ]}
    />
  );
}
