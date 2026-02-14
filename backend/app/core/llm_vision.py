import google.generativeai as genai
from app.core.config import get_settings
import json
import typing
import ast

settings = get_settings()

class LLMVisionEngine:
    def __init__(self):
        if settings.GEMINI_API_KEY:
            genai.configure(api_key=settings.GEMINI_API_KEY)
            self.model = genai.GenerativeModel('gemini-3-pro-preview')
        else:
            self.model = None

    def process_image(self, image_bytes: bytes, mode: str = 'technical') -> dict:
        """
        Sends the image to Gemini 1.5 Pro with the "Expert CAD" prompt.
        expects a JSON response with normalized contours.
        """
        if not self.model:
            raise ValueError("GEMINI_API_KEY not set. Cannot use Advanced Vision.")

        if mode == 'technical':
            prompt = """
            ### ROL: Especialista en Visión Computacional y Metrología CAD
            Actúa como un experto en ingeniería de fabricación inversa. Tu objetivo es transcribir este boceto manual en una especificación técnica precisa para la generación de un archivo DXF unilineal (single-line) optimizado para corte láser.

            ### TAREA PRINCIPAL
            Realiza una "Ingeniería Inversa" de la imagen para extraer la geometría pura, ignorando el ruido del papel y las sombras.

            ### PASOS DE EJECUCIÓN (Chain of Thought):
            1. **Análisis de Color y Capas (CRÍTICO):**
               - **COLOR VERDE (o color principal del trazo):** Defínelo como la GEOMETRÍA DE CORTE. Solo lo que esté en este color debe convertirse en vectores.
               - **COLOR NEGRO (o trazos finos/texto):** Defínelo como ANNOTACIONES y COTAS. Úsalo solo para entender el contexto, pero **NO** lo vectorialices como línea de corte.
            2. **Detección de Escala y Geometría:** 
               - **REFERENCIAS:** Si no hay objetos físicos (monedas), BUSCA NÚMEROS O TEXTO manuscrito (ej. "10mm", "Largo", "A").
               - Usa estas anotaciones para entender la orientación y proporción relativa de las piezas, aunque la salida final sea normalizada (0-1).
            3. **Clasificación Geométrica:**
               - **Contorno Exterior:** Sigue el trazo VERDE perimetral. 
               - **Taladros:** Identifica círculos VERDES.
               - **Ranuras:** Identifica slots VERDES.
            4. **Normalización Geométrica:** 
               - Fuerza la simetría axial.
               - **IMPORTANTE: LÍNEA ÚNICA (Single-Line):** Genera ÚNICAMENTE la línea central del trazo VERDE.

            ### RESTRICCIONES CRÍTICAS
            - **SOLO VECTORIZA LO VERDE.** Si hay líneas de construcción negras, IGNÓRALAS en el output `contours`.
            - **NO** incluyas arrugas, sombras o manchas.
            - **NO** interpretes texto como geometría.
            - **SÍ** cierra todos los polígonos.

            ### RESTRICCIONES CRÍTICAS
            - **NO** incluyas las arrugas del papel, sombras o manchas.
            - **NO** interpretes las líneas de cota (flechas o texto) como líneas de corte.
            - **SÍ** cierra todos los polígonos.

            ### FORMATO DE SALIDA (Estructura de Datos JSON)
            Aunque internalmente razones sobre dimensiones, el output final debe ser EXCLUSIVAMENTE este JSON para la máquina de corte:
            {
                "contours": [
                    [ {"x": 0.5, "y": 0.5}, ... ] // Lista de puntos normalizados (0.0 a 1.0)
                ]
            }
            """
        else: # artistic
             prompt = """
            Actúa como un artista digital experto en vectorización. Tu objetivo es capturar la esencia fluida de un dibujo manual para corte o grabado.

            REGLAS CRÍTICAS (Modo ARTÍSTICO):
            1. LÍNEA ÚNICA DE CORTE: Genera un solo trazo continuo por cada línea dibujada. Sigue el centro del trazo del artista. Evita dobles líneas.
            2. SUAVIDAD: Mantén la fluidez de las curvas. No simplifiques en exceso (Douglas-Peucker agresivo) si eso pierde el detalle de la curva orgánica.
            3. FIDELIDAD: Captura la intención del trazo libre, ignorando pequeñas imperfecciones del pulso pero manteniendo la forma general.

            Output Format (JSON Únicamente):
            {
                "contours": [ ... ]
            }
            """
        
        # Common Output Instruction
        prompt += """
        IMPORTANTE FINAL:
        - Devuelve SOLO el objeto JSON raw. Sin markdown.
        - Las coordenadas deben ser precisas (0.000 a 1.000).
        """

        try:
            # Create a Part object/Blob for the image
            response = self.model.generate_content([
                {'mime_type': 'image/jpeg', 'data': image_bytes},
                prompt
            ])
            
            text = response.text.strip()
            # Clean up markdown code blocks if present
            if text.startswith("```json"):
                text = text[7:]
            if text.endswith("```"):
                text = text[:-3]
            
            data = json.loads(text)
            
            # Ensure structure matches what frontend expects
            return {
                "width": 1000, # Dummy size, frontend scales normalized coords anyway
                "height": 1000,
                "contours": data.get("contours", [])
            }
            
        except Exception as e:
            print(f"Gemini Error: {e}")
            raise ValueError(f"Failed to process with Gemini: {str(e)}")

llm_engine = LLMVisionEngine()
