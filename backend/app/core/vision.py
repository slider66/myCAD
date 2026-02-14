import cv2
import numpy as np
from typing import List, Tuple, Dict, Any

class VisionEngine:
    """
    Handles robust image processing to extract vectorizable contours from photos.
    """

    def process_image(self, image_bytes: bytes, epsilon_factor: float = 0.005) -> Dict[str, Any]:
        """
        Main pipeline: Decode -> Preprocess -> Detect Edges -> Find Contours -> Optimize.
        
        Args:
            image_bytes: Raw image data.
            epsilon_factor: Douglas-Peucker approximation accuracy (lower = more points/detail).
        
        Returns:
            Dict containing normalized contours and image dimensions.
        """
        # 1. Decode Image
        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        if img is None:
            raise ValueError("Could not decode image")

        height, width = img.shape[:2]

        # 2. Preprocessing
        # Convert to Grayscale
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        
        # Gaussian Blur to reduce noise and detail
        blurred = cv2.GaussianBlur(gray, (5, 5), 0)
        
        # Canny Edge Detection
        # Automatic parameter tuning based on median intensity
        v = np.median(blurred)
        sigma = 0.33
        lower = int(max(0, (1.0 - sigma) * v))
        upper = int(min(255, (1.0 + sigma) * v))
        edged = cv2.Canny(blurred, lower, upper)

        # 3. Find Contours
        # RETR_LIST gets all contours. RETR_EXTERNAL would only get the outer one.
        # We might want RETR_CCOMP for holes, but let's start with LIST or EXTERNAL based on use case.
        # For a part, usually we want the outer shape and internal holes. RETR_CCOMP is best.
        contours, hierarchy = cv2.findContours(edged, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)

        optimized_contours = []

        # 4. Filter and Optimize Contours
        for i, cnt in enumerate(contours):
            # Filter small noise
            if cv2.contourArea(cnt) < 100:  # Minimum area threshold
                continue

            # Douglas-Peucker Approximation
            epsilon = epsilon_factor * cv2.arcLength(cnt, True)
            approx = cv2.approxPolyDP(cnt, epsilon, True)
            
            # Normalize points to 0-1 range relative to image size for frontend rendering
            # Point format in OpenCV is [[[x, y]], ...]. We want [[x, y], ...]
            normalized_points = []
            for point in approx:
                x, y = point[0]
                normalized_points.append({
                    "x": float(x) / width,
                    "y": float(y) / height
                })

            optimized_contours.append(normalized_points)

        return {
            "width": width,
            "height": height,
            "contours": optimized_contours,
            # We might allow returning base64 edge image for debug later
        }

vision_engine = VisionEngine()
