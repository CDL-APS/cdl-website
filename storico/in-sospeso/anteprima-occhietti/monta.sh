#!/bin/bash
# Monta l'anteprima degli occhietti in una copia del sito, senza toccare il
# progetto, e la apre su http://localhost:5510 (Ctrl+C per fermarla).
#   bash storico/in-sospeso/anteprima-occhietti/monta.sh [cartella] [porta]
set -e
qui="$(cd "$(dirname "$0")" && pwd)"
sito="$(cd "$qui/../../.." && pwd)"
copia="${1:-$(mktemp -d)}"
porta="${2:-5510}"

mkdir -p "$copia"
if [ -n "$(ls -A "$copia")" ]; then echo "La cartella $copia non è vuota: scegline un'altra."; exit 1; fi
cd "$sito"
git ls-files -z -c -o --exclude-standard | xargs -0 -I{} rsync -R "{}" "$copia/"
cp -R "$qui/../occhietti-ruoli/svg" "$copia/assets/img/occhietti"
cp "$qui/prova-occhietti.css" "$copia/assets/css/"
cp "$qui/prova-occhietti.js" "$copia/assets/js/"
# il foglio dopo gli altri, lo script prima di opera.js (riscrive mostraCorto)
perl -0pi -e 's#</head>#<link rel="stylesheet" href="/assets/css/prova-occhietti.css"></head>#; s#(<script src="assets/js/opera\.js)#<script src="/assets/js/prova-occhietti.js"></script>$1#' "$copia/opera.html"
grep -q 'prova-occhietti.js' "$copia/opera.html" || { echo "opera.html è cambiata: lo script va aggiunto a mano prima di opera.js."; exit 1; }
# una fila più lunga per le richieste: con quella predefinita (5) il server
# perde qualche file quando la pagina ne chiede tanti insieme
perl -pi -e 's/^(\s*)(server = http\.server\.ThreadingHTTPServer)/$1http.server.ThreadingHTTPServer.request_queue_size = 128\n$1$2/' "$copia/storico/strumenti/server.py"

echo "Copia in $copia"
echo "Apri http://localhost:$porta/opera?film=lagrandebuca&occhi=a (oppure b, c)"
exec python3 "$copia/storico/strumenti/server.py" "$porta"
