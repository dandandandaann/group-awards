/**
 * The API answers errors in English ({ error: "Title is required." }), but the UI speaks pt-BR.
 * apiErrorMessage() turns a failed call into the text to show:
 *   1. a known English message -> its pt-BR version below;
 *   2. a message the API already sends in pt-BR (the slug errors) -> as is
 *      (they carry accents; the English ones never do);
 *   3. anything else -> the caller's fallback, so raw English never reaches the screen.
 */
const PT_BR: Record<string, string> = {
  'Title is required.': 'Informe o título.',
  'Category name is required.': 'Informe o nome da categoria.',
  'Nominee name is required.': 'Informe o nome do indicado.',
  'Nominee name cannot be empty.': 'Informe o nome do indicado.',
  'The award structure is locked once voting opens.': 'Categorias e indicados ficam travados depois que a votação abre.',
  'Only draft awards can be edited.': 'Só dá para editar um award em rascunho.',
  'Only draft awards can be opened.': 'Só dá para abrir a votação de um award em rascunho.',
  'At least 1 category with 2+ nominees each is required.':
    'Para abrir a votação, o award precisa de pelo menos 1 categoria, e cada categoria precisa de 2 indicados ou mais.',
  'Only open awards can be closed.': 'Só dá para fechar uma votação aberta.',
  'Categories can only be revealed after voting closes.': 'Os envelopes só abrem depois que a votação fecha.',
  'Category already revealed.': 'Esta categoria já foi revelada.',
  'Voting is only allowed while the award is open.': 'Votação encerrada.',
  'No file uploaded.': 'Escolha uma foto para enviar.',
  'Only jpg, png, webp and heic images are allowed.': 'Formato de imagem não suportado. Use JPG, PNG, WebP ou HEIC.',
  'Image must be between 1 byte and 10 MB.': 'A foto pode ter no máximo 10 MB.',
  'Image dimensions are too large.': 'A foto tem resolução alta demais (máx 50 megapixels).',
  'The file is not a valid image.': 'Não foi possível ler esta foto. Tente outra imagem.',
  'You cannot ban yourself.': 'Não é possível banir a própria conta.',
  'Password must be at least 6 characters.': 'A senha precisa ter pelo menos 6 caracteres.',
  'You cannot remove your own admin flag.': 'Não é possível remover o próprio acesso de admin.',
  'Invalid registration data.': 'Confira os dados. A senha precisa ter pelo menos 6 caracteres.',
  'Email already registered.': 'Este e-mail já está cadastrado.',
  'Invalid credentials.': 'Credenciais inválidas.',
  'This account is banned.': 'Esta conta está banida.',
  'Muitas tentativas. Tente novamente em alguns minutos.': 'Muitas tentativas. Tente novamente em alguns minutos.',
};

export function apiErrorMessage(err: unknown, fallback: string): string {
  // nginx rejects oversized bodies with an HTML 413 page, so there is no error.error to map.
  if ((err as { status?: number } | null)?.status === 413) return 'Arquivo grande demais (máx 10 MB).';
  if ((err as { status?: number } | null)?.status === 0) return 'Sem conexão. Verifique a internet e tente de novo.';
  const raw = (err as { error?: { error?: unknown } } | null)?.error?.error;
  if (typeof raw !== 'string' || !raw.trim()) return fallback;
  const text = raw.trim();
  return PT_BR[text] ?? (/[À-ÿ]/.test(text) ? text : fallback);
}
