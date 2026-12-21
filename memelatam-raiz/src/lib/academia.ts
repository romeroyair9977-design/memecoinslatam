export type Lesson = { id: string; title: string; minutes: number; body: string[]; quiz: { q: string; options: string[]; correct: number; why: string } };

export const LESSONS: Lesson[] = [
  {
    id: 'que-es', title: '1. Qué es una memecoin (y por qué casi todas pierden)', minutes: 4,
    body: [
      'Una memecoin es un token cuyo valor depende sobre todo de la atención y la comunidad, no de un producto o de ingresos. Cualquiera puede crear una en minutos.',
      'Por eso nacen miles al día y la gran mayoría termina valiendo casi nada. Algunas suben mucho, pero son la excepción y no se pueden predecir de forma fiable.',
      'Regla básica: solo opera con dinero que estarías dispuesto a perder por completo.',
    ],
    quiz: { q: '¿De qué depende principalmente el valor de una memecoin?', options: ['De los ingresos de la empresa', 'De la atención y la comunidad', 'De una garantía del gobierno'], correct: 1, why: 'No hay un producto detrás: el precio sigue a la atención, y la atención se va rápido.' },
  },
  {
    id: 'leer-token', title: '2. Cómo leer un token: liquidez, market cap, volumen y edad', minutes: 5,
    body: [
      'Liquidez: el dinero que hay en el pool para comprar y vender. Si es baja, un solo retiro puede hundir el precio y tú no podrás salir.',
      'Market cap: precio por cantidad total de tokens. Un market cap pequeño sube fácil, pero también cae fácil.',
      'Volumen y compras vs ventas: muestran si hay actividad real. Mucho volumen con pocos compradores distintos puede ser movimiento artificial.',
      'Edad: un token de minutos u horas es muchísimo más arriesgado que uno con semanas de historia.',
    ],
    quiz: { q: '¿Qué pasa si un token tiene muy poca liquidez?', options: ['Es más seguro', 'Puede ser difícil vender sin hundir el precio', 'No afecta nada'], correct: 1, why: 'Con poca liquidez, tu venta mueve el precio en tu contra, o no hay quién compre.' },
  },
  {
    id: 'estafas', title: '3. Señales de estafa (rug pull)', minutes: 5,
    body: [
      'Un rug pull ocurre cuando los creadores retiran la liquidez o venden masivamente y el precio se desploma.',
      'Señales a revisar: que los 10 mayores holders concentren una parte enorme del total; que el creador pueda crear más tokens (mint activo) o congelar cuentas (freeze activo); que la liquidez no esté bloqueada; y que el equipo sea anónimo o las redes sean de una cuenta nueva.',
      'Ninguna señal garantiza seguridad. Un token con buena pinta también puede caer. Úsalas para descartar, no para confiar.',
    ],
    quiz: { q: '¿Una página web y una cuenta de X garantizan que un token es seguro?', options: ['Sí, siempre', 'No, pueden ser falsas o copiadas', 'Solo si tiene muchos seguidores'], correct: 1, why: 'Cualquiera puede crear redes y comprar seguidores. Verifica que el contrato aparezca publicado en el perfil oficial.' },
  },
  {
    id: 'seguridad', title: '4. Tu wallet y seguridad', minutes: 4,
    body: [
      'Tu frase de recuperación (12 o 24 palabras) y tu clave privada son tu dinero. Nunca se las des a nadie: ni a soporte, ni a "administradores", ni a nadie en Telegram.',
      'Antes de enviar fondos, comprueba la red. Enviar USDC por una red equivocada puede perderlo para siempre. Haz siempre un envío de prueba pequeño primero.',
      'Desconfía de enlaces y mensajes directos con "premios" o "airdrops". Entra siempre escribiendo la dirección tú mismo.',
    ],
    quiz: { q: '¿Qué haces antes de enviar una cantidad grande a una dirección nueva?', options: ['Enviar todo de una vez', 'Un envío de prueba pequeño y revisar la red', 'Pedir confirmación por mensaje privado a un desconocido'], correct: 1, why: 'Un error de red o de dirección no se puede deshacer.' },
  },
  {
    id: 'riesgo', title: '5. Gestión del riesgo', minutes: 4,
    body: [
      'Decide cuánto estás dispuesto a perder antes de entrar, no después. Muchos principiantes ponen todo en una sola apuesta.',
      'Reparte en posiciones pequeñas. Con una sola operación que sale mal no deberías perder una parte importante de tu dinero.',
      'Define de antemano cuándo salir si va mal. Y recuerda: las ganancias en el papel no son ganancias hasta que vendes, y vender puede ser difícil.',
    ],
    quiz: { q: '¿Cuál es una buena práctica?', options: ['Poner todo tu dinero en el token que más sube', 'Usar posiciones pequeñas y decidir tu salida antes de entrar', 'Comprar más cuando cae para "promediar" sin límite'], correct: 1, why: 'Limitar el tamaño de cada apuesta es lo que te mantiene en el juego.' },
  },
  {
    id: 'impuestos', title: '6. Impuestos y reglas básicas en Colombia', minutes: 4,
    body: [
      'En Colombia, las ganancias por vender criptoactivos pueden ser rentas que debes declarar, y la DIAN ha ido pidiendo más información a las plataformas. Guarda el registro de tus compras y ventas, con fechas y montos.',
      'Las reglas cambian y dependen de tu situación. Consulta con un contador antes de declarar.',
      'MemeLatam no es una casa de bolsa ni una entidad financiera, y nada de lo que ves aquí es asesoría financiera. Tú decides y tú asumes el riesgo.',
    ],
    quiz: { q: '¿Qué conviene guardar de cada operación?', options: ['Nada, no importa', 'Fecha, monto y precio de compra y de venta', 'Solo las operaciones en las que ganaste'], correct: 1, why: 'Necesitarás el historial completo, no solo las ganadoras, para declarar bien.' },
  },
];
