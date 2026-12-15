# Ilustraciones del Polo Norte

## Credencial y mapa de Navidad

El portal se adaptó de la versión 19 aportada por el equipo. Los tres archivos de `frontend/public/portal/` son los originales de esa entrega. El componente `Badge.tsx` recrea el balanceo de sus diez segmentos, la bisagra y el giro de la credencial. La luz radial sigue al cursor como en la primera portada. Las fuentes Mountains of Christmas, Playfair Display, Anton y Archivo Black se cargan localmente desde Fontsource.

La apertura toma como referencia [la secuencia de Shopify en DesignSpells](https://designspells.com/spells/interactive-skateboarding-game-in-shopify-s-bfcm-2026-site) y los dos fotogramas navideños del equipo. `opening.ts` dibuja la retícula, los caracteres en arco, el porcentaje y los frentes de color. `wrapping.ts` genera el papel que se proyecta sobre los océanos. Un barrido de luz descubre las costas doradas y los océanos azules. La superficie WebGL pasa de la introducción al mapa interactivo sin copiar cada fotograma entre lienzos. Safari recibe el brillo del borde con el color ya multiplicado por su opacidad. No se descargan recursos de DesignSpells durante la ejecución.

## Ilustraciones del taller

Se exportaron copias WebP de las ilustraciones de ImageGen para servirlas localmente.

## frontend/public/taller.webp

Use case: illustration-story. Asset: panoramic winter banner background artwork for a premium holiday logistics dashboard. Produce one beautiful original extra-wide landscape illustration, 3:1 ratio or widest possible, full bleed without type or UI. Midnight at the North Pole. Sophisticated hand painted gouache and screen-printed storybook art, delicate grain, very crisp simple silhouettes in layers, dark evergreen teal, vivid cool turquoise-blue shadows in the snow, warmly glowing ochre windows, Christmas red accents. On the RIGHT THIRD a magical charming large red timber toy workshop chalet with an attached clock tower, snow piled on peaked roofs, tall chimney with small swirl of smoke, amber glowing windows and strings of sparkling golden lights. Deeply snow-covered pine trees and decorated Christmas tree, small lamp posts, winding snowy path. Further left, around 58% width a round ivory full moon with a tiny crisp silhouette of Santa in a sleigh being pulled across the sky by flying reindeer. Scattered little snowflakes and tiny stars. More distant forested mountains. On the FAR LEFT 40% keep quiet dark solid deep pine green slightly teal night sky negative space, a few tiny stars and a subtle distant treeline for later overlaid text. No buildings on left. Place ALL critical scene details, moon, sleigh, roof, clock, windows and workshop in the central horizontal strip from y=25% to y=75% as the top and bottom will be cropped in the app. Extend dark sky above and snowy foreground below. Atmospheric depth, vintage winter travel poster meets modern polished editorial, joyful tasteful illustration, refined and confident. No people in foreground, no words anywhere, no lettering, no logo or border.

## frontend/public/emblemas.webp

Use case: illustration-story, Christmas logistics interface. Make an asset sheet of FOUR isolated picture icons on a transparent background with alpha. ONE SINGLE ROW, very wide format 4:1. Four separate equal perfectly square cells with equal ample transparent margin, no visual separators, no text, no letters and no numbers. All objects the same visual size and optical weight, centers at 12.5%, 37.5%, 62.5%, 87.5% across the image, vertically centered, fully contained in their own quarters. Illustration style matches the reference image, charming detailed high-end painted gouache, dimensional highlights, small-scale silhouettes, fine paper grain, festive rich colors, warm little gold sparkle accents. Keep shapes clean and legible as very small icons. Object one: a square bright red Christmas gift box in 3/4 view with a big luxurious golden yellow bow and gold ribbon. Object two: a golden yellow wooden toy train with rich turquoise wheels and bright red smokestack. Object three: a red Santa sleigh facing to the right with golden rails and a couple of colorful presents, no people or animals. Object four: a thick elegant rich emerald green shield with a golden border and a clear big cream checkmark. Nothing behind them. Transparent. No ground plane, no scene, no snow, no logo, no shadow behind, no framing, no cards.

## frontend/public/noche.webp

Use case: illustration-story. Create one stunning, original and highly polished cinematic 16:9 widescreen illustration for the opening sequence of a magical Christmas web application. The uploaded banner is the artistic reference only. Reimagine that same North Pole toy workshop as a bigger, closer and more immersive, spectacular movie establishing shot from a snow-covered hill, gentle wide-angle view, storybook gouache meets richly lit high-end stylized cinematic fantasy concept art, ink texture, turquoise and teal shadows. STRONG ASYMMETRICAL COMPOSITION FOR AN OVERLAID TITLE: the entire LEFT 45 percent is quiet, dark deep teal blue night sky with a few tiny stars, subtle dark layered distant pines and low snowy hills at the very bottom, clean uninterrupted dark negative space for the title below center left. ALL major subjects on the RIGHT half. Charming large red wooden Christmas workshop village RIGHT OF CENTER at x=74%, several elaborate chalet roofs and warmly illuminated amber windows, clock tower, gold garland festoons, candy-cane post lanterns, intricate stone chimney, heavy snow and a cozy glowing red door with green wreath and bow. A magnificent decorated fir Christmas tree with golden star stands to the left of the building at x=57%, many ribbons and glowing tiny amber lights. A curved path with sled tracks and golden reflected lights leads into the scene from lower center to the door. The top half is mostly dark teal starry sky. A luminous large pearl ivory full moon high at x=69% y=19%, a gentle wisp of turquoise northern lights at the horizon, snowy pines at edges, distant snowy mountain peaks. A little cluster of gorgeous red, gold and dark green Christmas gift boxes with luxurious big ribbons under snow-dusted evergreen branches framing the bottom RIGHT corner. A few overhanging evergreen branches with glowing warm string lights and baubles in upper corners only. Cozy, vivid and magical, prestige animated holiday film key art, highly detailed, sharp, no typography, absolutely NO letters NO words NO text NO watermark, no people, no sleigh or reindeer, no characters, keep moon completely clear. No UI. No foreground airborne snow particles (those will be added in animation).

La antigua secuencia entrada.mp4 se animó en Canvas con nieve, estelas, luces y un trineo vectorial. El audio se sintetiza localmente con Web Audio cuando el visitante lo activa.

## Interior del taller

Las dos ilustraciones siguientes se generaron con ImageGen para este proyecto. La aplicación muestra las escenas con textura de papel, superpone títulos en HTML y anima las luces y los copos por separado. Las versiones para celular reservan la zona superior para la ilustración. Los siguientes bloques guardan las instrucciones originales de generación.

### frontend/public/interior.webp

```text
Use case: illustration-story. A single beautiful double-page illustration for an artisanal printed children's Christmas storybook, wide cinematic horizontal 3:1 FULL BLEED. A DELIBERATELY simple, confident handmade gouache illustration, graphic and charming. A real illustrator's hand, with a few lively visible paint marks, bold imperfect paper-cut silhouettes and rich color blocking on finely toothy uncoated paper. Vintage mid-century graphic shapes with a contemporary playful sensibility. Very limited matte spot color palette: deep blue pine teal, vermilion red, chalky cream, golden yellow, smoky turquoise and bay leaf. No glossy render, no 3D, no polished shine, no gradients on faces, no photorealism, no over-rendered fantasy, no bokeh, no airbrush.
Composition is paramount. The entire left 44% and left edge is still dark petrol-teal (#03252b) quiet negative space with only a few hand-painted tiny pale specks of stars, nearly uniform but subtly toothy. Keep scene on right 56% only. On the RIGHT HALF, a candid medium view of Santa in his workshop, wearing a simple curved red floppy wool cap with a big round cream pompom, red suit and big red mittens. Strong, distinctive design with a great bushy cloud of ivory beard and moustache, a big round pink nose, two tiny black curved eyes behind round wire glasses, expressive loving smile. His face centered around x=67%, y=36%. He leans over with delight, looking down at a little cream envelope sealed with a red heart held by his red mittens in front of his chest, a small pointy-eared elf in dark green watching on the right, both in three-quarter view, not looking at the camera. Large friendly characters with clear silhouettes. Behind them is a single simple arched wood-frame picture window looking out onto snow covered pines in a turquoise winter night. A little garland of pine sprigs, a few string lights along top edge. In foreground at lower right a wooden work table with two or three simply wrapped red and ochre packages with big bows. At x=49%, y=60% a table lantern with small soft warm yellow light. Keep the characters clearly separated with breathing room. Keep all key content in the top 74% of picture as lowest 20% will be cropped. Restrained, warm, witty, beautiful playful character design. Mostly big simple shapes and darks with incidental dry brush texture. NO grainy noise wash, NO text, NO letters, NO words, NO logos or signature, NO typography, NO border.
```

### frontend/public/salas.webp

```text
A single illustration asset sheet for a beautiful artisanal hand printed Christmas story book. Landscape 16:10 format image consisting of precisely THREE separate equally sized very WIDE horizontal panoramic full-bleed painted strips stacked vertically without borders. Each strip occupies exactly one third of the height. No words or letters anywhere. In EACH of three strips, the LEFT 46% is just quiet empty unbroken dark midnight petrol teal (#03252b) painterly background, a few tiny specks of snow and NOTHING ELSE. ALL ACTION on the RIGHT side of each strip, centered x=73%. Very important, leave left side completely empty in all 3 bands for title overlay.
Visual style for every strip: DELIBERATELY simple, confident handmade gouache illustration, graphic and charming. A real illustrator's hand, with lively visible paint marks, bold imperfect paper-cut silhouettes and rich color blocking on finely toothy uncoated paper. Vintage mid-century graphic shapes with a contemporary playful sensibility. Very limited matte spot color palette: deep blue pine teal, vermilion red, chalky cream, golden yellow, smoky turquoise and bay leaf. Cozy rich dark picturebook. Keep generous negative space around hero objects. No glossy render, no polished shine, no photorealism, no over-rendered fantasy, no 3d, no bokeh, no airbrush.
Top third (0% to 33.33% height of canvas) on the right half: a red curved top Christmas mailbox with snow on top and cream envelopes falling out, a little bright red winter bird perched on it, some neatly tied letter bundles on the table, envelope with red heart wax seal, a single small yellow lantern. Snowy pines and starry night behind.
Middle third (33.33 to 66.66% of canvas) on the right half: a majestic dark green shield with a simple golden rim and large simple snowflake crest, in front of a charming snow covered wooden watchtower with warm light in the windows, a red pennant atop it. Behind them distant snowy mountains, silhouettes of pines and a light soft brush of turquoise northern lights.
Bottom third (66.66 to 100% of canvas) on right half: On a wooden desk, a lovely large antique globe with simple turquoise blue oceans and ochre continents on golden base, an unfurled cream paper map, red gift box with a ribbon on the side, small lit candle, snowy window in background.
Keep all three strips equally tall, no gaps. A few tiny warm festive details of pine branches, little golden stars. Restrained graphic shapes and detail, delightful. NO writing, NO text, no brand, no borders, no typography, no people, no frames.
```

## Nieve y sonido

La ventisca se dibuja en tiempo real en `frontend/src/SnowPassage.tsx`. Combina capas de polvo de nieve, turbulencia y partículas con estelas que cambian según la profundidad. La portada se sustituye durante la pérdida total de visibilidad. Los cambios entre secciones emplean una ráfaga breve. El clic, el tecleo, el viento y las melodías de confirmación se sintetizan en `frontend/src/sound.ts`. La grabación `docs/ventisca.mp4` muestra el sitio local con el conjunto de prueba de 120 solicitudes.

## Identidad de la Facultad de Ingeniería

El archivo `frontend/public/facultad-ucsg.webp` es una conversión sin pérdida del [emblema blanco del portal del reto](https://retosbgaws.beatlech.com/reto/facultad-ucsg.png). Conserva sus proporciones y transparencia en el taller. El destello dorado se dibuja aparte en `frontend/public/destello.svg`.

## Rutas de Santa

El globo se genera en el navegador con una cámara ortográfica, iluminación sobre una esfera y una textura de 6144 × 3072 píxeles. Los regalos y las estelas siguen arcos a distintas alturas. Al girar el planeta, la esfera oculta la parte de cada arco que queda detrás. Los puntos de destino marcan centros geográficos aproximados y nunca direcciones particulares. La intro y el vuelo son secuencias interactivas que responden a los controles de movimiento y sonido. El [video de muestra](atlas.mp4) es una captura de la aplicación en ejecución.

### Fuentes cartográficas

- El [relieve a escala 1:50 millones de Natural Earth](https://www.naturalearthdata.com/downloads/50m-raster-data/50m-shaded-relief/) se coloreó con una paleta nocturna y se combinó con grano, hielo y luces decorativas. Los datos de Natural Earth son de [dominio público](https://www.naturalearthdata.com/about/terms-of-use/).
- Las fronteras y el mapa de selección por país proceden de [world-atlas](https://github.com/topojson/world-atlas) de Michael Bostock, a partir de Natural Earth. Se incluyen el [aviso de copyright y la licencia](../scripts/atlas/LICENSE-world-atlas). Los contornos de los países del catálogo se simplificaron para dibujarlos sobre la esfera.
- Los puntos de las ciudades y la distribución de luces usan el [nomenclátor de GeoNames](https://www.geonames.org/export/) a través de [cities.json](https://github.com/lutangar/cities.json) bajo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Se seleccionaron localidades, se adaptaron nombres al español y se redondearon coordenadas. Las luces son una interpretación artística.

### Regeneración opcional

Los archivos ya están incluidos en el proyecto. Para regenerarlos se necesitan Node.js, npm, curl, unzip y el ejecutable cwebp. Desde la raíz ejecuta

```sh
cd scripts/atlas
npm ci
curl -fsSL https://naturalearth.s3.amazonaws.com/50m_raster/SR_50M.zip -o relieve.zip
unzip -o relieve.zip SR_50M.tif
node make.mjs
```

El generador usa el catálogo de ciudades de `scripts/atlas/places.json`. Escribe las texturas, los contornos y el índice de ubicaciones de `frontend/src/atlas`. El globo usa coordenadas locales para ubicar las ciudades. Los archivos de trabajo y las dependencias del generador quedan fuera del paquete.

## Ciudad y entrega

El mapa urbano se dibuja con MapLibre GL JS. Las fachadas iluminadas y los techos son una interpretación nocturna de las geometrías de edificios. Para darles volumen se aplica una escala visual a sus alturas y se utiliza una altura mínima cuando la información es escasa. La cobertura varía según el lugar. El registro del pedido permanece en la aplicación. Las solicitudes de mapas contienen las coordenadas de las teselas o la fuente de las etiquetas.

Los archivos `frontend/public/ciudades/*.pbf.gz`, el índice `frontend/src/atlas/localTiles.json` y el catálogo de puntos públicos `frontend/src/atlas/stops.json` se distribuyen bajo [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Los datos proceden de [OpenStreetMap y sus colaboradores](https://www.openstreetmap.org/copyright), con el esquema de [OpenMapTiles](https://openmaptiles.org/) y las teselas de [OpenFreeMap](https://openfreemap.org/). El nombre de cada archivo identifica el nivel de zoom y las coordenadas X e Y. Se incluyen 85 teselas vectoriales de nivel 14 comprimidas con gzip, correspondientes a las paradas de la muestra cartográfica de noviembre de 2026. El catálogo contiene una selección de topónimos y coordenadas redondeadas. Para otras zonas y escalas se consulta la cartografía en línea.

La [grabación de Bollenator](https://freesound.org/people/Bollenator/sounds/325180/) se publicó bajo [CC0](https://creativecommons.org/publicdomain/zero/1.0/). El archivo `frontend/public/jo-jo-jo.mp3` contiene únicamente el fragmento de la risa con un ajuste de nivel y fundido. Se reproduce por el canal de efectos del taller y sigue los controles del altavoz.

La escena de Three.js se construye con geometría, luces y materiales en `frontend/src/atlas/diorama.ts`. El personaje, el trineo y la casa son figuras de juguete originales. La casa es un decorado ficticio. Al finalizar se recupera el control de la misma vista urbana.


## Maquetas de entrega y laboratorio

Las 44 ciudades cuentan con una combinación de relieve, silueta y paleta en `frontend/src/atlas/cityProfiles.ts`. Los volúmenes, faroles, embarcaciones, edificios y elementos móviles se construyen en `skyline.ts`. La parada varía la trayectoria de cámara y la presentación del paquete. Son interpretaciones navideñas que acompañan a la cartografía y se generan localmente.

El escudo interactivo, el regalo y sus órbitas se dibujan con Three.js en `guardModel.ts`. El intento bloqueado conserva los recursos del equipo. En las reconstrucciones de incidentes, la caja, la tapa, el carbón y el pedestal se animan en Three.js desde `switchModel.ts`. El estado del laboratorio depende de la respuesta de la aplicación. Al pausar los efectos se mantienen visibles los resultados y la evidencia.


## Fotografías de las paradas

El [catálogo de créditos](../frontend/src/atlas/postcards.json) relaciona cada foto con la ciudad, el punto público, el título, el autor y la licencia individual. Un ID corresponde a la ficha de Wikimedia Commons enlazada en pantalla. Por ejemplo, [Parque Seminario, SantosJD](https://commons.wikimedia.org/?curid=164933484). Los originales se redimensionaron y se convirtieron a WebP para la web. El encuadre de pantalla y los objetos animados se componen en el navegador. Los archivos conservan sus licencias de origen, incluidas las condiciones de atribución y de compartir igual cuando corresponda.

Las paradas restantes usan [World Imagery de Esri](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9) en línea. Créditos de Esri, Vantor, Earthstar Geographics y GIS User Community. Solo se solicitan teselas de la zona pública del mapa. La aplicación no incluye una copia de las imágenes aéreas. No son imágenes en directo. Cuando la vista no está disponible se muestra el decorado ilustrado con una indicación de recreación.

Para publicar esta versión se debe incluir la carpeta `paradas/` del resultado de la compilación junto con el resto del sitio.
