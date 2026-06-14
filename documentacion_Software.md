# Documentación Técnica: Simulador Flash Ternario (Ejemplo 9.5)

Esta documentación detalla los fundamentos matemáticos del equilibrio, el diseño del resolvedor de Newton-Raphson para la relación líquido/vapor (W/D), y la arquitectura de software del simulador.

---

## 1. Fundamentos Fisicoquímicos y Matemáticos

El simulador resuelve el equilibrio líquido-vapor de una mezcla ternaria (Benceno, Tolueno, o-Xileno) sometida a una expansión flash a temperatura (T) y presión (P) constantes.

### A. Ecuación de Composición del Vapor
Partiendo del balance de materia global y por componente para una alimentación F:
```
F = W + D
F * z_i = W * x_i + D * y_i
```
Donde W es la corriente líquida residual, D es la corriente de vapor destilado, y z_i, x_i, y_i son las fracciones molares respectivas. 

Sustituyendo y_i = m_i * x_i (Ley de Raoult modificada) y dividiendo por D, se obtiene la ecuación que modela la fracción molar del vapor para cada componente en función de la relación líquido/vapor (W/D):

```
y_i = z_i * (W/D + 1) / (1 + (W/D) / m_i)
```

La constante de equilibrio m_i se define en base a la presión de saturación y la presión del sistema (m_i = P_sat_i / P_total).

### B. Función de Residuo a Resolver
El valor de W/D se determina resolviendo la ecuación implícita:

```
R_W(W/D) = Suma_i [ y_i ] - 1 = 0
```

---

## 2. Algoritmo del Solucionador de Newton-Raphson

Para hallar la relación líquido/vapor (W/D, denotada en el solucionador como wr), se implementa un motor iterativo en JavaScript:

### A. Evaluación Monofásica de Fronteras
Antes de iniciar el bucle iterativo, se evalúan las condiciones límite:
* **Límite de Rocío (Vapor Sobrecalentado)**: Si Suma_i [ z_i * m_i ] - 1 <= 0, toda la alimentación se evapora (D = F, W = 0, vf = 1).
* **Límite de Burbuja (Líquido Subenfriado)**: Si 1 - Suma_i [ z_i / m_i ] >= 0, la mezcla permanece en fase líquida única (D = 0, W = F, vf = 0).

### B. Derivada Analítica de Rachford-Rice respecto a W/D
Diferenciando y_i respecto a wr:

```
y_i' = z_i * (1 - 1 / m_i) / (1 + wr / m_i)^2
```

Por lo tanto, la derivada analítica del residuo total (Jacobiano de paso) es:

```
R_W'(wr) = Suma_i [ z_i * (1 - 1 / m_i) / (1 + wr / m_i)^2 ]
```

### C. Paso de Newton con Bisección de Salvaguarda
El solucionador ejecuta la siguiente iteración:
```
wr_(k+1) = wr_k - R_W(wr_k) / R_W'(wr_k)
```

* **Regla de Acotamiento**: Debido a que la suma de y_i puede ser creciente o decreciente según qué compuesto domine, los límites de bisección (lower y upper) se actualizan dinámicamente verificando el signo de la derivada `rPrime` (R_W'). Si la derivada es positiva y el residuo es positivo, la raíz debe encontrarse a la izquierda de wr_k, por lo que el límite superior se reduce a wr_k.
* Si el paso de Newton sale del intervalo acotado, se toma el punto medio (bisección).

La convergencia se logra típicamente en 4 iteraciones partiendo del guess de libro de texto (W/D = 3.0).

---

## 3. Arquitectura y Componentes de Software

La aplicación se estructura como una Single Page Application (SPA) modular:

* **[App.jsx](file:///home/mael/LEO/UNAP/Work_UNAP/evaporador-ternario/src/App.jsx)**: Componente orquestador. Ejecuta las iteraciones del solucionador y controla el sistema de pestañas interactivas del panel de resultados. Implementa la generación de archivos Excel binarios con celdas de formato específico y merges de diseño.
* **[ProcessDiagramHorizontal.jsx](file:///home/mael/LEO/UNAP/Work_UNAP/evaporador-ternario/src/components/ProcessDiagramHorizontal.jsx)**: Cámara horizontal interactiva SVG. Representa el separador horizontal con lecho longitudinal de líquido ondulante, cono de aspersión y demister vertical.
* **[TernaryTable.jsx](file:///home/mael/LEO/UNAP/Work_UNAP/evaporador-ternario/src/components/TernaryTable.jsx)**: Grilla de entrada en mmHg para presiones de saturación y fracciones de alimentación, con detector y normalizador de desbalanceos.
* **[FileUploader.jsx](file:///home/mael/LEO/UNAP/Work_UNAP/evaporador-ternario/src/components/FileUploader.jsx)**: Cargador de CSV/Excel con generador de plantilla integrado de tres componentes.
* **[MetricsGrid.jsx](file:///home/mael/LEO/UNAP/Work_UNAP/evaporador-ternario/src/components/MetricsGrid.jsx)**: Tarjetas de control térmico y flujos residual/destilado en moles.
* **[CompositionChart.jsx](file:///home/mael/LEO/UNAP/Work_UNAP/evaporador-ternario/src/components/CompositionChart.jsx)**: Gráfico de barras que compara z_F frente a x_W e y_D usando la paleta de colores de realce (púrpura, magenta, ámbar).
