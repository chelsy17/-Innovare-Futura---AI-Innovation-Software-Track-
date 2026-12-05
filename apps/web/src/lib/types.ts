/**
 * Planet CUNY frontend–backend contract: response and input shapes.
 *
 * This file is the single source of truth for JSON shapes. The API imports these types
 * (type-only) and its serializers must satisfy them, so `npm run typecheck` fails if the
 * backend and frontend drift apart. Do not edit without updating the API serializers.
 *
 * Every endpoint responds with `{ data: T }` on success or `{ error: { code, message } }`.
 * api.ts unwraps `data` for you and throws `ApiError` on failure.
 */

// ─── Primitives ─────────────────────────────────────────────────────────

export type ID = string;
/** ISO 8601 timestamp string, e.g. "2026-12-04T23:00:00.000Z". */
export type ISODate = string;

export type Visibility = 'CUNY' | 'CAMPUS' | 'CONNECTIONS';
export type WallPolicy = 'OPEN' | 'APPROVAL' | 'OFF';
export type CampusType = 'SENIOR' | 'COMMUNITY' | 'GRADUATE' | 'PROFESSIONAL' | 'HONORS';
export type Borough = 'MANHATTAN' | 'BROOKLYN' | 'QUEENS' | 'BRONX' | 'STATEN_ISLAND';
export type UserRole = 'STUDENT' | 'ADMIN';
export type SpaceType = 'PAGE' | 'GROUP';
export type SpaceVisibility = 'PUBLIC' | 'PRIVATE';
export type JoinPolicy = 'OPEN' | 'REQUEST' | 'INVITE';
export type MemberRole = 'OWNER' | 'ADMIN' | 'EDITOR' | 'MODERATOR' | 'MEMBER' | 'FOLLOWER';
export type MemberStatus = 'ACTIVE' | 'PENDING';
export type PostType = 'POST' | 'LOST_FOUND' | 'SCHOLARSHIP' | 'EVENT_SHARE';
export type ReactionKind = 'LIKE' | 'UP' | 'DOWN';
export type NoteStatus = 'VISIBLE' | 'PENDING' | 'HIDDEN';
export type CheckinMethod = 'QR' | 'CODE' | 'BUTTON';
export type RsvpStatus = 'GOING' | 'INTERESTED';
export type BadgeType = 'EVENT' | 'ACHIEVEMENT' | 'ROLE';
export type FeedTab = 'following' | 'campus' | 'all' | 'trending';
export type EventWhen = 'now' | 'today' | 'week' | 'upcoming' | 'past';
export type EventStatus = 'UPCOMING' | 'LIVE' | 'ENDED' | 'CANCELLED';
export type NotificationType =
  | 'CONNECTION_REQUEST'
  | 'CONNECTION_ACCEPTED'
  | 'WALL_NOTE'
  | 'WALL_NOTE_PENDING'
  | 'POST_COMMENT'
  | 'COMMENT_REPLY'
  | 'BADGE_EARNED'
  | 'SPACE_JOIN_REQUEST'
  | 'SPACE_JOIN_APPROVED'
  | 'SPACE_ADDED'
  | 'SPACE_ROLE_CHANGED';

/** The only 7 accent colors allowed anywhere user-selectable (profiles, notes, badges, spaces). */
export type AccentHex =
  | '#1C3FAA' // Manhattan blue
  | '#E8432E' // Brooklyn red
  | '#9B3FB5' // Queens purple
  | '#138A4A' // Bronx green
  | '#FF6319' // Staten Island orange
  | '#F5C518' // Signal yellow
  | '#8B8E91'; // Steel

export type ThemePreset = 'subway' | 'night' | 'riso' | 'hudson';
export type ThemePattern = 'none' | 'halftone' | 'grid' | 'stars';

export interface Theme {
  preset: ThemePreset;
  accent: AccentHex;
  pattern: ThemePattern;
}

export type BadgeShape = 'stamp' | 'pin' | 'ticket' | 'patch';

/** How a badge is drawn. Rendered as SVG by the frontend (see docs/DESIGN.md). */
export interface BadgeArt {
  shape: BadgeShape;
  color: AccentHex;
  /** 1–3 characters printed in the middle: letters, digits, & # + only (e.g. "HN", "01", "C#"). */
  glyph: string;
  /** Up to 24 characters, printed around or under the glyph. */
  label: string;
}

/** Cursor page. Pass `nextCursor` as `before` to load older items; null means the end. */
export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

/** Known error codes. Others may appear; always show `message` as a fallback. */
export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'EMAIL_DOMAIN'
  | 'EMAIL_TAKEN'
  | 'USERNAME_TAKEN'
  | 'USERNAME_RESERVED'
  | 'EMAIL_NOT_VERIFIED'
  | 'INVALID_CREDENTIALS'
  | 'INVALID_CODE'
  | 'CODE_EXPIRED'
  | 'TOO_MANY_ATTEMPTS'
  | 'NOTES_OFF'
  | 'NOTES_CONNECTIONS_ONLY'
  | 'EVENT_FULL'
  | 'CHECKIN_CLOSED'
  | 'CHECKIN_INVALID'
  | 'ALREADY_CHECKED_IN'
  | 'WRONG_METHOD'
  | 'UPLOAD_INVALID'
  | 'NETWORK_ERROR'
  | 'INTERNAL';

export interface ApiErrorBody {
  code: ErrorCode | (string & {});
  message: string;
  /** For VALIDATION_ERROR: field-level problems, e.g. [{ path: "body", message: "Too long" }]. */
  details?: { path: string; message: string }[];
}

// ─── Campuses ───────────────────────────────────────────────────────────

export interface CampusMini {
  code: string;
  name: string;
  shortName: string;
  borough: Borough;
  type: CampusType;
}

export interface Campus extends CampusMini {
  counts: { students: number; spaces: number; upcomingEvents: number };
}

export interface CampusDetail {
  campus: Campus;
  spaces: Space[];
  upcomingEvents: Event[];
  topThreads: Post[];
}

// ─── Users and profiles ─────────────────────────────────────────────────

/** Small user reference used everywhere (post authors, attendees, members). */
export interface UserMini {
  id: ID;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  pronouns: string | null;
  campus: CampusMini | null;
  accent: AccentHex;
}

/** The signed-in user. Returned by auth endpoints and getMe(). */
export interface Me extends UserMini {
  email: string;
  emailVerified: boolean;
  role: UserRole;
  birthYear: number;
  isMinor: boolean;
  bio: string | null;
  bannerUrl: string | null;
  major: string | null;
  classYear: number | null;
  interests: string[];
  theme: Theme;
  visibility: Visibility;
  wallPolicy: WallPolicy;
  serial: string;
  onboarded: boolean;
  memberSince: ISODate;
  unreadNotifications: number;
}

export type ConnectionState = 'SELF' | 'NONE' | 'OUTGOING' | 'INCOMING' | 'CONNECTED';

/** How the viewer relates to another student. */
export interface Relationship {
  connection: ConnectionState;
  /** Use with acceptConnection / declineConnection / removeConnection. */
  connectionId: ID | null;
  /** True if this student's card is in the viewer's Card Deck. */
  saved: boolean;
}

/** Profile the viewer is not allowed to see in full (visibility rules). Show a basic card only. */
export interface RestrictedProfile {
  restricted: true;
  /** Which visibility setting caused the restriction. */
  reason: Visibility;
  user: UserMini;
  relationship: Relationship;
}

export interface FullProfile {
  restricted: false;
  user: UserMini;
  bio: string | null;
  bannerUrl: string | null;
  major: string | null;
  classYear: number | null;
  interests: string[];
  theme: Theme;
  serial: string;
  memberSince: ISODate;
  wallPolicy: WallPolicy;
  /** Whether the viewer may post a wall note right now (policy, minor rules, self). */
  canLeaveNote: boolean;
  /** Up to 6, in pin order. */
  pinnedBadges: UserBadge[];
  counts: { connections: number; badges: number; eventsAttended: number; spaces: number };
  relationship: Relationship;
}

export type Profile = FullProfile | RestrictedProfile;

/** Digital student card ("transit pass"). Restricted cards have null/empty detail fields. */
export interface StudentCard {
  restricted: boolean;
  user: UserMini;
  major: string | null;
  classYear: number | null;
  interests: string[];
  theme: Theme;
  /** "PC-XXXXXX"; null when restricted. */
  serial: string | null;
  memberSince: ISODate | null;
  topBadges: UserBadge[];
  topSpaces: UserSpace[];
  /** App path to encode in the card's back-side QR, e.g. "/connect/maya". Prefix with window.location.origin. */
  qrPath: string;
  relationship: Relationship;
}

export interface DeckCard {
  card: StudentCard;
  savedAt: ISODate;
  metAt: EventMini | null;
}

export interface Suggestions {
  spaces: Space[];
  events: Event[];
  people: StudentCard[];
}

// ─── Connections ────────────────────────────────────────────────────────

export interface ConnectionItem {
  id: ID;
  user: UserMini;
  status: 'PENDING' | 'ACCEPTED';
  /** INCOMING = they asked you; OUTGOING = you asked them; MUTUAL = accepted. */
  direction: 'INCOMING' | 'OUTGOING' | 'MUTUAL';
  createdAt: ISODate;
}

export interface ConnectionsOverview {
  connections: ConnectionItem[];
  incoming: ConnectionItem[];
  outgoing: ConnectionItem[];
}

// ─── Wall notes ─────────────────────────────────────────────────────────

export interface WallNote {
  id: ID;
  body: string;
  color: AccentHex | null;
  /** Owner sees VISIBLE/PENDING/HIDDEN; authors see their own PENDING; others see VISIBLE only. */
  status: NoteStatus;
  pinned: boolean;
  createdAt: ISODate;
  author: UserMini;
  /** Viewer is the wall owner: may approve, hide, pin. */
  canModerate: boolean;
  /** Viewer is the owner or the author. */
  canDelete: boolean;
}

// ─── Spaces ─────────────────────────────────────────────────────────────

export interface SpaceMini {
  id: ID;
  slug: string;
  name: string;
  type: SpaceType;
  forumMode: boolean;
  accent: AccentHex;
  avatarUrl: string | null;
  verified: boolean;
  campus: CampusMini | null;
}

export interface SpacePermissions {
  /** Can read posts, events and members (false for private groups unless an active member). */
  canView: boolean;
  canPost: boolean;
  canPostAnonymously: boolean;
  /** Approve requests, add members, remove posts. */
  canModerate: boolean;
  /** Edit settings and change member roles. */
  canManage: boolean;
  canCreateEvents: boolean;
  /** What the join button should do: FOLLOW (page), JOIN (open group), REQUEST, or NONE (invite-only/already in). */
  joinAction: 'FOLLOW' | 'JOIN' | 'REQUEST' | 'NONE';
}

export interface Space extends SpaceMini {
  description: string;
  category: string | null;
  courseCode: string | null;
  visibility: SpaceVisibility;
  joinPolicy: JoinPolicy;
  allowAnonymous: boolean;
  bannerUrl: string | null;
  createdAt: ISODate;
  /** Active members (groups) or followers + staff (pages). */
  memberCount: number;
  membership: { role: MemberRole; status: MemberStatus } | null;
  permissions: SpacePermissions;
}

export interface SpaceMember {
  user: UserMini;
  role: MemberRole;
  status: MemberStatus;
  joinedAt: ISODate;
}

// ─── Posts and comments ─────────────────────────────────────────────────

export interface MediaItem {
  url: string;
  width: number;
  height: number;
}

export interface PostMeta {
  lostFound?: { status: 'LOST' | 'FOUND'; location?: string };
  scholarship?: { deadline?: string; amount?: string; link?: string };
}

export interface PostCounts {
  likes: number;
  up: number;
  down: number;
  /** up − down */
  score: number;
  comments: number;
}

export interface Post {
  id: ID;
  type: PostType;
  body: string;
  media: MediaItem[];
  meta: PostMeta;
  createdAt: ISODate;
  editedAt: ISODate | null;
  isAnonymous: boolean;
  /** null when anonymous and the viewer is not a moderator/the author. */
  author: UserMini | null;
  /** True for posts in a PAGE: display the page as the author, not the person. */
  postedAsSpace: boolean;
  /** null = profile post. */
  space: SpaceMini | null;
  /** Set for EVENT_SHARE posts. */
  event: EventMini | null;
  counts: PostCounts;
  myReactions: ReactionKind[];
  isMine: boolean;
  canEdit: boolean;
  canDelete: boolean;
}

export interface Comment {
  id: ID;
  postId: ID;
  parentId: ID | null;
  /** "[deleted]" when deleted but kept for thread structure. */
  body: string;
  deleted: boolean;
  isAnonymous: boolean;
  author: UserMini | null;
  createdAt: ISODate;
  isMine: boolean;
  canDelete: boolean;
  replies: Comment[];
}

export interface ReactionResult {
  counts: PostCounts;
  myReactions: ReactionKind[];
}

// ─── Events and check-in ────────────────────────────────────────────────

export interface EventMini {
  id: ID;
  title: string;
  startsAt: ISODate;
  endsAt: ISODate;
  campus: CampusMini | null;
  location: string | null;
  status: EventStatus;
}

export interface Event extends EventMini {
  description: string;
  onlineUrl: string | null;
  capacity: number | null;
  tags: string[];
  checkinMethod: CheckinMethod;
  space: SpaceMini;
  badge: Badge;
  counts: { going: number; interested: number; checkins: number };
  isFull: boolean;
  myRsvp: RsvpStatus | null;
  checkedIn: boolean;
  checkinWindow: { opensAt: ISODate; closesAt: ISODate; isOpen: boolean };
  canManage: boolean;
  /** Up to 5 of the viewer's connections who are GOING. */
  connectionsGoing: UserMini[];
}

/** Organizer view for running check-in. Poll or refetch when `qr.expiresAt` passes. */
export interface CheckinStation {
  eventId: ID;
  method: CheckinMethod;
  isOpen: boolean;
  opensAt: ISODate;
  closesAt: ISODate;
  count: number;
  /** 6-digit code to announce (CODE events only). */
  code: string | null;
  /** Rotating QR (QR events only). Encode `window.location.origin + qr.path`. */
  qr: { token: string; path: string; expiresAt: ISODate; rotateSeconds: number } | null;
}

export interface CheckinResult {
  checkedInAt: ISODate;
  method: CheckinMethod;
  /** The event's own badge, now earned. */
  badge: UserBadge;
  /** Achievement badges unlocked by this check-in (may be empty). */
  newBadges: UserBadge[];
  count: number;
}

export interface AttendedEvent {
  event: EventMini;
  space: SpaceMini;
  badge: Badge;
  checkedInAt: ISODate;
}

export interface UserSpace {
  space: SpaceMini;
  role: MemberRole;
}

export interface Attendee {
  user: UserMini;
  method: CheckinMethod;
  checkedInAt: ISODate;
}

// ─── Badges ─────────────────────────────────────────────────────────────

export interface Badge {
  id: ID;
  slug: string;
  name: string;
  description: string;
  type: BadgeType;
  art: BadgeArt;
  eventId: ID | null;
}

export interface BadgeDetail extends Badge {
  /** How many students have earned it. */
  holders: number;
  event: EventMini | null;
}

export interface UserBadge {
  badge: Badge;
  earnedAt: ISODate;
  pinned: boolean;
  pinOrder: number | null;
  sourceEvent: EventMini | null;
}

// ─── Notifications ──────────────────────────────────────────────────────

export interface NotificationPayload {
  /** Ready-to-display sentence, e.g. "Dev Raman left a note on your wall". */
  message: string;
  /** In-app path to open when clicked, e.g. "/u/maya" or "/events/abc". */
  link: string;
  actor?: UserMini;
  space?: SpaceMini;
  badge?: Badge;
  event?: EventMini;
  postId?: ID;
  noteId?: ID;
}

export interface Notification {
  id: ID;
  type: NotificationType;
  payload: NotificationPayload;
  readAt: ISODate | null;
  createdAt: ISODate;
}

export interface NotificationList extends Page<Notification> {
  unread: number;
}

// ─── Search, uploads, health ────────────────────────────────────────────

export type SearchType = 'all' | 'people' | 'spaces' | 'events' | 'posts';

export interface SearchResults {
  people: UserMini[];
  spaces: Space[];
  events: Event[];
  posts: Post[];
}

export interface UploadedImage {
  url: string;
  width: number;
  height: number;
}

// ─── Rover assistant ─────────────────────────────────────────────────────

export interface AssistantMessage { role: 'user' | 'assistant'; content: string; }
/** A link under an answer: an https URL or an in-app path like "/spaces". */
export interface AssistantSource { title: string; url: string; }
/** An event Rover recommends, picked from the database for this question and student. */
export interface AssistantEvent {
  id: ID;
  title: string;
  startsAt: ISODate;
  endsAt: ISODate;
  isLive: boolean;
  isPast: boolean;
  /** Campus short name, or null for online / all-CUNY events. */
  campus: string | null;
  location: string | null;
  spaceName: string;
  freeFood: boolean;
  /** Short reasons it was picked, e.g. "At your campus", "CSC 220", "Free food". */
  reasons: string[];
}
export interface AssistantReply {
  reply: string;
  /** false when no AI model answered; events may still be filled from the database. */
  available: boolean;
  model: string | null;
  sources: AssistantSource[];
  events: AssistantEvent[];
}
export interface AssistantStatus { available: boolean; model: string | null; }

export interface Health {
  ok: boolean;
  time: ISODate;
  db: 'up' | 'down';
  version: string;
}

// ─── Inputs (request bodies) ────────────────────────────────────────────

export interface SignupInput {
  /** Must end in cuny.edu (e.g. name@login.cuny.edu, name@hunter.cuny.edu). */
  email: string;
  /** 8–72 characters. */
  password: string;
  /** 3–20 chars: lowercase letters, digits, underscore. Reserved: me, admin, api, settings, planet, cuny. */
  username: string;
  displayName: string;
  birthYear: number;
}

export interface SignupResult {
  email: string;
  /** Human hint, e.g. "Check the API terminal for your 6-digit code." */
  hint: string;
}

export interface UpdateMeInput {
  displayName?: string;
  username?: string;
  pronouns?: string | null;
  bio?: string | null;
  avatarUrl?: string | null;
  bannerUrl?: string | null;
  campusCode?: string | null;
  major?: string | null;
  classYear?: number | null;
  /** Up to 10 short tags. */
  interests?: string[];
  theme?: Theme;
  visibility?: Visibility;
  wallPolicy?: WallPolicy;
  /** Send true at the end of onboarding. */
  onboarded?: boolean;
}

export interface CreatePostInput {
  /** 1–500 characters. */
  body: string;
  type?: PostType;
  /** Up to 4 images from uploadImage(). */
  media?: MediaItem[];
  meta?: PostMeta;
  /** Required for EVENT_SHARE. */
  eventId?: ID;
  /** Only in forum spaces that allow it. */
  isAnonymous?: boolean;
}

export interface CreateSpaceInput {
  type: SpaceType;
  name: string;
  description?: string;
  campusCode?: string | null;
  category?: string | null;
  courseCode?: string | null;
  forumMode?: boolean;
  allowAnonymous?: boolean;
  visibility?: SpaceVisibility;
  joinPolicy?: JoinPolicy;
  accent?: AccentHex;
  avatarUrl?: string | null;
  bannerUrl?: string | null;
}

export type UpdateSpaceInput = Partial<Omit<CreateSpaceInput, 'type'>>;

export interface CreateEventInput {
  title: string;
  description?: string;
  startsAt: ISODate;
  endsAt: ISODate;
  campusCode?: string | null;
  location?: string | null;
  onlineUrl?: string | null;
  capacity?: number | null;
  tags?: string[];
  checkinMethod?: CheckinMethod;
  /** Optional custom art for the event's auto-created badge. */
  badgeArt?: Partial<BadgeArt>;
}

export type UpdateEventInput = Partial<Omit<CreateEventInput, 'badgeArt'>>;

export interface CheckinInput {
  method: CheckinMethod;
  /** QR token from the scanned URL (?t=...). */
  token?: string;
  /** 6-digit code. */
  code?: string;
}

export interface CreateNoteInput {
  /** 1–280 characters. */
  body: string;
  color?: AccentHex | null;
}

export interface EventFilters {
  when?: EventWhen;
  campus?: string;
  tag?: string;
  space?: string;
  before?: string;
  limit?: number;
}

export interface DiscoverFilters {
  campus?: string;
  major?: string;
  interest?: string;
  before?: string;
  limit?: number;
}

// ─── Socket.IO ──────────────────────────────────────────────────────────

export interface ServerToClientEvents {
  /** Room user:<id>. Joined automatically on connect. */
  'notification:new': (notification: Notification) => void;
  /** Room user:<id>. */
  'badge:earned': (badge: UserBadge) => void;
  /** Room event:<id>. Join with watchEvent(). */
  'event:checkin-count': (payload: { eventId: ID; count: number }) => void;
  /** Room space:<slug>. Join with watchSpace(). Viewer-neutral post (no myReactions; anonymous authors hidden). */
  'post:new': (payload: { slug: string; post: Post }) => void;
}

export type SocketAck = (res: { ok: boolean; error?: string }) => void;

export interface ClientToServerEvents {
  'event:watch': (eventId: ID, ack?: SocketAck) => void;
  'event:unwatch': (eventId: ID) => void;
  'space:watch': (slug: string, ack?: SocketAck) => void;
  'space:unwatch': (slug: string) => void;
}
