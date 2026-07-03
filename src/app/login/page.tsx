import { signIn } from "@/lib/auth";
import { Trophy } from "lucide-react";

const ERROR_MESSAGES: Record<string, string> = {
  NoInvitado:
    "Tu correo todavía no fue agregado por un administrador. Pide que te inviten a la plataforma primero.",
  Configuration: "Hubo un problema de configuración del login. Intenta nuevamente más tarde.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; callbackUrl?: string }>;
}) {
  const { error, callbackUrl } = await searchParams;

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/10">
        <Trophy className="h-7 w-7 text-accent" />
      </div>
      <h1 className="text-2xl font-bold">Ingresar a TorneoHub</h1>
      <p className="mt-2 text-sm text-foreground-muted">
        El acceso es solo por invitación. Si el administrador ya cargó tu correo, inicia sesión con la
        misma cuenta de Google o Microsoft.
      </p>

      {error && (
        <div className="mt-5 w-full rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {ERROR_MESSAGES[error] ?? "No pudimos iniciar tu sesión. Intenta nuevamente."}
        </div>
      )}

      <div className="mt-8 flex w-full flex-col gap-3">
        <form
          action={async () => {
            "use server";
            await signIn("google", { redirectTo: callbackUrl ?? "/" });
          }}
        >
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-3 rounded-lg border border-border-subtle bg-background-card px-4 py-3 font-medium transition hover:border-accent/50"
          >
            Continuar con Google
          </button>
        </form>

        <form
          action={async () => {
            "use server";
            await signIn("microsoft-entra-id", { redirectTo: callbackUrl ?? "/" });
          }}
        >
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-3 rounded-lg border border-border-subtle bg-background-card px-4 py-3 font-medium transition hover:border-accent/50"
          >
            Continuar con Microsoft
          </button>
        </form>
      </div>
    </div>
  );
}
