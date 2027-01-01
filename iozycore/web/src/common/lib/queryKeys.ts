// Centralized TanStack Query query keys, so that invalidations
// (e.g. after a mutation) stay consistent between screens without duplicating
// key arrays by hand everywhere.
export const queryKeys = {
  entities: {
    all: ['entities'] as const,
    search: (params: { q?: string; entityTypeId?: string; tagId?: string }) =>
      ['entities', 'search', params] as const,
    detail: (id: string) => ['entities', id] as const,
  },
  ownerships: (entityId: string) => ['ownerships', entityId] as const,
  /** All the Ownerships (see listAllOwnerships) - key distinct from
   * ownerships(entityId) above so that they never collide in the cache. */
  allOwnerships: ['ownerships', 'all'] as const,
  experiences: (entityId: string) => ['experiences', entityId] as const,
  /** Every experience of the account (the home page), read again at each visit of the page. */
  allExperiences: ['experiences', 'all'] as const,
  tags: {
    all: ['tags'] as const,
  },
  relationships: {
    all: ['relationships'] as const,
    from: (entityId: string) => ['relationships', 'from', entityId] as const,
    to: (entityId: string) => ['relationships', 'to', entityId] as const,
  },
  /** The works read model (batch 209): one work with its elements, the list, the summary.
   *  One prefix, so that an ownership or a wish refreshes all three. */
  works: {
    all: ['works'] as const,
    list: ['works', 'list'] as const,
    summary: ['works', 'summary'] as const,
    /** "Pas ce tome": under 'works', refreshed with every count. */
    exclusions: ['works', 'exclusions'] as const,
    detail: (entityId: string) => ['works', 'detail', entityId] as const,
    /** The same work, read in one edition. Under `detail`: refreshed with it. */
    detailInEdition: (entityId: string, edition: string | null) => ['works', 'detail', entityId, edition] as const,
    /** "Mes remarques", private to the account. */
    remark: (entityId: string) => ['works', 'remark', entityId] as const,
    /** What a work is about (Gemini). Under 'works': the reminder stops at the last
     *  volume owned, so an ownership change asks for it again (the server caches it). */
    story: (entityId: string) => ['works', 'story', entityId] as const,
    /** The pocket copy (offline check). NOT under 'works': every add would recompute all
     *  the works for a copy that only matters without network. Read at opening and on focus. */
    pocket: ['pocket'] as const,
    /** The whole copy as written on the device (useKeepPocketCopy): refreshed with the key above. */
    pocketCopy: ['pocket', 'copy'] as const,
  },
  /** NOT under 'works': an add must not ask the provider again. */
  likedWith: (entityId: string) => ['likedWith', entityId] as const,
  home: {
    /** The ideas of the home wall (Gemini, slow): kept for the day, never refetched on their own. */
    recommendations: ['home', 'recommendations'] as const,
    /** The titles the account said no to. */
    dismissed: ['home', 'dismissed'] as const,
    /** What one idea is about, by work key. */
    pitch: (id: string) => ['home', 'pitch', id] as const,
  },
  /** The followed works of the account: the third state, next to ownerships and wishes. */
  followedWorks: { all: ['followedWorks'] as const },
  wishlist: {
    all: ['wishlist'] as const,

  },
  /** The server delivery: it only changes at redeployment. */
  version: ['version'] as const,
  releaseReminder: ['release-reminder'] as const,
  /** The public page by pseudo, and its owner's open/closed switch. */
  publicProfile: (pseudo: string) => ['share', 'profile', pseudo] as const,
  profileVisibility: ['share', 'profile-visibility'] as const,
  friendInvitation: (token: string) => ['friend-invitation', token] as const,
  mySpace: ['share', 'my-space'] as const,
  friends: ['share', 'friends'] as const,
  /** Under `friends` on purpose: a friend accepted or removed changes the wall. */
  friendsActivity: ['share', 'friends', 'activity'] as const,
  allFriendsActivity: ['share', 'friends', 'activity', 'all'] as const,
  friendsComments: (entityId: string) => ['share', 'friends', 'comments', entityId] as const,
  activitySharing: ['share', 'activity-sharing'] as const,
  ratingsSharing: ['share', 'ratings-sharing'] as const,
  members: (text: string) => ['share', 'members', text] as const,
  favorites: ['share', 'favorites'] as const,
  insights: {
    stats: ['insights', 'stats'] as const,
    timeline: ['insights', 'timeline'] as const,
    yearlyRecap: (year: number) => ['insights', 'yearlyRecap', year] as const,
    value: ['insights', 'value'] as const,
    /** Under 'insights': refreshed with every change of ownership. */
    unitPrices: (entityId: string) => ['insights', 'value', entityId] as const,
    progress: ['insights', 'progress'] as const,
    /** Prefixed by `progress` ON PURPOSE: the existing invalidations
     *  (`insights.progress`) therefore also carry the progress of a work,
     *  without having to list them a second time. */
    progressOf: (entityId: string) => ['insights', 'progress', entityId] as const,
    /** The release calendar of a period - one month on screen, one year for the lists. */
    releases: (from: string, to: string) => ['insights', 'releases', from, to] as const,
    /** When the release dates were last refreshed, and whether a pass is running. */
    releaseRefresh: ['insights', 'release-refresh'] as const,
  },
  metadata: {
    search: (entityTypeId: string, query: string) => ['metadata', 'search', entityTypeId, query] as const,
    /** The works already known as having no volumes, for a results page.
     *  Keyed by the list of queried titles: changing the search changes the
     *  question, and two results pages do not have the same answer. */
    sansTomes: (entityTypeId: string, titres: string) => ['metadata', 'sansTomes', entityTypeId, titres] as const,
    frenchTitle: (entityTypeId: string, title: string) => ['metadata', 'frenchTitle', entityTypeId, title] as const,
    /** The details of one work, keyed by its source ids (see detailsOeuvre). */
    details: (entityTypeId: string, identifiants: string) => ['metadata', 'details', entityTypeId, identifiants] as const,
  },
  entityTypes: {
    all: ['entityTypes'] as const,
    sources: ['entityTypes', 'sources'] as const,
  },
  /** The to-buy page (batch 216): the list, the month spent and the budget. */
  purchases: {
    all: ['purchases'] as const,
    toBuy: ['purchases', 'toBuy'] as const,
    collection: ['purchases', 'collection'] as const,
  },
  purchaseAnalysis: {
    history: ['purchaseAnalysis', 'history'] as const,
    detail: (id: string) => ['purchaseAnalysis', 'history', id] as const,
    edition: (seriesTitle: string, editionName: string) =>
      ['purchaseAnalysis', 'edition', seriesTitle, editionName] as const,
    allEditions: ['purchaseAnalysis', 'editions', 'all'] as const,
    /** The known editions of one series (edition picker). Same 'editions' prefix as
     *  `allEditions`, so one invalidation refreshes both. */
    editionSearch: (seriesTitle: string) =>
      ['purchaseAnalysis', 'editions', 'search', seriesTitle.trim().toLowerCase()] as const,
    completeness: (seriesTitle: string, editionName: string, volumes: number[]) =>
      ['purchaseAnalysis', 'completeness', seriesTitle, editionName, volumes] as const,
    nearCompleteSuggestions: ['purchaseAnalysis', 'nearCompleteSuggestions'] as const,
    preferences: ['purchaseAnalysis', 'preferences'] as const,
    /** The observed prices of an edition (Éditions de référence screen). */
    marketObservations: (mangaEditionId: string) =>
      ['purchaseAnalysis', 'marketObservations', mangaEditionId] as const,
  },
  /** The volumes that a provider knows for a work, that the catalog does not
   *  have yet (see useTomesProposes). Keyed by type AND title: this is the
   *  pair that the search queries, and two homonymous works of different
   *  types do not have the same volumes. */
  /** The author is part of the question: "the volumes of Doubt" and "the
   *  volumes of Doubt BY Tonogai" do not have the same answer (Batch 123). */
  tomesProposes: (entityTypeId: string, titre: string, auteur?: string) =>
    ['tomesProposes', entityTypeId, titre, auteur ?? null] as const,
  /** The followed edition of a series (see api/followedEdition). Keyed by
   *  series: the detail page, the volume grid and the edition cards all read
   *  it, one single request for the three. */
  followedEdition: (entityId: string) => ['followedEdition', entityId] as const,
  /** Who is signed in, and what the instance allows (see lib/useAuth). Two
   *  distinct keys: the state of the instance is read without an account, the account is not. */
  auth: {
    compte: ['auth', 'compte'] as const,
    etat: ['auth', 'etat'] as const,
  },
  /** The covers behind the door: the same for everyone. */
  showcase: ['showcase'] as const,
  /** The administration of the instance - never anyone's data. */
  admin: {
    comptes: ['admin', 'comptes'] as const,
    /** The nightly backup (lot 249): read when Administration opens. */
    backup: ['admin', 'backup'] as const,
    health: ['admin', 'health'] as const,
    duplicates: ['admin', 'duplicates'] as const,
    toCheck: ['admin', 'toCheck'] as const,
    catalogueCheck: ['admin', 'catalogueCheck'] as const,
  },
  tierLists: {
    all: ['tierLists'] as const,
    // null = the cross-cutting "all categories" lists (see TierListDto.entityTypeId) -
    // a separate family, never mixed with those of a given universe.
    custom: (entityTypeId: string | null) => ['tierLists', 'custom', entityTypeId ?? 'all-universes'] as const,
    detail: (id: string) => ['tierLists', 'detail', id] as const,
    entitySummary: (entityId: string) => ['tierLists', 'entitySummary', entityId] as const,
  },
} as const
