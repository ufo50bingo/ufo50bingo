import type { DisplayedFeedItem } from "../room/[id]/common/FeedBuilder";

export type FeedEventType = DisplayedFeedItem["type"];

type FeedEventGroup = "chat" | "mark" | "lost_race" | "timer" | "members";

const GROUP_LABELS: Record<FeedEventGroup, string> = {
  chat: "Chat",
  mark: "Mark/clear",
  lost_race: "Lost race",
  timer: "Timer",
  members: "Player/caster changes",
};

const GROUP_BY_TYPE: Record<FeedEventType, FeedEventGroup> = {
  chat: "chat",
  mark: "mark",
  failed_mark: "lost_race",
  start: "timer",
  pause: "timer",
  set_duration: "timer",
  end_game: "timer",
  join: "members",
  disconnect: "members",
  role_change: "members",
  color_change: "members",
};

export const FEED_EVENT_TYPES = Object.keys(GROUP_BY_TYPE) as [
  FeedEventType,
  ...Array<FeedEventType>,
];

const FEED_EVENT_GROUPS = Object.keys(GROUP_LABELS) as Array<FeedEventGroup>;

export const FEED_EVENT_GROUP_OPTIONS = FEED_EVENT_GROUPS.map((group) => ({
  value: group,
  label: GROUP_LABELS[group],
}));

export function getShownGroups(
  hiddenTypes: ReadonlyArray<FeedEventType>,
): Array<string> {
  return FEED_EVENT_GROUPS.filter(
    (group) => !hiddenTypes.some((type) => GROUP_BY_TYPE[type] === group),
  );
}

export function getHiddenTypes(
  shownGroups: ReadonlyArray<string>,
): Array<FeedEventType> {
  return FEED_EVENT_TYPES.filter(
    (type) => !shownGroups.includes(GROUP_BY_TYPE[type]),
  );
}
