# Funcionalidades implementadas y decisiones de diseño

## Resumen

Se implemento una aplicacion movil en React Native con Expo para jugar rondas de calculo mental bajo presion de tiempo. La aplicacion permite configurar dificultad, modo de juego y cantidad de iteraciones, genera operaciones matematicas dinamicamente, calcula puntaje por precision y velocidad, y guarda historial y mejores puntajes de forma local.

La experiencia principal esta implementada en `App.js`, la configuracion del juego en `src/game/config.js`, la logica de generacion y evaluacion en `src/game/engine.js`, y la persistencia local en `src/storage/resultsStorage.js`.

## Funcionalidades implementadas

- Configuracion de dificultad: facil, medio y dificil.
- Generacion aleatoria de operaciones segun dificultad.
- Modo clasico, con ingreso directo del resultado.
- Modo verdadero/falso, con validacion de igualdad.
- Modo multiple choice, con 4 opciones y una respuesta correcta.
- Modo contra reloj, con preguntas continuas hasta fallar o agotar el tiempo.
- Cantidad configurable de iteraciones por ronda, entre 5 y 30.
- Tiempo maximo por operacion segun dificultad.
- Dificultad dinamica opcional, reduciendo progresivamente el tiempo disponible.
- Registro de respuestas correctas, incorrectas y sin respuesta.
- Registro de tiempo de reaccion por operacion.
- Puntaje basado en velocidad y precision.
- Pantalla de estadisticas al finalizar cada ronda.
- Persistencia local de historial y mejores puntajes mediante AsyncStorage.
- Reinicio de ronda y borrado del historial local.

## Dificultades

Las dificultades se definieron en `src/game/config.js` para centralizar los parametros del juego:

- Facil: sumas y restas cortas, con 15 segundos por operacion.
- Medio: suma, resta y multiplicacion, con 10 segundos por operacion.
- Dificil: suma, resta, multiplicacion y division exacta, con 7 segundos por operacion.

Cada dificultad tambien define limites minimos para el tiempo dinamico y, en el modo contra reloj, un tiempo total de partida.

## Modos de juego

El modo clasico solicita al usuario escribir el resultado de la operacion. El modo verdadero/falso muestra una igualdad completa y el usuario decide si es correcta. El modo multiple choice presenta 4 respuestas posibles generadas a partir del resultado correcto y distractores numericos. El modo contra reloj reutiliza la respuesta directa, pero cambia la condicion de fin: la ronda termina cuando el usuario falla, se queda sin tiempo en una operacion o se agota el tiempo total.

## Sistema de puntaje

El puntaje se calcula en `src/game/engine.js` con las reglas solicitadas:

- Respuesta correcta rapida, antes del 75% del tiempo disponible: +100 puntos.
- Respuesta correcta dentro del tiempo: +70 puntos.
- Respuesta incorrecta: -30 puntos.
- Sin respuesta por tiempo agotado: -50 puntos.

Ademas de los puntos, cada respuesta guarda el resultado esperado, la respuesta del usuario, el tiempo usado y el estado final de la respuesta.

## Estadisticas e historial

Al finalizar una ronda se calculan:

- Puntaje total.
- Cantidad de respuestas correctas.
- Cantidad de respuestas incorrectas.
- Cantidad de respuestas sin contestar.
- Porcentaje de precision.
- Tiempo promedio de respuesta.
- Mejor racha de respuestas correctas.

El historial se guarda localmente con AsyncStorage y se limita a las ultimas 25 rondas para evitar crecimiento innecesario. Tambien se guarda el mejor puntaje por combinacion de modo y dificultad.

## Decisiones de diseño visual

La interfaz sigue las siguientes directrices:

- Paleta usada: `#F5E9E2`, `#E3B5A4`, `#D44D5C`, `#773344`, `#160029`.
- Fuente principal: Playfair Display.
- Fuente secundaria: Montserrat.

Se eligio una pantalla inicial de configuracion directa, sin landing page, porque la aplicacion es un juego y conviene que el usuario pueda empezar rapido. Los controles principales se organizaron como selectores segmentados, switch para la dificultad dinamica y stepper para la cantidad de iteraciones.

Los colores de mayor contraste se reservaron para acciones, puntaje y texto principal. Los fondos claros ayudan a mantener legibilidad, mientras que los tonos `wine` e `ink` se usan para jerarquia visual y estados destacados.

## Decisiones tecnicas

Se uso Expo para simplificar ejecucion y compatibilidad entre plataformas. La logica del juego se separo de la interfaz para que sea mas facil ajustar reglas, puntajes o dificultades sin modificar componentes visuales.

La persistencia es exclusivamente local, cumpliendo la restriccion de no conectarse a internet durante el uso de la aplicacion. AsyncStorage guarda historial y mejores puntajes con claves internas propias de la app.

Los componentes `MetricCard`, `SegmentedControl` y `TimerBar` se separaron en `src/components` porque se reutilizan en varias pantallas y representan piezas estables de la interfaz.

## Ejecutar

```bash
npm install
npm run start
```
