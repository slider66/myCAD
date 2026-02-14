import { useState } from 'react';
import axios from 'axios';
import type { VisionState, APIProcessResponse, Contour } from './types';

const API_URL = 'http://localhost:8000/api/v1';

export const useVision = () => {
    const [state, setState] = useState<VisionState>({
        originalImage: null,
        processed: false,
        contours: [],
        imageWidth: 0,
        imageHeight: 0,
        calibrationPoints: [null, null],
        calibrationDistance: null,
        scaleFactor: null,
        method: null,
        mode: 'technical',
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const setMode = (mode: 'technical' | 'artistic') => {
        setState(prev => ({ ...prev, mode }));
    };

    const uploadImage = async (file: File) => {
        setLoading(true);
        setError(null);
        
        try {
            // Local Preview
            const objectUrl = URL.createObjectURL(file);
            setState(prev => ({
                ...prev,
                originalImage: objectUrl,
                processed: false,
                contours: [],
                calibrationPoints: [null, null],
                scaleFactor: null,
                method: null
            }));

            // API Upload
            const formData = new FormData();
            formData.append('file', file);
            formData.append('mode', state.mode); // Send current mode

            const response = await axios.post<APIProcessResponse>(`${API_URL}/process`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            setState(prev => ({
                ...prev,
                processed: true,
                contours: response.data.contours,
                imageWidth: response.data.width,
                imageHeight: response.data.height,
                method: response.data.method,
                calibrationPoints: [null, null], // reset calibration
                scaleFactor: null
            }));

        } catch (err) {
            console.error(err);
            setError('Failed to process image. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const setCalibrationPoint = (point: {x: number, y: number}, index: 0 | 1) => {
        setState(prev => {
            const newPoints = [...prev.calibrationPoints] as [typeof point | null, typeof point | null];
            newPoints[index] = point;
            return { ...prev, calibrationPoints: newPoints };
        });
    };

    const confirmCalibration = (realDistanceMm: number) => {
        const [p1, p2] = state.calibrationPoints;
        if (!p1 || !p2) return;

        // Calculate distance in normalized units (0-1)
        // But wait, aspect ratio matters. Distance in pixels is safer.
        // d = sqrt( (x2-x1)^2 * w^2 + (y2-y1)^2 * h^2 )
        
        const dx = (p2.x - p1.x) * state.imageWidth;
        const dy = (p2.y - p1.y) * state.imageHeight;
        const pixelDistance = Math.sqrt(dx*dx + dy*dy);

        // Scale Factor = Real / Pixel
        // But we want to export DXF in Real Units.
        // So we need to know: 1 normalized unit X = ? mm
        // Actually simplest is: Scale Factor = (mm / pixel)
        
        const mmPerPixel = realDistanceMm / pixelDistance;

        setState(prev => ({
            ...prev,
            calibrationDistance: realDistanceMm,
            scaleFactor: mmPerPixel
        }));
    };

    const exportDXF = async () => {
        if (!state.scaleFactor) return;

        try {
            const response = await axios.post(`${API_URL}/export`, {
                contours: state.contours,
                real_width: state.imageWidth * state.scaleFactor,
                real_height: state.imageHeight * state.scaleFactor,
                filename: "cut-path.dxf"
            }, {
                responseType: 'blob'
            });

            // Trigger Download
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'cut-path.dxf');
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (err) {
            console.error(err);
            setError("Failed to generate DXF");
        }
    };

    return {
        state,
        loading,
        error,
        uploadImage,
        setCalibrationPoint,
        confirmCalibration,
        exportDXF,
        setMode
    };
};
