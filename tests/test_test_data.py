"""Examples are opt-in, idempotent, module-scoped, and preserve manual work."""
import unittest
import test_portfolio as infrastructure
from test_workspace_audit import MODULES

class TestDataFlows(unittest.TestCase):
    setUpClass=classmethod(infrastructure.BrowserSmokeTests.setUpClass.__func__)
    tearDownClass=classmethod(infrastructure.BrowserSmokeTests.tearDownClass.__func__)
    _new_page=infrastructure.BrowserSmokeTests._new_page

    def _module(self,page,module,mobile=False):
        if mobile: page.locator('#erp-menu-trigger').click()
        page.locator('#side-'+module).click()
        page.locator('#frame-'+module+'.is-ready').wait_for()
        return page.frame_locator('#frame-'+module)

    def _action(self,frame,action):
        if frame.locator('.gt-test-data').get_attribute('open') is None:
            frame.locator('.gt-test-data summary').click()
        frame.locator('[data-test-action="'+action+'"]').click()

    def test_all_twelve_modules_start_empty_and_allow_selective_reset(self):
        for device in infrastructure.DEVICES:
            context,page=self._new_page(device)
            errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
            try:
                page.goto(self.base+'/gt360/')
                for module in MODULES:
                    with self.subTest(device=device,module=module):
                        frame=self._module(page,module,device=='mobile')
                        control=frame.locator('.gt-test-data')
                        self.assertEqual(control.get_attribute('data-test-count'),'0')
                        self._action(frame,'insert')
                        page.wait_for_function("id=>Number(document.querySelector('#frame-'+id).contentDocument.querySelector('.gt-test-data').dataset.testCount)>0",arg=module)
                        count=control.get_attribute('data-test-count')
                        self._action(frame,'insert')
                        self.assertEqual(control.get_attribute('data-test-count'),count)
                        self._action(frame,'remove')
                        page.wait_for_function("id=>document.querySelector('#frame-'+id).contentDocument.querySelector('.gt-test-data').dataset.testCount==='0'",arg=module)
                        self.assertFalse(frame.locator('[data-test-action="remove"]').is_enabled())
                self.assertFalse(errors,errors)
                self.assertEqual(page.evaluate('localStorage.length'),0)
            finally:context.close()

    def test_navigation_expands_without_resizing_the_active_application(self):
        context,page=self._new_page('desktop')
        try:
            page.goto(self.base+'/gt360/?modulo=headcount')
            page.locator('#frame-headcount.is-ready').wait_for()
            page.mouse.move(900,250)
            page.wait_for_function("Math.round(document.querySelector('#sidebar').getBoundingClientRect().width)===72")
            x=page.locator('#content').bounding_box()['x']
            page.locator('#side-home').hover()
            page.wait_for_function("Math.round(document.querySelector('#sidebar').getBoundingClientRect().width)===286")
            self.assertEqual(page.locator('#content').bounding_box()['x'],x)
            page.mouse.move(900,250)
            page.wait_for_function("Math.round(document.querySelector('#sidebar').getBoundingClientRect().width)===72")
            page.locator('#side-home').focus()
            page.keyboard.press('Tab')
            page.wait_for_function("Math.round(document.querySelector('#sidebar').getBoundingClientRect().width)===286")
            self.assertGreater(page.locator('#side-avaliacoes-comportamentais svg').count(),0)
        finally:context.close()

    def test_removing_examples_preserves_manual_onboarding_record_and_draft(self):
        context,page=self._new_page('desktop')
        try:
            page.goto(self.base+'/gt360/?modulo=onboarding')
            frame=self._module(page,'onboarding')
            frame.locator('#f-colaborador').fill('Pessoa cadastrada manualmente')
            frame.locator('#f-matricula').fill('MANUAL-001')
            frame.locator('.unid-card').nth(1).click()
            frame.get_by_role('button',name='Salvar Registro',exact=True).click()
            frame.locator('#f-colaborador').fill('Rascunho ainda não salvo')
            self._action(frame,'insert');self._action(frame,'remove')
            self.assertEqual(frame.locator('#f-colaborador').input_value(),'Rascunho ainda não salvo')
            frame.get_by_role('button',name='Abrir Dashboard',exact=True).click()
            frame.get_by_role('button',name='Mostrar Listagem Completa',exact=True).click()
            self.assertTrue(frame.locator('#page-dashboard').get_by_text('Pessoa cadastrada manualmente',exact=True).first.is_visible())
        finally:context.close()

    def test_planning_removal_preserves_manual_movement(self):
        context,page=self._new_page('desktop')
        try:
            page.goto(self.base+'/headcount/')
            page.locator('#process-shell').wait_for()
            page.get_by_role('button',name='Inserir dados para teste',exact=True).click()
            page.get_by_role('tab',name='Movimentações',exact=True).click()
            page.locator('#salary').fill('5200')
            page.locator('#movement button[type=submit]').click()
            self._action(page,'remove');self._action(page,'insert')
            page.locator('.gt-test-data summary').click()
            self.assertEqual(page.locator('#events [data-remove]').count(),1)
            self.assertIn('5.200',page.locator('#events').inner_text())
        finally:context.close()
