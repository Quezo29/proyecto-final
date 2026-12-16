-- =====================================================================
-- COCOA Reserva · catálogo inicial
-- Generado por supabase/scripts/build-seed.mjs a partir del catálogo de
-- EZRentOut (docs/catalogo_demo_estudiantes) y los espacios del prototipo.
-- Ejecútalo después de schema.sql. No pisa datos existentes.
-- 41 recursos · 164 unidades · 14 categorías
-- =====================================================================

begin;

insert into public.resource_categories (key, name_es, name_en, icon, sort_order) values
('accesorios-camara', 'Accesorios de Cámara', 'Camera accessories', 'monitor', 1),
('accesorios-video', 'Accesorios de Video', 'Video accessories', 'box', 2),
('camaras', 'Cámaras', 'Cameras', 'camera', 3),
('foto', 'Foto', 'Photo', 'light', 4),
('grabadoras', 'Grabadoras y Mezcladoras', 'Recorders & mixers', 'recorder', 5),
('grip', 'Grip', 'Grip', 'tripod', 6),
('vr', 'Interactividad', 'Interactivity', 'vr', 7),
('luces', 'Luces y Accesorios', 'Lights & accessories', 'light', 8),
('mojo', 'MOJO', 'MOJO (mobile journalism)', 'mic', 9),
('medios-interactivos', 'Medios interactivos', 'Interactive media', 'monitor', 10),
('microfonos', 'Microfonía y Accesorios', 'Microphones & accessories', 'mic', 11),
('tripodes', 'Trípodes', 'Tripods', 'tripod', 12),
('optica', 'Óptica', 'Optics', 'camera', 13),
('espacios', 'Espacios', 'Spaces', 'space', 99)
on conflict (key) do nothing;

insert into public.resources (id, kind, category_key, name_es, name_en, description_es, description_en, image, gallery, components, capacity, location, solo_profesores, extended_hours, popular, legacy_id, sort_order) values
('2-x-23-6-x-35-4-softbox', 'equipment', 'foto', '2 x 23.6 x 35.4" Softbox', '2 x 23.6 x 35.4" Softbox', 'Pertencen a los KITs de foto estudio', 'Pertencen a los KITs de foto estudio', null, null, null, null, '', false, false, false, 1, 1),
('40-black-and-silver-umbrella', 'equipment', 'foto', '40" Black and Silver Umbrella', '40" Black and Silver Umbrella', 'Pertenece a los KITs GODOX foto estudio.', 'Pertenece a los KITs GODOX foto estudio.', '/catalogo/926912.jpg', null, null, null, '', false, false, false, 2, 2),
('atomos-disco-duro-mastercaddy-4k', 'equipment', 'accesorios-camara', 'Atomos Disco duro Mastercaddy 4k', 'Atomos Disco duro Mastercaddy 4k', '-Disco duro para Monitor Atomos de 512 GB
-Viene con un lector (aparte) para pasar información a la computadora', '-Disco duro para Monitor Atomos de 512 GB
-Viene con un lector (aparte) para pasar información a la computadora', null, null, null, null, '', false, false, false, 3, 3),
('atomos-ninja-flame-7', 'equipment', 'accesorios-camara', 'Atomos Ninja Flame 7"', 'Atomos Ninja Flame 7"', 'Monitor de grabación en cámara de 920 x 1200 que combina grabación 4K con un panel FRC de 10 bits que admite la visualización nativa de metraje HDR (log), así como la visualización de alto brillo de Rec.709. Utiliza una entrada HDMI para admitir señales de salida limpias a resoluciones de hasta UHD 4K, grabándolas en SSD de 2,5"con codecs Apple ProRes y Avid DNxHR de 10 bits, 4: 2: 2.', 'Monitor de grabación en cámara de 920 x 1200 que combina grabación 4K con un panel FRC de 10 bits que admite la visualización nativa de metraje HDR (log), así como la visualización de alto brillo de Rec.709. Utiliza una entrada HDMI para admitir señales de salida limpias a resoluciones de hasta UHD 4K, grabándolas en SSD de 2,5"con codecs Apple ProRes y Avid DNxHR de 10 bits, 4: 2: 2.', '/catalogo/218162.jpg', null, null, null, '', false, false, true, 4, 4),
('avenger-steel-baby-stand', 'equipment', 'grip', 'Avenger Steel Baby Stand', 'Avenger Steel Baby Stand', 'Es un soporte para trabajo pesado con una capacidad de carga de 19.84 lb. Tiene una longitud cerrada de 49 "y pesa 19.8 lb. El soporte tiene un perno superior Baby de 5/8" y uno de altura ajustable pierna que compensa el terreno desigual.', 'Es un soporte para trabajo pesado con una capacidad de carga de 19.84 lb. Tiene una longitud cerrada de 49 "y pesa 19.8 lb. El soporte tiene un perno superior Baby de 5/8" y uno de altura ajustable pierna que compensa el terreno desigual.', null, null, null, null, '', false, false, false, 5, 5),
('avenger-steel-combo-stand', 'equipment', 'grip', 'Avenger Steel Combo Stand', 'Avenger Steel Combo Stand', 'El stand tiene 3 bandas y 4 secciones con una altura máxima de 14.7 ''.', 'El stand tiene 3 bandas y 4 secciones con una altura máxima de 14.7 ''.', null, null, null, null, '', false, false, false, 6, 6),
('boya-lavalier', 'equipment', 'mojo', 'Boya lavalier', 'Boya lavalier', 'Omnidirectional Lavalier Microphone', 'Omnidirectional Lavalier Microphone', '/catalogo/701242.jpg', null, null, null, '', false, false, false, 7, 7),
('fotometro-spectra', 'equipment', 'accesorios-video', 'Fotómetro Spectra', 'Fotómetro Spectra', 'Professional IV a digital exposure meter.', 'Professional IV a digital exposure meter.', '/catalogo/132247.jpg', null, null, null, '', false, false, false, 8, 8),
('godox-xt-16-wireless-power-control-flash-trigger', 'equipment', 'foto', 'Godox XT-16 Wireless Power-Control Flash Trigger 2.4G (Transmitter and Receiver)', 'Godox XT-16 Wireless Power-Control Flash Trigger 2.4G (Transmitter and Receiver)', 'Pertenecen a los KITs de foto estudio.', 'Pertenecen a los KITs de foto estudio.', '/catalogo/926918.jpg', null, null, null, '', false, false, false, 9, 9),
('grabadora-portatil-tascam-dr-05', 'equipment', 'grabadoras', 'Grabadora portátil Tascam DR-05', 'Grabadora portátil Tascam DR-05', 'Incluye:
- Cable USB a mini-USB', 'Incluye:
- Cable USB a mini-USB', '/catalogo/305345.jpg', null, null, null, '', false, false, false, 10, 10),
('hensel-9900-soft-bag', 'equipment', 'foto', 'Hensel 9900 Soft Bag', 'Hensel 9900 Soft Bag', 'The Hensel 9900 Soft Bag (Black) is a lightweight nylon bag designed to carry a Hensel 22" white or silver beauty dish reflector. There is an internal pocket that can carry a 7.0" grid and grid holder.', 'The Hensel 9900 Soft Bag (Black) is a lightweight nylon bag designed to carry a Hensel 22" white or silver beauty dish reflector. There is an internal pocket that can carry a 7.0" grid and grid holder.', null, null, null, null, '', false, false, false, 11, 11),
('ikan-f200', 'equipment', 'luces', 'Ikan F200', 'Ikan F200', 'La luz LED Fresnel 200 W de White Star WS-F200 de 6 ", tiene una salida  incandescente equivalente a 700W con un bajo consumo de 200W. Incluye: Bardoor y cable de poder.', 'La luz LED Fresnel 200 W de White Star WS-F200 de 6 ", tiene una salida  incandescente equivalente a 700W con un bajo consumo de 200W. Incluye: Bardoor y cable de poder.', '/catalogo/212115.jpg', null, null, null, '', false, false, false, 12, 12),
('ikan-np-f750-l-series-compatible-battery-7-4v-58', 'equipment', 'accesorios-video', 'ikan NP-F750 L-Series Compatible Battery (7.4V, 5800 mAh)', 'ikan NP-F750 L-Series Compatible Battery (7.4V, 5800 mAh)', '', '', null, null, null, null, '', false, false, false, 13, 13),
('ikan-stands', 'equipment', 'luces', 'IKAN stands', 'IKAN stands', '', '', null, null, null, null, '', false, false, false, 14, 14),
('insta360-x3-360-camera', 'equipment', 'camaras', 'Insta360 X3 360° Camera', 'Insta360 X3 360° Camera', 'camar mojo 360x', 'camar mojo 360x', '/catalogo/2193689.jpg', null, null, null, '', false, false, true, 15, 15),
('lume-cube', 'equipment', 'mojo', 'LUME CUBE', 'LUME CUBE', 'Periodismo mobil.
Incluye:
cable USB', 'Periodismo mobil.
Incluye:
cable USB', '/catalogo/249033.jpg', null, null, null, '', false, false, false, 16, 16),
('luz-led-individual', 'equipment', 'luces', 'Luz Led individual', 'Luz Led individual', '#11. LED marca Limo: Viene con estuche cargador, batería, adaptador para cámara y 4 filtros (naranja, azul  transparente y violeta).', '#11. LED marca Limo: Viene con estuche cargador, batería, adaptador para cámara y 4 filtros (naranja, azul  transparente y violeta).', '/catalogo/106118.jpg', null, null, null, '', false, false, false, 17, 17),
('oculus-quest', 'equipment', 'vr', 'Oculus quest', 'Oculus quest', 'Viene con:
- Visor Oculus quest.
- Protector de lente.
- 2 controles.
- 2 pilas.
- Cable usbc a usbc.
- Cargador 15w.
- Case.', 'Viene con:
- Visor Oculus quest.
- Protector de lente.
- 2 controles.
- 2 pilas.
- Cable usbc a usbc.
- Cargador 15w.
- Case.', '/catalogo/623501.png', null, null, null, '', false, false, false, 18, 18),
('onyx-half-x-1-bi-color-led-3-point-light', 'equipment', 'luces', 'Onyx Half x 1 Bi-Color LED 3-Point Light', 'Onyx Half x 1 Bi-Color LED 3-Point Light', 'The Onyx Half x 1 Bi-Color LED Light from ikan is a 14.5 x 11 x 1.75" LED panel that allows you to select color temperatures from 3200 to 5600K, or anywhere in between, instead of attaching filters to match your light sources or environment. Light intensity is also variable from 10 to 99%, and both color and light intensity can be adjusted locally on the fixture or remotely via DMX and a console. You can also use the included wireless remote at distances up to 150''.', 'The Onyx Half x 1 Bi-Color LED Light from ikan is a 14.5 x 11 x 1.75" LED panel that allows you to select color temperatures from 3200 to 5600K, or anywhere in between, instead of attaching filters to match your light sources or environment. Light intensity is also variable from 10 to 99%, and both color and light intensity can be adjusted locally on the fixture or remotely via DMX and a console. You can also use the included wireless remote at distances up to 150''.', '/catalogo/1252585.jpg', null, null, null, '', false, false, false, 19, 19),
('samsung-galaxy-s21-5g', 'equipment', 'medios-interactivos', 'Samsung Galaxy S21 5G', 'Samsung Galaxy S21 5G', 'Samsung Galaxy S21 Dual-SIM 128GB 5G, que cuenta con un sistema de cámara triple y una gran cantidad de tecnologías compatibles con IA de nivel profesional. Los teleobjetivos ultraancho de 12MP, ancho de 12MP y 64MP pueden capturar una amplia variedad de tipos de imágenes fijas, al tiempo que le permiten capturar videos de hasta 8K. Con soporte de video 8K, puede usar la función Captura de video 8K para extraer cuadros de alta resolución de 33MP desde dentro de los clips, para que pueda asegurarse de que nunca pierda la oportunidad de guardar y compartir momentos específicos.', 'Samsung Galaxy S21 Dual-SIM 128GB 5G, que cuenta con un sistema de cámara triple y una gran cantidad de tecnologías compatibles con IA de nivel profesional. Los teleobjetivos ultraancho de 12MP, ancho de 12MP y 64MP pueden capturar una amplia variedad de tipos de imágenes fijas, al tiempo que le permiten capturar videos de hasta 8K. Con soporte de video 8K, puede usar la función Captura de video 8K para extraer cuadros de alta resolución de 33MP desde dentro de los clips, para que pueda asegurarse de que nunca pierda la oportunidad de guardar y compartir momentos específicos.', '/catalogo/1166164.jpg', null, null, null, '', false, false, false, 20, 20),
('sk-400-ii-godox', 'equipment', 'foto', 'SK 400 II GODOX', 'SK 400 II GODOX', 'Con un número guía de 213, el SK400II Studio Strobe de Godox es una fuente de flash con equilibrio de luz diurna de 5600K que ofrece un núcleo sólido y funciones de conveniencia a un precio asequible. El cabezal presenta un tiempo de reciclaje de 0,4 a 3 segundos con duraciones de flash tan cortas como 1/2000 segundos. La potencia es variable de 1/16 a máxima potencia, ajustable en 40 pasos, mientras que la luz de modelado de 150 W tiene un modo proporcional para permitirle obtener una vista previa de sus efectos de iluminación y un modo de porcentaje que ajusta el brillo del 5 al 100%. Se accede a los ajustes a través de los botones del panel trasero y se muestran en la pantalla LCD de fácil lectura. Las opciones de activación incluyen cable de sincronización, botón de prueba y activación esclava. El SK400II tiene un sistema de radio X1 de 32 canales integrado, lo que hace posible el control de funciones inalámbricas con la compra por separado del transmisor XT16, FT16 o X1 TTL. El cabezal también tiene una función anti-flash previo que facilita el trabajo con cámaras de apuntar y disparar y otras cámaras que emplean flash previo. El SK400II pesa 4,6 libras, lo que fomenta el montaje de un kit con dos o más cabezales sin tener que cargar con un estuche pesado. El SK400II tiene un montaje de accesorios delantero Bowens, lo que le permite usar modificadores Godox, así como accesorios de los muchos fabricantes que usan este sistema. El cabezal tiene un soporte de montaje inclinable y funciona con una alimentación de red de 100 a 120 VCA.', 'Con un número guía de 213, el SK400II Studio Strobe de Godox es una fuente de flash con equilibrio de luz diurna de 5600K que ofrece un núcleo sólido y funciones de conveniencia a un precio asequible. El cabezal presenta un tiempo de reciclaje de 0,4 a 3 segundos con duraciones de flash tan cortas como 1/2000 segundos. La potencia es variable de 1/16 a máxima potencia, ajustable en 40 pasos, mientras que la luz de modelado de 150 W tiene un modo proporcional para permitirle obtener una vista previa de sus efectos de iluminación y un modo de porcentaje que ajusta el brillo del 5 al 100%. Se accede a los ajustes a través de los botones del panel trasero y se muestran en la pantalla LCD de fácil lectura. Las opciones de activación incluyen cable de sincronización, botón de prueba y activación esclava. El SK400II tiene un sistema de radio X1 de 32 canales integrado, lo que hace posible el control de funciones inalámbricas con la compra por separado del transmisor XT16, FT16 o X1 TTL. El cabezal también tiene una función anti-flash previo que facilita el trabajo con cámaras de apuntar y disparar y otras cámaras que emplean flash previo. El SK400II pesa 4,6 libras, lo que fomenta el montaje de un kit con dos o más cabezales sin tener que cargar con un estuche pesado. El SK400II tiene un montaje de accesorios delantero Bowens, lo que le permite usar modificadores Godox, así como accesorios de los muchos fabricantes que usan este sistema. El cabezal tiene un soporte de montaje inclinable y funciona con una alimentación de red de 100 a 120 VCA.', '/catalogo/godox-flash.webp', null, null, null, '', false, false, false, 21, 21),
('sony-lavalier-uwp-d11', 'equipment', 'microfonos', 'Sony Lavalier UWP-D11', 'Sony Lavalier UWP-D11', 'Tienen pantallas LCD fáciles de leer, ancho de banda de RF amplio, alimentación y carga USB, escaneo de canales automático, sincronización infrarroja entre transmisor y receptor, entrada conmutable Mic/Line en el transmisor bodypack, un verdadero receptor de diversidad, sintonización sintetizada PLL, salida de auriculares en el receptor, controles de ganancia de salida en el receptor para optimizar el nivel de entrada en una cámara.

Pertenece al Kit Ficción F8 #1 Tesis', 'Tienen pantallas LCD fáciles de leer, ancho de banda de RF amplio, alimentación y carga USB, escaneo de canales automático, sincronización infrarroja entre transmisor y receptor, entrada conmutable Mic/Line en el transmisor bodypack, un verdadero receptor de diversidad, sintonización sintetizada PLL, salida de auriculares en el receptor, controles de ganancia de salida en el receptor para optimizar el nivel de entrada en una cámara.

Pertenece al Kit Ficción F8 #1 Tesis', '/catalogo/106109.jpg', null, null, null, '', false, false, false, 22, 22),
('sony-lavalier-uwp-v1', 'equipment', 'microfonos', 'Sony lavalier UWP-V1', 'Sony lavalier UWP-V1', 'Par disponible.', 'Par disponible.', '/catalogo/106109.jpg', null, null, null, '', false, false, false, 23, 23),
('sony-pxw-z90v', 'equipment', 'camaras', 'Sony PXW-Z90V', 'Sony PXW-Z90V', 'Viene con: Plato, tapa de lente y handle. PXW-Z90V 4K HDR XDCAM de Sony ofrece capacidades de autoenfoque de detección de fase (AF) y HDR en un cuerpo compacto de estilo de palma. Adecuada para eventos corporativos, transmisión de noticias y producción de televisión, la videocámara PXW-Z90V presenta un sensor CMOS Exmor RS de 1 "con resolución UHD 4K (3840 x 2160), un zoom óptico Zeiss 12x, un visor OLED y una pantalla táctil de 3.5" Monitor LCD. Puede grabar 4K en XAVC Long a 4: 2: 0, HD en XAVC Long a 4: 2: 2 de 10 bits, así como MPEG HD a 4: 2: 2 (requiere una clave de licencia opcional). Las funciones S-Log3 / S-Gamut3 ofrecen a los usuarios control de imagen adicional.', 'Viene con: Plato, tapa de lente y handle. PXW-Z90V 4K HDR XDCAM de Sony ofrece capacidades de autoenfoque de detección de fase (AF) y HDR en un cuerpo compacto de estilo de palma. Adecuada para eventos corporativos, transmisión de noticias y producción de televisión, la videocámara PXW-Z90V presenta un sensor CMOS Exmor RS de 1 "con resolución UHD 4K (3840 x 2160), un zoom óptico Zeiss 12x, un visor OLED y una pantalla táctil de 3.5" Monitor LCD. Puede grabar 4K en XAVC Long a 4: 2: 0, HD en XAVC Long a 4: 2: 2 de 10 bits, así como MPEG HD a 4: 2: 2 (requiere una clave de licencia opcional). Las funciones S-Log3 / S-Gamut3 ofrecen a los usuarios control de imagen adicional.', '/catalogo/sony-kit.webp', null, null, null, '', false, false, true, 24, 24),
('sony-vpll-converter', 'equipment', 'optica', 'Sony VPLL - Converter', 'Sony VPLL - Converter', 'Notas: Se sugiere dar de baja.', 'Notas: Se sugiere dar de baja.', null, null, null, null, '', false, false, false, 25, 25),
('tascam-dr-40', 'equipment', 'grabadoras', 'Tascam DR-40', 'Tascam DR-40', 'Con dos entradas XLR y phantom power.', 'Con dos entradas XLR y phantom power.', '/catalogo/218332.jpg', null, null, null, '', false, false, true, 26, 26),
('tripode-manfrotto-mh804', 'equipment', 'foto', 'Trípode Manfrotto MH804', 'Trípode Manfrotto MH804', 'Trípode del Minor de foto', 'Trípode del Minor de foto', null, null, null, null, '', false, false, false, 27, 27),
('tripode-manfrotto-mvh500a', 'equipment', 'tripodes', 'Trípode Manfrotto MVH500A', 'Trípode Manfrotto MVH500A', 'La cabeza soporta una carga de peso máxima de 11 libras y tiene un contrapeso precargado con resorte incorporado de 5.3 libras. Cuenta con un rango de inclinación de -70 ° / + 90 ° y proporciona una rotación panorámica de 360 ​​°.', 'La cabeza soporta una carga de peso máxima de 11 libras y tiene un contrapeso precargado con resorte incorporado de 5.3 libras. Cuenta con un rango de inclinación de -70 ° / + 90 ° y proporciona una rotación panorámica de 360 ​​°.', '/catalogo/tripode.webp', null, null, null, '', false, false, false, 28, 28),
('tripode-manfrotto-mvh502a', 'equipment', 'tripodes', 'Trípode Manfrotto MVH502A', 'Trípode Manfrotto MVH502A', 'Notas: Pertenece al KIT Sony NXCAM #1. En buen estado. Observaciones: El plato está en la maleta de la cámara.
Viene con: Cuerpo, brazo, araña y bolsa.', 'Notas: Pertenece al KIT Sony NXCAM #1. En buen estado. Observaciones: El plato está en la maleta de la cámara.
Viene con: Cuerpo, brazo, araña y bolsa.', '/catalogo/106055.jpg', null, null, null, '', false, false, false, 29, 29),
('tripodes-godox', 'equipment', 'foto', 'Trípodes GODOX', 'Trípodes GODOX', 'Pertenencen a los KITs de foto estudio', 'Pertenencen a los KITs de foto estudio', null, null, null, null, '', false, false, false, 30, 30),
('kit-sony-pxw-z90v-1', 'equipment', 'camaras', 'KIT Sony PXW-Z90V #1', 'KIT Sony PXW-Z90V #1', 'Viene con:

- Cámara Sony PXW-Z90V.
- Trípode Manfrotto 500A.', 'Viene con:

- Cámara Sony PXW-Z90V.
- Trípode Manfrotto 500A.', '/catalogo/sony-kit.webp', null, '{"es":["Sony PXW-Z90V","Trípode Manfrotto MVH500A"],"en":["Sony PXW-Z90V","Trípode Manfrotto MVH500A"]}'::jsonb, null, '', false, false, true, 1, 31),
('kit-sony-pxw-z90v-2', 'equipment', 'camaras', 'KIT Sony PXW-Z90V #2', 'KIT Sony PXW-Z90V #2', 'Viene con:

- Cámara Sony PXW-Z90V.
- Trípode Manfrotto 500A.', 'Viene con:

- Cámara Sony PXW-Z90V.
- Trípode Manfrotto 500A.', '/catalogo/sony-kit.webp', null, '{"es":["Sony PXW-Z90V","Trípode Manfrotto MVH500A"],"en":["Sony PXW-Z90V","Trípode Manfrotto MVH500A"]}'::jsonb, null, '', false, false, true, 2, 32),
('kit-godox-foto-estudio-1', 'equipment', 'foto', 'KIT GODOX foto estudio #1', 'KIT GODOX foto estudio #1', 'El KIT Contiene:

- Maleta de transporte.

3 x Godox MS300 Monolight

    Power Cable
    Lamp Cover
    Modeling Lamp
    Limited 1-Year B&H Warranty

Godox XT-16 Wireless Power-Control Flash Trigger 2.4G (Transmitter and Receiver)

Godox CB-04 Hard Carrying Case with Wheels

    Limited 1-Year B&H Warranty

3 x Light Stand
Reflector
40" Black and Silver Umbrella
2 x 23.6 x 35.4" Softbox', 'El KIT Contiene:

- Maleta de transporte.

3 x Godox MS300 Monolight

    Power Cable
    Lamp Cover
    Modeling Lamp
    Limited 1-Year B&H Warranty

Godox XT-16 Wireless Power-Control Flash Trigger 2.4G (Transmitter and Receiver)

Godox CB-04 Hard Carrying Case with Wheels

    Limited 1-Year B&H Warranty

3 x Light Stand
Reflector
40" Black and Silver Umbrella
2 x 23.6 x 35.4" Softbox', '/catalogo/926912.jpg', null, '{"es":["2 x 23.6 x 35.4\" Softbox","2 × 40\" Black and Silver Umbrella","3 × SK 400 II GODOX","3 × Trípodes GODOX","Godox XT-16 Wireless Power-Control Flash Trigger 2.4G (Transmitter and Receiver)"],"en":["2 x 23.6 x 35.4\" Softbox","2 × 40\" Black and Silver Umbrella","3 × SK 400 II GODOX","3 × Trípodes GODOX","Godox XT-16 Wireless Power-Control Flash Trigger 2.4G (Transmitter and Receiver)"]}'::jsonb, null, '', false, false, true, 3, 33),
('kit-godox-foto-estudio-2', 'equipment', 'foto', 'KIT GODOX foto estudio #2', 'KIT GODOX foto estudio #2', 'El KIT Contiene:

- Maleta de transporte.

3 x Godox MS300 Monolight

    Power Cable
    Lamp Cover
    Modeling Lamp
    Limited 1-Year B&H Warranty

Godox XT-16 Wireless Power-Control Flash Trigger 2.4G (Transmitter and Receiver)

Godox CB-04 Hard Carrying Case with Wheels

    Limited 1-Year B&H Warranty

3 x Light Stand
Reflector
40" Black and Silver Umbrella
2 x 23.6 x 35.4" Softbox', 'El KIT Contiene:

- Maleta de transporte.

3 x Godox MS300 Monolight

    Power Cable
    Lamp Cover
    Modeling Lamp
    Limited 1-Year B&H Warranty

Godox XT-16 Wireless Power-Control Flash Trigger 2.4G (Transmitter and Receiver)

Godox CB-04 Hard Carrying Case with Wheels

    Limited 1-Year B&H Warranty

3 x Light Stand
Reflector
40" Black and Silver Umbrella
2 x 23.6 x 35.4" Softbox', '/catalogo/926912.jpg', null, '{"es":["2 x 23.6 x 35.4\" Softbox","2 × 40\" Black and Silver Umbrella","3 × SK 400 II GODOX","3 × Trípodes GODOX","Godox XT-16 Wireless Power-Control Flash Trigger 2.4G (Transmitter and Receiver)"],"en":["2 x 23.6 x 35.4\" Softbox","2 × 40\" Black and Silver Umbrella","3 × SK 400 II GODOX","3 × Trípodes GODOX","Godox XT-16 Wireless Power-Control Flash Trigger 2.4G (Transmitter and Receiver)"]}'::jsonb, null, '', false, false, true, 4, 34),
('kit-ikan-onyx-periodismo', 'equipment', 'luces', 'KIT ikan Onyx-Periodismo', 'KIT ikan Onyx-Periodismo', 'Kit de producción con 3 componentes.', 'Kit de producción con 3 componentes.', '/catalogo/1252585.jpg', null, '{"es":["3 × Onyx Half x 1 Bi-Color LED 3-Point Light","6 × ikan NP-F750 L-Series Compatible Battery (7.4V, 5800 mAh)","3 × IKAN stands"],"en":["3 × Onyx Half x 1 Bi-Color LED 3-Point Light","6 × ikan NP-F750 L-Series Compatible Battery (7.4V, 5800 mAh)","3 × IKAN stands"]}'::jsonb, null, '', false, false, true, 5, 35),
('estudio-tv', 'space', 'espacios', 'Estudio de TV Miguel de Santiago', 'Miguel de Santiago TV studio', 'Estudio con set, luces, cámaras y control. Reservado para clases y producciones de profesores.', 'Studio with set, lights, cameras and control room. Reserved for classes and faculty productions.', null, null, null, 25, 'Bloque A · Piso 2', true, false, false, null, 36),
('estudio-podcast', 'space', 'espacios', 'Estudio de Podcast', 'Podcast studio', 'Cabina insonorizada con cuatro micrófonos, interfaz de audio y monitores.', 'Soundproof booth with four microphones, audio interface and monitors.', null, null, null, 6, 'Bloque A · Piso 1', false, false, false, null, 37),
('sala-editores', 'space', 'espacios', 'Sala de Editores', 'Editors'' room', 'Estaciones de edición con monitores calibrados y acceso a almacenamiento compartido.', 'Editing stations with calibrated monitors and shared storage access.', null, null, null, 12, 'Bloque B · Piso 3', true, true, false, null, 38),
('sala-fotografia', 'space', 'espacios', 'Sala de Fotografía', 'Photography room', 'Fondo infinito, luces de estudio y mesas para bodegón. Ideal para retratos y producto.', 'Infinity backdrop, studio lights and product tables. Ideal for portraits and product.', null, null, null, 8, 'Bloque B · Piso 1', false, false, false, null, 39),
('salon-usos', 'space', 'espacios', 'Salón de Usos Múltiples', 'Multipurpose hall', 'Espacio amplio con proyector y sonido para proyecciones, ensayos y presentaciones.', 'Large space with projector and sound for screenings, rehearsals and presentations.', null, null, null, 40, 'Bloque C · Planta baja', false, false, false, null, 40),
('estudio-radio', 'space', 'espacios', 'Estudio de Radio', 'Radio studio', 'Cabina de radio con consola, micrófonos y monitoreo. Requiere inducción previa.', 'Radio booth with console, microphones and monitoring. Prior induction required.', null, null, null, 4, 'Bloque A · Piso 1', true, false, false, null, 41)
on conflict (id) do nothing;

insert into public.resource_units (id, resource_id, label, status, legacy_id, sort_order) values
('2-x-23-6-x-35-4-softbox-u01', '2-x-23-6-x-35-4-softbox', '#01', 'available', null, 1),
('2-x-23-6-x-35-4-softbox-u02', '2-x-23-6-x-35-4-softbox', '#02', 'available', null, 2),
('40-black-and-silver-umbrella-u01', '40-black-and-silver-umbrella', '#01', 'available', null, 1),
('40-black-and-silver-umbrella-u02', '40-black-and-silver-umbrella', '#02', 'available', null, 2),
('40-black-and-silver-umbrella-u03', '40-black-and-silver-umbrella', '#03', 'available', null, 3),
('40-black-and-silver-umbrella-u04', '40-black-and-silver-umbrella', '#04', 'available', null, 4),
('atomos-disco-duro-mastercaddy-4k-u01', 'atomos-disco-duro-mastercaddy-4k', '#01', 'available', 1108, 1),
('atomos-disco-duro-mastercaddy-4k-u02', 'atomos-disco-duro-mastercaddy-4k', '#02', 'available', 1109, 2),
('atomos-ninja-flame-7-u01', 'atomos-ninja-flame-7', '#01', 'available', 670, 1),
('atomos-ninja-flame-7-u02', 'atomos-ninja-flame-7', '#02', 'available', 671, 2),
('atomos-ninja-flame-7-u03', 'atomos-ninja-flame-7', '#03', 'available', 672, 3),
('atomos-ninja-flame-7-u04', 'atomos-ninja-flame-7', '#04', 'available', 673, 4),
('avenger-steel-baby-stand-u01', 'avenger-steel-baby-stand', '#01', 'available', null, 1),
('avenger-steel-baby-stand-u02', 'avenger-steel-baby-stand', '#02', 'available', null, 2),
('avenger-steel-baby-stand-u03', 'avenger-steel-baby-stand', '#03', 'available', null, 3),
('avenger-steel-baby-stand-u04', 'avenger-steel-baby-stand', '#04', 'available', null, 4),
('avenger-steel-baby-stand-u05', 'avenger-steel-baby-stand', '#05', 'available', null, 5),
('avenger-steel-baby-stand-u06', 'avenger-steel-baby-stand', '#06', 'available', null, 6),
('avenger-steel-baby-stand-u07', 'avenger-steel-baby-stand', '#07', 'available', null, 7),
('avenger-steel-baby-stand-u08', 'avenger-steel-baby-stand', '#08', 'available', null, 8),
('avenger-steel-baby-stand-u09', 'avenger-steel-baby-stand', '#09', 'available', null, 9),
('avenger-steel-baby-stand-u10', 'avenger-steel-baby-stand', '#10', 'available', null, 10),
('avenger-steel-baby-stand-u11', 'avenger-steel-baby-stand', '#11', 'available', null, 11),
('avenger-steel-baby-stand-u12', 'avenger-steel-baby-stand', '#12', 'available', null, 12),
('avenger-steel-baby-stand-u13', 'avenger-steel-baby-stand', '#13', 'available', null, 13),
('avenger-steel-baby-stand-u14', 'avenger-steel-baby-stand', '#14', 'available', null, 14),
('avenger-steel-baby-stand-u15', 'avenger-steel-baby-stand', '#15', 'available', null, 15),
('avenger-steel-baby-stand-u16', 'avenger-steel-baby-stand', '#16', 'available', null, 16),
('avenger-steel-baby-stand-u17', 'avenger-steel-baby-stand', '#17', 'available', null, 17),
('avenger-steel-baby-stand-u18', 'avenger-steel-baby-stand', '#18', 'available', null, 18),
('avenger-steel-combo-stand-u01', 'avenger-steel-combo-stand', '#01', 'available', null, 1),
('avenger-steel-combo-stand-u02', 'avenger-steel-combo-stand', '#02', 'available', null, 2),
('avenger-steel-combo-stand-u03', 'avenger-steel-combo-stand', '#03', 'available', null, 3),
('avenger-steel-combo-stand-u04', 'avenger-steel-combo-stand', '#04', 'available', null, 4),
('boya-lavalier-u01', 'boya-lavalier', '#01', 'available', 1179, 1),
('boya-lavalier-u02', 'boya-lavalier', '#02', 'available', 1180, 2),
('boya-lavalier-u03', 'boya-lavalier', '#03', 'available', 1181, 3),
('boya-lavalier-u04', 'boya-lavalier', '#04', 'available', 1182, 4),
('fotometro-spectra-u01', 'fotometro-spectra', '#01', 'available', 527, 1),
('fotometro-spectra-u02', 'fotometro-spectra', '#02', 'available', 528, 2),
('godox-xt-16-wireless-power-control-flash-trigger-u01', 'godox-xt-16-wireless-power-control-flash-trigger', '#01', 'available', null, 1),
('godox-xt-16-wireless-power-control-flash-trigger-u02', 'godox-xt-16-wireless-power-control-flash-trigger', '#02', 'available', null, 2),
('grabadora-portatil-tascam-dr-05-u01', 'grabadora-portatil-tascam-dr-05', '#01', 'available', 260, 1),
('grabadora-portatil-tascam-dr-05-u02', 'grabadora-portatil-tascam-dr-05', '#02', 'available', 261, 2),
('grabadora-portatil-tascam-dr-05-u03', 'grabadora-portatil-tascam-dr-05', '#03', 'available', 1050, 3),
('hensel-9900-soft-bag-u01', 'hensel-9900-soft-bag', '#01', 'available', null, 1),
('hensel-9900-soft-bag-u02', 'hensel-9900-soft-bag', '#02', 'available', null, 2),
('ikan-f200-u01', 'ikan-f200', '#01', 'available', 637, 1),
('ikan-f200-u02', 'ikan-f200', '#02', 'available', 638, 2),
('ikan-f200-u03', 'ikan-f200', '#03', 'available', 639, 3),
('ikan-f200-u04', 'ikan-f200', '#04', 'available', 640, 4),
('ikan-f200-u05', 'ikan-f200', '#05', 'available', 641, 5),
('ikan-f200-u06', 'ikan-f200', '#06', 'available', 642, 6),
('ikan-f200-u07', 'ikan-f200', '#07', 'available', 643, 7),
('ikan-np-f750-l-series-compatible-battery-7-4v-58-u01', 'ikan-np-f750-l-series-compatible-battery-7-4v-58', '#01', 'available', null, 1),
('ikan-np-f750-l-series-compatible-battery-7-4v-58-u02', 'ikan-np-f750-l-series-compatible-battery-7-4v-58', '#02', 'available', null, 2),
('ikan-np-f750-l-series-compatible-battery-7-4v-58-u03', 'ikan-np-f750-l-series-compatible-battery-7-4v-58', '#03', 'available', null, 3),
('ikan-np-f750-l-series-compatible-battery-7-4v-58-u04', 'ikan-np-f750-l-series-compatible-battery-7-4v-58', '#04', 'available', null, 4),
('ikan-np-f750-l-series-compatible-battery-7-4v-58-u05', 'ikan-np-f750-l-series-compatible-battery-7-4v-58', '#05', 'available', null, 5),
('ikan-np-f750-l-series-compatible-battery-7-4v-58-u06', 'ikan-np-f750-l-series-compatible-battery-7-4v-58', '#06', 'available', null, 6),
('ikan-stands-u01', 'ikan-stands', '#01', 'available', null, 1),
('ikan-stands-u02', 'ikan-stands', '#02', 'available', null, 2),
('ikan-stands-u03', 'ikan-stands', '#03', 'available', null, 3),
('insta360-x3-360-camera-u01', 'insta360-x3-360-camera', '#01', 'available', 1348, 1),
('lume-cube-u01', 'lume-cube', '#01', 'available', 964, 1),
('lume-cube-u02', 'lume-cube', '#02', 'available', 965, 2),
('lume-cube-u03', 'lume-cube', '#03', 'available', 1041, 3),
('lume-cube-u04', 'lume-cube', '#04', 'available', 1052, 4),
('luz-led-individual-u01', 'luz-led-individual', '#01', 'available', 404, 1),
('luz-led-individual-u02', 'luz-led-individual', '#02', 'available', 405, 2),
('luz-led-individual-u03', 'luz-led-individual', '#03', 'available', 406, 3),
('luz-led-individual-u04', 'luz-led-individual', '#04', 'available', 408, 4),
('luz-led-individual-u05', 'luz-led-individual', '#05', 'available', 410, 5),
('luz-led-individual-u06', 'luz-led-individual', '#06', 'available', 413, 6),
('luz-led-individual-u07', 'luz-led-individual', '#07', 'available', 414, 7),
('luz-led-individual-u08', 'luz-led-individual', '#08', 'available', 415, 8),
('luz-led-individual-u09', 'luz-led-individual', '#09', 'available', 416, 9),
('luz-led-individual-u10', 'luz-led-individual', '#10', 'available', 417, 10),
('luz-led-individual-u11', 'luz-led-individual', '#11', 'available', 418, 11),
('luz-led-individual-u12', 'luz-led-individual', '#12', 'available', 419, 12),
('oculus-quest-u01', 'oculus-quest', '#01', 'available', 1166, 1),
('onyx-half-x-1-bi-color-led-3-point-light-u01', 'onyx-half-x-1-bi-color-led-3-point-light', '#01', 'available', 1275, 1),
('onyx-half-x-1-bi-color-led-3-point-light-u02', 'onyx-half-x-1-bi-color-led-3-point-light', '#02', 'available', 1276, 2),
('onyx-half-x-1-bi-color-led-3-point-light-u03', 'onyx-half-x-1-bi-color-led-3-point-light', '#03', 'available', 1277, 3),
('samsung-galaxy-s21-5g-u01', 'samsung-galaxy-s21-5g', '#01', 'available', 1255, 1),
('samsung-galaxy-s21-5g-u02', 'samsung-galaxy-s21-5g', '#02', 'available', 1284, 2),
('samsung-galaxy-s21-5g-u03', 'samsung-galaxy-s21-5g', '#03', 'available', 1254, 3),
('samsung-galaxy-s21-5g-u04', 'samsung-galaxy-s21-5g', '#04', 'available', 1258, 4),
('samsung-galaxy-s21-5g-u05', 'samsung-galaxy-s21-5g', '#05', 'available', 1256, 5),
('samsung-galaxy-s21-5g-u06', 'samsung-galaxy-s21-5g', '#06', 'available', 1257, 6),
('samsung-galaxy-s21-5g-u07', 'samsung-galaxy-s21-5g', '#07', 'available', 1253, 7),
('samsung-galaxy-s21-5g-u08', 'samsung-galaxy-s21-5g', '#08', 'available', 1252, 8),
('sk-400-ii-godox-u01', 'sk-400-ii-godox', '#01', 'available', null, 1),
('sk-400-ii-godox-u02', 'sk-400-ii-godox', '#02', 'available', null, 2),
('sk-400-ii-godox-u03', 'sk-400-ii-godox', '#03', 'available', null, 3),
('sk-400-ii-godox-u04', 'sk-400-ii-godox', '#04', 'available', null, 4),
('sk-400-ii-godox-u05', 'sk-400-ii-godox', '#05', 'available', null, 5),
('sk-400-ii-godox-u06', 'sk-400-ii-godox', '#06', 'available', null, 6),
('sony-lavalier-uwp-d11-u01', 'sony-lavalier-uwp-d11', '#01', 'available', 307, 1),
('sony-lavalier-uwp-d11-u02', 'sony-lavalier-uwp-d11', '#02', 'available', 800, 2),
('sony-lavalier-uwp-d11-u03', 'sony-lavalier-uwp-d11', '#03', 'available', 801, 3),
('sony-lavalier-uwp-d11-u04', 'sony-lavalier-uwp-d11', '#04', 'available', 802, 4),
('sony-lavalier-uwp-d11-u05', 'sony-lavalier-uwp-d11', '#05', 'available', 803, 5),
('sony-lavalier-uwp-d11-u06', 'sony-lavalier-uwp-d11', '#06', 'available', 804, 6),
('sony-lavalier-uwp-d11-u07', 'sony-lavalier-uwp-d11', '#07', 'available', 805, 7),
('sony-lavalier-uwp-d11-u08', 'sony-lavalier-uwp-d11', '#08', 'available', 806, 8),
('sony-lavalier-uwp-d11-u09', 'sony-lavalier-uwp-d11', '#09', 'available', 807, 9),
('sony-lavalier-uwp-d11-u10', 'sony-lavalier-uwp-d11', '#10', 'available', 808, 10),
('sony-lavalier-uwp-d11-u11', 'sony-lavalier-uwp-d11', '#11', 'available', 810, 11),
('sony-lavalier-uwp-d11-u12', 'sony-lavalier-uwp-d11', '#12', 'available', 811, 12),
('sony-lavalier-uwp-d11-u13', 'sony-lavalier-uwp-d11', '#13', 'available', 814, 13),
('sony-lavalier-uwp-v1-u01', 'sony-lavalier-uwp-v1', '#01', 'available', 299, 1),
('sony-lavalier-uwp-v1-u02', 'sony-lavalier-uwp-v1', '#02', 'available', 300, 2),
('sony-lavalier-uwp-v1-u03', 'sony-lavalier-uwp-v1', '#03', 'available', 301, 3),
('sony-lavalier-uwp-v1-u04', 'sony-lavalier-uwp-v1', '#04', 'available', 302, 4),
('sony-lavalier-uwp-v1-u05', 'sony-lavalier-uwp-v1', '#05', 'available', 308, 5),
('sony-pxw-z90v-u01', 'sony-pxw-z90v', '#01', 'available', 1120, 1),
('sony-pxw-z90v-u02', 'sony-pxw-z90v', '#02', 'available', 1121, 2),
('sony-pxw-z90v-u03', 'sony-pxw-z90v', '#03', 'available', 1122, 3),
('sony-pxw-z90v-u04', 'sony-pxw-z90v', '#04', 'available', 1123, 4),
('sony-pxw-z90v-u05', 'sony-pxw-z90v', '#05', 'available', 1124, 5),
('sony-pxw-z90v-u06', 'sony-pxw-z90v', '#06', 'available', 1125, 6),
('sony-pxw-z90v-u07', 'sony-pxw-z90v', '#07', 'available', 1288, 7),
('sony-pxw-z90v-u08', 'sony-pxw-z90v', '#08', 'available', 1289, 8),
('sony-vpll-converter-u01', 'sony-vpll-converter', '#01', 'available', 62, 1),
('tascam-dr-40-u01', 'tascam-dr-40', '#01', 'available', 258, 1),
('tascam-dr-40-u02', 'tascam-dr-40', '#02', 'available', 262, 2),
('tascam-dr-40-u03', 'tascam-dr-40', '#03', 'available', 819, 3),
('tascam-dr-40-u04', 'tascam-dr-40', '#04', 'available', 820, 4),
('tascam-dr-40-u05', 'tascam-dr-40', '#05', 'available', 821, 5),
('tascam-dr-40-u06', 'tascam-dr-40', '#06', 'available', 822, 6),
('tascam-dr-40-u07', 'tascam-dr-40', '#07', 'available', 823, 7),
('tascam-dr-40-u08', 'tascam-dr-40', '#08', 'available', 824, 8),
('tascam-dr-40-u09', 'tascam-dr-40', '#09', 'available', 825, 9),
('tripode-manfrotto-mh804-u01', 'tripode-manfrotto-mh804', '#01', 'available', 1245, 1),
('tripode-manfrotto-mh804-u02', 'tripode-manfrotto-mh804', '#02', 'available', 1298, 2),
('tripode-manfrotto-mh804-u03', 'tripode-manfrotto-mh804', '#03', 'available', 1299, 3),
('tripode-manfrotto-mvh500a-u01', 'tripode-manfrotto-mvh500a', '#01', 'available', 1113, 1),
('tripode-manfrotto-mvh500a-u02', 'tripode-manfrotto-mvh500a', '#02', 'available', 1114, 2),
('tripode-manfrotto-mvh500a-u03', 'tripode-manfrotto-mvh500a', '#03', 'available', 1115, 3),
('tripode-manfrotto-mvh500a-u04', 'tripode-manfrotto-mvh500a', '#04', 'available', 1116, 4),
('tripode-manfrotto-mvh500a-u05', 'tripode-manfrotto-mvh500a', '#05', 'available', 1117, 5),
('tripode-manfrotto-mvh500a-u06', 'tripode-manfrotto-mvh500a', '#06', 'available', 1118, 6),
('tripode-manfrotto-mvh502a-u01', 'tripode-manfrotto-mvh502a', '#01', 'available', 137, 1),
('tripode-manfrotto-mvh502a-u02', 'tripode-manfrotto-mvh502a', '#02', 'available', 140, 2),
('tripode-manfrotto-mvh502a-u03', 'tripode-manfrotto-mvh502a', '#03', 'available', 141, 3),
('tripode-manfrotto-mvh502a-u04', 'tripode-manfrotto-mvh502a', '#04', 'available', 144, 4),
('tripodes-godox-u01', 'tripodes-godox', '#01', 'available', null, 1),
('tripodes-godox-u02', 'tripodes-godox', '#02', 'available', null, 2),
('tripodes-godox-u03', 'tripodes-godox', '#03', 'available', null, 3),
('tripodes-godox-u04', 'tripodes-godox', '#04', 'available', null, 4),
('tripodes-godox-u05', 'tripodes-godox', '#05', 'available', null, 5),
('tripodes-godox-u06', 'tripodes-godox', '#06', 'available', null, 6),
('kit-sony-pxw-z90v-1-u01', 'kit-sony-pxw-z90v-1', '#01', 'available', null, 1),
('kit-sony-pxw-z90v-2-u01', 'kit-sony-pxw-z90v-2', '#01', 'available', null, 1),
('kit-godox-foto-estudio-1-u01', 'kit-godox-foto-estudio-1', '#01', 'available', null, 1),
('kit-godox-foto-estudio-2-u01', 'kit-godox-foto-estudio-2', '#01', 'available', null, 1),
('kit-ikan-onyx-periodismo-u01', 'kit-ikan-onyx-periodismo', '#01', 'available', null, 1),
('estudio-tv-space', 'estudio-tv', 'Espacio', 'available', null, 1),
('estudio-podcast-space', 'estudio-podcast', 'Espacio', 'available', null, 1),
('sala-editores-space', 'sala-editores', 'Espacio', 'available', null, 1),
('sala-fotografia-space', 'sala-fotografia', 'Espacio', 'available', null, 1),
('salon-usos-space', 'salon-usos', 'Espacio', 'available', null, 1),
('estudio-radio-space', 'estudio-radio', 'Espacio', 'available', null, 1)
on conflict (id) do nothing;

commit;
