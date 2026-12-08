import { Button, Card } from "@ilovecode33/ui";

export function CardExample() {
  return (
    <Card
      title="Weekly summary"
      subtitle="Updated 5 minutes ago"
      actions={<Button variant="secondary">Open</Button>}
    >
      <p>Three milestones are on track for Friday.</p>
    </Card>
  );
}
