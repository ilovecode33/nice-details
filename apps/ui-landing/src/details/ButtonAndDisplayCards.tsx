import { useState } from "react";
import { Badge, Button, Card, Divider, EmptyState, Stat, StatusStat } from "@ilovecode33/ui";
import { Plus, Search } from "lucide-react";
import { group } from "../component-groups";
import type { Translate } from "./shared";

export function ButtonAndDisplayCards({ t }: { t: Translate }) {
  const [buttonAction, setButtonAction] = useState("");
  const action = (label: string) => setButtonAction(`${t("demo.clicked")}: ${label}`);

  return (
    <>
      <Card
        id="group-button"
        title={t(group("button").title)}
        subtitle={t(group("button").subtitle)}
      >
        <div data-ui="stack stack--md">
          <span id="component-button" className="component-anchor" aria-hidden="true" />
          <div data-ui="row">
            <Button variant="primary" onClick={() => action(t("demo.primary"))}>
              {t("demo.primary")}
            </Button>
            <Button variant="secondary" onClick={() => action(t("demo.secondary"))}>
              {t("demo.secondary")}
            </Button>
            <Button variant="destructive" onClick={() => action(t("demo.destructive"))}>
              {t("demo.destructive")}
            </Button>
            <Button variant="plain" onClick={() => action(t("demo.plain"))}>
              {t("demo.plain")}
            </Button>
          </div>
          <Divider />
          <div data-ui="row">
            <Button icon={<Plus />} onClick={() => action(t("demo.withIcon"))}>
              {t("demo.withIcon")}
            </Button>
            <Button size="compact" onClick={() => action(t("demo.compact"))}>
              {t("demo.compact")}
            </Button>
            <Button disabled>{t("demo.disabled")}</Button>
          </div>
          <Button variant="primary" block onClick={() => action(t("demo.block"))}>
            {t("demo.block")}
          </Button>
          {buttonAction && <p data-ui="muted">{buttonAction}</p>}
        </div>
      </Card>

      <Card
        id="group-layout"
        title={t(group("layout").title)}
        subtitle={t(group("layout").subtitle)}
      >
        <div data-ui="stack stack--md">
          <span id="component-card" className="component-anchor" aria-hidden="true" />
          <span id="component-stack-row" className="component-anchor" aria-hidden="true" />
          <div data-ui="stack stack--sm">
            <span data-ui="muted">{t("demo.layout.subtitle")}</span>
            <div data-ui="row">
              <Badge>{t("demo.secondary")}</Badge>
              <Badge tone="accent">{t("demo.primary")}</Badge>
            </div>
          </div>
          <span id="component-divider" className="component-anchor" aria-hidden="true" />
          <Divider />
        </div>
      </Card>

      <Card
        id="group-display"
        title={t(group("display").title)}
        subtitle={t(group("display").subtitle)}
      >
        <div data-ui="stack stack--md">
          <span id="component-stat" className="component-anchor" aria-hidden="true" />
          <span id="component-statusstat" className="component-anchor" aria-hidden="true" />
          <div data-ui="stat-grid">
            <Stat label={t("upload.albums")} value={12} tone="accent" />
            <StatusStat label={t("upload.success")} value={24} status="success" />
            <StatusStat label={t("upload.failed")} value={2} status="danger" />
          </div>
          <span id="component-badge" className="component-anchor" aria-hidden="true" />
          <div data-ui="row">
            <Badge>{t("settings.all")}</Badge>
            <Badge tone="success">{t("upload.success")}</Badge>
            <Badge tone="danger">{t("upload.failed")}</Badge>
          </div>
          <span id="component-emptystate" className="component-anchor" aria-hidden="true" />
          <EmptyState
            icon={<Search />}
            title={t("search.emptyTitle")}
            detail={t("search.emptyDetail")}
          />
        </div>
      </Card>
    </>
  );
}
