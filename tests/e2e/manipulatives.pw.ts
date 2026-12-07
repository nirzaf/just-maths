import { expect, test, type Locator, type Page } from '@playwright/test';
import { generatedLessonSummaries } from '../../lib/curriculum/index.generated';

interface ManipulativeTarget {
  lessonId: string;
  objectiveId: string;
  kind: string;
  action:
    'number' | 'range' | 'factor' | 'timetable' | 'solid' | 'table' | 'chart';
  label?: string;
}

const TARGETS: readonly ManipulativeTarget[] = [
  {
    lessonId: 'L01',
    objectiveId: 'L01-A',
    kind: 'place-value',
    action: 'number',
    label: 'Change the number',
  },
  {
    lessonId: 'L02',
    objectiveId: 'L02-C',
    kind: 'base-ten',
    action: 'number',
    label: 'Number represented',
  },
  {
    lessonId: 'L02',
    objectiveId: 'L02-A',
    kind: 'number-line',
    action: 'range',
  },
  {
    lessonId: 'L05',
    objectiveId: 'L05-A',
    kind: 'roman',
    action: 'number',
    label: 'Roman numeral',
  },
  {
    lessonId: 'L06',
    objectiveId: 'L06-A',
    kind: 'sequence',
    action: 'number',
    label: 'Term',
  },
  {
    lessonId: 'L07',
    objectiveId: 'L07-C',
    kind: 'column',
    action: 'number',
    label: 'Operand 1',
  },
  {
    lessonId: 'L10',
    objectiveId: 'L10-A',
    kind: 'money',
    action: 'number',
    label: 'First item price (QAR)',
  },
  {
    lessonId: 'L11',
    objectiveId: 'L11-A',
    kind: 'factor-grid',
    action: 'factor',
  },
  {
    lessonId: 'L12',
    objectiveId: 'L12-B',
    kind: 'arrays',
    action: 'number',
    label: 'Rows',
  },
  {
    lessonId: 'L12',
    objectiveId: 'L12-C',
    kind: 'solid',
    action: 'solid',
    label: 'Width in cubes',
  },
  {
    lessonId: 'L17',
    objectiveId: 'L17-A',
    kind: 'fraction-bars',
    action: 'number',
    label: 'Bar 1 numerator',
  },
  {
    lessonId: 'L25',
    objectiveId: 'L25-A',
    kind: 'hundred-grid',
    action: 'range',
  },
  {
    lessonId: 'L27',
    objectiveId: 'L27-A',
    kind: 'measurement',
    action: 'range',
  },
  {
    lessonId: 'L31',
    objectiveId: 'L31-A',
    kind: 'rectilinear',
    action: 'number',
    label: 'Width',
  },
  { lessonId: 'L34', objectiveId: 'L34-A', kind: 'clock', action: 'range' },
  {
    lessonId: 'L35',
    objectiveId: 'L35-B',
    kind: 'protractor',
    action: 'number',
    label: 'Rotate the arm (degrees)',
  },
  { lessonId: 'L37', objectiveId: 'L37-A', kind: 'polygon', action: 'range' },
  {
    lessonId: 'L41',
    objectiveId: 'L41-A',
    kind: 'coordinates',
    action: 'number',
    label: 'Point x',
  },
  {
    lessonId: 'L45',
    objectiveId: 'L45-A',
    kind: 'table',
    action: 'table',
    label: 'Row 1, column 1',
  },
  {
    lessonId: 'L46',
    objectiveId: 'L46-A',
    kind: 'timetable',
    action: 'timetable',
  },
  { lessonId: 'L47', objectiveId: 'L47-B', kind: 'chart', action: 'chart' },
];

async function moveToObjective(
  page: Page,
  lessonId: string,
  objectiveId: string,
) {
  await openPracticePage(page, lessonId);
  for (let step = 0; step < 16; step += 1) {
    if (await page.getByText(objectiveId, { exact: true }).count()) return;
    await submitPracticeResponse(page);
  }
  throw new Error(
    `Could not find ${objectiveId} in ${lessonId} guided practice.`,
  );
}

async function openPracticePage(page: Page, lessonId: string) {
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await page.goto(`/practice/${lessonId}?mode=guided`);
    try {
      await expect(page.getByTestId('practice-lab')).toHaveAttribute(
        'data-hydrated',
        'true',
        { timeout: 25_000 },
      );
      return;
    } catch (error) {
      lastError = error;
      if (attempt < 2) await page.goto('about:blank');
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error(`Practice page ${lessonId} did not hydrate.`);
}

async function submitPracticeResponse(page: Page) {
  const radio = page.getByRole('radio').first();
  const answer = page.getByRole('textbox', { name: 'Your answer' });
  const coordinate = page.getByRole('textbox', { name: /^[xy] =$/ });
  const parts = page.getByRole('textbox', { name: /^Part \d+$/ });
  const tableCells = page.getByRole('textbox', { name: /^Table row/ });

  if (await radio.count()) {
    await radio.click();
  } else if (await answer.count()) {
    await answer.fill('0');
  } else if (await coordinate.count()) {
    for (let index = 0; index < (await coordinate.count()); index += 1) {
      await coordinate.nth(index).fill('0');
    }
  } else if (await parts.count()) {
    for (let index = 0; index < (await parts.count()); index += 1) {
      await parts.nth(index).fill(index === 0 ? '12' : '30');
    }
  } else if (await tableCells.count()) {
    for (let index = 0; index < (await tableCells.count()); index += 1) {
      await tableCells.nth(index).fill('0');
    }
  } else {
    throw new Error('No answer input found to advance guided practice.');
  }

  await page
    .getByRole('button', { name: /Check Answer|Try Again \/ Re-check/ })
    .click();
  const nextQuestion = page.getByRole('button', {
    name: /Next Question|Finish Practice/,
  });
  if (!(await nextQuestion.count())) {
    await page.getByRole('button', { name: 'Reveal Solution' }).click();
  }
  await nextQuestion.click();
}

async function changeNumberField(input: Locator) {
  const oldValue = Number(await input.inputValue());
  const min = Number((await input.getAttribute('min')) ?? '-1000');
  const max = Number((await input.getAttribute('max')) ?? '1000');
  const step = Number((await input.getAttribute('step')) ?? '1') || 1;
  const visibleStep = Math.max(step, 1);
  const next =
    oldValue + visibleStep <= max
      ? oldValue + visibleStep
      : oldValue - visibleStep >= min
        ? oldValue - visibleStep
        : oldValue;
  await input.fill(String(Number(next.toFixed(3))));
}

async function changeRange(input: Locator) {
  await input.focus();
  const current = Number(await input.inputValue());
  const max = Number((await input.getAttribute('max')) ?? '100');
  await input.press(current < max ? 'ArrowRight' : 'ArrowLeft');
}

async function changeAnyModelControl(controls: Locator, modelKind: string) {
  if (modelKind === 'solid') {
    const view = controls.getByLabel('View');
    if (await view.count()) {
      const currentView = await view.inputValue();
      await view.selectOption(
        currentView === 'unit-cubes' ? 'net' : 'unit-cubes',
      );
      return;
    }
  }

  if (modelKind === 'polygon') {
    const showLengths = controls.getByRole('button', {
      name: /Show side lengths|Hide side lengths/,
    });
    if (await showLengths.count()) {
      await showLengths.click();
      return;
    }
  }

  const range = controls.locator('input[type="range"]').first();
  if (await range.count()) {
    await changeRange(range);
    return;
  }

  const number = controls.locator('input[type="number"]').first();
  if (await number.count()) {
    await changeNumberField(number);
    return;
  }

  if (modelKind === 'table') {
    await controls
      .getByRole('button', { name: 'Open first cell to edit' })
      .click();
    await changeNumberField(controls.locator('input[type="number"]').first());
    return;
  }

  const text = controls.locator('input[type="text"]').first();
  if (await text.count()) {
    const value = await text.inputValue();
    await text.fill(value.length < 20 ? `${value}I` : `${value.slice(1)}I`);
    return;
  }

  const select = controls.locator('select').first();
  if (await select.count()) {
    const options = await select.locator('option').count();
    if (options > 1) {
      const selected = await select.inputValue();
      const next = await select
        .locator('option')
        .evaluateAll((items, current) => {
          const option = items.find(
            (item) => (item as HTMLOptionElement).value !== current,
          ) as HTMLOptionElement | undefined;
          return option?.value;
        }, selected);
      if (next) {
        await select.selectOption(next);
        return;
      }
    }
  }

  const toggle = controls.locator('button[aria-pressed="false"]').first();
  if (await toggle.count()) {
    await toggle.click();
    return;
  }

  const button = controls.locator('button:not([disabled])').first();
  if (await button.count()) {
    await button.click();
    return;
  }

  throw new Error(`No learner-editable control found for ${modelKind}.`);
}

test('every registered manipulative changes its mathematical SVG model in a real browser', async ({
  page,
}) => {
  test.setTimeout(300_000);
  const covered = new Set<string>();

  for (const target of TARGETS) {
    await moveToObjective(page, target.lessonId, target.objectiveId);
    await page.getByRole('button', { name: 'Explore model' }).click();
    const controls = page.locator(`[data-model-controls="${target.kind}"]`);
    await expect(controls).toBeVisible();
    const svgModel = page.locator(`[data-manipulative="${target.kind}"]`);
    await expect(svgModel).toBeVisible();
    const before = await svgModel.evaluate((element) => element.outerHTML);

    if (target.action === 'number') {
      const input =
        target.kind === 'sequence'
          ? controls.getByLabel(/^Term/)
          : controls.getByLabel(target.label!);
      await changeNumberField(input);
    } else if (target.action === 'range') {
      await changeRange(controls.locator('input[type="range"]'));
    } else if (target.action === 'factor') {
      await svgModel.getByRole('checkbox').first().click();
    } else if (target.action === 'timetable') {
      await controls.locator('button[aria-pressed="false"]').first().click();
    } else if (target.action === 'solid') {
      await controls.getByLabel('View').selectOption('unit-cubes');
      await changeNumberField(controls.getByLabel(target.label!));
    } else if (target.action === 'table') {
      const input = controls.getByLabel(target.label!);
      if (await input.count()) {
        await changeNumberField(input);
      } else {
        await controls
          .getByRole('button', { name: 'Open first cell to edit' })
          .click();
        await changeNumberField(controls.getByLabel(target.label!));
      }
    } else {
      const input = controls.getByLabel('First point y');
      if (await input.count()) {
        await changeNumberField(input);
      } else {
        await controls
          .getByRole('button', { name: 'Add a data point' })
          .click();
        await changeNumberField(controls.getByLabel('First point y'));
      }
    }

    await expect
      .poll(() => svgModel.evaluate((element) => element.outerHTML))
      .not.toBe(before);
    covered.add(target.kind);
  }

  expect(covered.size).toBe(21);
});

test('all 147 learning objectives have a model that changes through its learner controls', async ({
  page,
}) => {
  test.setTimeout(900_000);
  const objectiveIds = generatedLessonSummaries.flatMap(
    (lesson) => lesson.objectiveIds,
  );
  expect(objectiveIds).toHaveLength(147);
  const visited = new Set<string>();

  for (const lesson of generatedLessonSummaries) {
    await openPracticePage(page, lesson.id);

    for (let index = 0; index < lesson.objectiveIds.length; index += 1) {
      const objectiveId = lesson.objectiveIds[index];
      await expect(page.getByText(objectiveId, { exact: true })).toBeVisible();
      await page.getByRole('button', { name: 'Explore model' }).click();
      const svgModel = page.locator('[data-manipulative]').first();
      await expect(svgModel).toBeVisible();
      const modelKind = await svgModel.getAttribute('data-manipulative');
      if (!modelKind)
        throw new Error(`${objectiveId} has no registered model kind.`);
      const controls = page.locator(`[data-model-controls="${modelKind}"]`);
      await expect(controls).toBeVisible();
      const before = await svgModel.evaluate((element) => element.outerHTML);
      await changeAnyModelControl(controls, modelKind);
      await expect
        .poll(() => svgModel.evaluate((element) => element.outerHTML))
        .not.toBe(before);
      visited.add(objectiveId);

      await page.getByRole('button', { name: 'Answer', exact: true }).click();
      if (index < lesson.objectiveIds.length - 1) {
        await submitPracticeResponse(page);
      }
    }

    console.log(`Validated ${lesson.id}: ${lesson.objectiveIds.join(', ')}.`);
  }

  expect(visited.size).toBe(147);
});

test('coordinate and angle models support pointer dragging and keyboard access', async ({
  page,
}) => {
  await moveToObjective(page, 'L41', 'L41-A');
  await page.getByRole('button', { name: 'Explore model' }).click();
  const grid = page.locator('[data-manipulative="coordinates"] rect').first();
  const gridBox = await grid.boundingBox();
  if (!gridBox) throw new Error('Coordinate grid is not visible.');
  const point = page
    .locator('[data-manipulative="coordinates"] circle')
    .first();
  const before = await point.getAttribute('cx');
  await page.mouse.move(
    gridBox.x + gridBox.width * 0.7,
    gridBox.y + gridBox.height * 0.4,
  );
  await page.mouse.down();
  await page.mouse.move(
    gridBox.x + gridBox.width * 0.75,
    gridBox.y + gridBox.height * 0.35,
    { steps: 4 },
  );
  await page.mouse.up();
  await expect.poll(() => point.getAttribute('cx')).not.toBe(before);

  await moveToObjective(page, 'L35', 'L35-B');
  await page.getByRole('button', { name: 'Explore model' }).click();
  const arm = page.getByRole('slider', { name: 'Rotate angle arm' });
  const armBox = await arm.boundingBox();
  if (!armBox) throw new Error('Angle arm handle is not visible.');
  const armBefore = await arm.getAttribute('aria-valuenow');
  await page.mouse.move(
    armBox.x + armBox.width / 2,
    armBox.y + armBox.height / 2,
  );
  await page.mouse.down();
  await page.mouse.move(
    armBox.x + armBox.width / 2 + 42,
    armBox.y + armBox.height / 2 - 36,
    { steps: 4 },
  );
  await page.mouse.up();
  await expect
    .poll(() => arm.getAttribute('aria-valuenow'))
    .not.toBe(armBefore);
  await arm.focus();
  await arm.press('ArrowRight');
});

test('Practice Lab remains usable on a narrow touch viewport', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await moveToObjective(page, 'L17', 'L17-A');
  await page.getByRole('button', { name: 'Explore model' }).click();
  await expect(
    page.locator('[data-model-controls="fraction-bars"]'),
  ).toBeVisible();
  await expect(
    page.locator('[data-manipulative="fraction-bars"]'),
  ).toBeVisible();
  const pageWidth = await page.evaluate(
    () => document.documentElement.scrollWidth,
  );
  const viewportWidth = await page.evaluate(() => window.innerWidth);
  expect(pageWidth).toBeLessThanOrEqual(viewportWidth + 2);
});
