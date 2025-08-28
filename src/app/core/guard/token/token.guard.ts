import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { Observable } from 'rxjs';
import {LocalStorageService} from '@shared/services/Local.store.service';

@Injectable({
  providedIn: 'root',
})
export class TokenGuard implements CanActivate {

  constructor(private router:Router,
              private localStorageService: LocalStorageService){

  }
  canActivate(route: ActivatedRouteSnapshot,
              state: RouterStateSnapshot): boolean | UrlTree | Observable<boolean | UrlTree> | Promise<boolean | UrlTree> {
    try{
      const token = this.localStorageService.getItem("token");
      ////console.log(this.wsUsuario.DtUsuario)
      if(token==undefined){
        this.router.navigate(['login']);
        return true;
      }
    }catch(error){
      this.router.navigate(['login']);
    }

    return true;
  }

}
