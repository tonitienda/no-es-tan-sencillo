// Episode 05 visuals. Each one is driven by its beat's props and cues (timeline.json),
// so the same visual serves several beats.
import {Circle, Line, Node, Rect} from '@motion-canvas/2d';
import {all, createRef, createSignal, easeInOutCubic, easeOutCubic, sequence, waitFor} from '@motion-canvas/core';
import {Frame} from '../../../../production/src/kit';
import type {Visual} from '../../../../production/src/timeline';
import {ACTION, appear, Big, Body, brand, DIM, Note, pop, Quote, RESULT, rgba, Scale, Tag, Thermo, TL, tone, until} from './lib';

type NoteP = {text: string; kind?: string; label?: string; cue?: string};
type Kicker = {kicker?: string};
const kickerNode = (k?: string) => k ? <Tag x={80} y={56} text={k.toUpperCase()} fill={brand.muted}/> : null;

/**
 * Sticky notes. props: notes[] (each with optional cue), optional `swap` (cue + notes)
 * that replaces the first set, optional `scale` (draws the scale under them),
 * optional `ask` (a closing question that appears on its cue).
 */
export const notas: Visual = function* (view, ctx) {
  const p = ctx.beat.props as Kicker & {notes: NoteP[]; swap?: {cue: string; notes: NoteP[]}; scale?: boolean;
    ask?: {text: string; cue?: string}[]; width?: number};
  const layout = (n: number, w: number) => {
    const cols = n <= 2 ? n : 2, rows = Math.ceil(n / cols), gx = w + 40, gy = 190;
    return (i: number) => [640 + ((i % cols) - (cols - 1) / 2) * gx, (p.scale ? 250 : 330) + (Math.floor(i / cols) - (rows - 1) / 2) * gy] as const;
  };
  const w = p.width ?? 470;
  const first = p.notes.map(() => createRef<Node>()), second = (p.swap?.notes ?? []).map(() => createRef<Node>());
  const asks = (p.ask ?? []).map(() => createRef<Node>()), scale = createRef<Node>();
  const pos1 = layout(p.notes.length, w), pos2 = layout(p.swap?.notes.length ?? 1, 430);
  view.add(<Frame>
    {kickerNode(p.kicker)}
    {p.scale && <Node ref={scale} opacity={0}><Scale x={640} y={560} reading="−10 kg" scale={0.9}/></Node>}
    {p.notes.map((n, i) => <Node ref={first[i]} opacity={0}>
      <Note x={pos1(i)[0]} y={pos1(i)[1]} rotation={i % 2 ? 1.5 : -1.5} text={n.text} kind={n.kind} label={n.label} width={w}/></Node>)}
    {(p.swap?.notes ?? []).map((n, i) => <Node ref={second[i]} opacity={0}>
      <Note x={pos2(i)[0]} y={pos2(i)[1]} rotation={i % 2 ? 1.2 : -1.2} text={n.text} kind={n.kind} label={n.label} width={430}/></Node>)}
    {(p.ask ?? []).map((a, i) => <Node ref={asks[i]} opacity={0}>
      <Rect x={640} y={(p.scale ? 400 : 560) + i * 64} width={1040} height={54} radius={27} fill={brand.panelDeep} stroke={brand.edge} lineWidth={1.5}/>
      <Body x={640} y={(p.scale ? 400 : 560) + i * 64} anchor={[0, 0]} text={a.text} size={26}/>
    </Node>)}
  </Frame>);
  if (p.scale) yield* appear(scale(), 0.5);
  for (const [i, n] of p.notes.entries()) { yield* until(ctx, n.cue); yield* pop(first[i]()); }
  if (p.swap) {
    yield* until(ctx, p.swap.cue);
    yield* all(...first.map(r => r().opacity(0, 0.35)), scale() ? scale().opacity(0, 0.35) : waitFor(0));
    for (const [i, n] of p.swap.notes.entries()) { yield* until(ctx, n.cue); yield* pop(second[i](), 0.35); }
  }
  for (const [i, a] of (p.ask ?? []).entries()) {
    yield* until(ctx, a.cue);
    if (i === 0) yield* all(...first.map(r => r().y(r().y() - 40, 0.5, easeOutCubic)));
    yield* appear(asks[i]());
  }
};

/**
 * Big figures that appear one by one. props: kicker, title, items[{value, label, cue, kind}], note.
 * Up to four items in a row; `strike` on an item draws it crossed (a target that was "met").
 */
export const cifras: Visual = function* (view, ctx) {
  const p = ctx.beat.props as Kicker & {title?: string; note?: string; noteCue?: string;
    items: {value: string; label: string; cue?: string; kind?: string; size?: number}[]};
  const n = p.items.length, step = 1120 / n;
  const items = p.items.map(() => createRef<Node>()), note = createRef<Node>(), title = createRef<Node>();
  view.add(<Frame>
    {kickerNode(p.kicker)}
    {p.title && <Node ref={title} opacity={0}><Quote x={80} y={110} width={1120} textWrap text={p.title} size={40}/></Node>}
    {p.items.map((it, i) => <Node ref={items[i]} opacity={0}>
      <Rect x={80 + step * i + 6} y={260} offset={TL} width={step - 24} height={4} fill={tone(it.kind)}/>
      <Big x={80 + step * i + 6} y={284} text={it.value} size={it.size ?? (n > 3 ? 64 : 86)} fill={tone(it.kind)}/>
      <Body x={80 + step * i + 6} y={400} width={step - 40} textWrap text={it.label} size={22} fill={brand.soft}/>
    </Node>)}
    {p.note && <Node ref={note} opacity={0}><Quote x={80} y={540} width={1120} textWrap text={p.note} size={34} fill={brand.ivory}/></Node>}
  </Frame>);
  if (p.title) yield* appear(title());
  for (const [i, it] of p.items.entries()) { yield* until(ctx, it.cue); yield* appear(items[i](), 0.5, 18); }
  if (p.note) { yield* until(ctx, p.noteCue); yield* appear(note()); }
};

/**
 * Vertical bars on one scale from zero. props: title, max, unit, groups[{label, bars[{label, value, display, kind, cue}]}], note.
 */
export const barras: Visual = function* (view, ctx) {
  const p = ctx.beat.props as Kicker & {title?: string; max: number; note?: string; noteCue?: string;
    groups: {label: string; bars: {label: string; value: number; display: string; kind?: string; cue?: string}[]}[]};
  const base = 520, H = 300, bw = 110;
  const gw = 1120 / p.groups.length;
  const refs = p.groups.map(g => g.bars.map(() => createRef<Rect>())), vals = p.groups.map(g => g.bars.map(() => createRef<Node>()));
  const note = createRef<Node>();
  view.add(<Frame>
    {kickerNode(p.kicker)}
    {p.title && <Quote x={80} y={92} width={1120} textWrap text={p.title} size={36}/>}
    <Rect x={640} y={base + 1} width={1140} height={2} fill={brand.rule}/>
    {p.groups.map((g, gi) => {
      const cx = 80 + gw * (gi + 0.5), n = g.bars.length;
      return <Node>
        <Body x={cx} y={base + 50} anchor={[0, -1]} text={g.label} size={22} fill={brand.soft}/>
        {g.bars.map((b, bi) => {
          const x = cx + (bi - (n - 1) / 2) * (bw + 26);
          return <Node>
            <Rect ref={refs[gi][bi]} x={x} y={base} offset={[0, 1]} width={bw} height={0} radius={[4, 4, 0, 0]} fill={tone(b.kind)}/>
            <Node ref={vals[gi][bi]} opacity={0}>
              <Big x={x} y={base - (H * b.value) / p.max - 12} anchor={[0, 1]} text={b.display} size={40} fill={tone(b.kind)}/>
              <Body x={x} y={base + 14} anchor={[0, -1]} text={b.label} size={16} fill={brand.muted} width={bw + 20} textWrap textAlign="center"/>
            </Node>
          </Node>;
        })}
      </Node>;
    })}
    {p.note && <Node ref={note} opacity={0}><Quote x={80} y={604} width={1120} textWrap text={p.note} size={28} fill={brand.ivory}/></Node>}
  </Frame>);
  for (const [gi, g] of p.groups.entries()) for (const [bi, b] of g.bars.entries()) {
    yield* until(ctx, b.cue);
    yield* all(refs[gi][bi]().height((H * b.value) / p.max, 0.7, easeOutCubic), vals[gi][bi]().opacity(1, 0.5));
  }
  if (p.note) { yield* until(ctx, p.noteCue); yield* appear(note()); }
};

/** Two columns side by side. props: left/right {title, kind, lines[], cue}, verdict {text, cue}. */
export const contraste: Visual = function* (view, ctx) {
  type Col = {title: string; kind?: string; lines: string[]; cue?: string; icon?: string};
  const p = ctx.beat.props as Kicker & {left: Col; right: Col; verdict?: {text: string; cue?: string}};
  const cols = [p.left, p.right], refs = cols.map(() => createRef<Node>()), verdict = createRef<Node>();
  view.add(<Frame>
    {kickerNode(p.kicker)}
    {cols.map((c, i) => {
      const x = 80 + i * 580;
      return <Node ref={refs[i]} opacity={0}>
        <Rect x={x} y={110} offset={TL} width={540} height={400} radius={14} fill={brand.panel} stroke={rgba(tone(c.kind), 0.6)} lineWidth={2}/>
        <Rect x={x} y={110} offset={TL} width={540} height={6} radius={[14, 14, 0, 0]} fill={tone(c.kind)}/>
        {c.icon === 'thermo' && <Thermo x={x + 470} y={330} scale={0.75} level={0.4} colour={tone(c.kind)}/>}
        {c.icon === 'scale' && <Scale x={x + 430} y={410} scale={0.6} reading="?"/>}
        <Big x={x + 30} y={140} text={c.title} size={44} fill={tone(c.kind)} width={c.icon ? 380 : 480} textWrap/>
        {c.lines.map((l, k) => <Body x={x + 30} y={260 + k * 64} width={c.icon ? 360 : 480} textWrap text={l} size={24}/>)}
      </Node>;
    })}
    {p.verdict && <Node ref={verdict} opacity={0}><Quote x={640} y={570} anchor={[0, -1]} width={1100} textWrap textAlign="center" text={p.verdict.text} size={36} fill={brand.ivory}/></Node>}
  </Frame>);
  for (const [i, c] of cols.entries()) { yield* until(ctx, c.cue); yield* appear(refs[i](), 0.5, 18); }
  if (p.verdict) { yield* until(ctx, p.verdict.cue); yield* appear(verdict()); }
};

/** S2: weight lost and regained (Hall y Kahan, 2018). Illustrative curve over real shares. */
export const rebote: Visual = function* (view, ctx) {
  const x0 = 140, x1 = 1140, y0 = 160, yLoss = 520; // 0 kg at y0, −10 kg at yLoss
  const X = (years: number) => x0 + ((x1 - x0) * years) / 5, Y = (kg: number) => y0 + ((yLoss - y0) * kg) / 10;
  const pts: [number, number][] = [[0, 0], [0.25, 5], [0.5, 9], [0.75, 10], [1, 8.6], [1.5, 6.6], [2, 4.6], [3, 3.2], [4, 2.3], [5, 1.8]];
  const line = createRef<Line>(), two = createRef<Node>(), five = createRef<Node>();
  view.add(<Frame>
    <Tag x={80} y={56} text="PESO PERDIDO CON DIETAS · ILUSTRACIÓN CON LAS PROPORCIONES DE LA REVISIÓN" fill={brand.muted}/>
    <Line points={[[x0, y0], [x1, y0]]} stroke={brand.rule} lineWidth={2}/>
    <Line points={[[x0, Y(10)], [x1, Y(10)]]} stroke={brand.rule} lineWidth={1} lineDash={[6, 6]}/>
    <Tag x={x0 - 14} y={y0} anchor={[1, 0]} text="0 kg"/>
    <Tag x={x0 - 14} y={Y(10)} anchor={[1, 0]} text="−10 kg"/>
    {[0, 1, 2, 3, 4, 5].map(t => <Tag x={X(t)} y={y0 - 22} anchor={[0, 1]} text={t === 0 ? 'inicio' : `${t} año${t > 1 ? 's' : ''}`}/>)}
    <Line ref={line} points={pts.map(([t, kg]) => [X(t), Y(kg)] as [number, number])} radius={40} stroke={RESULT} lineWidth={6} end={0} lineCap="round"/>
    <Node ref={two} opacity={0}>
      <Line points={[[X(2), Y(10)], [X(2), Y(4.6)]]} stroke={brand.ivory} lineWidth={2} lineDash={[4, 4]}/>
      <Big x={X(2) + 16} y={Y(7.6)} text="más de la mitad" size={34} fill={brand.ivory}/>
      <Tag x={X(2) + 16} y={Y(7.6) + 40} text="RECUPERADO A LOS 2 AÑOS"/>
    </Node>
    <Node ref={five} opacity={0}>
      <Line points={[[X(5), Y(10)], [X(5), Y(1.8)]]} stroke={brand.ivory} lineWidth={2} lineDash={[4, 4]}/>
      <Big x={X(5) - 16} y={Y(5)} anchor={[1, -1]} text="más del 80%" size={34} fill={brand.ivory}/>
      <Tag x={X(5) - 16} y={Y(5) + 40} anchor={[1, -1]} text="A LOS 5 AÑOS"/>
    </Node>
  </Frame>);
  yield* line().end(0.45, 1.6, easeInOutCubic);
  yield* until(ctx, 'dos');
  yield* all(line().end(0.75, 1.0, easeInOutCubic), appear(two()));
  yield* until(ctx, 'cinco');
  yield* all(line().end(1, 1.0, easeInOutCubic), appear(five()));
};

/** S5: the thermometer in cold water. Official vs online inflation, Argentina 2007-2011. */
export const termometro: Visual = function* (view, ctx) {
  const level = createSignal(0.85), glass = createRef<Node>(), off = createRef<Node>(), real = createRef<Node>(), ley = createRef<Node>();
  view.add(<Frame>
    <Node ref={ley} opacity={0}><Quote x={80} y={90} width={1120} textWrap text="Un gobierno puede escribir el número en una ley." size={38}/></Node>
    <Node ref={glass} opacity={0}>
      <Rect x={330} y={470} width={200} height={230} radius={[0, 0, 22, 22]} fill={rgba('#6F9FD8', 0.25)} stroke={brand.soft} lineWidth={2}/>
      <Tag x={330} y={610} anchor={[0, 0]} text="AGUA FRÍA" fill={brand.soft}/>
    </Node>
    <Thermo x={330} y={380} level={() => level()}/>
    <Node ref={off} opacity={0}>
      <Tag x={700} y={210} text="INFLACIÓN OFICIAL, 2007-2011" fill={brand.soft}/>
      <Big x={700} y={236} text="≈ 8% al año" size={70} fill={brand.ivory}/>
    </Node>
    <Node ref={real} opacity={0}>
      <Tag x={700} y={380} text="PRECIOS DE SUPERMERCADOS EN INTERNET" fill={brand.soft}/>
      <Big x={700} y={406} text="más del 20%" size={70} fill={RESULT}/>
      <Quote x={700} y={500} width={500} textWrap text="Se arregló el termómetro. La fiebre siguió." size={32}/>
    </Node>
  </Frame>);
  yield* appear(ley());
  yield* until(ctx, 'argentina');
  yield* all(appear(glass()), level(0.25, 1.4, easeInOutCubic));
  yield* until(ctx, 'oficial');
  yield* appear(off());
  yield* until(ctx, 'internet');
  yield* appear(real());
};

/** S5: thermometer becomes thermostat: a price measures scarcity and also decides supply. */
export const termostato: Visual = function* (view, ctx) {
  const cable = createRef<Line>(), stat = createRef<Node>(), labels = createRef<Node>(), people = createRef<Node>(), hand = createRef<Node>();
  view.add(<Frame>
    <Thermo x={240} y={330} level={0.6}/>
    <Tag x={240} y={530} anchor={[0, -1]} text="MIDE" fill={brand.soft}/>
    <Node ref={stat} opacity={0}>
      <Circle x={560} y={330} size={170} fill={brand.chip} stroke={RESULT} lineWidth={3}/>
      <Big x={560} y={330} anchor={[0, 0]} text="€" size={70} fill={RESULT}/>
      <Tag x={560} y={440} anchor={[0, -1]} text="DECIDE" fill={RESULT}/>
    </Node>
    <Line ref={cable} points={[[645, 330], [760, 330], [760, 200], [900, 200]]} radius={20} stroke={RESULT} lineWidth={3} end={0}/>
    <Node ref={labels} opacity={0}>
      {['cuánto se ofrece', 'a quién se contrata', 'qué se construye'].map((t, i) =>
        <Node><Rect x={900} y={170 + i * 90} offset={TL} width={300} height={60} radius={8} fill={brand.panel} stroke={brand.edge} lineWidth={1.5}/>
          <Body x={920} y={188 + i * 90} text={t} size={22}/></Node>)}
    </Node>
    <Node ref={hand} opacity={0}>
      <Rect x={80} y={560} offset={TL} width={540} height={90} radius={10} fill={brand.panelDeep} stroke={ACTION} lineWidth={2}/>
      <Body x={100} y={575} width={500} textWrap text="Fijar el precio por ley: en manos de quien gobierna." size={22} fill={ACTION}/>
    </Node>
    <Node ref={people} opacity={0}>
      <Rect x={660} y={560} offset={TL} width={540} height={90} radius={10} fill={brand.panelDeep} stroke={RESULT} lineWidth={2}/>
      <Body x={680} y={575} width={500} textWrap text="Cómo responden todos los demás: no." size={22} fill={RESULT}/>
    </Node>
  </Frame>);
  yield* until(ctx, 'termostato');
  yield* appear(stat());
  yield* until(ctx, 'decide');
  yield* all(cable().end(1, 0.8, easeInOutCubic), appear(labels()));
  yield* until(ctx, 'accion');
  yield* appear(hand());
  yield* until(ctx, 'demas');
  yield* appear(people());
};

/** S6: a rent-controlled building. Tenants stay; some flats leave the rental market. */
export const edificio: Visual = function* (view, ctx) {
  const cols = 8, rows = 7, W = 44, Hh = 34;
  const state = createSignal(0), gone = createSignal(0);
  const leaving = new Set([3, 9, 14, 22, 27, 33, 41, 46]); // ~15% of 56
  const flats: Node[] = [];
  const g = createRef<Node>(), winners = createRef<Node>(), losers = createRef<Node>();
  view.add(<Frame>
    <Tag x={80} y={56} text="SAN FRANCISCO · AMPLIACIÓN DEL CONTROL DE ALQUILERES, 1994" fill={brand.muted}/>
    <Node ref={g}>
      <Rect x={300} y={370} width={cols * (W + 14) + 40} height={rows * (Hh + 14) + 60} radius={6} fill={brand.panel} stroke={brand.edge} lineWidth={2}/>
      {Array.from({length: cols * rows}, (_, i) => {
        const x = 300 - ((cols - 1) * (W + 14)) / 2 + (i % cols) * (W + 14), y = 370 - ((rows - 1) * (Hh + 14)) / 2 - 10 + Math.floor(i / cols) * (Hh + 14);
        const r = <Rect x={x} y={y} width={W} height={Hh} radius={3}
          fill={() => leaving.has(i) && gone() > 0.5 ? brand.night : state() > 0.5 && i % 3 !== 1 ? ACTION : brand.tile}
          stroke={() => leaving.has(i) && gone() > 0.5 ? brand.faint : null} lineWidth={1.5} lineDash={[3, 3]}/> as Rect;
        flats.push(r); return r;
      })}
    </Node>
    <Node ref={winners} opacity={0}>
      <Tag x={640} y={170} text="QUIEN YA VIVÍA ALLÍ" fill={ACTION}/>
      <Big x={640} y={196} text="+10 a 20%" size={60} fill={ACTION}/>
      <Body x={640} y={266} width={560} textWrap text="más probabilidad de seguir en su casa" size={22} fill={brand.soft}/>
    </Node>
    <Node ref={losers} opacity={0}>
      <Tag x={640} y={360} text="PISOS EN ALQUILER DE LOS EDIFICIOS AFECTADOS" fill={RESULT}/>
      <Big x={640} y={386} text="−15%" size={60} fill={RESULT}/>
      <Body x={640} y={456} width={560} textWrap text="y el alquiler del resto de la ciudad, +5% (estimación de los autores)" size={22} fill={brand.soft}/>
    </Node>
  </Frame>);
  yield* until(ctx, 'funciono');
  state(1);
  yield* appear(winners());
  yield* until(ctx, 'redujeron');
  gone(1);
  yield* appear(losers());
};

/** S7: dose. US studies cover 37-59% of the median wage; above that there is no data. */
export const dosis: Visual = function* (view, ctx) {
  const L = 140, R = 1140, X = (pct: number) => L + ((R - L) * pct) / 80;
  const band = createRef<Rect>(), void_ = createRef<Node>(), t = createRef<Node>();
  view.add(<Frame>
    <Tag x={80} y={56} text="SALARIO MÍNIMO / SALARIO MEDIANO" fill={brand.muted}/>
    <Rect x={L} y={340} offset={[-1, 0]} width={R - L} height={10} radius={5} fill={brand.rule}/>
    {[0, 20, 40, 60, 80].map(v => <Node><Rect x={X(v)} y={340} width={2} height={26} fill={brand.edge}/><Tag x={X(v)} y={370} anchor={[0, -1]} text={`${v}%`}/></Node>)}
    <Rect ref={band} x={X(37)} y={340} offset={[-1, 0]} width={0} height={60} radius={6} fill={rgba(ACTION, 0.85)}/>
    <Node ref={t} opacity={0}>
      <Big x={(X(37) + X(59)) / 2} y={290} anchor={[0, 1]} text="37% – 59%" size={44} fill={ACTION}/>
      <Body x={(X(37) + X(59)) / 2} y={420} anchor={[0, -1]} width={420} textWrap textAlign="center" text="subidas estudiadas en EE. UU.: sin pérdidas claras de empleo" size={20} fill={brand.soft}/>
    </Node>
    <Node ref={void_} opacity={0}>
      <Rect x={X(59)} y={340} offset={[-1, 0]} width={X(80) - X(59)} height={60} radius={6} stroke={brand.muted} lineWidth={2} lineDash={[8, 6]}/>
      <Big x={(X(59) + X(80)) / 2} y={290} anchor={[0, 1]} text="sin datos" size={40} fill={brand.muted}/>
    </Node>
  </Frame>);
  yield* until(ctx, 'dosis');
  yield* all(band().width(X(59) - X(37), 0.9, easeOutCubic), appear(t()));
  yield* until(ctx, 'encima');
  yield* appear(void_());
};

/** S8: the table that fills up with the video's cases. */
export const tabla: Visual = function* (view, ctx) {
  const p = ctx.beat.props as {cols: string[]; rows: {name: string; marks: string[]; cue?: string}[]; verdictCue?: string};
  const rows = p.rows.map(() => createRef<Node>());
  const cx = (i: number) => 520 + i * 250;
  const mark = (m: string, x: number, y: number) => m === 'y' ? <Circle x={x} y={y} size={30} fill={ACTION}/>
    : m === 'n' ? <Circle x={x} y={y} size={30} stroke={RESULT} lineWidth={3}/>
    : <Node x={x} y={y}><Circle size={30} stroke={ACTION} lineWidth={2}/><Rect x={-7.5} width={15} height={30} fill={ACTION}/></Node>;
  view.add(<Frame>
    {p.cols.map((c, i) => <Body x={cx(i)} y={80} anchor={[0, -1]} width={230} textWrap textAlign="center" text={c} size={20} fill={brand.soft}/>)}
    {p.rows.map((r, k) => <Node ref={rows[k]} opacity={0}>
      <Rect x={80} y={170 + k * 78} offset={TL} width={1120} height={64} radius={10} fill={brand.panelDeep}/>
      <Body x={110} y={202 + k * 78} anchor={[-1, 0]} text={r.name} size={24}/>
      {r.marks.map((m, i) => mark(m, cx(i), 202 + k * 78))}
    </Node>)}
    <Node x={80} y={668}>
      <Circle x={10} size={18} fill={ACTION}/><Tag x={26} anchor={[-1, 0]} text="SÍ"/>
      <Node x={90}><Circle size={18} stroke={ACTION} lineWidth={2}/><Rect x={-4.5} width={9} height={18} fill={ACTION}/></Node><Tag x={106} anchor={[-1, 0]} text="EN PARTE"/>
      <Circle x={230} size={18} stroke={RESULT} lineWidth={2}/><Tag x={246} anchor={[-1, 0]} text="NO"/>
    </Node>
  </Frame>);
  for (const [k, r] of p.rows.entries()) { yield* until(ctx, r.cue); yield* appear(rows[k](), 0.4, 10); }
};

/** S9: an inflated counter. */
export const contador: Visual = function* (view, ctx) {
  const n = createSignal(0), label = createRef<Node>(), q = createRef<Node>();
  view.add(<Frame>
    <Big x={640} y={300} anchor={[0, 0]} text={() => `${Math.round(n())}`} size={200} fill={ACTION}/>
    <Node ref={label} opacity={0}><Tag x={640} y={420} anchor={[0, -1]} text="MEDIDAS APROBADAS" fill={ACTION} size={22}/></Node>
    <Node ref={q} opacity={0}><Quote x={640} y={520} anchor={[0, -1]} width={1000} textWrap textAlign="center" text="¿Y qué han conseguido?" size={44} fill={brand.ivory}/></Node>
  </Frame>);
  yield* all(n(300, 1.8, easeOutCubic), appear(label()));
  yield* until(ctx, 'comprueba');
  yield* appear(q());
};

/** Silent title card after the cold open. */
export const titulo: Visual = function* (view) {
  const t = createRef<Node>(), s = createRef<Node>();
  view.add(<Frame>
    <Node ref={t} opacity={0}><Quote x={640} y={300} anchor={[0, 0]} text="¿Se puede bajar la fiebre por ley?" size={72} fill={brand.ivory}/></Node>
    <Node ref={s} opacity={0}><Tag x={640} y={400} anchor={[0, 0]} text={brand.name} size={22} fill={RESULT}/></Node>
  </Frame>);
  yield* sequence(0.3, appear(t(), 0.6), appear(s(), 0.5));
};

