/* ============================================================
   MD —— 极简 Markdown 渲染器（离线，无依赖）
   支持：标题 / 段落 / 粗斜体 / 删除线 / 行内代码 / 代码块 /
        引用 / 有序无序列表 / 任务列表 / 表格 / 分割线 /
        链接 / 图片 / 自动链接
   ============================================================ */
const MD = (function () {
  const esc = s => String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  /* ---------- 行内 ---------- */
  function inline(src) {
    let s = esc(src);
    const stash = [];
    const keep = html => { stash.push(html); return '\u0001' + (stash.length - 1) + '\u0001'; };

    // 行内代码优先，避免里面的符号被当格式
    s = s.replace(/`([^`\n]+)`/g, (m, c) => keep('<code>' + c + '</code>'));

    // 图片
    s = s.replace(/!\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\s*\)/g,
      (m, alt, url, title) =>
        keep('<img src="' + url + '" alt="' + alt + '"' + (title ? ' title="' + title + '"' : '') + ' loading="lazy">'));

    // 链接
    s = s.replace(/\[([^\]]+)\]\(\s*([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\s*\)/g,
      (m, txt, url, title) =>
        keep('<a href="' + url + '"' + (title ? ' title="' + title + '"' : '') + ' target="_blank" rel="noopener">' + inline(txt) + '</a>'));

    // 裸链接
    s = s.replace(/(^|[\s(（])(https?:\/\/[^\s<)）]+)/g,
      (m, pre, url) => pre + keep('<a href="' + url + '" target="_blank" rel="noopener">' + url + '</a>'));

    // 粗体 / 斜体 / 删除线
    s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/__([^_\n]+)__/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^*\w])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
    s = s.replace(/(^|[^_\w])_([^_\n]+)_(?![\w_])/g, '$1<em>$2</em>');
    s = s.replace(/~~([^~\n]+)~~/g, '<del>$1</del>');

    s = s.replace(/\u0001(\d+)\u0001/g, (m, i) => stash[+i] ?? '');
    return s.replace(/\n/g, '<br>');
  }

  /* ---------- 表格 ---------- */
  const isDelimRow = l => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l) && l.indexOf('|') >= 0;

  function splitRow(line) {
    let t = line.trim();
    if (t.startsWith('|')) t = t.slice(1);
    if (t.endsWith('|')) t = t.slice(0, -1);
    const out = [];
    let cur = '';
    for (let i = 0; i < t.length; i++) {
      if (t[i] === '\\' && t[i + 1] === '|') { cur += '|'; i++; continue; }
      if (t[i] === '|') { out.push(cur.trim()); cur = ''; continue; }
      cur += t[i];
    }
    out.push(cur.trim());
    return out;
  }

  function table(lines, i) {
    const head = splitRow(lines[i]);
    const aligns = splitRow(lines[i + 1]).map(c => {
      const l = c.startsWith(':'), r = c.endsWith(':');
      return l && r ? 'center' : r ? 'right' : l ? 'left' : '';
    });
    let j = i + 2;
    const body = [];
    while (j < lines.length && lines[j].trim() && lines[j].indexOf('|') >= 0) {
      body.push(splitRow(lines[j]));
      j++;
    }
    const al = k => aligns[k] ? ' style="text-align:' + aligns[k] + '"' : '';
    let h = '<div class="tbl"><table><thead><tr>';
    head.forEach((c, k) => { h += '<th' + al(k) + '>' + inline(c) + '</th>'; });
    h += '</tr></thead><tbody>';
    body.forEach(r => {
      h += '<tr>';
      head.forEach((_, k) => { h += '<td' + al(k) + '>' + inline(r[k] || '') + '</td>'; });
      h += '</tr>';
    });
    h += '</tbody></table></div>';
    return { html: h, next: j };
  }

  /* ---------- 列表 ---------- */
  const RE_ITEM = /^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/;

  function listBlock(lines, start) {
    const first = lines[start].match(RE_ITEM);
    const baseIndent = first[1].length;
    const ordered = /\d/.test(first[2]);
    const startNum = ordered ? parseInt(first[2], 10) : 1;
    const items = [];
    let i = start;
    let loose = false;

    while (i < lines.length) {
      const line = lines[i];
      if (!line.trim()) {
        let j = i + 1;
        while (j < lines.length && !lines[j].trim()) j++;
        if (j >= lines.length) break;
        const nm = lines[j].match(RE_ITEM);
        if (!nm || nm[1].length !== baseIndent) break;
        if (/\d/.test(nm[2]) !== ordered) break;
        loose = true;
        i = j;
        continue;
      }
      const m = line.match(RE_ITEM);
      if (!m) break;
      if (m[1].length !== baseIndent) break;
      if (/\d/.test(m[2]) !== ordered) break;

      const markerW = m[1].length + m[2].length + 1;
      const buf = [m[3]];
      i++;
      while (i < lines.length) {
        const l = lines[i];
        if (!l.trim()) {
          let j = i + 1;
          while (j < lines.length && !lines[j].trim()) j++;
          if (j >= lines.length) break;
          const nm = lines[j].match(RE_ITEM);
          const deeper = nm ? nm[1].length > baseIndent : /^\s{2,}\S/.test(lines[j]);
          if (!deeper) break;
          buf.push('');
          i++;
          continue;
        }
        if (/^\s*/.exec(l)[0].length < markerW - 1) break;
        buf.push(l.replace(new RegExp('^\\s{0,' + markerW + '}'), ''));
        i++;
      }
      items.push(buf);
    }

    const rendered = items.map(b => {
      let box = '';
      let src = b;
      if (/^\[[ xX]\]\s/.test(b[0])) {
        const done = /^\[[xX]\]/.test(b[0]);
        box = '<input type="checkbox" disabled' + (done ? ' checked' : '') + '>';
        src = [b[0].replace(/^\[[ xX]\]\s*/, '')].concat(b.slice(1));
      }
      const inner = blocks(src);
      let content = inner;
      if (!loose) {
        const mm = inner.match(/^<p>([\s\S]*)<\/p>$/);
        if (mm && mm[1].indexOf('</p>') < 0) content = mm[1];
      }
      return { box, content };
    });

    const isTask = rendered.length > 0 && rendered.every(r => r.box);
    let html = ordered
      ? '<ol' + (startNum !== 1 ? ' start="' + startNum + '"' : '') + '>'
      : (isTask ? '<ul class="task">' : '<ul>');
    rendered.forEach(r => {
      html += '<li>' + (r.box ? r.box + ' ' : '') + r.content + '</li>';
    });
    html += ordered ? '</ol>' : '</ul>';
    return { html, next: i };
  }

  /* ---------- 块级 ---------- */
  let HID = 0;
  let HEAD = [];

  function blocks(lines) {
    let out = '';
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      const t = line.trim();

      if (!t) { i++; continue; }

      // 代码块
      const fence = t.match(/^(```|~~~)\s*([\w+#-]*)\s*$/);
      if (fence) {
        const mark = fence[1];
        const lang = fence[2];
        const buf = [];
        i++;
        while (i < lines.length && !lines[i].trim().startsWith(mark)) { buf.push(lines[i]); i++; }
        i++;
        out += '<pre><code' + (lang ? ' class="lang-' + esc(lang) + '"' : '') + '>' + esc(buf.join('\n')) + '</code></pre>';
        continue;
      }

      // 标题
      const h = t.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/);
      if (h) {
        const lv = h[1].length;
        const id = 'h' + (HID++);
        HEAD.push({ level: lv, text: h[2].replace(/[*_`~]/g, ''), id });
        out += '<h' + lv + ' id="' + id + '">' + inline(h[2]) + '</h' + lv + '>';
        i++;
        continue;
      }

      // 分隔线
      if (/^([-*_])\s*(\1\s*){2,}$/.test(t)) { out += '<hr>'; i++; continue; }

      // 引用
      if (/^>\s?/.test(t)) {
        const buf = [];
        while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
          buf.push(lines[i].replace(/^\s*>\s?/, ''));
          i++;
        }
        out += '<blockquote>' + blocks(buf) + '</blockquote>';
        continue;
      }

      // 表格
      if (t.indexOf('|') >= 0 && i + 1 < lines.length && isDelimRow(lines[i + 1])) {
        const r = table(lines, i);
        out += r.html;
        i = r.next;
        continue;
      }

      // 列表
      if (RE_ITEM.test(line)) {
        const r = listBlock(lines, i);
        out += r.html;
        i = r.next;
        continue;
      }

      // 段落：吃到空行或下一个块起始
      const buf = [t];
      i++;
      while (i < lines.length) {
        const l = lines[i];
        if (!l.trim()) break;
        if (/^(#{1,6})\s/.test(l.trim())) break;
        if (/^(```|~~~)/.test(l.trim())) break;
        if (/^>\s?/.test(l.trim())) break;
        if (RE_ITEM.test(l)) break;
        if (/^([-*_])\s*(\1\s*){2,}$/.test(l.trim())) break;
        if (l.trim().indexOf('|') >= 0 && i + 1 < lines.length && isDelimRow(lines[i + 1])) break;
        buf.push(l.trim());
        i++;
      }
      out += '<p>' + inline(buf.join('\n')) + '</p>';
    }
    return out;
  }

  /* 按源码行抽标题，带行号，供大纲跳转用（跳过代码块和 front matter） */
  function scanHeadings(lines) {
    const out = [];
    let fence = null, fm = false;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (i === 0 && /^---\s*$/.test(line)) { fm = true; continue; }
      if (fm) { if (/^---\s*$/.test(line)) fm = false; continue; }
      const f = line.match(/^\s*(```+|~~~+)/);
      if (fence) { if (f && line.trim().startsWith(fence)) fence = null; continue; }
      if (f) { fence = f[1].slice(0, 3); continue; }
      const m = line.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/);
      if (m) out.push({ level: m[1].length, text: m[2].replace(/[*_`~]/g, ''), line: i, id: 'h' + out.length });
    }
    return out;
  }

  /* ---------- 对外 ---------- */
  function render(src) {
    HID = 0;
    HEAD = [];
    const text = String(src || '').replace(/\r\n?/g, '\n').replace(/\t/g, '    ');
    const lines = text.split('\n');
    const html = blocks(lines);
    return { html, headings: scanHeadings(lines) };
  }

  function outline(src) {
    const out = [];
    String(src || '').split('\n').forEach(line => {
      const m = line.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/);
      if (m) out.push({ level: m[1].length, text: m[2].replace(/[*_`~]/g, ''), line: 0 });
    });
    return out;
  }

  function plain(src) {
    return String(src || '')
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/`[^`]*`/g, ' ')
      .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/[#>*_~\-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /* 统计：中文字 + 英文单词 + 行数 */
  function count(src) {
    const s = String(src || '');
    const cn = (s.match(/[\u4e00-\u9fa5]/g) || []).length;
    const en = (s.replace(/[\u4e00-\u9fa5]/g, ' ').match(/[A-Za-z0-9_\u00c0-\u024f]+/g) || []).length;
    return {
      cn, en, words: cn + en,
      chars: s.length,
      lines: s ? s.split('\n').length : 0
    };
  }

  return { render, outline, plain, count, inline, esc };
})();
