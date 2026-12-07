-- Gli Short Talks nei blocchi del modello (modello-evento.js), come Short
-- Talks #1 in 20261112210000_eventi_a_blocchi.sql: logo, colore, post
-- Instagram, presentazione e serate delle cinque pagine scritte a mano
-- (short-talks-2.html, short-talks-3-x-laiff.html, short-talks-al-not-2025.html,
-- short-talks-al-not-2026.html, short-talks-off-1.html).
--
-- I dati non sono stati ricopiati a mano: li ha ricavati dall'HTML di ogni
-- pagina uno script, che da short-talks-1.html ricava esattamente i blocchi
-- già nel database. Con questi dati il modello compone le cinque pagine
-- identiche alle originali (stessa struttura del <main>, schermate uguali
-- pixel per pixel a 1440 e 375 px; verifica del 7 dicembre 2026, con le
-- copie di riserva in data/eventi.json, che contengono gli stessi dati).
--
-- Finché MODELLO_EVENTI (dati.js) è spento queste colonne non si vedono:
-- ogni evento usa ancora la sua pagina scritta a mano.

update public.eventi set
  logo = 'assets/img/eventi/loghi/short-talks-2.png',
  colore = '#ff0000',
  instagram = 'https://www.instagram.com/p/DExh3JboXF0/',
  presentazione = $testo$Dopo il successo della prima edizione, Short Talks torna al **C'entro Supercinema di Santarcangelo** lunedì **23 dicembre 2024**, per un'altra serata dedicata al cinema giovane e indipendente. È anche il giorno della première del nuovo cortometraggio CDL, **Quarto Livello**.$testo$,
  blocchi = $blocchi$[
  {
    "tipo": "programma",
    "titolo": "Tre cortometraggi",
    "nota": "Conduce Francesco Pasquinelli. Dopo ogni corto, il dialogo con autori, troupe e cast.",
    "gruppi": [
      {
        "numerato": true,
        "voci": [
          {
            "titolo": "Verso Mare",
            "riga": "Gabriele Rattini · 2024",
            "opera_id": 3
          },
          {
            "titolo": "Un Giorno",
            "riga": "Francesco Bortolan"
          },
          {
            "titolo": "Quarto Livello",
            "riga": "Francesco Pasquinelli · CDL · 2024 · 15'",
            "opera_id": 2
          }
        ]
      }
    ],
    "descrizione_foto": "Foto della serata del 23 dicembre",
    "foto": [
      {
        "immagine": "assets/img/eventi/short-talks-2/serate/serata-23-12-01.jpg",
        "larghezza": 1080,
        "altezza": 1080
      },
      {
        "immagine": "assets/img/eventi/short-talks-2/serate/serata-23-12-02.jpg",
        "larghezza": 1080,
        "altezza": 1079
      },
      {
        "immagine": "assets/img/eventi/short-talks-2/serate/serata-23-12-03.jpg",
        "larghezza": 1080,
        "altezza": 1080
      },
      {
        "immagine": "assets/img/eventi/short-talks-2/serate/serata-23-12-04.jpg",
        "larghezza": 1080,
        "altezza": 1080
      },
      {
        "immagine": "assets/img/eventi/short-talks-2/serate/serata-23-12-05.jpg",
        "larghezza": 1080,
        "altezza": 1079
      },
      {
        "immagine": "assets/img/eventi/short-talks-2/serate/serata-23-12-06.jpg",
        "larghezza": 1080,
        "altezza": 1080
      },
      {
        "immagine": "assets/img/eventi/short-talks-2/serate/serata-23-12-07.jpg",
        "larghezza": 1080,
        "altezza": 1080
      },
      {
        "immagine": "assets/img/eventi/short-talks-2/serate/serata-23-12-08.jpg",
        "larghezza": 1080,
        "altezza": 1080
      },
      {
        "immagine": "assets/img/eventi/short-talks-2/serate/serata-23-12-09.jpg",
        "larghezza": 1080,
        "altezza": 1080
      },
      {
        "immagine": "assets/img/eventi/short-talks-2/serate/serata-23-12-10.jpg",
        "larghezza": 1080,
        "altezza": 1080
      },
      {
        "immagine": "assets/img/eventi/short-talks-2/serate/serata-23-12-11.jpg",
        "larghezza": 1080,
        "altezza": 1079
      }
    ]
  }
]$blocchi$::jsonb
where codice = 'short-talks-2';

update public.eventi set
  logo = 'assets/img/eventi/loghi/short-talks-3-x-laiff.png',
  colore = '#f00084',
  instagram = 'https://www.instagram.com/p/DSnN3muDDuW/',
  presentazione = $testo$La terza edizione di Short Talks coincide con la serata conclusiva di **Luoghi dell'Anima – Italian Film Festival**, domenica **14 dicembre 2025** al **C'entro Supercinema di Santarcangelo**. In apertura introduce **Steve Della Casa**, direttore artistico del festival, in dialogo con **Mario Martone** e **Ippolita Di Majo**, rispettivamente regista e sceneggiatrice del film _Fuori_. Si prosegue poi con la rassegna curata da CDL, pensata in continuità con le tematiche e l'identità del festival.$testo$,
  blocchi = $blocchi$[
  {
    "tipo": "programma",
    "titolo": "I corti",
    "nota": "Conduce Francesco Pasquinelli.",
    "gruppi": [
      {
        "numerato": true,
        "voci": [
          {
            "titolo": "Il Posto Vuoto",
            "riga": "Giuseppe Fonti · Commedia drammatica · 15'"
          },
          {
            "titolo": "La Partenza",
            "riga": "Alessio Petrillo · CDL e Arkadia Studios · Realismo magico · 5'"
          },
          {
            "titolo": "Julián",
            "riga": "Umberto Baldacci · Coming-of-age · 20'"
          }
        ]
      }
    ],
    "descrizione_foto": "Foto della serata del 14 dicembre",
    "foto": [
      {
        "immagine": "assets/img/eventi/short-talks-3-x-laiff/serate/serata-14-12-01.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-3-x-laiff/serate/serata-14-12-02.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-3-x-laiff/serate/serata-14-12-03.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-3-x-laiff/serate/serata-14-12-04.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-3-x-laiff/serate/serata-14-12-05.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-3-x-laiff/serate/serata-14-12-06.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-3-x-laiff/serate/serata-14-12-07.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-3-x-laiff/serate/serata-14-12-08.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-3-x-laiff/serate/serata-14-12-09.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-3-x-laiff/serate/serata-14-12-10.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-3-x-laiff/serate/serata-14-12-11.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-3-x-laiff/serate/serata-14-12-12.jpg",
        "larghezza": 1080,
        "altezza": 1350
      }
    ]
  }
]$blocchi$::jsonb
where codice = 'short-talks-3-x-laiff';

update public.eventi set
  logo = 'assets/img/eventi/loghi/short-talks-al-not-2025.png',
  colore = '#e47800',
  instagram = 'https://www.instagram.com/p/DQcZEIEjNWi/',
  presentazione = $testo$Domenica **31 agosto 2025**, per l'ottava edizione del **Nòt Film Fest**, Short Talks cura al **Teatro Il Lavatoio di Santarcangelo** la presentazione della sezione **Emilia Romagna Filmmakers**. Sette cortometraggi in concorso, firmati da autori della regione e organizzati in blocchi tematici.$testo$,
  blocchi = $blocchi$[
  {
    "tipo": "programma",
    "gruppi": [
      {
        "titolo": "Identità pay-per-view",
        "numerato": true,
        "voci": [
          {
            "titolo": "Hardcore",
            "riga": "Francesco Barozzi · 19'"
          },
          {
            "titolo": "Non Puoi Capirmi",
            "riga": "Christian Dei · 18'"
          }
        ]
      },
      {
        "titolo": "Destini sospesi",
        "numerato": true,
        "voci": [
          {
            "titolo": "Rapacità",
            "riga": "Martina Mele · 12'"
          },
          {
            "titolo": "Little Bird",
            "riga": "Sara Schiavone · 14'"
          }
        ]
      },
      {
        "titolo": "Dove resta il silenzio",
        "numerato": true,
        "voci": [
          {
            "titolo": "Andrea",
            "riga": "Gabriele Rattini · 9'",
            "opera_id": 5
          },
          {
            "titolo": "La Blatta e la Formica",
            "riga": "Marco La Ferrara · 15'"
          },
          {
            "titolo": "Previsioni",
            "riga": "Tommaso Dondi · 6'"
          }
        ]
      }
    ],
    "descrizione_foto": "Foto della serata del 31 agosto",
    "foto": [
      {
        "immagine": "assets/img/eventi/short-talks-al-not-2025/serate/serata-31-08-01.jpg",
        "larghezza": 1080,
        "altezza": 1080
      },
      {
        "immagine": "assets/img/eventi/short-talks-al-not-2025/serate/serata-31-08-02.jpg",
        "larghezza": 1080,
        "altezza": 1080
      },
      {
        "immagine": "assets/img/eventi/short-talks-al-not-2025/serate/serata-31-08-03.jpg",
        "larghezza": 1080,
        "altezza": 1080
      },
      {
        "immagine": "assets/img/eventi/short-talks-al-not-2025/serate/serata-31-08-04.jpg",
        "larghezza": 1080,
        "altezza": 1080
      },
      {
        "immagine": "assets/img/eventi/short-talks-al-not-2025/serate/serata-31-08-05.jpg",
        "larghezza": 1080,
        "altezza": 1079
      }
    ]
  }
]$blocchi$::jsonb
where codice = 'short-talks-al-not-2025';

update public.eventi set
  logo = 'assets/img/eventi/loghi/short-talks-al-not-2026.png',
  colore = '#0c7830',
  instagram = 'https://www.instagram.com/p/Dc09JGuiLzy/',
  presentazione = $testo$Per il secondo anno consecutivo Short Talks porta al **Nòt Film Fest** la sezione **Emilia Romagna Filmmakers**, dedicata ai cortometraggi di autori della regione: sabato **29 agosto 2026**, al **C'entro Supercinema di Santarcangelo** in sala Antonioni.$testo$,
  blocchi = $blocchi$[
  {
    "tipo": "programma",
    "gruppi": [
      {
        "titolo": "Primo blocco",
        "numerato": true,
        "voci": [
          {
            "titolo": "Saluti da Rimini",
            "riga": "Lorenzo Ferrero · 12'"
          },
          {
            "titolo": "Lighèia",
            "riga": "Nicolò Ferrara · 18'"
          },
          {
            "titolo": "The Boy's Gaze",
            "riga": "Niccolò Salvato · 10'"
          }
        ]
      },
      {
        "titolo": "Secondo blocco",
        "numerato": true,
        "voci": [
          {
            "titolo": "Destiny",
            "riga": "Luca Canarecci · 13'"
          },
          {
            "titolo": "Migliori Amici",
            "riga": "Lorenzo Dellapasqua · 14'"
          },
          {
            "titolo": "Agata's Pact",
            "riga": "Alessio Petrillo · 15'"
          }
        ]
      },
      {
        "titolo": "Terzo blocco",
        "numerato": true,
        "voci": [
          {
            "titolo": "Cose Particolari Durante Le Messe",
            "riga": "Emma Gasparini Papotti · 14'"
          },
          {
            "titolo": "La Mancanza del Sedano",
            "riga": "Tomas Leardini · 16'"
          },
          {
            "titolo": "Songs of Salt",
            "riga": "Isabella Bazoni · 10'"
          }
        ]
      }
    ],
    "descrizione_foto": "Foto della serata del 29 agosto",
    "foto": [
      {
        "immagine": "assets/img/eventi/short-talks-al-not-2026/serate/serata-29-08-01.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-al-not-2026/serate/serata-29-08-02.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-al-not-2026/serate/serata-29-08-03.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-al-not-2026/serate/serata-29-08-04.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-al-not-2026/serate/serata-29-08-05.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-al-not-2026/serate/serata-29-08-06.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-al-not-2026/serate/serata-29-08-07.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-al-not-2026/serate/serata-29-08-08.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-al-not-2026/serate/serata-29-08-09.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-al-not-2026/serate/serata-29-08-10.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-al-not-2026/serate/serata-29-08-11.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-al-not-2026/serate/serata-29-08-12.jpg",
        "larghezza": 1080,
        "altezza": 1350
      }
    ]
  }
]$blocchi$::jsonb
where codice = 'short-talks-al-not-2026';

update public.eventi set
  logo = 'assets/img/eventi/loghi/short-talks-off-1.png',
  colore = '#ff0000',
  instagram = null,
  presentazione = $testo$Fra aprile e maggio 2025 Short Talks esce dalla solita sala: nasce così **Short Talks OFF**, lo spin-off del format, con quattro appuntamenti al **Centro Polifunzionale Il Pallone** di Bologna.$testo$,
  blocchi = $blocchi$[
  {
    "tipo": "programma",
    "titolo": "Mercoledì 30 aprile",
    "nota": "Musica: @bwude",
    "gruppi": [
      {
        "numerato": true,
        "voci": [
          {
            "titolo": "La Media",
            "riga": "Mario Pio Adamo"
          },
          {
            "titolo": "I Sogni Vivono Solo di Notte",
            "riga": "Christian Dei"
          },
          {
            "titolo": "Andrea",
            "riga": "Gabriele Rattini",
            "opera_id": 5
          }
        ]
      }
    ],
    "descrizione_foto": "Foto della serata del 30 aprile",
    "foto": [
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-30-04-01.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-30-04-02.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-30-04-03.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-30-04-04.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-30-04-05.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-30-04-06.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-30-04-07.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-30-04-08.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-30-04-09.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-30-04-10.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-30-04-11.jpg",
        "larghezza": 1080,
        "altezza": 1350
      }
    ],
    "instagram": "https://www.instagram.com/p/DJPqBVaIf1K/"
  },
  {
    "tipo": "programma",
    "titolo": "Giovedì 8 maggio",
    "nota": "Con @sayonarafilm e @50hinbarca · Musica: @argine_____",
    "gruppi": [
      {
        "numerato": true,
        "voci": [
          {
            "titolo": "Il Martello",
            "riga": "Francesco Pasquinelli · CDL"
          },
          {
            "titolo": "Il Vizio",
            "riga": "Mario Pio Adamo"
          },
          {
            "titolo": "Scatti Smarriti",
            "riga": "Daniele Fugarese"
          }
        ]
      }
    ],
    "descrizione_foto": "Foto della serata del 8 maggio",
    "foto": [
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-08-05-01.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-08-05-02.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-08-05-03.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-08-05-04.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-08-05-05.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-08-05-06.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-08-05-07.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-08-05-08.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-08-05-09.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-08-05-10.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-08-05-11.jpg",
        "larghezza": 1080,
        "altezza": 1350
      }
    ],
    "instagram": "https://www.instagram.com/p/DJkAuLyIxsr/"
  },
  {
    "tipo": "programma",
    "titolo": "Giovedì 15 maggio",
    "nota": "Musica: @argine_____",
    "gruppi": [
      {
        "numerato": true,
        "voci": [
          {
            "titolo": "蝴蝶 – La Farfalla",
            "riga": "Antonio Marsicano"
          },
          {
            "titolo": "Lupara Verde",
            "riga": "Gabriele Rattini",
            "opera_id": 4
          },
          {
            "titolo": "La Noche No Existe",
            "riga": "Simone Franzolini"
          }
        ]
      }
    ],
    "descrizione_foto": "Foto della serata del 15 maggio",
    "foto": [
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-15-05-01.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-15-05-02.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-15-05-03.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-15-05-04.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-15-05-05.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-15-05-06.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-15-05-07.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-15-05-08.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-15-05-09.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-15-05-10.jpg",
        "larghezza": 1080,
        "altezza": 1350
      }
    ],
    "instagram": "https://www.instagram.com/p/DJzRXcoohgx/"
  },
  {
    "tipo": "programma",
    "titolo": "Giovedì 22 maggio",
    "nota": "Musica: @teo_love_unity",
    "gruppi": [
      {
        "numerato": true,
        "voci": [
          {
            "titolo": "Agape",
            "riga": "Alessio Petrillo"
          },
          {
            "titolo": "120MM",
            "riga": "Lorenzo Dellapasqua"
          },
          {
            "titolo": "Quarto Livello",
            "riga": "Francesco Pasquinelli · CDL",
            "opera_id": 2
          }
        ]
      }
    ],
    "descrizione_foto": "Foto della serata del 22 maggio",
    "foto": [
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-22-05-01.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-22-05-02.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-22-05-03.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-22-05-04.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-22-05-05.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-22-05-06.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-22-05-07.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-22-05-08.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-22-05-09.jpg",
        "larghezza": 1080,
        "altezza": 1350
      },
      {
        "immagine": "assets/img/eventi/short-talks-off-1/serate/serata-22-05-10.jpg",
        "larghezza": 1080,
        "altezza": 1350
      }
    ],
    "instagram": "https://www.instagram.com/p/DKK3W1ro9F1/"
  }
]$blocchi$::jsonb
where codice = 'short-talks-off-1';
