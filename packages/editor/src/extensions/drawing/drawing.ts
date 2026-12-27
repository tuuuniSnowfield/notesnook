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

import { Node, mergeAttributes } from "@tiptap/core";
import { hasSameAttributes } from "../../utils/prosemirror.js";
import { getDataAttribute } from "../attachment/index.js";
import { createNodeView } from "../react/index.js";
import { DrawingComponent } from "./component.js";
import { DrawingAttributes } from "./types.js";

export interface DrawingOptions {
  HTMLAttributes: Record<string, unknown>;
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    drawing: {
      insertDrawing: (drawing: DrawingAttributes) => ReturnType;
    };
  }
}

export const DrawingNode = Node.create<DrawingOptions>({
  name: "drawing",
  draggable: true,
  selectable: true,
  atom: true,

  addOptions() {
    return {
      HTMLAttributes: {}
    };
  },

  group() {
    return "block";
  },

  addAttributes() {
    return {
      strokes: getDataAttribute("strokes"),
      width: {
        default: 800,
        parseHTML: (element) => Number(element.dataset.width) || 800,
        renderHTML: (attributes) => ({
          "data-width": attributes.width
        })
      },
      height: {
        default: 500,
        parseHTML: (element) => Number(element.dataset.height) || 500,
        renderHTML: (attributes) => ({
          "data-height": attributes.height
        })
      }
    };
  },

  parseHTML() {
    return [
      {
        tag: "div[data-strokes]"
      }
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes)
    ];
  },

  addCommands() {
    return {
      insertDrawing:
        (drawing) =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: drawing
          });
        }
    };
  },

  addNodeView() {
    return createNodeView(DrawingComponent, {
      shouldUpdate: (prev, next) => !hasSameAttributes(prev.attrs, next.attrs),
      forceEnableSelection: true
    });
  }
});
