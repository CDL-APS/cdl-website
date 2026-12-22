-- ==========================================================================
-- IL SOCIO CORREGGE UNA PROPOSTA GIÀ INVIATA — finché nessuno l'ha esaminata
-- la riporta in bozza, con tutti i suoi dati, e poi la rinvia. La licenza
-- accettata parlava della versione di prima, quindi si chiude (motivo
-- "ripresa"): per rinviare serve una nuova accettazione (invia_proposta).
-- Il motivo è diverso da "ritirata" perché non è un ritiro, e in Dashboard
-- non deve comparire fra le revoche.
-- ==========================================================================

alter table public.licenze
  drop constraint licenze_motivo_chiusura_check,
  add constraint licenze_motivo_chiusura_check
    check (motivo_chiusura in ('revocata', 'ritirata', 'rifiutata', 'sostituita', 'ripresa'));

comment on column public.licenze.motivo_chiusura is
  'Perché la licenza non è più attiva (con revocata_il): "revocata" dal socio, '
  '"ritirata" con la proposta, "rifiutata" dal direttivo, "sostituita" da una '
  'nuova accettazione allo stesso corto, "ripresa" perché il socio ha riportato '
  'la proposta in bozza per correggerla.';

create function public.riprendi_proposta(p_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.proposte
    set stato = 'bozza', nota_revisione = null
    where id = p_id and autore = (select auth.uid()) and stato = 'inviata';

  if not found then
    raise exception 'La proposta non è più in attesa: ricarica la pagina per vedere a che punto è'
      using errcode = '55000';
  end if;

  update public.licenze
    set revocata_il = now(), motivo_chiusura = 'ripresa'
    where proposta_id = p_id and revocata_il is null;
end;
$$;

revoke all on function public.riprendi_proposta(bigint) from public, anon;
grant execute on function public.riprendi_proposta(bigint) to authenticated;
