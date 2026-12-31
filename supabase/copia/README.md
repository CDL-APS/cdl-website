# La copia di sicurezza

Ogni notte, fra le 3 e le 4, lo script `copia-notturna.gs` salva nella cartella
"web/backup database" del Drive di ciao@ tutto il contenuto del database e le
immagini nuove. Il piano gratuito di Supabase non fa copie.

- `database/`: un JSON al giorno. Restano gli ultimi 30 giorni, poi il primo del
  mese per sei mesi; gli altri vanno nel cestino.
- `immagini/` e `proposte/`: i file, col percorso nel nome (`opere__path.jpg` era
  `opere/path.jpg`). Le versioni leggere non ci sono: le rifà la gestione.

Dentro ci sono dati dei soci e licenze: la cartella non si condivide. Non ci
sono le password né lo schema `ponte` dell'Agente Festival.

## Installarla (o rifarla)

1. Con l'account ciao@: script.google.com → Nuovo progetto → incollare
   `copia-notturna.gs` → salvare.
2. Lanciare `installa` e dare i permessi. Nel registro compare un'impronta.
3. L'impronta va nel database:
   ```sql
   insert into privato.impostazioni (chiave, valore)
   values ('copia_chiave', jsonb_build_object('impronta', '<impronta>'))
   on conflict (chiave) do update set valore = excluded.valore, modificato_il = now();
   ```
4. Lanciare `copiaNotturna` per la prima copia (la prima dura
   quattro o cinque minuti, le altre pochi secondi).

La chiave resta nelle proprietà dello script; per cambiarla si cancella `CHIAVE`
e si rifanno i passi 2 e 3. Se una notte va male, o una tabella si dimezza,
arriva una mail.

## Ripristinare

In un progetto nuovo, o dopo una perdita (mai alla cieca sul database vivo:
prima si guarda che cosa manca; per poche righe si reinseriscono solo quelle):

1. Le migrazioni di `supabase/migrations/`, in ordine, e le Edge Function.
2. Gli account: per ogni voce di `utenti`, `auth.admin.createUser` con lo
   stesso `id` e la stessa `email` (`email_confirm: true`). Gli id contano: a
   loro sono legate proposte e licenze.
3. Le tabelle, tutte in una transazione, coi trigger spenti. `<righe>` è
   l'elenco sotto `tabelle` → `public.opere` del JSON:
   ```sql
   begin;
   set local session_replication_role = replica;
   truncate public.opere cascade;  -- toglie i dati che ci mettono le migrazioni
   insert into public.opere overriding system value
   select * from jsonb_populate_recordset(null::public.opere, '<righe>'::jsonb);
   -- … le altre tabelle; `cascade` svuota anche quelle collegate: prima si
   -- svuotano tutte, poi si riempiono
   commit;
   ```
   Poi si riallineano i contatori degli `id` (`setval` al valore più alto).
4. I file negli spazi `immagini` e `proposte`, rimettendo `/` al posto di `__`.
5. I redattori riattivano il codice, i soci scelgono la password da un
   collegamento nuovo.

Provato il 30 dicembre 2026: la copia ha tutte le righe e tutti i file, e ogni
riga riletta dal JSON è uguale all'originale. Un ripristino intero su un
progetto nuovo non è mai stato fatto.
