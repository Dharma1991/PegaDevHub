// ==========================================
// 1. TOAST NOTIFICATION ENGINE
// ==========================================
function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icon = type === 'success' ? '<i class="fa-solid fa-circle-check"></i>' : '<i class="fa-solid fa-circle-exclamation"></i>';
    toast.innerHTML = `${icon} <span>${message}</span>`;
    
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'fadeOut 0.3s forwards';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ==========================================
// 2. JSON STUDIO CORE LOGIC & INTERACTIVE TREE
// ==========================================
let currentJsonData = null; // Holds structured data for copying
let currentOutputMode = 'tree'; // 'tree' or 'text'

function formatJson() {
    const rawInput = document.getElementById("jsonInput").value.trim();
    if (!rawInput) { showToast("Input workspace is empty.", "error"); return; }
    try {
        currentJsonData = JSON.parse(rawInput);
        renderInteractiveJson(currentJsonData);
        showToast("JSON formatted and tree generated.");
    } catch (err) { 
        showToast("Syntax Error: " + err.message, "error"); 
    }
}

function minifyJson() {
    const rawInput = document.getElementById("jsonInput").value.trim();
    if (!rawInput) { showToast("Input required to execute minification.", "error"); return; }
    try {
        const obj = JSON.parse(rawInput);
        setRawOutput(JSON.stringify(obj));
        showToast("Payload minified.");
    } catch (err) { showToast("Minification failed: Invalid JSON syntax.", "error"); }
}

function validateJson() {
    const buffer = document.getElementById("jsonInput").value.trim();
    if (!buffer) { showToast("Buffer is clear. Nothing to validate.", "error"); return; }
    try {
        JSON.parse(buffer);
        showToast("Valid JSON! Syntax structure perfectly aligned.");
    } catch (err) { 
        showToast("Validation Failed: " + err.message, "error"); 
    }
}

function clearJson() {
    document.getElementById("jsonInput").value = "";
    document.getElementById("jsonTreeViewer").innerHTML = '<div class="empty-state">Output payload will render here...</div>';
    document.getElementById("jsonOutputText").value = "";
    currentJsonData = null;
    showToast("Workspace cleared.");
}

// --- DOM Tree Builder for Collapsible JSON ---
function renderInteractiveJson(data) {
    currentOutputMode = 'tree';
    const viewer = document.getElementById("jsonTreeViewer");
    const textOutput = document.getElementById("jsonOutputText");
    
    viewer.style.display = "block";
    textOutput.style.display = "none";
    viewer.innerHTML = '';
    
    const rootBlock = buildJsonDomNode(data, true);
    viewer.appendChild(rootBlock);
}

// --- Updated Tab View Switching ---
function switchOutputView(mode) {
    currentOutputMode = mode;
    const treeViewer = document.getElementById("jsonTreeViewer");
    const textViewer = document.getElementById("jsonOutputText");
    const tabTree = document.getElementById("tabTree");
    const tabText = document.getElementById("tabText");

    if (mode === 'tree') {
        treeViewer.style.display = "block";
        textViewer.style.display = "none";
        tabTree.classList.add("active");
        tabText.classList.remove("active");
        if (currentJsonData) renderInteractiveJson(currentJsonData);
    } else {
        treeViewer.style.display = "none";
        textViewer.style.display = "block";
        tabText.classList.add("active");
        tabTree.classList.remove("active");
        if (currentJsonData) {
            textViewer.value = JSON.stringify(currentJsonData, null, 4);
        }
    }
}

// --- Updated DOM Tree Builder (Includes arrays/objects structure) ---
function buildJsonDomNode(data, isRoot = false) {
    if (data === null) return createHtmlSpan('null', 'null');
    if (typeof data === 'string') return createHtmlSpan(`"${data}"`, 'string');
    if (typeof data === 'number') return createHtmlSpan(data, 'number');
    if (typeof data === 'boolean') return createHtmlSpan(data, 'boolean');

    const isArray = Array.isArray(data);
    const wrapper = document.createElement('span');
    const bracketOpen = document.createElement('span');
    bracketOpen.className = 'json-bracket';
    bracketOpen.innerText = isArray ? '[' : '{';
    
    const bracketClose = document.createElement('span');
    bracketClose.className = 'json-bracket';
    bracketClose.innerText = isArray ? ']' : '}';

    const keys = Object.keys(data);

    if (keys.length === 0) {
        wrapper.appendChild(bracketOpen);
        wrapper.appendChild(bracketClose);
        return wrapper;
    }

    const caret = document.createElement('span');
    caret.className = 'json-caret';
    
    const childList = document.createElement('ul');
    childList.className = 'json-collapsible';
    
    caret.onclick = function(e) {
        e.stopPropagation();
        this.classList.toggle('collapsed');
        childList.classList.toggle('collapsed');
    };

    keys.forEach((key, index) => {
        const li = document.createElement('li');
        if (!isArray) {
            const keySpan = createHtmlSpan(`"${key}": `, 'key');
            li.appendChild(keySpan);
        }
        li.appendChild(buildJsonDomNode(data[key]));
        if (index < keys.length - 1) {
            li.appendChild(document.createTextNode(','));
        }
        childList.appendChild(li);
    });

    wrapper.appendChild(caret);
    wrapper.appendChild(bracketOpen);
    wrapper.appendChild(childList);
    wrapper.appendChild(bracketClose);
    return wrapper;
}

// --- Fullscreen Engine ---
function toggleFullscreen() {
    const panel = document.getElementById("outputPanel");
    const icon = panel.querySelector(".fa-expand") || panel.querySelector(".fa-compress");
    
    panel.classList.toggle("fullscreen-panel");
    
    if (panel.classList.contains("fullscreen-panel")) {
        icon.classList.remove("fa-expand");
        icon.classList.add("fa-compress");
        showToast("Press ESC to exit fullscreen mode.", "success");
    } else {
        icon.classList.remove("fa-compress");
        icon.classList.add("fa-expand");
    }
}

// Global listener for ESC key to exit fullscreen
document.addEventListener('keydown', function(event) {
    if (event.key === "Escape") {
        const panel = document.getElementById("outputPanel");
        if (panel && panel.classList.contains("fullscreen-panel")) {
            toggleFullscreen();
        }
    }
});

function createHtmlSpan(text, type) {
    const span = document.createElement('span');
    span.className = `json-${type}`;
    span.innerText = text;
    return span;
}

// ==========================================
// 3. DATA CONVERSION ENGINE (XML, CSV, YAML)
// ==========================================
function executeConversion() {
    const rawInput = document.getElementById("jsonInput").value.trim();
    const targetFormat = document.getElementById("convertTarget").value;
    
    if (!rawInput) { showToast("Input required for conversion.", "error"); return; }
    
    try {
        const obj = JSON.parse(rawInput);
        let result = "";
        
        if (targetFormat === "xml") result = jsonToXml(obj);
        if (targetFormat === "yaml") result = jsonToYaml(obj);
        if (targetFormat === "csv") result = jsonToCsv(obj);
        
        if(result) {
            setRawOutput(result);
            showToast(`Converted successfully to ${targetFormat.toUpperCase()}`);
        }
    } catch(err) {
        showToast("Conversion Failed: Invalid source JSON.", "error");
    }
}

function setRawOutput(text) {
    currentOutputMode = 'text';
    document.getElementById("jsonTreeViewer").style.display = "none";
    const textOut = document.getElementById("jsonOutputText");
    textOut.style.display = "block";
    textOut.value = text;
    currentJsonData = text; // Cache for copying
}

// Basic recursive XML converter
function jsonToXml(obj, rootName = "root") {
    let xml = `<${rootName}>\n`;
    for (let prop in obj) {
        if (Array.isArray(obj[prop])) {
            for (let arrayItem of obj[prop]) {
                xml += `  <${prop}>\n    ${typeof arrayItem === 'object' ? jsonToXml(arrayItem, "").replace(/<root>|<\/root>/g, "").trim() : arrayItem}\n  </${prop}>\n`;
            }
        } else if (typeof obj[prop] === "object" && obj[prop] !== null) {
            xml += jsonToXml(obj[prop], prop);
        } else {
            xml += `  <${prop}>${obj[prop]}</${prop}>\n`;
        }
    }
    xml += `</${rootName}>\n`;
    return xml;
}

// Basic YAML converter
function jsonToYaml(obj, indent = 0) {
    let yaml = "";
    const space = "  ".repeat(indent);
    for (let key in obj) {
        const val = obj[key];
        if (val === null) { yaml += `${space}${key}: null\n`; }
        else if (Array.isArray(val)) {
            yaml += `${space}${key}:\n`;
            val.forEach(item => {
                if (typeof item === "object") yaml += `${space}- ${jsonToYaml(item, indent + 1).trim()}\n`;
                else yaml += `${space}- ${item}\n`;
            });
        }
        else if (typeof val === "object") {
            yaml += `${space}${key}:\n${jsonToYaml(val, indent + 1)}`;
        }
        else { yaml += `${space}${key}: ${val}\n`; }
    }
    return yaml;
}

// Basic Flat CSV converter
function jsonToCsv(obj) {
    const arr = Array.isArray(obj) ? obj : [obj];
    if (arr.length === 0) return "";
    const headers = Object.keys(arr[0]);
    let csv = headers.join(",") + "\n";
    arr.forEach(row => {
        csv += headers.map(header => {
            let data = row[header] === null ? "" : row[header];
            if (typeof data === "object") data = JSON.stringify(data);
            return `"${String(data).replace(/"/g, '""')}"`;
        }).join(",") + "\n";
    });
    return csv;
}

// ==========================================
// 4. GLOBAL HELPER UTILITIES
// ==========================================
function copyOutputData() {
    let textToCopy = "";
    if (currentOutputMode === 'tree' && currentJsonData) {
        textToCopy = JSON.stringify(currentJsonData, null, 4);
    } else {
        textToCopy = document.getElementById("jsonOutputText").value;
    }

    if (!textToCopy) { showToast("No output available to copy.", "error"); return; }

    navigator.clipboard.writeText(textToCopy)
        .then(() => showToast("Output successfully copied to clipboard!"))
        .catch(() => showToast("Failed to copy data.", "error"));
}

function handleFileSelect(event, targetTextareaId) {
    const fileSource = event.target.files[0];
    if (!fileSource) return;
    const contextReader = new FileReader();
    contextReader.onload = function(e) {
        document.getElementById(targetTextareaId).value = e.target.result;
        showToast("Document loaded from disk.");
    };
    contextReader.readAsText(fileSource);
}

function triggerDownload(content, filename, contentType) {
    const blob = new Blob([content], { type: contentType });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    showToast("File downloaded successfully.");
}

function downloadJson() {
    let payload = currentOutputMode === 'tree' ? JSON.stringify(currentJsonData, null, 4) : document.getElementById("jsonOutputText").value;
    if (!payload || payload === "null") { showToast("Data pipeline empty. Run format first.", "error"); return; }
    triggerDownload(payload, "hub_export.txt", "text/plain");
}

function pasteSampleJson() {
    const mock = {
        "status": "active",
        "version": 1.2,
        "features": ["Validation", "Transformation", "Minification"],
        "metadata": { "environment": "Production", "secure": true }
    };
    document.getElementById("jsonInput").value = JSON.stringify(mock, null, 4);
    showToast("Sample data loaded.");
}

function togglePanelFullscreen(element) {
    // Find the closest editor-panel to the icon clicked
    const panel = element.closest('.editor-panel');
    if (panel) {
        panel.classList.toggle('fullscreen-panel');
        // Optional: Update the icon to show "collapse" state
        const icon = panel.querySelector('.fa-expand') || panel.querySelector('.fa-compress');
        icon.classList.toggle('fa-expand');
        icon.classList.toggle('fa-compress');
    }
}

// ==========================================
// CENTRALIZED TEXT COMPARE ARCHITECTURE
// ==========================================

// ==========================================
// CENTRALIZED TEXT COMPARE ARCHITECTURE
// ==========================================
let currentDiffViewMode = 'split';

// --- NEW: Toggle View Mode ---
function setDiffViewMode(mode) {
    currentDiffViewMode = mode;
    document.getElementById('btnDiffSplit').classList.remove('active');
    document.getElementById('btnDiffUnified').classList.remove('active');
    
    if (mode === 'split') document.getElementById('btnDiffSplit').classList.add('active');
    if (mode === 'unified') document.getElementById('btnDiffUnified').classList.add('active');
    
    compareText(); // Re-render instantly
}

// --- NEW: Copy Functionality ---
function copySourceText(elementId) {
    const textElement = document.getElementById(elementId);
    if (!textElement || !textElement.value) {
        if (typeof showToast === 'function') showToast("Panel is empty. Nothing to copy.", "error");
        return;
    }
    navigator.clipboard.writeText(textElement.value).then(() => {
        if (typeof showToast === 'function') showToast("Data copied to clipboard.");
    }).catch(() => {
        if (typeof showToast === 'function') showToast("Clipboard access denied.", "error");
    });
}

function compareText() {
    const rawA = document.getElementById('textA').value;
    const rawB = document.getElementById('textB').value;
    const textA = rawA.split('\n');
    const textB = rawB.split('\n');
    const container = document.getElementById('diffOutputContainer');
    const status = document.getElementById('diffStatusMessage');
    
    if (!rawA.trim() && !rawB.trim()) {
        container.innerHTML = `<div class="diff-viewer"><div class="empty-state" style="padding: 40px; text-align: center;">Workspace matrices are currently empty.</div></div>`;
        status.innerHTML = `<i class="fa-solid fa-magnifying-glass-chart" style="margin-right: 8px;"></i> Diff Comparison Matrix`;
        return;
    }

    let diffCount = 0;
    let html = `<div class="diff-viewer">`;
    const maxLength = Math.max(textA.length, textB.length);

    for (let i = 0; i < maxLength; i++) {
        const lineA = textA[i] !== undefined ? textA[i] : null;
        const lineB = textB[i] !== undefined ? textB[i] : null;
        
        const isLineMismatched = lineA !== lineB;
        if (isLineMismatched) diffCount++;

        const escapeStr = (str) => (str || '').replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

        // --- RENDER LOGIC BASED ON ACTIVE TAB ---
        if (currentDiffViewMode === 'split') {
            html += `
                <div class="diff-row">
                    <div class="diff-left ${isLineMismatched && lineA !== null ? 'diff-removed' : 'diff-unchanged'}">
                        <div class="diff-ln">${lineA !== null ? i + 1 : ''}</div>
                        <div class="diff-content">${lineA !== null ? escapeStr(lineA) : '&nbsp;'}</div>
                    </div>
                    <div class="diff-right ${isLineMismatched && lineB !== null ? 'diff-added' : 'diff-unchanged'}">
                        <div class="diff-ln">${lineB !== null ? i + 1 : ''}</div>
                        <div class="diff-content">${lineB !== null ? escapeStr(lineB) : '&nbsp;'}</div>
                    </div>
                </div>`;
        } else {
            // UNIFIED VIEW LOGIC
            if (!isLineMismatched && lineA !== null) {
                html += `<div class="diff-row"><div class="diff-left diff-unchanged diff-unified-full">
                    <div class="diff-ln">${i + 1}</div>
                    <div class="diff-ln">${i + 1}</div>
                    <div class="diff-content">  ${escapeStr(lineA)}</div>
                </div></div>`;
            } else {
                if (lineA !== null) {
                    html += `<div class="diff-row"><div class="diff-left diff-removed diff-unified-full">
                        <div class="diff-ln">${i + 1}</div>
                        <div class="diff-ln" style="color:transparent">-</div>
                        <div class="diff-content">- ${escapeStr(lineA)}</div>
                    </div></div>`;
                }
                if (lineB !== null) {
                    html += `<div class="diff-row"><div class="diff-left diff-added diff-unified-full">
                        <div class="diff-ln" style="color:transparent">-</div>
                        <div class="diff-ln">${i + 1}</div>
                        <div class="diff-content">+ ${escapeStr(lineB)}</div>
                    </div></div>`;
                }
            }
        }
    }

    html += `</div>`;
    container.innerHTML = html;

    const badgeMarkup = diffCount > 0 
        ? `<span style="background:#ef4444; color:white; padding:2px 10px; border-radius:12px; font-size:0.75rem; margin-left:10px; font-weight:600; display:inline-block; line-height:1.5;">${diffCount} Delta Mismatches Detected</span>`
        : `<span style="background:#22c55e; color:white; padding:2px 10px; border-radius:12px; font-size:0.75rem; margin-left:10px; font-weight:600; display:inline-block; line-height:1.5;">Structures Match Perfectly</span>`;
    
    status.innerHTML = `<i class="fa-solid fa-magnifying-glass-chart" style="margin-right: 8px;"></i> Diff Comparison Matrix ${badgeMarkup}`;
}

// Keep your existing handleTextUpload, swapText, mergeText, saveDiffResult, clearDiffAll, togglePanelFullscreen, and Escape key listener below this...

function handleTextUpload(uploader, targetTextAreaId) {
    const activeFile = uploader.files[0];
    if (!activeFile) return;

    const fileReader = new FileReader();
    fileReader.onload = function(e) {
        document.getElementById(targetTextAreaId).value = e.target.result;
        if (typeof showToast === 'function') showToast(`Successfully loaded: ${activeFile.name}`);
        compareText(); // Auto compare on load
    };
    fileReader.readAsText(activeFile);
    uploader.value = ''; 
}

function swapText() {
    const bufferA = document.getElementById('textA');
    const bufferB = document.getElementById('textB');
    const intermediateVal = bufferA.value;
    bufferA.value = bufferB.value;
    bufferB.value = intermediateVal;
    
    if (typeof showToast === "function") showToast("Source tracking arrays inverted.");
    compareText();
}

function mergeText() {
    const rawContentB = document.getElementById('textB').value;
    const panelTargetA = document.getElementById('textA');
    
    if (!rawContentB.trim()) {
        if (typeof showToast === "function") showToast("No sequence found in target panel B to map.", "error");
        return;
    }

    panelTargetA.value = rawContentB;
    if (typeof showToast === "function") showToast("Synced Source B sequence variants into Source A.");
    compareText(); // Re-run compare to show they match
}

function saveDiffResult() {
    const contentPayload = document.getElementById('textA').value;
    if (!contentPayload.trim()) {
        if (typeof showToast === "function") showToast("Data pipeline empty. Nothing to save.", "error");
        return;
    }

    const dataBlob = new Blob([contentPayload], { type: 'text/plain' });
    const localUrl = URL.createObjectURL(dataBlob);
    const virtualLink = document.createElement('a');
    virtualLink.href = localUrl;
    virtualLink.download = 'merged_workspace_export.txt';
    document.body.appendChild(virtualLink);
    virtualLink.click();
    document.body.removeChild(virtualLink);
    URL.revokeObjectURL(localUrl);
}

function clearDiffAll() {
    document.getElementById('textA').value = '';
    document.getElementById('textB').value = '';
    document.getElementById('diffOutputContainer').innerHTML = `
        <div class="diff-viewer">
            <div class="empty-state" style="padding: 45px; text-align: center;">Workspace idle. Provide data inputs above and select 'Compare Streams' to trace payload deltas.</div>
        </div>`;
    document.getElementById('diffStatusMessage').innerHTML = `<i class="fa-solid fa-magnifying-glass-chart" style="margin-right: 8px;"></i> Diff Comparison Matrix`;
}

function togglePanelFullscreen(triggerElement) {
    const targetPanel = triggerElement.closest('.editor-panel');
    if (!targetPanel) return;
    
    targetPanel.classList.toggle('fullscreen-active');
    const stateActive = targetPanel.classList.contains('fullscreen-active');
    triggerElement.className = stateActive ? 'fa-solid fa-compress' : 'fa-solid fa-expand';
}

// --- ESCAPE KEY LISTENER ---
// Listens for the Escape key and automatically exits fullscreen mode
document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape') {
        const fullscreenPanel = document.querySelector('.editor-panel.fullscreen-active');
        if (fullscreenPanel) {
            fullscreenPanel.classList.remove('fullscreen-active');
            
            // Revert the icon back to expand
            const compressIcon = fullscreenPanel.querySelector('.fa-compress');
            if (compressIcon) compressIcon.className = 'fa-solid fa-expand';
        }
    }
});

// ==========================================
// BASE64 STUDIO ENGINE (Enterprise Grade)
// ==========================================
let currentB64Blob = null;
let currentB64Ext = 'txt';
let activeB64File = null; 

function handleB64Upload(inputElement) {
    const file = inputElement.files[0];
    if (!file) return;
    
    const ext = file.name.split('.').pop().toLowerCase();
    const modeSelect = document.getElementById('b64Mode');
    
    // Auto-map the dropdown based on file type
    if (['doc', 'docx'].includes(ext)) {
        modeSelect.value = 'encode_word';
    } else if (['pdf', 'png', 'jpg', 'jpeg', 'gif'].includes(ext)) {
        modeSelect.value = 'encode_file';
    } else if (['txt', 'json', 'xml', 'csv', 'md'].includes(ext)) {
        modeSelect.value = 'encode_text';
    } else {
        modeSelect.value = 'encode_file'; // Fallback
    }
    
    if (['txt', 'json', 'xml', 'csv', 'md'].includes(ext)) {
        const reader = new FileReader();
        reader.onload = function(e) {
            document.getElementById('b64Input').value = e.target.result;
            activeB64File = null; 
            if (typeof showToast === 'function') showToast(`Text file loaded: ${file.name}`);
        };
        reader.readAsText(file);
    } else {
        // Binary Mount
        activeB64File = file;
        const kbSize = (file.size / 1024).toFixed(2);
        document.getElementById('b64Input').value = `[System: Binary File Mounted]\n\nFile Name: ${file.name}\nFile Size: ${kbSize} KB\n\nStatus: Ready for Base64 Encoding.\n\nClick 'Process Payload' to generate string.`;
        if (typeof showToast === 'function') showToast(`Binary file mounted: ${file.name}`);
    }
    inputElement.value = ''; 
}

// Clear mounted file on manual input
document.addEventListener('DOMContentLoaded', () => {
    const b64In = document.getElementById('b64Input');
    if (b64In) {
        b64In.addEventListener('input', () => {
            if (activeB64File) {
                activeB64File = null; 
                if (typeof showToast === 'function') showToast("Manual input detected. File unmounted.", "error");
            }
        });
    }
});

function executeB64Conversion() {
    const inputArea = document.getElementById('b64Input');
    const input = inputArea.value.trim();
    const mode = document.getElementById('b64Mode').value;
    const isUrlSafe = document.getElementById('b64UrlSafe').checked;
    
    const textOut = document.getElementById('b64OutputText');
    const previewOut = document.getElementById('b64PreviewContainer');
    const footerLbl = document.getElementById('b64FooterLabel');
    
    textOut.style.display = 'block';
    textOut.value = '';
    previewOut.style.display = 'none';
    previewOut.innerHTML = '';
    
    // Reset preview container styles that might be left over from Word rendering
    previewOut.style.display = 'none';
    previewOut.style.alignItems = 'center'; 
    previewOut.style.justifyContent = 'center';
    previewOut.style.overflow = 'hidden';
    
    currentB64Blob = null;

    if (!input && !activeB64File) {
        if (typeof showToast === 'function') showToast('Input buffer is empty.', 'error');
        return;
    }

    try {
        // --- ENCODING ---
        if (mode === 'encode_text') {
            let b64 = btoa(unescape(encodeURIComponent(input)));
            if (isUrlSafe) b64 = b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
            textOut.value = b64;
            currentB64Ext = 'txt';
            footerLbl.innerText = isUrlSafe ? "URL-Safe Base64 Payload" : "Base64 String Payload";
            if (typeof showToast === 'function') showToast('Text Encoded successfully.');
        } 
        else if (mode === 'encode_file' || mode === 'encode_word') {
            if (activeB64File) {
                const reader = new FileReader();
                reader.onload = function(e) {
                    let b64 = e.target.result.split('base64,')[1];
                    if (isUrlSafe) b64 = b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
                    textOut.value = b64;
                    currentB64Ext = 'txt';
                    footerLbl.innerText = mode === 'encode_word' ? "Base64 Payload (From Word Doc)" : "Base64 Payload (From File)";
                    if (typeof showToast === 'function') showToast('File Encoded successfully.');
                };
                reader.readAsDataURL(activeB64File);
            } else {
                let b64 = input.includes('base64,') ? input.split('base64,')[1] : btoa(unescape(encodeURIComponent(input)));
                if (isUrlSafe) b64 = b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
                textOut.value = b64;
                currentB64Ext = 'txt';
                footerLbl.innerText = "Base64 String Payload";
            }
        }
        
        // --- DECODING ---
        else if (mode.startsWith('decode_')) {
            if (input.startsWith('[System:')) {
                if (typeof showToast === 'function') showToast('Cannot decode a file placeholder. Paste a Base64 string.', 'error');
                return;
            }

            let rawB64 = input.includes('base64,') ? input.split('base64,')[1] : input;
            
            rawB64 = rawB64.replace(/\s+/g, ''); 
            rawB64 = rawB64.replace(/-/g, '+').replace(/_/g, '/'); 
            while (rawB64.length % 4) { rawB64 += '='; }
            
            if (mode === 'decode_text') {
                textOut.value = decodeURIComponent(escape(atob(rawB64)));
                currentB64Ext = 'txt';
                footerLbl.innerText = "Decoded Plain Text";
            } else {
                const byteCharacters = atob(rawB64);
                const byteNumbers = new Array(byteCharacters.length);
                for (let i = 0; i < byteCharacters.length; i++) {
                    byteNumbers[i] = byteCharacters.charCodeAt(i);
                }
                const byteArray = new Uint8Array(byteNumbers);
                
                let mimeType = 'application/octet-stream';
                if (mode === 'decode_pdf') { mimeType = 'application/pdf'; currentB64Ext = 'pdf'; }
                else if (mode === 'decode_img') { mimeType = 'image/png'; currentB64Ext = 'png'; }
                else if (mode === 'decode_word') { mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'; currentB64Ext = 'docx'; }

                currentB64Blob = new Blob([byteArray], { type: mimeType });
                const blobUrl = URL.createObjectURL(currentB64Blob);

                textOut.style.display = 'none';
                previewOut.style.display = 'flex';
                
                if (mode === 'decode_img') {
                    previewOut.innerHTML = `<img src="${blobUrl}">`;
                    footerLbl.innerText = "Image Render Preview";
                } else if (mode === 'decode_pdf') {
                    previewOut.innerHTML = `<iframe src="${blobUrl}#toolbar=1"></iframe>`;
                    footerLbl.innerText = "PDF Document Preview";
                } else if (mode === 'decode_word') {
                    // NEW: Word Document Rendering Logic
                    previewOut.style.display = 'block'; // Change to block so the document can scroll normally
                    previewOut.style.overflow = 'auto'; // Allow scrolling
                    previewOut.innerHTML = `<div style="text-align:center; padding: 40px; color: var(--text-muted);"><i class="fa-solid fa-spinner fa-spin fa-3x"></i><br><br>Rendering Word Document...</div>`;
                    
                    if (window.docx) {
                        docx.renderAsync(currentB64Blob, previewOut)
                            .then(() => {
                                footerLbl.innerText = "Word Document Preview Rendered";
                            })
                            .catch((err) => {
                                console.error(err);
                                previewOut.style.display = 'flex'; // Revert to center alignment
                                previewOut.innerHTML = `<div style="text-align:center; color: var(--text-muted);"><i class="fa-solid fa-file-word fa-4x" style="color: #2b579a; margin-bottom:15px;"></i><br><h3>Word Document Decoding Complete</h3><p>Visual preview failed. Click 'Download Result' to save as .docx</p></div>`;
                                footerLbl.innerText = "Word Document Ready";
                            });
                    } else {
                        // Fallback if the library fails to load
                        previewOut.innerHTML = `<div style="text-align:center; color: var(--text-muted);"><i class="fa-solid fa-file-word fa-4x" style="color: #2b579a; margin-bottom:15px;"></i><br><h3>Word Document Decoding Complete</h3><p>Click 'Download Result' to save as .docx</p></div>`;
                        footerLbl.innerText = "Word Document Ready";
                    }
                }
            }
            if (typeof showToast === 'function') showToast('Payload Decoded successfully.');
        }
    } catch (err) {
        if (typeof showToast === 'function') showToast('Invalid Base64 sequence or decoding error.', 'error');
        console.error(err);
    }
}

function downloadB64Result() {
    let targetBlob = currentB64Blob;
    if (!targetBlob) {
        const textData = document.getElementById('b64OutputText').value;
        if (!textData) {
            if (typeof showToast === 'function') showToast('No data to download.', 'error');
            return;
        }
        targetBlob = new Blob([textData], {type: 'text/plain'});
    }

    const localUrl = URL.createObjectURL(targetBlob);
    const virtualLink = document.createElement('a');
    virtualLink.href = localUrl;
    virtualLink.download = `hub_export_${new Date().getTime()}.${currentB64Ext}`;
    document.body.appendChild(virtualLink);
    virtualLink.click();
    document.body.removeChild(virtualLink);
    URL.revokeObjectURL(localUrl);
}

function swapB64() {
    const inputArea = document.getElementById('b64Input');
    const outputText = document.getElementById('b64OutputText');
    
    if (outputText.style.display !== 'none') {
        const temp = inputArea.value;
        inputArea.value = outputText.value;
        outputText.value = temp;
        activeB64File = null; 
        if (typeof showToast === 'function') showToast('Data panels swapped.');
    } else {
        if (typeof showToast === 'function') showToast('Cannot swap a visual file preview. Extract Base64 first.', 'error');
    }
}

function clearB64() {
    document.getElementById('b64Input').value = '';
    document.getElementById('b64OutputText').value = '';
    document.getElementById('b64OutputText').style.display = 'block';
    document.getElementById('b64PreviewContainer').style.display = 'none';
    document.getElementById('b64PreviewContainer').innerHTML = '';
    document.getElementById('b64FooterLabel').innerText = "Converted Data Stream";
    currentB64Blob = null;
    activeB64File = null;
}


// ==========================================
// ENTERPRISE UI & UTILITY FUNCTIONS
// ==========================================

// --- 1. THEME ENGINE (Toggle Switch) ---
function toggleTheme(isDark) {
    const theme = isDark ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('hub_theme', theme);
}

// --- 2. LIVE SEARCH (Fixed Grid Layout Bug) ---
function searchUtilities() {
    const input = document.getElementById('searchInput').value.toLowerCase();
    const cards = document.querySelectorAll('.grid .tool-card');
    
    cards.forEach(card => {
        const text = card.innerText.toLowerCase();
        // FIX: Using '' instead of 'block' ensures the CSS Grid does not break
        card.style.display = text.includes(input) ? '' : 'none';
    });
}

// ... Keep your existing Sync Scroll and Tab Binding functions here ...

// --- GLOBAL INITIALIZATION ON PAGE LOAD ---
document.addEventListener('DOMContentLoaded', () => {
    // 1. Initialize Theme
    const savedTheme = localStorage.getItem('hub_theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    
    // Auto-check the toggle switch if Dark Mode is active
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        themeToggle.checked = (savedTheme === 'dark');
    }

    // 2. Initialize Sync Scrolling for Text Compare & Base64
    enableSyncScroll('textA', 'textB');
    enableSyncScroll('b64Input', 'b64OutputText');

    // 3. Initialize IDE-style Tab behavior on core editor panels
    const editors = ['jsonInput', 'xmlInput', 'textA', 'textB', 'b64Input', 'uuidOutput'];
    editors.forEach(id => {
        if(document.getElementById(id)) enableEditorTabKey(id);
    });
});

// ==========================================
// NEW UTILITIES LOGIC (JWT, REGEX, TIME, COLOR)
// ==========================================

// --- JWT DECODER ---
function decodeJWT() {
    const token = document.getElementById('jwtInput').value.trim();
    if (!token) return clearJWT();
    try {
        const parts = token.split('.');
        if (parts.length !== 3) throw new Error("Invalid JWT format");
        
        const header = JSON.parse(atob(parts[0]));
        const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'))); // URL Safe Base64 parse
        
        document.getElementById('jwtHeader').value = JSON.stringify(header, null, 4);
        document.getElementById('jwtPayload').value = JSON.stringify(payload, null, 4);
        if (typeof showToast === 'function') showToast("Token Decoded Successfully");
    } catch (e) {
        document.getElementById('jwtHeader').value = "Error: Invalid Token Format";
        document.getElementById('jwtPayload').value = "";
    }
}
function clearJWT() {
    document.getElementById('jwtInput').value = '';
    document.getElementById('jwtHeader').value = '';
    document.getElementById('jwtPayload').value = '';
}

// --- REGEX TESTER ---
function testRegex() {
    const patternStr = document.getElementById('regexPattern').value;
    const flags = document.getElementById('regexFlags').value;
    const testString = document.getElementById('regexInput').value;
    const output = document.getElementById('regexOutput');
    
    if (!patternStr) { output.innerHTML = "Enter a pattern to begin..."; return; }
    
    try {
        const regex = new RegExp(patternStr, flags);
        const matches = testString.match(regex);
        
        if (!matches) {
            output.innerHTML = `<span style="color: #ef4444; font-weight:bold;">No Matches Found</span>`;
        } else {
            // Highlight matches (basic implementation)
            const highlighted = testString.replace(regex, match => `<span style="background: var(--brand-yellow); color: #000; border-radius:3px; padding: 0 2px;">${match}</span>`);
            output.innerHTML = `<strong>Matches Found: ${matches.length || 1}</strong><br><br>${highlighted.replace(/\n/g, '<br>')}`;
        }
    } catch (e) {
        output.innerHTML = `<span style="color: #ef4444;">Invalid Regular Expression</span>`;
    }
}

// --- TIME CONVERTER ---
function convertTime() {
    const epochInput = document.getElementById('epochInput').value;
    if (!epochInput) return;
    
    // Assume Unix is seconds, if huge, assume milliseconds
    let ms = parseInt(epochInput);
    if (epochInput.length <= 10) ms *= 1000;
    
    const dateObj = new Date(ms);
    
    const options = { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', timeZoneName: 'short' };
    
    document.getElementById('timeLocal').value = dateObj.toLocaleString();
    document.getElementById('timeUTC').value = dateObj.toLocaleString('en-US', { ...options, timeZone: 'UTC' });
    document.getElementById('timeEST').value = dateObj.toLocaleString('en-US', { ...options, timeZone: 'America/New_York' });
    document.getElementById('timeCST').value = dateObj.toLocaleString('en-US', { ...options, timeZone: 'America/Chicago' });
}

// --- TIME CONVERTER ENGINE ---
function syncTime() {
    const dateInput = document.getElementById('syncDate').value || new Date().toISOString().split('T')[0];
    const offset = parseFloat(document.getElementById('gmtOffset').value);
    
    // Create base time
    const baseDate = new Date(dateInput);
    
    const zones = [
        { name: "New York (EST)", id: "America/New_York" },
        { name: "London (GMT)", id: "Europe/London" },
        { name: "Mumbai (IST)", id: "Asia/Kolkata" },
        { name: "Tokyo (JST)", id: "Asia/Tokyo" }
    ];

    const matrix = document.getElementById('timeMatrix');
    matrix.innerHTML = "";

    zones.forEach(zone => {
        const timeString = new Intl.DateTimeFormat('en-US', {
            timeZone: zone.id,
            hour: '2-digit', minute: '2-digit', second: '2-digit',
            hour12: true
        }).format(baseDate);

        matrix.innerHTML += `
            <div style="background: var(--surface-bg); padding: 15px; border-radius: 6px; border: 1px solid var(--border-color);">
                <div style="font-size: 0.8rem; color: var(--text-muted);">${zone.name}</div>
                <div style="font-size: 1.2rem; font-weight: bold; margin-top:5px;">${timeString}</div>
            </div>
        `;
    });
}

// Auto-set date to today on load
document.addEventListener('DOMContentLoaded', () => {
    if(document.getElementById('syncDate')) {
        document.getElementById('syncDate').value = new Date().toISOString().split('T')[0];
        syncTime();
    }
});

// --- COLOR CONVERTER ---
function hexToRgb(hex) {
    let result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` : null;
}
function syncColor(source) {
    const picker = document.getElementById('colorPicker');
    const hexInput = document.getElementById('colorHex');
    const rgbInput = document.getElementById('colorRgb');
    
    let hexValue = picker.value;
    
    if (source === 'hex') {
        hexValue = hexInput.value.startsWith('#') ? hexInput.value : '#' + hexInput.value;
        picker.value = hexValue;
    } else if (source === 'picker') {
        hexInput.value = hexValue;
    }
    
    const rgb = hexToRgb(hexValue);
    if (rgb) rgbInput.value = `rgb(${rgb})`;
}


// ==========================================
// TIME SYNC STUDIO - CLOCK & GMT ENGINE
// ==========================================
let liveClockInterval = null;
let currentSelectedOffset = 0; 

function convertPegaTime() {
    const inputField = document.getElementById('pegaTimeInput');
    const outputField = document.getElementById('pegaTimeOutput');
    const rawValue = inputField.value.trim();
    
    // Updated Regex: Handles YYYYMMDDTHHMMSS.SSS (optional GMT suffix)
    const pegaRegex = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})\.(\d{3})(?:\s*GMT)?$/i;
    const match = rawValue.match(pegaRegex);

    if (match) {
        // Valid Format: Create Date object in UTC
        const utcDate = new Date(Date.UTC(
            match[1], match[2] - 1, match[3],
            match[4], match[5], match[6], match[7]
        ));

        // Define the exact format: Jul 1, 2026, 12:35:54 AM EDT
        const options = {
            timeZone: 'America/Toronto', // Ensures EDT/EST handling
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true,
            timeZoneName: 'short'
        };

        // Use formatToParts to build the string exactly as requested
        const formatter = new Intl.DateTimeFormat('en-US', options);
        const parts = formatter.formatToParts(utcDate);
        const p = {};
        parts.forEach(({type, value}) => p[type] = value);

        // Construct: "Jul 1, 2026, 12:35:54 AM EDT"
        // Note: p.dayPeriod is AM/PM, p.timeZoneName is EDT/EST
        outputField.value = `${p.month} ${p.day}, ${p.year}, ${p.hour}:${p.minute}:${p.second} ${p.dayPeriod} ${p.timeZoneName}`;
        
        // Reset styles to standard theme
        inputField.style.borderColor = "var(--border-color)";
        inputField.style.backgroundColor = "#ffffff";
        outputField.style.color = "var(--brand-teal)";
    } else {
        // Invalid Format: Red Color Theme
        if (rawValue.length > 0) {
            outputField.value = "Invalid Format";
            inputField.style.borderColor = "#ef4444";
            inputField.style.backgroundColor = "#fef2f2";
            outputField.style.color = "#ef4444";
        } else {
            outputField.value = "";
            inputField.style.borderColor = "var(--border-color)";
            inputField.style.backgroundColor = "#ffffff";
        }
    }
}

// NEW: Generates precise Pega GMT string based on current exact time
function generateCurrentPegaGMT() {
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    const day = String(now.getUTCDate()).padStart(2, '0');
    const hours = String(now.getUTCHours()).padStart(2, '0');
    const minutes = String(now.getUTCMinutes()).padStart(2, '0');
    const seconds = String(now.getUTCSeconds()).padStart(2, '0');
    const milliseconds = String(now.getUTCMilliseconds()).padStart(3, '0');

    const pegaFormat = `${year}${month}${day}T${hours}${minutes}${seconds}.${milliseconds} GMT`;
    
    const input = document.getElementById('pegaTimeInput');
    if (input) {
        input.value = pegaFormat;
        convertPegaTime(); // Auto-trigger conversion
        
        // Brief visual flash to show data populated
        input.style.backgroundColor = "var(--brand-yellow)";
        setTimeout(() => { input.style.backgroundColor = ""; }, 300);
    }
}


// Dictionary with Place Names and Descriptions
const gmtDetails = {
    "-12": { name: "Baker Island", desc: "Uninhabited atoll, last in the world to experience a new day." },
    "-11": { name: "American Samoa", desc: "Samoa Standard Time. Includes Midway Atoll." },
    "-10": { name: "Honolulu (HST)", desc: "Hawaii-Aleutian Standard Time. No daylight saving time observed." },
    "-9": { name: "Anchorage (AKST)", desc: "Alaska Standard Time. Covers almost all of Alaska." },
    "-8": { name: "Los Angeles (PST)", desc: "Pacific Standard Time. Used in California, Washington, Nevada." },
    "-7": { name: "Denver (MST)", desc: "Mountain Standard Time. Covers the Rocky Mountain states." },
    "-6": { name: "Chicago (CST)", desc: "Central Standard Time. Covers a large portion of the central US." },
    "-5": { name: "New York (EST)", desc: "Eastern Standard Time. Major financial hub timezone." },
    "-4": { name: "Halifax (AST)", desc: "Atlantic Standard Time. Used in Eastern Canada." },
    "-3": { name: "Buenos Aires", desc: "Argentina Time / Brasilia Time. Major South American economic centers." },
    "-2": { name: "South Georgia", desc: "South Georgia and the South Sandwich Islands Time." },
    "-1": { name: "Azores", desc: "Azores Standard Time. Archipelago in the mid-Atlantic." },
    "0": { name: "London (UTC/GMT)", desc: "Greenwich Mean Time. The universal reference time for global sync." },
    "1": { name: "Paris, Berlin (CET)", desc: "Central European Time. Covers most of the European Union." },
    "2": { name: "Cairo, Athens (EET)", desc: "Eastern European Time. Covers Eastern Europe." },
    "3": { name: "Moscow, Riyadh", desc: "Moscow Standard Time / Arabia Standard Time." },
    "3.5": { name: "Tehran", desc: "Iran Standard Time. Half-hour offset timezone." },
    "4": { name: "Dubai", desc: "Gulf Standard Time. Major Middle Eastern commercial hub." },
    "4.5": { name: "Kabul", desc: "Afghanistan Time. Half-hour offset timezone." },
    "5": { name: "Karachi", desc: "Pakistan Standard Time." },
    "5.5": { name: "Mumbai (IST)", desc: "Indian Standard Time. Used throughout India." },
    "6": { name: "Dhaka", desc: "Bangladesh Standard Time." },
    "7": { name: "Bangkok", desc: "Indochina Time. Covers Thailand, Vietnam, Cambodia." },
    "8": { name: "Singapore, Beijing", desc: "Singapore Time / China Standard Time. Major Asian economic zone." },
    "9": { name: "Tokyo (JST)", desc: "Japan Standard Time." },
    "9.5": { name: "Adelaide", desc: "Australian Central Standard Time. Half-hour offset." },
    "10": { name: "Sydney (AEST)", desc: "Australian Eastern Standard Time." },
    "11": { name: "Solomon Islands", desc: "Solomon Islands Time." },
    "12": { name: "Auckland (NZST)", desc: "New Zealand Standard Time." },
    "13": { name: "Tonga", desc: "Tonga Time." },
    "14": { name: "Kiribati", desc: "Line Islands Time. The first place to experience a new day." }
};

function updateLiveClocks() {
    const now = new Date();
    
    // 1. GMT Clock: Always UTC
    updateClockFaces('gmt', now.getUTCHours(), now.getUTCMinutes(), now.getUTCSeconds());
    
    // 2. DST-Aware Target Clock
    // We map GMT offsets to valid IANA timezone strings for DST accuracy
    // Adding a few major ones for your COE dashboard
    const zoneMap = {
        "-5": "America/New_York",
        "-8": "America/Los_Angeles",
        "0": "Europe/London",
        "1": "Europe/Paris",
        "5.5": "Asia/Kolkata",
        "8": "Asia/Shanghai",
        "9": "Asia/Tokyo"
    };

    const zone = zoneMap[currentSelectedOffset] || "UTC";
    
    // Use Intl to format the time correctly for that zone (including DST)
    const formatter = new Intl.DateTimeFormat('en-GB', {
        timeZone: zone,
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    });
    
    const parts = formatter.formatToParts(now);
    const h = parseInt(parts.find(p => p.type === 'hour').value);
    const m = parseInt(parts.find(p => p.type === 'minute').value);
    const s = parseInt(parts.find(p => p.type === 'second').value);

    updateClockFaces('tgt', h, m, s);

     // 3. Ensure Live Epoch ticking display updates
    const epochDisplay = document.getElementById('liveEpochDisplay');
    if (epochDisplay) epochDisplay.innerText = Math.floor(now.getTime() / 1000);
}


function updateClockFaces(prefix, h, m, s) {
    // Update Digital Display
    const textEl = document.getElementById(`${prefix}-text`);
    if (textEl) {
        textEl.innerText = `${h.toString().padStart(2,'0')}:${m.toString().padStart(2,'0')}:${s.toString().padStart(2,'0')}`;
    }

    // Update Analog Hands
    const hrHand = document.getElementById(`${prefix}-hr`);
    const minHand = document.getElementById(`${prefix}-min`);
    const secHand = document.getElementById(`${prefix}-sec`);

    if (hrHand) hrHand.style.transform = `translateX(-50%) rotate(${(h % 12) * 30 + m * 0.5}deg)`;
    if (minHand) minHand.style.transform = `translateX(-50%) rotate(${m * 6}deg)`;
    if (secHand) secHand.style.transform = `translateX(-50%) rotate(${s * 6}deg)`;
}

function renderGmtButtons() {
    const container = document.getElementById('gmtCardContainer');
    if (!container) return;
    container.innerHTML = "";

    const offsets = Object.keys(gmtDetails).sort((a, b) => parseFloat(a) - parseFloat(b));
    
    offsets.forEach(offset => {
        const btn = document.createElement('button');
        btn.className = `gmt-pill ${parseFloat(offset) === currentSelectedOffset ? 'active' : ''}`;
        
        let label = parseFloat(offset) > 0 ? "+" + offset : offset;
        btn.innerText = label;
        
        btn.onclick = () => {
            currentSelectedOffset = parseFloat(offset);
            
            // Map the Dictionary Data to the UI dynamically
            const titleEl = document.getElementById('tzTitle');
            const descEl = document.getElementById('tzDesc');
            const tgtLabel = document.getElementById('targetClockLabel');

            if (titleEl) titleEl.innerText = gmtDetails[offset].name;
            if (descEl) descEl.innerText = gmtDetails[offset].desc;
            if (tgtLabel) tgtLabel.innerText = `Target Timezone (GMT ${label})`;
            
            renderGmtButtons(); // Refresh active button highlight
            updateLiveClocks(); // Instantly update the clock hands and digital time
        };
        container.appendChild(btn);
    });
}

// ==========================================
// PEGA & UNIX EPOCH CONVERTER LOGIC
// ==========================================


function getCurrentPegaTime() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const ms = String(now.getUTCMilliseconds()).padStart(3, '0');
    
    // Construct standard Pega format: YYYYMMDDTHHMMSS.SSS
    const pegaStr = `${now.getUTCFullYear()}${pad(now.getUTCMonth()+1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}.${ms}`;
    
    const input = document.getElementById('pegaTimeInput');
    input.value = pegaStr;
    convertPegaTime(); // Trigger validation logic immediately
}

function convertEpoch() {
    const epochInput = document.getElementById('epochInput').value;
    if (!epochInput) {
        document.getElementById('epochLocal').value = "";
        document.getElementById('epochUTC').value = "";
        return;
    }
    
    let ms = parseInt(epochInput);
    if (epochInput.length <= 10) ms *= 1000; // Convert seconds to ms
    const dateObj = new Date(ms);
    const options = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', timeZoneName: 'short' };
    
    document.getElementById('epochLocal').value = dateObj.toLocaleString('en-US', { ...options, timeZone: 'America/Toronto' });
    document.getElementById('epochUTC').value = dateObj.toLocaleString('en-US', { ...options, timeZone: 'UTC' });
}

function fetchCurrentEpoch() {
    const currentUnix = Math.floor(Date.now() / 1000);
    const epochInput = document.getElementById('epochInput');
    epochInput.value = currentUnix;
    convertEpoch();
    
    epochInput.style.backgroundColor = "var(--brand-yellow)";
    setTimeout(() => { epochInput.style.backgroundColor = ""; }, 300);
}

// Start the ticking engine safely on load
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('gmtCardContainer')) {
        renderGmtButtons();
        updateLiveClocks(); 
        if (liveClockInterval) clearInterval(liveClockInterval);
        liveClockInterval = setInterval(updateLiveClocks, 1000);
    }
    
    // Note: Removed the auto-fetch for the Epoch input, so it stays blank on refresh!
});

// --- PEGA LOG TIMESTAMP NORMALIZER (DST-AWARE) ---
function convertLogTime() {
    const inputField = document.getElementById('logInput');
    const outputField = document.getElementById('logOutput');
    const input = inputField.value.trim();

    // 1. Always reset visual state on every trigger
    if (!input) {
        outputField.value = "";
        inputField.style.borderColor = "var(--border-color)";
        inputField.style.backgroundColor = "#ffffff";
        return;
    }

    // 2. Matches: YYYY-MM-DD HH:MM:SS,mmm
    const logRegex = /^(\d{4})-(\d{2})-(\d{2})\s(\d{2}):(\d{2}):(\d{2})(?:,(\d{3}))?$/;
    const match = input.match(logRegex);

    if (match) {
        const ms = match[7] || "000";
        
        // Construct date as a local-time date object
        const dateObj = new Date(match[1], match[2]-1, match[3], match[4], match[5], match[6], ms);
        
        // Calculate the specific offset for this date in Toronto to handle DST
        // We create a temporary formatter to grab the offset in milliseconds
        const parts = new Intl.DateTimeFormat('en-US', {
            timeZone: 'America/Toronto',
            year: 'numeric', month: 'numeric', day: 'numeric',
            hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        }).formatToParts(dateObj);
        
        const dateInToronto = new Date(
            parts.find(p => p.type === 'year').value,
            parts.find(p => p.type === 'month').value - 1,
            parts.find(p => p.type === 'day').value,
            parts.find(p => p.type === 'hour').value,
            parts.find(p => p.type === 'minute').value,
            parts.find(p => p.type === 'second').value,
            ms
        );

        // Difference between the original object and the "zoned" object
        const offset = dateInToronto.getTime() - dateObj.getTime();
        const gmtDate = new Date(dateObj.getTime() - offset);

        // 3. Update UI
        outputField.value = gmtDate.toISOString().replace('T', ' ').replace('Z', ' GMT');
        outputField.style.color = "var(--brand-teal)";
        inputField.style.borderColor = "var(--border-color)";
        inputField.style.backgroundColor = "#ffffff";
    } else {
        // Error state
        outputField.value = "Timestamp not recognized";
        outputField.style.color = "#ef4444";
        inputField.style.borderColor = "#ef4444";
        inputField.style.backgroundColor = "#fef2f2";
    }
}

