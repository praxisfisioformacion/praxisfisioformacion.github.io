'use strict';

const course = [
  {
    id:'pulso', tab:'Pulso', title:'Un pequeño empujón en la piel',
    paragraphs:[
      'La sonda es la pieza que apoyamos sobre la piel para hacer una ecografía. Dentro lleva elementos diminutos que se mueven cuando reciben una señal eléctrica. Ese movimiento empuja el tejido que tienen delante. El gel llena los pequeños huecos de aire entre la sonda y la piel para que el sonido pueda entrar.',
      'Imagina un muelle largo apoyado en una mesa. Si das un empujón breve a un extremo, unas espiras se juntan. Un instante después se juntan las siguientes y las primeras vuelven a separarse. Puedes seguir con la vista esa zona apretada hasta el otro extremo.',
      'En el dibujo, cada punto representa una pequeña porción de tejido. Cuando los puntos se acercan, la llamamos zona de compresión. El movimiento que se transmite de una porción a la siguiente es una onda. La sonda da un empujón breve para que puedas seguir una sola onda: eso es un pulso.'
    ],
    task:'Localiza el punto naranja y la raya vertical que marca su lugar de partida. Pulsa «Emitir un pulso». Mira primero solo el punto. Repite y sigue esta vez la zona donde se juntan los puntos.',
    question:'Tras pasar el pulso, el punto naranja vuelve a la raya. ¿Cómo ha llegado el movimiento al otro extremo?',
    answers:['Cada porción de tejido ha empujado a la siguiente.','La porción naranja ha recorrido todo el dibujo.','Toda la fila ha empezado a moverse a la vez.'],right:0,
    feedback:['Exacto. La zona apretada avanzó mucho más que el punto naranja. Has distinguido el viaje de la onda del pequeño desplazamiento del tejido.','Si hubiera recorrido toda la fila, el punto naranja habría pasado junto al último punto. Repite el pulso mirando solo la raya vertical: verás que se aparta de ella y regresa.','Fíjate en el extremo derecho justo después de emitir. Sus puntos siguen quietos mientras los de la izquierda ya se mueven. Ese retraso permite ver cómo se transmite el empujón.']
  },
  {
    id:'hercio',tab:'Hercio',title:'¿Cuántas vueltas completas da el movimiento?',
    paragraphs:[
      'Piensa en un columpio. Sale de un extremo, llega al otro y vuelve al primero. Ese recorrido completo cuenta como un ciclo. Si contaras uno al ir y otro al volver, contarías dos veces el mismo viaje.',
      'En la sonda, la cara que toca el tejido también puede ir y volver muchas veces. Llamamos frecuencia al número de ciclos que completa en un segundo. Si hace una ida y vuelta por segundo, decimos «un hercio» y escribimos 1 Hz. A 2 Hz caben dos ciclos en ese mismo segundo: cada uno dura medio segundo. Esa duración recibe el nombre de periodo.'
    ],
    task:'Deja la frecuencia en 1 Hz y pulsa «Iniciar». Mira el contador al cumplirse dos segundos. Cambia a 2 Hz, vuelve a iniciar y mira el contador en el mismo instante.',
    question:'Otra sonda completa tres ciclos cada segundo. Si mantiene ese ritmo durante dos segundos, ¿cuántos ciclos habrá hecho?',
    answers:['Tres','Seis','Doce'],right:1,
    feedback:['Tres es lo que ocurre durante el primer segundo. Cuenta otros tres mientras transcurre el segundo siguiente.','Sí. Hace tres en el primer segundo y tres en el segundo siguiente. Han pasado seis ciclos, aunque la frecuencia sigue siendo 3 Hz.','Al decir «tres ciclos» ya has contado las idas y las vueltas. Cuenta tres recorridos completos por segundo, una sola vez cada uno.']
  },
  {
    id:'longitud',tab:'Longitud de onda',title:'La distancia entre dos zonas apretadas',
    paragraphs:[
      'Deja que la sonda empuje varias veces seguidas e imagina que haces una foto. Verás varias franjas con los puntos muy juntos. Para medir la separación de esas franjas, empieza en el centro de una y termina en el centro de la siguiente. Esa distancia es una longitud de onda.',
      'Aquí la onda avanza cuatro metros cada segundo. Si la sonda empuja una vez por segundo, la primera franja habrá avanzado cuatro metros cuando se forme la siguiente. Si empuja dos veces por segundo, solo habrá tenido medio segundo para avanzar. Por eso las franjas quedan más cerca.'
    ],
    task:'Pulsa «Iniciar». Cuando haya franjas en toda la regla, pulsa «Pausar». Arrastra A al centro de una franja apretada y B al centro de la siguiente. Lee la separación. Repite a 2 Hz.',
    question:'Una compañera coloca A en una franja y B en la tercera, saltándose la de en medio. La regla marca 4 m. ¿Cuánto mide una longitud de onda?',
    answers:['4 m','2 m','8 m'],right:1,
    feedback:['Los 4 m incluyen dos huecos: del primero al segundo y del segundo al tercero. Prueba a mover B una franja hacia A.','Eso es. Dos separaciones iguales ocupan 4 m, así que las franjas vecinas están a 2 m.','Esos 4 m ya abarcan dos separaciones. Para conocer una sola, divide la distancia medida entre dos.']
  },
  {
    id:'parametros',tab:'Amplitud',title:'Empujar más fuerte o empujar más a menudo',
    paragraphs:[
      'Puedes empujar un columpio con más fuerza sin cambiar el ritmo de tus empujones. Con una onda también podemos distinguir cuánto varía algo y cuántas veces varía. La amplitud expresa el tamaño de esa variación.',
      'Fíjate en un único lugar del tejido. Cuando las porciones vecinas se aprietan, la presión sube; cuando se separan, baja. La gráfica inferior lleva un registro de esa presión en el punto naranja. De izquierda a derecha pasa el tiempo. La altura indica cuánto se aparta la presión de su valor de reposo.',
      'El mando de velocidad cambia cuánto avanza la onda en un segundo. Si aumenta la velocidad y la sonda mantiene el ritmo, cada compresión llegará más lejos antes de que salga la siguiente. Esto se resume así: velocidad = frecuencia × longitud de onda.'
    ],
    task:'Pon la amplitud en 0,25 y pulsa «Iniciar». Espera hasta que veas varios picos en la curva inferior. Repite con amplitud 1, dejando iguales la frecuencia y la velocidad. Compara la altura y la separación de los picos.',
    question:'En dos registros hay cuatro picos en dos segundos. En el segundo, los picos son más altos. ¿Qué ha cambiado?',
    answers:['La amplitud ha aumentado.','La frecuencia ha aumentado.','La onda ha tardado menos en recorrer el tejido.'],right:0,
    feedback:['Sí. La presión ha variado más en cada ciclo. El mismo número de picos en el mismo intervalo indica que el ritmo se ha mantenido.','Una frecuencia mayor habría producido más picos en esos dos segundos. La diferencia que describes está en la altura de cada pico.','Para medir cuánto tarda en llegar necesitas conocer la distancia y el instante de salida. La altura de esta curva te informa sobre la variación de presión.']
  },
  {
    id:'ultrasonido',tab:'Ultrasonido',title:'Qué significa «5 MHz» en una sonda',
    paragraphs:[
      'El sonido de una voz y el de una sonda comparten algo: hay zonas de mayor y menor presión que avanzan por un material. Lo que cambia mucho es el ritmo. Por encima de unos 20 000 ciclos por segundo hablamos de ultrasonido, una frecuencia que queda por encima del oído humano.',
      'Para evitar filas de ceros usamos dos abreviaturas. Un kilohercio (kHz) son mil ciclos por segundo. Un megahercio (MHz) es un millón. Una sonda de 5 MHz vibra a un ritmo de cinco millones de ciclos por segundo durante cada pulso. Después deja un intervalo para escuchar los ecos.',
      'En esta vista ralentizamos la animación. Usamos 1540 metros por segundo como velocidad aproximada en tejido blando. A 5 MHz, dividir esa velocidad entre cinco millones da una separación de 0,308 milímetros entre compresiones. A 10 MHz se forman el doble en el mismo tiempo y la separación baja a 0,154 milímetros.'
    ],
    task:'Selecciona MHz. Compara 5 y 10 con la regla en milímetros. Si pulsas «Oír una analogía del pulso», escucharás dos alturas distintas al repetir la prueba. El navegador ha bajado esas frecuencias al rango audible para que puedas compararlas.',
    question:'Una sonda pasa de 5 a 10 MHz en el mismo tejido. ¿Qué dibujo corresponde al nuevo ajuste?',
    answers:['Compresiones más separadas.','Compresiones con la mitad de separación.','Compresiones iguales que viajan al doble de velocidad.'],right:1,
    feedback:['Para que queden más separadas manteniendo la velocidad, tendría que pasar más tiempo entre vibraciones. A 10 MHz pasa menos tiempo.','Sí. En el mismo espacio caben el doble de ciclos. En la regla puedes ver que 0,154 mm es la mitad de 0,308 mm.','En este ejemplo el tejido es el mismo y la velocidad sigue siendo 1540 m/s. Prueba a dividir esa velocidad por cada una de las dos frecuencias.']
  },
  {
    id:'eco',tab:'Eco',title:'Cómo sabe la sonda a qué profundidad dibujar un punto',
    paragraphs:[
      'Imagina que das una palmada frente a una pared y oyes el eco. El sonido ha ido hasta la pared y ha vuelto hasta ti. La sonda también puede emitir y después escuchar. En el cuerpo, parte del sonido vuelve cuando alcanza una frontera entre materiales. A esa frontera la llamamos interfaz.',
      'En el dibujo, «incidente» es el pulso que llega a la frontera, «reflejado» es el que vuelve y «transmitido» es el que sigue adelante. Cada material ofrece una relación propia entre la presión del sonido y el movimiento de sus partículas. Esa propiedad se llama impedancia acústica. En este modelo, cuanto más difieren las impedancias a ambos lados de la frontera, mayor es la fracción de sonido que vuelve.',
      'También se pierde intensidad durante el recorrido, por ejemplo porque parte de la energía se transforma en calor. Esa pérdida progresiva se llama atenuación. El equipo usa dos datos diferentes del eco: cuánto tarda en volver para decidir a qué profundidad dibujar el punto, y con qué amplitud regresa para darle más o menos brillo. Reuniendo muchas líneas de puntos obtiene la imagen en tonos de gris, llamada modo B.'
    ],
    task:'En la línea 7, emite con «Superficie simple». Verás un solo grupo de ondas de vuelta. Selecciona «Dos caras reflectantes» y repite. El punto naranja marca una estructura pequeña: su cara cercana devuelve un eco primero y su cara lejana, otro un poco después. Mira los dos picos en «Señal recibida» y las dos franjas en «Imagen B». Después prueba a cambiar la profundidad o la atenuación.',
    question:'Dos ecos regresan en el mismo instante. Uno tiene menor amplitud. Con los mismos ajustes, ¿dónde dibujará el equipo ese segundo punto?',
    answers:['Más profundo y con igual brillo.','A la misma profundidad, más oscuro.','Más cerca de la sonda, más brillante.'],right:1,
    feedback:['Un punto más profundo requeriría un tiempo de ida y vuelta mayor. Aquí los tiempos coinciden. Compara los dos ecos por su amplitud.','Exacto. Han tardado lo mismo en volver, así que se dibujan a la misma profundidad. Al eco de menor amplitud le corresponde un gris más oscuro.','Un eco de una frontera más cercana volvería antes. Además, una señal de menor amplitud se representa con menos brillo.']
  }
];
