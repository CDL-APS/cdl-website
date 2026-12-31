// ==========================================================================
// COPIA — dà allo script del Drive (supabase/copia/copia-notturna.gs) tutto il
// contenuto del database e l'elenco dei file, con un indirizzo per scaricarli.
//
// Riceve { "chiave": "<64 caratteri>" }. La verifica il database
// (public.copia_dati, riservata alla chiave segreta): qui non c'è niente di
// segreto. Quelli dello spazio privato "proposte" hanno un indirizzo firmato
// che vale un'ora.
//
// Pubblicata senza verifica del JWT: chi chiama è uno script, non un utente.
// Niente intestazioni CORS: da una pagina web non si deve poter chiamare.
// ==========================================================================
import { createClient } from "jsr:@supabase/supabase-js@2";

const VALIDITA = 3600; // secondi

function rispondi(stato: number, corpo: unknown): Response {
  return new Response(JSON.stringify(corpo), {
    status: stato,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return rispondi(405, { errore: "Metodo non ammesso" });

  let chiave = "";
  try {
    const corpo = await req.json();
    chiave = typeof corpo?.chiave === "string" ? corpo.chiave.trim() : "";
  } catch {
    return rispondi(400, { errore: "Richiesta non valida" });
  }
  if (!/^[0-9a-f]{64}$/.test(chiave)) return rispondi(401, { errore: "Chiave non valida" });

  const url = Deno.env.get("SUPABASE_URL");
  const segreta = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !segreta) return rispondi(500, { errore: "Funzione non configurata" });
  const admin = createClient(url, segreta, { auth: { persistSession: false, autoRefreshToken: false } });

  const { data, error } = await admin.rpc("copia_dati", { p_chiave: chiave });
  if (error) {
    if (error.code === "42501") return rispondi(401, { errore: "Chiave non valida" });
    console.error("copia_dati", error.message);
    return rispondi(500, { errore: "Copia non riuscita" });
  }

  for (const spazio of ["immagini", "proposte"]) {
    const file = data.file.filter((f: { spazio: string }) => f.spazio === spazio);
    if (!file.length) continue;
    if (spazio === "immagini") {
      for (const f of file) f.indirizzo = admin.storage.from(spazio).getPublicUrl(f.nome).data.publicUrl;
      continue;
    }
    const firmati = await admin.storage.from(spazio).createSignedUrls(file.map((f: { nome: string }) => f.nome), VALIDITA);
    if (firmati.error) {
      console.error("createSignedUrls", firmati.error.message);
      return rispondi(500, { errore: "Elenco dei file non riuscito" });
    }
    file.forEach((f: { indirizzo?: string }, i: number) => { f.indirizzo = firmati.data[i].signedUrl; });
  }
  return rispondi(200, data);
});
