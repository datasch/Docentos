/**
 * Copia texto al portapapeles con un respaldo para contextos sin API moderna.
 *
 * Al abrir la app desde el celular por `http://<IP-LAN>:3000` el navegador no
 * la considera un contexto seguro y `navigator.clipboard` no existe. En ese
 * caso se usa el área de texto temporal + `execCommand('copy')`, que sí
 * funciona dentro de un gesto del usuario.
 */
export async function copyText(value: string): Promise<boolean> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;

  if (window.isSecureContext && typeof navigator.clipboard?.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Permiso denegado o documento sin foco: se intenta el respaldo.
    }
  }

  try {
    const area = document.createElement('textarea');
    area.value = value;
    area.setAttribute('readonly', '');
    area.setAttribute('aria-hidden', 'true');
    area.style.position = 'fixed';
    area.style.top = '0';
    area.style.left = '-9999px';
    area.style.opacity = '0';
    area.style.fontSize = '16px';
    document.body.appendChild(area);

    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    area.focus({ preventScroll: true });
    area.select();
    area.setSelectionRange(0, value.length);
    const copied = document.execCommand('copy');
    area.remove();
    previousFocus?.focus({ preventScroll: true });
    return copied;
  } catch {
    return false;
  }
}
