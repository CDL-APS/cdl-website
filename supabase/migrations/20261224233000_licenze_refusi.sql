-- ==========================================================================
-- TESTI DELLA CORTOTECA — una frase in più all'articolo 5, uguale nella licenza
-- per lo streaming (versione 3) e nell'autorizzazione per la scheda (versione
-- scheda-4): CDL può correggere refusi ed errori evidenti. Frase approvata
-- dall'utente il 24 dicembre 2026. Il resto è identico alle versioni di prima,
-- da cui i testi si ricavano; l'impronta garantisce che siano uguali a
-- supabase/licenze/cortoteca-v3.txt e cortoteca-scheda-v4.txt. Vale per chi
-- firma da ora: chi ha firmato prima resta alla sua versione.
-- ==========================================================================

do $migrazione$
declare
  v record;
  v_testo text;
begin
  for v in select * from (values
    ('2', '3', 'streaming', 'Versione 2', 'Versione 3', 'Corregge gli errori su semplice segnalazione.',
     'cb8a0903427deb67f5542d4b8b8c70cb8d2bba017028211162e84f68b3af8c6b'),
    ('scheda-3', 'scheda-4', 'scheda', 'Versione scheda-3', 'Versione scheda-4', 'corregge gli errori su semplice segnalazione.',
     '2846233bfa292b83ba3bf05152c174a9e995d7055fe6d4c88787789988abdba2')
  ) as x (da, a, tipo, prima, dopo, ancora, impronta)
  loop
    select replace(replace(testo, E'\n' || v.prima || E'\n', E'\n' || v.dopo || E'\n'),
                   v.ancora, v.ancora || ' CDL può correggere refusi ed errori evidenti nei testi e nei crediti della scheda, anche senza avvisare il Concedente, che può sempre chiedere di tornare alla versione di prima.')
      into strict v_testo from public.testi_licenza where versione = v.da;
    if encode(sha256(convert_to(v_testo, 'UTF8')), 'hex') <> v.impronta then
      raise exception 'Il testo % non è uguale al file in supabase/licenze', v.a;
    end if;
    insert into public.testi_licenza (versione, tipo, testo, sha256) values (v.a, v.tipo, v_testo, v.impronta);
  end loop;
end;
$migrazione$;
