// Episode 05 · prometer resultados. One idea, drawn the same way all video:
//   amber notes = a RESULT someone promises (a number they don't control)
//   teal notes  = an ACTION (something in the promiser's hand)
//   the scale / thermometer = the number that checks, not the thing that moves it.
//
// Design space: 1280x720, top-left origin, inside `Frame` (production/src/kit).
import {Node, Rect, Txt, type TxtProps} from '@motion-canvas/2d';
import {all, easeOutBack, easeOutCubic, type ThreadGenerator} from '@motion-canvas/core';
import {brand} from '../../../../production/src/brand';
import {Cond} from '../../../../production/src/kit';
import type {VisualContext} from '../../../../production/src/timeline';

export {brand};
export const TL: [number, number] = [-1, -1];
/** Result (marker) and action (lever). Fixed meaning for the whole episode. */
export const RESULT = brand.data.hogares, ACTION = brand.data.terminadas, OTHER = brand.data.turisticos;
export const DIM = brand.faint;

const rgb = (c: string) => { const n = parseInt(c.slice(1, 7), 16); return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`; };
export const rgba = (c: string, a: number) => `rgba(${rgb(c)},${a})`;
export const tone = (k?: string) => k === 'result' ? RESULT : k === 'action' ? ACTION : k === 'other' ? OTHER
  : k === 'dim' ? brand.muted : k && k.startsWith('#') ? k : brand.ivory;

type TextProps = Omit<TxtProps, 'fill'> & {size?: number; fill?: string; anchor?: [number, number]};
export function Big({size = 72, fill = brand.ivory, anchor = TL, ...rest}: TextProps) {
  return <Cond offset={anchor} fontSize={size} fill={fill} {...rest}/>;
}
export function Tag({size = 15, fill = brand.soft, anchor = TL, ...rest}: TextProps) {
  return <Txt offset={anchor} fontFamily={brand.mono} fontSize={size} letterSpacing={1} fill={fill} {...rest}/>;
}
export function Body({size = 24, fill = brand.text, anchor = TL, ...rest}: TextProps) {
  return <Txt offset={anchor} fontFamily={brand.sans} fontSize={size} lineHeight="130%" fill={fill} {...rest}/>;
}
export function Quote({size = 30, fill = brand.text, anchor = TL, ...rest}: TextProps) {
  return <Txt offset={anchor} fontFamily={brand.serif} fontStyle="italic" fontSize={size} lineHeight="115%" fill={fill} {...rest}/>;
}

/** Wait for a cue when this beat defines it; otherwise carry on. */
export function* until(ctx: VisualContext, name?: string): ThreadGenerator {
  if (name && name in ctx.beat.cues) yield* ctx.untilCue(name);
}
export function* appear(node: Node, seconds = 0.5, lift = 12): ThreadGenerator {
  const y = node.y();
  node.y(y + lift);
  yield* all(node.opacity(1, seconds), node.y(y, seconds, easeOutCubic));
}
export function* pop(node: Node, seconds = 0.45): ThreadGenerator {
  node.scale(0.6);
  yield* all(node.opacity(1, seconds * 0.6), node.scale(1, seconds, easeOutBack));
}

/** A sticky note. `kind` colours its edge and its small label. */
export function Note({text, kind, width = 400, label, ...props}:
  {text: string; kind?: string; width?: number; label?: string} & Record<string, unknown>) {
  const c = tone(kind);
  const word = label ?? (kind === 'result' ? 'RESULTADO' : kind === 'action' ? 'ACCIÓN' : '');
  return <Node {...props}>
    <Rect width={width} height={150} radius={8} fill={brand.panel} stroke={rgba(c, 0.9)} lineWidth={2}
      shadowColor={'#00000080'} shadowBlur={18} shadowOffsetY={6}/>
    <Rect x={-width / 2} y={-75} offset={TL} width={width} height={6} radius={[8, 8, 0, 0]} fill={c}/>
    {word && <Tag x={-width / 2 + 20} y={-56} text={word} fill={c} size={13}/>}
    <Quote x={-width / 2 + 20} y={-30} width={width - 40} textWrap text={text} size={width > 340 ? 30 : 26}/>
  </Node>;
}

/** A bathroom scale, 220 wide at scale 1. */
export function Scale({reading = '', ...props}: {reading?: string} & Record<string, unknown>) {
  return <Node {...props}>
    <Rect width={220} height={190} radius={34} fill={brand.chip} stroke={brand.edge} lineWidth={2}/>
    <Rect y={-38} width={120} height={50} radius={8} fill={brand.panelDeep} stroke={brand.edge} lineWidth={1.5}/>
    <Big y={-38} anchor={[0, 0]} text={reading} size={30} fill={RESULT}/>
    <Rect x={-46} y={40} width={56} height={70} radius={20} fill={brand.tile}/>
    <Rect x={46} y={40} width={56} height={70} radius={20} fill={brand.tile}/>
  </Node>;
}

/** A thermometer, 40 wide × 300 tall. `level` 0..1 is the column of mercury. */
export function Thermo({level = 0.7, colour = RESULT, ...props}: {level?: number | (() => number); colour?: string} & Record<string, unknown>) {
  const h = 260;
  const lv = typeof level === 'function' ? level : () => level as number;
  return <Node {...props}>
    <Rect width={36} height={h} radius={18} fill={brand.panelDeep} stroke={brand.soft} lineWidth={2}/>
    <Rect y={h / 2 - 14} offset={[0, 1]} width={16} height={() => 20 + (h - 50) * lv()} radius={8} fill={colour}/>
    <Rect y={h / 2 + 14} width={60} height={60} radius={30} fill={colour} stroke={brand.soft} lineWidth={2}/>
    {[0, 1, 2, 3, 4, 5].map(i => <Rect x={26} y={h / 2 - 40 - i * 38} width={12} height={2} fill={brand.muted}/>)}
  </Node>;
}
