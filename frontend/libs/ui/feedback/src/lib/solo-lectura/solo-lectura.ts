import { InjectionToken, Signal, signal } from '@angular/core';

/**
 * Estado global de solo lectura de la licencia. La app lo provee desde
 * SesionActualService; los controles comunes lo consumen para deshabilitar
 * escrituras sin que cada pantalla tenga que conocer la sesión.
 *
 * Un control puede quedar disponible con `permiteSoloLectura`, para las
 * acciones que deben seguir funcionando en solo lectura (activación,
 * elección de terminal, PIN, desbloqueo, contraseña y cierre de sesión).
 */
export const SOLO_LECTURA = new InjectionToken<Signal<boolean>>('SOLO_LECTURA', {
  factory: () => signal(false),
});
