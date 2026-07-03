export const FORMAT_LABELS: Record<string, string> = {
  SINGLE_ELIMINATION: "Eliminación simple",
  DOUBLE_ELIMINATION: "Eliminación doble",
  ROUND_ROBIN: "Liga (todos contra todos)",
};

export const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Borrador",
  PUBLISHED: "Inscripciones abiertas",
  IN_PROGRESS: "En curso",
  FINISHED: "Finalizado",
  CANCELLED: "Cancelado",
};

export const STATUS_STYLES: Record<string, string> = {
  DRAFT: "bg-foreground-muted/10 text-foreground-muted",
  PUBLISHED: "bg-accent-2/15 text-accent-2",
  IN_PROGRESS: "bg-success/15 text-success",
  FINISHED: "bg-foreground-muted/10 text-foreground-muted",
  CANCELLED: "bg-danger/15 text-danger",
};

export const MATCH_STATUS_LABELS: Record<string, string> = {
  PENDING: "Pendiente",
  PLAYED: "Jugado",
  DISPUTED: "En disputa",
  RESOLVED: "Resuelto por admin",
  CANCELLED_NO_ENTRANTS: "Sin rivales",
};

export const MODE_LABELS: Record<string, string> = {
  INDIVIDUAL: "Individual",
  TEAM: "Equipos",
};
