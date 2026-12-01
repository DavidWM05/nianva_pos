import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, Injector, OnInit, ViewChild, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButton } from '@angular/material/button';
import { AlertComponent, SkeletonComponent } from '@nianva/ui-feedback';
import { DatosComponent, RegistroCabeceraComponent, SectionComponent } from '@nianva/ui-layout';
import { ModoRegistro, RegistroComponent } from '@nianva/ui-registro';
import { AuditLogViewerComponent, RecordTabConfig, RecordTabsComponent, ToastService, esErrorNegocio, mensajeError } from '@nianva/ui-shared';

import { AuthStateService } from '../../../../auth/auth-state.service';
import { TwoFactorCodeInputComponent } from '../../../../auth/two-factor-code-input/two-factor-code-input.component';
import { UsuarioFormComponent } from '../../usuario-form/usuario-form.component';
import { UsuarioAdmin, UsuarioAdminService, UsuarioFormPayload, esAltaUsuario } from '@nianva/domain-administracion';

/**
 * Vista dedicada, no modal (ver el reporte de Fase B/C): usuario es una
 * entidad raiz. Mismo patron que ClienteCrearComponent.
 */
// UI19-H7d: alta y detalle comparten este registro.

/**
 * Vista de registro de Usuario -- General (formulario, `readonly` sin
 * permiso de editar) + Auditoria (@defer on viewport). Mismo patron que
 * ClienteDetalleComponent.
 *
 * "Desactivar 2FA de este usuario" reemplaza el autoservicio que existia
 * en el perfil de Preferencias (ver el reporte): dos-factor.reciente en el
 * backend exige el TOTP de quien ejecuta la accion (el admin autenticado
 * -- ver authState), no el del usuario objetivo, asi que el paso de
 * confirmacion reutiliza TwoFactorCodeInputComponent contra la CUENTA DEL
 * ADMIN, igual que el flujo (retirado) de auto-desactivacion.
 */
// UI19-H7d: Datos generales va en el cuerpo, con Auditoría como única pestaña.
@Component({
  selector: 'nucleo-usuarios-registro',
  standalone: true,
  imports: [
    AlertComponent,
    AuditLogViewerComponent,
    MatButton,
    DatosComponent,
    RegistroCabeceraComponent,
    RegistroComponent,
    RecordTabsComponent,
    SectionComponent,
    SkeletonComponent,
    TwoFactorCodeInputComponent,
    UsuarioFormComponent,
  ],
  styleUrl: './usuarios-registro.component.scss',
  templateUrl: './usuarios-registro.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UsuariosRegistroComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly id = this.route.snapshot.paramMap.get('id');
  protected readonly nuevo = this.id === null;
  protected readonly modo = signal<ModoRegistro>(this.nuevo ? 'edicion' : 'lectura');
  private readonly usuarioService = inject(UsuarioAdminService);
  private readonly toast = inject(ToastService);
  private readonly injector = inject(Injector);

  @ViewChild(UsuarioFormComponent) private formulario?: UsuarioFormComponent;
  @ViewChild(TwoFactorCodeInputComponent) private codeInput?: TwoFactorCodeInputComponent;

  protected readonly tabs: RecordTabConfig[] = [
    { label: 'Auditoría', icon: 'pi pi-history' },
  ];

  protected readonly usuario = signal<UsuarioAdmin | null>(null);
  private readonly permisoEditar = signal(false);
  protected readonly puedeEditar = computed(() => !this.nuevo && this.permisoEditar());
  protected readonly estado = signal<'listo' | 'cargando' | 'error'>(this.nuevo ? 'listo' : 'cargando');

  protected readonly guardando = signal(false);
  protected readonly titulo = computed(() => [this.usuario()?.nombre, this.usuario()?.apellido].filter(Boolean).join(' ') || 'Nuevo usuario');

  private readonly puedeDesactivar2fa = computed(() =>
    this.modo() === 'edicion' && this.puedeEditar() && this.usuario()?.dos_factor_confirmado === true,
  );

  protected readonly confirmandoDesactivar2fa = signal(false);
  protected readonly enviandoDesactivar2fa = signal(false);
  protected readonly errorCodigo2fa = signal<string | null>(null);

  protected rolesTexto(usuario: UsuarioAdmin): string {
    return usuario.roles?.map((rol) => rol.nombre).join(', ') ?? '';
  }

  ngOnInit(): void {
    this.cargar();
  }

  protected cargar(): void {
    if (this.id === null) return;
    this.estado.set('cargando');
    this.usuarioService.obtener(Number(this.id)).subscribe({
      next: ({ usuario, permisos }) => {
        this.usuario.set(usuario);
        this.permisoEditar.set(permisos.editar);
        this.estado.set('listo');
      },
      error: () => this.estado.set('error'),
    });
  }

  protected editar(): void {
    if (this.puedeEditar()) this.modo.set('edicion');
  }

  protected cancelar(): void {
    if (this.guardando()) return;
    if (this.nuevo) {
      void this.router.navigate(['/usuarios']);
      return;
    }
    this.cancelarDesactivar2fa();
    this.modo.set('lectura');
  }

  onGuardar(payload: UsuarioFormPayload): void {
    if (this.guardando() || this.modo() !== 'edicion') return;
    if (this.nuevo) {
      this.crear(payload);
      return;
    }
    const usuario = this.usuario();
    if (!usuario || !this.puedeEditar()) {
      return;
    }

    this.guardando.set(true);

    this.usuarioService.actualizar(usuario.id, payload).subscribe({
      next: (actualizado) => {
        this.usuario.set(actualizado);
        this.guardando.set(false);
        this.toast.success('Cambios guardados.');
        this.cancelarDesactivar2fa();
        this.modo.set('lectura');
      },
      error: (error: HttpErrorResponse) => {
        this.guardando.set(false);

        if (error.status === 422 && error.error?.errors) {
          this.formulario?.setServerErrors(error.error.errors);
        } else if (esErrorNegocio(error, 'ultimo_admin')) {
          // DAT-10: al ultimo admin activo no se le quita el rol de admin.
          this.toast.error(mensajeError(error, 'No se pudo guardar el usuario.'));
        } else {
          this.toast.error('No se pudo guardar el usuario.');
        }
      },
    });
  }

  iniciarDesactivar2fa(): void {
    if (!this.puedeDesactivar2fa()) return;
    this.errorCodigo2fa.set(null);

    if (this.injector.get(AuthStateService).usuario()?.dos_factor_confirmado) {
      this.confirmandoDesactivar2fa.set(true);

      return;
    }

    this.enviarDesactivar2fa();
  }

  cancelarDesactivar2fa(): void {
    this.confirmandoDesactivar2fa.set(false);
    this.errorCodigo2fa.set(null);
  }

  onCodigoDesactivar2fa(code: string): void {
    this.enviarDesactivar2fa(code);
  }

  private enviarDesactivar2fa(code?: string): void {
    const usuario = this.usuario();
    if (!usuario || !this.puedeDesactivar2fa() || this.enviandoDesactivar2fa()) return;

    this.enviandoDesactivar2fa.set(true);

    this.usuarioService.desactivarDosFactor(usuario.id, code).subscribe({
      next: (actualizado) => {
        this.usuario.set(actualizado);
        this.enviandoDesactivar2fa.set(false);
        this.confirmandoDesactivar2fa.set(false);
        this.toast.success('Se desactivó la verificación en dos pasos de este usuario.');
      },
      error: (error: HttpErrorResponse) => {
        this.enviandoDesactivar2fa.set(false);

        if (this.confirmandoDesactivar2fa()) {
          this.errorCodigo2fa.set('Código inválido.');
          this.codeInput?.limpiar();

          return;
        }

        this.toast.error(
          error.status === 403
            ? 'La verificación en dos pasos es obligatoria para el rol de este usuario.'
            : 'No se pudo desactivar la verificación en dos pasos.',
        );
      },
    });
  }

  private crear(payload: UsuarioFormPayload): void {
    // El formulario emite alta o edicion; aqui solo se manda un cuerpo de alta (password y roles).
    if (!esAltaUsuario(payload)) {
      return;
    }

    this.guardando.set(true);

    this.usuarioService.crear(payload).subscribe({
      next: (usuario) => {
        this.guardando.set(false);
        this.toast.success('Usuario creado.');
        this.router.navigate(['/usuarios', usuario.id]);
      },
      error: (error: HttpErrorResponse) => {
        this.guardando.set(false);

        if (error.status === 422 && error.error?.errors) {
          this.formulario?.setServerErrors(error.error.errors);
        } else {
          this.toast.error('No se pudo crear el usuario.');
        }
      },
    });
  }
}
