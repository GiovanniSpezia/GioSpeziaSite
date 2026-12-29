# GioSpezia.it

Sito statico in HTML, CSS e JavaScript, senza framework. Pubblicato con GitHub Pages.

## Dove si trova cosa

| Percorso | Contenuto |
| --- | --- |
| `index.html` | Home |
| `social/` `staffexp/` `eventi/` `contact/` `privacy/` `cinema-teatro/` | Le altre pagine. Il nome della cartella è l'indirizzo della pagina: non rinominarla |
| `404.html` | Pagina di errore |
| `CNAME` | Dominio del sito: non cancellarlo |
| `css/site.css` | Tutto lo stile, diviso in sezioni numerate |
| `js/site.js` | Tutte le interazioni |
| `js/i18n.js` | Traduzione inglese |
| `js/cinema-teatro-data.js` | Voci della pagina Cinema e Teatro |
| `File/` | Programmi e plugin da scaricare |
| `fonts/` | Carattere del sito e icone |

## Immagini

| Cartella | Contenuto |
| --- | --- |
| `img/logo/` | Logo del sito e anteprima per i link condivisi |
| `img/foto/` | Foto personali |
| `img/progetti/` | Copertine dei progetti |
| `img/video/` | Copertine di YouTube e TikTok |
| `img/social/` | Foto profilo e sfondi dei canali |
| `img/community/` | Loghi di community e clienti |
| `img/eventi/` | Foto e locandine degli eventi |
| `img/proofs/` | Prove delle esperienze staff |
| `img/_archivio/` | Immagini non usate e originali |

## Modificare il sito

- **Vedere il sito sul PC:** `python -m http.server`, poi apri `http://localhost:8000`.
- **Cambiare un testo:** modificalo nella pagina, poi aggiorna la stessa frase in `js/i18n.js`, altrimenti in inglese resta in italiano.
- **Dopo una modifica a CSS o JS:** aumenta il numero dopo `?v=` in tutte le pagine, così i visitatori ricevono la versione nuova.
