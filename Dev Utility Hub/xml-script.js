// ==========================================
// XML STUDIO CORE LOGIC & INTERACTIVE TREE
// ==========================================
let currentXmlOutputMode = 'tree'; 
let currentFormattedXmlText = '';
let isXmlWrapped = false;
let currentDownloadExtension = 'xml';

// ---- 1. CORE FORMATTING ----
function formatXml() {
    const rawInput = document.getElementById("xmlInput").value.trim();
    if (!rawInput) { 
        if (typeof showToast === "function") showToast("Input workspace is empty.", "error"); 
        return; 
    }

    try {
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(rawInput, "text/xml");
        
        const parseError = xmlDoc.getElementsByTagName("parsererror");
        if (parseError.length > 0) throw new Error("Invalid XML Syntax detected.");

        currentFormattedXmlText = prettyPrintXml(rawInput);
        document.getElementById("xmlOutputText").value = currentFormattedXmlText;
        currentDownloadExtension = 'xml';

        const viewer = document.getElementById("xmlTreeViewer");
        viewer.innerHTML = "<ul></ul>";
        viewer.querySelector("ul").appendChild(buildXmlTreeNode(xmlDoc.documentElement));

        // Hide Preview Tab on format
        document.getElementById('tabXmlPreview').style.display = 'none';

        switchXmlOutputView('tree');
        if (typeof showToast === "function") showToast("XML formatted successfully.");
    } catch (err) {
        if (typeof showToast === "function") showToast("Error: " + err.message, "error");
        document.getElementById("xmlTreeViewer").innerHTML = `<div class="empty-state" style="color: #e74c3c;">Validation Failed: ${err.message}</div>`;
        document.getElementById("xmlOutputText").value = "";
    }
}

// ---- 2. TREE BUILDER ----
function buildXmlTreeNode(node) {
    const li = document.createElement('li');
    const children = Array.from(node.childNodes).filter(
        child => child.nodeType === 1 || (child.nodeType === 3 && child.nodeValue.trim() !== '')
    );
    const hasElementChildren = children.some(child => child.nodeType === 1);

    const tagSpan = document.createElement('span');
    tagSpan.className = 'json-key'; 
    
    let attrString = '';
    if (node.attributes && node.attributes.length > 0) {
        for (let i = 0; i < node.attributes.length; i++) {
            attrString += ` <span style="color: #e67e22;">${node.attributes[i].name}</span>="<span class="json-string">${node.attributes[i].value}</span>"`;
        }
    }
    
    if (hasElementChildren) {
        const toggleBtn = document.createElement('span');
        toggleBtn.className = 'json-caret'; 
        toggleBtn.innerText = '-';
        li.appendChild(toggleBtn);
        
        tagSpan.innerHTML = `&lt;${node.nodeName}${attrString}&gt;`;
        li.appendChild(tagSpan);

        const ul = document.createElement('ul');
        children.forEach(child => {
            if (child.nodeType === 1) { 
                ul.appendChild(buildXmlTreeNode(child));
            } else if (child.nodeType === 3 && child.nodeValue.trim() !== '') { 
                const textLi = document.createElement('li');
                textLi.innerHTML = `<span class="json-string">${child.nodeValue.trim()}</span>`;
                ul.appendChild(textLi);
            }
        });
        li.appendChild(ul);

        toggleBtn.onclick = function(e) {
            e.stopPropagation();
            const isHidden = ul.style.display === 'none';
            ul.style.display = isHidden ? 'block' : 'none';
            this.innerText = isHidden ? '-' : '+';
        };
    } else {
        const textContent = node.textContent.trim();
        if (textContent) {
            tagSpan.innerHTML = `&lt;${node.nodeName}${attrString}&gt;<span class="json-string">${textContent}</span>&lt;/${node.nodeName}&gt;`;
        } else {
            tagSpan.innerHTML = `&lt;${node.nodeName}${attrString} /&gt;`;
        }
        const spacer = document.createElement('span');
        spacer.style.display = 'inline-block';
        spacer.style.width = '16px'; 
        li.appendChild(spacer);
        li.appendChild(tagSpan);
    }
    return li;
}

// ---- 3. CONVERTERS ROUTER ----
function executeTransform() {
    const formatType = document.getElementById('convertDropdown').value;
    const xmlText = document.getElementById('xmlInput').value;
    
    if (!formatType) {
        if (typeof showToast === "function") showToast("Please select a conversion format from the dropdown.", "error");
        return;
    }

    if(!xmlText) {
        if (typeof showToast === "function") showToast("Please input XML first.", "error");
        return;
    }

    try {
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(xmlText, "text/xml");
        if (xmlDoc.getElementsByTagName("parsererror").length > 0) throw new Error("Fix XML syntax before converting.");
        
        const jsonObj = xmlToJsonParser(xmlDoc.documentElement);
        
        // Handle PDF Preview Specially
        if (formatType === 'pdf') {
            const headerHtml = `<h2 style="color: #004c54; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px; margin-bottom: 20px; font-family: 'Segoe UI', sans-serif;">XML Data Export Report</h2>`;
            const tableHtml = jsonToHtmlTable(jsonObj, true); // true = applies PDF-friendly CSS
            
            document.getElementById('xmlPreviewContainer').innerHTML = `<div style="padding: 20px;">${headerHtml}${tableHtml}</div>`;
            document.getElementById('tabXmlPreview').style.display = 'inline-block';
            
            currentDownloadExtension = 'pdf';
            switchXmlOutputView('preview');
            
            if (typeof showToast === "function") showToast("PDF Preview generated. Click 'Download File' to save.");
            return; 
        }

        // Hide preview tab for normal text outputs
        document.getElementById('tabXmlPreview').style.display = 'none';

        let output = "";
        switch(formatType) {
            case 'json': output = JSON.stringify(jsonObj, null, 4); currentDownloadExtension = 'json'; break;
            case 'csv': output = jsonToDelimited(jsonObj, ","); currentDownloadExtension = 'csv'; break;
            case 'tsv': output = jsonToDelimited(jsonObj, "\t"); currentDownloadExtension = 'tsv'; break;
            case 'excel': output = jsonToDelimited(jsonObj, "\t"); currentDownloadExtension = 'xls'; break;
            case 'yaml': output = jsonToYaml(jsonObj); currentDownloadExtension = 'yaml'; break;
            case 'sql': output = jsonToSql(jsonObj); currentDownloadExtension = 'sql'; break;
            case 'html': output = jsonToHtmlTable(jsonObj, false); currentDownloadExtension = 'html'; break;
            case 'text': output = xmlDoc.documentElement.textContent.replace(/\s+/g, ' ').trim(); currentDownloadExtension = 'txt'; break;
        }

        currentFormattedXmlText = output;
        document.getElementById('xmlOutputText').value = output;
        switchXmlOutputView('text');
        
        if (typeof showToast === "function") showToast(`Successfully converted to ${formatType.toUpperCase()}.`);

    } catch (err) {
        if (typeof showToast === "function") showToast(err.message, "error");
    }
}

// ---- 4. CONVERSION ENGINES ----
function xmlToJsonParser(node) {
    let obj = {};
    if (node.nodeType == 1 && node.attributes.length > 0) {
        obj["@attributes"] = {};
        for (let j = 0; j < node.attributes.length; j++) {
            obj["@attributes"][node.attributes.item(j).nodeName] = node.attributes.item(j).nodeValue;
        }
    } else if (node.nodeType == 3) { 
        obj = node.nodeValue;
    }
    if (node.hasChildNodes()) {
        for(let i = 0; i < node.childNodes.length; i++) {
            const item = node.childNodes.item(i);
            const nodeName = item.nodeName;
            if (typeof(obj[nodeName]) == "undefined") {
                if (nodeName === "#text" && item.nodeValue.trim() === "") continue;
                obj[nodeName] = xmlToJsonParser(item);
            } else {
                if (typeof(obj[nodeName].push) == "undefined") {
                    let old = obj[nodeName];
                    obj[nodeName] = [];
                    obj[nodeName].push(old);
                }
                obj[nodeName].push(xmlToJsonParser(item));
            }
        }
    }
    if (Object.keys(obj).length === 1 && obj["#text"]) return obj["#text"];
    return obj;
}

function jsonToDelimited(json, delimiter) {
    let data = json[Object.keys(json)[0]]; 
    if (!Array.isArray(data)) {
        const arrays = Object.values(data).filter(Array.isArray);
        data = arrays.length > 0 ? arrays[0] : [data];
    }
    if(!data || data.length === 0) return "No tabular data found to convert.";
    
    const getHeaders = (obj) => Object.keys(obj).filter(k => typeof obj[k] !== 'object' || obj[k] === null);
    const headers = getHeaders(data[0] || {});
    
    let result = headers.join(delimiter) + '\n';
    data.forEach(row => {
        result += headers.map(h => {
            let val = (row[h] || '').toString().replace(/"/g, '""');
            return delimiter === ',' ? `"${val}"` : val; 
        }).join(delimiter) + '\n';
    });
    return result;
}

function jsonToYaml(obj, indent = 0) {
    let yaml = '';
    const spaces = '  '.repeat(indent);
    for (const key in obj) {
        if (typeof obj[key] === 'object' && obj[key] !== null) {
            yaml += `${spaces}${key}:\n` + jsonToYaml(obj[key], indent + 1);
        } else {
            yaml += `${spaces}${key}: ${obj[key]}\n`;
        }
    }
    return yaml;
}

function jsonToSql(json) {
    let tableName = Object.keys(json)[0] || 'xml_data';
    let data = json[tableName];
    if (!Array.isArray(data)) {
        const arrays = Object.values(data).filter(Array.isArray);
        data = arrays.length > 0 ? arrays[0] : [data];
    }
    if(!data || data.length === 0) return "-- No tabular data found to convert.";
    
    const headers = Object.keys(data[0]).filter(k => typeof data[0][k] !== 'object');
    let sql = `CREATE TABLE ${tableName} (${headers.map(h => h + ' VARCHAR(255)').join(', ')});\n\n`;
    
    data.forEach(row => {
        let values = headers.map(h => `'${(row[h] || '').toString().replace(/'/g, "''")}'`).join(', ');
        sql += `INSERT INTO ${tableName} (${headers.join(', ')}) VALUES (${values});\n`;
    });
    return sql;
}

function jsonToHtmlTable(json, applyPdfStyles = false) {
    let data = json[Object.keys(json)[0]];
    if (!Array.isArray(data)) {
        const arrays = Object.values(data).filter(Array.isArray);
        data = arrays.length > 0 ? arrays[0] : [data];
    }
    if(!data || data.length === 0) return "<div>No tabular data found to convert.</div>";
    
    const headers = Object.keys(data[0]).filter(k => typeof data[0][k] !== 'object');
    
    const tableStyle = applyPdfStyles ? "border-collapse: collapse; width: 100%; font-size: 14px; text-align: left;" : "border-collapse: collapse; width: 100%;";
    const thStyle = applyPdfStyles ? "padding: 12px 15px; background-color: #004c54; color: #ffffff; border: 1px solid #ddd;" : "padding: 8px; background: #f1f5f9; border: 1px solid #ddd;";
    const tdStyle = applyPdfStyles ? "padding: 12px 15px; border: 1px solid #ddd; color: #333;" : "padding: 8px; border: 1px solid #ddd;";
    
    let html = `<table border='1' style='${tableStyle}'>\n  <thead>\n    <tr>\n`;
    headers.forEach(h => html += `      <th style="${thStyle}">${h}</th>\n`);
    html += "    </tr>\n  </thead>\n  <tbody>\n";
    
    data.forEach((row, index) => {
        const rowBg = (applyPdfStyles && index % 2 === 1) ? "background-color: #f8f9fa;" : "background-color: #ffffff;";
        html += `    <tr style="${rowBg}">\n`;
        headers.forEach(h => html += `      <td style="${tdStyle}">${row[h] || ''}</td>\n`);
        html += "    </tr>\n";
    });
    html += "  </tbody>\n</table>";
    return html;
}

// ---- 5. UI HANDLERS ----
function minifyXml() {
    let xml = document.getElementById('xmlInput').value;
    if(!xml) return;
    const minified = xml.replace(/>\s+</g, '><').trim();
    document.getElementById('xmlOutputText').value = minified;
    currentFormattedXmlText = minified;
    currentDownloadExtension = 'xml';
    
    document.getElementById('tabXmlPreview').style.display = 'none';
    switchXmlOutputView('text');
    if (typeof showToast === "function") showToast("XML successfully minified.");
}

function toggleXmlWrap() {
    isXmlWrapped = !isXmlWrapped;
    const inputTA = document.getElementById('xmlInput');
    const outputTA = document.getElementById('xmlOutputText');
    const btn = document.getElementById('wrapToggleBtn');
    
    const wrapStyle = isXmlWrapped ? 'pre-wrap' : 'pre';
    inputTA.style.whiteSpace = wrapStyle;
    outputTA.style.whiteSpace = wrapStyle;
    
    btn.innerText = isXmlWrapped ? 'Cancel Wrap' : 'Wrap Lines';
}

function handleXmlUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        document.getElementById('xmlInput').value = e.target.result;
        if (typeof showToast === "function") showToast("File loaded successfully.");
    };
    reader.readAsText(file);
}

function prettyPrintXml(xml) {
    let formatted = '';
    let pad = 0;
    xml = xml.replace(/(>)(<)(\/*)/g, '$1\r\n$2$3');
    let lines = xml.split('\r\n');
    for (let i = 0; i < lines.length; i++) {
        let node = lines[i].trim();
        if (!node) continue;
        let indent = 0;
        if (node.match(/.+<\/\w[^>]*>$/)) indent = 0;
        else if (node.match(/^<\/\w/)) { if (pad !== 0) pad -= 1; }
        else if (node.match(/^<\w[^>]*[^\/]>.*$/)) indent = 1;
        else indent = 0;
        formatted += '    '.repeat(pad) + node + '\r\n';
        pad += indent;
    }
    return formatted.trim();
}

function switchXmlOutputView(view) {
    currentXmlOutputMode = view;
    
    // Reset all tabs
    document.getElementById('tabXmlTree').classList.remove('active');
    document.getElementById('tabXmlText').classList.remove('active');
    document.getElementById('tabXmlPreview').classList.remove('active');
    
    // Hide all contents
    document.getElementById('xmlTreeViewer').style.display = 'none';
    document.getElementById('xmlOutputText').style.display = 'none';
    document.getElementById('xmlPreviewContainer').style.display = 'none';
    
    // Show selected
    if (view === 'tree') {
        document.getElementById('tabXmlTree').classList.add('active');
        document.getElementById('xmlTreeViewer').style.display = 'block';
    } else if (view === 'text') {
        document.getElementById('tabXmlText').classList.add('active');
        document.getElementById('xmlOutputText').style.display = 'block';
    } else if (view === 'preview') {
        document.getElementById('tabXmlPreview').classList.add('active');
        document.getElementById('xmlPreviewContainer').style.display = 'block';
    }
}

function copyXmlOutput() {
    const textToCopy = currentXmlOutputMode === 'tree' ? currentFormattedXmlText : document.getElementById("xmlOutputText").value;
    if (!textToCopy && currentXmlOutputMode !== 'preview') {
        if (typeof showToast === "function") showToast("Nothing to copy.", "error");
        return;
    }
    if (currentXmlOutputMode === 'preview') {
        if (typeof showToast === "function") showToast("Cannot copy PDF preview text directly. Please Download.", "error");
        return;
    }
    
    navigator.clipboard.writeText(textToCopy);
    if (typeof showToast === "function") showToast("Output copied to clipboard!");
}

function downloadXml() {
    // Intercept if it's a PDF download
    if (currentDownloadExtension === 'pdf') {
        if (!window.html2pdf) {
            if (typeof showToast === "function") showToast("PDF Library loading. Please try again in a moment.", "error");
            return;
        }

        if (typeof showToast === "function") showToast("Generating PDF File...");
        const element = document.getElementById('xmlPreviewContainer');
        
        const opt = {
            margin:       0.5,
            filename:     'hub_export_report.pdf',
            image:        { type: 'jpeg', quality: 0.98 },
            html2canvas:  { scale: 2, useCORS: true },
            jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' }
        };

        html2pdf().set(opt).from(element).save().then(() => {
            if (typeof showToast === "function") showToast("PDF Download Complete!");
        });
        return;
    }

    // Normal Text/Data Download
    if (!currentFormattedXmlText) { 
        if (typeof showToast === "function") showToast("Data pipeline empty. Run format first.", "error"); 
        return; 
    }
    const blob = new Blob([currentFormattedXmlText], {type: "text/plain"});
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `hub_export.${currentDownloadExtension}`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    if (typeof showToast === "function") showToast(`File downloaded as .${currentDownloadExtension}`);
}

function pasteSampleXml() {
    const sample = `<?xml version="1.0" encoding="UTF-8"?>
<Data>
    <User>
        <ID>1001</ID>
        <Name>Jane Doe</Name>
        <Role>Admin</Role>
        <Status>Active</Status>
    </User>
    <User>
        <ID>1002</ID>
        <Name>John Smith</Name>
        <Role>Developer</Role>
        <Status>Inactive</Status>
    </User>
    <User>
        <ID>1003</ID>
        <Name>Alice Jones</Name>
        <Role>Manager</Role>
        <Status>Active</Status>
    </User>
</Data>`;
    document.getElementById('xmlInput').value = sample;
    if (typeof showToast === "function") showToast("Sample XML loaded.");
}