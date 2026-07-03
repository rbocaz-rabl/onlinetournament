/**
 * Motor de generación y avance de brackets/torneos.
 *
 * Soporta 3 formatos:
 *  - SINGLE_ELIMINATION
 *  - DOUBLE_ELIMINATION (con final de campeones "grand final"; el reset de
 *    llave si gana el campeón de perdedores se maneja en la capa de API,
 *    ver src/app/api/matches/[id]/result/route.ts)
 *  - ROUND_ROBIN (todos contra todos, método del círculo)
 *
 * El motor trabaja en memoria con objetos planos (MatchPlan) que luego se
 * insertan tal cual en la base de datos. Los "byes" (cupos vacíos cuando el
 * número de participantes no es potencia de 2) se resuelven automáticamente
 * mediante una propagación genérica basada en contadores de "feeders"
 * pendientes, que también cubre casos límite (varios byes en cascada).
 */

export type BracketSide =
  | "WINNERS"
  | "LOSERS"
  | "GRAND_FINAL"
  | "SINGLE"
  | "ROUND_ROBIN";

export type MatchStatus = "PENDING" | "PLAYED" | "CANCELLED_NO_ENTRANTS";

export interface MatchPlan {
  id: string;
  round: number;
  matchNumber: number;
  bracketSide: BracketSide;
  status: MatchStatus;
  participantAId: string | null;
  participantBId: string | null;
  winnerId: string | null;
  isWalkover: boolean;
  nextMatchId: string | null;
  nextMatchSlot: "A" | "B" | null;
  loserNextMatchId: string | null;
  loserNextSlot: "A" | "B" | null;
  /** Uso interno del generador, no se persiste. */
  pendingFeeders: number;
}

function uid(): string {
  return crypto.randomUUID();
}

export function nextPowerOfTwo(n: number): number {
  let p = 1;
  while (p < n) p *= 2;
  return Math.max(p, 1);
}

/**
 * Orden de seeding estándar de brackets (1v8, 4v5, 2v7, 3v6 para tamaño 8, etc).
 * Devuelve, para un bracket de `size` posiciones, qué seed (1-indexado) va
 * en cada posición del array (0-indexado).
 */
export function seedOrder(size: number): number[] {
  if (size === 1) return [1];
  const prev = seedOrder(size / 2);
  const result: number[] = [];
  for (const s of prev) {
    result.push(s, size + 1 - s);
  }
  return result;
}

function buildSeededSlots(participantIds: string[], size: number): (string | null)[] {
  const order = seedOrder(size);
  const slots: (string | null)[] = new Array(size).fill(null);
  for (let i = 0; i < size; i++) {
    const seed = order[i];
    slots[i] = seed <= participantIds.length ? participantIds[seed - 1] : null;
  }
  return slots;
}

function newMatch(round: number, matchNumber: number, bracketSide: BracketSide): MatchPlan {
  return {
    id: uid(),
    round,
    matchNumber,
    bracketSide,
    status: "PENDING",
    participantAId: null,
    participantBId: null,
    winnerId: null,
    isWalkover: false,
    nextMatchId: null,
    nextMatchSlot: null,
    loserNextMatchId: null,
    loserNextSlot: null,
    pendingFeeders: 0,
  };
}

/** Motor de propagación genérico: usado tanto en la generación (para
 * resolver byes en cascada) como potencialmente al registrar resultados. */
class Propagator {
  constructor(private byId: Map<string, MatchPlan>) {}

  private setSlot(match: MatchPlan, slot: "A" | "B", participantId: string) {
    if (slot === "A") match.participantAId = participantId;
    else match.participantBId = participantId;
  }

  /** Notifica a `match` que uno de sus feeders resolvió con `entrantId` (o null). */
  feed(matchId: string, entrantId: string | null, slot: "A" | "B") {
    const match = this.byId.get(matchId);
    if (!match) return;
    if (entrantId) this.setSlot(match, slot, entrantId);
    match.pendingFeeders -= 1;
    this.checkReady(match);
  }

  /** Se llama tras crear/asignar un match "fuente" (sin feeders, seeding directo). */
  seed(match: MatchPlan) {
    this.checkReady(match);
  }

  private checkReady(match: MatchPlan) {
    if (match.status !== "PENDING") return;
    if (match.pendingFeeders > 0) return;

    const a = match.participantAId;
    const b = match.participantBId;

    if (a && b) return; // listo para jugarse de verdad

    if (a || b) {
      // Walkover: solo se presentó un participante (bye).
      match.winnerId = (a ?? b) as string;
      match.status = "PLAYED";
      match.isWalkover = true;
      this.fireOutgoing(match);
      return;
    }

    // Nadie llegó a este cruce (cascada de byes): se cancela y se propaga null.
    match.status = "CANCELLED_NO_ENTRANTS";
    this.fireOutgoing(match, true);
  }

  private fireOutgoing(match: MatchPlan, forceNull = false) {
    const winner = forceNull ? null : match.winnerId;
    const loser = forceNull
      ? null
      : match.winnerId === match.participantAId
        ? match.participantBId
        : match.participantAId;

    if (match.nextMatchId && match.nextMatchSlot) {
      this.feed(match.nextMatchId, winner, match.nextMatchSlot);
    }
    if (match.loserNextMatchId && match.loserNextSlot) {
      this.feed(match.loserNextMatchId, loser, match.loserNextSlot);
    }
  }
}

// ---------------------------------------------------------------------------
// SINGLE ELIMINATION
// ---------------------------------------------------------------------------

export function generateSingleElimination(participantIds: string[]): MatchPlan[] {
  if (participantIds.length < 2) {
    throw new Error("Se necesitan al menos 2 participantes.");
  }
  const size = nextPowerOfTwo(participantIds.length);
  const rounds = Math.log2(size);
  const all: MatchPlan[] = [];
  const byId = new Map<string, MatchPlan>();
  const prop = new Propagator(byId);

  let prevRound: MatchPlan[] = [];
  for (let r = 1; r <= rounds; r++) {
    const count = size / 2 ** r;
    const round: MatchPlan[] = [];
    for (let i = 0; i < count; i++) {
      const m = newMatch(r, i + 1, "WINNERS");
      m.pendingFeeders = r === 1 ? 0 : 2;
      round.push(m);
      byId.set(m.id, m);
      all.push(m);
    }
    if (prevRound.length) {
      for (let i = 0; i < prevRound.length; i++) {
        const parent = prevRound[i];
        const child = round[Math.floor(i / 2)];
        parent.nextMatchId = child.id;
        parent.nextMatchSlot = i % 2 === 0 ? "A" : "B";
      }
    }
    prevRound = round;
  }

  // Semillas iniciales (ronda 1)
  const slots = buildSeededSlots(participantIds, size);
  const round1 = all.filter((m) => m.round === 1);
  round1.forEach((m, i) => {
    m.participantAId = slots[i * 2];
    m.participantBId = slots[i * 2 + 1];
  });
  round1.forEach((m) => prop.seed(m));

  return all;
}

// ---------------------------------------------------------------------------
// DOUBLE ELIMINATION
// ---------------------------------------------------------------------------

export function generateDoubleElimination(participantIds: string[]): MatchPlan[] {
  if (participantIds.length < 4) {
    throw new Error("La eliminación doble requiere al menos 4 participantes.");
  }
  const size = nextPowerOfTwo(participantIds.length);
  const R = Math.log2(size);
  const all: MatchPlan[] = [];
  const byId = new Map<string, MatchPlan>();
  const prop = new Propagator(byId);

  // ---- Winners bracket ----
  const wbRounds: MatchPlan[][] = [];
  let prevRound: MatchPlan[] = [];
  for (let r = 1; r <= R; r++) {
    const count = size / 2 ** r;
    const round: MatchPlan[] = [];
    for (let i = 0; i < count; i++) {
      const m = newMatch(r, i + 1, "WINNERS");
      m.pendingFeeders = r === 1 ? 0 : 2;
      round.push(m);
      byId.set(m.id, m);
      all.push(m);
    }
    if (prevRound.length) {
      for (let i = 0; i < prevRound.length; i++) {
        const parent = prevRound[i];
        const child = round[Math.floor(i / 2)];
        parent.nextMatchId = child.id;
        parent.nextMatchSlot = i % 2 === 0 ? "A" : "B";
      }
    }
    wbRounds.push(round);
    prevRound = round;
  }

  // ---- Losers bracket ----
  // Para p = 1..R-1: ronda impar (2p-1) y ronda par (2p), cada una con
  // size / 2^(p+1) cruces. Ver comentario de diseño en la documentación del
  // repo (README) para el detalle del algoritmo.
  const lbRounds: MatchPlan[][] = [];
  for (let p = 1; p <= R - 1; p++) {
    const count = size / 2 ** (p + 1);

    const oddRound: MatchPlan[] = [];
    for (let i = 0; i < count; i++) {
      const m = newMatch(2 * p - 1, i + 1, "LOSERS");
      m.pendingFeeders = 2;
      oddRound.push(m);
      byId.set(m.id, m);
      all.push(m);
    }

    if (p === 1) {
      // Reciben directamente a los perdedores de la ronda 1 de winners.
      const wb1 = wbRounds[0];
      for (let i = 0; i < oddRound.length; i++) {
        const a = wb1[i * 2];
        const b = wb1[i * 2 + 1];
        a.loserNextMatchId = oddRound[i].id;
        a.loserNextSlot = "A";
        b.loserNextMatchId = oddRound[i].id;
        b.loserNextSlot = "B";
      }
    } else {
      // Reciben a los ganadores de la ronda "par" anterior, emparejados entre sí.
      const prevEven = lbRounds[lbRounds.length - 1];
      for (let i = 0; i < oddRound.length; i++) {
        const a = prevEven[i * 2];
        const b = prevEven[i * 2 + 1];
        a.nextMatchId = oddRound[i].id;
        a.nextMatchSlot = "A";
        b.nextMatchId = oddRound[i].id;
        b.nextMatchSlot = "B";
      }
    }
    lbRounds.push(oddRound);

    const evenRound: MatchPlan[] = [];
    const wbFeeder = wbRounds[p]; // WB ronda p+1 (0-indexado = p)
    for (let i = 0; i < count; i++) {
      const m = newMatch(2 * p, i + 1, "LOSERS");
      m.pendingFeeders = 2;
      evenRound.push(m);
      byId.set(m.id, m);
      all.push(m);

      oddRound[i].nextMatchId = m.id;
      oddRound[i].nextMatchSlot = "A";
      wbFeeder[i].loserNextMatchId = m.id;
      wbFeeder[i].loserNextSlot = "B";
    }
    lbRounds.push(evenRound);
  }

  // ---- Grand final ----
  const gf = newMatch(2 * R - 1, 1, "GRAND_FINAL");
  gf.pendingFeeders = 2;
  byId.set(gf.id, gf);
  all.push(gf);

  const wbFinal = wbRounds[R - 1][0];
  wbFinal.nextMatchId = gf.id;
  wbFinal.nextMatchSlot = "A";

  const lbFinal = lbRounds[lbRounds.length - 1][0];
  lbFinal.nextMatchId = gf.id;
  lbFinal.nextMatchSlot = "B";

  // ---- Semillas iniciales (ronda 1 de winners) ----
  const slots = buildSeededSlots(participantIds, size);
  const wb1 = wbRounds[0];
  wb1.forEach((m, i) => {
    m.participantAId = slots[i * 2];
    m.participantBId = slots[i * 2 + 1];
  });
  wb1.forEach((m) => prop.seed(m));

  return all;
}

// ---------------------------------------------------------------------------
// ROUND ROBIN (método del círculo)
// ---------------------------------------------------------------------------

export function generateRoundRobin(participantIds: string[]): MatchPlan[] {
  if (participantIds.length < 2) {
    throw new Error("Se necesitan al menos 2 participantes.");
  }
  const ids: (string | null)[] = [...participantIds];
  if (ids.length % 2 !== 0) ids.push(null); // hueco: quien cae aquí descansa esa ronda

  const n = ids.length;
  const rounds = n - 1;
  const half = n / 2;
  const arr = [...ids];
  const all: MatchPlan[] = [];

  for (let r = 0; r < rounds; r++) {
    let matchNumber = 1;
    for (let i = 0; i < half; i++) {
      const a = arr[i];
      const b = arr[n - 1 - i];
      if (a && b) {
        const m = newMatch(r + 1, matchNumber++, "ROUND_ROBIN");
        m.participantAId = a;
        m.participantBId = b;
        all.push(m);
      }
    }
    const fixed = arr[0];
    const rest = arr.slice(1);
    rest.unshift(rest.pop()!);
    arr.splice(0, arr.length, fixed, ...rest);
  }

  return all;
}

// ---------------------------------------------------------------------------
// Dispatcher + tabla de posiciones
// ---------------------------------------------------------------------------

export type TournamentFormat = "SINGLE_ELIMINATION" | "DOUBLE_ELIMINATION" | "ROUND_ROBIN";

export function generateBracket(format: TournamentFormat, participantIds: string[]): MatchPlan[] {
  switch (format) {
    case "SINGLE_ELIMINATION":
      return generateSingleElimination(participantIds);
    case "DOUBLE_ELIMINATION":
      return generateDoubleElimination(participantIds);
    case "ROUND_ROBIN":
      return generateRoundRobin(participantIds);
  }
}

export interface StandingRow {
  participantId: string;
  played: number;
  wins: number;
  losses: number;
  scoreFor: number;
  scoreAgainst: number;
  diff: number;
  points: number;
}

export function computeStandings(
  participantIds: string[],
  matches: { participantAId: string | null; participantBId: string | null; scoreA: number | null; scoreB: number | null; status: string }[]
): StandingRow[] {
  const table = new Map<string, StandingRow>();
  for (const id of participantIds) {
    table.set(id, { participantId: id, played: 0, wins: 0, losses: 0, scoreFor: 0, scoreAgainst: 0, diff: 0, points: 0 });
  }

  for (const m of matches) {
    if (m.status !== "PLAYED" && m.status !== "RESOLVED") continue;
    if (!m.participantAId || !m.participantBId || m.scoreA === null || m.scoreB === null) continue;
    const a = table.get(m.participantAId);
    const b = table.get(m.participantBId);
    if (!a || !b) continue;

    a.played++; b.played++;
    a.scoreFor += m.scoreA; a.scoreAgainst += m.scoreB;
    b.scoreFor += m.scoreB; b.scoreAgainst += m.scoreA;

    if (m.scoreA > m.scoreB) { a.wins++; b.losses++; a.points += 3; }
    else if (m.scoreB > m.scoreA) { b.wins++; a.losses++; b.points += 3; }
    else { a.points += 1; b.points += 1; }
  }

  for (const row of table.values()) row.diff = row.scoreFor - row.scoreAgainst;

  return [...table.values()].sort((x, y) => y.points - x.points || y.diff - x.diff || y.scoreFor - x.scoreFor);
}
