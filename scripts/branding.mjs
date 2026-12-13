import { Resvg } from '@resvg/resvg-js';
import { PNG } from "pngjs";
import { readFileSync } from 'node:fs';

const glyph = readFileSync(new URL('../art/heart.svg',import.meta.url),'utf8')
  .replace(/<svg[^>]*>|<\/svg>/g,'');

export function icon(width, height=width, size=0.71, fill='#fff4e1') {
  const scale = size * Math.min(width,height)/44;
  const box = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <rect width="100%" height="100%" fill="${fill}"/>
    <g transform="translate(${width/2} ${height/2}) scale(${scale}) translate(-22 -22)">${glyph}</g>
  </svg>`;
  const image = new Resvg(box).render();
  if (fill === "none") return image.asPng();
  return PNG.sync.write({width, height, data: image.pixels}, {colorType: 2});
}
