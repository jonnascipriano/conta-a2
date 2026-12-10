import { useState } from 'react';
import { LockKeyhole, Wallet } from 'lucide-react';
import {
  isAllowedEmail,
  loginWithEmail,
  logout,
  refreshUser,
  registerWithEmail,
  requestPasswordReset,
  resendVerification
} from '../firebase';

function getAuthErrorMessage(error) {
  const messages = {
    'auth/email-already-in-use': 'Este e-mail já possui uma conta. Entre ou redefina a senha.',
    'auth/invalid-credential': 'E-mail ou senha incorretos.',
    'auth/invalid-email': 'Informe um endereço de e-mail válido.',
    'auth/too-many-requests': 'Muitas tentativas. Aguarde um pouco e tente novamente.',
    'auth/weak-password': 'A senha precisa ter pelo menos 6 caracteres.',
    'auth/network-request-failed': 'Falha de conexão. Verifique a internet e tente novamente.',
    'auth/user-disabled': 'Esta conta foi desativada. Fale com o responsável pelo projeto.'
  };
  return messages[error?.code] || error?.message || 'Não foi possível concluir a autenticação.';
}

export default function AuthPanel({ user, authLoading, onSignOut }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    try {
      if (mode === 'register') {
        await registerWithEmail(email, password);
      } else {
        await loginWithEmail(email, password);
      }
    } catch (authError) {
      setError(getAuthErrorMessage(authError));
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword() {
    setError('');
    setMessage('');
    try {
      await requestPasswordReset(email);
      setMessage('Se a conta existir, você receberá um e-mail para redefinir a senha.');
    } catch (authError) {
      setError(getAuthErrorMessage(authError));
    }
  }

  async function sendVerification() {
    setError('');
    setMessage('');
    try {
      await resendVerification(user);
      setMessage('E-mail de verificação enviado. Confira também a pasta de spam.');
    } catch (authError) {
      setError(getAuthErrorMessage(authError));
    }
  }

  async function checkVerification() {
    setError('');
    try {
      await refreshUser(user);
      setMessage('Verificação atualizada. Se já confirmou o e-mail, a conexão será liberada.');
    } catch (authError) {
      setError(getAuthErrorMessage(authError));
    }
  }

  if (authLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <p role="status" className="text-sm text-slate-600">Conectando com segurança...</p>
      </main>
    );
  }

  if (user && !isAllowedEmail(user.email)) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">Acesso não autorizado</h1>
          <p className="mt-2 text-sm text-slate-600">Esta conta não está autorizada a acessar os dados da Conta A2.</p>
          <button type="button" onClick={onSignOut} className="mt-5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Sair</button>
        </section>
      </main>
    );
  }

  if (user && !user.emailVerified) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
          <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white"><LockKeyhole size={21} /></div>
          <h1 className="text-xl font-bold text-slate-900">Confirme seu e-mail</h1>
          <p className="mt-2 text-sm text-slate-600">Enviamos um link de verificação para <strong>{user.email}</strong>. A Conta A2 só libera os dados compartilhados após a confirmação.</p>
          {message && <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
          {error && <p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={sendVerification} className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">Reenviar e-mail</button>
            <button type="button" onClick={checkVerification} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">Já confirmei</button>
            <button type="button" onClick={onSignOut} className="rounded-lg px-4 py-2 text-sm font-medium text-slate-500">Sair</button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white"><Wallet size={22} /></div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Conta A2</h1>
            <p className="text-sm text-slate-500">Finanças compartilhadas com segurança</p>
          </div>
        </div>
        <div className="mb-5 flex rounded-lg bg-slate-100 p-1" role="tablist" aria-label="Autenticação">
          <button type="button" role="tab" aria-selected={mode === 'login'} onClick={() => { setMode('login'); setError(''); setMessage(''); }} className={`flex-1 rounded-md px-3 py-2 text-sm font-medium ${mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}>Entrar</button>
          <button type="button" role="tab" aria-selected={mode === 'register'} onClick={() => { setMode('register'); setError(''); setMessage(''); }} className={`flex-1 rounded-md px-3 py-2 text-sm font-medium ${mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}>Criar conta</button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm font-medium text-slate-700">
            E-mail autorizado
            <input required type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Senha
            <input required minLength={6} type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={event => setPassword(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
          </label>
          {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
          {message && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
          <button type="submit" disabled={busy} className="w-full rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-60">
            {busy ? 'Aguarde...' : mode === 'login' ? 'Entrar na Conta A2' : 'Criar conta e enviar verificação'}
          </button>
        </form>
        {mode === 'login' && <button type="button" onClick={resetPassword} className="mt-4 text-sm font-medium text-emerald-800 hover:underline">Esqueci minha senha</button>}
        <p className="mt-5 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-500">Somente os e-mails autorizados podem criar conta. A confirmação de e-mail é obrigatória para acessar os dados financeiros.</p>
      </section>
    </main>
  );
}
