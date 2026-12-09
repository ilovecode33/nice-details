import { Skeleton, Stack } from "@ilovecode33/ui";

export function SkeletonExample() {
  return (
    <Stack gap="sm">
      <Skeleton width="60%" height="1.25rem" />
      <Skeleton width="100%" height="3rem" />
    </Stack>
  );
}
