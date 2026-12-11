(() => {
  window.__ch_textdoc?.destroy?.();

  let crcTable = null;
  const crc32 = (bytes) => {
    if (!crcTable) {
      crcTable = [];
      for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        crcTable.push(c >>> 0);
      }
    }
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  };
  const buildStoreZip = (entries) => {
    const encoder = new TextEncoder();
    const locals = [];
    const centrals = [];
    let offset = 0;
    entries.forEach((entry) => {
      const name = encoder.encode(entry.name);
      const crc = crc32(entry.data);
      const size = entry.data.length;
      const local = new Uint8Array(30 + name.length + size);
      const lv = new DataView(local.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true);
      lv.setUint16(12, 33, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, size, true);
      lv.setUint32(22, size, true);
      lv.setUint16(26, name.length, true);
      local.set(name, 30);
      local.set(entry.data, 30 + name.length);
      const central = new Uint8Array(46 + name.length);
      const cv = new DataView(central.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(14, 33, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, size, true);
      cv.setUint32(24, size, true);
      cv.setUint16(28, name.length, true);
      cv.setUint32(42, offset, true);
      central.set(name, 46);
      locals.push(local);
      centrals.push(central);
      offset += local.length;
    });
    const centralSize = centrals.reduce((sum, part) => sum + part.length, 0);
    const end = new Uint8Array(22);
    const ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    const out = new Uint8Array(offset + centralSize + end.length);
    let at = 0;
    [...locals, ...centrals, end].forEach((part) => {
      out.set(part, at);
      at += part.length;
    });
    return out;
  };

  const BLOCK_TAGS = new Set([
    'address', 'article', 'aside', 'blockquote', 'dd', 'details', 'div', 'dl', 'dt', 'fieldset',
    'figcaption', 'figure', 'footer', 'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'hr',
    'li', 'main', 'nav', 'ol', 'p', 'pre', 'section', 'table', 'tbody', 'thead', 'tfoot', 'tr',
    'td', 'th', 'ul', 'caption', 'summary',
  ]);
  const SKIP_TAGS = new Set([
    'script', 'style', 'noscript', 'template', 'nav', 'header', 'footer', 'aside', 'form', 'button',
    'iframe', 'svg', 'canvas', 'video', 'audio', 'select', 'input', 'textarea', 'object', 'embed',
    'dialog', 'menu',
  ]);
  const JUNK_ROLES = /^(navigation|banner|contentinfo|complementary|search|dialog|alertdialog|menu|menubar)$/i;
  const JUNK_NAMES =
    /(^|[\s_-])(cookie|consent|banner|advert|ads?|adv|promo|sponsor|share|sharing|social|subscribe|newsletter|sidebar|breadcrumbs?|related|popup|modal|paywall|comment-form|toolbar)([\s_-]|$)/i;

  const isJunkElement = (el) => {
    const tag = el.tagName.toLowerCase();
    if (SKIP_TAGS.has(tag)) return true;
    if ([...el.attributes].some((attr) => attr.name.startsWith('data-ch'))) return true;
    if (el.hidden || el.getAttribute('aria-hidden') === 'true') return true;
    const role = el.getAttribute('role') || '';
    if (JUNK_ROLES.test(role)) return true;
    const names = (typeof el.className === 'string' ? el.className : '') + ' ' + (el.id || '');
    if (names.trim() && JUNK_NAMES.test(names)) return true;
    const view = el.ownerDocument.defaultView;
    if (view) {
      const style = view.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') return true;
    }
    return false;
  };

  const goodHref = (a) => {
    const raw = a.getAttribute('href') || '';
    if (!raw || raw.startsWith('#') || /^javascript:/i.test(raw)) return undefined;
    const full = a.href || raw;
    return /^(https?:|mailto:)/i.test(full) ? full : undefined;
  };

  const tidyRuns = (runs) => {
    const merged = [];
    runs.forEach((run) => {
      const last = merged[merged.length - 1];
      if (last && last.href === run.href && !!last.bold === !!run.bold && !!last.italic === !!run.italic && run.text !== '\n' && last.text !== '\n') {
        last.text += run.text;
      } else {
        merged.push({ ...run });
      }
    });
    merged.forEach((run, index) => {
      if (run.text === '\n') return;
      run.text = run.text.replace(/ {2,}/g, ' ');
      const prev = merged[index - 1];
      if ((!prev || prev.text === '\n' || prev.text.endsWith(' ')) && run.text.startsWith(' ')) run.text = run.text.slice(1);
    });
    while (merged.length && (merged[0].text === '\n' || !merged[0].text.trim())) merged.shift();
    while (merged.length && (merged[merged.length - 1].text === '\n' || !merged[merged.length - 1].text.trim())) merged.pop();
    if (merged.length) {
      const last = merged[merged.length - 1];
      last.text = last.text.replace(/\s+$/, '');
    }
    return merged.filter((run) => run.text.length > 0);
  };

  const collectRuns = (nodes, skipNested) => {
    const out = [];
    const visit = (node, href, bold, italic) => {
      if (node.nodeType === 3) {
        const text = (node.nodeValue || '').replace(/\s+/g, ' ');
        if (text) out.push({ text, href, bold: bold || undefined, italic: italic || undefined });
        return;
      }
      if (node.nodeType !== 1) return;
      const el = node;
      const tag = el.tagName.toLowerCase();
      if (isJunkElement(el)) return;
      if (skipNested && (tag === 'ul' || tag === 'ol')) return;
      if (tag === 'br') {
        out.push({ text: '\n' });
        return;
      }
      if (tag === 'img') return;
      const nextHref = tag === 'a' ? goodHref(el) || href : href;
      const nextBold = bold || tag === 'b' || tag === 'strong';
      const nextItalic = italic || tag === 'i' || tag === 'em';
      const edge = BLOCK_TAGS.has(tag);
      if (edge) out.push({ text: ' ' });
      el.childNodes.forEach((child) => visit(child, nextHref, nextBold, nextItalic));
      if (edge) out.push({ text: ' ' });
    };
    nodes.forEach((node) => visit(node, undefined, false, false));
    return tidyRuns(out);
  };

  const blockText = (block) =>
    block.type === 'img' ? block.alt || '' : block.runs.map((run) => (run.text === '\n' ? ' ' : run.text)).join('').trim();

  const JUNK_PICTURE = /(pixel|spacer|tracking|1x1|blank\.gif|counter|beacon)/i;
  const imageBlock = (img) => {
    const lazy = img.getAttribute('data-src') || img.getAttribute('data-lazy-src') || img.getAttribute('data-original') || '';
    const current = img.currentSrc || img.src || '';
    let src = current;
    if (lazy && (!current || (current.startsWith('data:') && current.length < 200))) {
      try {
        src = new URL(lazy, img.baseURI).href;
      } catch {
        src = lazy;
      }
    }
    if (!src || (src.startsWith('data:') && !src.startsWith('data:image/')) || JUNK_PICTURE.test(src)) return null;
    const width = img.naturalWidth || Number(img.getAttribute('width')) || 0;
    const height = img.naturalHeight || Number(img.getAttribute('height')) || 0;
    if (width && height && width < 48 && height < 48) return null;
    return { type: 'img', runs: [], src, alt: (img.getAttribute('alt') || '').trim() };
  };
  const junkBetween = (node, stop) => {
    for (let at = node; at && at !== stop; at = at.parentElement) {
      if (isJunkElement(at)) return true;
    }
    return false;
  };
  const imagesIn = (nodes) => {
    const out = [];
    nodes.forEach((node) => {
      if (node.nodeType !== 1) return;
      if (isJunkElement(node)) return;
      if (node.tagName.toLowerCase() === 'img') out.push(node);
      else node.querySelectorAll('img').forEach((img) => !junkBetween(img, node) && out.push(img));
    });
    return out;
  };
  const sniffImage = (b) => {
    if (b.length > 24 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) {
      const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
      return { ext: 'png', width: view.getUint32(16), height: view.getUint32(20) };
    }
    if (b.length > 10 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) {
      return { ext: 'gif', width: b[6] | (b[7] << 8), height: b[8] | (b[9] << 8) };
    }
    if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
      let at = 2;
      while (at + 9 < b.length) {
        if (b[at] !== 0xff) {
          at++;
          continue;
        }
        const marker = b[at + 1];
        const size = (b[at + 2] << 8) | b[at + 3];
        if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
          return { ext: 'jpeg', height: (b[at + 5] << 8) | b[at + 6], width: (b[at + 7] << 8) | b[at + 8] };
        }
        at += 2 + size;
      }
    }
    return null;
  };

  const isBlockChild = (node) => node.nodeType === 1 && BLOCK_TAGS.has(node.tagName.toLowerCase());

  const blocksFromElement = (rootEl, keep) => {
    const out = [];
    const push = (source, block) => {
      if (block.type !== 'img' && (!block.runs.length || !blockText(block))) return;
      if (keep && !keep(source)) return;
      out.push(block);
    };
    const pushImages = (nodes) => {
      imagesIn(nodes).forEach((img) => {
        const block = imageBlock(img);
        if (block) push(img, block);
      });
    };
    const flushInline = (parent, nodes) => {
      if (!nodes.length) return;
      push(parent, { type: 'p', runs: collectRuns(nodes, false) });
      pushImages(nodes);
      nodes.length = 0;
    };
    const walkList = (list, depth) => {
      const ordered = list.tagName.toLowerCase() === 'ol';
      let index = 0;
      [...list.children].forEach((child) => {
        if (child.tagName.toLowerCase() !== 'li' || isJunkElement(child)) return;
        index++;
        push(child, { type: 'li', runs: collectRuns([...child.childNodes], true), ordered, index, depth });
        [...child.children].forEach((inner) => {
          const tag = inner.tagName.toLowerCase();
          if (tag === 'ul' || tag === 'ol') walkList(inner, depth + 1);
        });
      });
    };
    const walk = (el) => {
      if (isJunkElement(el)) return;
      const tag = el.tagName.toLowerCase();
      const heading = tag.match(/^h([1-6])$/);
      if (heading) {
        const level = Math.min(3, Number(heading[1]));
        push(el, { type: 'h' + level, runs: collectRuns([...el.childNodes], false) });
        return;
      }
      if (tag === 'ul' || tag === 'ol') {
        walkList(el, 0);
        return;
      }
      if (tag === 'pre') {
        const text = (el.textContent || '').replace(/\s+$/, '');
        push(el, { type: 'pre', runs: text ? [{ text }] : [] });
        return;
      }
      if (tag === 'tr') {
        const runs = [];
        [...el.children].forEach((cell) => {
          if (isJunkElement(cell)) return;
          const cellRuns = collectRuns([...cell.childNodes], false);
          if (!cellRuns.length) return;
          if (runs.length) runs.push({ text: ' · ' });
          runs.push(...cellRuns);
        });
        push(el, { type: 'p', runs: tidyRuns(runs) });
        return;
      }
      if (tag === 'hr') return;
      if (tag === 'img') {
        pushImages([el]);
        return;
      }
      const hasBlock = [...el.childNodes].some((node) => isBlockChild(node) && !isJunkElement(node));
      if (!hasBlock) {
        push(el, { type: tag === 'blockquote' ? 'quote' : 'p', runs: collectRuns([...el.childNodes], false) });
        pushImages([...el.childNodes]);
        return;
      }
      const pending = [];
      el.childNodes.forEach((node) => {
        if (isBlockChild(node)) {
          flushInline(el, pending);
          walk(node);
        } else {
          pending.push(node);
        }
      });
      flushInline(el, pending);
    };
    walk(rootEl);
    return out;
  };

  const paragraphWeight = (el) => {
    let score = 0;
    el.querySelectorAll('p, li, h2, h3, pre, blockquote, tr').forEach((node) => {
      score += Math.min(400, (node.textContent || '').trim().length);
    });
    return score;
  };
  const pickMainContent = (doc) => {
    const articles = [...doc.querySelectorAll('article')].filter((el) => !isJunkElement(el));
    if (articles.length === 1) return articles[0];
    if (articles.length > 1) {
      const box = articles[0].parentElement;
      if (box && articles.every((el) => el.parentElement === box)) return box;
    }
    const main = doc.querySelector('main, [role="main"]');
    if (main && !isJunkElement(main)) return main;
    let best = doc.body;
    const total = paragraphWeight(doc.body) || 1;
    doc.body.querySelectorAll('div, section').forEach((el) => {
      if (!best.contains(el) || isJunkElement(el)) return;
      if (paragraphWeight(el) >= total * 0.7) best = el;
    });
    return best;
  };

  const countLinks = (blocks) => {
    const seen = new Set();
    blocks.forEach((block) => block.runs.forEach((run) => run.href && seen.add(run.href)));
    return seen.size;
  };
  const isHeading = (block) => block.type === 'h1' || block.type === 'h2' || block.type === 'h3';
  const hasEnoughHeadingsForToc = (blocks) => blocks.filter(isHeading).length >= 3;
  const safeFileName = (title, fallback) => {
    const clean = String(title || '')
      .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 80)
      .trim();
    return clean || fallback || 'document';
  };
  const escapeXml = (text) =>
    String(text)
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const LINK_TYPE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink';
  const IMAGE_TYPE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image';
  const WP = 'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing';
  const A = 'http://schemas.openxmlformats.org/drawingml/2006/main';
  const PIC = 'http://schemas.openxmlformats.org/drawingml/2006/picture';
  const EMU_PER_PX = 9525;
  const PAGE_WIDTH_PX = 640;
  const STYLE_OF = { h1: 'Heading1', h2: 'Heading2', h3: 'Heading3', p: 'Normal', li: 'ListParagraph', quote: 'Quote', pre: 'Code' };

  const pictureXml = (id, n, image, alt) => {
    const scale = image.width > PAGE_WIDTH_PX ? PAGE_WIDTH_PX / image.width : 1;
    const cx = Math.max(1, Math.round(image.width * scale * EMU_PER_PX));
    const cy = Math.max(1, Math.round(image.height * scale * EMU_PER_PX));
    return (
      '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/>' +
      '<wp:docPr id="' + n + '" name="Picture ' + n + '" descr="' + escapeXml(alt) + '"/>' +
      '<wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>' +
      '<a:graphic><a:graphicData uri="' + PIC + '"><pic:pic><pic:nvPicPr><pic:cNvPr id="' + n + '" name="image' + n + '"/><pic:cNvPicPr/></pic:nvPicPr>' +
      '<pic:blipFill><a:blip r:embed="' + id + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
      '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>' +
      '</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>'
    );
  };

  const buildDocumentXml = (blocks, opts, images) => {
    const pictures = images || {};
    const media = [];
    const links = [];
    const linkId = (href) => {
      let index = links.indexOf(href);
      if (index < 0) {
        links.push(href);
        index = links.length - 1;
      }
      return 'rIdL' + (index + 1);
    };
    const runXml = (run, linkStyle) => {
      if (run.text === '\n') return '<w:r><w:br/></w:r>';
      const props =
        (linkStyle ? '<w:rStyle w:val="Hyperlink"/>' : '') + (run.bold ? '<w:b/>' : '') + (run.italic ? '<w:i/>' : '');
      const body = run.text
        .split('\n')
        .map((line, index) => (index ? '<w:br/>' : '') + '<w:t xml:space="preserve">' + escapeXml(line) + '</w:t>')
        .join('');
      return '<w:r>' + (props ? '<w:rPr>' + props + '</w:rPr>' : '') + body + '</w:r>';
    };
    const runsXml = (runs) =>
      runs
        .map((run) =>
          run.href
            ? '<w:hyperlink r:id="' + linkId(run.href) + '" w:history="1">' + runXml(run, true) + '</w:hyperlink>'
            : runXml(run),
        )
        .join('');
    const para = (style, inner, extra) =>
      '<w:p><w:pPr><w:pStyle w:val="' + style + '"/>' + (extra || '') + '</w:pPr>' + inner + '</w:p>';

    const parts = [];
    parts.push(para('Title', runXml({ text: opts.title || 'Документ' })));
    if (opts.source) {
      parts.push(para('Normal', runXml({ text: 'Источник: ' }) + runsXml([{ text: opts.source, href: opts.source }])));
    }
    const headings = blocks.map((block, index) => ({ block, index })).filter(({ block }) => isHeading(block));
    if (opts.toc && headings.length) {
      parts.push(para('TOCHeading', runXml({ text: 'Оглавление' })));
      headings.forEach(({ block, index }) => {
        const depth = Number(block.type.slice(1)) - 1;
        parts.push(
          para(
            'Normal',
            '<w:hyperlink w:anchor="_ch' + index + '" w:history="1">' + runXml({ text: blockText(block) }, true) + '</w:hyperlink>',
            '<w:ind w:left="' + depth * 360 + '"/>',
          ),
        );
      });
    }
    blocks.forEach((block, index) => {
      const style = STYLE_OF[block.type];
      if (block.type === 'img') {
        const image = block.src ? pictures[block.src] : undefined;
        if (!image) return;
        let entry = media.find((item) => item.src === block.src);
        if (!entry) {
          const n = media.length + 1;
          entry = { src: block.src, id: 'rIdImg' + n, file: 'media/image' + n + '.' + image.ext };
          media.push(entry);
        }
        parts.push(para('Normal', pictureXml(entry.id, index + 1, image, block.alt || ''), '<w:jc w:val="center"/>'));
        return;
      }
      if (isHeading(block)) {
        parts.push(
          para(
            style,
            '<w:bookmarkStart w:id="' + index + '" w:name="_ch' + index + '"/>' + runsXml(block.runs) + '<w:bookmarkEnd w:id="' + index + '"/>',
          ),
        );
        return;
      }
      if (block.type === 'li') {
        const depth = block.depth || 0;
        const marker = block.ordered ? (block.index || 1) + '. ' : '• ';
        parts.push(
          para(style, runXml({ text: marker }) + runsXml(block.runs), '<w:ind w:left="' + 360 * (depth + 1) + '" w:hanging="360"/>'),
        );
        return;
      }
      parts.push(para(style, runsXml(block.runs)));
    });
    const sect =
      '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="709" w:footer="709" w:gutter="0"/></w:sectPr>';
    const xml =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:document xmlns:w="' + W + '" xmlns:r="' + R + '" xmlns:wp="' + WP + '" xmlns:a="' + A + '" xmlns:pic="' + PIC + '"><w:body>' +
      parts.join('') + sect + '</w:body></w:document>';
    return { xml, links, media };
  };

  const STYLES_XML =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<w:styles xmlns:w="' + W + '">' +
    '<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="ru-RU"/></w:rPr></w:rPrDefault>' +
    '<w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
    '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>' +
    '<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="240"/></w:pPr><w:rPr><w:b/><w:sz w:val="40"/><w:szCs w:val="40"/></w:rPr></w:style>' +
    '<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="360" w:after="120"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="32"/><w:szCs w:val="32"/></w:rPr></w:style>' +
    '<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="120"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr></w:style>' +
    '<w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="200" w:after="80"/><w:outlineLvl w:val="2"/></w:pPr><w:rPr><w:b/><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr></w:style>' +
    '<w:style w:type="paragraph" w:styleId="TOCHeading"><w:name w:val="TOC Heading"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:rPr><w:b/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr></w:style>' +
    '<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="60"/></w:pPr></w:style>' +
    '<w:style w:type="paragraph" w:styleId="Quote"><w:name w:val="Quote"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:left="567"/></w:pPr><w:rPr><w:i/><w:color w:val="555555"/></w:rPr></w:style>' +
    '<w:style w:type="paragraph" w:styleId="Code"><w:name w:val="Code"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="0"/></w:pPr><w:rPr><w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/><w:sz w:val="20"/><w:szCs w:val="20"/></w:rPr></w:style>' +
    '<w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:rPr><w:color w:val="0563C1"/><w:u w:val="single"/></w:rPr></w:style>' +
    '</w:styles>';

  const buildDocx = (blocks, opts, images) => {
    const pictures = images || {};
    const built = buildDocumentXml(blocks, opts, pictures);
    const enc = new TextEncoder();
    const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const types =
      head +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Default Extension="png" ContentType="image/png"/>' +
      '<Default Extension="jpeg" ContentType="image/jpeg"/>' +
      '<Default Extension="gif" ContentType="image/gif"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
      '</Types>';
    const rootRels =
      head +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
      '</Relationships>';
    const docRels =
      head +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
      built.links
        .map((href, index) => '<Relationship Id="rIdL' + (index + 1) + '" Type="' + LINK_TYPE + '" Target="' + escapeXml(href) + '" TargetMode="External"/>')
        .join('') +
      built.media.map((item) => '<Relationship Id="' + item.id + '" Type="' + IMAGE_TYPE + '" Target="' + item.file + '"/>').join('') +
      '</Relationships>';
    return buildStoreZip([
      { name: '[Content_Types].xml', data: enc.encode(types) },
      { name: '_rels/.rels', data: enc.encode(rootRels) },
      { name: 'word/document.xml', data: enc.encode(built.xml) },
      { name: 'word/_rels/document.xml.rels', data: enc.encode(docRels) },
      { name: 'word/styles.xml', data: enc.encode(STYLES_XML) },
      ...built.media.map((item) => ({ name: 'word/' + item.file, data: pictures[item.src].data })),
    ]);
  };

  const escapeHtml = (text) =>
    String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const buildPrintHtml = (blocks, opts) => {
    const runsHtml = (runs) =>
      runs
        .map((run) => {
          if (run.text === '\n') return '<br>';
          let html = escapeHtml(run.text).replace(/\n/g, '<br>');
          if (run.bold) html = '<b>' + html + '</b>';
          if (run.italic) html = '<i>' + html + '</i>';
          if (run.href) html = '<a href="' + escapeHtml(run.href) + '">' + html + '</a>';
          return html;
        })
        .join('');
    const body = ['<h1 class="title">' + escapeHtml(opts.title || 'Документ') + '</h1>'];
    if (opts.source) {
      body.push('<p class="src">Источник: <a href="' + escapeHtml(opts.source) + '">' + escapeHtml(opts.source) + '</a></p>');
    }
    const headings = blocks.map((block, index) => ({ block, index })).filter(({ block }) => isHeading(block));
    if (opts.toc && headings.length) {
      body.push('<nav class="toc"><p class="toc-title">Оглавление</p>');
      headings.forEach(({ block, index }) => {
        body.push('<p class="toc-' + block.type + '"><a href="#ch' + index + '">' + escapeHtml(blockText(block)) + '</a></p>');
      });
      body.push('</nav>');
    }
    blocks.forEach((block, index) => {
      const inner = runsHtml(block.runs);
      if (block.type === 'img') {
        if (block.src) body.push('<p class="img"><img src="' + escapeHtml(block.src) + '" alt="' + escapeHtml(block.alt || '') + '"></p>');
      } else if (isHeading(block)) {
        const level = Number(block.type.slice(1)) + 1;
        body.push('<h' + level + ' id="ch' + index + '">' + inner + '</h' + level + '>');
      } else if (block.type === 'li') {
        const marker = block.ordered ? (block.index || 1) + '. ' : '• ';
        body.push('<p class="li" style="margin-left:' + 1.2 * ((block.depth || 0) + 1) + 'em">' + marker + inner + '</p>');
      } else if (block.type === 'quote') {
        body.push('<blockquote>' + inner + '</blockquote>');
      } else if (block.type === 'pre') {
        body.push('<pre>' + escapeHtml(block.runs.map((run) => run.text).join('')) + '</pre>');
      } else {
        body.push('<p>' + inner + '</p>');
      }
    });
    return (
      '<!doctype html><html lang="ru"><head><meta charset="utf-8">' +
      '<title>' + escapeHtml(safeFileName(opts.title)) + '</title>' +
      '<style>@page{size:A4;margin:2cm}body{font:12pt/1.5 Calibri,Arial,sans-serif;color:#111;max-width:46em;margin:0 auto}' +
      'h1.title{font-size:20pt;margin:0 0 .4em}h2{font-size:16pt;margin:1.2em 0 .4em}h3{font-size:14pt;margin:1em 0 .3em}h4{font-size:12pt;margin:.8em 0 .3em}' +
      'p{margin:0 0 .5em}.li{text-indent:-1em;padding-left:1em}.src{color:#555;font-size:10pt}a{color:#0563c1}' +
      'blockquote{margin:0 0 .5em 1.5em;font-style:italic;color:#555}pre{font:10pt Consolas,monospace;white-space:pre-wrap}' +
      '.toc{margin:0 0 1em}.toc-title{font-weight:bold}.toc-h2{margin-left:1em}.toc-h3{margin-left:2em}h2,h3,h4{break-after:avoid}' +
      '.img{text-align:center;break-inside:avoid}.img img{max-width:100%;height:auto}</style>' +
      '</head><body>' + body.join('') + '</body></html>'
    );
  };

  const B =
    'pointer-events:auto;cursor:pointer;border:0;border-radius:8px;padding:8px 12px;color:#e8eaed;background:#1e232b;font:600 13px system-ui,sans-serif';
  const ON = ';background:#3d8bff;color:#fff';
  const GREEN = ';background:#1a7f37;color:#fff';
  const el = (tag, css, text, on) => {
    const node = document.createElement(tag);
    if (css) node.style.cssText = css;
    if (text != null) node.textContent = text;
    if (on) node.onclick = on;
    return node;
  };

  const root = document.createElement('div');
  root.setAttribute('data-ch-textdoc', '1');
  root.style.cssText = 'position:fixed;inset:0;z-index:2147483646;pointer-events:none';
  document.documentElement.appendChild(root);

  const box = el(
    'div',
    'position:fixed;top:24px;right:24px;width:min(560px,92vw);max-height:80vh;display:flex;flex-direction:column;gap:8px;background:#171a1f;color:#e8eaed;border:1px solid #2a3038;border-radius:10px;box-shadow:0 8px 28px rgba(0,0,0,.45);padding:12px;pointer-events:auto;font:13px/1.4 system-ui,sans-serif',
  );
  const bar = el('div', 'display:flex;gap:8px;align-items:center;cursor:move');
  const title = el('div', 'font-weight:600;flex:1', 'Текст → текст');
  const close = el('button', B + ';background:#a00;color:#fff', 'Закрыть', () => window.__ch_textdoc.destroy());
  bar.append(title, close);
  const status = el('div', 'color:#9aa0a6;min-height:1.2em');
  status.setAttribute('data-ch-textdoc-status', '1');
  const note = el('div', 'color:#e6c07b');
  note.setAttribute('data-ch-textdoc-note', '1');
  const rowLook = el('div', 'display:flex;gap:6px;flex-wrap:wrap');
  const rowSave = el('div', 'display:flex;gap:6px;flex-wrap:wrap');
  const hint = el('div', 'color:#9aa0a6', 'Нажми на блок, чтобы убрать его из документа. Нажми ещё раз — вернётся.');
  const list = el('div', 'overflow:auto;flex:1;min-height:120px;display:flex;flex-direction:column;gap:2px;background:#0e0f12;border-radius:8px;padding:8px');
  box.append(bar, status, note, rowLook, rowSave, hint, list);
  root.appendChild(box);

  let sx = 0;
  let sy = 0;
  let ox = 0;
  let oy = 0;
  let drag = false;
  bar.addEventListener('mousedown', (event) => {
    if (event.target.closest('button')) return;
    drag = true;
    const rect = box.getBoundingClientRect();
    sx = event.clientX;
    sy = event.clientY;
    ox = rect.left;
    oy = rect.top;
  });
  const onDragMove = (event) => {
    if (!drag) return;
    box.style.left = ox + event.clientX - sx + 'px';
    box.style.top = oy + event.clientY - sy + 'px';
    box.style.right = 'auto';
  };
  const onDragEnd = () => {
    drag = false;
  };
  addEventListener('mousemove', onDragMove);
  addEventListener('mouseup', onDragEnd);

  let blocks = [];
  const off = new Set();
  let source = 'article';
  let toc = false;
  let pictures = true;
  let picking = null;
  let printFrame = null;
  let saving = false;
  let alive = true;

  const setNote = (text) => {
    note.textContent = text || '';
  };
  const kept = () => blocks.filter((block, index) => !off.has(index) && (pictures || block.type !== 'img'));
  const docTitle = () => {
    const first = kept().find((block) => block.type === 'h1');
    return (first && blockText(first)) || document.title || location.hostname || 'Документ';
  };
  const options = () => ({ title: docTitle(), source: location.href, toc: toc && hasEnoughHeadingsForToc(kept()) });

  const saveBlob = (blob, name) => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 4000);
  };

  const IMAGE_WAIT_MS = 8000;
  const drawToPng = (src) =>
    new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext && canvas.getContext('2d');
      if (!ctx) {
        resolve(null);
        return;
      }
      const picture = new Image();
      picture.crossOrigin = 'anonymous';
      const timer = setTimeout(() => resolve(null), IMAGE_WAIT_MS);
      picture.onerror = () => {
        clearTimeout(timer);
        resolve(null);
      };
      picture.onload = () => {
        clearTimeout(timer);
        const width = picture.naturalWidth;
        const height = picture.naturalHeight;
        if (!width || !height) {
          resolve(null);
          return;
        }
        canvas.width = width;
        canvas.height = height;
        try {
          ctx.drawImage(picture, 0, 0);
          canvas.toBlob(async (blob) => {
            if (!blob) {
              resolve(null);
              return;
            }
            resolve({ data: new Uint8Array(await blob.arrayBuffer()), ext: 'png', width, height });
          }, 'image/png');
        } catch {
          resolve(null);
        }
      };
      picture.src = src;
    });

  const loadImage = async (src) => {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = setTimeout(() => controller && controller.abort(), IMAGE_WAIT_MS);
    try {
      const response = await fetch(src, controller ? { signal: controller.signal } : undefined);
      if (response.ok) {
        const data = new Uint8Array(await response.arrayBuffer());
        const kind = sniffImage(data);
        if (kind && kind.width && kind.height) return { data, ext: kind.ext, width: kind.width, height: kind.height };
      }
    } catch {
      /* the site did not give the file; try drawing it */
    } finally {
      clearTimeout(timer);
    }
    return drawToPng(src);
  };

  const loadImages = async (rows) => {
    const sources = [...new Set(rows.filter((block) => block.type === 'img' && block.src).map((block) => block.src))];
    const images = {};
    let done = 0;
    let missed = 0;
    let next = 0;
    if (sources.length) setNote('Собираю картинки: 0 из ' + sources.length + '.');
    const worker = async () => {
      while (next < sources.length && alive) {
        const src = sources[next++];
        const image = await loadImage(src);
        if (image) images[src] = image;
        else missed++;
        done++;
        if (alive) setNote('Собираю картинки: ' + done + ' из ' + sources.length + '.');
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    return { images, missed };
  };

  const downloadWord = async () => {
    if (saving) return;
    const rows = kept();
    if (!rows.length) {
      setNote('В документе ничего нет. Верни блоки или обведи другой кусок.');
      return;
    }
    saving = true;
    try {
      const opts = options();
      const { images, missed } = await loadImages(rows);
      if (!alive) return;
      saveBlob(
        new Blob([buildDocx(rows, opts, images)], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }),
        safeFileName(opts.title) + '.docx',
      );
      setNote('Файл Word скачан.' + (missed ? ' Картинок не вошло: ' + missed + ' (сайт не отдал).' : ''));
    } finally {
      saving = false;
    }
  };

  const savePdf = () => {
    const rows = kept();
    if (!rows.length) {
      setNote('В документе ничего нет. Верни блоки или обведи другой кусок.');
      return;
    }
    const html = buildPrintHtml(rows, options());
    printFrame?.remove();
    const frame = document.createElement('iframe');
    frame.setAttribute('data-ch-textdoc-print', '1');
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
    printFrame = frame;
    setNote('Откроется окно печати. В поле «Принтер» выбери «Сохранить как PDF».');
    frame.onload = () => {
      try {
        frame.contentWindow.focus();
        frame.contentWindow.print();
      } catch {
        const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
        window.open(url, '_blank');
        setNote('Сайт не дал открыть печать здесь. Документ открыт во вкладке: нажми Ctrl+P и выбери «Сохранить как PDF».');
      }
    };
    frame.srcdoc = html;
    root.appendChild(frame);
  };

  const paintButtons = () => {
    rowLook.replaceChildren(
      el('button', B + (source === 'article' ? ON : ''), 'Вся статья', () => useArticle()),
      el('button', B + (source === 'region' ? ON : ''), 'Обвести кусок', () => startPick()),
    );
    if (hasEnoughHeadingsForToc(kept())) {
      const tocButton = el('button', B + (toc ? ON : ''), toc ? 'Оглавление: есть' : 'Оглавление: нет', () => {
        toc = !toc;
        paint();
      });
      tocButton.title = 'Список глав в начале документа, каждая строка ведёт к своей главе.';
      rowLook.appendChild(tocButton);
    }
    if (blocks.some((block) => block.type === 'img')) {
      const picButton = el('button', B + (pictures ? ON : ''), pictures ? 'Картинки: есть' : 'Картинки: нет', () => {
        pictures = !pictures;
        paint();
      });
      picButton.setAttribute('data-ch-textdoc-pictures', '1');
      picButton.title = 'Картинки статьи в документе. Одну картинку можно убрать нажатием на неё.';
      rowLook.appendChild(picButton);
    }
    const pdf = el('button', B + GREEN, 'Сохранить PDF', savePdf);
    pdf.title = 'Откроется окно печати браузера. Выбери «Сохранить как PDF».';
    rowSave.replaceChildren(el('button', B + GREEN, 'Скачать Word', downloadWord), pdf);
  };

  const SIZES = { h1: '18px', h2: '16px', h3: '14px' };
  const blockView = (block, index) => {
    const isOff = off.has(index) || (block.type === 'img' && !pictures);
    const row = el(
      'div',
      'cursor:pointer;padding:3px 6px;border-radius:6px;white-space:pre-wrap;word-break:break-word' +
        (SIZES[block.type] ? ';font-weight:600;font-size:' + SIZES[block.type] + ';margin-top:6px' : '') +
        (block.type === 'quote' ? ';font-style:italic;color:#bdc1c6;border-left:3px solid #2a3038' : '') +
        (block.type === 'pre' ? ';font-family:Consolas,monospace;font-size:12px' : '') +
        (block.type === 'li' ? ';padding-left:' + (12 + 16 * (block.depth || 0)) + 'px' : '') +
        (isOff ? ';opacity:.35;text-decoration:line-through' : ''),
    );
    row.setAttribute('data-ch-textdoc-block', String(index));
    row.title = isOff ? 'Нажми, чтобы вернуть в документ' : 'Нажми, чтобы убрать из документа';
    if (block.type === 'li') row.appendChild(document.createTextNode(block.ordered ? (block.index || 1) + '. ' : '• '));
    if (block.type === 'img') {
      row.style.textAlign = 'center';
      const thumb = el('img', 'max-width:100%;max-height:120px;border-radius:4px;display:block;margin:0 auto');
      thumb.src = block.src;
      thumb.alt = '';
      const caption = el('div', 'color:#9aa0a6;font-size:12px', block.alt || '');
      thumb.onerror = () => {
        thumb.remove();
        caption.textContent = 'Картинка не открылась, в Word её не будет.' + (block.alt ? ' (' + block.alt + ')' : '');
      };
      row.append(thumb, caption);
    }
    block.runs.forEach((run) => {
      if (run.text === '\n') {
        row.appendChild(document.createElement('br'));
        return;
      }
      const piece = el('span', run.href ? 'color:#8ab4f8;text-decoration:underline' : '', run.text);
      if (run.bold) piece.style.fontWeight = '700';
      if (run.italic) piece.style.fontStyle = 'italic';
      if (run.href) piece.title = run.href;
      row.appendChild(piece);
    });
    row.onclick = () => {
      if (block.type === 'img' && !pictures) {
        pictures = true;
        blocks.forEach((other, at) => other.type === 'img' && at !== index && off.add(at));
        off.delete(index);
      } else if (off.has(index)) off.delete(index);
      else off.add(index);
      paint();
    };
    return row;
  };

  const paint = () => {
    paintButtons();
    const rows = kept();
    if (!blocks.length) {
      status.textContent = 'Текста не нашлось. Нажми «Обвести кусок» и обведи нужное место.';
    } else {
      const headings = rows.filter(isHeading).length;
      const pics = rows.filter((block) => block.type === 'img').length;
      status.textContent =
        rows.length + ' блоков, ' + headings + ' заголовков, ' + countLinks(rows) + ' ссылок' +
        (pics ? ', ' + pics + ' картинок' : '') + '.' +
        (off.size ? ' Убрано: ' + off.size + '.' : '');
    }
    const scroll = list.scrollTop;
    list.replaceChildren(...blocks.map(blockView));
    list.scrollTop = scroll;
  };

  const load = (next, from) => {
    blocks = next;
    off.clear();
    source = from;
    toc = hasEnoughHeadingsForToc(blocks);
    pictures = true;
    setNote('');
    paint();
  };

  const useArticle = () => load(blocksFromElement(pickMainContent(document)), 'article');

  const endPick = () => {
    if (!picking) return;
    picking.remove();
    picking = null;
    box.style.display = 'flex';
  };

  const startPick = () => {
    endPick();
    box.style.display = 'none';
    const layer = el('div', 'position:fixed;inset:0;cursor:crosshair;pointer-events:auto;background:rgba(61,139,255,.06)');
    layer.setAttribute('data-ch-textdoc-pick', '1');
    const frame = el('div', 'position:fixed;border:2px dashed #3d8bff;background:rgba(61,139,255,.12);display:none;pointer-events:none');
    const tip = el(
      'div',
      'position:fixed;left:50%;top:16px;transform:translateX(-50%);background:#171a1f;color:#e8eaed;border-radius:8px;padding:8px 12px;font:13px system-ui,sans-serif;pointer-events:none',
      'Обведи нужный кусок мышкой. Esc — отмена.',
    );
    layer.append(frame, tip);
    root.appendChild(layer);
    picking = layer;
    let x0 = 0;
    let y0 = 0;
    let down = false;
    const area = (event) => ({
      x: Math.min(x0, event.clientX),
      y: Math.min(y0, event.clientY),
      w: Math.abs(event.clientX - x0),
      h: Math.abs(event.clientY - y0),
    });
    const draw = (event) => {
      const a = area(event);
      frame.style.left = a.x + 'px';
      frame.style.top = a.y + 'px';
      frame.style.width = a.w + 'px';
      frame.style.height = a.h + 'px';
    };
    layer.onmousedown = (event) => {
      event.preventDefault();
      down = true;
      x0 = event.clientX;
      y0 = event.clientY;
      frame.style.display = 'block';
      draw(event);
    };
    layer.onmousemove = (event) => {
      if (down) draw(event);
    };
    layer.onmouseup = (event) => {
      if (!down) return;
      down = false;
      const a = area(event);
      endPick();
      if (a.w < 8 || a.h < 8) {
        setNote('Кусок слишком маленький. Нажми «Обвести кусок» ещё раз.');
        return;
      }
      const inside = (node) => {
        const r = node.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && r.right > a.x && r.left < a.x + a.w && r.bottom > a.y && r.top < a.y + a.h;
      };
      load(blocksFromElement(document.body, inside), 'region');
      if (!blocks.length) setNote('В обведённом месте текста нет. Попробуй обвести шире.');
    };
  };

  const onKey = (event) => {
    const esc = event.key === 'Escape' || event.key === 'Esc' || event.code === 'Escape';
    if (!esc) return;
    event.preventDefault();
    event.stopPropagation();
    if (picking) {
      endPick();
      return;
    }
    window.__ch_textdoc.destroy();
  };
  document.addEventListener('keydown', onKey, true);

  window.__ch_textdoc = {
    destroy() {
      alive = false;
      document.removeEventListener('keydown', onKey, true);
      removeEventListener('mousemove', onDragMove);
      removeEventListener('mouseup', onDragEnd);
      root.remove();
      delete window.__ch_textdoc;
    },
    _test: {
      blocksFromElement,
      pickMainContent,
      buildDocumentXml,
      buildDocx,
      buildPrintHtml,
      safeFileName,
      countLinks,
      hasEnoughHeadingsForToc,
      sniffImage,
    },
  };
  useArticle();
})();
