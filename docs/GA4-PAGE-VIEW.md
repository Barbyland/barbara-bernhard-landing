# GA4 · Dos vistas por carga en el navegador

31/12/2026 · Portfolio ES/EN · Rama `fix/ga4-page-view` · Base `fd9db22`

## Diagnóstico de la versión anterior

La etiqueta prepara dos eventos independientes para el mismo destino en una única carga con consentimiento. La inicialización genera una vista automática y el portfolio solicita la otra con `send('page_view')`. No es un reintento del mismo mensaje. Esto confirma el defecto de emisión en el cliente. Las solicitudes se interceptaron antes de salir, por lo que no demuestran que GA4 procesara ambas ni permiten cuantificar el efecto histórico.

La vista automática persiste al omitir en memoria tanto el comando local `config` como el evento manual. La vista con idioma desaparece al omitir únicamente el manual. El ajuste `send_page_view: false` de `analytics.js` está en el ámbito de ese `config` y en esta instalación no suprime la vista de inicialización. No se identificó una segunda llamada local a `config` ni otro flujo receptor.

## Evidencia de solo lectura

- En Administrar → Flujos de datos, el flujo ES/EN de Netlify tiene medición mejorada desactivada y cero etiquetas de sitio conectadas. Analytics indica que la etiqueta se convirtió en contenedor de Tag Manager. El destino Analytics aparece con el activador `Initialization - All Pages`. La configuración pública contiene la opción de ignorar configuraciones duplicadas. Estos datos son compatibles con una inicialización adicional. No demuestran que un interruptor concreto sea por sí solo la causa.
- El HTML por idioma carga un solo `analytics.js`. Tras aceptar se solicita un único `gtag/js`. La cola registra consentimiento predeterminado, actualización, `js`, un `config` y un único evento manual de vista.
- No hubo llamadas a `pushState` ni `replaceState`, ni eventos `popstate` o `hashchange` durante el caso base. Al provocar cambios de historial y de fragmento en la reproducción aislada no aparecieron vistas adicionales. La detección de historial en el contenedor y la medición mejorada del flujo son ajustes distintos.

## Comparación de la captura

En contextos nuevos, después de aceptar y sin hacer clic en enlaces, ambos POST a `www.google-analytics.com/g/collect` usan `v=2`, `en=page_view`, `tid=G-TQ6G8LYER8` y el mismo título, cliente, sesión y página dentro de cada carga. Se omiten los valores de los identificadores. En la repetición con URL sintética, ambas solicitudes tenían `gcs=G101` y `npa=1`.

| Campo | Primera vista | Segunda vista |
| --- | --- | --- |
| Origen aislado | Inicialización automática | Evento manual |
| `_s` | 1 | 2 |
| `ep.site_language` | Ausente | `es` o `en` |
| `_ss`, `_fv` | Ambos 1 en contexto nuevo | Ausentes |
| `dl` en español | `/?lang=es` | `/?lang=es` |
| `dl` en inglés | `/en/` | `/en/` |
| `cid`, `sid`, `_p` | Mismos por carga | Mismos por carga |
| Tiempo desde la aceptación en una repetición ES | 2,91 s | 7,89 s |

La diferencia temporal varía con el procesamiento por lotes. No equivale a otra navegación. Se compararon los parámetros de la URL y las líneas del cuerpo POST. Los campos internos de transporte no bastan por sí solos para atribuir el origen.

**Privacidad.** En una URL de prueba, ambas vistas conservaron `probe=synthetic` en `dl`, aunque el sitio define una ubicación canónica en `sourceFields()`. Un parámetro no previsto podría salir del navegador. No se usaron datos personales en la prueba ni se confirmó que esto haya ocurrido con visitantes.

## Reproducción sin tráfico de medición

1. Obtener como texto los dos HTML públicos, `analytics.js?v=1` y `https://www.googletagmanager.com/gtag/js?id=G-TQ6G8LYER8`. Verificar que el JS del sitio coincide con la rama. La etiqueta capturada tuvo SHA-256 `ac6540d7569fabaaaedca711c1e67a4b79dc2b81712eaffbc7c5c7f1b4b10748`. Puede cambiar. No guardar la etiqueta de terceros en Git.
2. Usar un contexto nuevo de Puppeteer por caso. Se usó Chrome 159 con proxy local sin salida, DNS bloqueado, QUIC desactivado y service workers omitidos. Interceptar **antes de navegar**, servir los archivos locales bajo el origen de producción y responder localmente 204 a toda otra solicitud, incluidas las de medición. Nunca reenviar las capturas.
3. Registrar carga del script, comandos de la cola, llamadas al historial y parámetros de cada evento. Abrir `/?lang=es` y `/en/` por separado. Aceptar y esperar al menos 10,5 segundos sin navegar. Repetir con permiso guardado y rechazo. Para probar filtros, añadir `utm_source=linkedin&utm_medium=social&utm_campaign=portfolio&probe=synthetic` a la consulta.
4. Repetir con las variantes siguientes, cambiando únicamente la respuesta en memoria. Comparar mensajes por destino, carga, secuencia, idioma y contenido. No contar solamente solicitudes HTTP ni entradas de la cola.

| Control aislado | Resultado |
| --- | --- |
| Sin permiso y con rechazo | Cero cargas de la etiqueta y cero eventos |
| Aceptar ES y EN, o permiso guardado ES | Dos vistas por carga |
| Omitir evento manual ES | Una vista sin idioma |
| Omitir configuración local y manual ES | Una vista sin idioma |
| Adelantar solo la supresión automática con `set` | Una vista con idioma, pero se conserva la consulta sintética |
| Supresión global y sin manual ES | Cero vistas |
| Adelantar los ajustes existentes completos en ES y EN | Una vista con idioma y ruta canónica. Campaña permitida conservada |

## Corrección implementada · 01/01/2027

La causa en el cliente fue el alcance y el momento de aplicación de los ajustes. Al inicializarse la etiqueta, la supresión automática y la ubicación canónica solo estaban definidas para el comando de destino. El envío manual se sumaba a la vista de inicio. La configuración de la propiedad no se modificó.

En `analytics.js`, después de los dos comandos de consentimiento, se prepara un único objeto con los valores originales de ubicación, referencia, campaña, privacidad, cookies y `send_page_view: false`. Se aplica con `gtag('set', options)` antes de `gtag('js', new Date())`. El único `gtag('config', id, options)` reutiliza esos valores. Se conserva `send('page_view')` con el idioma. El alcance de `set` es global en la página. Revisarlo si se incorporan otros destinos.

Suprimir solo la vista automática dejaba la consulta sintética en la URL. Eliminar la vista manual habría perdido el idioma. Se conservaron las condiciones de carga de la etiqueta y todos los eventos personalizados.

## Prueba de transporte y resultados

La misma prueba falló en `fd9db22` y pasó con el cambio. Se utilizó el mismo archivo de Google identificado arriba, una sesión limpia por idioma y un origen de producción simulado. La tabla cuenta eventos, incluidas las líneas de un POST agrupado.

| Control por carga | Antes ES / EN | Después ES / EN |
| --- | --- | --- |
| Cargas de la etiqueta tras aceptar | 1 / 1 | 1 / 1 |
| Eventos page_view | 2 / 2 | 1 / 1 |
| Vistas sin idioma | 1 / 1 | 0 / 0 |
| Clics de CV | 9 / 9 | 9 / 9 |
| URL canónica sin el marcador de prueba | No / No | Sí / Sí |

Una segunda copia oficial de `gtag.js` obtenida el 01/01/2027 (SHA-256 `2cb07bc35c33eb2198872387f5cbff6aefa8a8a60e3cc2ae66425f06829f10fa`) también pasó en ambos idiomas. Se verificaron la campaña permitida, la referencia limitada al origen, las tres ubicaciones de descarga y los tres perfiles. Ninguna solicitud de medición salió del navegador. La prueba mide la emisión del cliente, no la recepción en los informes.

### Cómo repetir la regresión

1. Ejecutar `npm run build` y `npm run test:analytics`. Esta última prueba, incluida en GitHub Actions, usa un cargador inerte. Comprueba el orden consentimiento → set → js → config, la igualdad de ajustes y una única vista manual en ambos idiomas y en la redirección.
2. Para verificar también el transporte, usar una copia de confianza del cargador oficial `https://www.googletagmanager.com/gtag/js?id=G-TQ6G8LYER8` guardada fuera del repositorio. Ejecutar `node scripts/ga4-transport-check.mjs "ruta/al/gtag.js"`. No incorporar el archivo de Google al proyecto. El ensayo se ejecuta aparte para evitar descargas de terceros en CI.
3. El script sirve el build local y la etiqueta mediante interceptación, sin reenviar tráfico. Tras aceptar espera 10,5 segundos, simula nueve clics sin abrir archivos y deja siete segundos más para lotes. Exige una vista, idioma y parámetros esperados, y un evento por perfil y ubicación. Un fallo de carga no puede pasar como cero duplicados.

### Regresión de la rama

Pasaron sincronización ES/EN, build, lint, 20/20 pruebas Node y 42 eventos de la cola por idioma. Se verificaron rechazo, aceptación, cambio de preferencia, retirada, borrado de cookies, expiración, navegación, exclusión en localhost, previews, HTTP y builds sin ID. Pa11y informó cero errores por idioma a 375 y 1440 px. Siguen los 13 y 14 avisos manuales de contraste, respectivamente. Windows notificó al cerrar Chrome que algunos procesos secundarios ya habían terminado. Las pruebas devolvieron código 0.

## Verificación de producción · 01/01/2027

El [PR #7](https://github.com/Barbyland/barbara-bernhard-landing/pull/7) conservó el SHA aprobado `f321e0f608d7310ecfc7d66f124936960cd7e9b0`. Pasaron [Actions del PR](https://github.com/Barbyland/barbara-bernhard-landing/actions/runs/53228014991) y [Deploy Preview](https://deploy-preview-7--barbara-bernhard.netlify.app/). El [merge en main](https://github.com/Barbyland/barbara-bernhard-landing/commit/5e045a31f5b3c9c5030ad9723d3452a8550c6ece) (`5e045a3`) tiene el mismo árbol y pasó [Actions de producción](https://github.com/Barbyland/barbara-bernhard-landing/actions/runs/53228719496).

Se consultaron directamente [ES](https://barbara-bernhard.netlify.app/?lang=es) y [EN](https://barbara-bernhard.netlify.app/en/) en Netlify. Los HTML normalizados con el ID de producción y los scripts y estilos coincidieron con la versión aprobada. Los 49 recursos internos respondieron con HTTP 200. Los seis PDF coincidieron con los [SHA-256 de referencia](../tests/cv-sha256.json).

| Transporte interceptado por idioma | ES | EN |
| --- | --- | --- |
| Vistas al aceptar | 1 | 1 |
| Idioma de la vista y de los clics | `es` | `en` |
| Eventos `cv_download_click` únicos | 9 de 9 | 9 de 9 |
| Ubicación sin consulta ni fragmento | `/` | `/en/` |

Para el transporte se sustituyó en memoria la lectura de `dist` por los HTML, JS y CSS obtenidos de producción. Chrome ejecutó estos archivos y la etiqueta oficial (SHA-256 `2cb07bc35c33eb2198872387f5cbff6aefa8a8a60e3cc2ae66425f06829f10fa`) sin salida de red. Se conservó la campaña permitida, se redujo la referencia al origen y se descartó el marcador sintético. Se contó un clic por perfil y ubicación. No se enviaron eventos a GA4 ni se consultaron recuentos procesados.

En una segunda ejecución, la recarga con permiso guardado añadió una sola vista por idioma. Al revocar el permiso, las cookies de GA4 pasaron de dos a cero en cada idioma y la recarga de retirada no añadió vistas.

Con el sitio en línea y el cargador interceptado se validaron 42 eventos de la cola por idioma, redirección al inglés, rechazo, aceptación, cambio de preferencia, expiración y borrado de cookies. Se verificó la exclusión en localhost y 127.0.0.1 con el build servido por interceptación. En la preview real, aceptar y recargar en ES y EN dejó el ID vacío, sin etiqueta, cola ni cookies de GA4. No se modificó la configuración de Analytics ni de Tag Manager.

## Referencias

- [Google Analytics · Vistas automáticas y cambios de historial](https://developers.google.com/analytics/devguides/collection/ga4/views)
- [Google tag · Alcance y precedencia de parámetros](https://developers.google.com/tag-platform/gtagjs/reference)
- [Google Analytics · Configuraciones duplicadas](https://support.google.com/analytics/answer/12329709?hl=es)
