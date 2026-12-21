export const organiserPanels = ["overview", "settings", "details", "testing", "open", "close", "count", "publish", "new", "proposals", "share", "history"] as const;
export type OrganiserPanel = typeof organiserPanels[number];
export function organiserPanel(value: unknown): OrganiserPanel {
  return organiserPanels.find(panel => panel === value) ?? "overview";
}
