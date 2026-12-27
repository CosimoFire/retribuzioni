# Retribuzioni 2025 – dataviz Radar QN

Indice con anteprime e snippet: https://cosimofire.github.io/retribuzioni/

| Dataviz | URL | Dati |
|---|---|---|
| Retribuzioni per provincia (mappa) | https://cosimofire.github.io/retribuzioni/province/ | `data/province_2025_mappa.csv`, confini `data/province.geojson` |
| Retribuzioni per settore (beeswarm Ateco) | https://cosimofire.github.io/retribuzioni/ateco/ | `data/ateco_2025_grafico.csv` |
| Retribuzioni e inflazione (retribuzione media 2014-2025 e inflazione) | https://cosimofire.github.io/retribuzioni/inflazione/ | `data/retribuzioni_inflazione.csv` |
| Retribuzioni per età (media 2025 e stima su 312 giornate) | https://cosimofire.github.io/retribuzioni/eta/ | `data/retribuzioni_eta_2025.csv` |

Fonte: INPS. Retribuzione media annua lorda dei lavoratori dipendenti, 2025. Elaborazione Radar – QN.

Note sui dati:
- media nazionale (25.176 €) = totale Inps retribuzioni / lavoratori, scritta nel codice di `ateco/index.html` e `province/index.html`: va aggiornata insieme ai CSV;
- il grafico per settore non mostra le divisioni con meno di 10mila lavoratori né le aziende in riclassificazione;
- nel CSV Ateco gli accenti scritti con l'apostrofo (Attivita') sono resi come lettere accentate;
- nel GeoJSON i nomi "Reggio di Calabria" e "Reggio nell'Emilia" sono stati allineati al CSV.

Per aggiornare un grafico basta sostituire il CSV in `data/` mantenendo le stesse colonne.

Grafico sull’inflazione: retribuzioni 2014-2024 dal documento Inps «Analisi della dinamica retributiva dei lavoratori dipendenti» (gennaio 2026), 2025 dall’Osservatorio Inps sul settore privato (novembre 2026); indice Istat Nic, medie annue (da esploradati.istat.it); la seconda linea è la retribuzione reale a prezzi del 2014. Iframe con `height="720"` e lo stesso script qui sotto.

## Snippet per il CMS

Se il CMS non accetta script basta il solo iframe: dentro un iframe il grafico adatta la propria altezza a quella indicata in `height`, senza strisce vuote. Fuori dal sito QN (app, anteprime, link diretto) lo sfondo è quello scuro dell'app, senza parametri; `?app=no` lo disattiva, `?bg=notte` lo forza ovunque.

Iframe seguito dallo script di `assets/embed.min.js` (inline, una volta per pagina basta):

```html
<iframe src="https://cosimofire.github.io/retribuzioni/province/?app=notte" width="100%" height="1100" frameborder="0" scrolling="no" title="Retribuzioni per provincia"></iframe>
<script>
(function(){if(window.__radarQNv2)return;window.__radarQNv2=1;var O="https://cosimofire.github.io";var MQ=window.matchMedia("(prefers-color-scheme:dark)");function frames(){return Array.prototype.filter.call(document.getElementsByTagName("iframe"),function(f){return(f.getAttribute("src")||"").indexOf(O+"/")===0;});}function theme(){var t=document.documentElement.getAttribute("data-theme");return t==="dark"||t==="light"?t:(MQ.matches?"dark":"light");}function bgOf(el){for(;el&&el.nodeType===1;el=el.parentElement){var c=getComputedStyle(el).backgroundColor;if(c&&c !=="transparent"&&!/rgba\([^)]*,\s*0\)$/.test(c))return c;}return null;}function send(f){try{f.contentWindow.postMessage({sentinel:"radar-qn",type:"theme",theme:theme(),bg:bgOf(f.parentElement)},O);}catch(e){}}function sendAll(){frames().forEach(send);}window.addEventListener("message",function(e){if(e.origin !==O)return;var d=e.data;if(!d||d.sentinel !=="radar-qn"||d.type !=="height")return;frames().forEach(function(f){if(f.contentWindow !==e.source)return;var h=Math.ceil(+d.height);if(h > 0&&20000 > h)f.style.height=h+"px";send(f);});});new MutationObserver(function(){sendAll();setTimeout(sendAll,400);}).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});if(MQ.addEventListener)MQ.addEventListener("change",sendAll);})();
</script>
```

```html
<iframe src="https://cosimofire.github.io/retribuzioni/ateco/?app=notte" width="100%" height="1080" frameborder="0" scrolling="no" title="Retribuzioni per settore"></iframe>
<script>
(function(){if(window.__radarQNv2)return;window.__radarQNv2=1;var O="https://cosimofire.github.io";var MQ=window.matchMedia("(prefers-color-scheme:dark)");function frames(){return Array.prototype.filter.call(document.getElementsByTagName("iframe"),function(f){return(f.getAttribute("src")||"").indexOf(O+"/")===0;});}function theme(){var t=document.documentElement.getAttribute("data-theme");return t==="dark"||t==="light"?t:(MQ.matches?"dark":"light");}function bgOf(el){for(;el&&el.nodeType===1;el=el.parentElement){var c=getComputedStyle(el).backgroundColor;if(c&&c !=="transparent"&&!/rgba\([^)]*,\s*0\)$/.test(c))return c;}return null;}function send(f){try{f.contentWindow.postMessage({sentinel:"radar-qn",type:"theme",theme:theme(),bg:bgOf(f.parentElement)},O);}catch(e){}}function sendAll(){frames().forEach(send);}window.addEventListener("message",function(e){if(e.origin !==O)return;var d=e.data;if(!d||d.sentinel !=="radar-qn"||d.type !=="height")return;frames().forEach(function(f){if(f.contentWindow !==e.source)return;var h=Math.ceil(+d.height);if(h > 0&&20000 > h)f.style.height=h+"px";send(f);});});new MutationObserver(function(){sendAll();setTimeout(sendAll,400);}).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});if(MQ.addEventListener)MQ.addEventListener("change",sendAll);})();
</script>
```
