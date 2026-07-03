import {
  sqliteTable, text, integer, primaryKey, uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { relations } from "drizzle-orm";

// ---------- Enums (SQLite no tiene tipo enum nativo: se usan columnas de
// texto con el set de valores restringido a nivel de TypeScript). ----------

export const ROLE_VALUES = ["ADMIN", "PLAYER"] as const;
export const TOURNAMENT_FORMAT_VALUES = ["SINGLE_ELIMINATION", "DOUBLE_ELIMINATION", "ROUND_ROBIN"] as const;
export const TOURNAMENT_MODE_VALUES = ["INDIVIDUAL", "TEAM"] as const;
export const TOURNAMENT_STATUS_VALUES = ["DRAFT", "PUBLISHED", "IN_PROGRESS", "FINISHED", "CANCELLED"] as const;
export const MATCH_STATUS_VALUES = ["PENDING", "PLAYED", "DISPUTED", "RESOLVED", "CANCELLED_NO_ENTRANTS"] as const;
export const BRACKET_SIDE_VALUES = ["WINNERS", "LOSERS", "GRAND_FINAL", "SINGLE", "ROUND_ROBIN"] as const;
export const DISPUTE_STATUS_VALUES = ["OPEN", "RESOLVED"] as const;
export const NOTIFICATION_TYPE_VALUES = [
  "MATCH_READY",
  "RESULT_REPORTED",
  "DISPUTE_RAISED",
  "DISPUTE_RESOLVED",
  "TOURNAMENT_PUBLISHED",
] as const;

function uid() {
  return crypto.randomUUID();
}

// ---------- Auth (Auth.js / NextAuth) ----------

export const users = sqliteTable("user", {
  id: text("id").primaryKey().$defaultFn(uid),
  email: text("email").notNull().unique(),
  emailVerified: integer("email_verified", { mode: "timestamp_ms" }),
  name: text("name"),
  image: text("image"),
  role: text("role", { enum: ROLE_VALUES }).notNull().default("PLAYER"),
  invitedBy: text("invited_by"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const accounts = sqliteTable(
  "account",
  {
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (account) => [primaryKey({ columns: [account.provider, account.providerAccountId] })]
);

export const sessions = sqliteTable("session", {
  sessionToken: text("session_token").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expires: integer("expires", { mode: "timestamp_ms" }).notNull(),
});

export const verificationTokens = sqliteTable(
  "verification_token",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: integer("expires", { mode: "timestamp_ms" }).notNull(),
  },
  (vt) => [primaryKey({ columns: [vt.identifier, vt.token] })]
);

// ---------- Domain ----------

export const tournaments = sqliteTable("tournament", {
  id: text("id").primaryKey().$defaultFn(uid),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description"),
  discipline: text("discipline").notNull(),
  format: text("format", { enum: TOURNAMENT_FORMAT_VALUES }).notNull(),
  mode: text("mode", { enum: TOURNAMENT_MODE_VALUES }).notNull(),
  teamSize: integer("team_size"),
  bannerUrl: text("banner_url"),
  status: text("status", { enum: TOURNAMENT_STATUS_VALUES }).notNull().default("DRAFT"),
  registrationDeadline: integer("registration_deadline", { mode: "timestamp_ms" }),
  startDate: integer("start_date", { mode: "timestamp_ms" }),
  createdById: text("created_by_id").notNull().references(() => users.id),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const teams = sqliteTable("team", {
  id: text("id").primaryKey().$defaultFn(uid),
  name: text("name").notNull(),
  tournamentId: text("tournament_id").notNull().references(() => tournaments.id, { onDelete: "cascade" }),
  captainId: text("captain_id").references(() => users.id),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const teamMembers = sqliteTable(
  "team_member",
  {
    id: text("id").primaryKey().$defaultFn(uid),
    teamId: text("team_id").notNull().references(() => teams.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  },
  (tm) => [uniqueIndex("team_member_unique").on(tm.teamId, tm.userId)]
);

export const participants = sqliteTable("participant", {
  id: text("id").primaryKey().$defaultFn(uid),
  tournamentId: text("tournament_id").notNull().references(() => tournaments.id, { onDelete: "cascade" }),
  userId: text("user_id").references(() => users.id),
  teamId: text("team_id").references(() => teams.id),
  seed: integer("seed"),
  displayName: text("display_name").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const matches = sqliteTable("match", {
  id: text("id").primaryKey().$defaultFn(uid),
  tournamentId: text("tournament_id").notNull().references(() => tournaments.id, { onDelete: "cascade" }),
  round: integer("round").notNull(),
  matchNumber: integer("match_number").notNull(),
  bracketSide: text("bracket_side", { enum: BRACKET_SIDE_VALUES }).notNull().default("SINGLE"),
  status: text("status", { enum: MATCH_STATUS_VALUES }).notNull().default("PENDING"),
  participantAId: text("participant_a_id").references(() => participants.id),
  participantBId: text("participant_b_id").references(() => participants.id),
  winnerId: text("winner_id").references(() => participants.id),
  scoreA: integer("score_a"),
  scoreB: integer("score_b"),
  nextMatchId: text("next_match_id"),
  nextMatchSlot: text("next_match_slot"),
  loserNextMatchId: text("loser_next_match_id"),
  loserNextSlot: text("loser_next_slot"),
  scheduledAt: integer("scheduled_at", { mode: "timestamp_ms" }),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const matchResults = sqliteTable("match_result", {
  id: text("id").primaryKey().$defaultFn(uid),
  matchId: text("match_id").notNull().references(() => matches.id, { onDelete: "cascade" }),
  reportedById: text("reported_by_id").notNull().references(() => users.id),
  scoreA: integer("score_a").notNull(),
  scoreB: integer("score_b").notNull(),
  screenshotUrl: text("screenshot_url").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const disputes = sqliteTable("dispute", {
  id: text("id").primaryKey().$defaultFn(uid),
  matchId: text("match_id").notNull().references(() => matches.id, { onDelete: "cascade" }),
  raisedById: text("raised_by_id").notNull().references(() => users.id),
  reason: text("reason").notNull(),
  screenshotUrl: text("screenshot_url"),
  status: text("status", { enum: DISPUTE_STATUS_VALUES }).notNull().default("OPEN"),
  resolvedById: text("resolved_by_id").references(() => users.id),
  resolutionNote: text("resolution_note"),
  resolvedScoreA: integer("resolved_score_a"),
  resolvedScoreB: integer("resolved_score_b"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  resolvedAt: integer("resolved_at", { mode: "timestamp_ms" }),
});

export const notifications = sqliteTable("notification", {
  id: text("id").primaryKey().$defaultFn(uid),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: text("type", { enum: NOTIFICATION_TYPE_VALUES }).notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  tournamentId: text("tournament_id"),
  matchId: text("match_id"),
  read: integer("read", { mode: "boolean" }).notNull().default(false),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

// ---------- Relations ----------

export const usersRelations = relations(users, ({ many }) => ({
  accounts: many(accounts),
  sessions: many(sessions),
  tournamentsCreated: many(tournaments),
  teamMemberships: many(teamMembers),
  participants: many(participants),
  notifications: many(notifications),
}));

export const tournamentsRelations = relations(tournaments, ({ one, many }) => ({
  createdBy: one(users, { fields: [tournaments.createdById], references: [users.id] }),
  teams: many(teams),
  participants: many(participants),
  matches: many(matches),
}));

export const teamsRelations = relations(teams, ({ one, many }) => ({
  tournament: one(tournaments, { fields: [teams.tournamentId], references: [tournaments.id] }),
  captain: one(users, { fields: [teams.captainId], references: [users.id] }),
  members: many(teamMembers),
}));

export const teamMembersRelations = relations(teamMembers, ({ one }) => ({
  team: one(teams, { fields: [teamMembers.teamId], references: [teams.id] }),
  user: one(users, { fields: [teamMembers.userId], references: [users.id] }),
}));

export const participantsRelations = relations(participants, ({ one, many }) => ({
  tournament: one(tournaments, { fields: [participants.tournamentId], references: [tournaments.id] }),
  user: one(users, { fields: [participants.userId], references: [users.id] }),
  team: one(teams, { fields: [participants.teamId], references: [teams.id] }),
  matchesAsA: many(matches, { relationName: "participantA" }),
  matchesAsB: many(matches, { relationName: "participantB" }),
}));

export const matchesRelations = relations(matches, ({ one, many }) => ({
  tournament: one(tournaments, { fields: [matches.tournamentId], references: [tournaments.id] }),
  participantA: one(participants, { fields: [matches.participantAId], references: [participants.id], relationName: "participantA" }),
  participantB: one(participants, { fields: [matches.participantBId], references: [participants.id], relationName: "participantB" }),
  winner: one(participants, { fields: [matches.winnerId], references: [participants.id] }),
  results: many(matchResults),
  disputes: many(disputes),
}));

export const matchResultsRelations = relations(matchResults, ({ one }) => ({
  match: one(matches, { fields: [matchResults.matchId], references: [matches.id] }),
  reportedBy: one(users, { fields: [matchResults.reportedById], references: [users.id] }),
}));

export const disputesRelations = relations(disputes, ({ one }) => ({
  match: one(matches, { fields: [disputes.matchId], references: [matches.id] }),
  raisedBy: one(users, { fields: [disputes.raisedById], references: [users.id] }),
  resolvedBy: one(users, { fields: [disputes.resolvedById], references: [users.id] }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, { fields: [notifications.userId], references: [users.id] }),
}));
