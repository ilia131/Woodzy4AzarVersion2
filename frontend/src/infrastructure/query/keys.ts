const dashboard = ["account", "dashboard"] as const;

export const queryKeys = {
  account: ["account"] as const,
  dashboard,
  dashboardSection: (accountId: number | undefined, revision: string, section: "overview" | "previews") =>
    [...dashboard, accountId, revision, section] as const,
  searchSuggestions: (term: string) => ["search", "suggestions", term] as const,
};
