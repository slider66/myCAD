import React, { useState, useCallback } from 'react'
import Cropper from 'react-easy-crop'
import { Check, X, ZoomIn, ZoomOut, RotateCw } from 'lucide-react'
import getCroppedImg from './cropUtils'

interface ImageCropperProps {
    imageSrc: string;
    onCropComplete: (croppedBlob: Blob) => void;
    onCancel: () => void;
}

export const ImageCropper: React.FC<ImageCropperProps> = ({ imageSrc, onCropComplete, onCancel }) => {
    const [crop, setCrop] = useState({ x: 0, y: 0 })
    const [zoom, setZoom] = useState(1)
    const [rotation, setRotation] = useState(0)
    const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null)

    const onCropChange = (crop: { x: number; y: number }) => {
        setCrop(crop)
    }

    const onCropCompleteHandler = useCallback((croppedArea: any, croppedAreaPixels: any) => {
        setCroppedAreaPixels(croppedAreaPixels)
    }, [])

    const handleSave = async () => {
        try {
            const croppedImage = await getCroppedImg(
                imageSrc,
                croppedAreaPixels,
                rotation
            )
            if (croppedImage) {
                onCropComplete(croppedImage)
            }
        } catch (e) {
            console.error(e)
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
            <div className="bg-white rounded-2xl overflow-hidden shadow-2xl w-full max-w-4xl h-[80vh] flex flex-col">
                
                {/* Header */}
                <div className="flex justify-between items-center p-4 border-b">
                    <h3 className="text-lg font-bold text-gray-800">Crop Image (Select ROI)</h3>
                    <button onClick={onCancel} className="text-gray-500 hover:text-gray-700">
                        <X size={24} />
                    </button>
                </div>

                {/* Cropper Area */}
                <div className="relative flex-1 bg-gray-900">
                    <Cropper
                        image={imageSrc}
                        crop={crop}
                        zoom={zoom}
                        rotation={rotation}
                        aspect={undefined} // Free aspect ratio
                        onCropChange={setCrop}
                        onCropComplete={onCropCompleteHandler}
                        onZoomChange={setZoom}
                        objectFit="contain"
                    />
                </div>

                {/* Controls */}
                <div className="p-4 bg-gray-50 border-t flex items-center gap-4 flex-wrap">
                    
                    <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                        <ZoomOut size={16} className="text-gray-500"/>
                        <input
                            type="range"
                            value={zoom}
                            min={1}
                            max={3}
                            step={0.1}
                            aria-labelledby="Zoom"
                            onChange={(e) => setZoom(Number(e.target.value))}
                            className="w-full h-2 bg-gray-300 rounded-lg appearance-none cursor-pointer"
                        />
                        <ZoomIn size={16} className="text-gray-500"/>
                    </div>

                    <button 
                        onClick={() => setRotation(r => (r + 90) % 360)}
                        className="p-2 hover:bg-gray-200 rounded-lg text-gray-600"
                        title="Rotate"
                    >
                         <RotateCw size={20} />
                    </button>

                    <div className="flex gap-2 ml-auto">
                        <button 
                            onClick={onCancel}
                            className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg font-medium"
                        >
                            Cancel
                        </button>
                        <button 
                            onClick={handleSave}
                            className="px-6 py-2 bg-indigo-600 text-white rounded-lg font-bold hover:bg-indigo-700 flex items-center gap-2 shadow-md transition-all active:scale-95"
                        >
                            <Check size={18} />
                            Process Selection
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}
