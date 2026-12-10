# Requerimientos

Cada requerimiento empieza con "La aplicación debe…". Prioridad: Debe = imprescindible en v1; Debería = importante en v1; Podría = si hay tiempo. El detalle de fórmulas y escenarios está en la pestaña de especificación.

Los requerimientos eliminados conservan su ID, marcado como eliminado, para no romper la trazabilidad con las pruebas.

## Funcionales

### Configuración

| ID | Requerimiento | Prioridad |
| --- | --- | --- |
| REQ-001 | Permitir activar o desactivar la inflación antes de iniciar la simulación (desactivada por defecto). | Debe |
| REQ-002 | Permitir ingresar la inflación esperada (% E.A.) cuando la inflación está activada; no dejar simular si falta el valor. | Debe |
| REQ-003 | Permitir configurar opcionalmente la tasa de usura (% E.A.) y alertar cuando la tasa del crédito la supere, sin bloquear el cálculo. | Debería |
| REQ-004 | Mostrar todos los montos en COP con separador de miles y sin decimales. | Debe |

### Datos del crédito

| ID | Requerimiento | Prioridad |
| --- | --- | --- |
| REQ-005 | Permitir ingresar el monto del crédito. | Debe |
| REQ-006 | Permitir ingresar y modificar la tasa de interés, eligiendo su tipo: E.A., M.V. o N.A.M.V. | Debe |
| REQ-007 | Mostrar la tasa ingresada en sus tres equivalencias (E.A., M.V., N.A.M.V.). | Debe |
| REQ-008 | Permitir ingresar el plazo en meses, entre 1 y 360. | Debe |
| REQ-009 | Permitir elegir el sistema de amortización: cuota fija (francesa) o abono constante a capital. | Debe |
| REQ-010 | Permitir registrar los gastos mensuales en una lista editable que empieza con el seguro de vida. Cada gasto tiene nombre y tipo: % mensual del saldo, % mensual del monto inicial o valor fijo mensual. Se pueden agregar, editar y eliminar gastos. | Debería |
| REQ-011 | *Eliminado: los otros cargos mensuales (cuota de manejo, seguro de incendio) son gastos de la lista de REQ-010.* | — |
| REQ-012 | Permitir ingresar costos iniciales (estudio de crédito, avalúo, notaría). | Debería |

### Crédito en curso

La app analiza siempre el ciclo de vida completo del crédito, desde el desembolso. Simular un crédito en curso queda fuera de alcance (ver la especificación); el motor de cálculo conserva esa capacidad para la app de compra de cartera.

| ID | Requerimiento | Prioridad |
| --- | --- | --- |
| REQ-013 | *Eliminado: indicar en qué cuota va el crédito.* | — |
| REQ-014 | *Eliminado: ingresar el saldo actual o calcularlo como estimado.* | — |

### Abonos extraordinarios

| ID | Requerimiento | Prioridad |
| --- | --- | --- |
| REQ-015 | Permitir agregar uno o varios abonos: únicos, mensuales o anuales, con cuota de inicio y cuota final. | Debe |
| REQ-016 | Permitir elegir para cada abono si reduce plazo o reduce cuota. | Debe |
| REQ-017 | Permitir editar y eliminar abonos. | Debe |

### Resultados

| ID | Requerimiento | Prioridad |
| --- | --- | --- |
| REQ-018 | Calcular la tabla de amortización y mostrar cuota, total de intereses, total de gastos mensuales, total pagado y número de cuotas. | Debe |
| REQ-019 | Con abonos, mostrar el ahorro en intereses y los meses ahorrados frente al escenario sin abonos, con cada cifra en una tarjeta que compare ambos escenarios. | Debe |
| REQ-020 | Mostrar el costo efectivo anual (TIR de los flujos, incluyendo gastos mensuales y costos iniciales). | Debería |
| REQ-021 | Con la inflación activada, mostrar también los totales y ahorros en pesos de hoy, en una sección propia con tarjetas comparables a las nominales. | Debe |
| REQ-022 | Mostrar la gráfica de composición de la cuota en el tiempo (interés, capital, gastos mensuales). | Debe |
| REQ-023 | Mostrar la gráfica del saldo de la deuda y la de los intereses acumulados después de cada cuota, con una marca en cada abono. | Debe |
| REQ-024 | Mostrar la gráfica de cuánto ahorra un abono según la cuota en que se haga. | Debería |
| REQ-025 | Con la inflación activada, mostrar la gráfica de total pagado nominal vs. pesos de hoy. | Podría |
| REQ-026 | Mostrar una explicación educativa ("¿Qué significa esto?") junto a cada gráfica. | Debería |
| REQ-027 | Mostrar la tabla de amortización completa (en bloques de 60 cuotas) y permitir descargarla completa en CSV y Excel. | Debería |
| REQ-028 | Permitir compartir el escenario mediante una URL que contenga todos los datos, guardados después de `#` para que no lleguen a ningún servidor. | Podría |
| REQ-029 | Recalcular los resultados automáticamente al cambiar cualquier dato, cuando el usuario deja de escribir (unos 400 ms sin teclear), sin bloquear la escritura. Mientras tanto, los resultados anteriores se ven atenuados y un aviso dice "Actualizando resultados…". | Debe |
| REQ-030 | Validar las entradas y mostrar mensajes claros según los escenarios borde de la especificación. | Debe |

## No funcionales

| ID | Requerimiento | Prioridad |
| --- | --- | --- |
| REQ-031 | Ser responsive y usable en pantallas desde 360 px de ancho. | Debe |
| REQ-032 | Calcular con aritmética decimal; los casos de prueba de la especificación deben coincidir con tolerancia de $1. | Debe |
| REQ-033 | Hacer todos los cálculos en el navegador; en la v1 no se envían datos financieros a un servidor ni se pide registro. | Debe |
| REQ-034 | Mostrar resultados en menos de 200 ms para créditos de hasta 360 cuotas. | Debería |
| REQ-035 | Cumplir WCAG 2.1 AA: contraste, uso con teclado y tabla alternativa para cada gráfica. | Debería |
| REQ-036 | Interfaz en español de Colombia; textos en archivos de traducción, no escritos en el código. | Debe |
| REQ-037 | Manejar la moneda como parámetro del código para soportar otras monedas en el futuro. | Debe |
| REQ-038 | Implementar el motor de cálculo como módulo independiente de la interfaz, con pruebas unitarias que cubran los criterios de aceptación. | Debe |
| REQ-039 | Mostrar un aviso visible de que es una herramienta educativa y no asesoría financiera. | Debe |
| REQ-040 | Usar Next.js, TypeScript y Tailwind CSS. | Debe |
| REQ-041 | Funcionar en las dos últimas versiones de Chrome, Safari, Firefox y Edge. | Debería |
