import { apiErrorMessage } from './api-error';

describe('apiErrorMessage', () => {
  it('maps an nginx HTML 413 to the pt-BR size message', () => {
    const err = { status: 413, error: '<html>413 Request Entity Too Large</html>' };
    expect(apiErrorMessage(err, 'fallback')).toBe('Arquivo grande demais (máx 10 MB).');
  });

  it('maps a known API message', () => {
    expect(apiErrorMessage({ status: 400, error: { error: 'Title is required.' } }, 'x')).toBe('Informe o título.');
  });

  it('uses the fallback for unknown English text', () => {
    expect(apiErrorMessage({ status: 500, error: { error: 'Boom' } }, 'fallback')).toBe('fallback');
  });
});
