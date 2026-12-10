# Spec: Análisis de un crédito

Dec 1, 2026 · @Mike

App 1 del catálogo. Muestra cuánto termina pagando una persona por un crédito y cómo cambian intereses y plazo con abonos extraordinarios. Su motor de cálculo será usado posteriormente por otras aplicaciones como la app de compra de cartera (comparación entre cartera actual y cartera comprada).

Lista de requerimientos numerados: Requerimientos

## Resumen y casos de uso

**Pregunta:** "Me ofrecen este crédito a esta tasa y este plazo: ¿cuánto voy a pagar en total, y cómo cambia si hago abonos?" Para cualquier persona que va a tomar un crédito de consumo, vehículo o vivienda en pesos, o que quiere entender el ciclo completo de uno que ya tiene. La app analiza siempre el crédito completo, desde el desembolso hasta la última cuota.

1. **Antes de firmar.** Ana recibe una oferta de $100.000.000 al 14% E.A. a 240 meses. Quiere ver la cuota, el total de intereses y el costo real con el seguro de vida y los demás gastos mensuales.
2. **Comparar plazos.** El mismo crédito a 120, 180 y 240 meses: cuánto sube la cuota y cuánto bajan los intereses.
3. **Abono único.** Recibe una prima de $10.000.000. ¿Cuánto ahorra si la abona ahora o dentro de 5 años? ¿Reduce plazo o cuota?
4. **Abonos recurrentes pequeños.** ¿Vale la pena abonar $200.000 cada mes, o $2.400.000 una vez al año?

## Datos de entrada y supuestos editables

Modo básico pide solo los tres primeros campos; el resto vive en "Opciones avanzadas" con valores por defecto. Dentro de "Opciones avanzadas", los gastos mensuales van en su propia sección, separada por una línea tenue: una tabla con una fila editable por gasto (nombre, tipo y valor se cambian en la misma fila, que también tiene un botón para eliminarla) y un botón "Agregar gasto mensual", que añade una fila en blanco de tipo valor fijo. Los otros cargos mensuales (cuota de manejo, seguro de incendio) se registran como gastos de esta lista.

| Campo | Tipo / unidad | Por defecto | Validación |
| --- | --- | --- | --- |
| Monto del crédito | moneda configurada (COP en v1), entero | — | > 0 |
| Tasa de interés | % + tipo: E.A., M.V. o N.A.M.V. | E.A. | > 0; aviso si supera la tasa de usura (solo si está configurada) |
| Plazo | meses | — | 1 a 360 |
| Sistema de amortización | cuota fija (francesa) o abono constante a capital | cuota fija | — |
| Costos iniciales | COP (estudio de crédito, avalúo, notaría) | 0 | ≥ 0 |
| Gastos mensuales | lista editable; cada gasto tiene nombre, tipo (% mensual del saldo, % mensual del monto inicial o valor fijo mensual) y valor | una fila "Seguro de vida", % del saldo, vacía | valor ≥ 0; un valor vacío cuenta como 0; la lista puede quedar vacía |
| Abonos extraordinarios | lista: cuota de inicio, monto, frecuencia (único, mensual, anual), cuota final, modalidad | ninguno | Ver escenarios borde |
| Modalidad del abono | reducir plazo o reducir cuota | reducir plazo | — |

**Configuración previa a la simulación.** Se define antes de empezar y aplica a todas las simulaciones; ambos parámetros son opcionales.

| Parámetro | Por defecto | Efecto |
| --- | --- | --- |
| Incluir inflación (sí / no) | No | Si está activada, se muestran los resultados también en pesos de hoy |
| Inflación esperada | Vacío; el usuario la escribe (% E.A.) | Descuenta cada pago para convertirlo a pesos de hoy |
| Tasa de usura | Vacío; el usuario la escribe (% E.A.) | Si existe, alerta cuando la tasa del crédito la supera; si no, no hay alerta |
| Moneda | COP (única opción en v1) | Formato de montos. El código guarda la moneda como parámetro para soportar otras en el futuro |

## Cálculos

Todo se calcula mes a mes en una sola función que genera la tabla de amortización; los totales salen de sumar esa tabla. Cuotas vencidas, periodo mensual, montos redondeados a pesos solo al mostrar.

**1. Tasa mensual efectiva (i).** Desde E.A.:

```latex
i = (1 + EA)^{1/12} - 1
```

Desde N.A.M.V.: i = NA / 12. Desde M.V.: se usa directo. La app siempre muestra las tres equivalencias.

**2. Cuota fija (francesa)** con saldo S y n cuotas restantes:

```latex
C = S \cdot \frac{i}{1 - (1 + i)^{-n}}
```

**3. Cada mes k:** interés = saldo × i; abono a capital = cuota − interés; gastos mensuales = suma de cada gasto (saldo × tasa, monto inicial × tasa, o el valor fijo); pago total = cuota + gastos mensuales.

**4. Abono constante a capital.** Capital = monto / n, cuota decreciente. No hay otros sistemas en la v1.

**5. Abonos extraordinarios.** Se aplican después de pagar la cuota del mes indicado y van 100% a capital.

- Reducir plazo: se mantiene la cuota y se recalcula el número de cuotas restantes.
- Reducir cuota: se mantiene la fecha final y se recalcula la cuota con la fórmula 2.
- Si el abono es mayor o igual al saldo, el crédito se cancela ese mes.

**6. Indicadores.**

- Total de intereses, total de gastos mensuales, total pagado.
- Costo efectivo anual: TIR mensual de los flujos (monto recibido menos costos iniciales; pagos totales) convertida a E.A.
- Total pagado en pesos de hoy (solo con inflación activada): cada pago descontado por la inflación esperada.
- Ahorro por abono: intereses sin abonos menos intereses con abonos, en pesos nominales (y en pesos de hoy si la inflación está activada), más los meses ahorrados.

## Resultados y gráficas

Arriba, cuatro cifras grandes; debajo, las gráficas; al final, la tabla completa. Los resultados se actualizan al cambiar cualquier dato.

**Cifras principales:** cuota mensual (con y sin gastos mensuales), total de intereses, total pagado, y "por cada $1 prestado pagas $X". Debajo, en tamaño menor: número de cuotas, total de gastos mensuales y costo efectivo anual.

- **Con abonos:** cada cifra (salvo el CEA) es una tarjeta que muestra "Con abonos" y "Sin abonos" juntos y, si difieren, la diferencia: "Ahorras $X", "Pagas $X menos", "N cuotas menos" o "$X menos". Con "reducir cuota", la tarjeta de la cuota indica la nueva cuota y desde qué cuota rige. Nada de la comparación va en líneas de texto sueltas, para no confundir qué valor es cuál.
- **Con inflación activada:** una sección aparte, "En pesos de hoy", repite total de intereses, total pagado, por cada $1 y total de gastos mensuales con el mismo formato de tarjeta. Si hay abonos, también compara ambos escenarios. Bajo el ahorro en total pagado se explica por qué es menor que el ahorro en intereses: al abonar se paga capital antes, y un peso pagado antes pesa más en pesos de hoy.

**Gráficas:**

1. **Composición de la cuota en el tiempo.** Barras apiladas por mes (o por año en créditos de más de 60 cuotas): interés vs. capital vs. gastos mensuales. Muestra que al inicio casi todo es interés. En los créditos agrupados por año, el selector "Ver por: Año / Mes" cambia a un área apilada con todas las cuotas (un trazo por parte, para que dibujar 360 cuotas cueste lo mismo que 24).
2. **Saldo de la deuda.** Una línea con lo que se debe después de cada cuota, con un punto en cada abono.
3. **Intereses acumulados.** Una línea con los intereses pagados desde la primera cuota hasta cada cuota, con un punto en cada abono. La explicación dice en qué cuota se completa la mitad de los intereses y, si hay abonos, compara reducir el plazo con reducir la cuota.
4. **Cuánto ahorra un abono según cuándo lo haga.** Línea del ahorro en intereses si un solo abono se hiciera después de la cuota 1, 2, … n (como máximo 120 puntos). La tarjeta tiene su propio monto y modalidad: por defecto, los del primer abono del usuario o, sin abonos, el 10 % del monto con "reducir el plazo". Con inflación activada, una segunda línea en pesos de hoy.
5. **Nominal vs. pesos de hoy.** Solo con inflación activada. Cada pago mensual (cuota y gastos mensuales) en pesos nominales y en pesos de hoy, para que se vea cuánto "pesan" de verdad las cuotas futuras. La explicación da el total pagado en ambos.

Las gráficas de saldo e intereses muestran un solo préstamo, el que se está simulando con sus abonos; comparar préstamos entre sí queda para una vista de comparación aparte. Cada gráfica tiene leyenda (si hay dos series o más), lectura al pasar el cursor, un botón "Ver como tabla" con los mismos datos y la caja "¿Qué significa esto?". Las gráficas de composición, saldo e intereses acumulados tienen un selector "Mostrar en: Pesos / Porcentaje". En porcentaje, cada barra de composición suma 100 %, el saldo se muestra como porcentaje del monto prestado (de 100 % a 0 %) y los intereses acumulados como porcentaje del total de intereses del crédito (de 0 % a 100 % en la última cuota); la tabla sigue la unidad elegida. En las explicaciones y en el resumen de ahorro, cada número de cuota lleva entre paréntesis su equivalencia en años y meses, por ejemplo "la cuota 89 (7 años y 5 meses)". Los créditos de más de 60 cuotas se agrupan por año en la gráfica de composición.

**Tabla de amortización:** cuota, fecha, saldo inicial, interés, capital, gastos mensuales, abono extra, pago total, saldo final. La fecha supone que la primera cuota se paga el mes siguiente al de hoy ("ene 2027"). Con la inflación activada se agrega, después del pago total, la columna "Pago total en pesos de hoy": cada pago descontado por la inflación esperada según su mes; su suma es el total pagado en pesos de hoy de las tarjetas. Se muestran 60 cuotas y el resto con "Mostrar 60 cuotas más" o "Mostrar todas"; el encabezado y la columna de la cuota quedan fijos al desplazarse. Se descarga completa en CSV (separador `;` y marca UTF-8, para que Excel en español la abra bien) o en Excel, con los montos en pesos enteros.

**Compartir:** todos los datos del escenario (crédito, gastos mensuales, abonos, inflación y usura) van en la dirección, en la parte después de `#`, que el navegador nunca envía a un servidor. La dirección se actualiza sola cuando los datos no tienen errores, y el botón "Copiar enlace" la copia. Al abrir el enlace se entra directo al simulador con esos valores; un enlace alterado o de otra versión muestra un aviso y empieza con los valores por defecto.

## Escenarios borde y validaciones

Estos son los casos que más suelen fallar o confundir; cada uno necesita un comportamiento definido y una prueba.

| Escenario | Comportamiento esperado |
| --- | --- |
| Tasa ingresada como 14 vs. 0,14 | Se interpreta siempre como porcentaje; se muestra "14% E.A." para confirmar |
| Usuario confunde E.A. con N.A.M.V. | Mostrar las equivalencias y una nota: "14% N.A.M.V. equivale a 14,93% E.A." |
| Tasa 0% | Cuota = monto / n, sin división por cero |
| Tasa por encima de la usura | Alerta visible, el cálculo sigue |
| Plazo de 1 mes | Una sola cuota = monto × (1 + i) |
| Última cuota con residuos de redondeo | La última cuota ajusta para dejar saldo exactamente en 0 |
| Abono mayor que el saldo | Se cancela el crédito; el sobrante se muestra como no aplicado |
| Abono recurrente que sigue después de cancelar | Se detiene al llegar a saldo 0 |
| Abono en la cuota 0 (al desembolso) | Se trata como menor monto prestado |
| Varios abonos en el mismo mes | Se suman |
| Inflación activada pero sin valor | No dejar iniciar la simulación hasta que se escriba el valor o se desactive |
| Tasa de usura no configurada | No se muestra alerta ni se valida contra usura |
| El banco aplica el abono a cuotas futuras en vez de a capital | Nota educativa: pedir por escrito que vaya a capital |
| Gasto en % sobre el monto inicial vs. sobre el saldo | Ofrecer los dos tipos; cambia mucho el costo total |
| Cambiar un gasto de % a valor fijo (o al revés) | Se borra el valor, para que un porcentaje no se lea como pesos |
| Gasto sin nombre o con valor vacío | Es válido: el valor cuenta como 0 y la fila se identifica por su número |
| Todos los gastos eliminados | Es válido: el crédito no tiene gastos mensuales |

## Preguntas educativas sobre abonos

La app debe responder estas preguntas con los números del usuario, en una caja "¿Qué significa esto?" junto a cada gráfica. Las cifras de ejemplo son del crédito de $100.000.000 al 14% E.A. a 240 meses.

- **¿Es mejor abonar al inicio o al final?** En pesos ahorrados, al inicio: $10.000.000 abonados después de la cuota 12 ahorran $71,4 millones en intereses; en la cuota 120, $22,0 millones; en la cuota 200, $4,5 millones. Pero la rentabilidad de cada peso abonado es siempre la tasa del crédito (14% E.A.): al inicio ahorra más porque ese peso deja de cobrar intereses por más tiempo. La app debe explicar las dos ideas.
- **¿Reducir plazo o reducir cuota?** Con el mismo abono de $10.000.000 en la cuota 12, reducir plazo ahorra $71,4 millones; reducir cuota ahorra $17,3 millones y baja la cuota de $1.184.038 a $1.064.319. Reducir cuota libera flujo mensual; reducir plazo ahorra más intereses.
- **¿Valen la pena los abonos pequeños?** Sí: $200.000 al mes ahorran $84,4 millones y terminan el crédito en la cuota 145 en vez de la 240. $2.400.000 una vez al año (el mismo total) ahorran $80,2 millones. La constancia importa más que el tamaño.
- **¿Qué hace la inflación?** Una cuota fija pesa menos cada año en pesos de hoy. Por eso el ahorro de un abono tardío vale todavía menos en pesos de hoy. Esta explicación aparece solo con inflación activada.
- **¿Me pueden cobrar por abonar?** En Colombia los créditos en pesos se pueden prepagar sin penalidad y el banco debe preguntar si el abono reduce plazo o cuota (Ley 1555 de 2012 y Ley 2032 de 2020; por verificar el alcance antes de publicar).

## Criterios de aceptación

El motor de cálculo pasa estas pruebas con tolerancia de $1. Las cifras las calculé con un script de verificación; antes de implementar hay que contrastarlas con un simulador bancario o con Excel (PAGO, TIR).

| # | Caso | Resultado esperado |
| --- | --- | --- |
| 1 | $100.000.000, 14% E.A., 240 meses, cuota fija | Tasa mensual 1,0979% M.V.; cuota $1.184.038; intereses totales $184.169.079 |
| 2 | Caso 1 + abono $10.000.000 después de la cuota 12, reducir plazo | Ahorro $71.370.801; termina en la cuota 172 |
| 3 | Caso 1 + mismo abono en la cuota 120, reducir plazo | Ahorro $22.039.031; termina en la cuota 213 |
| 4 | Caso 1 + abono en la cuota 12, reducir cuota | Ahorro $17.295.936; nueva cuota $1.064.319 |
| 5 | Caso 1 + $200.000 cada mes desde la cuota 1 | Ahorro $84.372.064; termina en la cuota 145 |
| 6 | Caso 1 + $2.400.000 cada 12 cuotas | Ahorro $80.150.706; termina en la cuota 148 |
| 7 | 14% N.A.M.V. | Equivale a 14,93% E.A. |
| 8 | $12.000.000, 0%, 12 meses | Cuota $1.000.000; intereses $0 |
| 9 | Saldo de la tabla al final | Exactamente $0 en todos los casos |

## Recomendaciones para escribir el código

El código se escribe en inglés y se explica solo donde no es obvio; el dinero nunca se calcula con decimales de punto flotante.

**Idioma y nombres**

- Variables, funciones, tipos, archivos, tablas y columnas de base de datos siempre en inglés.
- Comentarios y mensajes de commit en inglés, para no mezclar idiomas en el código.
- Los textos que ve el usuario van en español, en archivos de traducción, nunca escritos dentro de los componentes.
- Nombres con la unidad cuando hay ambigüedad: `termMonths`, `monthlyRate`, `effectiveAnnualRate`.
- Las tasas se guardan como decimal (0.14), no como porcentaje (14); la conversión se hace solo en la interfaz.

**Glosario de dominio** (usar siempre el mismo nombre):

| Español | Código |
| --- | --- |
| Monto del crédito | `principal` |
| Saldo | `balance` |
| Cuota | `installment` |
| Número de cuota | `period` |
| Plazo | `termMonths` |
| Abono a capital (dentro de la cuota) | `principalPaid` |
| Abono extraordinario | `extraPayment` |
| Reducir plazo / reducir cuota | `reduceTerm` / `reduceInstallment` |
| Tasa E.A. / M.V. / N.A.M.V. | `effectiveAnnualRate` / `monthlyRate` / `nominalAnnualRate` |
| Gasto mensual (seguro de vida, cuota de manejo…) | `monthlyExpense` |
| Tasa de usura | `usuryRate` |
| Tabla de amortización | `amortizationSchedule` |

**Comentarios**

- Solo en cálculos u operaciones no obvias, en una línea, explicando por qué y no qué. Ejemplo: `// Last installment absorbs rounding so balance ends at exactly 0`.
- Cuando una fórmula viene de esta spec o de un requerimiento, citarlo: `// REQ-018`.
- Sin código comentado ni comentarios que repitan el código.

**Cálculos**

- Todo monto y tasa con decimal.js; redondear solo al mostrar, con una única función de formato.
- El motor de cálculo son funciones puras: reciben datos, devuelven resultados, sin estado, sin acceso a la interfaz ni a la red.
- Sin números mágicos: constantes con nombre, como `MONTHS_PER_YEAR = 12`.
- La moneda viaja como parámetro (`currency: 'COP'`), nunca fija dentro de una función.

**Calidad**

- TypeScript en modo estricto, sin `any`.
- ESLint y Prettier obligatorios; el código que no pasa no se integra.
- Validación de entradas con un esquema (por ejemplo, Zod) compartido entre el formulario y el motor.
- Cada caso de los criterios de aceptación es una prueba unitaria; el nombre de la prueba incluye el REQ que cubre.
- Funciones cortas, con una sola responsabilidad.
- Estructura de carpetas: `lib/finance` (motor), `components` (interfaz), `app` (páginas).
- Commits pequeños con mensajes tipo Conventional Commits (`feat:`, `fix:`, `test:`).

## Fuera de alcance

**Para versiones futuras:**

- Simular un crédito en curso desde la cuota actual y su saldo real. El motor de cálculo ya lo soporta (`currentLoan`) para la app de compra de cartera; esta app analiza siempre el crédito completo.
- Créditos en UVR (el saldo sube con la inflación) y tasa variable (IBR + puntos).
- Periodos de gracia, cuotas semestrales o con prima en junio y diciembre.
- Fechas reales y días exactos entre pagos.
- Comparar dos o tres ofertas de crédito lado a lado (puente hacia la compra de cartera).
- Guardar escenarios con cuenta de usuario.
- Alivio tributario por intereses de vivienda.
- Cuota creciente (la cuota sube un % cada año).
- Costo de oportunidad y la comparación abonar vs. invertir.
- Otros países y monedas. En la v1 solo Colombia y COP, pero montos y formatos dependen de un parámetro de moneda para no reescribir después.
