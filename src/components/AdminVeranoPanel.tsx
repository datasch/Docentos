import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Sunset, Waves } from 'lucide-react';
import { toast } from 'sonner';
import {
  SEASONAL_EVENT_NAME,
  getSeasonalPluginState,
  getSeasonalTheme,
  setSeasonalOverride,
  syncSeasonalPluginState,
} from '../lib/seasonalTheme';

/**
 * Panel de prueba del tema «Atardecer de verano» en la administración.
 * Se muestra al final del panel de administración para que cualquier admin
 * pueda activar o desactivar la vista previa del verano en toda la página.
 */
export const AdminVeranoPanel: React.FC = () => {
  const { t } = useTranslation();
  const [theme, setTheme] = useState(getSeasonalTheme);

  useEffect(() => {
    const sync = () => setTheme(getSeasonalTheme());
    window.addEventListener(SEASONAL_EVENT_NAME, sync);
    return () => window.removeEventListener(SEASONAL_EVENT_NAME, sync);
  }, []);

  const active = theme === 'verano';

  const toggle = () => {
    if (active) {
      setSeasonalOverride('auto');
      toast.info(t('adminVeranoDesactivado', 'Estilo verano desactivado: vuelve la temporada automática.'));
      return;
    }

    // Si el plugin de festividades estaba apagado o forzando otra festividad,
    // lo pasamos a modo automático en este navegador para poder previsualizar.
    const pluginState = getSeasonalPluginState();
    if (!pluginState.enabled || pluginState.mode !== 'auto') {
      syncSeasonalPluginState({ ...pluginState, enabled: true, mode: 'auto' });
    }
    setSeasonalOverride('verano');
    toast.success(t('adminVeranoActivado', '¡Estilo verano activado en toda la página!'));
  };

  return (
    <section className="admin-verano-panel rounded-2xl p-5 sm:p-6" aria-labelledby="admin-verano-title">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span
            aria-hidden="true"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-red-600 via-orange-500 to-amber-400 text-white shadow-lg shadow-orange-500/25"
          >
            <Sunset className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="admin-verano-title" className="text-base font-bold text-ink">
                {t('adminVeranoTitulo', 'Ambientación de verano')}
              </h2>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${
                  active
                    ? 'border-amber-400/50 bg-amber-400/15 text-amber-500 dark:text-amber-300'
                    : 'border-line bg-raised text-ink-muted'
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-amber-400' : 'bg-ink-faint'}`} aria-hidden="true" />
                {active ? t('adminVeranoActivo', 'Activo') : t('adminVeranoInactivo', 'Inactivo')}
              </span>
            </div>
            <p className="mt-1 max-w-3xl text-xs leading-relaxed text-ink-muted sm:text-sm">
              {t(
                'adminVeranoDescripcion',
                'Activa el tema Verano tropical en toda la página como vista previa. Se aplicará automáticamente a todos los usuarios del 1 de enero al 1 de febrero.',
              )}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={toggle}
          aria-pressed={active}
          className="admin-verano-toggle shrink-0"
        >
          {active ? <Check className="h-4 w-4" aria-hidden="true" /> : <Sunset className="h-4 w-4" aria-hidden="true" />}
          <span>{t('estiloVerano', 'Estilo verano')}</span>
          <Waves className="h-4 w-4 opacity-80" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
};
