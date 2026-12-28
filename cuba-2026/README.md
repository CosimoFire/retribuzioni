# Cuba 2026 – dataviz Radar QN

Una cartella per grafico, da incorporare in iframe come per `manovra-2027`. `index.html` elenca indirizzi e codici per il CMS, gli stessi di `snippet/`.

I dati sono in `data/*.csv` (separatore `;`, virgola decimale), con la fonte di ogni riga. I file `data/*.js` sono copie usate solo aprendo le pagine da disco: se cambia un CSV vanno rigenerati.

Le foto in `img/` sono Sentinel-2 cloudless 2016 di EOX (CC BY 4.0): l'attribuzione nel piede del grafico va mantenuta.

Le immagini `img/notte-cuba-*.webp` e `img/striscia-*.webp` sono elaborate da Nasa Black Marble (Gibs): il credito nel piede va mantenuto.

`blackout_giornalieri.csv` parte da giugno 2022. La colonna `evento` segna i blackout nazionali, che non hanno un valore in megawatt.

`assets/radar.js` è quello della skill Radar con in più lo sfondo scuro nell'app QN, come in `retribuzioni/assets/radar.js`. L'altezza degli iframe si adatta con lo script del codice; il valore `height` è il massimo tra 360 e 760 px, così senza script nulla viene tagliato.
