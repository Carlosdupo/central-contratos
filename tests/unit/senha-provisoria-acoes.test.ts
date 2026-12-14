import { beforeEach, describe, expect, test, vi } from "vitest";

// A senha provisória mais nova vale sobre o convite por e-mail que não chegou (o filtro da Santa Maria barra convites).

const auth = {
  createUser: vi.fn(),
  getUserById: vi.fn(),
  updateUserById: vi.fn(),
  deleteUser: vi.fn(),
};
const chamadas: { tabela: string; op: string; args: unknown }[] = [];
let usuarioAlvo: { id: string; tipo: string; email?: string; ativo?: boolean } | null = null;

function consulta(tabela: string) {
  const q = {
    select: () => q,
    eq: () => q,
    in: () => q,
    maybeSingle: async () => ({ data: usuarioAlvo, error: null }),
    delete: () => { chamadas.push({ tabela, op: "delete", args: null }); return q; },
    insert: async (args: unknown) => { chamadas.push({ tabela, op: "insert", args }); return { error: null }; },
    then: (ok: (v: { error: null }) => unknown) => Promise.resolve({ error: null }).then(ok),
  };
  return q;
}

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/modules/acesso/sessao", () => ({ exigirPapel: vi.fn(async () => ({ id: "00000000-0000-4000-8000-0000000000ad" })) }));
vi.mock("@/modules/acesso/limites", () => ({ dentroDoLimite: vi.fn(async () => true) }));
vi.mock("@/lib/supabase/admin", () => ({ criarClienteAdmin: () => ({ auth: { admin: auth } }) }));
vi.mock("@/lib/supabase/server", () => ({
  criarClienteServidor: async () => ({ from: consulta, rpc: async () => ({ error: null }) }),
}));

const { criarUsuarioComSenhaProvisoria, gerarNovaSenhaProvisoria } = await import("@/modules/admin/senha-provisoria");

function formulario() {
  const f = new FormData();
  f.set("nome", "Pessoa de Projetos");
  f.set("email", "Pessoa@SantaMaria.com.br");
  f.append("papeis", "projetos");
  return f;
}

const ID = "00000000-0000-4000-8000-000000000001";

beforeEach(() => {
  vi.clearAllMocks();
  chamadas.length = 0;
  usuarioAlvo = { id: ID, tipo: "interno", email: "pessoa@santamaria.com.br", ativo: true };
  auth.createUser.mockResolvedValue({ data: { user: null }, error: { message: "A user with this email address has already been registered" } });
  auth.updateUserById.mockResolvedValue({ error: null });
});

describe("Senha provisória sobre convite pendente", () => {
  test("convite nunca usado: gera a senha, confirma o e-mail e troca os perfis pelos do formulário", async () => {
    auth.getUserById.mockResolvedValue({ data: { user: { id: ID, last_sign_in_at: null, app_metadata: { provider: "email" } } } });
    const r = await criarUsuarioComSenhaProvisoria({}, formulario());
    expect(r.erro).toBeUndefined();
    expect(r.senha).toMatch(/^[A-Za-z2-9]{16}$/);
    expect(auth.updateUserById).toHaveBeenCalledWith(ID, expect.objectContaining({ email_confirm: true, app_metadata: { provider: "email", trocar_senha: true } }));
    expect(chamadas).toContainEqual({ tabela: "usuario_papeis", op: "delete", args: null });
    expect(chamadas).toContainEqual({ tabela: "usuario_papeis", op: "insert", args: [{ usuario_id: ID, papel: "projetos" }] });
  });

  test("quem já entrou no sistema não é mexido", async () => {
    auth.getUserById.mockResolvedValue({ data: { user: { id: ID, last_sign_in_at: "2026-11-18T11:27:26Z", app_metadata: {} } } });
    const r = await criarUsuarioComSenhaProvisoria({}, formulario());
    expect(r.erro).toMatch(/já entrou no sistema/);
    expect(auth.updateUserById).not.toHaveBeenCalled();
    expect(chamadas).toHaveLength(0);
  });

  test("e-mail de empresa terceira não é sobreposto", async () => {
    usuarioAlvo = { id: ID, tipo: "externo" };
    const r = await criarUsuarioComSenhaProvisoria({}, formulario());
    expect(r.erro).toBe("Este e-mail já tem cadastro.");
    expect(auth.updateUserById).not.toHaveBeenCalled();
  });

  test("nova senha para usuário existente também confirma o e-mail", async () => {
    auth.getUserById.mockResolvedValue({ data: { user: { id: ID, app_metadata: {} } } });
    const r = await gerarNovaSenhaProvisoria(ID);
    expect(r.erro).toBeUndefined();
    expect(auth.updateUserById).toHaveBeenCalledWith(ID, expect.objectContaining({ email_confirm: true }));
  });
});
