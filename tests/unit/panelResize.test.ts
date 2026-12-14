import { describe, expect, it } from 'vitest';
import {
  clampPanelIntoViewport,
  clampPanelPosition,
  clampPanelSize,
  layoutViewportSize,
  panelGeomKey,
  panelSizeLegacyKey,
  readStoredPanelGeom,
  readStoredPanelSize,
  resizeFromCorner,
} from '../../src/core/panelResize';

describe('panelResize', () => {
  it('clamps to min and max', () => {
    expect(clampPanelSize(10, 10, { minW: 320, minH: 200, maxW: 800, maxH: 600 })).toEqual({
      width: 320,
      height: 200,
    });
    expect(clampPanelSize(900, 700, { minW: 320, minH: 200, maxW: 800, maxH: 600 })).toEqual({
      width: 800,
      height: 600,
    });
  });

  it('grows from the corner', () => {
    expect(resizeFromCorner({ width: 400, height: 300 }, 50, 40, { minW: 320, minH: 200, maxW: 900, maxH: 700 })).toEqual({
      width: 450,
      height: 340,
    });
  });

  it('reads a remembered size', () => {
    expect(readStoredPanelSize({ width: 500, height: 400 }, { minW: 320, minH: 200, maxW: 900, maxH: 700 })).toEqual({
      width: 500,
      height: 400,
    });
    expect(readStoredPanelSize(null)).toBe(null);
    expect(readStoredPanelSize({ width: 'x' })).toBe(null);
  });

  it('shares geometry keys across sites and keeps position on screen', () => {
    expect(panelGeomKey('media')).toBe('ch-panel-geom:media');
    expect(panelSizeLegacyKey('media', 'example.com')).toBe('ch-panel-size:media:example.com');
    expect(clampPanelPosition(-40, 900, { width: 800, height: 600 })).toEqual({ left: 8, top: 520 });
    expect(
      readStoredPanelGeom(
        { width: 500, height: 400, left: 40, top: 60 },
        { minW: 320, minH: 200, maxW: 900, maxH: 700 },
      ),
    ).toEqual({ width: 500, height: 400, left: 40, top: 60 });
    expect(readStoredPanelGeom({ width: 500, height: 400 })).toEqual({ width: 500, height: 400 });
    expect(clampPanelIntoViewport(900, 700, { width: 400, height: 300 }, { width: 800, height: 600 })).toEqual({
      left: 392,
      top: 292,
    });
  });

  it('layoutViewportSize prefers visualViewport', () => {
    const win = {
      innerWidth: 1200,
      innerHeight: 800,
      visualViewport: { width: 640, height: 480 },
    };
    expect(layoutViewportSize(win as Window)).toEqual({ width: 640, height: 480 });
  });
});

