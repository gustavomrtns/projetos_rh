"""Regression checks for module boot, content alignment and responsive process tabs."""
import unittest

import test_portfolio as infrastructure

ROOT = infrastructure.ROOT
MODULES = (*infrastructure.MODULES, 'headcount', 'carreira', 'avaliacoes-comportamentais')


class WorkspaceAuditTests(unittest.TestCase):
    setUpClass = classmethod(infrastructure.BrowserSmokeTests.setUpClass.__func__)
    tearDownClass = classmethod(infrastructure.BrowserSmokeTests.tearDownClass.__func__)
    _new_page = infrastructure.BrowserSmokeTests._new_page

    def test_all_modules_and_process_tabs_fit_shared_content_grid(self):
        for width in (320, 360, 768, 1440):
            context, page = self._new_page('desktop')
            page.set_viewport_size({'width': width, 'height': 900})
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            try:
                page.goto(self.base + '/gt360/')
                for module in MODULES:
                    with self.subTest(width=width, module=module):
                        if width <= 780:
                            page.locator('#erp-menu-trigger').click()
                        page.locator('#side-' + module).click()
                        page.locator('#frame-' + module + '.is-ready').wait_for()
                        frame = page.frame_locator('#frame-' + module)
                        self.assertEqual(frame.locator('html').get_attribute('data-module-ready'), 'true')
                        for toast in frame.locator('.toast:not(.show)').all():
                            self.assertFalse(toast.is_visible(), module)
                        frame.locator('.gt-test-data summary').click()
                        frame.locator('[data-test-action="insert"]').click()
                        frame.locator('.gt-test-data summary').click()
                        tabs = frame.locator('.erp-unified-tabs button,.erp-unified-tabs a')
                        for tab in range(tabs.count()):
                            tabs.nth(tab).click()
                            metrics = frame.locator('body').evaluate('''body => {
                              const doc=body.ownerDocument;
                              const visible=e=>{if(!e.getClientRects().length||getComputedStyle(e).visibility==='hidden')return false;for(let p=e.parentElement;p;p=p.parentElement){if(p.tagName==='DETAILS'&&!p.open&&!p.querySelector('summary')?.contains(e))return false;}return true;};
                              const head=doc.querySelector('.erp-unified-head');
                              const roots=[...doc.querySelectorAll('main.content>.container,main.content>.view>.container,main.content>.view>.view-inner,.admin-content>.page>.container,#view-painel>.container,.check-content>.page>.container,#app,#assessment-content')].filter(visible);
                              return {overflow:doc.documentElement.scrollWidth>doc.documentElement.clientWidth,
                                documentOverflow:doc.documentElement.scrollHeight>doc.documentElement.clientHeight+1,
                                clipped:[...body.querySelectorAll('button,input,select,textarea')].filter(e=>{
                                  const r=e.getBoundingClientRect();
                                  return visible(e)&&!e.closest('.erp-unified-tabs,.table-wrap,.table-scroll,.dash-table-wrap,.dashboard-chart-scroll,.overflow-x-auto')&&(r.right>doc.documentElement.clientWidth+1||r.left< -1);
                                }).map(e=>e.id||e.textContent.slice(0,50)),
                                hiddenTabs:[...doc.querySelectorAll('main.content>.view:not(.active)')].every(e=>getComputedStyle(e).visibility==='hidden'),
                                gutters:roots.map(e=>({body:parseFloat(getComputedStyle(e).paddingLeft),head:parseFloat(getComputedStyle(head).paddingLeft)}))};
                            }''')
                            self.assertFalse(metrics['overflow'], (module, tab, metrics))
                            if module=='avaliacoes-comportamentais':
                                self.assertFalse(metrics['documentOverflow'], (module, tab, metrics))
                            self.assertFalse(metrics['clipped'], (module, tab, metrics['clipped']))
                            self.assertTrue(metrics['hiddenTabs'], module)
                            self.assertTrue(metrics['gutters'], module)
                            for gutter in metrics['gutters']:
                                self.assertAlmostEqual(gutter['head'], gutter['body'], delta=1, msg=module)
                            copy = frame.locator('body').inner_text()
                            self.assertNotRegex(copy, r'(?i)fict[ií]ci|demonstrativ|ilustrativ|preservada do módulo|reiniciam ao recarregar')
                self.assertFalse(errors, errors)
            finally:
                context.close()

    def test_slow_module_stays_hidden_until_its_workspace_is_ready(self):
        context, page = self._new_page('desktop')
        source = (ROOT / 'headcount/app.js').read_text(encoding='utf-8')
        page.route('**/headcount/app.js*', lambda route: route.fulfill(
            content_type='application/javascript', body='setTimeout(()=>{\n' + source + '\n}, 2000);'))
        try:
            page.goto(self.base + '/gt360/?modulo=headcount', wait_until='domcontentloaded')
            module = page.locator('#frame-headcount')
            page.frame_locator('#frame-headcount').locator('#app').wait_for(state='attached')
            self.assertNotIn('is-ready', module.get_attribute('class'))
            self.assertEqual(module.evaluate('el=>getComputedStyle(el).visibility'), 'hidden')
            self.assertTrue(page.locator('#module-status').is_visible())
            page.locator('#frame-headcount.is-ready').wait_for()
            self.assertFalse(page.locator('#module-status').is_visible())
            self.assertTrue(page.frame_locator('#frame-headcount').locator('#process-shell').is_visible())
        finally:
            context.close()

    def test_public_survey_link_keeps_participant_entry(self):
        context, page = self._new_page('desktop')
        try:
            page.goto(self.base + '/gt360/modules/engajamento.html#responder')
            self.assertFalse(page.locator('#erp-unified-shell').count())
            self.assertNotIn('gt-module-booting', page.locator('html').get_attribute('class') or '')
            self.assertTrue(page.locator('#view-colab').is_visible())
            self.assertFalse(page.locator('#view-gate').is_visible())
        finally:
            context.close()
