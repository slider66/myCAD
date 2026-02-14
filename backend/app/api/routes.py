from fastapi import APIRouter, UploadFile, File, HTTPException, Body
from app.core.vision import vision_engine
from app.core.exporter import dxf_exporter
from app.core.llm_vision import llm_engine
from pydantic import BaseModel
from typing import List, Dict

router = APIRouter()

class ProcessResponse(BaseModel):
    width: int
    height: int
    contours: List[List[Dict[str, float]]]
    method: str  # "gemini" or "opencv"

class ExportRequest(BaseModel):
    contours: List[List[Dict[str, float]]]
    real_width: float
    real_height: float
    filename: str = "output.dxf"

@router.post("/process", response_model=ProcessResponse)
async def process_image(
    file: UploadFile = File(...),
    mode: str = Body("technical") # default to technical
):
    """
    Upload an image, get back optimized vector contours (normalized 0-1).
    Tries to use Gemini 1.5 Pro first, falls back to OpenCV.
    """
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    try:
        content = await file.read()
        
        # 1. Try Gemini Vision (Expert Mode)
        if llm_engine.model:
            try:
                print(f"Analysing with Gemini 1.5 Pro (Mode: {mode})...")
                result = llm_engine.process_image(content, mode=mode)
                result["method"] = "gemini"
                return result
            except Exception as e:
                print(f"Gemini failed, falling back to OpenCV. Error: {e}")
        
        # 2. Fallback to Standard OpenCV
        print("Processing with OpenCV...")
        result = vision_engine.process_image(content)
        result["method"] = "opencv"
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/export")
async def export_dxf(request: ExportRequest):
    """
    Convert contours + calibration data into a downloadable DXF file.
    """
    try:
        dxf_buffer = dxf_exporter.generate(
            request.contours, 
            request.real_width, 
            request.real_height
        )
        
        return StreamingResponse(
            dxf_buffer, 
            media_type="application/dxf", 
            headers={"Content-Disposition": f"attachment; filename={request.filename}"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
