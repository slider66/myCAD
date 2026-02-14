import ezdxf
from io import BytesIO
from typing import List, Dict

class DXFExporter:
    """
    Handles generation of DXF files from vector data.
    """

    def create_dxf(self, contours: List[List[Dict[str, float]]], scale_factor: float, img_height: int) -> BytesIO:
        """
        Generates a DXF file from normalized contours.

        Args:
            contours: List of contours, where each contour is a list of normalized points {'x': 0.5, 'y': 0.5}
            scale_factor: Conversion factor (Real World Units / Normalized Unit). 
                          Actually, usually we have Scale = Real / Pixel.
                          Let's assume the frontend passes 'real_width' or a specific 'scale'.
                          
                          Equation: 
                          Pixel_X = Norm_X * Img_Width
                          Real_X = Pixel_X * (Real_Width / Img_Width)
                          
                          Simplification:
                          If we pass the 'Real Width' of the image (calculated from calibration),
                          Real_X = Norm_X * Real_Width
            
            img_height: dimensions are needed to preserve aspect ratio if we only have one scale dimension,
                        but better to rely on homogenous normalized coords -> calibrated units.
                        
            Let's change args: We need the Real Width and Real Height of the canvas/image to un-normalize.

        """
        # Create a new DXF document
        doc = ezdxf.new()
        msp = doc.modelspace()

        # DXF uses Cartesian coordinates (Y up). Images use Screen coordinates (Y down).
        # We need to flip Y. 
        # But wait, CAD usually works in arbitrary units. Let's assume mm or cm.
        
        # To keep it simple: The frontend sends us the contours already SCALED or 
        # we do the scaling here. 
        # Let's assume input is normalized (0-1).
        # And we get a 'canvas_real_width' and 'canvas_real_height'.
        
        # For now, let's assume the scale_factor passed IS the 'canvas_real_width'
        # And we derive height from aspect ratio if needed, or point has x,y
        
        # Actually simplest:
        # P_real_x = P_norm_x * real_width
        # P_real_y = (1.0 - P_norm_y) * real_height  <-- Flip Y for CAD
        
        # Re-evaluating signature:
        # allow user to pass 'real_width' and 'real_height'
        pass

    def generate(self, contours: List[List[Dict[str, float]]], real_width: float, real_height: float) -> BytesIO:
        doc = ezdxf.new()
        msp = doc.modelspace()

        for contour in contours:
            points = []
            for p in contour:
                # Transform coordinates
                # 1. Denormalize
                # 2. Geometry Flip (Screen Y is down, CAD Y is up)
                rx = p['x'] * real_width
                ry = (1.0 - p['y']) * real_height 
                points.append((rx, ry))
            
            # Close the loop
            if points:
                points.append(points[0])
                
            msp.add_lwpolyline(points)

        buffer = BytesIO()
        doc.write(buffer)
        buffer.seek(0)
        return buffer

dxf_exporter = DXFExporter()
