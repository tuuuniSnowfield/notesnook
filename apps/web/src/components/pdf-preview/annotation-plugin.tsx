/*
This file is part of the Notesnook project (https://notesnook.com/)

Copyright (C) 2023 Streetwriters (Private) Limited

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <http://www.gnu.org/licenses/>.
*/

import React, { createContext, useContext, useRef, useState } from "react";
import { Plugin } from "@react-pdf-viewer/core";
import {
  PDFAnnotations,
  PDFAnnotationStroke,
  PDFAnnotationTool,
  strokeToPathData
} from "./annotation-types";

export type AnnotationContextValue = {
  isActive: boolean;
  tool: PDFAnnotationTool;
  color: string;
  size: number;
  annotations: PDFAnnotations;
  commitStroke: (pageIndex: number, stroke: PDFAnnotationStroke) => void;
  eraseStroke: (pageIndex: number, strokeIndex: number) => void;
};

export const AnnotationContext = createContext<AnnotationContextValue | null>(
  null
);

export function annotationPlugin(): Plugin {
  return {
    renderPageLayer: (props) => (
      <PageAnnotationOverlay
        pageIndex={props.pageIndex}
        width={props.width}
        height={props.height}
      />
    )
  };
}

type PageAnnotationOverlayProps = {
  pageIndex: number;
  width: number;
  height: number;
};

function PageAnnotationOverlay(props: PageAnnotationOverlayProps) {
  const { pageIndex, width, height } = props;
  const context = useContext(AnnotationContext);
  const svgRef = useRef<SVGSVGElement>(null);
  const [currentStroke, setCurrentStroke] =
    useState<PDFAnnotationStroke | null>(null);

  if (!context) return null;

  const {
    isActive,
    tool,
    color,
    size,
    annotations,
    commitStroke,
    eraseStroke
  } = context;
  const strokes = annotations.pages[pageIndex] ?? [];

  const getPoint = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) {
      return { x: 0, y: 0 };
    }
    return {
      x: Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1),
      y: Math.min(Math.max((e.clientY - rect.top) / rect.height, 0), 1)
    };
  };

  const renderStroke = (
    stroke: PDFAnnotationStroke,
    key: number,
    interactive: boolean
  ) => {
    const pathData = strokeToPathData(stroke, width, height);
    const strokeWidth = stroke.size * width;
    return (
      <g key={key}>
        <path
          d={pathData}
          fill="none"
          stroke={stroke.color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={stroke.tool === "highlighter" ? 0.4 : 1}
          pointerEvents="none"
        />
        {interactive && isActive && tool === "eraser" && (
          <path
            d={pathData}
            fill="none"
            stroke="transparent"
            strokeWidth={strokeWidth + 12}
            strokeLinecap="round"
            strokeLinejoin="round"
            pointerEvents="stroke"
            style={{ cursor: "pointer" }}
            onPointerDown={(e) => {
              e.stopPropagation();
              eraseStroke(pageIndex, key);
            }}
          />
        )}
      </g>
    );
  };

  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        zIndex: 2,
        pointerEvents: isActive ? "auto" : "none",
        touchAction: isActive ? "none" : "auto"
      }}
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        style={{ display: "block" }}
        onPointerDown={(e) => {
          if (!isActive || tool === "eraser") return;
          e.currentTarget.setPointerCapture(e.pointerId);
          setCurrentStroke({
            tool,
            color,
            size: tool === "highlighter" ? size * 3 : size,
            points: [getPoint(e)]
          });
        }}
        onPointerMove={(e) => {
          if (!currentStroke) return;
          const point = getPoint(e);
          const lastPoint =
            currentStroke.points[currentStroke.points.length - 1];
          if (
            Math.abs(point.x - lastPoint.x) < 0.001 &&
            Math.abs(point.y - lastPoint.y) < 0.001
          ) {
            return;
          }
          setCurrentStroke({
            ...currentStroke,
            points: [...currentStroke.points, point]
          });
        }}
        onPointerUp={() => {
          if (!currentStroke) return;
          commitStroke(pageIndex, currentStroke);
          setCurrentStroke(null);
        }}
      >
        {strokes.map((stroke, index) => renderStroke(stroke, index, true))}
        {currentStroke && renderStroke(currentStroke, -1, false)}
      </svg>
    </div>
  );
}
