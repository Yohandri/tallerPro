import { useState } from 'react';
import { getUsers, loginLocalUser, registerLocalUser } from '../services/auth';
import type { LocalUser, UserRole } from '../types/auth';

interface LoginPageProps {
  onAuthenticated: (user: LocalUser) => void;
}

const ROLES: UserRole[] = [
  'Jefe de taller',
  'Asesor de servicio',
  'Mecánico',
  'Administrador',
];

export function LoginPage({ onAuthenticated }: LoginPageProps) {
  const [users] = useState<LocalUser[]>(() => getUsers());
  const [mode, setMode] = useState<'login' | 'register'>(() =>
    users.length > 0 ? 'login' : 'register'
  );

  // Login state
  const [loginUsername, setLoginUsername] = useState(() => users[0]?.username ?? '');
  const [loginPin, setLoginPin] = useState('');

  // Register state
  const [fullName, setFullName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [role, setRole] = useState<UserRole>('Jefe de taller');
  const [regPin, setRegPin] = useState('');
  const [regPinConfirm, setRegPinConfirm] = useState('');

  const [error, setError] = useState('');
  const iconSrc = `${import.meta.env.BASE_URL}icons/pwa-192x192.png`;

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const result = loginLocalUser({ username: loginUsername, pin: loginPin });
    if (result.error) {
      setError(result.error);
      return;
    }
    if (result.user) {
      onAuthenticated(result.user);
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (regPin.trim() !== regPinConfirm.trim()) {
      setError('El PIN / contraseña y su confirmación no coinciden.');
      return;
    }

    const derivedUsername =
      regUsername.trim() ||
      fullName
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '.')
        .replace(/^\.+|\.+$/g, '');

    const result = registerLocalUser({
      fullName,
      username: derivedUsername,
      role,
      pin: regPin,
    });

    if (result.error) {
      setError(result.error);
      return;
    }
    if (result.user) {
      onAuthenticated(result.user);
    }
  };

  return (
    <div className="min-h-screen bg-dark-surface text-dark-on-surface flex flex-col items-center justify-center px-page-margin py-gutter-xl">
      <div className="w-full max-w-md flex flex-col gap-gutter-lg">
        {/* Brand Header */}
        <header className="flex flex-col items-center text-center gap-gutter-sm">
          <div className="w-20 h-20 rounded-lg overflow-hidden border border-dark-outline-variant bg-dark-surface-container-high">
            <img
              src={iconSrc}
              alt="TallerPro"
              className="w-full h-full object-cover"
              width={80}
              height={80}
            />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-display text-display-md-mobile text-dark-on-surface">
              TallerPro
            </h1>
            <p className="font-body text-body-md text-dark-on-surface-variant">
              {users.length === 0
                ? 'Configura el perfil del Jefe de Taller para ingresar al sistema.'
                : 'Inicia sesión con tu perfil local o crea un nuevo usuario.'}
            </p>
          </div>
        </header>

        {/* Auth Card */}
        <section className="rounded-xl bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-lg">
          {/* Mode Tabs */}
          <div
            role="tablist"
            aria-label="Modo de acceso"
            className="grid grid-cols-2 gap-gutter-xs p-1 rounded-md bg-dark-surface-container-low border border-dark-outline-variant"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`min-h-11 rounded font-label text-label-md transition-colors duration-state-change ${
                mode === 'login'
                  ? 'bg-dark-primary text-dark-on-primary'
                  : 'text-dark-on-surface-variant hover:text-dark-on-surface'
              }`}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`min-h-11 rounded font-label text-label-md transition-colors duration-state-change ${
                mode === 'register'
                  ? 'bg-dark-primary text-dark-on-primary'
                  : 'text-dark-on-surface-variant hover:text-dark-on-surface'
              }`}
            >
              Crear usuario
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-md bg-dark-error/15 border border-dark-error px-gutter-md py-gutter-sm font-label text-label-sm text-dark-error"
            >
              {error}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="flex flex-col gap-gutter-md">
              {/* Quick Profile Picker when local users exist */}
              {users.length > 0 && (
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-dark-on-surface-variant">
                    Perfiles en este dispositivo
                  </span>
                  <div className="grid grid-cols-1 gap-gutter-xs max-h-40 overflow-y-auto">
                    {users.map((u) => {
                      const selected = loginUsername.toLowerCase() === u.username.toLowerCase();
                      return (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => {
                            setLoginUsername(u.username);
                            setError('');
                          }}
                          className={`flex items-center gap-gutter-sm p-2.5 rounded-md border text-left transition-colors duration-state-change ${
                            selected
                              ? 'bg-dark-surface-container-high border-dark-primary'
                              : 'bg-dark-surface-container-low border-dark-outline-variant hover:border-dark-outline'
                          }`}
                        >
                          <span className="w-9 h-9 rounded-full bg-dark-surface-container border border-dark-outline-variant flex items-center justify-center font-title text-label-sm text-accent shrink-0">
                            {u.initials}
                          </span>
                          <div className="flex flex-col min-w-0">
                            <span className="font-label text-label-md text-dark-on-surface truncate">
                              {u.fullName}
                            </span>
                            <span className="font-label text-label-sm text-dark-on-surface-variant truncate">
                              {u.role} · @{u.username}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="login-username"
                  className="font-label text-label-md text-dark-on-surface"
                >
                  Usuario
                </label>
                <input
                  id="login-username"
                  type="text"
                  required
                  autoComplete="username"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  placeholder="Ej. yohandri"
                  className="w-full min-h-14 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-body text-body-lg text-dark-on-surface placeholder:text-dark-outline focus:outline-none focus:border-dark-primary focus:ring-2 focus:ring-dark-primary/30"
                />
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="login-pin"
                  className="font-label text-label-md text-dark-on-surface"
                >
                  PIN o contraseña
                </label>
                <input
                  id="login-pin"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={loginPin}
                  onChange={(e) => setLoginPin(e.target.value)}
                  placeholder="••••"
                  className="w-full min-h-14 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-mono text-mono-lg text-dark-on-surface placeholder:text-dark-outline focus:outline-none focus:border-dark-primary focus:ring-2 focus:ring-dark-primary/30"
                />
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-14 px-gutter-lg rounded bg-dark-primary text-dark-on-primary font-label text-label-lg hover:bg-accent/90 active:scale-[0.99] transition-colors duration-state-change mt-gutter-xs"
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  login
                </span>
                <span>Entrar al taller</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="reg-fullname"
                  className="font-label text-label-md text-dark-on-surface"
                >
                  Nombre completo (Jefe de taller / Usuario) *
                </label>
                <input
                  id="reg-fullname"
                  type="text"
                  required
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ej. Yohandri Martínez"
                  className="w-full min-h-14 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-body text-body-lg text-dark-on-surface placeholder:text-dark-outline focus:outline-none focus:border-dark-primary focus:ring-2 focus:ring-dark-primary/30"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="reg-username"
                    className="font-label text-label-md text-dark-on-surface"
                  >
                    Usuario *
                  </label>
                  <input
                    id="reg-username"
                    type="text"
                    required
                    autoComplete="username"
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    placeholder="Ej. yohandri"
                    className="w-full min-h-12 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-mono text-mono-md text-dark-on-surface placeholder:text-dark-outline focus:outline-none focus:border-dark-primary"
                  />
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="reg-role"
                    className="font-label text-label-md text-dark-on-surface"
                  >
                    Cargo / Rol
                  </label>
                  <select
                    id="reg-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full min-h-12 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-sm font-body text-body-md text-dark-on-surface focus:outline-none focus:border-dark-primary"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="reg-pin"
                    className="font-label text-label-md text-dark-on-surface"
                  >
                    PIN o contraseña *
                  </label>
                  <input
                    id="reg-pin"
                    type="password"
                    required
                    minLength={4}
                    autoComplete="new-password"
                    value={regPin}
                    onChange={(e) => setRegPin(e.target.value)}
                    placeholder="Mín. 4 caracteres"
                    className="w-full min-h-12 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-mono text-mono-md text-dark-on-surface placeholder:text-dark-outline focus:outline-none focus:border-dark-primary"
                  />
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="reg-pin-confirm"
                    className="font-label text-label-md text-dark-on-surface"
                  >
                    Confirmar *
                  </label>
                  <input
                    id="reg-pin-confirm"
                    type="password"
                    required
                    minLength={4}
                    autoComplete="new-password"
                    value={regPinConfirm}
                    onChange={(e) => setRegPinConfirm(e.target.value)}
                    placeholder="Repetir PIN"
                    className="w-full min-h-12 rounded-md bg-dark-surface-container-low border border-dark-outline-variant px-gutter-md font-mono text-mono-md text-dark-on-surface placeholder:text-dark-outline focus:outline-none focus:border-dark-primary"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-14 px-gutter-lg rounded bg-dark-primary text-dark-on-primary font-label text-label-lg hover:bg-accent/90 active:scale-[0.99] transition-colors duration-state-change mt-gutter-xs"
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  person_add
                </span>
                <span>Crear usuario y entrar</span>
              </button>
            </form>
          )}
        </section>

        <p className="font-body text-body-md text-dark-outline text-center">
          Acceso local seguro · Los perfiles se guardan en este dispositivo y funcionan sin
          internet.
        </p>
      </div>
    </div>
  );
}
