# Requisitos de Butaca

Butaca reserva butacas para una función de la Sala Ítaca. Cada requisito tiene un identificador (`REQ-NN`) para poder decir qué prueba lo comprueba. Un requisito está hecho cuando tiene al menos una prueba que lo comprueba y esa prueba pasa.

## La sala

- **REQ-01 · Mapa de la sala.** La sala tiene 8 filas (A a H) de 12 butacas, con un pasillo entre la 6 y la 7. Cada butaca es un botón cuyo nombre accesible empieza por «Butaca» y su código (`Butaca C7`), seguido de la zona y el precio si está libre, o de «ocupada» si no lo está.
- **REQ-02 · Estados de las butacas.** Una butaca está libre, ocupada o seleccionada. Las ocupadas no se pueden seleccionar. Al pulsar una butaca elegida, se suelta. Las butacas H1 y H2 son accesibles para silla de ruedas y lo dicen en su nombre. La leyenda explica los cuatro estados.

## Elegir butacas

- **REQ-03 · Máximo seis butacas.** Una reserva tiene como mucho 6 butacas. Si se intenta elegir la séptima, no se selecciona y sale el aviso «Máximo 6 butacas por reserva.».
- **REQ-04 · Sin butacas sueltas.** No se puede continuar con una selección que deje una butaca libre sola en su tramo de fila. Un tramo va del borde al pasillo. Una butaca queda suelta cuando a cada lado tiene una butaca ocupada o seleccionada, el borde de la sala o el pasillo, y al menos uno de esos lados es una butaca de la selección. Mientras pase, «Continuar» está desactivado y sale «Tu selección deja una butaca suelta en la fila X.».
- **REQ-05 · Precios.** Las filas A a C (Platea) cuestan 24 €, las D a F (Centro) 18 € y las G y H (Anfiteatro) 12 €. Cada butaca suma 1,50 € de gastos de gestión. El resumen enseña las entradas, los gastos y el total, en euros y con el formato español (`39,00 €`).

## El tiempo

- **REQ-06 · Diez minutos para reservar.** Al elegir la primera butaca empieza una cuenta atrás de 10:00; si se sueltan todas, la cuenta atrás desaparece. Cuando queda un minuto o menos, y no antes, el aviso cambia a «Queda menos de un minuto» y se pinta en color de alerta. Al llegar a cero, se sueltan todas las butacas elegidas, se vuelve al mapa si estabas en el formulario y sale «Tu reserva ha caducado.».

## La reserva

- **REQ-07 · Datos de quien reserva.** «Continuar» lleva a un formulario con nombre y email. Los dos son obligatorios. Un email válido tiene usuario, arroba y un dominio con punto (`rosaura@example.com`). Con un email que no es válido sale «Escribe un email válido.» y no se envía nada. «Volver al mapa» vuelve con la selección intacta.
- **REQ-08 · Reserva confirmada.** Con los datos bien, «Confirmar reserva» envía la reserva y enseña «Reserva confirmada», un localizador de 6 caracteres, las butacas y el total.
- **REQ-09 · Butaca que otro acaba de coger.** Si al confirmar la API responde que una butaca ya está ocupada (409), se vuelve al mapa, esa butaca pasa a ocupada y deja de estar en la selección (y en el total), el resto de la selección se queda como estaba y sale «La butaca X ya no está disponible. Elige otra.».
- **REQ-10 · La sala no carga.** Si la API de la sala falla, sale «No hemos podido cargar la sala.» con un botón «Reintentar» que la vuelve a pedir.

## Para todo el mundo

- **REQ-11 · Con teclado.** Al mapa se entra con un solo Tab. Dentro, las cuatro flechas mueven el foco de butaca en butaca, y Enter o Espacio la eligen. El siguiente Tab sale del mapa.
- **REQ-12 · En el móvil.** En una pantalla de 390 × 844 el resumen va en una barra fija abajo. Ninguna butaca queda tapada por la barra y no hay scroll horizontal.
- **REQ-13 · Accesible.** La página no tiene fallos de accesibilidad de impacto grave o crítico según axe.
- **REQ-14 · Tema oscuro.** Si el sistema está en modo oscuro, la página usa colores oscuros.
