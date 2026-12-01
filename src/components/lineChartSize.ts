import { minWidthFor } from './scrollLayout';

/** viewBox width of `LineChart`. */
export const LINE_CHART_W = 560;

/**
 * Width (px) below which the chart's 11-unit tick labels would render under 10 px (ARCHITECTURE §8).
 * On a phone, wrap the chart in `<ScrollArea minWidth={LINE_CHART_MIN_WIDTH}>`.
 */
export const LINE_CHART_MIN_WIDTH = minWidthFor(LINE_CHART_W, 11);
