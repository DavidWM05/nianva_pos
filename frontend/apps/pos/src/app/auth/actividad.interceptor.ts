import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { tap } from 'rxjs';

import { AvisoInactividadService } from './aviso-inactividad.service';

/**
 * D29: toda respuesta de la API cuenta como actividad, porque ExpirarSesionInactiva renueva la
 * sesión en cada petición que atiende. No cuentan 401 (ya venció), 423 (sesión bloqueada, el
 * servidor no renueva) ni un error de red (no llegó).
 */
export const actividadInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.includes('/api/')) return next(req);
  const aviso = inject(AvisoInactividadService);

  return next(req).pipe(
    tap({
      next: (evento) => {
        if (evento instanceof HttpResponse) aviso.registrarActividad();
      },
      error: (error: unknown) => {
        if (error instanceof HttpErrorResponse && ![0, 401, 423].includes(error.status)) aviso.registrarActividad();
      },
    }),
  );
};
