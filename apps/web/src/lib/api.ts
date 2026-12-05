/**
 * Planet CUNY API client. The ONLY way the UI talks to the backend.
 *
 *  - Every function returns the unwrapped `data` (typed from ./types) or throws ApiError.
 *  - Requests go to /api/* on the same origin; Vite proxies them to the API (localhost:4000).
 *  - The session is an httpOnly cookie. You never read or store tokens in JS.
 *  - Use with TanStack Query: useQuery({ queryKey: qk.feed('all'), queryFn: () => api.posts.feed('all') })
 *
 * Do not call fetch() directly anywhere else. If you need an endpoint that is missing here, ask.
 */
import type {
  AttendedEvent,
  Attendee,
  BadgeDetail,
  Campus,
  CampusDetail,
  CheckinInput,
  CheckinResult,
  CheckinStation,
  Comment,
  ConnectionItem,
  ConnectionsOverview,
  CreateEventInput,
  CreateNoteInput,
  CreatePostInput,
  CreateSpaceInput,
  DeckCard,
  DiscoverFilters,
  ErrorCode,
  Event,
  EventFilters,
  FeedTab,
  Health,
  Me,
  MemberRole,
  AssistantMessage,
  AssistantReply,
  AssistantStatus,
  MemberStatus,
  NotificationList,
  Page,
  Post,
  PostMeta,
  Profile,
  ReactionKind,
  ReactionResult,
  RsvpStatus,
  SearchResults,
  SearchType,
  SignupInput,
  SignupResult,
  Space,
  SpaceMember,
  SpaceType,
  StudentCard,
  Suggestions,
  UpdateEventInput,
  UpdateMeInput,
  UpdateSpaceInput,
  UploadedImage,
  UserBadge,
  UserMini,
  UserSpace,
  WallNote,
} from './types';

// ─── Errors ─────────────────────────────────────────────────────────────

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: ErrorCode | (string & {}),
    message: string,
    public details?: { path: string; message: string }[],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const isApiError = (err: unknown): err is ApiError => err instanceof ApiError;

/** A message that is always safe to show the user. */
export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  return 'Something went wrong. Please try again.';
}

/** Field errors from a VALIDATION_ERROR, keyed by field path (e.g. { body: "Too long" }). */
export function fieldErrors(err: unknown): Record<string, string> {
  if (!(err instanceof ApiError) || !err.details) return {};
  return Object.fromEntries(err.details.map((d) => [d.path, d.message]));
}

// ─── Core request ───────────────────────────────────────────────────────

type Query = Record<string, string | number | boolean | null | undefined>;

function qs(params?: Query) {
  if (!params) return '';
  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') search.set(k, String(v));
  const s = search.toString();
  return s ? `?${s}` : '';
}

async function request<T>(method: string, path: string, body?: unknown, query?: Query): Promise<T> {
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(`/api${path}${qs(query)}`, {
      method,
      credentials: 'same-origin',
      headers: body !== undefined && !isForm ? { 'Content-Type': 'application/json' } : undefined,
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach Planet CUNY. Is the API running?');
  }
  let json: { data?: T; error?: { code: string; message: string; details?: { path: string; message: string }[] } } = {};
  try {
    json = await res.json();
  } catch {
    // empty or non-JSON body
  }
  if (!res.ok || json.error) {
    const e = json.error;
    throw new ApiError(res.status, e?.code ?? 'INTERNAL', e?.message ?? `Request failed (${res.status}).`, e?.details);
  }
  return json.data as T;
}

const get = <T>(path: string, query?: Query) => request<T>('GET', path, undefined, query);
const post = <T>(path: string, body: unknown = {}) => request<T>('POST', path, body);
const patch = <T>(path: string, body: unknown = {}) => request<T>('PATCH', path, body);
const put = <T>(path: string, body: unknown = {}) => request<T>('PUT', path, body);
const del = <T>(path: string) => request<T>('DELETE', path);

const enc = encodeURIComponent;
type Ok = { ok: true };

// ─── Endpoints ──────────────────────────────────────────────────────────

export const api = {
  health: () => get<Health>('/health'),

  auth: {
    /** Creates (or refreshes) an unverified account and sends a 6-digit code. */
    signup: (input: SignupInput) => post<SignupResult>('/auth/signup', input),
    /** Verifies the code, signs the user in (sets the cookie) and returns Me. */
    verify: (email: string, code: string) => post<Me>('/auth/verify', { email, code }),
    resendCode: (email: string) => post<SignupResult>('/auth/resend', { email }),
    /** Throws EMAIL_NOT_VERIFIED (and sends a new code) if the email isn't verified yet. */
    login: (email: string, password: string) => post<Me>('/auth/login', { email, password }),
    logout: () => post<Ok>('/auth/logout'),
    /** Throws ApiError with status 401 when signed out. */
    me: () => get<Me>('/auth/me'),
  },

  users: {
    updateMe: (input: UpdateMeInput) => patch<Me>('/users/me', input),
    /** Groups, pages, events and people to suggest after onboarding. */
    suggestions: () => get<Suggestions>('/users/me/suggestions'),
    /** `username` may be "me". Restricted profiles come back with `restricted: true`. */
    profile: (username: string) => get<Profile>(`/users/${enc(username)}`),
    card: (username: string) => get<StudentCard>(`/users/${enc(username)}/card`),
    posts: (username: string, before?: string) => get<Page<Post>>(`/users/${enc(username)}/posts`, { before }),
    badges: (username: string) => get<UserBadge[]>(`/users/${enc(username)}/badges`),
    eventsAttended: (username: string) => get<AttendedEvent[]>(`/users/${enc(username)}/events-attended`),
    spaces: (username: string) => get<UserSpace[]>(`/users/${enc(username)}/spaces`),
    connections: (username: string) => get<UserMini[]>(`/users/${enc(username)}/connections`),
    /** Replace your pinned badges (max 6, in display order). */
    setPinnedBadges: (badgeIds: string[]) => put<UserBadge[]>('/users/me/badges/pins', { badgeIds }),
  },

  notes: {
    /** Wall notes. Owner sees pending/hidden too; authors see their own pending. */
    list: (username: string) => get<WallNote[]>(`/users/${enc(username)}/notes`),
    create: (username: string, input: CreateNoteInput) => post<WallNote>(`/users/${enc(username)}/notes`, input),
    /** Owner only. */
    approve: (id: string) => patch<WallNote>(`/notes/${id}`, { status: 'VISIBLE' }),
    hide: (id: string) => patch<WallNote>(`/notes/${id}`, { status: 'HIDDEN' }),
    unhide: (id: string) => patch<WallNote>(`/notes/${id}`, { status: 'VISIBLE' }),
    setPinned: (id: string, pinned: boolean) => patch<WallNote>(`/notes/${id}`, { pinned }),
    /** Owner or author. */
    remove: (id: string) => del<Ok>(`/notes/${id}`),
  },

  connections: {
    overview: () => get<ConnectionsOverview>('/connections'),
    /** If they already asked you, this accepts their request. */
    request: (username: string) => post<ConnectionItem>('/connections', { username }),
    accept: (id: string) => patch<ConnectionItem>(`/connections/${id}`, { action: 'accept' }),
    decline: (id: string) => patch<ConnectionItem>(`/connections/${id}`, { action: 'decline' }),
    /** Remove a connection or cancel your pending request. */
    remove: (id: string) => del<Ok>(`/connections/${id}`),
  },

  cards: {
    /** Meet Students. Never includes minors. */
    discover: (filters: DiscoverFilters = {}) => get<Page<StudentCard>>('/cards/discover', { ...filters }),
    deck: () => get<DeckCard[]>('/cards/deck'),
    save: (username: string, metAtEventId?: string) => post<DeckCard>('/cards/save', { username, metAtEventId }),
    unsave: (username: string) => del<Ok>(`/cards/save/${enc(username)}`),
  },

  spaces: {
    list: (filters: { type?: SpaceType; forum?: boolean; campus?: string; category?: string; q?: string; mine?: boolean; limit?: number } = {}) =>
      get<Space[]>('/spaces', { ...filters }),
    create: (input: CreateSpaceInput) => post<Space>('/spaces', input),
    get: (slug: string) => get<Space>(`/spaces/${enc(slug)}`),
    update: (slug: string, input: UpdateSpaceInput) => patch<Space>(`/spaces/${enc(slug)}`, input),
    /** Use permissions.joinAction to label the button: FOLLOW / JOIN / REQUEST. */
    join: (slug: string) => post<Space>(`/spaces/${enc(slug)}/join`),
    follow: (slug: string) => post<Space>(`/spaces/${enc(slug)}/follow`),
    leave: (slug: string) => post<Space>(`/spaces/${enc(slug)}/leave`),
    members: (slug: string, status: MemberStatus = 'ACTIVE') => get<SpaceMember[]>(`/spaces/${enc(slug)}/members`, { status }),
    /** Moderators add someone by username (also approves a pending request). */
    addMember: (slug: string, username: string, role?: Exclude<MemberRole, 'OWNER'>) =>
      post<SpaceMember>(`/spaces/${enc(slug)}/members`, { username, role }),
    approveMember: (slug: string, userId: string) => patch<SpaceMember>(`/spaces/${enc(slug)}/members/${userId}`, { status: 'ACTIVE' }),
    /** Promoting to ADMIN / EDITOR / MODERATOR awards the Club Officer badge. */
    setMemberRole: (slug: string, userId: string, role: MemberRole) => patch<SpaceMember>(`/spaces/${enc(slug)}/members/${userId}`, { role }),
    /** Remove a member or decline a pending request. */
    removeMember: (slug: string, userId: string) => del<Ok>(`/spaces/${enc(slug)}/members/${userId}`),
    posts: (slug: string, before?: string) => get<Page<Post>>(`/spaces/${enc(slug)}/posts`, { before }),
    createPost: (slug: string, input: CreatePostInput) => post<Post>(`/spaces/${enc(slug)}/posts`, input),
    events: (slug: string, filters: Omit<EventFilters, 'space'> = {}) => get<Event[]>(`/spaces/${enc(slug)}/events`, { ...filters }),
    createEvent: (slug: string, input: CreateEventInput) => post<Event>(`/spaces/${enc(slug)}/events`, input),
  },

  posts: {
    feed: (tab: FeedTab = 'following', before?: string) => get<Page<Post>>('/feed', { tab, before }),
    /** Post to your own profile. */
    createProfilePost: (input: CreatePostInput) => post<Post>('/posts', input),
    get: (id: string) => get<Post>(`/posts/${id}`),
    update: (id: string, input: { body?: string; meta?: PostMeta }) => patch<Post>(`/posts/${id}`, input),
    remove: (id: string) => del<Ok>(`/posts/${id}`),
    /** Toggles. UP and DOWN cancel each other; LIKE is independent. */
    react: (id: string, kind: ReactionKind) => post<ReactionResult>(`/posts/${id}/react`, { kind }),
    /** Threaded tree: top-level comments with nested `replies`. */
    comments: (id: string) => get<Comment[]>(`/posts/${id}/comments`),
    addComment: (id: string, body: string, opts: { parentId?: string; isAnonymous?: boolean } = {}) =>
      post<Comment>(`/posts/${id}/comments`, { body, ...opts }),
    deleteComment: (commentId: string) => del<Ok>(`/comments/${commentId}`),
  },

  events: {
    /** when: now | today | week | upcoming (default) | past. Filter by campus code, tag, space slug. */
    list: (filters: EventFilters = {}) => get<Event[]>('/events', { ...filters }),
    get: (id: string) => get<Event>(`/events/${id}`),
    update: (id: string, input: UpdateEventInput) => patch<Event>(`/events/${id}`, input),
    cancel: (id: string) => del<Event>(`/events/${id}`),
    /** null removes your RSVP. GOING may throw EVENT_FULL. */
    rsvp: (id: string, status: RsvpStatus | null) => post<Event>(`/events/${id}/rsvp`, { status }),
    /** Organizer screen: rotating QR or 6-digit code. Refetch when qr.expiresAt passes. */
    checkinStation: (id: string) => get<CheckinStation>(`/events/${id}/checkin-code`),
    checkin: (id: string, input: CheckinInput) => post<CheckinResult>(`/events/${id}/checkin`, input),
    attendees: (id: string) => get<Attendee[]>(`/events/${id}/attendees`),
    /** Link for an "Add to calendar" <a href download>. */
    icsUrl: (id: string) => `/api/events/${id}/ics`,
  },

  badges: {
    /** By id or slug (e.g. "first-post"). */
    get: (idOrSlug: string) => get<BadgeDetail>(`/badges/${enc(idOrSlug)}`),
  },

  campuses: {
    /** All 25 campuses (public, no login needed). */
    list: () => get<Campus[]>('/campuses'),
    get: (code: string) => get<CampusDetail>(`/campuses/${enc(code)}`),
  },

  notifications: {
    list: (before?: string) => get<NotificationList>('/notifications', { before }),
    /** No ids = mark all read. */
    markRead: (ids?: string[]) => patch<{ unread: number }>('/notifications/read', { ids }),
  },

  /** q needs 2+ characters. */
  search: (q: string, type: SearchType = 'all') => get<SearchResults>('/search', { q, type }),

  /** Rover, the AI assistant (Ollama). Signed-in students only; 12 messages/minute. */
  ai: {
    /** Send the new message plus up to the last 10 messages of history. */
    chat: (message: string, history: AssistantMessage[] = []) =>
      post<AssistantReply>('/ai/chat', { message, history: history.slice(-10) }),
    /** Whether a model is reachable right now. */
    status: () => get<AssistantStatus>('/ai/status'),
  },

  uploads: {
    /** JPEG/PNG/WebP/GIF/AVIF up to 6 MB. Returns a WebP URL to use in posts, avatars, banners. */
    image: (file: File | Blob) => {
      const form = new FormData();
      form.append('file', file);
      return request<UploadedImage>('POST', '/uploads/image', form);
    },
  },
};

// ─── TanStack Query keys ────────────────────────────────────────────────
// Use these so invalidation stays consistent. See docs/HANDOFF.md for what to invalidate when.

export const qk = {
  health: ['health'] as const,
  me: ['me'] as const,
  suggestions: ['me', 'suggestions'] as const,
  profile: (username: string) => ['user', username, 'profile'] as const,
  card: (username: string) => ['user', username, 'card'] as const,
  userPosts: (username: string) => ['user', username, 'posts'] as const,
  userBadges: (username: string) => ['user', username, 'badges'] as const,
  userEvents: (username: string) => ['user', username, 'events'] as const,
  userSpaces: (username: string) => ['user', username, 'spaces'] as const,
  userConnections: (username: string) => ['user', username, 'connections'] as const,
  notes: (username: string) => ['user', username, 'notes'] as const,
  connections: ['connections'] as const,
  discover: (filters: DiscoverFilters = {}) => ['cards', 'discover', filters] as const,
  deck: ['cards', 'deck'] as const,
  spaces: (filters: object = {}) => ['spaces', filters] as const,
  space: (slug: string) => ['space', slug] as const,
  spaceMembers: (slug: string, status: MemberStatus = 'ACTIVE') => ['space', slug, 'members', status] as const,
  spacePosts: (slug: string) => ['space', slug, 'posts'] as const,
  spaceEvents: (slug: string) => ['space', slug, 'events'] as const,
  feed: (tab: FeedTab) => ['feed', tab] as const,
  post: (id: string) => ['post', id] as const,
  comments: (postId: string) => ['post', postId, 'comments'] as const,
  events: (filters: EventFilters = {}) => ['events', filters] as const,
  event: (id: string) => ['event', id] as const,
  checkinStation: (id: string) => ['event', id, 'station'] as const,
  attendees: (id: string) => ['event', id, 'attendees'] as const,
  badge: (id: string) => ['badge', id] as const,
  campuses: ['campuses'] as const,
  campus: (code: string) => ['campus', code] as const,
  notifications: ['notifications'] as const,
  search: (q: string, type: SearchType) => ['search', type, q] as const,
  aiStatus: ['ai', 'status'] as const,
};
