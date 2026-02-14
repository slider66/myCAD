import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useVision } from './useVision';
import { Ruler, Download, Upload, Check, AlertCircle, ZoomIn, ZoomOut, Sparkles, Camera, Crop } from 'lucide-react';
import clsx from 'clsx';
import type { Point } from './types';
import { ImageCropper } from './ImageCropper';

export const VisionCanvas = () => {
    const { state, loading, error, uploadImage, setCalibrationPoint, confirmCalibration, exportDXF, setMode } = useVision();
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    
    // UI State
    const [calibrationStep, setCalibrationStep] = useState<0 | 1 | 2>(0); 
    const [realDistanceInput, setRealDistanceInput] = useState<string>("100");
    const [viewMode, setViewMode] = useState<'split' | 'overlay'>('overlay');
    const [zoom, setZoom] = useState(1);
    const [pan, setPan] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [lastMousePos, setLastMousePos] = useState({ x: 0, y: 0 });

    // Crop State
    const [croppingImage, setCroppingImage] = useState<string | null>(null);

    // --- Drag & Drop Handlers ---
    const handleFileSelect = useCallback((file: File) => {
        // Instead of uploading directly, we open the cropper
        const objectUrl = URL.createObjectURL(file);
        setCroppingImage(objectUrl);
    }, []);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFileSelect(e.dataTransfer.files[0]);
        }
    }, [handleFileSelect]);

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
    };

    const handleCropComplete = async (croppedBlob: Blob) => {
        // Convert Blob to File to reuse existing upload logic
        const file = new File([croppedBlob], "cropped-image.jpg", { type: "image/jpeg" });
        await uploadImage(file);
        setCroppingImage(null); // Close cropper
        setCalibrationStep(0); // Reset calibration
    };

    // --- Canvas Drawing Logic ---
    const drawPoint = useCallback((ctx: CanvasRenderingContext2D, p: Point, color: string, label: string) => {
        const x = p.x * state.imageWidth;
        const y = p.y * state.imageHeight;
        
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, 15, 0, Math.PI * 2); 
        ctx.fill();
        
        ctx.fillStyle = 'white';
        ctx.font = 'bold 30px Arial';
        ctx.fillText(label, x + 20, y + 20);
    }, [state.imageWidth, state.imageHeight]);

    const draw = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas || !state.originalImage) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const img = new Image();
        img.src = state.originalImage;
        
        if (!img.complete) {
            img.onload = draw;
            return;
        }

        canvas.width = state.imageWidth;
        canvas.height = state.imageHeight;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (viewMode === 'overlay') {
             ctx.drawImage(img, 0, 0);
             ctx.fillStyle = 'rgba(0,0,0,0.3)';
             ctx.fillRect(0,0, canvas.width, canvas.height);
        } else {
             ctx.fillStyle = '#1a1a1a';
             ctx.fillRect(0,0, canvas.width, canvas.height);
        }

        if (state.contours.length > 0) {
            ctx.strokeStyle = '#00ff00';
            ctx.lineWidth = 2; 

            state.contours.forEach(contour => {
                ctx.beginPath();
                contour.forEach((p, i) => {
                   const x = p.x * state.imageWidth;
                   const y = p.y * state.imageHeight;
                   if (i === 0) ctx.moveTo(x, y);
                   else ctx.lineTo(x, y);
                });
                ctx.closePath();
                ctx.stroke();
            });
        }

        const [p1, p2] = state.calibrationPoints;

        if (p1) drawPoint(ctx, p1, 'red', 'A');
        if (p2) drawPoint(ctx, p2, 'blue', 'B');

        if (p1 && p2) {
            ctx.beginPath();
            ctx.moveTo(p1.x * state.imageWidth, p1.y * state.imageHeight);
            ctx.lineTo(p2.x * state.imageWidth, p2.y * state.imageHeight);
            ctx.strokeStyle = 'yellow';
            ctx.lineWidth = 2;
            ctx.setLineDash([10, 10]);
            ctx.stroke();
            ctx.setLineDash([]);
            
            const midX = (p1.x + p2.x) * state.imageWidth / 2;
            const midY = (p1.y + p2.y) * state.imageHeight / 2;
            ctx.fillStyle = 'yellow';
            ctx.font = 'bold 40px sans-serif';
            ctx.fillText(state.calibrationDistance ? `${state.calibrationDistance}mm` : '?', midX + 10, midY);
        }

    }, [state, viewMode, drawPoint]);

    useEffect(() => {
        draw();
    }, [draw]);

    // --- Interaction Handlers ---

    const handleWheel = (e: React.WheelEvent) => {
        if (e.ctrlKey) {
            const delta = e.deltaY > 0 ? 0.9 : 1.1;
            setZoom(z => Math.max(0.1, Math.min(10, z * delta)));
        }
    };

    const handleMouseDown = (e: React.MouseEvent) => {
        if (calibrationStep !== 0) {
            handleCalibrationClick(e);
        } else {
            setIsDragging(true);
            setLastMousePos({ x: e.clientX, y: e.clientY });
        }
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (isDragging) {
            const dx = e.clientX - lastMousePos.x;
            const dy = e.clientY - lastMousePos.y;
            setPan(p => ({ x: p.x + dx, y: p.y + dy }));
            setLastMousePos({ x: e.clientX, y: e.clientY });
        }
    };

    const handleMouseUp = () => {
        setIsDragging(false);
    };

    const handleCalibrationClick = (e: React.MouseEvent) => {
        if (!canvasRef.current || !state.originalImage) return;
        
        const rect = canvasRef.current.getBoundingClientRect();
        
        const clickX = e.clientX - rect.left;
        const clickY = e.clientY - rect.top;

        const scaleX = state.imageWidth / rect.width; 
        const scaleY = state.imageHeight / rect.height;

        const imgX = clickX * scaleX;
        const imgY = clickY * scaleY;

        const normX = imgX / state.imageWidth;
        const normY = imgY / state.imageHeight;

        const point = { x: normX, y: normY };

        if (calibrationStep === 1) {
            setCalibrationPoint(point, 0);
            setCalibrationStep(2);
        } else if (calibrationStep === 2) {
            setCalibrationPoint(point, 1);
            setCalibrationStep(0);
        }
    };

    return (
        <div className="flex flex-col h-[calc(100vh-100px)] w-full max-w-7xl mx-auto p-4 gap-4">
            
            {/* Cropper Modal */}
            {croppingImage && (
                <ImageCropper 
                    imageSrc={croppingImage}
                    onCropComplete={handleCropComplete}
                    onCancel={() => setCroppingImage(null)}
                />
            )}
            
            {/* Toolbar */}
             <div className="flex flex-wrap gap-4 bg-white shadow-sm border border-gray-200 p-3 rounded-xl w-full justify-between items-center z-10">
                <div className="flex items-center gap-2">
                    <label className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg cursor-pointer flex items-center gap-2 transition-all shadow-sm active:scale-95">
                        <Upload size={18} />
                        <span className="font-medium">Upload Image</span>
                        <input type="file" className="hidden" accept="image/*" onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])} />
                    </label>
                    <div className="h-6 w-px bg-gray-300 mx-2" />
                    
                    {/* Mode Selector */}
                    <div className="flex bg-gray-100 p-1 rounded-lg border border-gray-200">
                        <button
                            onClick={() => setMode('technical')}
                            className={clsx(
                                "px-3 py-1.5 rounded-md text-sm font-medium transition-all flex items-center gap-2",
                                state.mode === 'technical' ? "bg-white text-indigo-600 shadow-sm" : "text-gray-500 hover:text-gray-700"
                            )}
                            title="Precise contours, geometric primitives, symmetries"
                        >
                            <Ruler size={14} /> Technical
                        </button>
                        <button
                            onClick={() => setMode('artistic')}
                            className={clsx(
                                "px-3 py-1.5 rounded-md text-sm font-medium transition-all flex items-center gap-2",
                                state.mode === 'artistic' ? "bg-white text-pink-600 shadow-sm" : "text-gray-500 hover:text-gray-700"
                            )}
                            title="Fluid curves, freeform tracing"
                        >
                            <Sparkles size={14} /> Artistic
                        </button>
                    </div>

                    <div className="h-6 w-px bg-gray-300 mx-2" />

                    <button 
                         onClick={() => setViewMode(m => m === 'overlay' ? 'split' : 'overlay')}
                         className="p-2 hover:bg-gray-100 rounded-lg text-gray-600"
                         title="Toggle View Mode"
                    >
                        {viewMode === 'overlay' ? 'Show Split View' : 'Show Overlay'}
                    </button>
                     <button onClick={() => setZoom(z => z * 1.2)} className="p-2 hover:bg-gray-100 rounded-lg"><ZoomIn size={18}/></button>
                     <button onClick={() => setZoom(z => z / 1.2)} className="p-2 hover:bg-gray-100 rounded-lg"><ZoomOut size={18}/></button>
                     <button onClick={() => {setZoom(1); setPan({x:0,y:0})}} className="p-2 hover:bg-gray-100 rounded-lg text-xs">Reset</button>

                     {loading && <span className="text-indigo-600 animate-pulse text-sm font-medium ml-2">Processing...</span>}
                </div>

                <div className="flex items-center gap-3">
                    {state.method === 'gemini' && (
                        <div className="flex items-center gap-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white px-3 py-1.5 rounded-full text-xs font-bold shadow-sm animate-in fade-in zoom-in">
                            <Sparkles size={12} />
                            GEMINI AI
                        </div>
                    )}
                    {state.method === 'opencv' && (
                        <div className="flex items-center gap-2 bg-gray-700 text-white px-3 py-1.5 rounded-full text-xs font-medium shadow-sm animate-in fade-in zoom-in">
                            <Camera size={12} />
                            OPENCV
                        </div>
                    )}
                    
                    <div className="flex items-center gap-3 bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-200">
                        <button 
                            onClick={() => setCalibrationStep(1)}
                            disabled={!state.processed}
                            className={clsx(
                                "px-3 py-1.5 rounded-md flex items-center gap-2 text-sm font-medium transition-colors",
                                calibrationStep > 0 ? "bg-amber-100 text-amber-800 ring-2 ring-amber-300" : "text-gray-700 hover:bg-gray-200",
                                !state.processed && "opacity-50 cursor-not-allowed"
                            )}
                        >
                            <Ruler size={16} />
                            {calibrationStep === 0 ? "Calibrate" : "Click Points..."}
                        </button>

                        <div className="flex items-center">
                             <input 
                                type="number" 
                                value={realDistanceInput}
                                onChange={(e) => setRealDistanceInput(e.target.value)}
                                className="border border-gray-300 rounded-l-md px-2 py-1.5 w-20 text-right text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                placeholder="100"
                                disabled={!state.calibrationPoints[1]}
                            />
                            <span className="bg-gray-200 border-y border-r border-gray-300 px-2 py-1.5 text-sm text-gray-600">mm</span>
                            <button
                                onClick={() => { const d = parseFloat(realDistanceInput); if(d>0) confirmCalibration(d); }}
                                disabled={!state.calibrationPoints[1]}
                                className="bg-green-600 text-white px-3 py-1.5 rounded-r-md hover:bg-green-700 disabled:opacity-50 ml-2"
                            >
                                <Check size={16} />
                            </button>
                        </div>
                    </div>
                </div>

                <button 
                    onClick={() => exportDXF()}
                    disabled={!state.scaleFactor}
                    className="bg-gray-900 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-gray-800 disabled:opacity-50 shadow-sm"
                >
                    <Download size={18} />
                    Export DXF
                </button>
            </div>

            {/* Error Toast */}
            {error && (
                <div className="absolute top-20 left-1/2 -translate-x-1/2 bg-red-100 text-red-700 px-4 py-2 rounded-full shadow-lg flex items-center gap-2 z-50 border border-red-200 animate-in fade-in slide-in-from-top-4">
                    <AlertCircle size={18} />
                    {error}
                </div>
            )}

            {/* Main Workspace */}
            <div 
                ref={containerRef}
                className="flex-1 bg-gray-100 rounded-2xl overflow-hidden border border-gray-300 relative group"
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onWheel={handleWheel}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                style={{ cursor: calibrationStep > 0 ? 'crosshair' : isDragging ? 'grabbing' : 'grab' }}
            >
                {!state.originalImage ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400 pointer-events-none">
                        <div className="bg-white p-6 rounded-full shadow-sm mb-4">
                            <Upload size={48} className="text-gray-300" />
                        </div>
                        <p className="text-lg font-medium text-gray-500">Drag & Drop an image here</p>
                        <p className="text-sm">or click "Upload Image" above</p>
                    </div>
                ) : (
                    <div 
                        className="origin-top-left transition-transform duration-75 ease-out will-change-transform"
                        style={{ 
                            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                        }}
                    >
                         <canvas 
                            ref={canvasRef}
                            className="shadow-2xl"
                        />
                    </div>
                )}
                
                {/* Overlay Info */}
                <div className="absolute bottom-4 left-4 bg-black/75 text-white text-xs px-3 py-1.5 rounded-full backdrop-blur-sm pointer-events-none">
                     Zoom: {(zoom * 100).toFixed(0)}%
                </div>
            </div>

        </div>
    );
};
