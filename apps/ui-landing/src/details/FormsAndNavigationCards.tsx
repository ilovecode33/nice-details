import { useState } from "react";
import {
  Badge,
  Breadcrumb,
  Button,
  Calendar,
  Card,
  DatePicker,
  DateRangePicker,
  Disclosure,
  FormField,
  List,
  NavBar,
  NumberField,
  SearchBar,
  TabBar,
  TextArea,
  TextInput,
} from "@ilovecode33/ui";
import type { DateRange, ListItem } from "@ilovecode33/ui-types";
import { CircleDot, Clock, LayoutGrid } from "lucide-react";
import { group } from "../component-groups";
import { LinkExample } from "../examples/components/Link";
import { TONES, type AlbumId, type LibraryTab, type Translate } from "./shared";

export function FormsAndNavigationCards({ t }: { t: Translate }) {
  const [draftName, setDraftName] = useState("");
  const [draftError, setDraftError] = useState("");
  const [searchText, setSearchText] = useState("");
  const [notes, setNotes] = useState("");
  const [startDate, setStartDate] = useState("2026-11-21");
  const [scheduleRange, setScheduleRange] = useState<DateRange>({
    start: "2026-11-21",
    end: "2026-12-20",
  });
  const [budget, setBudget] = useState("12");
  const [calendarDate, setCalendarDate] = useState("2026-11-21");
  const [libraryTab, setLibraryTab] = useState<LibraryTab>("albums");
  const [selectedAlbumId, setSelectedAlbumId] = useState<AlbumId | undefined>(undefined);
  const [expandedAlbumIds, setExpandedAlbumIds] = useState<AlbumId[]>([]);

  const albums: Array<ListItem<AlbumId>> = [
    {
      id: "travel",
      title: t("library.albumTravel"),
      subtitle: `24 ${t("library.photos")}`,
      leading: (
        <span data-ui="thumb" style={{ background: TONES[0].color }}>
          ✈
        </span>
      ),
      trailing: <Badge tone="accent">24</Badge>,
      expandedContent: t("library.detailsBody"),
    },
    {
      id: "family",
      title: t("library.albumFamily"),
      subtitle: `12 ${t("library.photos")}`,
      leading: (
        <span data-ui="thumb" style={{ background: TONES[2].color }}>
          ♡
        </span>
      ),
      trailing: <Badge tone="success">12</Badge>,
      expandedContent: t("library.detailsBody"),
    },
    {
      id: "street",
      title: t("library.albumStreet"),
      subtitle: `8 ${t("library.photos")}`,
      leading: (
        <span data-ui="thumb" style={{ background: TONES[1].color }}>
          ◫
        </span>
      ),
      trailing: <Badge>8</Badge>,
      expandedContent: t("library.detailsBody"),
    },
  ];

  return (
    <>
      <Card id="group-forms" title={t(group("forms").title)} subtitle={t(group("forms").subtitle)}>
        <form
          data-ui="stack stack--md"
          onSubmit={(event) => {
            event.preventDefault();
            setDraftError(draftName.trim() ? "" : t("create.error"));
          }}
        >
          <span id="component-formfield" className="component-anchor" aria-hidden="true" />
          <span id="component-textinput" className="component-anchor" aria-hidden="true" />
          <FormField label={t("create.name")} hint={t("create.nameHint")} error={draftError}>
            <TextInput
              value={draftName}
              placeholder={t("create.namePlaceholder")}
              onChange={(event) => {
                setDraftName(event.target.value);
                if (event.target.value.trim()) setDraftError("");
              }}
            />
          </FormField>
          <span id="component-searchbar" className="component-anchor" aria-hidden="true" />
          <SearchBar
            value={searchText}
            onChange={setSearchText}
            label={t("create.search")}
            placeholder={t("create.searchPlaceholder")}
          />
          <span id="component-textarea" className="component-anchor" aria-hidden="true" />
          <FormField label={t("create.notes")} hint={t("create.notesHint")}>
            <TextArea value={notes} rows={3} onChange={(event) => setNotes(event.target.value)} />
          </FormField>
          <div data-ui="stat-grid">
            <div>
              <span id="component-datepicker" className="component-anchor" aria-hidden="true" />
              <FormField label={t("create.date")}>
                <DatePicker
                  value={startDate}
                  placeholder={t("calendar.selectDate")}
                  dialogLabel={t("create.date")}
                  closeLabel={t("reference.dismiss")}
                  labels={{
                    previousMonth: t("calendar.previousMonth"),
                    nextMonth: t("calendar.nextMonth"),
                    today: t("calendar.today"),
                    clear: t("calendar.clear"),
                  }}
                  onChange={setStartDate}
                />
              </FormField>
            </div>
            <div>
              <span id="component-numberfield" className="component-anchor" aria-hidden="true" />
              <FormField label={t("create.price")}>
                <NumberField
                  value={budget}
                  min={0}
                  onChange={(event) => setBudget(event.target.value)}
                />
              </FormField>
            </div>
          </div>
          <span id="component-daterangepicker" className="component-anchor" aria-hidden="true" />
          <FormField label={t("reference.dateRangeLabel")} hint={t("reference.dateRangeHint")}>
            <DateRangePicker
              value={scheduleRange}
              presets={[
                { id: "1w", label: t("calendar.preset1Week"), days: 7 },
                { id: "1m", label: t("calendar.preset1Month"), months: 1 },
                { id: "2m", label: t("calendar.preset2Months"), months: 2 },
                { id: "3m", label: t("calendar.preset3Months"), months: 3 },
              ]}
              presetsLabel={t("calendar.quickRanges")}
              placeholder={t("calendar.selectRange")}
              dialogLabel={t("reference.dateRangeLabel")}
              closeLabel={t("reference.dismiss")}
              labels={{
                previousMonth: t("calendar.previousMonth"),
                nextMonth: t("calendar.nextMonth"),
                today: t("calendar.today"),
                clear: t("calendar.clear"),
              }}
              onChange={setScheduleRange}
            />
          </FormField>
          <span id="component-calendar" className="component-anchor" aria-hidden="true" />
          <FormField label={t("create.date")} hint={t("calendar.selectDate")}>
            <Calendar
              value={calendarDate}
              onSelect={setCalendarDate}
              onClear={() => setCalendarDate("")}
            />
            <p role="status">{calendarDate || t("calendar.selectDate")}</p>
          </FormField>
          <Button variant="primary" type="submit" block>
            {t("create.submit")}
          </Button>
        </form>
      </Card>

      <Card
        id="group-navigation"
        title={t(group("navigation").title)}
        subtitle={t(group("navigation").subtitle)}
      >
        <div data-ui="stack stack--md">
          <span id="component-navbar" className="component-anchor" aria-hidden="true" />
          <NavBar
            title={t("library.navTitle")}
            subtitle={t("library.navSubtitle")}
            backLabel={t("library.back")}
            onBack={() => {
              if (selectedAlbumId) setSelectedAlbumId(undefined);
              else setLibraryTab("albums");
            }}
            actions={<Badge tone="accent">{t("library.plan")}</Badge>}
          />
          <span id="component-breadcrumb" className="component-anchor" aria-hidden="true" />
          <Breadcrumb
            label={t("library.breadcrumbLabel")}
            items={[
              {
                id: "root",
                label: t("library.breadcrumbRoot"),
                onClick: () => {
                  setLibraryTab("albums");
                  setSelectedAlbumId(undefined);
                },
              },
              {
                id: "section",
                label:
                  libraryTab === "albums"
                    ? t("library.tabAlbums")
                    : libraryTab === "shared"
                      ? t("library.tabShared")
                      : t("library.tabArchive"),
                onClick: selectedAlbumId ? () => setSelectedAlbumId(undefined) : undefined,
              },
              ...(selectedAlbumId
                ? [
                    {
                      id: `album-${selectedAlbumId}`,
                      label:
                        albums.find((item) => item.id === selectedAlbumId)?.title ??
                        selectedAlbumId,
                    },
                  ]
                : []),
            ]}
          />
          <span id="component-link" className="component-anchor" aria-hidden="true" />
          <LinkExample />
          <span id="component-tabbar" className="component-anchor" aria-hidden="true" />
          <TabBar
            variant="inline"
            label={t("library.tabsLabel")}
            value={libraryTab}
            onChange={setLibraryTab}
            items={[
              { value: "albums", label: t("library.tabAlbums"), icon: <LayoutGrid /> },
              { value: "shared", label: t("library.tabShared"), icon: <CircleDot /> },
              { value: "archive", label: t("library.tabArchive"), icon: <Clock />, badge: "3" },
            ]}
          />
          <span id="component-list" className="component-anchor" aria-hidden="true" />
          <span id="component-listrow" className="component-anchor" aria-hidden="true" />
          <List
            label={t("library.listLabel")}
            items={albums}
            selectedId={selectedAlbumId}
            expandedIds={expandedAlbumIds}
            onSelect={setSelectedAlbumId}
            onToggleExpanded={(id) =>
              setExpandedAlbumIds((prev) =>
                prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
              )
            }
          />
          <span id="component-disclosure" className="component-anchor" aria-hidden="true" />
          <Disclosure title={t("library.details")} defaultOpen>
            {t("library.detailsBody")}
          </Disclosure>
        </div>
      </Card>
    </>
  );
}
