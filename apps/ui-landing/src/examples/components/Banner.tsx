import { Banner } from "@ilovecode33/ui";

export function BannerExample() {
  return (
    <Banner
      tone="info"
      message="Offline mode active. Changes will sync when reconnected."
      actionLabel="Retry"
      onAction={() => {}}
    />
  );
}
