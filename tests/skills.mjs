import assert from 'node:assert/strict';
import { skills } from '../src/data/catalog.js';

export async function testSkills(page,base) {
  const panel = page.locator('.sw-interactive');
  const result = panel.locator('.sw-result').first();
  await page.goto(base+'/habilidades/#habilidades');
  assert.equal(await page.locator('.sw-grid a').count(), skills.length);
  for (const [i, skill] of skills.entries()) {
    await page.goto(base+'/habilidades/'+skill.slug+'/');
    assert.equal(await page.locator('.sw-cases details').count(),3);
    assert.equal(await page.locator('.sw-book').count(),skill.books.length);
    assert.equal(await page.locator('.sw-next').getAttribute('href'),
      '/habilidades/'+skills[(i+1)%skills.length].slug+'/');
    await page.locator('.sw-hero .sw-action').click();
    assert.ok(await panel.isVisible());
    switch (skill.slug) {
      case 'leer-mejor':
        await panel.locator('[data-hide]').click();
        assert.ok(await panel.locator('blockquote').isHidden());
        await panel.locator('textarea').fill('La luz parpadeaba.');
        await panel.locator('[data-check]').click();
        assert.ok(await panel.locator('blockquote').isVisible());
        await panel.locator('fieldset input').last().check();
        assert.match(await result.innerText(),/1 de 3/);
        break;
      case 'hablar-en-publico':
        await panel.locator('[data-clock]').click();
        await panel.locator('[data-clock]').click();
        await panel.locator('[data-reset]').click();
        assert.equal(await panel.locator('time').innerText(),'01:00');
        break;
      case 'dinero': {
        const visits = panel.locator('input').last();
        await visits.fill('0');
        assert.match(await result.innerText(),/144,00/);
        await visits.fill('-1');
        assert.ok(await visits.evaluate(el=>!el.validity.valid));
        await visits.fill('2');
        assert.match(await result.innerText(),/24,00/);
        break;
      }
      case 'foco-y-habitos': {
        const steps = ['desayunar','leer un párrafo','prepararé el libro'];
        for (const [n,input] of (await panel.locator('input').all()).entries()) await input.fill(steps[n]);
        await panel.locator('[data-plan]').click();
        assert.match(await result.innerText(),/desayunar, voy a leer un párrafo/);
        const download = page.waitForEvent('download');
        await panel.locator('[data-download]').click();
        assert.equal((await download).suggestedFilename(),'LectorLab-mi-rutina.txt');
        break;
      }
      default: {
        const scenes = panel.locator('fieldset');
        await scenes.first().locator('button').first().click();
        assert.ok(await result.innerText());
        if(await scenes.count()>1){
          assert.ok(await scenes.last().isHidden());
          await panel.locator('[data-advance]').click();
          await scenes.last().locator('button').first().click();
          assert.ok(await scenes.last().locator('[role=status]').innerText());
        }
      }
    }
    await page.locator('.sw-book').first().click();
    await page.locator('.lib-detail[open]').waitFor();
    assert.equal(await page.locator('.lib-practice').getAttribute('href'),
      '/habilidades/'+skill.slug+'/#ejercicio');
  }
}
