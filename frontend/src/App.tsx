import { VisionCanvas } from './features/vision/VisionCanvas';
import { Camera } from 'lucide-react';

function App() {
  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      <header className="bg-white border-b border-gray-200 py-4">
        <div className="container mx-auto px-6 flex items-center gap-3">
          <div className="bg-indigo-600 p-2 rounded-lg text-white">
            <Camera size={24} />
          </div>
          <h1 className="text-xl font-bold text-gray-900">
            MyCAD <span className="text-indigo-600">Vision</span>
          </h1>
        </div>
      </header>

      <main className="container mx-auto py-8">
        <VisionCanvas />
      </main>

      <footer className="text-center text-gray-400 py-8 text-sm">
        &copy; {new Date().getFullYear()} MyCAD Vision Engine. By A.Merle 2026.
      </footer>
    </div>
  );
}

export default App;


