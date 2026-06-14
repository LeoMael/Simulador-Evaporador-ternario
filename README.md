# Manual de Usuario: Simulador de Evaporación Flash Ternaria (Ejemplo 9.5)

¡Bienvenido al **Simulador de Evaporación Flash Ternario**! Esta herramienta interactiva resuelve y visualiza el equilibrio de fases líquido-vapor para el sistema Benceno, Tolueno y o-Xileno a 100 °C y 1 atm de presión, correspondiente al **Ejemplo 9.5** del libro de texto.

---

## 1. ¿Qué hace este Simulador y para qué sirve?

El simulador modela la **vaporización instantánea (flash)** de una corriente de alimentación ($F = 100$ moles) con una composición dada:
* Benceno: 50% en mol
* Tolueno: 25% en mol
* o-Xileno: 25% en mol

Al expandirse en la cámara flash a la temperatura y presión especificadas, la mezcla se separa en una corriente gaseosa (Vapor destilado, D) y una corriente líquida (Líquido residual, W).

El software calcula:
* **Relación Líquido/Vapor (W/D)**: Iterando numéricamente mediante Newton-Raphson hasta lograr que la suma de fracciones del vapor sea 1.0 (converge a **2.08**).
* **Flujos resultantes**: Moles de vapor destilado (**D = 32.5 moles**) y moles de líquido residual (**W = 67.5 moles**).
* **Composiciones de equilibrio**: Las fracciones molares de cada compuesto en las fases líquida (x_W) y de vapor (y_D).

---

## 2. Guía de Interfaz y Navegación

Este simulador cuenta con una interfaz cyberpunk en tonos violeta, magenta y oro, estructurada de la siguiente manera:

### A. Panel de Control (Izquierda)
* **Temperatura del Evaporador (T)**: Ajusta la temperatura (rango de 50 °C a 150 °C, por defecto 100 °C). En modo automático, modifica las presiones de saturación y las constantes de equilibrio.
* **Presión Total (P)**: Ajusta la presión en atmósferas (rango de 0.5 atm a 3.0 atm, por defecto 1.0 atm).
* **Alimentación Molar (F)**: Regula los moles de entrada (rango de 10 moles a 500 moles, por defecto 100 moles).
* **Selector de Modo P_sat**:
  * **P_sat Manual**: Te permite editar directamente en la tabla las presiones de vapor de saturación (Benzene = 1370, Toluene = 550, o-Xylene = 200 mmHg) para reproducir el cálculo manual del libro.
  * **Antoine (Auto)**: Calcula dinámicamente las presiones de vapor a partir de la temperatura ajustada mediante coeficientes de Antoine.

### B. Panel de Visualización en Pestañas (Derecha)
Para una organización más limpia, puedes alternar entre tres vistas interactivas usando las pestañas superiores:
1. **Cámara Flash SVG**: Representa un separador de gas-líquido vertical de alta capacidad. El oleaje del líquido se acumula en el fondo del tambor, y las burbujas, el spray de atomización lateral y las gotas de condensado reaccionan en tiempo real a los flujos calculados. Cuenta con manómetros analógicos y visores de nivel.
2. **Distribución Molar**: Gráfico de barras que compara las fracciones molares z_F (alimentación), x_W (líquido) e y_D (vapor) para Benzene, Toluene y o-Xylene.
3. **Iteraciones del Solver**: Muestra el paso a paso detallado de la convergencia numérica de Newton-Raphson, exponiendo los valores calculados de W/D, la suma resultante de y_D y la derivada del sistema en cada iteración (iniciando en W/D = 3.0 como en el libro).

---

## 3. Descarga y Exportación de Datos

Los botones de exportación se encuentran en la esquina superior derecha del panel de resultados:
* **Exportar Excel**: Descarga una hoja de cálculo profesional (`simulacion_flash_ternario.xlsx`) con celdas formateadas y fusionadas (Merges) de forma estructurada. La primera hoja contiene el resumen operativo del proceso y la segunda hoja detalla las composiciones, constantes m_i, calores latentes y constantes de Antoine de cada componente.
* **Exportar CSV**: Descarga un archivo compatible con scripts matemáticos (`reporte_flash_ternario.csv`).
* **Plantilla de Mezcla**: Puedes descargar la plantilla de carga de datos haciendo clic en el botón **"Plantilla"** de la barra de importación.
