import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { HttpRequest, HttpHandler, HttpEvent } from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { Router } from '@angular/router';
import { MessageService } from 'primeng/api';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    const cloned = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
      },
    });
    return next(cloned).pipe(
      tap(() => {
        // petición exitosa – nada que hacer
      }),
      catchError((error) => {
        if (error.status === 401) {
          localStorage.removeItem('accessToken');
          const router = inject(Router);
          const msg = inject(MessageService);
          router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
          msg.add({
            severity: 'error',
            summary: 'Sesión expirada',
            detail: 'Por favor, vuelve a iniciar sesión',
            life: 3000,
          });
        }
        return next(error);
      })
    );
  }
  return next(req);
};
