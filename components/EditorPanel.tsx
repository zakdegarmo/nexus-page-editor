import React, { useState, useEffect, useRef } from 'react';
import { Version, HighlightRule } from '../types';

interface EditorPanelProps {
    htmlContent: string;
    onUpdatePreview: (newHtml: string) => void;
    onSaveVersion: (newHtml: string) => void;
    onLoadVersion: (versionId: string) => void;
    versions: Version[];
    activeVersionId: string | null;
}

const HIGHLIGHT_RULES_STORAGE_KEY = 'nexus-custom-highlights';

// Helper function to save the cursor's character offset within a contentEditable element
function saveCursorPosition(containerEl: Node): number {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return 0;

    const range = selection.getRangeAt(0);
    const { startContainer, startOffset } = range;
    
    if (!containerEl.firstChild) return 0;

    let charCount = 0;
    const treeWalker = document.createTreeWalker(containerEl, NodeFilter.SHOW_TEXT);
    
    while(treeWalker.nextNode()) {
        const currentNode = treeWalker.currentNode;
        if (currentNode === startContainer) {
            return charCount + startOffset;
        }
        charCount += currentNode.textContent?.length || 0;
    }

    return 0;
}

// Helper function to restore the cursor's position in a contentEditable element using a character offset
function restoreCursorPosition(containerEl: Node, charIndex: number) {
    if (charIndex < 0) return;

    const treeWalker = document.createTreeWalker(containerEl, NodeFilter.SHOW_TEXT);
    let accumulatedLength = 0;

    while (treeWalker.nextNode()) {
        const currentNode = treeWalker.currentNode;
        const nodeLength = currentNode.textContent?.length || 0;
        if (accumulatedLength + nodeLength >= charIndex) {
            const range = document.createRange();
            const selection = window.getSelection();
            range.setStart(currentNode, charIndex - accumulatedLength);
            range.collapse(true);
            
            if (selection) {
                selection.removeAllRanges();
                selection.addRange(range);
            }
            return;
        }
        accumulatedLength += nodeLength;
    }

    // If charIndex is out of bounds (e.g., at the very end), place cursor at the end
    const range = document.createRange();
    const selection = window.getSelection();
    range.selectNodeContents(containerEl);
    range.collapse(false);
    if(selection) {
        selection.removeAllRanges();
        selection.addRange(range);
    }
}


const EditorPanel: React.FC<EditorPanelProps> = ({ 
    htmlContent, 
    onUpdatePreview, 
    onSaveVersion, 
    onLoadVersion,
    versions,
    activeVersionId
}) => {
    const [editedHtml, setEditedHtml] = useState(htmlContent);
    const [showHighlightsPanel, setShowHighlightsPanel] = useState(false);
    const [highlightRules, setHighlightRules] = useState<HighlightRule[]>([]);
    const [newRuleText, setNewRuleText] = useState('');
    const [newRuleColor, setNewRuleColor] = useState('#86efac'); // Default: light green

    const editorRef = useRef<HTMLDivElement>(null);
    const [cursorPos, setCursorPos] = useState<number | null>(null);

    useEffect(() => {
        setEditedHtml(htmlContent);
    }, [htmlContent]);

    useEffect(() => {
        try {
            const storedRules = localStorage.getItem(HIGHLIGHT_RULES_STORAGE_KEY);
            if (storedRules) {
                setHighlightRules(JSON.parse(storedRules));
            }
        } catch (error) {
            console.error("Failed to parse highlight rules from localStorage", error);
        }
    }, []);

    useEffect(() => {
        localStorage.setItem(HIGHLIGHT_RULES_STORAGE_KEY, JSON.stringify(highlightRules));
    }, [highlightRules]);
    
    useEffect(() => {
        if (cursorPos !== null && editorRef.current) {
            restoreCursorPosition(editorRef.current, cursorPos);
            setCursorPos(null); // Reset after restoring to prevent re-running
        }
    }, [cursorPos, editedHtml]); // Run when cursorPos is set or html is updated

    const handleUpdate = () => {
        onUpdatePreview(editedHtml);
    };

    const handleSave = () => {
        onSaveVersion(editedHtml);
    };

    const handleAddRule = () => {
        if (!newRuleText.trim()) return;
        const newRule: HighlightRule = {
            id: Date.now().toString(),
            text: newRuleText.trim(),
            color: newRuleColor
        };
        setHighlightRules(prev => [...prev, newRule]);
        setNewRuleText('');
    };

    const handleRemoveRule = (id: string) => {
        setHighlightRules(prev => prev.filter(rule => rule.id !== id));
    };
    
    const getHighlightedMarkup = (text: string): string => {
        const escapeHtml = (unsafe: string) => 
            unsafe
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")
                .replace(/"/g, "&quot;")
                .replace(/'/g, "&#039;");

        const activeRules = highlightRules.filter(rule => rule.text.trim().length > 0);
        
        if (activeRules.length === 0) {
            return escapeHtml(text);
        }

        const sortedRules = [...activeRules].sort((a, b) => b.text.length - a.text.length);

        const regexParts = sortedRules.map(rule => {
            // Escape special regex characters from the rule text
            return rule.text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        });
        
        // A regex that matches any of the rule texts. The capturing group is crucial for the .split() method.
        const combinedRegex = new RegExp(`(${regexParts.join('|')})`, 'g');
        
        const parts = text.split(combinedRegex);
        
        return parts.map((part) => {
            if (!part) return '';
            
            // Find if the current part is one of our rules
            const rule = sortedRules.find(r => r.text === part);
            if (rule) {
                // If it is a rule, wrap it in a styled span
                return `<span style="color: ${rule.color};">${escapeHtml(part)}</span>`;
            }
            
            // Otherwise, just return the escaped text
            return escapeHtml(part);
        }).join('');
    };

    const handleInput = (e: React.FormEvent<HTMLDivElement>) => {
        if (editorRef.current) {
            const position = saveCursorPosition(editorRef.current);
            const text = e.currentTarget.textContent || '';
            
            if (text !== editedHtml) {
                 setEditedHtml(text);
                 setCursorPos(position);
            }
        }
    };

    const sortedVersions = [...versions].sort((a, b) => b.createdAt - a.createdAt);

    return (
        <div className="w-1/2 h-full bg-gray-800 p-6 flex flex-col border-r border-gray-700 shadow-lg">
            <div className="flex justify-between items-center mb-4 flex-wrap gap-4">
                <h1 className="text-2xl font-bold text-cyan-400">Live Editor</h1>
                 <div className="flex items-center space-x-2">
                    <label htmlFor="version-select" className="text-sm font-medium text-gray-300">Version:</label>
                    <select
                        id="version-select"
                        value={activeVersionId || ''}
                        onChange={(e) => onLoadVersion(e.target.value)}
                        className="bg-gray-700 text-white border border-gray-600 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition"
                    >
                        {sortedVersions.map(version => (
                            <option key={version.id} value={version.id}>
                                {version.name}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="flex space-x-2">
                     <button
                        onClick={() => setShowHighlightsPanel(!showHighlightsPanel)}
                        className="bg-gray-600 hover:bg-gray-500 text-white font-semibold py-2 px-4 rounded-lg transition duration-200"
                    >
                        Customize Highlights
                    </button>
                    <button
                        onClick={handleUpdate}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-2 px-4 rounded-lg transition duration-200"
                    >
                        Update Preview
                    </button>
                    <button
                        onClick={handleSave}
                        className="bg-cyan-600 hover:bg-cyan-500 text-white font-semibold py-2 px-4 rounded-lg transition duration-200"
                    >
                        Save Version
                    </button>
                </div>
            </div>

            {showHighlightsPanel && (
                <div className="bg-gray-700 p-4 my-4 rounded-lg border border-gray-600">
                    <h3 className="text-lg font-semibold mb-3 text-white">Custom Highlight Rules</h3>
                    <div className="space-y-2 mb-4 max-h-32 overflow-y-auto pr-2">
                        {highlightRules.map(rule => (
                            <div key={rule.id} className="flex items-center justify-between bg-gray-800 p-2 rounded">
                                <div className="flex items-center gap-3">
                                    <span style={{ backgroundColor: rule.color }} className="w-5 h-5 rounded-full border-2 border-gray-500 shrink-0"></span>
                                    <span className="font-mono text-sm text-gray-200 truncate" title={rule.text}>{rule.text}</span>
                                </div>
                                <button onClick={() => handleRemoveRule(rule.id)} className="text-gray-400 hover:text-red-400 font-bold text-lg px-2">&times;</button>
                            </div>
                        ))}
                        {highlightRules.length === 0 && <p className="text-gray-400 text-sm">No rules defined yet.</p>}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                        <input 
                            type="text" 
                            value={newRuleText} 
                            onChange={e => setNewRuleText(e.target.value)} 
                            placeholder="Text to highlight"
                            className="flex-grow bg-gray-800 text-white rounded-md px-3 py-2 text-sm border border-gray-600 focus:ring-2 focus:ring-cyan-500"
                        />
                        <input 
                            type="color" 
                            value={newRuleColor} 
                            onChange={e => setNewRuleColor(e.target.value)} 
                            className="bg-gray-800 rounded-md h-10 w-12 cursor-pointer border border-gray-600"
                            title="Select highlight color"
                        />
                        <button onClick={handleAddRule} className="bg-green-600 hover:bg-green-500 text-white font-semibold py-2 px-4 rounded-lg transition duration-200">Add Rule</button>
                    </div>
                </div>
            )}
            
            <div
                ref={editorRef}
                className="flex-grow w-full bg-gray-900 text-white p-4 rounded-md border border-gray-700 outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 whitespace-pre-wrap break-words font-mono text-sm leading-relaxed overflow-auto"
                contentEditable={true}
                onInput={handleInput}
                spellCheck="false"
                dangerouslySetInnerHTML={{ __html: getHighlightedMarkup(editedHtml) }}
                aria-label="HTML Code Editor"
            />
        </div>
    );
};

export default EditorPanel;