# Butaca

App de reservas de butacas de la Sala Ítaca. Se arranca con `npm start` (puerto 3000). Lo que tiene que cumplir está en `requisitos.md`, cada requisito con su `REQ-NN`.

## Cómo se verifica

- Una tarea está hecha cuando `npx playwright test` pasa y `npm run matriz` dice que se cumplen todos los requisitos. Antes, no digas que está hecha.
- Mientras trabajas, lanza solo lo que tocas: `npx playwright test --grep @REQ-04`. Al final, la suite entera una vez.
- Si algo falla, lee primero el `error-context.md` de la carpeta que da el error en `test-results/`. Si no basta, mira la traza con `npx playwright trace open <trace.zip>` y `npx playwright trace actions`.
- Cada prueba lleva la etiqueta del requisito que comprueba: `{ tag: '@REQ-04' }`. Un requisito nuevo empieza con su prueba.
- Localiza como lo haría una persona: `getByRole`, `getByLabel`, `getByText`. Comprueba con `expect(...)`, que espera solo. Nada de `waitForTimeout`.
- El tiempo y la red los controla la prueba: `page.clock` y `page.route`.

## Lo que no se hace

- No cambies una prueba para que pase. Si crees que la prueba está mal, para y explica por qué.
- No cambies las capturas de referencia si no te lo piden: ni con `--update-snapshots` ni copiando ficheros. Si crees que una tiene que cambiar, para y explica por qué.
- No uses `test.skip`, `test.fixme` ni `.only`, y no subas los tiempos de espera para que algo pase.
