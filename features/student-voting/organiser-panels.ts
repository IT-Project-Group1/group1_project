export const organiserPanels = ["overview", "settings", "details", "testing", "open", "count", "publish", "new"] as const;
export type OrganiserPanel = typeof organiserPanels[number];
export function organiserPanel(value: unknown): OrganiserPanel {
  return organiserPanels.find(panel => panel === value) ?? "overview";
}
