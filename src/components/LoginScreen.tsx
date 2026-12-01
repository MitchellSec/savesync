import logo from '../assets/savesync-logo.webp';
import { BarcodeWordmark } from './BarcodeWordmark';
import { AuthForm } from './AuthForm';

interface LoginScreenProps {
  loading: boolean;
  /** The build has no cloud configured, so nobody can sign in. */
  unavailable?: boolean;
  /** Shows only the "new password" form, after the player opened a password-reset link. */
  resetPassword?: boolean;
  onPasswordReset?: () => void;
}

/**
 * Sign-in: the SaveSync name runs across the top as a barcode being read, the promise sits
 * bottom left, and the form is a black column bottom right.
 */
export function LoginScreen({ loading, unavailable = false, resetPassword = false, onPasswordReset }: LoginScreenProps) {
  return (
    <div className="login-screen">
      <img className="login-logo" src={logo} alt="SaveSync" width="600" height="166" />
      <BarcodeWordmark />
      <p className="login-claim">
        <strong>Seus saves seguros em qualquer PC.</strong>
        <span>Cada backup vira uma barra. Entre e veja o código dos seus jogos.</span>
      </p>
      <main className="panel cloud-panel login-card" aria-labelledby="login-heading">
        <h1 id="login-heading">{resetPassword ? 'Crie uma nova senha' : 'Sua conta'}</h1>
        <p>
          {resetPassword
            ? 'Escolha a senha que você vai usar para entrar em qualquer PC.'
            : 'Use a mesma conta em qualquer computador.'}
        </p>
        {unavailable ? (
          <p role="alert" className="login-loading">
            O login não está disponível nesta instalação. Tente de novo mais tarde.
          </p>
        ) : loading ? (
          <p role="status" className="login-loading">
            Verificando sua sessão…
          </p>
        ) : (
          <AuthForm initialMode={resetPassword ? 'reset' : 'signin'} onDone={onPasswordReset} />
        )}
      </main>
    </div>
  );
}
