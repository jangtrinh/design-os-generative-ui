import { JSDOM } from "jsdom";

/** Import before react-dom: it decides at load time whether a DOM is present. */
export const dom = new JSDOM('<!DOCTYPE html><div id="root"></div>', { pretendToBeVisual: true });

Object.assign(globalThis, {
  window: dom.window,
  document: dom.window.document,
  CustomEvent: dom.window.CustomEvent,
  IS_REACT_ACT_ENVIRONMENT: true,
});
