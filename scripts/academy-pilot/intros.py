"""Run from the web root with ffmpeg and the project fonts installed."""
import subprocess, tempfile, pathlib
items = """Cierra el libro.|¿Qué explicarías sin abrirlo?
Antes de empezar, elige una pregunta.|¿Qué respuesta te haría parar?
Un mismo capítulo, tres caminos.|¿Buscas un dato, una idea o una decisión?
Encuentra la sección más probable.|Comprueba el dato en el párrafo.
Una palabra puede cambiar una regla.|Busca la excepción antes de decidir.
Mira el título y el último párrafo.|¿Qué perderías si saltas esta parte?
Localiza la condición.|¿En qué caso dejaría de cumplirse?
Elige una palabra difícil.|Prueba a sustituirla y relee la frase.
Guía la mirada durante tres líneas.|Suelta la guía. ¿Conservas el sentido?
Explica el párrafo en una frase.|¿Qué relación une sus ideas?
Lee el final y el inicio de dos párrafos.|¿Los une una causa o un contraste?
Dos cosas cambiaron a la vez.|¿Qué otra explicación encajaría?
Dibuja una idea de memoria.|Añade un ejemplo y un límite.
Empieza con el libro cerrado.|¿Qué puedes reconstruir desde ayer?
Tienes treinta segundos.|Explica una idea con un ejemplo propio.
Cambia el escenario de tu ejemplo.|¿La idea todavía funciona?
Busca un momento de tu día.|¿Qué señal te hará ponerla en práctica?
Revisa lo que pasó de verdad.|¿Qué parte del plan cambiarías?
Empieza por la pregunta.|Señala la línea que prueba la respuesta.
Recupera el mapa sin mirar.|¿Qué conexión se te ha escapado?
Repite las condiciones del inicio.|Compara el ritmo junto con los aciertos.
Deja tus notas cerradas.|¿Qué puedes explicar una semana después?"""
out=pathlib.Path('public/alumno/intro')
out.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory() as root:
 for day,line in zip([*range(1,22),28],items.splitlines(),strict=True):
  filters=['drawbox=x=64:y=88:w=832:h=1:color=0x5C7366:t=fill','drawbox=x=64:y=382:w=42:h=4:color=0xE98A5B:t=fill']
  for i,t in enumerate([f'LECTORLAB     /     DÍA {day:02d}',*line.split('|'),'LEER CON CRITERIO']):
   path=pathlib.Path(root)/str(i)
   path.write_text(t)
   title=i in (1,2)
   font='InstrumentSerif-Regular' if title else 'SpaceGrotesk'
   size=min(68,int(1550/len(t))) if title else 20
   fade=":alpha='min(1,max(0,(6-t)*2))'" if i==1 else ":alpha='min(1,max(0,(t-6)*2))'" if i==2 else ""
   filters.append(f"drawtext=fontfile=public/fonts/{font}.ttf:textfile={path}:fontcolor=0xF9F1DF:fontsize={size}:x=64:y={[46,225,225,430][i]}"+fade)
  subprocess.run(['ffmpeg','-loglevel','error','-y','-f','lavfi','-i','color=c=0x12382E:s=960x540:r=15:d=12','-vf',','.join(filters),'-threads','2','-vcodec','libx264','-preset','veryfast','-crf','22','-movflags','+faststart',str(out/f'{day}.mp4')],check=True)
