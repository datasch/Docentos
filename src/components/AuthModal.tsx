/**
 * Componente Modal de Autenticación (Login & Registro)
 * Academia Giantucchi
 *
 * Soporta:
 * - Tarjeta flotante minimalista en tema oscuro (#000000, superficies #0a0a0f, bordes #262626)
 * - Campos de email / password con validación
 * - Registro público seguro sin elevación de rol desde el navegador
 * - Redirección inteligente al autenticarse
 */

import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { createPortal } from 'react-dom';
import { Lock, Mail, User as UserIcon, X, AlertCircle, ShieldCheck, ArrowRight } from 'lucide-react';
import { api } from '../lib/api';
import { ApiRequestError } from '../lib/apiRequest';
import { User } from '../types';
import { usePlatformBrand } from '../lib/logoConfig';
import { FestiveHatOverlay } from './FestiveHatOverlay';
import { useBodyScrollLock } from '../lib/useBodyScrollLock';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: 'login' | 'register';
  initialMessage?: string | null;
  onClose: () => void;
  onSuccess: (user: User, redirectPath: string) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode = 'login',
  initialMessage = null,
  onClose,
  onSuccess,
}) => {
  const { t } = useTranslation();
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  useBodyScrollLock(isOpen);
  const { logoUrl, brandName } = usePlatformBrand();
  
  // Form State
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoveryMode, setRecoveryMode] = useState<'request' | 'reset' | 'sent' | null>(null);
  /**
   * Reto del segundo factor.
   *
   * Mientras vale algo distinto de nulo, la contraseña ya se comprobó y la
   * sesión todavía no existe: el modal enseña solo el campo del código.
   */
  const [twoFactorChallenge, setTwoFactorChallenge] = useState<string | null>(null);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [resetToken, setResetToken] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [cooldowns, setCooldowns] = useState<Record<string, number>>({});
  const [clock, setClock] = useState(Date.now);
  const retryScope = `${twoFactorChallenge || recoveryMode || mode}:${email.trim().toLowerCase()}`;
  const deadline = cooldowns[retryScope] || 0;
  const retrySeconds = Math.max(0, Math.ceil((deadline - clock) / 1000));

  useEffect(() => {
    setClock(Date.now());
    if (!isOpen || deadline <= Date.now()) return;
    const timer = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [isOpen, deadline]);

  useEffect(() => {
    if (isOpen) {
      const tokenFromUrl = new URLSearchParams(window.location.search).get('resetToken') || '';
      setMode(initialMode);
      setRecoveryMode(tokenFromUrl ? 'reset' : null);
      setResetToken(tokenFromUrl);
      setError(null);
      setSuccessMessage(initialMessage);
      setPassword('');
      setConfirmPassword('');
      setTwoFactorChallenge(null);
      setTwoFactorCode('');
    }
  }, [initialMessage, initialMode, isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || deadline > Date.now()) return;
    setError(null);
    setSuccessMessage(null);
    setLoading(true);

    try {
      if (twoFactorChallenge) {
        if (!twoFactorCode.trim()) throw new Error('Escribe el código de verificación');
        const res = await api.verifyTwoFactor(twoFactorChallenge, twoFactorCode.trim());
        onSuccess(res.user, res.redirectPath);
        onClose();
      } else if (recoveryMode === 'request') {
        if (!email.trim()) throw new Error('Ingresa el correo de tu cuenta');
        const res = await api.requestPasswordReset(email.trim());
        setSuccessMessage(res.message);
        if (res.resetToken) {
          setResetToken(res.resetToken);
          setRecoveryMode('reset');
        } else {
          setRecoveryMode('sent');
        }
      } else if (recoveryMode === 'reset') {
        if (!resetToken) throw new Error('El enlace de recuperación no contiene un token válido');
        if (password.length < 8) throw new Error('La contraseña debe tener al menos 8 caracteres');
        if (password !== confirmPassword) throw new Error('Las contraseñas no coinciden');
        const res = await api.resetPassword(resetToken, password);
        const cleanUrl = `${window.location.pathname}${window.location.hash}`;
        window.history.replaceState({}, '', cleanUrl);
        setRecoveryMode(null);
        setMode('login');
        setPassword('');
        setConfirmPassword('');
        setSuccessMessage(res.message);
      } else if (mode === 'login') {
        if (!email.trim() || !password) {
          throw new Error('Ingresa tu email y contraseña');
        }
        const res = await api.login(email.trim(), password);
        // La contraseña era correcta, pero la cuenta pide segundo factor: aquí
        // todavía no hay sesión, así que el modal no se cierra.
        if (res.twoFactorRequired && res.challengeToken) {
          setTwoFactorChallenge(res.challengeToken);
          setPassword('');
          setSuccessMessage(null);
          return;
        }
        onSuccess(res.user!, res.redirectPath!);
        onClose();
      } else {
        if (!name.trim() || !email.trim() || !password) {
          throw new Error('Todos los campos son obligatorios');
        }
        if (password.length < 8) {
          throw new Error('La contraseña debe tener al menos 8 caracteres');
        }
        const res = await api.register(name.trim(), email.trim(), password);
        onSuccess(res.user, res.redirectPath);
        onClose();
      }
    } catch (err: any) {
      if (err instanceof ApiRequestError && err.retryAfterSeconds) {
        setCooldowns(previous => ({ ...previous, [retryScope]: Date.now() + err.retryAfterSeconds! * 1000 }));
        setClock(Date.now());
      }
      setError(err instanceof ApiRequestError && err.status === 429
        ? t('porSeguridadEsperaUnMomentoAntesDeVolver', 'Por seguridad, espera un momento antes de volver a intentarlo.') : err.message || t('errorAlAutenticar', 'Error al autenticar'));
    } finally {
      setLoading(false);
    }
  };

  const handleGiantucchiSSO = async () => {
    setError(null);
    setLoading(true);

    try {
      // 1. Detectar si existe token de sesión previo en localStorage (Supabase / Giantucchi Universe)
      let detectedToken: string | undefined;
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i) || '';
          if (k.includes('sb-') || k.includes('supabase') || k.includes('giantucchi')) {
            const raw = localStorage.getItem(k);
            if (raw && raw.includes('access_token')) {
              const parsed = JSON.parse(raw);
              detectedToken = parsed.access_token || parsed.currentSession?.access_token;
              if (detectedToken) break;
            }
          }
        }
      } catch {
        // Ignorar fallo de parseo
      }

      if (!detectedToken && !email.trim()) {
        throw new Error('Ingresa tu correo institucional (@giantucchi.com o registrado en sb.giantucchi.com) y tu contraseña para iniciar con Giantucchi SSO.');
      }

      const res = await api.ssoGiantucchi({
        email: email.trim() || undefined,
        password: password || undefined,
        accessToken: detectedToken,
      });

      if (res.user && res.redirectPath) {
        onSuccess(res.user, res.redirectPath);
        onClose();
      }
    } catch (err: any) {
      setError(err.message || 'Error al conectar con Giantucchi SSO');
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] overflow-y-auto overscroll-contain bg-black/75 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onWheel={(e) => e.stopPropagation()}
    >
      <div className="flex min-h-full items-center justify-center p-3 sm:p-6" onMouseDown={onClose}>
        <div
          className="app-dialog relative my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto overscroll-contain bg-canvas border border-line rounded-2xl shadow-2xl p-5 pt-12 sm:p-8 sm:pt-8"
          onMouseDown={(event) => event.stopPropagation()}
        >
        
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-raised hover:text-ink"
          aria-label={t('cerrarVentanaDeAutenticacion', 'Cerrar ventana de autenticación')}
        >
          <X className="w-4 h-4" />
        </button>

        {/* Modal Header */}
        <div className="text-center mb-6">
          <div className="flex flex-col items-center justify-center gap-2 mb-3">
            <div className="relative flex h-14 w-14 items-center justify-center overflow-visible rounded-xl border border-line bg-surface">
              <img
                src={logoUrl}
                alt={brandName}
                className="h-full w-full rounded-xl object-contain p-1.5"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = '/logo.avif';
                }}
              />
              <FestiveHatOverlay size="md" />
            </div>
          </div>
          <h2 id="auth-modal-title" className="text-2xl font-semibold text-ink">
            {twoFactorChallenge
              ? t('verificacionEnDosPasos', 'Verificación en dos pasos')
              : recoveryMode === 'request'
              ? t('recuperarContrasena', 'Recuperar Contraseña')
              : recoveryMode === 'reset'
                ? t('crearNuevaContrasena', 'Crear Nueva Contraseña')
                : recoveryMode === 'sent'
                  ? t('revisaTuCorreo', 'Revisa tu Correo')
                  : mode === 'login'
                    ? t('iniciarSesion', 'Iniciar Sesión')
                    : t('crearCuentaInstitucional', 'Crear Cuenta Institucional')}
          </h2>
          <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-ink-soft">
            {twoFactorChallenge
              ? t('escribeElCodigoDeSeisDigitosDeTu', 'Escribe el código de seis dígitos de tu aplicación de autenticación')
              : recoveryMode
              ? t('usaUnEnlaceDeUnSoloUsoParaProtegerTu', 'Usa un enlace de un solo uso para proteger tu cuenta')
              : mode === 'login'
                ? t('accedeATusProgramasDeMentoriaYClases', 'Accede a tus programas de mentoría y clases grabadas')
                : t('uneteALaComunidadEducativaDeAltoNivel', 'Únete a la comunidad educativa de alto nivel')}
          </p>
        </div>

        {/* Mode Switcher Tabs */}
        {!recoveryMode && !twoFactorChallenge && <div className="grid grid-cols-2 gap-1 bg-surface p-1 rounded-xl mb-6 border border-line">
          <button
            type="button"
            onClick={() => { setMode('login'); setError(null); }}
            className={`min-h-11 text-sm rounded-lg transition-colors ${
              mode === 'login'
                ? 'bg-raised font-semibold text-ink'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            {t('auth.loginTab', 'Iniciar Sesión')}
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setError(null); }}
            className={`min-h-11 text-sm rounded-lg transition-colors ${
              mode === 'register'
                ? 'bg-raised font-semibold text-ink'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            {t('auth.registerTab', 'Registrarse')}
          </button>
        </div>}

        {/* Botón Destacado: Giantucchi SSO (sb.giantucchi.com) */}
        {!recoveryMode && !twoFactorChallenge && (
          <div className="mb-5">
            <button
              type="button"
              onClick={handleGiantucchiSSO}
              disabled={loading}
              className="w-full py-3 px-4 bg-gradient-to-r from-cyan-950/40 via-surface to-purple-950/40 hover:from-cyan-900/50 hover:to-purple-900/50 border border-cyan-500/40 hover:border-cyan-400 text-ink rounded-xl shadow-lg transition-all flex items-center justify-between group cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 font-black text-sm group-hover:scale-105 transition-transform shadow-inner" aria-hidden="true">
                  G
                </div>
                <div className="text-left">
                  <div className="text-xs font-extrabold text-ink flex items-center gap-2">
                    <span>{t('auth.ssoButtonTitle', 'Iniciar con Giantucchi SSO')}</span>
                    <span className="text-[9px] px-1.5 py-0.5 bg-cyan-500/20 text-cyan-300 font-mono rounded border border-cyan-500/30">
                      {t('auth.ssoProviderHost', 'sb.giantucchi.com')}
                    </span>
                  </div>
                  <div className="text-[10px] text-ink-muted">
                    {t('auth.ssoButtonSubtitle', 'Staff (Estudiante VIP) y Mentees con acceso directo')}
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-cyan-400 group-hover:translate-x-1 transition-transform" />
            </button>

            <div className="flex items-center gap-3 my-4">
              <div className="h-px bg-line flex-1" />
              <span className="text-[10px] font-bold text-ink-muted uppercase tracking-widest">
                {t('auth.ssoOrLocal', 'o con credenciales locales')}
              </span>
              <div className="h-px bg-line flex-1" />
            </div>
          </div>
        )}

        {/* Error Notification */}
        {error && (
          <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center gap-2.5 text-danger-light text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMessage && (
          <div className="mb-4 p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-success-light text-sm">
            {successMessage}
          </div>
        )}

        {recoveryMode === 'sent' ? (
          <button
            type="button"
            onClick={() => {
              setRecoveryMode(null);
              setMode('login');
              setSuccessMessage(null);
            }}
            className="flex min-h-12 w-full cursor-pointer items-center justify-center rounded-lg border border-line font-semibold text-ink transition-colors hover:bg-raised"
          >
            {t('auth.backToLogin', 'Volver a iniciar sesión')}
          </button>
        ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {!recoveryMode && !twoFactorChallenge && mode === 'register' && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-ink">
                {t('auth.fullName', 'Nombre Completo')}
              </label>
              <div className="relative">
                <UserIcon className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('auth.fullNamePlaceholder', 'Ej. Carlos Mendoza')}
                  className="w-full pl-10 pr-4 min-h-12 py-3 bg-surface border border-line focus:border-line-strong rounded-lg text-base text-ink placeholder-ink-faint focus:outline-none transition-colors"
                  autoComplete="name"
                  required={mode === 'register'}
                />
              </div>
            </div>
          )}

          {recoveryMode !== 'reset' && !twoFactorChallenge && <div>
            <label className="mb-1.5 block text-sm font-medium text-ink">
              {t('auth.email', 'Correo Electrónico')}
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@email.com"
                className="w-full pl-10 pr-4 min-h-12 py-3 bg-surface border border-line focus:border-line-strong rounded-lg text-base text-ink placeholder-ink-faint focus:outline-none transition-colors"
                autoComplete="email"
                required
              />
            </div>
          </div>}

          {recoveryMode !== 'request' && !twoFactorChallenge && <div>
            <label className="mb-1.5 block text-sm font-medium text-ink">
              {recoveryMode === 'reset' ? t('auth.newPassword', 'Nueva Contraseña') : t('auth.password', 'Contraseña')}
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 min-h-12 py-3 bg-surface border border-line focus:border-line-strong rounded-lg text-base text-ink placeholder-ink-faint focus:outline-none transition-colors"
                autoComplete={recoveryMode === 'reset' || mode === 'register' ? 'new-password' : 'current-password'}
                minLength={recoveryMode === 'reset' || mode === 'register' ? 8 : 1}
                required
              />
            </div>
            {!recoveryMode && mode === 'login' && (
              <button
                type="button"
                onClick={() => {
                  setRecoveryMode('request');
                  setError(null);
                  setSuccessMessage(null);
                }}
                className="mt-1 inline-flex min-h-11 items-center text-sm text-ink-soft underline underline-offset-4 transition-colors hover:text-ink"
              >
                {t('auth.forgotPassword', '¿Olvidaste tu contraseña?')}
              </button>
            )}
          </div>}

          {recoveryMode === 'reset' && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-ink">
                {t('auth.confirmPassword', 'Confirmar Nueva Contraseña')}
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted" />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 min-h-12 py-3 bg-surface border border-line focus:border-line-strong rounded-lg text-base text-ink placeholder-ink-faint focus:outline-none transition-colors"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </div>
            </div>
          )}

          {twoFactorChallenge && (
            <div>
              <label
                htmlFor="auth-two-factor-code"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                {t('auth.twoFactorCode', 'Código de verificación')}
              </label>
              <div className="relative">
                <ShieldCheck aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-faint" />
                <input
                  id="auth-two-factor-code"
                  type="text"
                  value={twoFactorCode}
                  onChange={(e) => setTwoFactorCode(e.target.value)}
                  placeholder="000000"
                  /* `one-time-code` es lo que hace que iOS y Android ofrezcan el
                     código del teclado sin salir de la pantalla. */
                  autoComplete="one-time-code"
                  inputMode="text"
                  autoFocus
                  aria-describedby="auth-two-factor-ayuda"
                  className="w-full pl-10 pr-4 py-3 sm:py-2.5 bg-canvas border border-line focus:border-brand-cyan rounded-xl text-base sm:text-xs tracking-[0.3em] text-ink placeholder-ink-faint focus:outline-none focus:ring-2 focus:ring-brand-cyan focus:ring-offset-2 focus:ring-offset-surface transition-colors"
                  required
                />
              </div>
              <p id="auth-two-factor-ayuda" className="mt-2 text-[11px] text-ink-muted">
                {t('auth.twoFactorHint', '¿Sin el teléfono a mano? Escribe aquí uno de tus códigos de recuperación.')}
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || retrySeconds > 0}
            className="mt-2 flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-brand-cyan font-semibold text-on-brand transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <span className="animate-pulse">{t('auth.processing', 'Procesando...')}</span>
            ) : retrySeconds > 0 ? (
              <span>{t('reintentarEnMinutosSegundos', 'Reintentar en {{minutes}}:{{seconds}}', { minutes: Math.floor(retrySeconds / 60), seconds: String(retrySeconds % 60).padStart(2, '0') })}</span>
            ) : (
              <>
                <span>
                  {twoFactorChallenge
                    ? t('auth.verifyAndEnter', 'Verificar y entrar')
                    : recoveryMode === 'request'
                    ? t('auth.sendResetLink', 'Enviar Enlace de Recuperación')
                    : recoveryMode === 'reset'
                      ? t('auth.saveNewPassword', 'Guardar Nueva Contraseña')
                      : mode === 'login'
                        ? t('auth.enterAcademy', 'Entrar a la Academia')
                        : t('auth.completeRegister', 'Completar Registro')}
                </span>
              </>
            )}
          </button>
        </form>
        )}

        {twoFactorChallenge && (
          <button
            type="button"
            onClick={() => {
              setTwoFactorChallenge(null);
              setTwoFactorCode('');
              setError(null);
            }}
            className="mt-3 flex min-h-11 w-full items-center justify-center text-sm text-ink-soft underline-offset-4 hover:text-ink hover:underline"
          >
            {t('volverAlInicioDeSesion', 'Volver al inicio de sesión')}
          </button>
        )}

        {recoveryMode && recoveryMode !== 'sent' && (
          <button
            type="button"
            onClick={() => {
              setRecoveryMode(null);
              setMode('login');
              setError(null);
              setSuccessMessage(null);
            }}
            className="mt-3 flex min-h-11 w-full items-center justify-center text-sm text-ink-soft underline-offset-4 hover:text-ink hover:underline"
          >
            {t('volverAlInicioDeSesion', 'Volver al inicio de sesión')}
          </button>
        )}

        </div>
      </div>
    </div>,
    document.body,
  );
};
