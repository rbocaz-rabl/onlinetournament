import { db } from "@/db";
import { notifications } from "@/db/schema";

type NotificationType =
  | "MATCH_READY"
  | "RESULT_REPORTED"
  | "DISPUTE_RAISED"
  | "DISPUTE_RESOLVED"
  | "TOURNAMENT_PUBLISHED";

export async function notify(params: {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  tournamentId?: string;
  matchId?: string;
}) {
  await db.insert(notifications).values({
    userId: params.userId,
    type: params.type,
    title: params.title,
    body: params.body,
    tournamentId: params.tournamentId,
    matchId: params.matchId,
  });
}
