# Café Petropolys — Rediseño premium

Landing estática en español, lista para subir a GitHub Pages o a un hosting estático. No requiere instalar dependencias ni ejecutar un proceso de compilación.

## Publicación

1. Descomprime el ZIP.
2. Sube `index.html`, `styles.css`, `script.js`, `robots.txt` y la carpeta `assets/` a la raíz del sitio.
3. Conserva el archivo `CNAME` existente en tu repositorio. El ZIP recibido no contenía ese archivo, por lo que esta entrega no inventa ni cambia el dominio.
4. Una vez confirmado tu dominio, convierte `og:image`, `image` del schema y `hasMenu` a URLs absolutas de ese dominio. Añade también `og:url` y un enlace canonical con la dirección oficial; el archivo recibido no la especificaba.
5. Abre la página publicada y comprueba las imágenes, los teléfonos y las redes.

Puedes revisar el proyecto localmente abriendo `index.html` en un navegador moderno. Para reproducir un hosting estático, también puedes usar `python -m http.server 8000` en esta carpeta y abrir `http://localhost:8000`.

## Qué cambió

- Identidad consistente con crema, naranja `#FF800D`, amarillo `#FFB300`, vino, café oscuro y verde oscuro en los botones secundarios.
- Portada con la fotografía compartida el 5 de octubre, titular protagonista, llamadas al menú y WhatsApp e información 24/7.
- Navegación sticky con menú móvil, enlaces nativos y estado activo. Los anchors respetan la altura del encabezado y el historial del navegador.
- Galería uniforme sin nombres de platillos: cuatro columnas en escritorio, dos en móvil.
- El menú se muestra antes de la galería de Platillos; conserva seis categorías con las páginas existentes, completas y sin recorte.
- Textos pequeños ampliados en escritorio y móvil.
- Dirección: Calle 70 núm. 530, entre 69 y 71, Centro, detrás de la terminal de ADO Mérida.
- Pagos con tarjeta y transferencia, y facturación del consumo, con la indicación “Envíanos tus datos fiscales”, visibles en Pedidos.
- Nosotros con composición editorial y las cuatro fotografías reales del interior, ampliables en el visor de imágenes.
- Dos tarjetas de pedidos con turno disponible destacado.
- Las cinco reseñas originales, con sus textos, autores, estrellas y antigüedad recopilada, sobre fondo café cálido.
- Dirección, mapa interactivo integrado de Google Maps, WhatsApp y SVG de TikTok, Instagram y Facebook en mayor tamaño.
- Tipografías Fraunces y Montserrat incluidas localmente con sus licencias.
- Versiones WebP para mostrar la página; los JPG, JPEG y PNG originales permanecen intactos y se abren en el visor ampliado.

## Pedidos por horario

Se utiliza `America/Merida`, independientemente de la zona horaria del dispositivo:

| Horario de Mérida | WhatsApp |
| --- | --- |
| 6:00 AM a antes de 6:00 PM | 999 224 9678 |
| 6:00 PM a antes de 6:00 AM | 999 546 3816 |

Los botones automáticos actualizan su destino cada 30 segundos, al recuperar el foco, al volver a la pestaña y al pulsar el botón. Las dos tarjetas mantienen su número explícito.

## Visor de imágenes

- Anterior/siguiente con botones y flechas del teclado.
- Animación de hoja, respetando la preferencia de movimiento reducido.
- Zoom con botones, rueda del mouse, doble clic y gesto de dos dedos.
- Arrastre con mouse o dedo al ampliar; límites para que la imagen no se pierda fuera del visor.
- Deslizar para cambiar de imagen cuando no hay zoom.
- `+` / `-` para zoom, `0` para restablecer y `Escape` para cerrar.
- Modal nativo con foco contenido y regreso al botón que abrió la imagen.

## Validación

Consulta `VALIDACION.md`. Los enlaces externos se conservaron y se verificaron sus destinos en el código; no se enviaron mensajes ni se comprobó disponibilidad del servicio de terceros.

## Aguas frescas y cortesías

- Aguas frescas de sabor 100% naturales: jamaica, horchata, tamarindo, limón con chía y pepino. Pitahaya por temporada. También se menciona el jugo de naranja.
- El encabezado “Contamos con estacionamiento” presenta el servicio. Con el consumo, 2 horas de estacionamiento de cortesía frente al Hotel Tierra Del Sol, a 3 minutos del restaurante. Se incluyen las fotografías y la guía proporcionadas del estacionamiento.
- Postre de cortesía para quienes visitan desde la página web o redes sociales, indicando cómo encontraron el restaurante.
- Pregunta “¿Ya sabes qué se te antoja?” situada inmediatamente debajo de la galería de Platillos.

Estos beneficios y detalles fueron proporcionados por el restaurante.

## Fotos del estacionamiento

La sección de estacionamiento incluye la guía con flechas, la entrada del estacionamiento y las referencias de la calle. Las tres imágenes pueden abrirse en el visor existente con navegación, zoom y arrastre. Los PNG proporcionados se conservan completos y se usan versiones WebP más ligeras en la página.


## Fotografías del interior y facturación

Nosotros incluye las cuatro fotos del interior compartidas el 5 de octubre, con un collage adaptable y acceso al visor para verlas completas. Los originales se encuentran en `assets/interior-*.jpg`; la página carga sus copias WebP optimizadas. En Pedidos, el aviso de facturación pide enviar los datos fiscales. El estacionamiento se presenta como servicio disponible y aclara las 2 horas de cortesía con el consumo.

## Video de portada y animaciones

- La portada usa el video del 10 de noviembre (reemplaza al de Halloween) como fondo en bucle, silencioso y sin controles, con el mismo comportamiento que un GIF. Pesa mucho menos y conserva mejor la calidad: `assets/portada-video.webm` / `.mp4` en 1080p para escritorio y `assets/portada-video-movil.webm` / `.mp4` en 480p para celulares. Se recortó el audio y se fundió el final con el inicio para que el bucle no muestre un salto.
- `assets/portada-video-poster.webp` se muestra mientras carga el video. Si el celular bloquea la reproducción automática (por ejemplo, con el ahorro de batería), aparece esa imagen.
- El video se pausa fuera de pantalla y en pestañas ocultas. Con «Reducir movimiento» activado en el sistema no se reproduce y todas las animaciones se desactivan.
- Entrada de la portada: telón oscuro, zoom lento del video, titular revelado por líneas, subrayado naranja en “Petropolys.” y tarjeta 24/7 con desenfoque.
- Al desplazarse: barra de progreso, encabezado translúcido, parallax y desvanecimiento de la portada, titulares palabra por palabra y revelado escalonado de tarjetas, fotos, estrellas y sabores.
- Cinta naranja continua bajo la portada que acelera con el scroll y cambia de sentido al subir.
- Detalles al pasar el mouse: inclinación 3D con reflejo en menús y platillos, destello en botones, anillo pulsante en WhatsApp, latido en el turno disponible y entrada animada del visor y del menú móvil.

## Productos y catálogo (v29)

- Sección **Productos** entre Pedidos y Reseñas, con enlace en el menú. El catálogo **solo se visualiza**: sus 27 páginas están como imágenes en `assets/catalogo/` y se abren en el visor; no hay descarga ni PDF en el sitio.
- Categorías con descripción breve (sin cifras) y dos tiras de productos (`assets/productos/`) que abren la página donde aparece cada uno.

## Pedido en línea con carrito (v30)

- Nueva sección **Arma tu pedido** (`#ordenar`) justo después del menú. El botón “Pedir ahora” del encabezado y el enlace “Arma tu pedido” del menú llevan ahí. El botón flotante verde de WhatsApp sigue abriendo el chat directo.
- Los platillos y precios están en `pedido.js` (constante `MENU`), transcritos de las cartas de `assets/menu-*`. **Para cambiar un precio, un platillo o una opción, edita solo ese archivo.**
- Cada platillo se agrega con un toque; los que tienen opciones (guiso, sabor de agua, fruta, BBQ/Hawaiana) abren una ventana para elegir, escribir una nota y la cantidad.
- El carrito guarda el pedido en el navegador del cliente, permite cambiar cantidades y pide nombre, forma de entrega (recoger o domicilio con dirección), forma de pago y notas.
- “Enviar pedido por WhatsApp” abre WhatsApp con el pedido ya escrito y lo dirige al turno disponible según la hora de Mérida (día: 999 224 9678, noche: 999 546 3816). El cliente solo toca enviar.
- Animaciones: pestañas con indicador deslizante, tarjetas que entran escalonadas, punto naranja que vuela al carrito, contador que rebota y cajón lateral. Con “Reducir movimiento” todo funciona sin animaciones.
- La portada ahora usa una foto fija de la fachada (`assets/portada-foto.webp`) en lugar del video. Los archivos del video siguen en `assets/` por si se quiere volver a usarlo.

## Comida voladora de la portada

- `comida.js` reemplaza a las líneas de viento (`viento.js`, eliminado). Al cargar, una ráfaga de comida en caricatura 3D cruza la portada una sola vez, a toda velocidad, y al terminar se borra.
- Usa `tres.min.js` (biblioteca Three.js reducida), que se descarga aparte sin frenar la página.
- Con «Reducir movimiento», ahorro de datos o sin 3D, la portada queda normal.
- Para quitarla: borrar `comida.js`, `tres.min.js` y su `<script>` en `index.html`.

## Pedidos: número disponible en el momento

- La tarjeta del turno que contesta se enciende sola (día 6:00 AM–6:00 PM, noche 6:00 PM–6:00 AM, hora de Mérida), crece y muestra “Disponible ahora” con el botón para ordenar. La otra queda apagada y dice a qué hora vuelve.
- Debajo, una barra de 24 horas marca la hora actual. Todo se actualiza cada 30 segundos en `setDynamicOrders` (`script.js`).

## Al cambiar estilos o scripts

- En `index.html`, `styles.css` y los `.js` llevan `?v=AAAAMMDD`. Al modificar cualquiera, cambia ese número para que los visitantes no se queden con la versión guardada en su navegador.

## Pedidos en línea: qué archivo es cuál

La página principal muestra una versión distinta de "Arma tu pedido" según la pantalla. `pedido.js` decide cuál sale.

- `menu.js`: la carta (categorías, platillos, precios y opciones). Es la misma para las dos versiones; los precios se cambian solo aquí.
- Celular, también de lado: `pedido-celular.js`, `movil.js`, `movil.css` y `orden.css`.
- Computadora y tableta: `pedido-compu.js`, `pedido-compu.css`, `bolsa.js`, `bolsa.css` y `gsap.min.js`. La bolsa está en `assets/bolsa/`.
- `assets/iconos/`: los dibujos de comida que usan las dos.

Si se cambia uno de estos archivos, hay que subir el número `?v=` en `index.html` y en `pedido.js` para que los visitantes reciban el cambio.
