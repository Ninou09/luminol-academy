import { expect, test } from '@playwright/test';
import { getVisualResources } from '../../apps/web/lib/visual-resources/data';
import { visualResourcesCopy } from '../../apps/web/lib/visual-resources/copy';

const path = '/psy-library/visual-resources';
const sampleIds = ['m06', 'm03', 'm02', 'c01', 'w01', 'w03'];
for (const locale of ['en', 'fr', 'ar'] as const) {
  test(`${locale} full branded print sheets preserve every resource type`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const id of sampleIds) {
      const resource = getVisualResources(locale).find(
        (item) => item.id === id,
      )!;
      await page.goto('/' + locale + path + '?resource=' + id);
      const reader = page.locator('[data-atlas-reader][open]');
      await expect(reader).toBeVisible();
      const paper = reader.locator('[data-resource-paper]');
      const print = page.locator('[data-print-resource]');
      await expect(paper.locator('[data-academy-logo]')).toBeVisible();
      await expect(paper.getByRole('heading')).toHaveText(resource.title);
      await expect(print).toBeHidden();
      expect(
        await paper.evaluate((el) => el.scrollWidth <= el.clientWidth),
      ).toBe(true);
      await page.emulateMedia({ media: 'print' });
      await expect(print).toBeVisible();
      await expect(reader).toBeHidden();
      await expect(page.locator('header').first()).toBeHidden();
      await expect(page.locator('[data-resource-card]').first()).toBeHidden();
      await expect(print.locator('[data-academy-logo]')).toBeVisible();
      await expect(print.locator('h2')).toHaveText(resource.title);
      await expect(print).toContainText(resource.subtitle);
      await expect(print).toContainText(visualResourcesCopy[locale].review);
      await expect(print).toContainText(visualResourcesCopy[locale].notice);
      await expect(print.locator('button')).toHaveCount(0);
      // Opaque, uniform outer outlines prevent the clipped-edge appearance.
      const panels = print.locator(
        'figure > figcaption, figure li, table, ol li, [class*="example"]',
      );
      expect(
        await panels.evaluateAll(
          (elements) =>
            elements.length > 0 &&
            elements.every((element) => {
              const style = getComputedStyle(element);
              const widths = [
                style.borderTopWidth,
                style.borderRightWidth,
                style.borderBottomWidth,
                style.borderLeftWidth,
              ];
              const colors = [
                style.borderTopColor,
                style.borderRightColor,
                style.borderBottomColor,
                style.borderLeftColor,
              ];
              const kinds = [
                style.borderTopStyle,
                style.borderRightStyle,
                style.borderBottomStyle,
                style.borderLeftStyle,
              ];
              const bounds = element.getBoundingClientRect();
              const sheet = element
                .closest('[data-print-resource]')!
                .getBoundingClientRect();
              return (
                widths.every(
                  (width) => width === widths[0] && parseFloat(width) >= 1.5,
                ) &&
                colors.every(
                  (color) =>
                    color === colors[0] && !color.includes('transparent'),
                ) &&
                kinds.every((kind) => kind === 'solid') &&
                bounds.left >= sheet.left - 0.5 &&
                bounds.right <= sheet.right + 0.5
              );
            }),
        ),
      ).toBe(true);
      expect(
        await print.evaluate((el) => el.scrollWidth <= el.clientWidth),
      ).toBe(true);
      if ('nodes' in resource) {
        await expect(print.locator('figure li')).toHaveCount(
          resource.nodes.length,
        );
        for (const node of resource.nodes)
          await expect(print).toContainText(node.detail);
        await expect(print).toContainText(resource.example);
      } else if ('rows' in resource) {
        await expect(print.locator('tbody tr')).toHaveCount(
          resource.rows.length,
        );
        await expect(print).toContainText(resource.takeaway);
      } else if (resource.kind === 'tracker') {
        await expect(print.locator('tbody tr')).toHaveCount(7);
      } else {
        await expect(print.locator('ol li')).toHaveCount(
          resource.fields.length,
        );
        await expect(print.locator('li i')).toHaveCount(
          resource.fields.length * 3,
        );
      }
      await page.emulateMedia({ media: 'screen' });
      await expect(reader).toBeVisible();
      await expect(print).toBeHidden();
      await expect(page).toHaveURL(new RegExp('resource=' + id + '$'));
    }
  });
}
