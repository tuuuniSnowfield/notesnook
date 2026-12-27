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

import { expect, test } from "vitest";
import { getHTMLFromFragment } from "@tiptap/core";
import { createEditor, h } from "../../../../test-utils";
import { DrawingNode } from "../drawing";
import { AttachmentNode } from "../../attachment/attachment";
import { parseStrokes, serializeStrokes } from "../types";

const strokes = [
  {
    tool: "pen",
    color: "#000000",
    size: 8,
    points: [
      { x: 10, y: 10 },
      { x: 100, y: 100 }
    ]
  }
];

test("insertDrawing command inserts a drawing node with attributes", () => {
  const { editor } = createEditor({
    element: h("div"),
    extensions: {
      drawing: DrawingNode
    }
  });

  editor.commands.insertDrawing({
    strokes: serializeStrokes(strokes),
    width: 800,
    height: 500
  });

  const drawing = editor.state.doc.firstChild;
  expect(drawing?.type.name).toBe("drawing");
  expect(drawing?.attrs.width).toBe(800);
  expect(drawing?.attrs.height).toBe(500);
  expect(parseStrokes(drawing?.attrs.strokes)).toEqual(strokes);
});

test("drawing node survives HTML roundtrip", () => {
  const strokesJson = serializeStrokes(strokes);
  const { editor } = createEditor({
    element: h("div"),
    extensions: {
      drawing: DrawingNode
    },
    initialContent: `<div data-strokes='${strokesJson}' data-width="800" data-height="500"></div>`
  });

  const drawing = editor.state.doc.firstChild;
  expect(drawing?.type.name).toBe("drawing");
  expect(drawing?.attrs.width).toBe(800);
  expect(drawing?.attrs.height).toBe(500);
  expect(parseStrokes(drawing?.attrs.strokes)).toEqual(strokes);

  const html = getHTMLFromFragment(editor.state.doc.content, editor.schema);
  expect(html).toContain("data-strokes");
  expect(html).toContain("data-width");
  expect(html).toContain("data-height");
});

test("attachment annotations attribute survives HTML roundtrip", () => {
  const annotations = JSON.stringify({
    version: 1,
    pages: { 0: strokes }
  });
  const { editor } = createEditor({
    element: h("div"),
    extensions: {
      attachment: AttachmentNode
    },
    initialContent: `<span data-hash="test-hash" data-filename="test.pdf" data-mime="application/pdf" data-size="100" data-annotations='${annotations}'></span>`
  });

  let found: string | undefined;
  editor.state.doc.descendants((node) => {
    if (node.type.name === "attachment") {
      found = node.attrs.annotations;
      return false;
    }
    return true;
  });
  expect(found).toBe(annotations);

  const html = getHTMLFromFragment(editor.state.doc.content, editor.schema);
  expect(html).toContain("data-annotations");
});

test("parseStrokes returns empty array for invalid input", () => {
  expect(parseStrokes(undefined)).toEqual([]);
  expect(parseStrokes("not json")).toEqual([]);
  expect(parseStrokes("{}")).toEqual([]);
});
