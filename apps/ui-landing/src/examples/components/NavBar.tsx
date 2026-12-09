import { Button, NavBar } from "@ilovecode33/ui";

export function NavBarExample() {
  return (
    <NavBar
      title="Summer trip"
      subtitle="24 photos"
      backLabel="Albums"
      onBack={() => {}}
      actions={
        <Button variant="secondary" size="compact">
          Share
        </Button>
      }
    />
  );
}
