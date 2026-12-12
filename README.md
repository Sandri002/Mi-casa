# Mi casa

App web (PWA) para el día a día de casa: resumen de la luz (PVPC) y el tiempo, agenda semanal de comidas y cenas con recetario y propuesta automática los viernes a las 15 h, y recibos y gastos con comparativa por meses. Mismo sistema que *La compra*: Supabase + GitHub Pages, y se entra con el mismo código de casa.

## Archivos
- `index.html`, `styles.css`, `app.js`: la app.
- `config.js`: URL y clave pública (publishable) de Supabase, la misma que en La compra.
- `supabase/setup.sql`: tablas, permisos, sincronización y fotos. Se ejecuta una vez en el SQL Editor de Supabase.
- `sw.js`, `manifest.webmanifest`, `icon-*.png`: para instalarla en el móvil y que abra sin cobertura.

## Datos externos
- Luz: Red Eléctrica (apidatos.ree.es), PVPC de la península. Los precios de mañana se publican sobre las 20:30.
- Tiempo: Open-Meteo, con la ubicación del móvil. Nombre del sitio: BigDataCloud.

## Probar sin datos reales
Abre la app con `?demo` al final de la dirección: guarda todo solo en ese navegador.
