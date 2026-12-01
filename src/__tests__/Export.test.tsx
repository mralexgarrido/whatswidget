import { render } from '@testing-library/react';
import ts from 'typescript';
import { CodeModal } from '../components/CodeModal';
import { DEFAULT_CONFIG } from '../constants';

describe('GTM & standalone widget export', () => {
  afterEach(() => {
    document.getElementById('whatsapp-widget-container')?.remove();
    document.head
      .querySelectorAll('style')
      .forEach(
        (el) => el.textContent?.includes('wa-widget-bubble') && el.remove(),
      );
  });

  it('emits ES5 syntax, mounts once, toggles QR code, escapes HTML, and resolves page tokens', () => {
    document.title = 'Artisan Coffee Beans';

    const testConfig = {
      ...DEFAULT_CONFIG,
      name: 'Tom & Jerry\'s "Best" Cafe',
      phoneNumber: '+14155550199',
      prefilledMessage: 'Hi! Asking about {{page_title}}',
      quickReplies: ['Order beans', 'Store hours'],
      showQrCode: true,
    };

    const view = render(
      <CodeModal config={testConfig} onClose={() => undefined} />,
    );
    const code = view.container.querySelector('pre code')?.textContent || '';
    const script = code.replace(/^<script>/, '').replace(/<\/script>$/, '');
    expect(script.length).toBeGreaterThan(1000);

    const ast = ts.createSourceFile('export.js', script, ts.ScriptTarget.ES5);
    function check(node: ts.Node) {
      expect(ts.isArrowFunction(node)).toBe(false);
      expect(ts.isTemplateExpression(node)).toBe(false);
      expect(ts.isNoSubstitutionTemplateLiteral(node)).toBe(false);
      if (ts.isVariableDeclarationList(node)) {
        expect(node.flags & ts.NodeFlags.BlockScoped).toBe(0);
      }
      ts.forEachChild(node, check);
    }
    check(ast);

    const run = new Function(script);
    run();
    run();
    document.dispatchEvent(new Event('DOMContentLoaded'));

    expect(
      document.querySelectorAll('#whatsapp-widget-container'),
    ).toHaveLength(1);

    // Escaped business name renders cleanly
    expect(document.getElementById('wa-header-name')?.textContent).toBe(
      'Tom & Jerry\'s "Best" Cafe',
    );

    // Page title token is resolved in input field
    const inputEl = document.getElementById('wa-input') as HTMLInputElement;
    expect(inputEl.value).toBe('Hi! Asking about Artisan Coffee Beans');

    // Bubble toggles window
    document.getElementById('wa-bubble')?.click();
    expect(document.getElementById('wa-window')).toHaveClass('wa-open');

    // Quick reply buttons are rendered
    expect(document.querySelectorAll('.wa-quick-btn')).toHaveLength(2);

    // QR toggle works in exported widget
    document.getElementById('wa-qr-btn')?.click();
    expect(document.getElementById('wa-qr-panel')).toHaveClass('wa-qr-visible');
    document.getElementById('wa-qr-back')?.click();
    expect(document.getElementById('wa-qr-panel')).not.toHaveClass(
      'wa-qr-visible',
    );

    // Close button closes window
    document.getElementById('wa-close-btn')?.click();
    expect(document.getElementById('wa-window')).not.toHaveClass('wa-open');
  });
});
