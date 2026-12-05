--
-- PostgreSQL database dump
--

\restrict D49B63ADw9ggE80t7Ep5FzzJUmUb9p8SZFxarTBiJR1JQZe1UZUt2DNLBTXXH6L

-- Dumped from database version 19.0
-- Dumped by pg_dump version 19.0

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

-- *not* creating schema, since initdb creates it


--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON SCHEMA public IS '';


--
-- Name: BadgeType; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."BadgeType" AS ENUM (
    'EVENT',
    'ACHIEVEMENT',
    'ROLE'
);


--
-- Name: Borough; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."Borough" AS ENUM (
    'MANHATTAN',
    'BROOKLYN',
    'QUEENS',
    'BRONX',
    'STATEN_ISLAND'
);


--
-- Name: CampusType; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."CampusType" AS ENUM (
    'SENIOR',
    'COMMUNITY',
    'GRADUATE',
    'PROFESSIONAL',
    'HONORS'
);


--
-- Name: CheckinMethod; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."CheckinMethod" AS ENUM (
    'QR',
    'CODE',
    'BUTTON'
);


--
-- Name: ConnectionStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."ConnectionStatus" AS ENUM (
    'PENDING',
    'ACCEPTED'
);


--
-- Name: JoinPolicy; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."JoinPolicy" AS ENUM (
    'OPEN',
    'REQUEST',
    'INVITE'
);


--
-- Name: MemberRole; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."MemberRole" AS ENUM (
    'OWNER',
    'ADMIN',
    'EDITOR',
    'MODERATOR',
    'MEMBER',
    'FOLLOWER'
);


--
-- Name: MemberStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."MemberStatus" AS ENUM (
    'ACTIVE',
    'PENDING'
);


--
-- Name: NoteStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."NoteStatus" AS ENUM (
    'VISIBLE',
    'PENDING',
    'HIDDEN'
);


--
-- Name: NotificationType; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."NotificationType" AS ENUM (
    'CONNECTION_REQUEST',
    'CONNECTION_ACCEPTED',
    'WALL_NOTE',
    'WALL_NOTE_PENDING',
    'POST_COMMENT',
    'COMMENT_REPLY',
    'BADGE_EARNED',
    'SPACE_JOIN_REQUEST',
    'SPACE_JOIN_APPROVED',
    'SPACE_ADDED',
    'SPACE_ROLE_CHANGED'
);


--
-- Name: PostType; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."PostType" AS ENUM (
    'POST',
    'LOST_FOUND',
    'SCHOLARSHIP',
    'EVENT_SHARE'
);


--
-- Name: ReactionKind; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."ReactionKind" AS ENUM (
    'LIKE',
    'UP',
    'DOWN'
);


--
-- Name: RsvpStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."RsvpStatus" AS ENUM (
    'GOING',
    'INTERESTED'
);


--
-- Name: SpaceType; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."SpaceType" AS ENUM (
    'PAGE',
    'GROUP'
);


--
-- Name: SpaceVisibility; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."SpaceVisibility" AS ENUM (
    'PUBLIC',
    'PRIVATE'
);


--
-- Name: UserRole; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."UserRole" AS ENUM (
    'STUDENT',
    'ADMIN'
);


--
-- Name: Visibility; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."Visibility" AS ENUM (
    'CUNY',
    'CAMPUS',
    'CONNECTIONS'
);


--
-- Name: WallPolicy; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."WallPolicy" AS ENUM (
    'OPEN',
    'APPROVAL',
    'OFF'
);


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: _prisma_migrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public._prisma_migrations (
    id character varying(36) NOT NULL,
    checksum character varying(64) NOT NULL,
    finished_at timestamp with time zone,
    migration_name character varying(255) NOT NULL,
    logs text,
    rolled_back_at timestamp with time zone,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    applied_steps_count integer DEFAULT 0 NOT NULL
);


--
-- Name: badges; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.badges (
    id text NOT NULL,
    slug text NOT NULL,
    name text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    type public."BadgeType" NOT NULL,
    art jsonb NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: campuses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.campuses (
    id text NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    "shortName" text NOT NULL,
    borough public."Borough" NOT NULL,
    type public."CampusType" NOT NULL
);


--
-- Name: card_saves; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.card_saves (
    id text NOT NULL,
    "userId" text NOT NULL,
    "savedUserId" text NOT NULL,
    "metAtEventId" text,
    "savedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: comments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.comments (
    id text NOT NULL,
    "postId" text NOT NULL,
    "authorId" text NOT NULL,
    "parentId" text,
    body text NOT NULL,
    "isAnonymous" boolean DEFAULT false NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "deletedAt" timestamp(3) without time zone
);


--
-- Name: connections; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.connections (
    id text NOT NULL,
    "requesterId" text NOT NULL,
    "addresseeId" text NOT NULL,
    status public."ConnectionStatus" DEFAULT 'PENDING'::public."ConnectionStatus" NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "respondedAt" timestamp(3) without time zone
);


--
-- Name: event_checkins; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.event_checkins (
    id text NOT NULL,
    "eventId" text NOT NULL,
    "userId" text NOT NULL,
    method public."CheckinMethod" NOT NULL,
    "checkedInAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: event_rsvps; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.event_rsvps (
    id text NOT NULL,
    "eventId" text NOT NULL,
    "userId" text NOT NULL,
    status public."RsvpStatus" NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.events (
    id text NOT NULL,
    "spaceId" text NOT NULL,
    "createdById" text NOT NULL,
    title text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    "startsAt" timestamp(3) without time zone NOT NULL,
    "endsAt" timestamp(3) without time zone NOT NULL,
    "campusId" text,
    location text,
    "onlineUrl" text,
    capacity integer,
    tags text[] DEFAULT ARRAY[]::text[],
    "checkinMethod" public."CheckinMethod" DEFAULT 'QR'::public."CheckinMethod" NOT NULL,
    "checkinSecret" text NOT NULL,
    "checkinCode" text NOT NULL,
    "badgeId" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "cancelledAt" timestamp(3) without time zone
);


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notifications (
    id text NOT NULL,
    "userId" text NOT NULL,
    type public."NotificationType" NOT NULL,
    payload jsonb DEFAULT '{}'::jsonb NOT NULL,
    "readAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: posts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.posts (
    id text NOT NULL,
    "authorId" text NOT NULL,
    "spaceId" text,
    "eventId" text,
    type public."PostType" DEFAULT 'POST'::public."PostType" NOT NULL,
    body text NOT NULL,
    media jsonb DEFAULT '[]'::jsonb NOT NULL,
    meta jsonb DEFAULT '{}'::jsonb NOT NULL,
    "isAnonymous" boolean DEFAULT false NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "editedAt" timestamp(3) without time zone,
    "deletedAt" timestamp(3) without time zone
);


--
-- Name: reactions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reactions (
    id text NOT NULL,
    "userId" text NOT NULL,
    "postId" text NOT NULL,
    kind public."ReactionKind" NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: space_members; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.space_members (
    id text NOT NULL,
    "spaceId" text NOT NULL,
    "userId" text NOT NULL,
    role public."MemberRole" DEFAULT 'MEMBER'::public."MemberRole" NOT NULL,
    status public."MemberStatus" DEFAULT 'ACTIVE'::public."MemberStatus" NOT NULL,
    "joinedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: spaces; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.spaces (
    id text NOT NULL,
    type public."SpaceType" NOT NULL,
    "forumMode" boolean DEFAULT false NOT NULL,
    "allowAnonymous" boolean DEFAULT false NOT NULL,
    name text NOT NULL,
    slug text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    "campusId" text,
    category text,
    "courseCode" text,
    visibility public."SpaceVisibility" DEFAULT 'PUBLIC'::public."SpaceVisibility" NOT NULL,
    "joinPolicy" public."JoinPolicy" DEFAULT 'OPEN'::public."JoinPolicy" NOT NULL,
    verified boolean DEFAULT false NOT NULL,
    accent text DEFAULT '#1C3FAA'::text NOT NULL,
    "avatarUrl" text,
    "bannerUrl" text,
    "createdById" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: user_badges; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_badges (
    id text NOT NULL,
    "userId" text NOT NULL,
    "badgeId" text NOT NULL,
    "sourceEventId" text,
    "earnedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    pinned boolean DEFAULT false NOT NULL,
    "pinOrder" integer
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id text NOT NULL,
    email text NOT NULL,
    "passwordHash" text NOT NULL,
    "emailVerified" boolean DEFAULT false NOT NULL,
    role public."UserRole" DEFAULT 'STUDENT'::public."UserRole" NOT NULL,
    "birthYear" integer NOT NULL,
    "verifyCodeHash" text,
    "verifyCodeExpires" timestamp(3) without time zone,
    "verifyAttempts" integer DEFAULT 0 NOT NULL,
    username text NOT NULL,
    "displayName" text NOT NULL,
    pronouns text,
    bio text,
    "avatarUrl" text,
    "bannerUrl" text,
    "campusId" text,
    major text,
    "classYear" integer,
    interests text[] DEFAULT ARRAY[]::text[],
    theme jsonb DEFAULT '{"accent": "#1C3FAA", "preset": "subway", "pattern": "none"}'::jsonb NOT NULL,
    visibility public."Visibility" DEFAULT 'CUNY'::public."Visibility" NOT NULL,
    "wallPolicy" public."WallPolicy" DEFAULT 'OPEN'::public."WallPolicy" NOT NULL,
    serial text NOT NULL,
    onboarded boolean DEFAULT false NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: wall_notes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.wall_notes (
    id text NOT NULL,
    "profileUserId" text NOT NULL,
    "authorId" text NOT NULL,
    body text NOT NULL,
    color text,
    status public."NoteStatus" DEFAULT 'VISIBLE'::public."NoteStatus" NOT NULL,
    pinned boolean DEFAULT false NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Data for Name: _prisma_migrations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public._prisma_migrations (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count) FROM stdin;
471a48fc-5972-4104-952e-5b9f4513c97d	0596ef3700cbe6c164bcfe4c37dca41aadc890c4fcac0a7c942b21dc282a10fe	2026-12-05 05:39:42.616717-05	20261204000000_init	\N	\N	2026-12-05 05:39:42.556785-05	1
\.


--
-- Data for Name: badges; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.badges (id, slug, name, description, type, art, "createdAt") FROM stdin;
cmxaa6ehb000pdorcsdeqkdvr	first-post	First Signal	Published your first post on Planet CUNY.	ACHIEVEMENT	{"color": "#F5C518", "glyph": "01", "label": "First Signal", "shape": "stamp"}	2026-12-05 10:39:43.823
cmxaa6ehd000qdorcshc1zjen	explorer	Campus Hopper	Checked in to events at 3 different CUNY campuses.	ACHIEVEMENT	{"color": "#9B3FB5", "glyph": "3X", "label": "Campus Hopper", "shape": "ticket"}	2026-12-05 10:39:43.825
cmxaa6ehd000rdorcx86w8uj1	social-butterfly	Regular Rider	Checked in to 5 events.	ACHIEVEMENT	{"color": "#E8432E", "glyph": "5", "label": "Regular Rider", "shape": "pin"}	2026-12-05 10:39:43.826
cmxaa6ehe000sdorcf241bacg	club-officer	Club Officer	Serves as an admin, editor or moderator of a club space.	ROLE	{"color": "#1C3FAA", "glyph": "CO", "label": "Club Officer", "shape": "patch"}	2026-12-05 10:39:43.826
cmxaa6eji0028dorckezg2vrx	event-seed-live	Hack Night: Build a Bot	Checked in at Hack Night: Build a Bot.	EVENT	{"color": "#1C3FAA", "glyph": "HN", "label": "Hack Night", "shape": "stamp"}	2026-12-05 10:39:43.902
cmxaa6ejl002adorcgcdw7ayy	event-seed-today	Scholarship Essay Clinic	Checked in at Scholarship Essay Clinic.	EVENT	{"color": "#F5C518", "glyph": "SE", "label": "Essay Clinic", "shape": "ticket"}	2026-12-05 10:39:43.905
cmxaa6ejn002cdorc6svge7r3	event-seed-tomorrow	Playtest Night	Checked in at Playtest Night.	EVENT	{"color": "#E8432E", "glyph": "PT", "label": "Playtest Night", "shape": "patch"}	2026-12-05 10:39:43.907
cmxaa6ejp002edorcs3rqqqoz	event-seed-twodays	CSC 220 Midterm Review	Checked in at CSC 220 Midterm Review.	EVENT	{"color": "#138A4A", "glyph": "220", "label": "Midterm Review", "shape": "pin"}	2026-12-05 10:39:43.909
cmxaa6ejr002gdorcvvei0g0i	event-seed-past	Intro to Git Workshop	Checked in at Intro to Git Workshop.	EVENT	{"color": "#8B8E91", "glyph": "GIT", "label": "Intro to Git", "shape": "stamp"}	2026-12-05 10:39:43.911
\.


--
-- Data for Name: campuses; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.campuses (id, code, name, "shortName", borough, type) FROM stdin;
cmxaa6eh80000dorc0zwndnwa	BAR	Baruch College	Baruch	MANHATTAN	SENIOR
cmxaa6eh80001dorcapfkvcnt	BKC	Brooklyn College	Brooklyn	BROOKLYN	SENIOR
cmxaa6eh80002dorc8g66h8o3	CCNY	The City College of New York	City College	MANHATTAN	SENIOR
cmxaa6eh80003dorcukpidmb4	CSI	College of Staten Island	Staten Island	STATEN_ISLAND	SENIOR
cmxaa6eh80004dorc99jsd0hv	HTR	Hunter College	Hunter	MANHATTAN	SENIOR
cmxaa6eh80005dorcth9wouyu	JJ	John Jay College of Criminal Justice	John Jay	MANHATTAN	SENIOR
cmxaa6eh80006dorcnzte5u46	LEH	Lehman College	Lehman	BRONX	SENIOR
cmxaa6eh80007dorcpam68ndh	MEC	Medgar Evers College	Medgar Evers	BROOKLYN	SENIOR
cmxaa6eh80008dorcyp58svgl	CTY	New York City College of Technology	City Tech	BROOKLYN	SENIOR
cmxaa6eh80009dorctwsy6p0w	QC	Queens College	Queens College	QUEENS	SENIOR
cmxaa6eh8000adorc832azum3	YRK	York College	York	QUEENS	SENIOR
cmxaa6eh8000bdorcqh8jsaxz	BMCC	Borough of Manhattan Community College	BMCC	MANHATTAN	COMMUNITY
cmxaa6eh8000cdorcdgkpq2ca	BCC	Bronx Community College	Bronx CC	BRONX	COMMUNITY
cmxaa6eh8000ddorcd5ofia0b	GUT	Guttman Community College	Guttman	MANHATTAN	COMMUNITY
cmxaa6eh8000edorcqocqt80n	HOS	Hostos Community College	Hostos	BRONX	COMMUNITY
cmxaa6eh8000fdorchqoqcj4o	KBCC	Kingsborough Community College	Kingsborough	BROOKLYN	COMMUNITY
cmxaa6eh8000gdorcey7wb3n1	LAG	LaGuardia Community College	LaGuardia	QUEENS	COMMUNITY
cmxaa6eh8000hdorc3ccqmi6j	QCC	Queensborough Community College	Queensborough	QUEENS	COMMUNITY
cmxaa6eh8000idorc0ukgd4hl	GC	The Graduate Center	Graduate Center	MANHATTAN	GRADUATE
cmxaa6eh8000jdorcyrnq0k6g	JRN	Craig Newmark Graduate School of Journalism	Newmark Journalism	MANHATTAN	GRADUATE
cmxaa6eh8000kdorc5t3rdin2	LAW	CUNY School of Law	CUNY Law	QUEENS	PROFESSIONAL
cmxaa6eh8000ldorcyj2uww3w	SPH	Graduate School of Public Health and Health Policy	Public Health	MANHATTAN	GRADUATE
cmxaa6eh8000mdorc34p8wvyf	SLU	School of Labor and Urban Studies	Labor and Urban Studies	MANHATTAN	PROFESSIONAL
cmxaa6eh8000ndorcrw18ry0y	SPS	School of Professional Studies	Professional Studies	MANHATTAN	PROFESSIONAL
cmxaa6eh8000odorcm7ti4dcn	MHC	Macaulay Honors College	Macaulay Honors	MANHATTAN	HONORS
\.


--
-- Data for Name: card_saves; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.card_saves (id, "userId", "savedUserId", "metAtEventId", "savedAt") FROM stdin;
cmxaa6eko005vdorc3blh88c9	cmxaa6eiz000udorcoqg44okr	cmxaa6ej50010dorc3d19wewi	cmxaa6ejq002fdorcy7qh0vzk	2026-12-03 00:00:00
cmxaa6ekp005xdorc5fnheyyv	cmxaa6ej2000wdorclma8glft	cmxaa6ej3000ydorcmwzuht4e	\N	2026-11-27 10:39:43.752
\.


--
-- Data for Name: comments; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.comments (id, "postId", "authorId", "parentId", body, "isAnonymous", "createdAt", "deletedAt") FROM stdin;
cmxaa6ekf0055dorcocghr7cd	cmxaa6ek3003kdorcwu0kuo4m	cmxaa6ej2000wdorclma8glft	\N	Draw it with three pointers: prev, current, next. It clicked for me on paper first.	f	2026-12-05 08:39:43.752	\N
cmxaa6ekg0057dorc81q7ieqt	cmxaa6ek3003kdorcwu0kuo4m	cmxaa6eiz000udorcoqg44okr	cmxaa6ekf0055dorcocghr7cd	Paper first. Noted. Thank you!	f	2026-12-05 08:59:43.752	\N
cmxaa6ekh0059dorc4jlogp8y	cmxaa6ek3003kdorcwu0kuo4m	cmxaa6ej50010dorc3d19wewi	\N	The trick is saving next before you overwrite the pointer.	f	2026-12-05 09:09:43.752	\N
cmxaa6eki005bdorcfetg2guo	cmxaa6ek4003mdorc2eq5uook	cmxaa6eiz000udorcoqg44okr	\N	Agree. Window functions came up in two of my interviews.	f	2026-12-04 14:39:43.752	\N
cmxaa6eki005ddorcfsnwjaj2	cmxaa6eka0046dorcm0t0c33w	cmxaa6ej3000ydorcmwzuht4e	\N	Audio helps me: recorded lectures or reading flashcards out loud in my head. Eyes on the horizon.	f	2026-12-05 05:39:43.752	\N
cmxaa6ekj005fdorcnuk98jk6	cmxaa6eka0046dorcm0t0c33w	cmxaa6ej2000wdorclma8glft	cmxaa6eki005ddorcfsnwjaj2	Same. Also sitting facing forward makes a big difference.	t	2026-12-05 06:39:43.752	\N
cmxaa6ekj005hdorcsagzenlx	cmxaa6ek90040dorc57vpunp2	cmxaa6eiz000udorcoqg44okr	\N	Are any of these open to CS majors doing bioinformatics?	f	2026-12-03 18:39:43.752	\N
cmxaa6ekk005jdorc94wpaxg2	cmxaa6ekc004cdorc1a5fwaod	cmxaa6eiz000udorcoqg44okr	\N	The announcement voice is too accurate.	f	2026-12-02 10:39:43.752	\N
\.


--
-- Data for Name: connections; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.connections (id, "requesterId", "addresseeId", status, "createdAt", "respondedAt") FROM stdin;
cmxaa6ekk005ldorcqx953nba	cmxaa6eiz000udorcoqg44okr	cmxaa6ej2000wdorclma8glft	ACCEPTED	2026-11-25 10:39:43.752	2026-11-26 10:39:43.752
cmxaa6ekm005ndorcn9ff83sq	cmxaa6ej3000ydorcmwzuht4e	cmxaa6eiz000udorcoqg44okr	ACCEPTED	2026-11-25 10:39:43.752	2026-11-26 10:39:43.752
cmxaa6ekm005pdorcynu8ai6f	cmxaa6ej2000wdorclma8glft	cmxaa6ej3000ydorcmwzuht4e	ACCEPTED	2026-11-25 10:39:43.752	2026-11-26 10:39:43.752
cmxaa6ekn005rdorcpjco2q97	cmxaa6ej50010dorc3d19wewi	cmxaa6ej3000ydorcmwzuht4e	ACCEPTED	2026-11-25 10:39:43.752	2026-11-26 10:39:43.752
cmxaa6ekn005tdorc4ocyml63	cmxaa6ej50010dorc3d19wewi	cmxaa6eiz000udorcoqg44okr	PENDING	2026-11-25 10:39:43.752	\N
\.


--
-- Data for Name: event_checkins; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.event_checkins (id, "eventId", "userId", method, "checkedInAt") FROM stdin;
cmxaa6eju002udorcit3t01vf	cmxaa6ejq002fdorcy7qh0vzk	cmxaa6eiz000udorcoqg44okr	QR	2026-12-02 23:02:00
cmxaa6ejw002ydorcakosjl28	cmxaa6ejq002fdorcy7qh0vzk	cmxaa6ej2000wdorclma8glft	QR	2026-12-02 23:05:00
cmxaa6ejx0032dorc64atcavw	cmxaa6ejq002fdorcy7qh0vzk	cmxaa6ej3000ydorcmwzuht4e	QR	2026-12-02 23:11:00
cmxaa6ejy0036dorcnhahpb8x	cmxaa6ejq002fdorcy7qh0vzk	cmxaa6ej50010dorc3d19wewi	QR	2026-12-02 23:20:00
cmxaa6ek0003adorc0pr25q4g	cmxaa6eji0027dorco16g5ryr	cmxaa6ej3000ydorcmwzuht4e	QR	2026-12-05 10:14:43.752
cmxaa6ek1003edorcv388mcgg	cmxaa6eji0027dorco16g5ryr	cmxaa6ej50010dorc3d19wewi	QR	2026-12-05 10:27:43.752
\.


--
-- Data for Name: event_rsvps; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.event_rsvps (id, "eventId", "userId", status, "createdAt") FROM stdin;
cmxaa6ejs002hdorco7omm8nf	cmxaa6eji0027dorco16g5ryr	cmxaa6ej3000ydorcmwzuht4e	GOING	2026-12-05 10:39:43.913
cmxaa6ejs002idorcdfiaanl0	cmxaa6eji0027dorco16g5ryr	cmxaa6ej50010dorc3d19wewi	GOING	2026-12-05 10:39:43.913
cmxaa6ejs002jdorc69rm1dnc	cmxaa6eji0027dorco16g5ryr	cmxaa6ej2000wdorclma8glft	INTERESTED	2026-12-05 10:39:43.913
cmxaa6ejs002kdorccuv0u0uy	cmxaa6ejl0029dorcn8tow31p	cmxaa6eiz000udorcoqg44okr	GOING	2026-12-05 10:39:43.913
cmxaa6ejs002ldorcsscd5b5g	cmxaa6ejl0029dorcn8tow31p	cmxaa6ej3000ydorcmwzuht4e	GOING	2026-12-05 10:39:43.913
cmxaa6ejs002mdorcon7mwm9g	cmxaa6ejl0029dorcn8tow31p	cmxaa6ej50010dorc3d19wewi	INTERESTED	2026-12-05 10:39:43.913
cmxaa6ejs002odorcf36fcrrp	cmxaa6ejn002bdorctax3y3xk	cmxaa6ej2000wdorclma8glft	INTERESTED	2026-12-05 10:39:43.913
cmxaa6ejs002pdorck6v87p4e	cmxaa6ejp002ddorcv4uru2uw	cmxaa6ej3000ydorcmwzuht4e	GOING	2026-12-05 10:39:43.913
cmxaa6ejs002qdorcsgfr93xs	cmxaa6ejq002fdorcy7qh0vzk	cmxaa6ej2000wdorclma8glft	GOING	2026-12-05 10:39:43.913
cmxaa6ejs002rdorcdlv968m2	cmxaa6ejq002fdorcy7qh0vzk	cmxaa6ej3000ydorcmwzuht4e	GOING	2026-12-05 10:39:43.913
cmxaa6ejs002sdorcuzunupmx	cmxaa6ejq002fdorcy7qh0vzk	cmxaa6ej50010dorc3d19wewi	GOING	2026-12-05 10:39:43.913
\.


--
-- Data for Name: events; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.events (id, "spaceId", "createdById", title, description, "startsAt", "endsAt", "campusId", location, "onlineUrl", capacity, tags, "checkinMethod", "checkinSecret", "checkinCode", "badgeId", "createdAt", "cancelledAt") FROM stdin;
cmxaa6eji0027dorco16g5ryr	cmxaa6ej90018dorcs86nd81y	cmxaa6eiz000udorcoqg44okr	Hack Night: Build a Bot	Pair up and build a small bot in 2 hours. Beginners welcome; mentors on site. Pizza at 7.	2026-12-05 10:09:43.752	2026-12-05 12:09:43.752	cmxaa6eh80004dorc99jsd0hv	Hunter North, Room 1001	\N	60	{hackathon,free-food,cs}	QR	a3510143abea3cfedccff9d3db65a69cf90762688ec67b440d950e3fe84d5b1e	290177	cmxaa6eji0028dorckezg2vrx	2026-11-25 10:39:43.752	\N
cmxaa6ejl0029dorcn8tow31p	cmxaa6ejc001jdorcs992njz1	cmxaa6ej2000wdorclma8glft	Scholarship Essay Clinic	Bring a draft (or a blank page). Peer reviewers help you tighten your personal statement.	2026-12-05 12:39:00	2026-12-05 14:09:00	cmxaa6eh80000dorc0zwndnwa	Newman Vertical Campus, Room 14-220	\N	25	{scholarships,writing}	CODE	e302fd6d3389c49ec20470b7091aedb24225e158a8d3e1671e370c74a180003e	234965	cmxaa6ejl002adorcgcdw7ayy	2026-11-26 10:39:43.752	\N
cmxaa6ejn002bdorctax3y3xk	cmxaa6ejg0023dorcr0u4oblc	cmxaa6ej50010dorc3d19wewi	Playtest Night	Bring a build, a paper prototype or just your opinions. Controllers and snacks provided.	2026-12-06 23:00:00	2026-12-07 01:30:00	cmxaa6eh80008dorcyp58svgl	Namm Hall, Room 1001	\N	\N	{games,free-food}	CODE	a3c63bedca6f8a4be662b913d77ccbc43596f368dce6d86a0ddf6d4f7f6a391b	469894	cmxaa6ejn002cdorc6svge7r3	2026-11-27 10:39:43.752	\N
cmxaa6ejp002ddorcv4uru2uw	cmxaa6ejd001qdorc9q39041r	cmxaa6eiz000udorcoqg44okr	CSC 220 Midterm Review	Walk through the practice midterm together. Linked lists, stacks, queues and Big-O.	2026-12-07 21:00:00	2026-12-07 23:00:00	cmxaa6eh80004dorc99jsd0hv	Hunter West, Room 711	\N	12	{study,cs}	BUTTON	daaa85dad701baa23965377a87bd4e439817ebfe9f86923129a855e1c0bb33e0	809033	cmxaa6ejp002edorcs3rqqqoz	2026-11-28 10:39:43.752	\N
cmxaa6ejq002fdorcy7qh0vzk	cmxaa6ej90018dorcs86nd81y	cmxaa6eiz000udorcoqg44okr	Intro to Git Workshop	Commits, branches and pull requests without the panic. Laptops required.	2026-12-02 23:00:00	2026-12-03 01:00:00	cmxaa6eh80004dorc99jsd0hv	Hunter North, Room 1001	\N	40	{workshop,cs}	QR	c55f586bcc0b3bf68e43df6e4973c2c819e9ab169142392e01f0477c36b80818	030730	cmxaa6ejr002gdorcvvei0g0i	2026-11-29 10:39:43.752	\N
\.


--
-- Data for Name: notifications; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.notifications (id, "userId", type, payload, "readAt", "createdAt") FROM stdin;
cmxaa6el2006mdorcd1hgaqp0	cmxaa6eiz000udorcoqg44okr	CONNECTION_REQUEST	{"link": "/connections", "actor": {"id": "cmxaa6ej50010dorc3d19wewi", "accent": "#FF6319", "campus": {"code": "CTY", "name": "New York City College of Technology", "type": "SENIOR", "borough": "BROOKLYN", "shortName": "City Tech"}, "pronouns": "he/they", "username": "leo", "avatarUrl": null, "displayName": "Leo Brandt"}, "message": "Leo Brandt wants to connect"}	\N	2026-12-05 07:39:43.752
cmxaa6el2006ndorcuyfgy115	cmxaa6eiz000udorcoqg44okr	SPACE_JOIN_REQUEST	{"link": "/s/csc-220-study-squad/members?status=PENDING", "actor": {"id": "cmxaa6ej50010dorc3d19wewi", "accent": "#FF6319", "campus": {"code": "CTY", "name": "New York City College of Technology", "type": "SENIOR", "borough": "BROOKLYN", "shortName": "City Tech"}, "pronouns": "he/they", "username": "leo", "avatarUrl": null, "displayName": "Leo Brandt"}, "message": "Leo Brandt asked to join CSC 220 Study Squad"}	\N	2026-12-05 08:39:43.752
cmxaa6el2006odorckc9ygzxh	cmxaa6eiz000udorcoqg44okr	POST_COMMENT	{"link": "/posts/cmxaa6ek3003kdorcwu0kuo4m", "actor": {"id": "cmxaa6ej2000wdorclma8glft", "accent": "#F5C518", "campus": {"code": "BAR", "name": "Baruch College", "type": "SENIOR", "borough": "MANHATTAN", "shortName": "Baruch"}, "pronouns": "he/him", "username": "dev", "avatarUrl": null, "displayName": "Dev Raman"}, "postId": "cmxaa6ek3003kdorcwu0kuo4m", "message": "Dev Raman commented on your post"}	\N	2026-12-05 08:39:43.752
cmxaa6el2006pdorc8ehevbm5	cmxaa6eiz000udorcoqg44okr	WALL_NOTE	{"link": "/u/maya#wall", "actor": {"id": "cmxaa6ej3000ydorcmwzuht4e", "accent": "#9B3FB5", "campus": {"code": "QC", "name": "Queens College", "type": "SENIOR", "borough": "QUEENS", "shortName": "Queens College"}, "pronouns": "she/they", "username": "amara", "avatarUrl": null, "displayName": "Amara Okoye"}, "message": "Amara Okoye left a note on your wall"}	2026-12-04 10:39:43.752	2026-12-03 10:39:43.752
cmxaajcvd000hdotcydf469d0	cmxaa6ej50010dorc3d19wewi	SPACE_JOIN_APPROVED	{"link": "/s/csc-220-study-squad", "space": {"id": "cmxaa6ejd001qdorc9q39041r", "name": "CSC 220 Study Squad", "slug": "csc-220-study-squad", "type": "GROUP", "accent": "#138A4A", "campus": {"code": "HTR", "name": "Hunter College", "type": "SENIOR", "borough": "MANHATTAN", "shortName": "Hunter"}, "verified": false, "avatarUrl": null, "forumMode": false}, "message": "Your request to join CSC 220 Study Squad was approved"}	\N	2026-12-05 10:49:48.266
\.


--
-- Data for Name: posts; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.posts (id, "authorId", "spaceId", "eventId", type, body, media, meta, "isAnonymous", "createdAt", "editedAt", "deletedAt") FROM stdin;
cmxaa6ek2003idorcxsdnavmy	cmxaa6eiz000udorcoqg44okr	\N	\N	POST	Hello Planet CUNY! CS at Hunter, looking for people to build things with. Say hi on my wall.	[]	{}	f	2026-11-15 10:39:43.752	\N	\N
cmxaa6ek3003kdorcwu0kuo4m	cmxaa6eiz000udorcoqg44okr	cmxaa6ej60012dorc4cbw7y72	\N	POST	Anyone else on the CSC 220 linked list set? The in-place reversal question is breaking my brain. Happy to compare approaches (ideas only, no code sharing).	[]	{}	f	2026-12-05 07:39:43.752	\N	\N
cmxaa6ek4003mdorc2eq5uook	cmxaa6ej2000wdorclma8glft	cmxaa6ej60012dorc4cbw7y72	\N	POST	Hot take: learn SQL before any ORM. My finance internship interviews asked more SQL than Python.	[]	{}	f	2026-12-04 08:39:43.752	\N	\N
cmxaa6ek5003odorc7g31h3zm	cmxaa6ej50010dorc3d19wewi	cmxaa6ej60012dorc4cbw7y72	\N	POST	What do recruiters actually look at in a portfolio site? Mine is a single page with three game jam builds.	[]	{}	f	2026-12-03 10:39:43.752	\N	\N
cmxaa6ek5003qdorcet2z80wi	cmxaa6eiz000udorcoqg44okr	cmxaa6ej90018dorcs86nd81y	cmxaa6eji0027dorco16g5ryr	EVENT_SHARE	Hack Night is live in Hunter North 1001. Pizza at 7. Check in at the door with the QR on the screen.	[]	{}	f	2026-12-05 10:11:43.752	\N	\N
cmxaa6ek6003sdorcy89zwvet	cmxaa6eiz000udorcoqg44okr	cmxaa6ej90018dorcs86nd81y	\N	POST	Thanks to everyone who came to Intro to Git. Slides and the cheat sheet are pinned in the club drive.	[]	{}	f	2026-12-03 10:39:43.752	\N	\N
cmxaa6ek7003udorcrc51jndw	cmxaa6ej2000wdorclma8glft	cmxaa6eja001edorcdavalu8m	\N	LOST_FOUND	Found: a blue water bottle with a Mets sticker. Turned it in to the library front desk.	[]	{"lostFound": {"status": "FOUND", "location": "Newman Library, 7th floor"}}	f	2026-12-05 05:39:43.752	\N	\N
cmxaa6ek7003wdorcc5cpelyk	cmxaa6eiz000udorcoqg44okr	cmxaa6eja001edorcdavalu8m	\N	LOST_FOUND	Lost: black earbuds case near the Lexington entrance on Tuesday afternoon. Reward is eternal gratitude.	[]	{"lostFound": {"status": "LOST", "location": "Lexington Ave entrance"}}	f	2026-12-04 04:39:43.752	\N	\N
cmxaa6ek8003ydorco1bw5gwg	cmxaa6ej2000wdorclma8glft	cmxaa6ejc001jdorcs992njz1	\N	SCHOLARSHIP	Deadline alert: a $2,500 community service scholarship closes next week. One short essay and one recommendation.	[]	{"scholarship": {"amount": "$2,500", "deadline": "2026-12-13"}}	f	2026-12-05 03:39:43.752	\N	\N
cmxaa6ek90040dorc57vpunp2	cmxaa6ej3000ydorcmwzuht4e	cmxaa6ejc001jdorcs992njz1	\N	SCHOLARSHIP	Pre-health students: several summer research programs pay a stipend. We collected the ones open to sophomores. Ask questions below.	[]	{"scholarship": {"amount": "Paid stipend", "deadline": "2026-12-25"}}	f	2026-12-03 10:39:43.752	\N	\N
cmxaa6ek90042dorcx1u39gc5	cmxaa6ej2000wdorclma8glft	cmxaa6ejc001jdorcs992njz1	cmxaa6ejl0029dorcn8tow31p	EVENT_SHARE	Essay Clinic is later today at Baruch. Drafts welcome, blank pages also welcome.	[]	{}	f	2026-12-05 06:39:43.752	\N	\N
cmxaa6eka0044dorcl3igrpza	cmxaa6eiz000udorcoqg44okr	cmxaa6ejd001qdorc9q39041r	\N	POST	Midterm review is in two days at 4. Bring the practice midterm; I booked West 711.	[]	{}	f	2026-12-05 01:39:43.752	\N	\N
cmxaa6eka0046dorcm0t0c33w	cmxaa6ej50010dorc3d19wewi	cmxaa6ejf001wdorce66xfkkb	\N	POST	Midterms plus a two-hour commute each way is a lot. How do you study on the train without feeling sick?	[]	{}	t	2026-12-05 04:39:43.752	\N	\N
cmxaa6ekb0048dorcvm2ucmvd	cmxaa6ej3000ydorcmwzuht4e	cmxaa6ejf001wdorce66xfkkb	\N	POST	Reminder: most campuses have free counseling. You do not need to be in crisis to book a session.	[]	{}	f	2026-12-02 10:39:43.752	\N	\N
cmxaa6ekb004adorcd30ixoe7	cmxaa6ej50010dorc3d19wewi	cmxaa6ejg0023dorcr0u4oblc	cmxaa6ejn002bdorctax3y3xk	EVENT_SHARE	Playtest Night is tomorrow. Bring a build, a paper prototype or just your opinions.	[]	{}	f	2026-12-05 00:39:43.752	\N	\N
cmxaa6ekc004cdorc1a5fwaod	cmxaa6ej50010dorc3d19wewi	\N	\N	POST	Just shipped my first jam game: a 90-second subway delay simulator. You are welcome.	[]	{}	f	2026-12-01 10:39:43.752	\N	\N
cmxaa6ekd004edorcyk6saq99	cmxaa6ej3000ydorcmwzuht4e	\N	\N	POST	Survived orgo lab. Celebrating with a bacon egg and cheese.	[]	{}	f	2026-12-04 12:39:43.752	\N	\N
cmxaai9un000ddotcbwdixl5m	cmxaa6eiz000udorcoqg44okr	cmxaai4xp0009dotc8k030puw	\N	POST	hi	[]	{}	f	2026-12-05 10:48:57.695	\N	\N
\.


--
-- Data for Name: reactions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.reactions (id, "userId", "postId", kind, "createdAt") FROM stdin;
cmxaa6ekd004fdorcp4nrtbe3	cmxaa6ej2000wdorclma8glft	cmxaa6ek3003kdorcwu0kuo4m	UP	2026-12-05 10:39:43.934
cmxaa6ekd004gdorc6rrcqnwb	cmxaa6ej50010dorc3d19wewi	cmxaa6ek3003kdorcwu0kuo4m	UP	2026-12-05 10:39:43.934
cmxaa6ekd004hdorcxpnr0sf0	cmxaa6ej3000ydorcmwzuht4e	cmxaa6ek3003kdorcwu0kuo4m	LIKE	2026-12-05 10:39:43.934
cmxaa6ekd004idorc0nbloosl	cmxaa6eiz000udorcoqg44okr	cmxaa6ek4003mdorc2eq5uook	UP	2026-12-05 10:39:43.934
cmxaa6ekd004jdorcj13a968t	cmxaa6ej50010dorc3d19wewi	cmxaa6ek4003mdorc2eq5uook	DOWN	2026-12-05 10:39:43.934
cmxaa6ekd004kdorctihcwsr0	cmxaa6ej3000ydorcmwzuht4e	cmxaa6ek4003mdorc2eq5uook	LIKE	2026-12-05 10:39:43.934
cmxaa6ekd004ldorcts1vp20o	cmxaa6eiz000udorcoqg44okr	cmxaa6ek5003odorc7g31h3zm	UP	2026-12-05 10:39:43.934
cmxaa6ekd004mdorcemubbme8	cmxaa6ej2000wdorclma8glft	cmxaa6ek5003odorc7g31h3zm	UP	2026-12-05 10:39:43.934
cmxaa6ekd004ndorc6v3rssl9	cmxaa6ej2000wdorclma8glft	cmxaa6ek5003qdorcet2z80wi	LIKE	2026-12-05 10:39:43.934
cmxaa6ekd004odorc99ltd1ld	cmxaa6ej3000ydorcmwzuht4e	cmxaa6ek5003qdorcet2z80wi	LIKE	2026-12-05 10:39:43.934
cmxaa6ekd004pdorc43ij74o8	cmxaa6ej50010dorc3d19wewi	cmxaa6ek5003qdorcet2z80wi	LIKE	2026-12-05 10:39:43.934
cmxaa6ekd004qdorcnhnfzzsu	cmxaa6eiz000udorcoqg44okr	cmxaa6ek7003udorcrc51jndw	LIKE	2026-12-05 10:39:43.934
cmxaa6ekd004rdorcm9ljaecy	cmxaa6eiz000udorcoqg44okr	cmxaa6ek8003ydorco1bw5gwg	LIKE	2026-12-05 10:39:43.934
cmxaa6ekd004sdorcqy35l5so	cmxaa6ej3000ydorcmwzuht4e	cmxaa6ek8003ydorco1bw5gwg	LIKE	2026-12-05 10:39:43.934
cmxaa6ekd004tdorc7de03uv8	cmxaa6ej50010dorc3d19wewi	cmxaa6ek8003ydorco1bw5gwg	LIKE	2026-12-05 10:39:43.934
cmxaa6ekd004udorc5eyvo6ck	cmxaa6eiz000udorcoqg44okr	cmxaa6ek90040dorc57vpunp2	LIKE	2026-12-05 10:39:43.934
cmxaa6ekd004vdorcleh2q71g	cmxaa6eiz000udorcoqg44okr	cmxaa6eka0046dorcm0t0c33w	UP	2026-12-05 10:39:43.934
cmxaa6ekd004wdorc6q4lt193	cmxaa6ej3000ydorcmwzuht4e	cmxaa6eka0046dorcm0t0c33w	UP	2026-12-05 10:39:43.934
cmxaa6ekd004xdorc0dbwktuv	cmxaa6ej2000wdorclma8glft	cmxaa6eka0046dorcm0t0c33w	UP	2026-12-05 10:39:43.934
cmxaa6ekd004ydorcp6nmqc1s	cmxaa6ej50010dorc3d19wewi	cmxaa6ekb0048dorcvm2ucmvd	UP	2026-12-05 10:39:43.934
cmxaa6ekd004zdorc0heqnwzn	cmxaa6eiz000udorcoqg44okr	cmxaa6ekb0048dorcvm2ucmvd	UP	2026-12-05 10:39:43.934
cmxaa6ekd0050dorc12bnnvf1	cmxaa6eiz000udorcoqg44okr	cmxaa6ekc004cdorc1a5fwaod	LIKE	2026-12-05 10:39:43.934
cmxaa6ekd0051dorc0hyqm378	cmxaa6ej3000ydorcmwzuht4e	cmxaa6ekc004cdorc1a5fwaod	LIKE	2026-12-05 10:39:43.934
cmxaa6ekd0052dorc3ozcaef6	cmxaa6ej2000wdorclma8glft	cmxaa6ekd004edorcyk6saq99	LIKE	2026-12-05 10:39:43.934
cmxaa6ekd0053dorc98dvrnyv	cmxaa6ej2000wdorclma8glft	cmxaa6ek2003idorcxsdnavmy	LIKE	2026-12-05 10:39:43.934
cmxaaft9p0001dotczo51v0hp	cmxaa6eiz000udorcoqg44okr	cmxaa6ek3003kdorcwu0kuo4m	LIKE	2026-12-05 10:47:02.893
cmxaafvw40005dotclgwjiu4z	cmxaa6eiz000udorcoqg44okr	cmxaa6ek3003kdorcwu0kuo4m	DOWN	2026-12-05 10:47:06.292
cmxaaibcw000fdotc22wxlfto	cmxaa6eiz000udorcoqg44okr	cmxaai9un000ddotcbwdixl5m	LIKE	2026-12-05 10:48:59.648
\.


--
-- Data for Name: space_members; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.space_members (id, "spaceId", "userId", role, status, "joinedAt") FROM stdin;
cmxaa6ej60014dorckozvemfo	cmxaa6ej60012dorc4cbw7y72	cmxaa6eiz000udorcoqg44okr	OWNER	ACTIVE	2026-11-10 10:39:43.752
cmxaa6ej60015dorc3s01yq6x	cmxaa6ej60012dorc4cbw7y72	cmxaa6ej2000wdorclma8glft	MEMBER	ACTIVE	2026-11-10 10:39:43.752
cmxaa6ej60016dorcweiri8dl	cmxaa6ej60012dorc4cbw7y72	cmxaa6ej50010dorc3d19wewi	MEMBER	ACTIVE	2026-11-10 10:39:43.752
cmxaa6ej9001adorckhx946e2	cmxaa6ej90018dorcs86nd81y	cmxaa6eiz000udorcoqg44okr	OWNER	ACTIVE	2026-11-10 10:39:43.752
cmxaa6ej9001bdorcoawhig4j	cmxaa6ej90018dorcs86nd81y	cmxaa6ej2000wdorclma8glft	FOLLOWER	ACTIVE	2026-11-10 10:39:43.752
cmxaa6ej9001cdorcrwpq10lq	cmxaa6ej90018dorcs86nd81y	cmxaa6ej50010dorc3d19wewi	FOLLOWER	ACTIVE	2026-11-10 10:39:43.752
cmxaa6eja001gdorc6mobx12x	cmxaa6eja001edorcdavalu8m	cmxaa6ej2000wdorclma8glft	OWNER	ACTIVE	2026-11-10 10:39:43.752
cmxaa6eja001hdorc2mizkmbz	cmxaa6eja001edorcdavalu8m	cmxaa6eiz000udorcoqg44okr	MEMBER	ACTIVE	2026-11-10 10:39:43.752
cmxaa6ejc001ldorcdy5hrjxn	cmxaa6ejc001jdorcs992njz1	cmxaa6ej2000wdorclma8glft	OWNER	ACTIVE	2026-11-10 10:39:43.752
cmxaa6ejc001mdorcxw64pv0a	cmxaa6ejc001jdorcs992njz1	cmxaa6ej3000ydorcmwzuht4e	EDITOR	ACTIVE	2026-11-10 10:39:43.752
cmxaa6ejc001ndorc39ykmedt	cmxaa6ejc001jdorcs992njz1	cmxaa6eiz000udorcoqg44okr	FOLLOWER	ACTIVE	2026-11-10 10:39:43.752
cmxaa6ejc001odorcaa8gyhbc	cmxaa6ejc001jdorcs992njz1	cmxaa6ej50010dorc3d19wewi	FOLLOWER	ACTIVE	2026-11-10 10:39:43.752
cmxaa6ejd001sdorc3xucoify	cmxaa6ejd001qdorc9q39041r	cmxaa6eiz000udorcoqg44okr	OWNER	ACTIVE	2026-11-10 10:39:43.752
cmxaa6ejd001tdorcjc7reaj2	cmxaa6ejd001qdorc9q39041r	cmxaa6ej3000ydorcmwzuht4e	MEMBER	ACTIVE	2026-11-10 10:39:43.752
cmxaa6ejf001ydorc7epv9639	cmxaa6ejf001wdorce66xfkkb	cmxaa6ej3000ydorcmwzuht4e	OWNER	ACTIVE	2026-11-10 10:39:43.752
cmxaa6ejf001zdorczxwgbemo	cmxaa6ejf001wdorce66xfkkb	cmxaa6eiz000udorcoqg44okr	MODERATOR	ACTIVE	2026-11-10 10:39:43.752
cmxaa6ejf0020dorcb4ka4sy3	cmxaa6ejf001wdorce66xfkkb	cmxaa6ej50010dorc3d19wewi	MEMBER	ACTIVE	2026-11-10 10:39:43.752
cmxaa6ejf0021dorcg0ovj08g	cmxaa6ejf001wdorce66xfkkb	cmxaa6ej2000wdorclma8glft	MEMBER	ACTIVE	2026-11-10 10:39:43.752
cmxaa6ejg0025dorctv1rzp6s	cmxaa6ejg0023dorcr0u4oblc	cmxaa6ej50010dorc3d19wewi	OWNER	ACTIVE	2026-11-10 10:39:43.752
cmxaa6ejg0026dorcelm3gda7	cmxaa6ejg0023dorcr0u4oblc	cmxaa6eiz000udorcoqg44okr	FOLLOWER	ACTIVE	2026-11-10 10:39:43.752
cmxaai4xp000bdotcybt5z59e	cmxaai4xp0009dotc8k030puw	cmxaa6eiz000udorcoqg44okr	OWNER	ACTIVE	2026-12-05 10:48:51.326
cmxaa6ejd001udorcpprpxi3u	cmxaa6ejd001qdorc9q39041r	cmxaa6ej50010dorc3d19wewi	MEMBER	ACTIVE	2026-11-10 10:39:43.752
\.


--
-- Data for Name: spaces; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.spaces (id, type, "forumMode", "allowAnonymous", name, slug, description, "campusId", category, "courseCode", visibility, "joinPolicy", verified, accent, "avatarUrl", "bannerUrl", "createdById", "createdAt") FROM stdin;
cmxaa6ej60012dorc4cbw7y72	GROUP	t	f	Computer Science	computer-science	Cross-CUNY forum for CS students: classes, projects, internships and debugging help.	\N	Academics	\N	PUBLIC	OPEN	f	#1C3FAA	\N	\N	cmxaa6eiz000udorcoqg44okr	2026-11-05 10:39:43.752
cmxaa6ej90018dorcs86nd81y	PAGE	f	f	Hunter CS Club	hunter-cs-club	Hack nights, workshops and interview prep for Hunter computer science students.	cmxaa6eh80004dorc99jsd0hv	Clubs	\N	PUBLIC	OPEN	t	#1C3FAA	\N	\N	cmxaa6eiz000udorcoqg44okr	2026-11-05 10:39:43.752
cmxaa6eja001edorcdavalu8m	GROUP	f	f	Baruch Lost & Found	baruch-lost-and-found	Lost something at Baruch? Found something? Post it here with where and when.	cmxaa6eh80000dorc0zwndnwa	Campus life	\N	PUBLIC	OPEN	f	#1C3FAA	\N	\N	cmxaa6ej2000wdorclma8glft	2026-11-05 10:39:43.752
cmxaa6ejc001jdorcs992njz1	PAGE	f	f	Scholarship Signal	scholarship-signal	Curated scholarships, fellowships and paid research programs open to CUNY students.	\N	Money	\N	PUBLIC	OPEN	t	#F5C518	\N	\N	cmxaa6ej2000wdorclma8glft	2026-11-05 10:39:43.752
cmxaa6ejd001qdorc9q39041r	GROUP	f	f	CSC 220 Study Squad	csc-220-study-squad	Small study group for CSC 220 (Data Structures). Weekly problem sets and midterm review.	cmxaa6eh80004dorc99jsd0hv	Study groups	CSC 220	PRIVATE	REQUEST	f	#138A4A	\N	\N	cmxaa6eiz000udorcoqg44okr	2026-11-05 10:39:43.752
cmxaa6ejf001wdorce66xfkkb	GROUP	t	t	Wellness Check-In	wellness-check-in	A kind corner for stress, burnout and balance. Anonymous posts are welcome here.	\N	Wellness	\N	PUBLIC	OPEN	f	#138A4A	\N	\N	cmxaa6ej3000ydorcmwzuht4e	2026-11-05 10:39:43.752
cmxaa6ejg0023dorcr0u4oblc	PAGE	f	f	City Tech Game Dev Guild	city-tech-game-dev-guild	Game jams, playtests and portfolio nights at City Tech. All engines welcome.	cmxaa6eh80008dorcyp58svgl	Clubs	\N	PUBLIC	OPEN	f	#E8432E	\N	\N	cmxaa6ej50010dorc3d19wewi	2026-11-05 10:39:43.752
cmxaai4xp0009dotc8k030puw	GROUP	f	f	ftystry	ftystry	strfyusrty	\N	\N	\N	PUBLIC	OPEN	f	#1C3FAA	\N	\N	cmxaa6eiz000udorcoqg44okr	2026-12-05 10:48:51.326
\.


--
-- Data for Name: user_badges; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.user_badges (id, "userId", "badgeId", "sourceEventId", "earnedAt", pinned, "pinOrder") FROM stdin;
cmxaa6ejx0030dorcog2sd232	cmxaa6ej2000wdorclma8glft	cmxaa6ejr002gdorcvvei0g0i	cmxaa6ejq002fdorcy7qh0vzk	2026-12-02 23:05:00	f	\N
cmxaa6ejy0034dorchexxlta2	cmxaa6ej3000ydorcmwzuht4e	cmxaa6ejr002gdorcvvei0g0i	cmxaa6ejq002fdorcy7qh0vzk	2026-12-02 23:11:00	f	\N
cmxaa6ejz0038dorcvv39dmvv	cmxaa6ej50010dorc3d19wewi	cmxaa6ejr002gdorcvvei0g0i	cmxaa6ejq002fdorcy7qh0vzk	2026-12-02 23:20:00	f	\N
cmxaa6ek0003cdorcuofb8qx8	cmxaa6ej3000ydorcmwzuht4e	cmxaa6eji0028dorckezg2vrx	cmxaa6eji0027dorco16g5ryr	2026-12-05 10:14:43.752	f	\N
cmxaa6ek1003gdorc2pgm4qv6	cmxaa6ej50010dorc3d19wewi	cmxaa6eji0028dorckezg2vrx	cmxaa6eji0027dorco16g5ryr	2026-12-05 10:27:43.752	f	\N
cmxaa6eku006ddorcwu8nebjg	cmxaa6ej2000wdorclma8glft	cmxaa6ehb000pdorcsdeqkdvr	\N	2026-11-15 10:39:43.752	f	\N
cmxaa6ekv006fdorcu5ia8zqz	cmxaa6ej3000ydorcmwzuht4e	cmxaa6ehb000pdorcsdeqkdvr	\N	2026-11-15 10:39:43.752	f	\N
cmxaa6ekv006hdorc8nz49d8t	cmxaa6ej50010dorc3d19wewi	cmxaa6ehb000pdorcsdeqkdvr	\N	2026-11-15 10:39:43.752	f	\N
cmxaa6ekw006jdorc6z1w5uvt	cmxaa6ej3000ydorcmwzuht4e	cmxaa6ehe000sdorcf241bacg	\N	2026-11-10 10:39:43.752	f	\N
cmxaa6ekx006ldorc7brnmzh2	cmxaa6eiz000udorcoqg44okr	cmxaa6ehe000sdorcf241bacg	\N	2026-11-10 10:39:43.752	f	\N
cmxaa6ejv002wdorccd5rt6gi	cmxaa6eiz000udorcoqg44okr	cmxaa6ejr002gdorcvvei0g0i	cmxaa6ejq002fdorcy7qh0vzk	2026-12-02 23:02:00	t	0
cmxaa6eku006bdorcedvznf53	cmxaa6eiz000udorcoqg44okr	cmxaa6ehb000pdorcsdeqkdvr	\N	2026-11-15 10:39:43.752	t	1
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.users (id, email, "passwordHash", "emailVerified", role, "birthYear", "verifyCodeHash", "verifyCodeExpires", "verifyAttempts", username, "displayName", pronouns, bio, "avatarUrl", "bannerUrl", "campusId", major, "classYear", interests, theme, visibility, "wallPolicy", serial, onboarded, "createdAt", "updatedAt") FROM stdin;
cmxaa6ej2000wdorclma8glft	dev.demo@login.cuny.edu	$2b$10$.ZiKKRNQsHGzBpxBwQSu4.mK9kEMOyzvetu0QBG1zJxbsa/QJsWW.	t	STUDENT	2003	\N	\N	0	dev	Dev Raman	he/him	Finance at Baruch. Ask me about internships and spreadsheets.	\N	\N	cmxaa6eh80000dorc0zwndnwa	Finance	2026	{investing,sql,basketball,scholarships}	{"accent": "#F5C518", "preset": "night", "pattern": "stars"}	CUNY	APPROVAL	PC-2FYX7P	t	2026-10-31 10:39:43.752	2026-12-05 10:39:43.886
cmxaa6ej3000ydorcmwzuht4e	amara.demo@login.cuny.edu	$2b$10$.ZiKKRNQsHGzBpxBwQSu4.mK9kEMOyzvetu0QBG1zJxbsa/QJsWW.	t	STUDENT	2005	\N	\N	0	amara	Amara Okoye	she/they	Pre-med at Queens College. Running on cold brew and flashcards.	\N	\N	cmxaa6eh80009dorctwsy6p0w	Biology (Pre-Med)	2028	{pre-med,research,wellness,"film photography"}	{"accent": "#9B3FB5", "preset": "riso", "pattern": "halftone"}	CUNY	OPEN	PC-8CU84H	t	2026-11-05 10:39:43.752	2026-12-05 10:39:43.888
cmxaa6ej50010dorc3d19wewi	leo.demo@login.cuny.edu	$2b$10$.ZiKKRNQsHGzBpxBwQSu4.mK9kEMOyzvetu0QBG1zJxbsa/QJsWW.	t	STUDENT	2006	\N	\N	0	leo	Leo Brandt	he/they	Making tiny games at City Tech. Currently: a subway delay simulator.	\N	\N	cmxaa6eh80008dorcyp58svgl	Game Design	2027	{"game design","pixel art","game jams",synths}	{"accent": "#FF6319", "preset": "hudson", "pattern": "none"}	CUNY	OPEN	PC-HR6J9X	t	2026-11-10 10:39:43.752	2026-12-05 10:39:43.889
cmxaa6eiz000udorcoqg44okr	maya.demo@login.cuny.edu	$2b$10$.ZiKKRNQsHGzBpxBwQSu4.mK9kEMOyzvetu0QBG1zJxbsa/QJsWW.	t	STUDENT	2004	\N	\N	0	maya	Maya Torres	she/her	CS at Hunter. I build small tools that make the subway less annoying.	/uploads/2026-12/c471e14c463c0500f1ba51e5.webp	/uploads/2026-12/f04abf2df5d69c490ef799c2.webp	cmxaa6eh80004dorc99jsd0hv	Computer Science	2027	{hackathons,robotics,"transit maps",coffee}	{"accent": "#1C3FAA", "preset": "subway", "pattern": "grid"}	CUNY	OPEN	PC-HACUPR	t	2026-10-26 10:39:43.752	2026-12-05 11:02:52.845
\.


--
-- Data for Name: wall_notes; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.wall_notes (id, "profileUserId", "authorId", body, color, status, pinned, "createdAt") FROM stdin;
cmxaa6ekq005zdorc7eo3pua4	cmxaa6eiz000udorcoqg44okr	cmxaa6ej2000wdorclma8glft	Thanks for carrying our hackathon team. Same time next semester?	#F5C518	VISIBLE	t	2026-12-03 10:39:43.752
cmxaa6ekr0061dorclv3kli06	cmxaa6eiz000udorcoqg44okr	cmxaa6ej3000ydorcmwzuht4e	Your bot that texts you when the Q is late should be a startup.	#9B3FB5	VISIBLE	f	2026-12-03 10:39:43.752
cmxaa6ekr0063dorc0talbr2k	cmxaa6ej2000wdorclma8glft	cmxaa6eiz000udorcoqg44okr	Best study buddy in Midtown. Spreadsheets have never been this fun.	#1C3FAA	VISIBLE	f	2026-12-03 10:39:43.752
cmxaa6eks0065dorckite8rc0	cmxaa6ej2000wdorclma8glft	cmxaa6ej50010dorc3d19wewi	You still owe me a rematch.	#FF6319	PENDING	f	2026-12-03 10:39:43.752
cmxaa6eks0067dorc5cv5ntqe	cmxaa6ej3000ydorcmwzuht4e	cmxaa6ej50010dorc3d19wewi	Thanks for the flashcard tips before my exam!	#138A4A	VISIBLE	f	2026-12-03 10:39:43.752
cmxaa6ekt0069dorchaileu98	cmxaa6ej50010dorc3d19wewi	cmxaa6ej3000ydorcmwzuht4e	The subway game made my whole commute.	\N	VISIBLE	f	2026-12-03 10:39:43.752
\.


--
-- Name: _prisma_migrations _prisma_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public._prisma_migrations
    ADD CONSTRAINT _prisma_migrations_pkey PRIMARY KEY (id);


--
-- Name: badges badges_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.badges
    ADD CONSTRAINT badges_pkey PRIMARY KEY (id);


--
-- Name: campuses campuses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.campuses
    ADD CONSTRAINT campuses_pkey PRIMARY KEY (id);


--
-- Name: card_saves card_saves_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.card_saves
    ADD CONSTRAINT card_saves_pkey PRIMARY KEY (id);


--
-- Name: comments comments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.comments
    ADD CONSTRAINT comments_pkey PRIMARY KEY (id);


--
-- Name: connections connections_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.connections
    ADD CONSTRAINT connections_pkey PRIMARY KEY (id);


--
-- Name: event_checkins event_checkins_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.event_checkins
    ADD CONSTRAINT event_checkins_pkey PRIMARY KEY (id);


--
-- Name: event_rsvps event_rsvps_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.event_rsvps
    ADD CONSTRAINT event_rsvps_pkey PRIMARY KEY (id);


--
-- Name: events events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT events_pkey PRIMARY KEY (id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: posts posts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.posts
    ADD CONSTRAINT posts_pkey PRIMARY KEY (id);


--
-- Name: reactions reactions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reactions
    ADD CONSTRAINT reactions_pkey PRIMARY KEY (id);


--
-- Name: space_members space_members_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.space_members
    ADD CONSTRAINT space_members_pkey PRIMARY KEY (id);


--
-- Name: spaces spaces_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.spaces
    ADD CONSTRAINT spaces_pkey PRIMARY KEY (id);


--
-- Name: user_badges user_badges_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_badges
    ADD CONSTRAINT user_badges_pkey PRIMARY KEY (id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: wall_notes wall_notes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wall_notes
    ADD CONSTRAINT wall_notes_pkey PRIMARY KEY (id);


--
-- Name: badges_slug_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX badges_slug_key ON public.badges USING btree (slug);


--
-- Name: campuses_code_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX campuses_code_key ON public.campuses USING btree (code);


--
-- Name: card_saves_userId_savedUserId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "card_saves_userId_savedUserId_key" ON public.card_saves USING btree ("userId", "savedUserId");


--
-- Name: comments_postId_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "comments_postId_createdAt_idx" ON public.comments USING btree ("postId", "createdAt");


--
-- Name: connections_addresseeId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "connections_addresseeId_idx" ON public.connections USING btree ("addresseeId");


--
-- Name: connections_requesterId_addresseeId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "connections_requesterId_addresseeId_key" ON public.connections USING btree ("requesterId", "addresseeId");


--
-- Name: event_checkins_eventId_userId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "event_checkins_eventId_userId_key" ON public.event_checkins USING btree ("eventId", "userId");


--
-- Name: event_checkins_userId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "event_checkins_userId_idx" ON public.event_checkins USING btree ("userId");


--
-- Name: event_rsvps_eventId_userId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "event_rsvps_eventId_userId_key" ON public.event_rsvps USING btree ("eventId", "userId");


--
-- Name: events_badgeId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "events_badgeId_key" ON public.events USING btree ("badgeId");


--
-- Name: events_spaceId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "events_spaceId_idx" ON public.events USING btree ("spaceId");


--
-- Name: events_startsAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "events_startsAt_idx" ON public.events USING btree ("startsAt");


--
-- Name: notifications_userId_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "notifications_userId_createdAt_idx" ON public.notifications USING btree ("userId", "createdAt");


--
-- Name: posts_authorId_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "posts_authorId_createdAt_idx" ON public.posts USING btree ("authorId", "createdAt");


--
-- Name: posts_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "posts_createdAt_idx" ON public.posts USING btree ("createdAt");


--
-- Name: posts_spaceId_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "posts_spaceId_createdAt_idx" ON public.posts USING btree ("spaceId", "createdAt");


--
-- Name: reactions_postId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "reactions_postId_idx" ON public.reactions USING btree ("postId");


--
-- Name: reactions_userId_postId_kind_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "reactions_userId_postId_kind_key" ON public.reactions USING btree ("userId", "postId", kind);


--
-- Name: space_members_spaceId_userId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "space_members_spaceId_userId_key" ON public.space_members USING btree ("spaceId", "userId");


--
-- Name: space_members_userId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "space_members_userId_idx" ON public.space_members USING btree ("userId");


--
-- Name: spaces_campusId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "spaces_campusId_idx" ON public.spaces USING btree ("campusId");


--
-- Name: spaces_slug_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX spaces_slug_key ON public.spaces USING btree (slug);


--
-- Name: user_badges_userId_badgeId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "user_badges_userId_badgeId_key" ON public.user_badges USING btree ("userId", "badgeId");


--
-- Name: users_campusId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "users_campusId_idx" ON public.users USING btree ("campusId");


--
-- Name: users_email_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX users_email_key ON public.users USING btree (email);


--
-- Name: users_serial_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX users_serial_key ON public.users USING btree (serial);


--
-- Name: users_username_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX users_username_key ON public.users USING btree (username);


--
-- Name: wall_notes_profileUserId_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "wall_notes_profileUserId_createdAt_idx" ON public.wall_notes USING btree ("profileUserId", "createdAt");


--
-- Name: card_saves card_saves_metAtEventId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.card_saves
    ADD CONSTRAINT "card_saves_metAtEventId_fkey" FOREIGN KEY ("metAtEventId") REFERENCES public.events(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: card_saves card_saves_savedUserId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.card_saves
    ADD CONSTRAINT "card_saves_savedUserId_fkey" FOREIGN KEY ("savedUserId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: card_saves card_saves_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.card_saves
    ADD CONSTRAINT "card_saves_userId_fkey" FOREIGN KEY ("userId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: comments comments_authorId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.comments
    ADD CONSTRAINT "comments_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: comments comments_parentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.comments
    ADD CONSTRAINT "comments_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES public.comments(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: comments comments_postId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.comments
    ADD CONSTRAINT "comments_postId_fkey" FOREIGN KEY ("postId") REFERENCES public.posts(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: connections connections_addresseeId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.connections
    ADD CONSTRAINT "connections_addresseeId_fkey" FOREIGN KEY ("addresseeId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: connections connections_requesterId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.connections
    ADD CONSTRAINT "connections_requesterId_fkey" FOREIGN KEY ("requesterId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: event_checkins event_checkins_eventId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.event_checkins
    ADD CONSTRAINT "event_checkins_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES public.events(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: event_checkins event_checkins_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.event_checkins
    ADD CONSTRAINT "event_checkins_userId_fkey" FOREIGN KEY ("userId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: event_rsvps event_rsvps_eventId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.event_rsvps
    ADD CONSTRAINT "event_rsvps_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES public.events(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: event_rsvps event_rsvps_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.event_rsvps
    ADD CONSTRAINT "event_rsvps_userId_fkey" FOREIGN KEY ("userId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: events events_badgeId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT "events_badgeId_fkey" FOREIGN KEY ("badgeId") REFERENCES public.badges(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: events events_campusId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT "events_campusId_fkey" FOREIGN KEY ("campusId") REFERENCES public.campuses(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: events events_createdById_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT "events_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: events events_spaceId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT "events_spaceId_fkey" FOREIGN KEY ("spaceId") REFERENCES public.spaces(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: notifications notifications_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT "notifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: posts posts_authorId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.posts
    ADD CONSTRAINT "posts_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: posts posts_eventId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.posts
    ADD CONSTRAINT "posts_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES public.events(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: posts posts_spaceId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.posts
    ADD CONSTRAINT "posts_spaceId_fkey" FOREIGN KEY ("spaceId") REFERENCES public.spaces(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: reactions reactions_postId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reactions
    ADD CONSTRAINT "reactions_postId_fkey" FOREIGN KEY ("postId") REFERENCES public.posts(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: reactions reactions_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reactions
    ADD CONSTRAINT "reactions_userId_fkey" FOREIGN KEY ("userId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: space_members space_members_spaceId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.space_members
    ADD CONSTRAINT "space_members_spaceId_fkey" FOREIGN KEY ("spaceId") REFERENCES public.spaces(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: space_members space_members_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.space_members
    ADD CONSTRAINT "space_members_userId_fkey" FOREIGN KEY ("userId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: spaces spaces_campusId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.spaces
    ADD CONSTRAINT "spaces_campusId_fkey" FOREIGN KEY ("campusId") REFERENCES public.campuses(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: spaces spaces_createdById_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.spaces
    ADD CONSTRAINT "spaces_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: user_badges user_badges_badgeId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_badges
    ADD CONSTRAINT "user_badges_badgeId_fkey" FOREIGN KEY ("badgeId") REFERENCES public.badges(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: user_badges user_badges_sourceEventId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_badges
    ADD CONSTRAINT "user_badges_sourceEventId_fkey" FOREIGN KEY ("sourceEventId") REFERENCES public.events(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: user_badges user_badges_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_badges
    ADD CONSTRAINT "user_badges_userId_fkey" FOREIGN KEY ("userId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: users users_campusId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_campusId_fkey" FOREIGN KEY ("campusId") REFERENCES public.campuses(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: wall_notes wall_notes_authorId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wall_notes
    ADD CONSTRAINT "wall_notes_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: wall_notes wall_notes_profileUserId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wall_notes
    ADD CONSTRAINT "wall_notes_profileUserId_fkey" FOREIGN KEY ("profileUserId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict D49B63ADw9ggE80t7Ep5FzzJUmUb9p8SZFxarTBiJR1JQZe1UZUt2DNLBTXXH6L

