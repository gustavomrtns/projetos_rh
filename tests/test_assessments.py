"""End-to-end evaluation creation, participant completion, return and PDF/CSV reports."""
import unittest
from pathlib import Path
import test_portfolio as infrastructure

class AssessmentFlows(unittest.TestCase):
    setUpClass=classmethod(infrastructure.BrowserSmokeTests.setUpClass.__func__)
    tearDownClass=classmethod(infrastructure.BrowserSmokeTests.tearDownClass.__func__)
    _new_page=infrastructure.BrowserSmokeTests._new_page

    def test_application_participant_return_result_exports_and_manual_preservation(self):
        context,page=self._new_page('desktop')
        participant_context,participant=self._new_page('mobile')
        errors=[];page.on('pageerror',lambda error:errors.append(str(error)));participant.on('pageerror',lambda error:errors.append(str(error)))
        try:
            page.goto(self.base+'/gt360/?modulo=avaliacoes-comportamentais')
            page.locator('#frame-avaliacoes-comportamentais.is-ready').wait_for()
            app=page.frame_locator('#frame-avaliacoes-comportamentais')
            app.get_by_role('button',name='Nova avaliação',exact=True).click()
            modal=app.get_by_role('dialog',name='Nova avaliação')
            modal.get_by_role('textbox',name='Nome completo',exact=True).fill('Pessoa do teste funcional')
            modal.get_by_role('textbox',name='E-mail',exact=True).fill('pessoa@example.invalid')
            modal.get_by_role('combobox',name='Vaga ou processo seletivo',exact=True).fill('Analista de RH')
            modal.get_by_role('button',name='Criar avaliação e gerar link',exact=True).click()
            link=app.locator('#share-link').input_value()
            app.get_by_role('button',name='Concluir',exact=True).click()
            participant.goto(link)
            participant.locator('#email').fill('pessoa@example.invalid')
            participant.get_by_role('checkbox',name='Li o aviso de privacidade e estou ciente').check()
            participant.get_by_role('button',name='Iniciar avaliação',exact=True).click()
            for n in range(1,81):
                participant.get_by_text(f'Questão {n} de 80',exact=True).wait_for()
                participant.get_by_role('radio').first.click()
                participant.get_by_role('button',name='Revisar respostas' if n==80 else 'Continuar',exact=True).click()
            participant.get_by_role('button',name='Enviar avaliação',exact=True).click()
            participant.get_by_role('button',name='Sim, enviar definitivamente',exact=True).click()
            return_link=participant.get_by_role('link',name='Entregar resultado ao RH').get_attribute('href')
            page.goto(return_link)
            page.get_by_role('button',name='Adicionar resultado ao painel',exact=True).click()
            page.get_by_role('heading',name='Pessoa do teste funcional',exact=True).wait_for()
            self.assertTrue(page.get_by_text('Mapa de Sabotadores',exact=True).first.is_visible())
            with page.expect_download() as report:
                page.get_by_role('button',name='Relatório técnico (RH)',exact=True).click()
            path=report.value.path()
            self.assertTrue(Path(path).read_bytes().startswith(b'%PDF-'))
            self.assertGreater(Path(path).stat().st_size,20000)
            page.locator('.erp-unified-tabs').get_by_role('link',name='Aplicações',exact=True).click()
            with page.expect_download() as csv:
                page.get_by_role('button',name='Exportar CSV',exact=True).click()
            self.assertIn('Pessoa do teste funcional',Path(csv.value.path()).read_text(encoding='utf-8-sig'))
            page.locator('.gt-test-data summary').click()
            page.locator('[data-test-action=insert]').click()
            page.locator('[data-test-action=remove]').click()
            page.locator('.gt-test-data summary').click()
            self.assertTrue(page.get_by_role('button',name='Pessoa do teste funcional',exact=True).is_visible())
            self.assertFalse(errors,errors)
            self.assertEqual(page.evaluate('localStorage.length'),0)
        finally:participant_context.close();context.close()
