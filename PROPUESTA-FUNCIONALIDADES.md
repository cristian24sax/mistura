# Mistura: propuesta de evolución

## Contexto actual

Mistura registra actualmente la familia participante, la cantidad de integrantes y el plato que llevará a una reunión familiar. La aplicación está construida con React/Vite y utiliza Supabase para guardar los datos y sincronizar los cambios en tiempo real.

La siguiente propuesta busca convertirla en un organizador inteligente de reuniones familiares donde cada familia pueda aportar un plato peruano sin generar repeticiones, desequilibrios o problemas de coordinación.

## Funcionalidad principal: asistente de menú peruano con IA

Se recomienda agregar un módulo llamado **Asistente de menú peruano**.

El asistente debería recibir:

- Número de familias e integrantes.
- Platos que ya fueron registrados.
- Presupuesto aproximado.
- Región o estilo de comida peruana: costa, sierra o selva.
- Restricciones alimentarias y alergias.
- Tiempo disponible para cocinar.
- Dificultad deseada.
- Categoría necesaria: entrada, plato de fondo, postre, bebida, piqueo o acompañamiento.

La IA podría recomendar:

- Platos peruanos que todavía no estén cubiertos.
- Opciones que eviten repetir ingredientes principales.
- Alternativas económicas.
- Platos vegetarianos o adaptados a alergias.
- Cantidades aproximadas por persona.
- Una propuesta completa y equilibrada para el menú.

Ejemplo de solicitud:

> Hay 8 familias y 35 personas. Ya están registrados ceviche, arroz con pollo y causa. Sugiere platos peruanos para completar el menú, evitando repetir ingredientes principales y manteniendo un presupuesto medio.

La respuesta de la IA debería ser estructurada, por ejemplo:

```json
{
  "suggestions": [
    {
      "name": "Papa a la huancaína",
      "category": "entrada",
      "reason": "Complementa los platos existentes",
      "servings": 35,
      "estimatedCost": "medio",
      "difficulty": "baja"
    }
  ]
}
```

## Arquitectura recomendada para la IA

La clave privada de la IA no debe exponerse en el navegador. La integración debería seguir este flujo:

```text
React/Vite
    |
    v
Supabase Edge Function
    |
    v
Gemini API
    |
    v
Supabase
```

El frontend enviaría los datos del evento a una función como:

```text
POST /functions/v1/suggest-menu
```

La función consultaría la IA y devolvería las recomendaciones al frontend. La clave debería almacenarse únicamente como secreto del servidor, por ejemplo:

```text
GEMINI_API_KEY
```

La implementación actual utiliza Gemini mediante `generateContent`. La clave permanece en los secretos de Supabase y la llamada se realiza desde la Edge Function, nunca desde el navegador.

## Funcionalidades recomendadas

### 1. Categorías de platos

Separar cada aporte en:

- Entrada.
- Plato de fondo.
- Postre.
- Bebida.
- Piqueo.
- Acompañamiento.

### 2. Control de platos repetidos

Mostrar una alerta cuando varias familias registren el mismo plato:

> Ya hay dos familias preparando causa limeña.

También se pueden detectar repeticiones por ingrediente principal, por ejemplo demasiados platos con pollo, arroz o papa.

### 3. Balance automático del menú

Mostrar un resumen que indique si faltan entradas, bebidas, postres, acompañamientos u opciones vegetarianas.

### 4. Cálculo de cantidades

Calcular cantidades aproximadas según el total de asistentes:

- Kilos de arroz.
- Número de papas.
- Litros de bebida.
- Cantidad de porciones.
- Unidades por persona.

### 5. Lista de compras consolidada

Unificar los ingredientes de todos los platos para evitar compras duplicadas y facilitar la organización del mercado.

### 6. Restricciones alimentarias

Permitir registrar alergias, vegetarianos, niños pequeños y personas que no consumen determinados ingredientes.

### 7. Presupuesto y gastos

Cada familia podría indicar:

- Costo estimado.
- Monto gastado.
- Si necesita reembolso.
- Si desea compartir el gasto.

### 8. Estado de preparación

Cada aporte podría tener uno de estos estados:

- Pendiente.
- Confirmado.
- Comprando ingredientes.
- Preparando.
- Preparado.
- Entregado.

### 9. Votación de platos

La familia podría votar entre varias sugerencias generadas por la IA antes de confirmar un aporte.

### 10. Cronograma del evento

Agregar horarios de llegada, preparación, entrega y servicio. También se pueden registrar responsables de mesas, bebidas, música y limpieza.

### 11. Enlace compartible

Generar un enlace para que cada familia registre su aporte sin necesitar acceso al panel administrativo.

### 12. Resumen para WhatsApp

Generar un resumen fácil de copiar y compartir:

```text
Reunión familiar - Domingo 7 de diciembre

Familias confirmadas: 8
Personas: 35

Familia Pérez: ceviche - entrada
Familia Torres: arroz con pollo - plato de fondo
Familia Ramos: picarones - postre
```

## Modelo de datos sugerido

Actualmente la información de familia y plato está concentrada en `participants`. Para crecer de forma ordenada, se recomienda separar las entidades:

```text
events
families
dishes
family_dishes
ingredients
shopping_items
dietary_restrictions
votes
tasks
```

Una posible estructura sería:

```text
families
- id
- event_id
- name
- members_count
- contact_name
- contact_phone

dishes
- id
- name
- category
- region
- servings
- difficulty
- estimated_cost

family_dishes
- id
- family_id
- dish_id
- status
- notes
```

Esta separación permitiría que una familia pueda llevar más de un plato y que los platos tengan información reutilizable, como ingredientes, región, dificultad y cantidad recomendada.

## Catálogo peruano controlado

La IA no debería inventar libremente platos, ingredientes o cantidades. Lo recomendable es mantener un catálogo inicial de platos peruanos aprobados, clasificados por:

- Región.
- Categoría.
- Ingredientes principales.
- Dificultad.
- Costo aproximado.
- Cantidad de personas que puede atender.
- Si se sirve frío o caliente.

La IA podría recomendar opciones de ese catálogo y explicar por qué cada una ayuda a equilibrar el menú.

## MVP recomendado

La primera versión debería incluir:

1. Categoría del plato.
2. Detección de platos repetidos.
3. Total de personas y resumen del menú.
4. Registro de restricciones alimentarias.
5. Sugerencias de platos peruanos con IA.
6. Cálculo de cantidades.
7. Lista de compras.

En una segunda etapa se pueden agregar presupuesto, votaciones, tareas, cronograma y enlaces compartibles.

## Mejoras técnicas pendientes

- Corregir los textos con caracteres dañados como `dÃ­a`, `AÃºn` y `UbicaciÃ³n`.
- No versionar el archivo `.env`.
- Mover cualquier clave de IA a una función backend o Edge Function.
- Agregar validaciones para nombres, cantidades y platos vacíos.
- Permitir editar una familia o su plato, no solamente eliminarla.
- Agregar manejo visual de errores y confirmaciones.
- Incorporar autenticación o un código de acceso por evento si la aplicación se comparte públicamente.
