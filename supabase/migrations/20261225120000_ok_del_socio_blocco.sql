-- ==========================================================================
-- IL BLOCCO SULLE MODIFICHE DIRETTE AI CORTI DEI SOCI
--
-- Va applicato per ultimo, quando è online la gestione che usa "Proponi al
-- socio" e "Applica senza chiedere" (20261224234000_ok_del_socio.sql): il
-- database è lo stesso di cdlaps.com, e la gestione di prima riscrive il cast a
-- ogni salvataggio. I contenuti del corto di un socio passano solo dalle
-- funzioni, che danno il permesso per la loro transazione; colore, marchio CDL,
-- "solo la scheda", "pubblicata", spazi e a capo restano liberi.
-- Per spegnerlo: drop trigger ... on public.opere e on public.interpreti.
-- ==========================================================================

create function privato.guardia_contenuti()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  v_prima jsonb := to_jsonb(old);
  v_dopo jsonb := to_jsonb(new);
  v_campo text;
  v_primo_video boolean;
begin
  if current_setting('cdl.permesso', true) = 'si' or old.produzione_cdl
     or not exists (select 1 from privato.opere_soci where opera_id = old.id) then
    return new;
  end if;
  -- Il video di un corto già autorizzato allo streaming, che prima non c'era
  -- (il socio aveva mandato il file): non cambia niente di ciò che ha firmato
  v_primo_video := coalesce(btrim(old.video_url), '') = '' and coalesce(btrim(new.video_url), '') <> ''
    and privato.streaming_firmato(old.id);
  foreach v_campo in array privato.campi_col_socio() loop
    if v_campo = 'interpreti' or privato.stessa_voce(v_prima -> v_campo, v_dopo -> v_campo)
       or (v_primo_video and v_campo in ('video_url', 'trailer_url')) then
      continue;
    end if;
    raise exception 'Questo corto è di un socio: ricarica la gestione, poi usa "Proponi al socio" o "Applica senza chiedere"'
      using errcode = '55000';
  end loop;
  return new;
end;
$$;

create function privato.guardia_cast()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  v_opera bigint := case when tg_op = 'DELETE' then old.opera_id else new.opera_id end;
begin
  if coalesce(current_setting('cdl.permesso', true), '') <> 'si' and exists (
    select 1 from public.opere o join privato.opere_soci os on os.opera_id = o.id
    where o.id = v_opera and not o.produzione_cdl
  ) then
    raise exception 'Questo corto è di un socio: ricarica la gestione, poi usa "Proponi al socio" o "Applica senza chiedere"'
      using errcode = '55000';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

revoke all on function privato.guardia_contenuti(), privato.guardia_cast() from public, anon, authenticated;

create trigger opere_guardia_contenuti before update on public.opere
  for each row execute function privato.guardia_contenuti();
create trigger interpreti_guardia_cast before insert or update or delete on public.interpreti
  for each row execute function privato.guardia_cast();
