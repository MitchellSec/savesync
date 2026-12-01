import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff, KeyRound, LogIn, MailCheck, UserPlus } from 'lucide-react';
import {
  cloudErrorMessage,
  loadRemember,
  passwordProblem,
  saveRemember,
  sendPasswordResetLink,
  signInWithPassword,
  signUpWithPassword,
  takeAuthErrorFromUrl,
  updatePassword,
} from '../lib/cloud';

export type AuthMode = 'signin' | 'signup' | 'sent' | 'forgot' | 'reset';
type Feedback = { error: boolean; text: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  disabled,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete: string;
  disabled: boolean;
}) {
  const [shown, setShown] = useState(false);
  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <div className="auth-password">
        <input
          id={id}
          type={shown ? 'text' : 'password'}
          autoComplete={autoComplete}
          value={value}
          required
          disabled={disabled}
          onChange={(e) => onChange(e.currentTarget.value)}
        />
        <button type="button" className="auth-reveal" aria-label={shown ? 'Ocultar senha' : 'Mostrar senha'} onClick={() => setShown((v) => !v)}>
          {shown ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}

const TITLES: Record<AuthMode, string> = {
  signin: 'Entrar',
  signup: 'Criar conta',
  sent: 'Confirme seu e-mail',
  forgot: 'Recuperar senha',
  reset: 'Nova senha',
};

/** E-mail + password account. `initialMode="reset"` is used after a password-reset link. */
export function AuthForm({ loading = false, initialMode = 'signin', onDone }: { loading?: boolean; initialMode?: AuthMode; onDone?: () => void }) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [remember, setRemember] = useState(loadRemember);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>();

  useEffect(() => {
    const error = takeAuthErrorFromUrl();
    if (error) setFeedback({ error: true, text: error });
  }, []);

  function go(next: AuthMode, message?: Feedback) {
    setMode(next);
    setFeedback(message);
    setConfirm('');
  }

  async function run(task: () => Promise<void>) {
    setBusy(true);
    setFeedback(undefined);
    try {
      await task();
    } catch (error) {
      setFeedback({ error: true, text: cloudErrorMessage(error) });
    } finally {
      setBusy(false);
    }
  }

  function checkEmail(): string | undefined {
    const clean = email.trim().toLowerCase();
    if (!EMAIL_RE.test(clean)) {
      setFeedback({ error: true, text: 'Digite um e-mail válido.' });
      return undefined;
    }
    return clean;
  }

  function checkNewPassword(): boolean {
    const problem = passwordProblem(password);
    if (problem) setFeedback({ error: true, text: problem });
    else if (password !== confirm) setFeedback({ error: true, text: 'As senhas não são iguais.' });
    else return true;
    return false;
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    saveRemember(remember);

    if (mode === 'signin') {
      const addr = checkEmail();
      if (addr) void run(() => signInWithPassword(addr, password));
    } else if (mode === 'signup') {
      const addr = checkEmail();
      if (!addr || !checkNewPassword()) return;
      void run(async () => {
        const result = await signUpWithPassword(addr, password);
        if (result === 'confirm') go('sent');
      });
    } else if (mode === 'forgot') {
      const addr = checkEmail();
      if (!addr) return;
      void run(async () => {
        await sendPasswordResetLink(addr);
        go('signin', { error: false, text: `Se existir uma conta com ${addr}, enviamos um link para criar uma nova senha. Abra-o neste aparelho.` });
      });
    } else if (mode === 'reset') {
      if (!checkNewPassword()) return;
      void run(async () => {
        await updatePassword(password);
        onDone?.();
      });
    }
  }

  const disabled = busy || loading;

  if (mode === 'sent') {
    return (
      <div className="auth-form">
        <div className="auth-step">
          <MailCheck size={20} aria-hidden="true" />
          <h2>{TITLES.sent}</h2>
        </div>
        <p className="auth-hint">
          Conta criada. Enviamos um e-mail para <strong>{email.trim().toLowerCase()}</strong> (confira o spam). Toque no botão do e-mail para
          confirmar e depois entre com sua senha.
        </p>
        <button className="primary-button auth-submit" type="button" onClick={() => go('signin')}>
          <LogIn size={17} aria-hidden="true" /> Já confirmei, entrar
        </button>
      </div>
    );
  }

  return (
    <div className="auth-form">
      {(mode === 'signin' || mode === 'signup') && (
        <div className="auth-tabs" role="tablist" aria-label="Acesso à conta">
          {(['signin', 'signup'] as const).map((m) => (
            <button key={m} type="button" role="tab" aria-selected={mode === m} disabled={busy} onClick={() => go(m)}>
              {TITLES[m]}
            </button>
          ))}
        </div>
      )}
      {(mode === 'forgot' || mode === 'reset') && (
        <div className="auth-step">
          {mode === 'forgot' && (
            <button type="button" className="auth-back" aria-label="Voltar" disabled={busy} onClick={() => go('signin')}>
              <ArrowLeft size={18} aria-hidden="true" />
            </button>
          )}
          <h2>{TITLES[mode]}</h2>
        </div>
      )}

      <form onSubmit={submit} noValidate>
        {mode !== 'reset' && (
          <div className="auth-field">
            <label htmlFor="auth-email">E-mail</label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="voce@gmail.com"
              value={email}
              required
              disabled={disabled}
              onChange={(e) => setEmail(e.currentTarget.value)}
            />
          </div>
        )}

        {mode !== 'forgot' && (
          <PasswordField
            id="auth-password"
            label={mode === 'reset' ? 'Nova senha' : 'Senha'}
            value={password}
            onChange={setPassword}
            autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
            disabled={disabled}
          />
        )}
        {(mode === 'signup' || mode === 'reset') && (
          <>
            <PasswordField id="auth-confirm" label="Repita a senha" value={confirm} onChange={setConfirm} autoComplete="new-password" disabled={disabled} />
            <p className="auth-hint">Pelo menos 8 caracteres, com letras e números.</p>
          </>
        )}

        {(mode === 'signin' || mode === 'signup') && (
          <div className="auth-row">
            <label className="auth-remember">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.currentTarget.checked)} />
              Manter conectado neste aparelho
            </label>
            {mode === 'signin' && (
              <button type="button" className="auth-link" disabled={busy} onClick={() => go('forgot')}>
                Esqueci a senha
              </button>
            )}
          </div>
        )}

        <button className="primary-button auth-submit" type="submit" disabled={disabled}>
          {mode === 'signin' && <LogIn size={17} aria-hidden="true" />}
          {mode === 'signup' && <UserPlus size={17} aria-hidden="true" />}
          {(mode === 'forgot' || mode === 'reset') && <KeyRound size={17} aria-hidden="true" />}
          {busy ? 'Aguarde…' : { signin: 'Entrar', signup: 'Criar conta', forgot: 'Enviar link', reset: 'Salvar nova senha' }[mode]}
        </button>
      </form>

      {feedback && (
        <p className="backup-feedback" role={feedback.error ? 'alert' : 'status'}>
          {feedback.text}
        </p>
      )}
    </div>
  );
}
