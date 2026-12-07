"""Il sito in locale, come lo serve Netlify (strumento, non fa parte del sito).

Come `python3 -m http.server`, più le due cose di netlify.toml che servono
per provare il sito:
- /eventi/<codice> risponde con evento.html (la pagina di un evento composto
  dal database);
- una pagina risponde anche senza ".html" (/eventi → eventi.html).

Non aggiunge gli header di netlify.toml (la CSP della gestione) né l'edge
function delle anteprime dei link: quelle si vedono solo online.

Uso, dalla cartella del progetto:
    python3 storico/strumenti/server.py        # http://localhost:5500
    python3 storico/strumenti/server.py 8000   # su un'altra porta
"""
import http.server
import os
import re
import sys
from functools import partial

SITO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
EVENTO = re.compile(r'^/eventi/[a-z0-9]+(?:-[a-z0-9]+)*/?$')


class Gestore(http.server.SimpleHTTPRequestHandler):
    def _riscrivi(self):
        percorso, _, resto = self.path.partition('?')
        if EVENTO.match(percorso):
            percorso = '/evento.html'
        elif '.' not in os.path.basename(percorso) and not percorso.endswith('/'):
            if os.path.isfile(os.path.join(SITO, percorso.lstrip('/') + '.html')):
                percorso += '.html'
        self.path = percorso + ('?' + resto if resto else '')

    def do_GET(self):
        self._riscrivi()
        super().do_GET()

    def do_HEAD(self):
        self._riscrivi()
        super().do_HEAD()


if __name__ == '__main__':
    porta = int(sys.argv[1]) if len(sys.argv) > 1 else 5500
    server = http.server.ThreadingHTTPServer(('', porta), partial(Gestore, directory=SITO))
    print(f'Il sito su http://localhost:{porta} (Ctrl+C per fermarlo)')
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
