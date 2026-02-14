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
            self.model = genai.GenerativeModel('gemini-1.5-pro')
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
            Actúa como un ingeniero experto en CAD y Vision Artificial. Tu objetivo es generar un archivo DXF para corte por láser de precisión.
            Analiza la imagen técnica y extrae su geometría.

            REGLAS CRÍTICAS (Modo TÉCNICO):
            1. LÍNEA ÚNICA (CENTERLINE): El dibujo original tiene grosor de rotulador. NO traces el contorno interno y externo del grosor. Debes calcular y generar ÚNICAMENTE la línea central (eje) del trazo.
            2. PRIMITIVAS GEOMÉTRICAS:
               - Detecta CÍRCULOS perfectos para los agujeros. No generes polígonos irregulares para cosas que claramente son orificios redondos.
               - Detecta RECTÁNGULOS y RANURAS (slots) con bordes rectos y esquinas definidas.
            3. IGNORES RUIDO: Ignora sombras, bordes de papel, manchas o líneas de construcción guía. Solo importa la pieza final.
            4. SIMETRÍA: Si la pieza parece simétrica, fuerza la simetría en las coordenadas generadas.

            Output Format (JSON Únicamente):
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
