import React, { useState, useEffect } from 'react';
import EditorPanel from './components/EditorPanel';
import PreviewPanel from './components/PreviewPanel';
import { INITIAL_HTML } from './constants';
import { Version } from './types';

const VERSIONS_STORAGE_KEY = 'nexus-html-versions';
const ACTIVE_VERSION_ID_STORAGE_KEY = 'nexus-active-version-id';

const App: React.FC = () => {
    const [versions, setVersions] = useState<Version[]>([]);
    const [activeVersionId, setActiveVersionId] = useState<string | null>(null);
    const [htmlContent, setHtmlContent] = useState<string>(INITIAL_HTML);
    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        // Load versions from localStorage on initial mount
        const storedVersionsRaw = localStorage.getItem(VERSIONS_STORAGE_KEY);
        const storedVersions: Version[] = storedVersionsRaw ? JSON.parse(storedVersionsRaw) : [];

        if (storedVersions.length > 0) {
            setVersions(storedVersions);
            const storedActiveId = localStorage.getItem(ACTIVE_VERSION_ID_STORAGE_KEY);
            const versionToLoad = storedVersions.find(v => v.id === storedActiveId) || storedVersions[storedVersions.length - 1];
            
            setActiveVersionId(versionToLoad.id);
            setHtmlContent(versionToLoad.content);
        } else {
            // First time use: create an initial version
            const initialVersion: Version = {
                id: `${Date.now()}`,
                name: 'Initial Version',
                content: INITIAL_HTML,
                createdAt: Date.now()
            };
            setVersions([initialVersion]);
            setActiveVersionId(initialVersion.id);
            setHtmlContent(initialVersion.content);
            localStorage.setItem(VERSIONS_STORAGE_KEY, JSON.stringify([initialVersion]));
            localStorage.setItem(ACTIVE_VERSION_ID_STORAGE_KEY, initialVersion.id);
        }
    }, []);

    const handleUpdatePreview = (newHtml: string) => {
        setHtmlContent(newHtml);
        setRefreshKey(prevKey => prevKey + 1);
    };
    
    const handleSaveVersion = (currentHtml: string) => {
        const newVersionName = `Version ${versions.length + 1} - ${new Date().toLocaleString()}`;
        const newVersion: Version = { 
            id: `${Date.now()}`, 
            name: newVersionName, 
            content: currentHtml, 
            createdAt: Date.now() 
        };

        const updatedVersions = [...versions, newVersion];
        setVersions(updatedVersions);
        setActiveVersionId(newVersion.id);
        setHtmlContent(currentHtml); // Ensure preview is in sync

        localStorage.setItem(VERSIONS_STORAGE_KEY, JSON.stringify(updatedVersions));
        localStorage.setItem(ACTIVE_VERSION_ID_STORAGE_KEY, newVersion.id);
        setRefreshKey(prevKey => prevKey + 1); // Refresh preview with saved content
    };

    const handleLoadVersion = (versionId: string) => {
        const versionToLoad = versions.find(v => v.id === versionId);
        if (versionToLoad) {
            setActiveVersionId(versionToLoad.id);
            setHtmlContent(versionToLoad.content);
            localStorage.setItem(ACTIVE_VERSION_ID_STORAGE_KEY, versionToLoad.id);
            setRefreshKey(prevKey => prevKey + 1);
        }
    };

    const handleRefresh = () => {
        setRefreshKey(prevKey => prevKey + 1);
    };

    return (
        <div className="flex h-screen w-screen text-white bg-gray-900 font-sans">
            <EditorPanel 
                htmlContent={htmlContent}
                onUpdatePreview={handleUpdatePreview}
                onSaveVersion={handleSaveVersion}
                onLoadVersion={handleLoadVersion}
                versions={versions}
                activeVersionId={activeVersionId}
            />
            <PreviewPanel
                htmlContent={htmlContent}
                refreshKey={refreshKey}
                onRefresh={handleRefresh}
            />
        </div>
    );
};

export default App;