const fs = require('fs');
const path = require('path');

const ch4Path = path.join(__dirname, '..', 'AquaStat_Chapter_4_Results_and_Discussion.md');
const ch5Path = path.join(__dirname, '..', 'AquaStat_Chapter_5_Conclusions_and_Recommendations.md');
const outHtmlPath = path.join(__dirname, '..', 'AquaStat_Chapters_4_and_5_Printable.html');

const ch4Md = fs.readFileSync(ch4Path, 'utf8');
const ch5Md = fs.readFileSync(ch5Path, 'utf8');

function markdownToHtml(md) {
  const lines = md.split('\n');
  let html = '';
  let inTable = false;
  let tableHeaderParsed = false;
  let inCode = false;

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];

    // Code blocks
    if (line.trim().startsWith('```')) {
      if (inCode) {
        html += '</pre>\n';
        inCode = false;
      } else {
        html += '<pre class="code-block">';
        inCode = true;
      }
      continue;
    }
    if (inCode) {
      html += line.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') + '\n';
      continue;
    }

    // Tables
    if (line.trim().startsWith('|') && line.trim().endsWith('|')) {
      if (!inTable) {
        html += '<div class="table-container"><table>\n';
        inTable = true;
        tableHeaderParsed = false;
      }

      // Check if separator line
      if (line.includes('---')) {
        continue;
      }

      const cells = line.split('|').slice(1, -1).map(c => c.trim());
      if (!tableHeaderParsed) {
        html += '<thead><tr>' + cells.map(c => `<th>${formatInline(c)}</th>`).join('') + '</tr></thead>\n<tbody>\n';
        tableHeaderParsed = true;
      } else {
        html += '<tr>' + cells.map(c => `<td>${formatInline(c)}</td>`).join('') + '</tr>\n';
      }
      continue;
    } else if (inTable) {
      html += '</tbody></table></div>\n';
      inTable = false;
    }

    // Headings
    if (line.startsWith('# ')) {
      html += `<h1>${formatInline(line.slice(2))}</h1>\n`;
      continue;
    }
    if (line.startsWith('## ')) {
      html += `<h2>${formatInline(line.slice(3))}</h2>\n`;
      continue;
    }
    if (line.startsWith('### ')) {
      html += `<h3>${formatInline(line.slice(4))}</h3>\n`;
      continue;
    }
    if (line.startsWith('#### ')) {
      html += `<h4>${formatInline(line.slice(5))}</h4>\n`;
      continue;
    }

    // Horizontal Rule
    if (line.trim() === '---') {
      html += '<hr />\n';
      continue;
    }

    // Lists
    if (line.trim().startsWith('- ')) {
      html += `<ul><li>${formatInline(line.trim().slice(2))}</li></ul>\n`;
      continue;
    }
    const numMatch = line.trim().match(/^(\d+)\.\s+(.*)$/);
    if (numMatch) {
      html += `<ol start="${numMatch[1]}"><li>${formatInline(numMatch[2])}</li></ol>\n`;
      continue;
    }

    // Empty line
    if (!line.trim()) {
      continue;
    }

    // Paragraph
    html += `<p>${formatInline(line)}</p>\n`;
  }

  if (inTable) {
    html += '</tbody></table></div>\n';
  }
  if (inCode) {
    html += '</pre>\n';
  }

  return html;
}

function formatInline(text) {
  return text
    // Math formulas
    .replace(/\$([^\$]+)\$/g, '<span class="math"><em>$1</em></span>')
    // Bold
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    // Italic
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    // Inline code
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}

const ch4Html = markdownToHtml(ch4Md);
const ch5Html = markdownToHtml(ch5Md);

const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AquaStat - Chapter 4 & 5 Manuscript (TCWD Capstone)</title>
  <style>
    :root {
      --primary: #0038A8;
      --primary-dark: #002366;
      --text: #1E293B;
      --text-muted: #64748B;
      --border: #E2E8F0;
      --bg: #F8FAFC;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Times New Roman', Times, serif;
      font-size: 12pt;
      line-height: 1.6;
      color: var(--text);
      background: var(--bg);
      padding: 2rem 1rem;
    }
    .action-bar {
      position: sticky;
      top: 1rem;
      z-index: 100;
      max-width: 900px;
      margin: 0 auto 1.5rem auto;
      background: #FFFFFF;
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 0.75rem 1.25rem;
      box-shadow: 0 4px 12px rgba(0,0,0,0.08);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      font-family: system-ui, -apple-system, sans-serif;
    }
    .action-title {
      font-weight: 700;
      font-size: 0.875rem;
      color: var(--primary-dark);
    }
    .btn-group {
      display: flex;
      gap: 0.5rem;
      flex-wrap: wrap;
    }
    .btn {
      padding: 0.45rem 0.9rem;
      border-radius: 6px;
      font-size: 0.8125rem;
      font-weight: 600;
      cursor: pointer;
      border: none;
      transition: all 0.2s;
    }
    .btn-primary {
      background: var(--primary);
      color: #fff;
    }
    .btn-primary:hover { background: var(--primary-dark); }
    .btn-outline {
      background: #fff;
      color: var(--text);
      border: 1px solid var(--border);
    }
    .btn-outline:hover { background: #F1F5F9; border-color: #CBD5E1; }
    .paper-container {
      max-width: 900px;
      margin: 0 auto;
      background: #FFFFFF;
      border: 1px solid var(--border);
      box-shadow: 0 10px 25px rgba(0,0,0,0.05);
      border-radius: 8px;
      padding: 3.5rem 3rem;
    }
    h1 {
      font-size: 18pt;
      text-align: center;
      margin-top: 2rem;
      margin-bottom: 1.25rem;
      color: #0F172A;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    h2 {
      font-size: 14pt;
      margin-top: 2rem;
      margin-bottom: 0.75rem;
      color: #1E293B;
      border-bottom: 1.5px solid var(--border);
      padding-bottom: 0.3rem;
    }
    h3 {
      font-size: 12.5pt;
      margin-top: 1.5rem;
      margin-bottom: 0.5rem;
      color: #334155;
    }
    h4 {
      font-size: 12pt;
      font-style: italic;
      margin-top: 1rem;
      margin-bottom: 0.4rem;
      color: #475569;
    }
    p {
      margin-bottom: 1rem;
      text-align: justify;
      text-indent: 2rem;
    }
    ul, ol {
      margin-left: 2.5rem;
      margin-bottom: 1rem;
    }
    li {
      margin-bottom: 0.4rem;
    }
    hr {
      border: 0;
      border-top: 1px solid #CBD5E1;
      margin: 2.5rem 0;
    }
    .table-container {
      overflow-x: auto;
      margin: 1.5rem 0;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 10.5pt;
      margin: 0.5rem 0;
    }
    th, td {
      border: 1px solid #94A3B8;
      padding: 0.5rem 0.65rem;
      text-align: left;
      vertical-align: top;
    }
    th {
      background-color: #F1F5F9;
      font-weight: bold;
      color: #0F172A;
    }
    .code-block {
      background: #F8FAFC;
      border: 1px solid #CBD5E1;
      border-radius: 6px;
      padding: 1rem;
      font-family: 'Courier New', Courier, monospace;
      font-size: 10pt;
      overflow-x: auto;
      margin: 1.25rem 0;
      white-space: pre;
    }
    code {
      font-family: 'Courier New', Courier, monospace;
      background: #F1F5F9;
      padding: 0.1rem 0.3rem;
      border-radius: 4px;
      font-size: 10.5pt;
    }
    .chapter-divider {
      page-break-before: always;
      margin-top: 4rem;
      padding-top: 2rem;
      border-top: 2px dashed #94A3B8;
    }
    @media print {
      body { background: #fff; padding: 0; }
      .action-bar { display: none !important; }
      .paper-container { box-shadow: none; border: none; padding: 0; max-width: 100%; }
      .chapter-divider { page-break-before: always; border-top: none; }
    }
  </style>
</head>
<body>

  <div class="action-bar">
    <div class="action-title">📄 AquaStat Manuscript (Chapters 4 & 5 Complete)</div>
    <div class="btn-group">
      <button class="btn btn-outline" onclick="copySection('ch4-content', 'Chapter 4 copied to clipboard! Paste directly into Google Docs.')">📋 Copy Chapter 4</button>
      <button class="btn btn-outline" onclick="copySection('ch5-content', 'Chapter 5 copied to clipboard! Paste directly into Google Docs.')">📋 Copy Chapter 5</button>
      <button class="btn btn-primary" onclick="window.print()">🖨️ Download / Save as PDF</button>
    </div>
  </div>

  <div class="paper-container">
    <div id="ch4-content">
      ${ch4Html}
    </div>

    <div class="chapter-divider" id="ch5-content">
      ${ch5Html}
    </div>
  </div>

  <script>
    function copySection(elementId, successMsg) {
      const el = document.getElementById(elementId);
      const range = document.createRange();
      range.selectNode(el);
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
      try {
        document.execCommand('copy');
        alert(successMsg);
      } catch (err) {
        alert('Please manually select and copy the text.');
      }
      window.getSelection().removeAllRanges();
    }
  </script>
</body>
</html>`;

fs.writeFileSync(outHtmlPath, fullHtml, 'utf8');
console.log('Successfully generated HTML manuscript at:', outHtmlPath);
