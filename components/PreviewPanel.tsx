import React, { useRef } from 'react';
import BackIcon from './icons/BackIcon';
import DownloadIcon from './icons/DownloadIcon';
import RefreshIcon from './icons/RefreshIcon';

interface PreviewPanelProps {
    htmlContent: string;
    refreshKey: number;
    onRefresh: () => void;
}

const PreviewPanel: React.FC<PreviewPanelProps> = ({ htmlContent, refreshKey, onRefresh }) => {
    const iframeRef = useRef<HTMLIFrameElement>(null);

    const handleBack = () => {
        if (iframeRef.current?.contentWindow) {
            iframeRef.current.contentWindow.history.back();
        }
    };

    const handleDownload = () => {
        const blob = new Blob([htmlContent], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'nexus-scene.html';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    return (
        <div className="w-1/2 h-full relative bg-black">
            <iframe
                key={`${refreshKey}-${htmlContent}`}
                ref={iframeRef}
                srcDoc={htmlContent}
                title="Live HTML Preview"
                className="w-full h-full border-none"
                sandbox="allow-scripts allow-same-origin"
            />
            <div className="absolute top-4 right-4 flex space-x-2">
                 <button
                    onClick={onRefresh}
                    className="flex items-center bg-gray-800 bg-opacity-70 hover:bg-opacity-100 text-white font-semibold py-2 px-4 rounded-lg transition duration-200"
                    title="Refresh"
                >
                    <RefreshIcon className="h-5 w-5" />
                </button>
                <button
                    onClick={handleBack}
                    className="flex items-center bg-gray-800 bg-opacity-70 hover:bg-opacity-100 text-white font-semibold py-2 px-4 rounded-lg transition duration-200"
                    title="Back"
                >
                    <BackIcon className="h-5 w-5" />
                </button>
                <button
                    onClick={handleDownload}
                    className="flex items-center bg-gray-800 bg-opacity-70 hover:bg-opacity-100 text-white font-semibold py-2 px-4 rounded-lg transition duration-200"
                    title="Download HTML"
                >
                    <DownloadIcon className="h-5 w-5" />
                </button>
            </div>
        </div>
    );
};

export default PreviewPanel;