import { AsyncPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import {
  AlertController,
  IonBackButton,
  IonBadge,
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonCol,
  IonContent,
  IonGrid,
  IonHeader,
  IonInput,
  IonItem,
  IonList,
  IonRow,
  IonSelect,
  IonSelectOption,
  IonText,
  IonTextarea,
  IonTitle,
  IonToolbar,
  ToastController,
} from '@ionic/angular';
import { BehaviorSubject, catchError, combineLatest, map, of, shareReplay, switchMap } from 'rxjs';

import {
  ESTADOS_HISTORIA,
  ETIQUETA_HISTORIA,
  ETIQUETA_PRIORIDAD,
  EstadoHistoria,
  HistoriaUsuario,
  NuevaHistoria,
  PUNTOS_HISTORIA,
} from '../core/modelos';
import { RetosApi, mensajeError } from '../core/retos-api.service';

/** En los <ion-select>, 0 representa "sin sprint" (Product Backlog). */
const SIN_SPRINT = 0;

interface Columna {
  estado: EstadoHistoria;
  historias: HistoriaUsuario[];
  puntos: number;
}

@Component({
  selector: 'app-backlog',
  imports: [
    AsyncPipe, ReactiveFormsModule, IonBackButton, IonBadge, IonButton, IonButtons, IonCard,
    IonCardContent, IonCardHeader, IonCardSubtitle, IonCardTitle, IonCol, IonContent, IonGrid,
    IonHeader, IonInput, IonItem, IonList, IonRow, IonSelect, IonSelectOption, IonText,
    IonTextarea, IonTitle, IonToolbar,
  ],
  styles: `
    .columna { background: var(--ion-color-light); border-radius: 8px; padding: 8px; min-height: 120px; }
    .columna h3 { display: flex; justify-content: space-between; margin: 4px; }
    ion-card { margin: 8px 0; }
  `,
  template: `
    <ion-header>
      <ion-toolbar color="primary">
        <ion-buttons slot="start">
          <ion-back-button [defaultHref]="'/retos/' + id"></ion-back-button>
        </ion-buttons>
        <ion-title>Tablero Scrum</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <!-- C: registrar una historia en el Product Backlog -->
      <form [formGroup]="form" (ngSubmit)="crear()">
        <ion-list>
          <ion-item>
            <ion-input label="Historia de usuario" labelPlacement="stacked" formControlName="titulo"
              [maxlength]="150" placeholder="Ej.: Registrar mi avance diario"></ion-input>
          </ion-item>
          <ion-item>
            <ion-textarea label="Como… quiero… para…" labelPlacement="stacked"
              formControlName="descripcion" [autoGrow]="true"></ion-textarea>
          </ion-item>
          <ion-item>
            <ion-select label="Puntos" formControlName="puntos">
              @for (p of puntos; track p) {
                <ion-select-option [value]="p">{{ p }}</ion-select-option>
              }
            </ion-select>
          </ion-item>
          <ion-item>
            <ion-select label="Prioridad" formControlName="prioridad">
              <ion-select-option [value]="1">Alta</ion-select-option>
              <ion-select-option [value]="2">Media</ion-select-option>
              <ion-select-option [value]="3">Baja</ion-select-option>
            </ion-select>
          </ion-item>
          <ion-item>
            <ion-select label="Sprint" formControlName="sprint">
              <ion-select-option [value]="sinSprint">Product Backlog</ion-select-option>
              @for (s of (sprints$ | async) ?? []; track s.id) {
                <ion-select-option [value]="s.id">Semana {{ s.semana }}</ion-select-option>
              }
            </ion-select>
          </ion-item>
        </ion-list>
        <ion-button expand="block" type="submit" [disabled]="form.invalid">Agregar al backlog</ion-button>
      </form>

      <!-- R: consultar las historias agrupadas por estado -->
      @if (tablero$ | async; as t) {
        <ion-grid>
          <ion-row>
            @for (col of t.columnas; track col.estado) {
              <ion-col size="12" size-md="4">
                <div class="columna">
                  <h3>{{ etiquetaEstado[col.estado] }} <ion-badge color="medium">{{ col.puntos }} pts</ion-badge></h3>

                  @for (h of col.historias; track h.id) {
                    <ion-card>
                      <ion-card-header>
                        <ion-card-title>{{ h.titulo }}</ion-card-title>
                        <ion-card-subtitle>
                          {{ h.puntos }} pts · {{ etiquetaPrioridad[h.prioridad] }} ·
                          {{ h.sprint_semana ? 'Sprint semana ' + h.sprint_semana : 'Product Backlog' }}
                        </ion-card-subtitle>
                      </ion-card-header>
                      <ion-card-content>
                        @if (h.descripcion) { <p>{{ h.descripcion }}</p> }

                        <!-- U: Sprint Planning (asignar sprint) -->
                        <ion-select label="Sprint" [value]="h.sprint ?? sinSprint"
                          (ionChange)="cambiarSprint(h, $any($event).detail.value)">
                          <ion-select-option [value]="sinSprint">Product Backlog</ion-select-option>
                          @for (s of t.sprints; track s.id) {
                            <ion-select-option [value]="s.id">Semana {{ s.semana }}</ion-select-option>
                          }
                        </ion-select>

                        <!-- U: mover en el tablero -->
                        <ion-button size="small" fill="outline" [disabled]="h.estado === 'POR_HACER'"
                          (click)="mover(h, -1)" aria-label="Mover a la columna anterior">◀</ion-button>
                        <ion-button size="small" fill="outline" [disabled]="h.estado === 'HECHO'"
                          (click)="mover(h, 1)" aria-label="Mover a la columna siguiente">▶</ion-button>

                        <!-- D: eliminar -->
                        <ion-button size="small" fill="clear" color="danger" (click)="eliminar(h)">Eliminar</ion-button>
                      </ion-card-content>
                    </ion-card>
                  } @empty {
                    <ion-text color="medium"><p>Sin historias.</p></ion-text>
                  }
                </div>
              </ion-col>
            }
          </ion-row>
        </ion-grid>
      } @else {
        <ion-text color="medium"><p>Cargando tablero…</p></ion-text>
      }
    </ion-content>
  `,
})
export class BacklogPage {
  private readonly api = inject(RetosApi);
  private readonly toast = inject(ToastController);
  private readonly alerta = inject(AlertController);
  protected readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));

  protected readonly puntos = PUNTOS_HISTORIA;
  protected readonly sinSprint = SIN_SPRINT;
  protected readonly etiquetaEstado = ETIQUETA_HISTORIA;
  protected readonly etiquetaPrioridad = ETIQUETA_PRIORIDAD;

  /** shareReplay: el formulario y el tablero comparten una sola petición de sprints. */
  protected readonly sprints$ = this.api
    .listarSprints(this.id)
    .pipe(catchError(() => of([])), shareReplay(1));

  /** Cada next() vuelve a consultar el backend: así la vista refleja lo que hay en MySQL. */
  private readonly recargar$ = new BehaviorSubject<void>(undefined);

  protected readonly tablero$ = combineLatest([
    this.recargar$.pipe(switchMap(() => this.api.listarHistorias(this.id))),
    this.sprints$,
  ]).pipe(
    map(([historias, sprints]) => ({
      sprints,
      columnas: ESTADOS_HISTORIA.map((estado): Columna => {
        const delEstado = historias.filter((h) => h.estado === estado);
        return { estado, historias: delEstado, puntos: delEstado.reduce((s, h) => s + h.puntos, 0) };
      }),
    })),
    catchError((e) => {
      void this.mostrar(mensajeError(e), 'danger');
      return of(null);
    }),
  );

  protected readonly form = new FormGroup({
    titulo: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    descripcion: new FormControl('', { nonNullable: true }),
    puntos: new FormControl(1, { nonNullable: true }),
    prioridad: new FormControl(2, { nonNullable: true }),
    sprint: new FormControl(SIN_SPRINT, { nonNullable: true }),
  });

  /** C: registrar. */
  protected crear(): void {
    const v = this.form.getRawValue();
    const nueva: NuevaHistoria = {
      reto: this.id,
      sprint: v.sprint || null,
      titulo: v.titulo,
      descripcion: v.descripcion,
      criterios_aceptacion: '',
      puntos: v.puntos,
      prioridad: v.prioridad,
      estado: 'POR_HACER',
    };
    this.api.crearHistoria(nueva).subscribe({
      next: () => {
        this.form.reset();
        this.recargar$.next();
        void this.mostrar('Historia agregada al backlog.', 'success');
      },
      error: (e) => void this.mostrar(mensajeError(e), 'danger'),
    });
  }

  /** U: mover a la columna anterior (-1) o siguiente (+1). */
  protected mover(h: HistoriaUsuario, paso: -1 | 1): void {
    const estado = ESTADOS_HISTORIA[ESTADOS_HISTORIA.indexOf(h.estado) + paso];
    this.actualizar(h, { estado }, `«${h.titulo}» → ${ETIQUETA_HISTORIA[estado]}.`);
  }

  /** U: Sprint Planning. */
  protected cambiarSprint(h: HistoriaUsuario, valor: number): void {
    const sprint = Number(valor) || null;
    if (sprint !== h.sprint) {
      this.actualizar(h, { sprint }, sprint ? 'Historia asignada al sprint.' : 'Historia devuelta al backlog.');
    }
  }

  /** D: eliminar, con confirmación. */
  protected async eliminar(h: HistoriaUsuario): Promise<void> {
    const confirmacion = await this.alerta.create({
      header: 'Eliminar historia',
      message: `¿Eliminar «${h.titulo}»? Esta acción no se puede deshacer.`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: () => {
            this.api.eliminarHistoria(h.id).subscribe({
              next: () => {
                this.recargar$.next();
                void this.mostrar('Historia eliminada.', 'success');
              },
              error: (e) => void this.mostrar(mensajeError(e), 'danger'),
            });
          },
        },
      ],
    });
    await confirmacion.present();
  }

  private actualizar(h: HistoriaUsuario, cambios: Partial<NuevaHistoria>, mensaje: string): void {
    this.api.actualizarHistoria(h.id, cambios).subscribe({
      next: () => {
        this.recargar$.next();
        void this.mostrar(mensaje, 'success');
      },
      error: (e) => void this.mostrar(mensajeError(e), 'danger'),
    });
  }

  private async mostrar(mensaje: string, color: 'success' | 'danger'): Promise<void> {
    const aviso = await this.toast.create({ message: mensaje, color, duration: 2500 });
    await aviso.present();
  }
}
