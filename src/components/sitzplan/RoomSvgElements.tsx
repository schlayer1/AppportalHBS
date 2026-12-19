import React, { useEffect, useRef, useState } from 'react';
import { FixtureItem, TableItem } from '../../types/sitzplanTypes';
import { getTableLocalSeats } from './sitzplanEngine';

export const SITZPLAN_PALETTE = {
  floor: '#FBF4E4',
  floorPlank: '#EFE2C6',
  floorGrid: '#E6D6B7',
  floorPrint: '#FFFDF8',
  wall: '#091D2E',
  wallFill: '#DCE4EA',
  sunlight: '#FFF9DF',
  table: '#F6E5C6',
  tableInner: '#FFF3DC',
  tableStroke: '#091D2E',
  tableShadow: '#CBB087',
  chairFill: '#5BB6D6',
  chairBack: '#2A84A8',
  teacherChair: '#77B5A5',
  seat: '#FFFDF8',
  seatStroke: '#091D2E',
  board: '#1B4D3E',
  boardFrame: '#B88753',
  fixture: '#D8EEF4',
  accent: '#B7DDD2',
  accentFg: '#144E46',
  cushionAmber: '#F7B945',
  cushionTeal: '#3B9EC4',
  plantGreen: '#4D9B6A',
  plantDark: '#2E6F48',
  potClay: '#D17B56',
  primary: '#0B7BA7',
  amber: '#F39200',
  teal: '#00A896',
  never: '#DC2626',
  apart: '#F39200',
  good: '#00A896',
  together: '#0B7BA7',
  card: '#FFFFFF',
};

export const RoomFloor: React.FC<{
  w: number;
  h: number;
  gridId?: string;
  fixtures?: FixtureItem[];
  printMode?: boolean;
}> = ({ w, h, gridId = 'hbs-sitzplan-grid', fixtures = [], printMode = false }) => {
  const plankId = `${gridId}-planks`;
  const windows = fixtures.filter((f) => f.kind === 'window');

  return (
    <>
      <defs>
        <pattern id={plankId} width="140" height="44" patternUnits="userSpaceOnUse">
          <rect
            width="140"
            height="44"
            fill={printMode ? SITZPLAN_PALETTE.floorPrint : SITZPLAN_PALETTE.floor}
          />
          <path
            d="M0 22 H140 M0 44 H140 M70 0 V22 M20 22 V44 M110 22 V44"
            fill="none"
            stroke={SITZPLAN_PALETTE.floorPlank}
            strokeOpacity={printMode ? 0.55 : 0.9}
            strokeWidth="1"
          />
        </pattern>
        <pattern id={gridId} width="50" height="50" patternUnits="userSpaceOnUse">
          <path
            d="M 50 0 L 0 0 0 50"
            fill="none"
            stroke={SITZPLAN_PALETTE.floorGrid}
            strokeOpacity={printMode ? 0.35 : 0.55}
            strokeWidth="0.9"
          />
        </pattern>
        <clipPath id={`${gridId}-clip`}>
          <rect x={0} y={0} width={w} height={h} rx={3} />
        </clipPath>
      </defs>

      {/* Outer Ligne-Claire architectural wall frame */}
      <rect
        x={-11}
        y={-11}
        width={w + 22}
        height={h + 22}
        rx={6}
        fill={SITZPLAN_PALETTE.wallFill}
        stroke={SITZPLAN_PALETTE.wall}
        strokeWidth={2}
      />

      {/* Warm maple plank floor */}
      <rect x={0} y={0} width={w} height={h} fill={`url(#${plankId})`} />
      <rect x={0} y={0} width={w} height={h} fill={`url(#${gridId})`} />

      {/* Warm daylight beams cast by windows (Ligne Claire look) */}
      {!printMode && windows.length > 0 && (
        <g clipPath={`url(#${gridId}-clip)`} style={{ pointerEvents: 'none' }}>
          {windows.map((win) => {
            const beamLen = Math.min(270, Math.max(150, Math.min(w, h) * 0.34));
            return (
              <g key={win.id} transform={`translate(${win.x} ${win.y}) rotate(${win.rot})`}>
                <polygon
                  points={`${-win.w / 2 + 6},2 ${win.w / 2 - 6},2 ${win.w / 2 + 34},${beamLen} ${-win.w / 2 + 34},${beamLen}`}
                  fill={SITZPLAN_PALETTE.sunlight}
                  fillOpacity={0.55}
                />
                <polygon
                  points={`${-win.w / 2 + 12},2 ${win.w / 2 - 12},2 ${win.w / 2 + 22},${beamLen * 0.72} ${-win.w / 2 + 22},${beamLen * 0.72}`}
                  fill="#FFFFFF"
                  fillOpacity={0.28}
                />
              </g>
            );
          })}
        </g>
      )}

      {/* Crisp inner room wall outline */}
      <rect
        x={0}
        y={0}
        width={w}
        height={h}
        fill="none"
        stroke={SITZPLAN_PALETTE.wall}
        strokeWidth={2.2}
        rx={2}
      />
    </>
  );
};

export const ChairTopDown: React.FC<{
  x: number;
  y: number;
  seatColor?: string;
  backColor?: string;
  towardTableY?: number;
}> = ({
  x,
  y,
  seatColor = SITZPLAN_PALETTE.chairFill,
  backColor = SITZPLAN_PALETTE.chairBack,
  towardTableY = 1,
}) => {
  const rot = towardTableY < 0 ? 180 : 0;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect x={-14} y={-10} width={28} height={24} rx={8} fill={SITZPLAN_PALETTE.tableShadow} opacity={0.32} />
      <rect
        x={-14}
        y={-13}
        width={28}
        height={22}
        rx={7}
        fill={seatColor}
        stroke={SITZPLAN_PALETTE.wall}
        strokeWidth={1.35}
      />
      <path
        d="M-13 5 Q0 11 13 5 L12 11 Q0 16 -12 11 Z"
        fill={backColor}
        stroke={SITZPLAN_PALETTE.wall}
        strokeWidth={1.35}
        strokeLinejoin="round"
      />
    </g>
  );
};

export const TableShape: React.FC<{
  t: TableItem;
  selected?: boolean;
  showSeats?: boolean;
}> = ({ t, selected, showSeats = true }) => {
  const rx = t.kind === 'single' ? 7 : 11;
  const innerRx = t.kind === 'single' ? 4 : 7;
  const seats = showSeats ? getTableLocalSeats(t) : [];

  return (
    <g transform={`translate(${t.x} ${t.y}) rotate(${t.rot})`}>
      {seats.map((s, idx) => (
        <ChairTopDown
          key={idx}
          x={s.x}
          y={s.y}
          towardTableY={s.y < 0 ? 1 : -1}
        />
      ))}
      <rect
        x={-t.w / 2 + 2}
        y={-t.h / 2 + 4}
        width={t.w}
        height={t.h}
        rx={rx}
        fill={SITZPLAN_PALETTE.tableShadow}
        opacity={0.45}
      />
      <rect
        x={-t.w / 2}
        y={-t.h / 2}
        width={t.w}
        height={t.h}
        rx={rx}
        fill={SITZPLAN_PALETTE.table}
        stroke={selected ? SITZPLAN_PALETTE.primary : SITZPLAN_PALETTE.wall}
        strokeWidth={selected ? 3.5 : 1.75}
      />
      <rect
        x={-t.w / 2 + 4.5}
        y={-t.h / 2 + 4.5}
        width={Math.max(0, t.w - 9)}
        height={Math.max(0, t.h - 9)}
        rx={innerRx}
        fill={SITZPLAN_PALETTE.tableInner}
        fillOpacity={0.38}
        stroke="#C9A875"
        strokeOpacity={0.55}
        strokeWidth={1}
      />
      {t.kind === 'group' && (
        <line
          x1={0}
          x2={0}
          y1={-t.h / 2 + 2}
          y2={t.h / 2 - 2}
          stroke={SITZPLAN_PALETTE.wall}
          strokeOpacity={0.35}
          strokeWidth={1.1}
        />
      )}
    </g>
  );
};

const UprightFixtureText: React.FC<{
  text: string;
  w: number;
  h: number;
  rot: number;
  fill: string;
  teacherPerspective?: boolean;
}> = ({ text, w, h, rot, fill, teacherPerspective = false }) => {
  const fontSize = Math.min(14, h * 0.55, (w - 8) / (text.length * 0.58));
  if (fontSize < 7) return null;
  const effectiveRot = ((rot + (teacherPerspective ? 180 : 0)) % 360 + 360) % 360;
  const flip = effectiveRot > 90 && effectiveRot <= 270;
  return (
    <text
      transform={flip ? 'rotate(180)' : undefined}
      y={fontSize * 0.35}
      textAnchor="middle"
      fontSize={fontSize}
      fontWeight={700}
      fill={fill}
      style={{ pointerEvents: 'none', fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif' }}
    >
      {text}
    </text>
  );
};

export const FixtureShape: React.FC<{
  f: FixtureItem;
  selected?: boolean;
  teacherPerspective?: boolean;
}> = ({ f, selected, teacherPerspective = false }) => {
  const selStroke = selected ? SITZPLAN_PALETTE.primary : undefined;
  const strokeW = selected ? 3 : 1.5;
  const { w, h } = f;

  let inner: React.ReactNode;

  switch (f.kind) {
    case 'stool':
      inner = (
        <>
          <ellipse cy={2.5} rx={w / 2} ry={h / 2} fill={SITZPLAN_PALETTE.tableShadow} opacity={0.35} />
          <ellipse
            rx={w / 2}
            ry={h / 2}
            fill={SITZPLAN_PALETTE.cushionAmber}
            stroke={selStroke ?? SITZPLAN_PALETTE.wall}
            strokeWidth={strokeW}
          />
          <ellipse
            rx={w * 0.34}
            ry={h * 0.34}
            fill="none"
            stroke={SITZPLAN_PALETTE.wall}
            strokeOpacity={0.35}
          />
          <circle r={2.2} fill={SITZPLAN_PALETTE.wall} opacity={0.55} />
        </>
      );
      break;
    case 'readingTable':
      inner = (
        <>
          <ellipse cy={3} rx={w / 2} ry={h / 2} fill={SITZPLAN_PALETTE.tableShadow} opacity={0.4} />
          <ellipse
            rx={w / 2}
            ry={h / 2}
            fill={SITZPLAN_PALETTE.table}
            stroke={selStroke ?? SITZPLAN_PALETTE.wall}
            strokeWidth={strokeW + 0.3}
          />
          <ellipse
            rx={w / 2 - 4.5}
            ry={h / 2 - 4.5}
            fill={SITZPLAN_PALETTE.tableInner}
            fillOpacity={0.45}
            stroke="#C9A875"
          />
          <UprightFixtureText
            text="Lesetisch"
            w={w * 0.8}
            h={h * 0.6}
            rot={f.rot}
            fill={SITZPLAN_PALETTE.wall}
            teacherPerspective={teacherPerspective}
          />
        </>
      );
      break;
    case 'bookshelf': {
      const bookColors = ['#0B7BA7', '#4D9B6A', '#F7B945', '#D17B56', '#3B9EC4', '#1B4D3E'];
      const bookCount = Math.max(5, Math.floor((w - 14) / 10));
      inner = (
        <>
          <rect
            x={-w / 2 + 2}
            y={-h / 2 + 3}
            width={w}
            height={h}
            rx={4}
            fill={SITZPLAN_PALETTE.tableShadow}
            opacity={0.4}
          />
          <rect
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h}
            rx={4}
            fill={SITZPLAN_PALETTE.table}
            stroke={selStroke ?? SITZPLAN_PALETTE.wall}
            strokeWidth={strokeW + 0.2}
          />
          {Array.from({ length: bookCount }, (_, idx) => (
            <rect
              key={idx}
              x={-w / 2 + 7 + (idx * (w - 14)) / bookCount}
              y={-h / 2 + 5}
              width={Math.max(3, (w - 14) / bookCount - 2)}
              height={h - 10}
              rx={1.5}
              fill={bookColors[idx % bookColors.length]}
              stroke={SITZPLAN_PALETTE.wall}
              strokeWidth={0.85}
            />
          ))}
        </>
      );
      break;
    }
    case 'bench':
      inner = (
        <>
          <rect
            x={-w / 2 + 2}
            y={-h / 2 + 3}
            width={w}
            height={h}
            rx={7}
            fill={SITZPLAN_PALETTE.tableShadow}
            opacity={0.35}
          />
          <rect
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h}
            rx={7}
            fill={SITZPLAN_PALETTE.table}
            stroke={selStroke ?? SITZPLAN_PALETTE.wall}
            strokeWidth={strokeW}
          />
          <rect
            x={-w / 2 + 5}
            y={-h / 2 + 5}
            width={w - 10}
            height={h - 10}
            rx={5}
            fill={SITZPLAN_PALETTE.accent}
            stroke={SITZPLAN_PALETTE.wall}
            strokeOpacity={0.45}
            strokeWidth={1}
          />
          <line
            x1={0}
            x2={0}
            y1={-h / 2 + 7}
            y2={h / 2 - 7}
            stroke={SITZPLAN_PALETTE.wall}
            strokeOpacity={0.3}
          />
        </>
      );
      break;
    case 'board':
      inner = (
        <>
          {/* Wooden chalkboard frame + chalk tray */}
          <rect
            x={-w / 2 - 2}
            y={-h / 2 - 2}
            width={w + 4}
            height={h + 4}
            rx={3}
            fill={SITZPLAN_PALETTE.boardFrame}
            stroke={selStroke ?? SITZPLAN_PALETTE.wall}
            strokeWidth={selected ? 3 : 1.5}
          />
          <rect
            x={-w / 2 + 2}
            y={-h / 2 + 2}
            width={Math.max(0, w - 4)}
            height={Math.max(0, h - 4)}
            rx={2}
            fill={SITZPLAN_PALETTE.board}
          />
          {/* Small chalk pieces on tray edge */}
          <rect x={-w * 0.25} y={h / 2 - 1} width={16} height={3} rx={1} fill="#FFFFFF" opacity={0.9} />
          <rect x={w * 0.2} y={h / 2 - 1} width={12} height={3} rx={1} fill={SITZPLAN_PALETTE.cushionAmber} />
          <UprightFixtureText
            text="Tafel · Vorne"
            w={w}
            h={h}
            rot={f.rot}
            fill={SITZPLAN_PALETTE.floorPrint}
            teacherPerspective={teacherPerspective}
          />
        </>
      );
      break;
    case 'door': {
      const swingR = Math.min(54, Math.max(36, w - 6));
      inner = (
        <>
          {/* Door opening cutout */}
          <rect
            x={-w / 2}
            y={-h / 2 - 1}
            width={w}
            height={h + 2}
            fill={SITZPLAN_PALETTE.floor}
            stroke={selStroke ?? SITZPLAN_PALETTE.wall}
            strokeWidth={selected ? 2.5 : 1.2}
          />
          {/* Architectural 90-degree dashed swing arc into room */}
          <path
            d={`M ${-w / 2 + 3} 2 L ${-w / 2 + 3} ${swingR} A ${swingR} ${swingR} 0 0 0 ${-w / 2 + 3 + swingR} 2`}
            fill="none"
            stroke={SITZPLAN_PALETTE.wall}
            strokeOpacity={0.55}
            strokeWidth={1.3}
            strokeDasharray="4 4"
            style={{ pointerEvents: 'none' }}
          />
          {/* Solid open door leaf */}
          <rect
            x={-w / 2 + 1}
            y={0}
            width={5}
            height={swingR}
            rx={2}
            fill={SITZPLAN_PALETTE.table}
            stroke={SITZPLAN_PALETTE.wall}
            strokeWidth={1.2}
          />
        </>
      );
      break;
    }
    case 'window': {
      const plantOffsets = w >= 170 ? [-w * 0.28, 0, w * 0.28] : [-w * 0.22, w * 0.22];
      inner = (
        <>
          {/* Window frame + sky-blue panes */}
          <rect
            x={-w / 2}
            y={-h / 2 - 1}
            width={w}
            height={h + 2}
            rx={2}
            fill="#BCE3F5"
            stroke={selStroke ?? SITZPLAN_PALETTE.wall}
            strokeWidth={strokeW}
          />
          <line
            x1={-w / 2}
            x2={w / 2}
            y1={0}
            y2={0}
            stroke="#FFFFFF"
            strokeWidth={2.5}
          />
          {[-1 / 6, 1 / 6].map((frac) => (
            <line
              key={frac}
              x1={w * frac}
              x2={w * frac}
              y1={-h / 2 - 1}
              y2={h / 2 + 1}
              stroke={SITZPLAN_PALETTE.wall}
              strokeWidth={1.4}
            />
          ))}
          {/* Interior windowsill with cheerful Ligne-Claire potted plants */}
          <rect
            x={-w / 2 + 6}
            y={h / 2}
            width={Math.max(0, w - 12)}
            height={11}
            rx={2}
            fill={SITZPLAN_PALETTE.floorPrint}
            stroke={SITZPLAN_PALETTE.wall}
            strokeWidth={1.1}
          />
          {plantOffsets.map((px, idx) => (
            <g key={idx} transform={`translate(${px} ${h / 2 + 9})`} style={{ pointerEvents: 'none' }}>
              <circle r={6.5} fill={SITZPLAN_PALETTE.potClay} stroke={SITZPLAN_PALETTE.wall} strokeWidth={1} />
              <ellipse cx={-4} cy={-2} rx={5.5} ry={3} transform="rotate(-25)" fill={SITZPLAN_PALETTE.plantGreen} stroke={SITZPLAN_PALETTE.wall} strokeWidth={0.9} />
              <ellipse cx={4} cy={-1} rx={5.5} ry={3} transform="rotate(28)" fill={SITZPLAN_PALETTE.plantGreen} stroke={SITZPLAN_PALETTE.wall} strokeWidth={0.9} />
              <ellipse cx={0} cy={3} rx={4.5} ry={2.8} fill={SITZPLAN_PALETTE.plantDark} stroke={SITZPLAN_PALETTE.wall} strokeWidth={0.9} />
            </g>
          ))}
        </>
      );
      break;
    }
    case 'sink':
      inner = (
        <>
          {/* Teal vanity cabinet + white porcelain basin */}
          <rect
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h}
            rx={6}
            fill="#9BD4DF"
            stroke={selStroke ?? SITZPLAN_PALETTE.wall}
            strokeWidth={strokeW}
          />
          <rect
            x={-w * 0.4}
            y={-h * 0.34}
            width={w * 0.8}
            height={h * 0.72}
            rx={8}
            fill="#FFFFFF"
            stroke={SITZPLAN_PALETTE.wall}
            strokeWidth={1.4}
          />
          <ellipse
            cx={0}
            cy={h * 0.06}
            rx={w * 0.28}
            ry={h * 0.23}
            fill={SITZPLAN_PALETTE.fixture}
            stroke={SITZPLAN_PALETTE.wall}
            strokeWidth={1.2}
          />
          <circle cx={0} cy={h * 0.06} r={2.5} fill={SITZPLAN_PALETTE.wall} />
          <rect x={-3} y={-h * 0.34} width={6} height={h * 0.25} rx={2} fill={SITZPLAN_PALETTE.wall} />
        </>
      );
      break;
    case 'bin':
      inner = (
        <>
          <circle
            r={w / 2}
            fill={SITZPLAN_PALETTE.chairFill}
            stroke={selStroke ?? SITZPLAN_PALETTE.wall}
            strokeWidth={selected ? 3 : 1.75}
          />
          <circle r={w / 2 - 5} fill="#E6F4F8" stroke={SITZPLAN_PALETTE.wall} strokeWidth={1.1} />
          {[-1, 0, 1].map((n) => (
            <line
              key={n}
              x1={n * w * 0.16}
              x2={n * w * 0.16}
              y1={-w * 0.16}
              y2={w * 0.16}
              stroke={SITZPLAN_PALETTE.wall}
              strokeWidth={1.3}
              strokeLinecap="round"
            />
          ))}
        </>
      );
      break;
    case 'cabinet': {
      const doors = Math.max(1, Math.round(w / 60));
      inner = (
        <>
          <rect
            x={-w / 2 + 2}
            y={-h / 2 + 3}
            width={w}
            height={h}
            rx={4}
            fill={SITZPLAN_PALETTE.tableShadow}
            opacity={0.4}
          />
          <rect
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h}
            rx={4}
            fill={SITZPLAN_PALETTE.table}
            stroke={selStroke ?? SITZPLAN_PALETTE.wall}
            strokeWidth={strokeW + 0.2}
          />
          <rect
            x={-w / 2 + 4}
            y={-h / 2 + 4}
            width={Math.max(0, w - 8)}
            height={Math.max(0, h - 8)}
            rx={2}
            fill={SITZPLAN_PALETTE.tableInner}
            fillOpacity={0.35}
          />
          {Array.from({ length: doors - 1 }, (_, idx) => (
            <line
              key={idx}
              x1={-w / 2 + ((idx + 1) * w) / doors}
              x2={-w / 2 + ((idx + 1) * w) / doors}
              y1={-h / 2}
              y2={h / 2}
              stroke={SITZPLAN_PALETTE.wall}
              strokeOpacity={0.45}
              strokeWidth={1}
            />
          ))}
          <UprightFixtureText
            text="Schrank"
            w={w}
            h={h}
            rot={f.rot}
            fill={SITZPLAN_PALETTE.wall}
            teacherPerspective={teacherPerspective}
          />
        </>
      );
      break;
    }
    case 'carpet': {
      const showCushions = w >= 140 && h >= 100;
      inner = (
        <>
          {/* Soft rug fringe ticks on left/right */}
          {Array.from({ length: Math.max(4, Math.floor(h / 18)) }, (_, idx) => {
            const fy = -h / 2 + 12 + idx * ((h - 24) / Math.max(3, Math.floor(h / 18) - 1));
            return (
              <g key={idx} stroke={SITZPLAN_PALETTE.wall} strokeOpacity={0.45} strokeWidth={1.2}>
                <line x1={-w / 2 - 5} x2={-w / 2} y1={fy} y2={fy} />
                <line x1={w / 2} x2={w / 2 + 5} y1={fy} y2={fy} />
              </g>
            );
          })}
          {/* Sage/teal woven rug */}
          <rect
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h}
            rx={10}
            fill={SITZPLAN_PALETTE.accent}
            stroke={selStroke ?? SITZPLAN_PALETTE.wall}
            strokeWidth={strokeW + 0.2}
          />
          <rect
            x={-w / 2 + 10}
            y={-h / 2 + 10}
            width={Math.max(0, w - 20)}
            height={Math.max(0, h - 20)}
            rx={6}
            fill="#CEEAE2"
            stroke={SITZPLAN_PALETTE.accentFg}
            strokeOpacity={0.4}
            strokeDasharray="6 4"
          />
          {/* Geometric center diamond */}
          <polygon
            points={`0,${-h * 0.22} ${w * 0.16},0 0,${h * 0.22} ${-w * 0.16},0`}
            fill="#E3F4EE"
            stroke={SITZPLAN_PALETTE.accentFg}
            strokeOpacity={0.35}
          />
          {/* Ligne Claire floor cushions in reading corner */}
          {showCushions && (
            <g style={{ pointerEvents: 'none' }}>
              <circle cx={-w * 0.28} cy={-h * 0.24} r={16} fill={SITZPLAN_PALETTE.cushionAmber} stroke={SITZPLAN_PALETTE.wall} strokeWidth={1.3} />
              <circle cx={-w * 0.28} cy={-h * 0.24} r={2} fill={SITZPLAN_PALETTE.wall} />
              <circle cx={w * 0.28} cy={-h * 0.22} r={16} fill={SITZPLAN_PALETTE.cushionTeal} stroke={SITZPLAN_PALETTE.wall} strokeWidth={1.3} />
              <circle cx={w * 0.28} cy={-h * 0.22} r={2} fill={SITZPLAN_PALETTE.wall} />
              <circle cx={-w * 0.24} cy={h * 0.24} r={15} fill={SITZPLAN_PALETTE.cushionTeal} stroke={SITZPLAN_PALETTE.wall} strokeWidth={1.3} />
              <circle cx={-w * 0.24} cy={h * 0.24} r={2} fill={SITZPLAN_PALETTE.wall} />
              <circle cx={w * 0.25} cy={h * 0.24} r={15} fill={SITZPLAN_PALETTE.cushionAmber} stroke={SITZPLAN_PALETTE.wall} strokeWidth={1.3} />
              <circle cx={w * 0.25} cy={h * 0.24} r={2} fill={SITZPLAN_PALETTE.wall} />
            </g>
          )}
          <UprightFixtureText
            text="Leseecke"
            w={w * 0.55}
            h={h * 0.35}
            rot={f.rot}
            fill={SITZPLAN_PALETTE.accentFg}
            teacherPerspective={teacherPerspective}
          />
        </>
      );
      break;
    }
    default:
      inner = (
        <>
          {/* Sage-green teacher chair behind desk */}
          <ChairTopDown
            x={0}
            y={-h / 2 - 14}
            seatColor={SITZPLAN_PALETTE.teacherChair}
            backColor="#589787"
            towardTableY={1}
          />
          {/* Crisp shadow */}
          <rect
            x={-w / 2 + 2}
            y={-h / 2 + 4}
            width={w}
            height={h}
            rx={7}
            fill={SITZPLAN_PALETTE.tableShadow}
            opacity={0.45}
          />
          <rect
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h}
            rx={7}
            fill={SITZPLAN_PALETTE.table}
            stroke={selStroke ?? SITZPLAN_PALETTE.wall}
            strokeWidth={strokeW + 0.2}
          />
          {/* Open laptop & coffee mug detail (Ligne Claire) */}
          <rect
            x={-14}
            y={-h * 0.34}
            width={28}
            height={18}
            rx={2.5}
            fill="#DCE4EA"
            stroke={SITZPLAN_PALETTE.wall}
            strokeWidth={1.1}
          />
          <rect x={-10} y={-h * 0.3} width={20} height={9} rx={1} fill="#FFFFFF" stroke={SITZPLAN_PALETTE.wall} strokeWidth={0.8} />
          <circle cx={-w * 0.32} cy={0} r={6} fill="#FFFFFF" stroke={SITZPLAN_PALETTE.wall} strokeWidth={1.1} />
          <circle cx={-w * 0.32} cy={0} r={3.4} fill="#8E6C48" />
          <rect
            x={w * 0.22}
            y={-h * 0.28}
            width={18}
            height={22}
            rx={2}
            fill="#FFFDF8"
            stroke={SITZPLAN_PALETTE.wall}
            strokeWidth={1}
          />
          <g transform={`translate(0 ${h * 0.24})`}>
            <UprightFixtureText
              text="Lehrerpult"
              w={w * 0.72}
              h={16}
              rot={f.rot}
              fill={SITZPLAN_PALETTE.wall}
              teacherPerspective={teacherPerspective}
            />
          </g>
        </>
      );
  }

  return <g transform={`translate(${f.x} ${f.y}) rotate(${f.rot})`}>{inner}</g>;
};

export function useIsMobileViewport(breakpoint = 768): boolean {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
    const update = () => setIsMobile(window.innerWidth < breakpoint);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [breakpoint]);
  return isMobile;
}

/**
 * Touch-Pinch & Pan Workspace für iPhone/iPad (2-Finger-Zoom & -Pan ohne Objekt-Drag zu stören)
 */
export const TouchWorkspace: React.FC<{
  children: React.ReactNode;
  drawing?: boolean;
}> = ({ children, drawing = false }) => {
  const isMobile = useIsMobileViewport();
  const [transform, setTransform] = useState({ scale: 1, x: 0, y: 0 });
  const touchesRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ dist: number; scale: number; midX: number; midY: number; x: number; y: number } | null>(null);
  const panStartRef = useRef<{ clientX: number; clientY: number; x: number; y: number } | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  if (!isMobile) {
    return <>{children}</>;
  }

  const clampPos = (scale: number, x: number, y: number) => {
    const el = containerRef.current;
    if (!el || scale <= 1) return { scale: 1, x: 0, y: 0 };
    const maxX = (el.clientWidth * (scale - 1)) / 2 + 40;
    const maxY = (el.clientHeight * (scale - 1)) / 2 + 40;
    return {
      scale,
      x: Math.max(-maxX, Math.min(maxX, x)),
      y: Math.max(-maxY, Math.min(maxY, y)),
    };
  };

  return (
    <div
      ref={containerRef}
      className="relative h-full min-h-0 min-w-0 flex-1 overflow-hidden touch-none"
      onTouchStart={(e) => {
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          touchesRef.current.set(t.identifier, { x: t.clientX, y: t.clientY });
        }
        if (e.touches.length === 2) {
          const [a, b] = [e.touches[0], e.touches[1]];
          const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
          pinchStartRef.current = {
            dist,
            scale: transform.scale,
            midX: (a.clientX + b.clientX) / 2,
            midY: (a.clientY + b.clientY) / 2,
            x: transform.x,
            y: transform.y,
          };
          panStartRef.current = null;
        } else if (e.touches.length === 1 && transform.scale > 1.05 && !drawing) {
          const target = e.target as Element | null;
          if (!target?.closest('[data-room-object],[data-seat]')) {
            panStartRef.current = {
              clientX: e.touches[0].clientX,
              clientY: e.touches[0].clientY,
              x: transform.x,
              y: transform.y,
            };
          }
        }
      }}
      onTouchMove={(e) => {
        if (e.touches.length === 2 && pinchStartRef.current) {
          e.preventDefault();
          const [a, b] = [e.touches[0], e.touches[1]];
          const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
          const midX = (a.clientX + b.clientX) / 2;
          const midY = (a.clientY + b.clientY) / 2;
          const nextScale = Math.max(1, Math.min(3, (pinchStartRef.current.scale * dist) / Math.max(1, pinchStartRef.current.dist)));
          const dx = midX - pinchStartRef.current.midX;
          const dy = midY - pinchStartRef.current.midY;
          setTransform(clampPos(nextScale, pinchStartRef.current.x + dx, pinchStartRef.current.y + dy));
        } else if (e.touches.length === 1 && panStartRef.current) {
          const dx = e.touches[0].clientX - panStartRef.current.clientX;
          const dy = e.touches[0].clientY - panStartRef.current.clientY;
          setTransform(clampPos(transform.scale, panStartRef.current.x + dx, panStartRef.current.y + dy));
        }
      }}
      onTouchEnd={(e) => {
        for (let i = 0; i < e.changedTouches.length; i++) {
          touchesRef.current.delete(e.changedTouches[i].identifier);
        }
        if (e.touches.length < 2) pinchStartRef.current = null;
        if (e.touches.length === 0) panStartRef.current = null;
      }}
    >
      <div
        className="h-full w-full origin-center transition-transform duration-75"
        style={{
          transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
        }}
      >
        {children}
      </div>
      {transform.scale > 1.08 && (
        <button
          type="button"
          onClick={() => setTransform({ scale: 1, x: 0, y: 0 })}
          className="absolute bottom-3 right-3 z-20 rounded-full bg-white/95 border border-hbs-slate-border px-3 py-1.5 text-xs font-bold text-hbs-slate-dark shadow-md"
        >
          Zoom 100%
        </button>
      )}
    </div>
  );
};
