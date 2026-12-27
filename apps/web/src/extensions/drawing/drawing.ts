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

import { Node, mergeAttributes, createNodeView } from "@notesnook/editor";
import { DrawingComponent } from "./component";
import type { DrawingAttributes } from "./types";

export const DrawingNode = Node.create({
  name: "drawing",
  group: "block",
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      scene: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-scene"),
        renderHTML: (attributes) =>
          attributes.scene ? { "data-scene": attributes.scene } : {}
      },
      svg: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-svg"),
        renderHTML: (attributes) =>
          attributes.svg ? { "data-svg": attributes.svg } : {}
      }
    };
  },

  parseHTML() {
    return [{ tag: "div[data-scene]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes)];
  },

  addNodeView() {
    return createNodeView(DrawingComponent, {
      shouldUpdate: (prev, next) =>
        prev.attrs.scene !== next.attrs.scene ||
        prev.attrs.svg !== next.attrs.svg,
      forceEnableSelection: true
    });
  }
});

export type { DrawingAttributes };
