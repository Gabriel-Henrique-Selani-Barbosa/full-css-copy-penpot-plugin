penpot.ui.open('Full CSS Copy', '', { width: 340, height: 480 });

function hexFromColor(color: unknown): string | null {
  if (!color) return null;
  if (typeof color === 'string') return color;
  if (typeof color === 'object' && color !== null) {
    const c = color as { r?: number; g?: number; b?: number };
    if (c.r !== undefined) {
      const toHex = (n: number) => Math.round(n * 255).toString(16).padStart(2, '0');
      return '#' + toHex(c.r!) + toHex(c.g!) + toHex(c.b!);
    }
  }
  return null;
}

function rgbaFromFill(fill: any): string | null {
  if (!fill) return null;
  const hex = hexFromColor(fill.fillColor || fill.color);
  const opacity = fill.fillOpacity != null ? fill.fillOpacity : (fill.opacity != null ? fill.opacity : 1);
  if (opacity < 1 && hex) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${opacity.toFixed(2)})`;
  }
  return hex;
}

function extractCSS(shape: any): string {
  const lines: string[] = [];
  const type = shape.type;

  if (type !== 'text') {
    const fills = shape.fills || [];
    if (fills.length >= 1) {
      const color = rgbaFromFill(fills[0]);
      if (color) lines.push(`background-color: ${color};`);
    }
  }

  if (type === 'text') {
    const chars = shape.characters || [];
    const seg = chars[0] || {};

    const family = seg.fontFamily || shape.fontFamily;
    if (family) lines.push(`font-family: '${family}', sans-serif;`);

    const size = seg.fontSize || shape.fontSize;
    if (size) lines.push(`font-size: ${size}px;`);

    const weight = seg.fontWeight || shape.fontWeight;
    if (weight) lines.push(`font-weight: ${weight};`);

    const style = seg.fontStyle || shape.fontStyle;
    if (style && style !== 'normal') lines.push(`font-style: ${style};`);

    const lh = seg.lineHeight != null ? seg.lineHeight : shape.lineHeight;
    if (lh && lh !== 'auto') lines.push(`line-height: ${lh};`);

    const ls = seg.letterSpacing != null ? seg.letterSpacing : shape.letterSpacing;
    if (ls && ls !== 0) lines.push(`letter-spacing: ${ls}px;`);

    const align = seg.textAlign || shape.textAlign || shape.align;
    if (align) lines.push(`text-align: ${align};`);

    const deco = seg.textDecoration || shape.textDecoration;
    if (deco && deco !== 'none') lines.push(`text-decoration: ${deco};`);

    const transform = seg.textTransform || shape.textTransform;
    if (transform && transform !== 'none') lines.push(`text-transform: ${transform};`);

    let textColor: string | null = null;
    const shapeFills = shape.fills || [];
    if (shapeFills.length) textColor = rgbaFromFill(shapeFills[0]);
    if (!textColor && seg.fills && seg.fills.length) textColor = rgbaFromFill(seg.fills[0]);
    if (!textColor && seg.fillColor) textColor = rgbaFromFill({ fillColor: seg.fillColor, fillOpacity: seg.fillOpacity });
    if (!textColor && seg.color) textColor = rgbaFromFill({ fillColor: seg.color });
    if (textColor) lines.push(`color: ${textColor};`);
  }

  return lines.join('\n');
}

function getShapeLabel(shape: any): string {
  return shape.name || shape.type || 'element';
}

penpot.on('selectionchange', () => {
  const sel = penpot.selection;
  if (!sel || sel.length === 0) {
    penpot.ui.sendMessage({ type: 'clear' });
    return;
  }

  const results = sel.map((shape: any) => ({
    name: getShapeLabel(shape),
    type: shape.type,
    css: extractCSS(shape),
  }));

  penpot.ui.sendMessage({ type: 'update', payload: results });
});

penpot.ui.sendMessage({ type: 'clear' });
